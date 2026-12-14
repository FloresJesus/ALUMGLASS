from decimal import Decimal

from rest_framework import serializers
from rest_framework.reverse import reverse

from mysite.archivos import validar_imagen

from .models import SolicitudCotizacion
from .services import medidas_para_cotizar, registrar_solicitud


class FiltroFechasSerializer(serializers.Serializer):
    desde = serializers.DateField(required=False)
    hasta = serializers.DateField(required=False)

    def validate(self, attrs):
        if "desde" in attrs and "hasta" in attrs and attrs["desde"] > attrs["hasta"]:
            raise serializers.ValidationError({"hasta": "Debe ser igual o posterior a desde."})
        return attrs


class FiltroSolicitudesSerializer(FiltroFechasSerializer):
    estado = serializers.ChoiceField(choices=SolicitudCotizacion.Estado.choices, required=False)
    producto_id = serializers.IntegerField(min_value=1, required=False)
    cliente_id = serializers.IntegerField(min_value=1, required=False)


class MedidaField(serializers.DecimalField):
    def __init__(self, **kwargs):
        super().__init__(max_digits=6, decimal_places=2, min_value=Decimal("0.01"), **kwargs)


class CrearSolicitudSerializer(serializers.Serializer):
    producto_id = serializers.IntegerField(min_value=1)
    opciones_ids = serializers.ListField(child=serializers.IntegerField(min_value=1), default=list)
    ancho_cm = MedidaField(required=False)
    alto_cm = MedidaField(required=False)
    profundidad_cm = MedidaField(required=False)
    croquis = serializers.ImageField(required=False)
    direccion_obra = serializers.CharField(max_length=150, required=False)
    fecha = serializers.DateField(required=False)
    horario = serializers.TimeField(required=False)

    validate_croquis = staticmethod(validar_imagen)

    def create(self, validated_data):
        return registrar_solicitud(**validated_data)


class SolicitudSerializer(serializers.ModelSerializer):
    cliente_id = serializers.IntegerField(read_only=True)
    cliente_nombre = serializers.SerializerMethodField()
    cliente_email = serializers.CharField(source="cliente.usuario.email", read_only=True)
    cliente_telefono = serializers.CharField(source="cliente.usuario.telefono", read_only=True)
    cliente_direccion = serializers.CharField(source="cliente.direccion", read_only=True)
    producto_id = serializers.IntegerField(read_only=True)
    producto_nombre = serializers.CharField(source="producto.nombre", read_only=True)
    categoria_nombre = serializers.CharField(source="producto.categoria.nombre", read_only=True)
    requiere_visita = serializers.BooleanField(
        source="producto.categoria.requiere_visita", read_only=True
    )
    opciones_ids = serializers.PrimaryKeyRelatedField(source="opciones", many=True, read_only=True)
    opciones_detalle = serializers.SerializerMethodField()
    visitas_ids = serializers.PrimaryKeyRelatedField(source="visitas", many=True, read_only=True)
    croquis = serializers.SerializerMethodField()
    medidas_completas = serializers.SerializerMethodField()

    class Meta:
        model = SolicitudCotizacion
        fields = (
            "id", "cliente_id", "cliente_nombre", "cliente_email", "cliente_telefono",
            "cliente_direccion", "producto_id", "producto_nombre", "categoria_nombre",
            "requiere_visita", "opciones_ids", "opciones_detalle", "visitas_ids",
            "fecha_registro", "ancho_cm", "alto_cm", "profundidad_cm", "croquis",
            "precio_estimado", "estado", "medidas_completas",
        )

    def get_cliente_nombre(self, solicitud):
        return solicitud.cliente.usuario.get_full_name() or solicitud.cliente.usuario.email

    def get_opciones_detalle(self, solicitud):
        return [
            {"id": opcion.id, "tipo": opcion.tipo, "valor": opcion.valor}
            for opcion in solicitud.opciones.all()
        ]

    def get_croquis(self, solicitud):
        if solicitud.croquis:
            nombre = solicitud.croquis.name
            if nombre.startswith(("http://", "https://", "ik:")):
                return solicitud.croquis.url
            return reverse("solicitudes:croquis", args=[solicitud.pk], request=self.context.get("request"))
        return None

    def get_medidas_completas(self, solicitud):
        return medidas_para_cotizar(solicitud) is not None
