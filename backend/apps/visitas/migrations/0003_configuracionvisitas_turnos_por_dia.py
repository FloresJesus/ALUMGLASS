from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [("visitas", "0002_configuracion_visitas")]

    operations = [
        migrations.AddField(
            model_name="configuracionvisitas",
            name="turnos_por_dia",
            field=models.JSONField(blank=True, default=dict),
        ),
    ]
