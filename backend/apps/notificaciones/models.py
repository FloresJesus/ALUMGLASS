from django.conf import settings
from django.db import models


class Notificacion(models.Model):
    class Entidad(models.TextChoices):
        SOLICITUD = "solicitud", "Solicitud de cotizacion"
        COTIZACION = "cotizacion", "Cotizacion"
        PEDIDO = "pedido", "Pedido"
        VISITA = "visita", "Visita tecnica"
        CUENTA = "cuenta", "Cuenta"

    class Tipo(models.TextChoices):
        CAMBIO_ESTADO = "cambio_estado", "Cambio de estado"
        VISITA_PROGRAMADA = "visita_programada", "Visita programada"
        VISITA_REPROGRAMADA = "visita_reprogramada", "Visita reprogramada"
        VISITA_CANCELADA = "visita_cancelada", "Visita cancelada"

    usuario = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="notificaciones"
    )
    entidad = models.CharField(max_length=15, choices=Entidad.choices)
    id_entidad = models.PositiveIntegerField()
    tipo = models.CharField(max_length=20, choices=Tipo.choices)
    contenido = models.TextField()
    fecha_envio = models.DateTimeField(auto_now_add=True)

    def __str__(self) -> str:
        return f"{self.get_tipo_display()} - {self.usuario}"
