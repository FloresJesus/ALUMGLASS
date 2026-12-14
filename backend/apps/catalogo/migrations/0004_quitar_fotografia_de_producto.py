from django.db import migrations


class Migration(migrations.Migration):
    dependencies = [("catalogo", "0003_migrar_fotografias_y_categorias")]

    operations = [
        migrations.RemoveField(model_name="producto", name="fotografia"),
    ]
