from django.db import transaction
from rest_framework.exceptions import ValidationError

from apps.catalogo.models import Producto
from apps.catalogo.services import calcular_precio_estimado, seleccionar_opciones
from apps.visitas.agenda import validar_turno
from apps.visitas.models import VisitaTecnica

from .models import SolicitudCotizacion

CAMPOS_MEDIDAS = ("ancho_cm", "alto_cm", "profundidad_cm")
CAMPOS_VISITA = ("direccion_obra", "fecha", "horario")


@transaction.atomic
def registrar_solicitud(*, cliente, producto_id, opciones_ids, **datos):
    producto = Producto.objects.select_related("categoria").select_for_update(of=("self", "categoria")).filter(
        pk=producto_id, activo=True
    ).first()
    if not producto:
        raise ValidationError({"producto_id": "Selecciona un producto activo."})
    try:
        opciones = seleccionar_opciones(producto, opciones_ids)
    except ValidationError as error:
        raise ValidationError({"opciones_ids": error.detail}) from error

    requiere_visita = producto.categoria.requiere_visita
    obligatorios = CAMPOS_VISITA if requiere_visita else CAMPOS_MEDIDAS
    incompatibles = (*CAMPOS_MEDIDAS, "croquis") if requiere_visita else CAMPOS_VISITA
    errores = {campo: "Este campo es obligatorio para este producto." for campo in obligatorios if campo not in datos}
    errores.update({
        campo: "Este campo no corresponde al flujo de este producto."
        for campo in incompatibles if campo in datos
    })
    if errores:
        raise ValidationError(errores)

    visita = {campo: datos.pop(campo) for campo in CAMPOS_VISITA} if requiere_visita else None
    if visita:
        validar_turno(visita["fecha"], visita["horario"])

    solicitud = SolicitudCotizacion(
        cliente=cliente, producto=producto, precio_estimado=calcular_precio_estimado(producto, opciones), **datos,
    )
    try:
        solicitud.save()
        solicitud.opciones.set(opciones)
        if visita:
            VisitaTecnica.objects.create(solicitud=solicitud, **visita)
    except Exception:
        if solicitud.croquis and solicitud.croquis._committed:
            solicitud.croquis.delete(save=False)
        raise
    return solicitud


def medidas_para_cotizar(solicitud):
    visitas = list(solicitud.visitas.all())
    if visitas:
        realizadas = [
            visita for visita in visitas
            if visita.estado == VisitaTecnica.Estado.REALIZADA
            and visita.ancho_real_cm is not None and visita.alto_real_cm is not None
        ]
        if realizadas:
            visita = max(realizadas, key=lambda item: (item.fecha, item.horario, item.pk))
            return {
                "ancho_cm": visita.ancho_real_cm,
                "alto_cm": visita.alto_real_cm,
                "profundidad_cm": None,
            }
    elif all(getattr(solicitud, campo) is not None for campo in CAMPOS_MEDIDAS):
        return {campo: getattr(solicitud, campo) for campo in CAMPOS_MEDIDAS}
    return None
