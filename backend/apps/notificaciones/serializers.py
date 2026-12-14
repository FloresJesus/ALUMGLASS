from rest_framework import serializers

from .models import Notificacion


class NotificacionSerializer(serializers.ModelSerializer):
    class Meta:
        model = Notificacion
        fields = ("id", "entidad", "id_entidad", "tipo", "contenido", "fecha_envio")


class FiltrosNotificacionSerializer(serializers.Serializer):
    entidad = serializers.ChoiceField(choices=Notificacion.Entidad.choices, required=False)
    tipo = serializers.ChoiceField(choices=Notificacion.Tipo.choices, required=False)
