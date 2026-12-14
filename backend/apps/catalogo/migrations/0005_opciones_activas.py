from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [("catalogo", "0004_quitar_fotografia_de_producto")]

    operations = [
        migrations.AddField(
            model_name="opcionpersonalizacion",
            name="activo",
            field=models.BooleanField(default=True),
        ),
    ]
