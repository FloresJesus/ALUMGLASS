from django.db import transaction
from django.shortcuts import get_object_or_404
from rest_framework.exceptions import ValidationError

from apps.notificaciones.models import Notificacion
from apps.notificaciones.services import registrar_aviso
from apps.solicitudes.models import SolicitudCotizacion
from apps.solicitudes.services import medidas_para_cotizar
from mysite.api import Conflicto

from .models import Cotizacion, Mensaje


@transaction.atomic
def enviar_cotizacion(solicitud_id, administrador, datos):
    solicitud = get_object_or_404(SolicitudCotizacion.objects.select_for_update(), pk=solicitud_id)
    actual = solicitud.cotizaciones.order_by("-fecha_envio", "-id").first()
    if actual and actual.estado == Cotizacion.Estado.ENVIADA:
        if all(getattr(actual, campo) == valor for campo, valor in datos.items()):
            return actual, False
        raise Conflicto("La solicitud ya tiene una cotización pendiente de respuesta.")
    if solicitud.estado != SolicitudCotizacion.Estado.EN_COTIZACION or (
        actual and actual.estado != Cotizacion.Estado.CAMBIOS_SOLICITADOS
    ):
        raise Conflicto("La solicitud no admite otra cotización en su estado actual.")
    if medidas_para_cotizar(solicitud) is None:
        raise ValidationError({"medidas": "Completa las medidas de la solicitud antes de cotizar."})

    cotizacion = Cotizacion.objects.create(solicitud=solicitud, administrador=administrador, **datos)
    solicitud.estado = SolicitudCotizacion.Estado.COTIZADA
    solicitud.save(update_fields=["estado"])
    registrar_aviso(
        usuario=solicitud.cliente.usuario,
        entidad=Notificacion.Entidad.COTIZACION,
        id_entidad=cotizacion.pk,
        contenido=f"El taller envió una cotización para tu solicitud {solicitud.pk}.",
    )
    return cotizacion, True


ESTADO_SOLICITUD = {
    Cotizacion.Estado.ACEPTADA: SolicitudCotizacion.Estado.ACEPTADA,
    Cotizacion.Estado.RECHAZADA: SolicitudCotizacion.Estado.RECHAZADA,
    Cotizacion.Estado.CAMBIOS_SOLICITADOS: SolicitudCotizacion.Estado.EN_COTIZACION,
}


@transaction.atomic
def responder_cotizacion(cotizacion_id, cliente, estado, mensaje=None):
    destino = get_object_or_404(
        Cotizacion.objects.filter(solicitud__cliente=cliente).only("solicitud_id"), pk=cotizacion_id,
    )
    solicitud = SolicitudCotizacion.objects.select_for_update().get(pk=destino.solicitud_id)
    cotizacion = solicitud.cotizaciones.select_related("administrador").get(pk=cotizacion_id)
    if cotizacion.estado == estado:
        return cotizacion
    if cotizacion.estado != Cotizacion.Estado.ENVIADA or solicitud.estado != SolicitudCotizacion.Estado.COTIZADA:
        raise Conflicto("La cotización ya no está pendiente de respuesta.")

    cotizacion.estado = estado
    cotizacion.save(update_fields=["estado"])
    solicitud.estado = ESTADO_SOLICITUD[estado]
    solicitud.save(update_fields=["estado"])
    if mensaje:
        Mensaje.objects.create(cotizacion=cotizacion, autor=cliente.usuario, texto=mensaje)
    for destinatario in (cliente.usuario, cotizacion.administrador):
        registrar_aviso(
            usuario=destinatario,
            entidad=Notificacion.Entidad.COTIZACION,
            id_entidad=cotizacion.pk,
            contenido=f"Cotización {cotizacion.pk}: {cotizacion.get_estado_display()}.",
        )
    return cotizacion
