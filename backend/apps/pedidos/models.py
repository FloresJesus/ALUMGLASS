from django.db import models

from apps.cotizaciones.models import Cotizacion


class Pedido(models.Model):
    class Estado(models.TextChoices):
        ACEPTADO = "aceptado", "Aceptado"
        EN_FABRICACION = "en_fabricacion", "En fabricacion"
        LISTO_PARA_ENTREGA = "listo_para_entrega", "Listo para entrega"
        INSTALADO = "instalado", "Instalado"

    cotizacion = models.OneToOneField(Cotizacion, on_delete=models.PROTECT, related_name="pedido")
    monto = models.DecimalField(max_digits=8, decimal_places=2)
    anticipo = models.DecimalField(max_digits=8, decimal_places=2)
    fecha_entrega_estimada = models.DateField()
    fecha_registro = models.DateTimeField(auto_now_add=True)
    estado = models.CharField(max_length=20, choices=Estado.choices, default=Estado.ACEPTADO)

    class Meta:
        constraints = [
            models.CheckConstraint(
                condition=models.Q(anticipo__gte=0, anticipo__lte=models.F("monto")),
                name="pedido_anticipo_entre_cero_y_monto",
            ),
        ]

    def __str__(self) -> str:
        return f"Pedido {self.pk} - {self.get_estado_display()}"
