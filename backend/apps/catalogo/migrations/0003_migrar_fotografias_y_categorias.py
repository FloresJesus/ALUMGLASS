from itertools import islice

from django.db import migrations, models
from django.db.models.functions import Lower, Trim


def migrar_fotografias_y_categorias(apps, schema_editor):
    Categoria = apps.get_model("catalogo", "Categoria")
    Producto = apps.get_model("catalogo", "Producto")
    Fotografia = apps.get_model("catalogo", "FotografiaProducto")
    alias = schema_editor.connection.alias

    categorias_con_visita = ("puerta", "puertas", "ventana", "ventanas")
    Categoria.objects.using(alias).alias(
        nombre_normalizado=Lower(Trim("nombre"))
    ).filter(nombre_normalizado__in=categorias_con_visita).update(requiere_visita=True)

    archivos = (
        Producto.objects.using(alias)
        .exclude(fotografia="")
        .values_list("pk", "fotografia")
        .iterator()
    )
    while lote := list(islice(archivos, 500)):
        Fotografia.objects.using(alias).bulk_create(
            [Fotografia(producto_id=producto_id, archivo=archivo) for producto_id, archivo in lote]
        )


def restaurar_fotografias(apps, schema_editor):
    Producto = apps.get_model("catalogo", "Producto")
    Fotografia = apps.get_model("catalogo", "FotografiaProducto")
    alias = schema_editor.connection.alias

    primera_foto = (
        Fotografia.objects.using(alias)
        .filter(producto_id=models.OuterRef("pk"))
        .order_by("pk")
        .values("archivo")[:1]
    )
    Producto.objects.using(alias).filter(models.Exists(primera_foto)).update(
        fotografia=models.Subquery(primera_foto)
    )


class Migration(migrations.Migration):
    dependencies = [("catalogo", "0002_galeria_favoritos_y_tipo_de_medicion")]

    operations = [migrations.RunPython(migrar_fotografias_y_categorias, restaurar_fotografias)]
