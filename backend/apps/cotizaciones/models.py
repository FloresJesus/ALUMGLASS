from django.conf import settings
from django.db import models

from apps.solicitudes.models import SolicitudCotizacion


class Cotizacion(models.Model):
    class Estado(models.TextChoices):
        ENVIADA = "enviada", "Enviada"
        ACEPTADA = "aceptada", "Aceptada"
        RECHAZADA = "rechazada", "Rechazada"
        CAMBIOS_SOLICITADOS = "cambios_solicitados", "Cambios solicitados"

    solicitud = models.ForeignKey(
        SolicitudCotizacion, on_delete=models.PROTECT, related_name="cotizaciones"
    )
    administrador = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.PROTECT, related_name="cotizaciones"
    )
    costo_final = models.DecimalField(max_digits=8, decimal_places=2)
    precio_final = models.DecimalField(max_digits=8, decimal_places=2)
    fecha_entrega_estimada = models.DateField()
    fecha_envio = models.DateTimeField(auto_now_add=True)
    estado = models.CharField(max_length=20, choices=Estado.choices, default=Estado.ENVIADA)

    def __str__(self) -> str:
        return f"Cotizacion {self.pk} - Solicitud {self.solicitud_id}"


class Mensaje(models.Model):
    cotizacion = models.ForeignKey(Cotizacion, on_delete=models.CASCADE, related_name="mensajes")
    autor = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.PROTECT, related_name="mensajes"
    )
    texto = models.TextField()
    fecha_envio = models.DateTimeField(auto_now_add=True)

    def __str__(self) -> str:
        return f"Mensaje {self.pk} - Cotizacion {self.cotizacion_id}"
