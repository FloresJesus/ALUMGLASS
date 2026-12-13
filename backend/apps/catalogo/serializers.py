from decimal import Decimal

from rest_framework import serializers
from mysite.archivos import validar_imagen

from .models import Categoria, Favorito, FotografiaProducto, OpcionPersonalizacion, Producto


class CategoriaSerializer(serializers.ModelSerializer):
    class Meta:
        model = Categoria
        fields = ("id", "nombre", "requiere_visita")


class FotografiaSerializer(serializers.ModelSerializer):
    archivo = serializers.ImageField(max_length=100)

    class Meta:
        model = FotografiaProducto
        fields = ("id", "archivo")

    validate_archivo = staticmethod(validar_imagen)


class OpcionSerializer(serializers.ModelSerializer):
    class Meta:
        model = OpcionPersonalizacion
        fields = ("id", "tipo", "valor", "por_defecto", "activo")

    def validate(self, attrs):
        instancia = self.instance
        duplicadas = self.context["producto"].opciones.filter(
            tipo=attrs.get("tipo", instancia.tipo if instancia else None),
            valor=attrs.get("valor", instancia.valor if instancia else None),
        )
        if instancia:
            duplicadas = duplicadas.exclude(pk=instancia.pk)
            cambia_identidad = any(
                campo in attrs and attrs[campo] != getattr(instancia, campo) for campo in ("tipo", "valor")
            )
            if cambia_identidad and instancia.solicitudes.exists():
                raise serializers.ValidationError("Retira esta opción y crea otra para conservar las solicitudes.")
        if duplicadas.exists():
            raise serializers.ValidationError({"valor": "El producto ya tiene esta opción."})
        return attrs


class ProductoResumenSerializer(serializers.ModelSerializer):
    categoria = CategoriaSerializer(read_only=True)
    requiere_visita = serializers.BooleanField(source="categoria.requiere_visita", read_only=True)
    fotografias = FotografiaSerializer(many=True, read_only=True)

    class Meta:
        model = Producto
        fields = ("id", "nombre", "categoria", "requiere_visita", "precio_referencial", "activo", "fotografias")


class ProductoDetalleSerializer(ProductoResumenSerializer):
    opciones = OpcionSerializer(many=True, read_only=True, source="opciones_visibles")

    class Meta(ProductoResumenSerializer.Meta):
        fields = (*ProductoResumenSerializer.Meta.fields, "descripcion", "opciones")


class ProductoEscrituraSerializer(serializers.ModelSerializer):
    categoria_id = serializers.PrimaryKeyRelatedField(source="categoria", queryset=Categoria.objects.all())
    precio_referencial = serializers.DecimalField(max_digits=8, decimal_places=2, min_value=Decimal("0"))

    class Meta:
        model = Producto
        fields = ("id", "nombre", "categoria_id", "descripcion", "precio_referencial", "activo")


class EstimacionSerializer(serializers.Serializer):
    opciones_ids = serializers.ListField(child=serializers.IntegerField(min_value=1), allow_empty=True)


class FavoritoSerializer(serializers.ModelSerializer):
    producto = ProductoResumenSerializer(read_only=True)

    class Meta:
        model = Favorito
        fields = ("id", "producto")
