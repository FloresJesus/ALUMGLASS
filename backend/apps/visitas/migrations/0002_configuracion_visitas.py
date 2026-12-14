from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [("visitas", "0001_initial")]

    operations = [
        migrations.CreateModel(
            name="ConfiguracionVisitas",
            fields=[
                (
                    "id",
                    models.PositiveSmallIntegerField(
                        default=1, editable=False, primary_key=True, serialize=False
                    ),
                ),
                ("anticipacion_minima_horas", models.PositiveSmallIntegerField()),
            ],
            options={
                "verbose_name": "configuración de visitas",
                "verbose_name_plural": "configuración de visitas",
                "constraints": [
                    models.CheckConstraint(
                        condition=models.Q(id=1), name="configuracion_visitas_unica"
                    ),
                ],
            },
        ),
    ]
