from decimal import Decimal

from rest_framework import serializers

from apps.solicitudes.serializers import FiltroFechasSerializer

from .models import Pedido


class PedidoSerializer(serializers.ModelSerializer):
    cotizacion_id = serializers.IntegerField(read_only=True)
    solicitud_id = serializers.IntegerField(source="cotizacion.solicitud_id", read_only=True)
    producto_id = serializers.IntegerField(source="cotizacion.solicitud.producto_id", read_only=True)
    producto_nombre = serializers.CharField(
        source="cotizacion.solicitud.producto.nombre", read_only=True
    )
    cliente_id = serializers.IntegerField(source="cotizacion.solicitud.cliente_id", read_only=True)
    cliente_nombre = serializers.SerializerMethodField()

    class Meta:
        model = Pedido
        fields = (
            "id", "cotizacion_id", "solicitud_id", "cliente_id", "cliente_nombre", "producto_id",
            "producto_nombre", "monto", "anticipo", "fecha_entrega_estimada", "fecha_registro",
            "estado",
        )

    def get_cliente_nombre(self, pedido):
        usuario = pedido.cotizacion.solicitud.cliente.usuario
        return usuario.get_full_name() or usuario.email


class RegistrarPedidoSerializer(serializers.Serializer):
    cotizacion_id = serializers.IntegerField(min_value=1)
    anticipo = serializers.DecimalField(max_digits=8, decimal_places=2, min_value=Decimal("0"))
    fecha_entrega_estimada = serializers.DateField()


class CambiarEstadoPedidoSerializer(serializers.Serializer):
    estado = serializers.ChoiceField(choices=Pedido.Estado.choices)


class FiltrosPedidosSerializer(FiltroFechasSerializer):
    estado = serializers.ChoiceField(choices=Pedido.Estado.choices, required=False)
    producto_id = serializers.IntegerField(min_value=1, required=False)
    cliente_id = serializers.IntegerField(min_value=1, required=False)
