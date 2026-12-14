from django.db import transaction
from django.shortcuts import get_object_or_404
from rest_framework.exceptions import ValidationError

from apps.cotizaciones.models import Cotizacion
from apps.notificaciones.models import Notificacion
from apps.notificaciones.services import registrar_aviso
from apps.solicitudes.models import SolicitudCotizacion
from mysite.api import Conflicto

from .models import Pedido


SIGUIENTE_ESTADO = {
    Pedido.Estado.ACEPTADO: Pedido.Estado.EN_FABRICACION,
    Pedido.Estado.EN_FABRICACION: Pedido.Estado.LISTO_PARA_ENTREGA,
    Pedido.Estado.LISTO_PARA_ENTREGA: Pedido.Estado.INSTALADO,
}


def notificar_pedido(pedido):
    registrar_aviso(
        usuario=pedido.cotizacion.solicitud.cliente.usuario,
        entidad=Notificacion.Entidad.PEDIDO,
        id_entidad=pedido.pk,
        contenido=f"Pedido {pedido.pk}: {pedido.get_estado_display()}.",
    )


@transaction.atomic
def registrar_pedido(*, cotizacion_id, anticipo, fecha_entrega_estimada):
    destino = get_object_or_404(Cotizacion.objects.only("solicitud_id"), pk=cotizacion_id)
    # La aceptación de la cotización usa el mismo bloqueo de la solicitud.
    solicitud = SolicitudCotizacion.objects.select_for_update().get(pk=destino.solicitud_id)
    cotizacion = solicitud.cotizaciones.get(pk=cotizacion_id)
    if cotizacion.estado != Cotizacion.Estado.ACEPTADA:
        raise Conflicto("Solo una cotización aceptada puede tener un pedido.")
    pedido = Pedido.objects.filter(cotizacion=cotizacion).first()
    if pedido:
        if pedido.anticipo == anticipo and pedido.fecha_entrega_estimada == fecha_entrega_estimada:
            return pedido, False
        raise Conflicto("Ya existe un pedido para esta cotización.")
    if anticipo > cotizacion.precio_final:
        raise ValidationError({"anticipo": "El anticipo no puede superar el precio final."})

    pedido = Pedido.objects.create(
        cotizacion=cotizacion, monto=cotizacion.precio_final, anticipo=anticipo,
        fecha_entrega_estimada=fecha_entrega_estimada,
    )
    notificar_pedido(pedido)
    return pedido, True


@transaction.atomic
def cambiar_estado_pedido(pedido_id, estado):
    pedido = get_object_or_404(Pedido.objects.select_for_update(), pk=pedido_id)
    if pedido.estado == estado:
        return pedido
    if SIGUIENTE_ESTADO.get(pedido.estado) != estado:
        raise Conflicto("El pedido debe avanzar de aceptado a fabricación, listo para entrega e instalado.")
    pedido.estado = estado
    pedido.save(update_fields=["estado"])
    notificar_pedido(pedido)
    return pedido
