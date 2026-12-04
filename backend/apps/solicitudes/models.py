from django.db import models

from apps.catalogo.models import OpcionPersonalizacion, Producto
from apps.usuarios.models import Cliente


class SolicitudCotizacion(models.Model):
    class Estado(models.TextChoices):
        EN_COTIZACION = "en_cotizacion", "En cotizacion"
        COTIZADA = "cotizada", "Cotizada"
        ACEPTADA = "aceptada", "Aceptada"
        RECHAZADA = "rechazada", "Rechazada"

    cliente = models.ForeignKey(Cliente, on_delete=models.PROTECT, related_name="solicitudes")
    producto = models.ForeignKey(Producto, on_delete=models.PROTECT, related_name="solicitudes")
    opciones = models.ManyToManyField(
        OpcionPersonalizacion, related_name="solicitudes", blank=True
    )
    fecha_registro = models.DateTimeField(auto_now_add=True)
    ancho_cm = models.DecimalField(max_digits=6, decimal_places=2, null=True, blank=True)
    alto_cm = models.DecimalField(max_digits=6, decimal_places=2, null=True, blank=True)
    profundidad_cm = models.DecimalField(max_digits=6, decimal_places=2, null=True, blank=True)
    croquis = models.FileField(upload_to="croquis/", blank=True)
    precio_estimado = models.DecimalField(max_digits=8, decimal_places=2, null=True, blank=True)
    estado = models.CharField(max_length=20, choices=Estado.choices, default=Estado.EN_COTIZACION)

    def __str__(self) -> str:
        return f"Solicitud {self.pk} - {self.cliente}"
