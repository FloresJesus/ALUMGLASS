from django.db import migrations, models
import django.db.models.deletion


class Migration(migrations.Migration):
    dependencies = [
        ("catalogo", "0001_initial"),
        ("usuarios", "0001_initial"),
    ]

    operations = [
        migrations.AddField(
            model_name="categoria",
            name="requiere_visita",
            field=models.BooleanField(default=False),
        ),
        migrations.CreateModel(
            name="FotografiaProducto",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("archivo", models.FileField(upload_to="productos/")),
                ("producto", models.ForeignKey(
                    on_delete=django.db.models.deletion.CASCADE,
                    related_name="fotografias",
                    to="catalogo.producto",
                )),
            ],
            options={"ordering": ["id"]},
        ),
        migrations.CreateModel(
            name="Favorito",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("cliente", models.ForeignKey(
                    on_delete=django.db.models.deletion.CASCADE,
                    related_name="favoritos",
                    to="usuarios.cliente",
                )),
                ("producto", models.ForeignKey(
                    on_delete=django.db.models.deletion.CASCADE,
                    related_name="favoritos",
                    to="catalogo.producto",
                )),
            ],
            options={
                "constraints": [
                    models.UniqueConstraint(
                        fields=("cliente", "producto"),
                        name="favorito_unico_por_cliente",
                    ),
                ],
            },
        ),
    ]
