from django.conf import settings
from django.db import models

from apps.solicitudes.models import SolicitudCotizacion


class ConfiguracionVisitas(models.Model):
    id = models.PositiveSmallIntegerField(primary_key=True, default=1, editable=False)
    anticipacion_minima_horas = models.PositiveSmallIntegerField()
    turnos_por_dia = models.JSONField(default=dict, blank=True)

    class Meta:
        verbose_name = "configuración de visitas"
        verbose_name_plural = "configuración de visitas"
        constraints = [
            models.CheckConstraint(condition=models.Q(id=1), name="configuracion_visitas_unica"),
        ]

    def __str__(self) -> str:
        return str(self._meta.verbose_name)


class VisitaTecnica(models.Model):
    class Estado(models.TextChoices):
        PENDIENTE_ASIGNACION = "pendiente_asignacion", "Pendiente de asignacion"
        PROGRAMADA = "programada", "Programada"
        REALIZADA = "realizada", "Realizada"
        CANCELADA = "cancelada", "Cancelada"

    solicitud = models.ForeignKey(
        SolicitudCotizacion, on_delete=models.PROTECT, related_name="visitas"
    )
    tecnico = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        null=True,
        blank=True,
        related_name="visitas_como_tecnico",
    )
    ayudante = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        null=True,
        blank=True,
        related_name="visitas_como_ayudante",
    )
    direccion_obra = models.CharField(max_length=150)
    fecha = models.DateField()
    horario = models.TimeField()
    estado = models.CharField(
        max_length=20, choices=Estado.choices, default=Estado.PENDIENTE_ASIGNACION
    )
    ancho_real_cm = models.DecimalField(max_digits=6, decimal_places=2, null=True, blank=True)
    alto_real_cm = models.DecimalField(max_digits=6, decimal_places=2, null=True, blank=True)
    observaciones = models.TextField(blank=True)

    class Meta:
        constraints = [
            models.CheckConstraint(
                condition=~models.Q(tecnico=models.F("ayudante")),
                name="visita_tecnico_distinto_de_ayudante",
            ),
        ]

    def __str__(self) -> str:
        return f"Visita {self.pk} - {self.fecha} {self.horario}"
