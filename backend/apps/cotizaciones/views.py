from django.shortcuts import get_object_or_404
from rest_framework import generics, status
from rest_framework.permissions import SAFE_METHODS, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.solicitudes.models import SolicitudCotizacion
from apps.usuarios.permissions import EsAdministrador, EsCliente, es_administrador, es_cliente

from .models import Cotizacion
from .serializers import (
    CotizacionSerializer, CotizacionTallerSerializer, EnviarCotizacionSerializer,
    MensajeSerializer, SolicitarCambiosSerializer,
)
from .services import enviar_cotizacion, responder_cotizacion


def cotizaciones_visibles(usuario):
    if es_administrador(usuario):
        return Cotizacion.objects.all()
    if es_cliente(usuario):
        return Cotizacion.objects.filter(solicitud__cliente_id=usuario.pk)
    return Cotizacion.objects.none()


class CotizacionLecturaMixin:
    permission_classes = [IsAuthenticated]

    def get_serializer_class(self):
        return CotizacionTallerSerializer if es_administrador(self.request.user) else CotizacionSerializer


class CotizacionesSolicitudView(CotizacionLecturaMixin, generics.ListCreateAPIView):
    def get_permissions(self):
        return [IsAuthenticated() if self.request.method in SAFE_METHODS else EsAdministrador()]

    def get_queryset(self):
        usuario = self.request.user
        solicitudes = SolicitudCotizacion.objects.all()
        if not es_administrador(usuario):
            solicitudes = solicitudes.filter(cliente_id=usuario.pk) if es_cliente(usuario) else solicitudes.none()
        solicitud = get_object_or_404(solicitudes, pk=self.kwargs["solicitud_id"])
        return solicitud.cotizaciones.order_by("-fecha_envio", "-id")

    def create(self, request, *args, **kwargs):
        serializer = EnviarCotizacionSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        cotizacion, creada = enviar_cotizacion(self.kwargs["solicitud_id"], request.user, serializer.validated_data)
        return Response(
            CotizacionTallerSerializer(cotizacion).data,
            status=status.HTTP_201_CREATED if creada else status.HTTP_200_OK,
        )


class CotizacionView(CotizacionLecturaMixin, generics.RetrieveAPIView):
    def get_queryset(self):
        return cotizaciones_visibles(self.request.user)


class ResponderCotizacionView(APIView):
    permission_classes = [EsCliente]
    estado = None

    def post(self, request, pk):
        mensaje = None
        if self.estado == Cotizacion.Estado.CAMBIOS_SOLICITADOS:
            serializer = SolicitarCambiosSerializer(data=request.data)
            serializer.is_valid(raise_exception=True)
            mensaje = serializer.validated_data["mensaje"]
        cotizacion = responder_cotizacion(pk, request.user.cliente, self.estado, mensaje)
        return Response(CotizacionSerializer(cotizacion).data)


class MensajesCotizacionView(generics.ListCreateAPIView):
    permission_classes = [IsAuthenticated]
    serializer_class = MensajeSerializer

    def get_cotizacion(self):
        return get_object_or_404(
            cotizaciones_visibles(self.request.user).select_related("solicitud"),
            pk=self.kwargs["pk"],
        )

    def get_queryset(self):
        return self.get_cotizacion().mensajes.select_related(
            "autor", "cotizacion__solicitud",
        ).order_by("fecha_envio", "id")

    def perform_create(self, serializer):
        serializer.save(cotizacion=self.get_cotizacion(), autor=self.request.user)
