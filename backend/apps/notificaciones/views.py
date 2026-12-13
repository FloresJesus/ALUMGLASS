from rest_framework.generics import ListAPIView
from rest_framework.permissions import IsAuthenticated

from .models import Notificacion
from .serializers import FiltrosNotificacionSerializer, NotificacionSerializer


class NotificacionesView(ListAPIView):
    permission_classes = [IsAuthenticated]
    serializer_class = NotificacionSerializer

    def get_queryset(self):
        filtros = FiltrosNotificacionSerializer(data=self.request.query_params.dict())
        filtros.is_valid(raise_exception=True)
        return Notificacion.objects.filter(
            usuario=self.request.user, **filtros.validated_data,
        ).order_by("-fecha_envio", "-id")
