from decimal import Decimal

from rest_framework import serializers

from .models import Cotizacion, Mensaje


class CotizacionSerializer(serializers.ModelSerializer):
    solicitud_id = serializers.IntegerField(read_only=True)

    class Meta:
        model = Cotizacion
        fields = ("id", "solicitud_id", "precio_final", "fecha_entrega_estimada", "fecha_envio", "estado")


class CotizacionTallerSerializer(CotizacionSerializer):
    administrador_id = serializers.IntegerField(read_only=True)

    class Meta(CotizacionSerializer.Meta):
        fields = (*CotizacionSerializer.Meta.fields, "administrador_id", "costo_final")


class EnviarCotizacionSerializer(serializers.Serializer):
    costo_final = serializers.DecimalField(max_digits=8, decimal_places=2, min_value=Decimal("0"))
    precio_final = serializers.DecimalField(max_digits=8, decimal_places=2, min_value=Decimal("0"))
    fecha_entrega_estimada = serializers.DateField()


class SolicitarCambiosSerializer(serializers.Serializer):
    mensaje = serializers.CharField(max_length=3000)


class MensajeSerializer(serializers.ModelSerializer):
    autor_id = serializers.IntegerField(read_only=True)
    autor_nombre = serializers.CharField(read_only=True, source="autor.get_full_name")
    remitente = serializers.SerializerMethodField()
    texto = serializers.CharField(max_length=3000)

    class Meta:
        model = Mensaje
        fields = ("id", "autor_id", "autor_nombre", "remitente", "texto", "fecha_envio")

    def get_remitente(self, mensaje):
        return "cliente" if mensaje.autor_id == mensaje.cotizacion.solicitud.cliente_id else "taller"
