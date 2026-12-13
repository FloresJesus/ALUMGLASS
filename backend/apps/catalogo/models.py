from django.db import models


class Categoria(models.Model):
    nombre = models.CharField(max_length=40, unique=True)
    requiere_visita = models.BooleanField(default=False)

    def __str__(self) -> str:
        return self.nombre


class Producto(models.Model):
    categoria = models.ForeignKey(Categoria, on_delete=models.PROTECT, related_name="productos")
    nombre = models.CharField(max_length=50)
    descripcion = models.TextField(blank=True)
    precio_referencial = models.DecimalField(max_digits=8, decimal_places=2)
    activo = models.BooleanField(default=True)

    def __str__(self) -> str:
        return self.nombre


class FotografiaProducto(models.Model):
    producto = models.ForeignKey(Producto, on_delete=models.CASCADE, related_name="fotografias")
    archivo = models.FileField(upload_to="productos/")

    class Meta:
        ordering = ["id"]

    def __str__(self) -> str:
        return self.archivo.name


class Favorito(models.Model):
    cliente = models.ForeignKey("usuarios.Cliente", on_delete=models.CASCADE, related_name="favoritos")
    producto = models.ForeignKey(Producto, on_delete=models.CASCADE, related_name="favoritos")

    class Meta:
        constraints = [
            models.UniqueConstraint(fields=["cliente", "producto"], name="favorito_unico_por_cliente"),
        ]


class OpcionPersonalizacion(models.Model):
    class Tipo(models.TextChoices):
        ALUMINIO = "aluminio", "Aluminio"
        VIDRIO = "vidrio", "Vidrio"
        COLOR = "color", "Color"
        CERRADURA = "cerradura", "Cerradura"
        HOJAS = "hojas", "Numero de hojas"
        REPISAS = "repisas", "Repisas"

    producto = models.ForeignKey(Producto, on_delete=models.CASCADE, related_name="opciones")
    tipo = models.CharField(max_length=15, choices=Tipo.choices)
    valor = models.CharField(max_length=30)
    por_defecto = models.BooleanField(default=False)
    activo = models.BooleanField(default=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["producto", "tipo", "valor"],
                name="opcion_unica_por_producto",
            ),
        ]

    def __str__(self) -> str:
        return f"{self.producto} - {self.get_tipo_display()}: {self.valor}"
