from rest_framework import serializers

from apps.solicitudes.serializers import FiltroFechasSerializer, MedidaField

from .agenda import DIAS
from .models import ConfiguracionVisitas, VisitaTecnica


class VisitaSerializer(serializers.ModelSerializer):
    solicitud_id = serializers.IntegerField(read_only=True)
    tecnico_id = serializers.IntegerField(read_only=True, allow_null=True)
    ayudante_id = serializers.IntegerField(read_only=True, allow_null=True)
    tecnico_nombre = serializers.CharField(source="tecnico.get_full_name", default=None)
    ayudante_nombre = serializers.CharField(source="ayudante.get_full_name", default=None)
    cliente_id = serializers.IntegerField(source="solicitud.cliente_id", read_only=True)
    cliente_nombre = serializers.SerializerMethodField()
    producto_id = serializers.IntegerField(source="solicitud.producto_id", read_only=True)
    producto_nombre = serializers.CharField(source="solicitud.producto.nombre", read_only=True)
    solicitud_estado = serializers.CharField(source="solicitud.estado", read_only=True)

    class Meta:
        model = VisitaTecnica
        fields = (
            "id", "solicitud_id", "cliente_id", "cliente_nombre", "producto_id", "producto_nombre",
            "solicitud_estado", "tecnico_id", "tecnico_nombre", "ayudante_id", "ayudante_nombre",
            "direccion_obra", "fecha", "horario", "estado", "ancho_real_cm", "alto_real_cm",
            "observaciones",
        )

    def get_cliente_nombre(self, visita):
        usuario = visita.solicitud.cliente.usuario
        return usuario.get_full_name() or usuario.email


class DisponibilidadSerializer(serializers.Serializer):
    fecha = serializers.DateField()
    visita_id = serializers.IntegerField(min_value=1, required=False)


class FiltroVisitasSerializer(FiltroFechasSerializer):
    fecha = serializers.DateField(required=False)
    cliente_id = serializers.IntegerField(min_value=1, required=False)
    tecnico_id = serializers.IntegerField(min_value=1, required=False)
    direccion = serializers.CharField(required=False, max_length=150)
    estado = serializers.ChoiceField(choices=VisitaTecnica.Estado.choices, required=False)


class TurnoSerializer(serializers.Serializer):
    fecha = serializers.DateField()
    horario = serializers.TimeField()


class ConfirmarVisitaSerializer(TurnoSerializer):
    tecnico_id = serializers.IntegerField(min_value=1)
    ayudante_id = serializers.IntegerField(min_value=1)


class MedidasVisitaSerializer(serializers.Serializer):
    ancho_real_cm = MedidaField(required=False)
    alto_real_cm = MedidaField(required=False)
    observaciones = serializers.CharField(required=False, allow_blank=True, max_length=2000)


class ConfiguracionVisitasSerializer(serializers.ModelSerializer):
    anticipacion_minima_horas = serializers.IntegerField(min_value=0, max_value=32767, required=False)
    turnos_por_dia = serializers.DictField(
        child=serializers.ListField(child=serializers.TimeField(input_formats=["%H:%M"]), max_length=48),
        required=False,
    )

    class Meta:
        model = ConfiguracionVisitas
        fields = ("anticipacion_minima_horas", "turnos_por_dia")

    def validate_turnos_por_dia(self, datos):
        errores = {}
        for dia, turnos in datos.items():
            if dia not in DIAS:
                errores[dia] = "Día de la semana inválido."
            elif len(turnos) != len(set(turnos)):
                errores[dia] = "Hay horarios repetidos."
        if errores:
            raise serializers.ValidationError(errores)
        return {dia: [hora.isoformat(timespec="minutes") for hora in sorted(turnos)] for dia, turnos in datos.items()}
