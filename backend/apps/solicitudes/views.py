from pathlib import PurePath
from zoneinfo import ZoneInfo

from django.conf import settings
from django.db.models import Q
from django.db.models.functions import TruncDate
from django.http import FileResponse, Http404
from django.shortcuts import get_object_or_404, redirect
from rest_framework import generics, status
from rest_framework.permissions import IsAuthenticated, SAFE_METHODS
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.usuarios.permissions import EsCliente, es_administrador, es_cliente, es_personal

from .models import SolicitudCotizacion
from .serializers import CrearSolicitudSerializer, FiltroSolicitudesSerializer, SolicitudSerializer


def solicitudes_visibles(usuario):
    solicitudes = SolicitudCotizacion.objects.all()
    if es_administrador(usuario):
        return solicitudes
    if es_personal(usuario):
        if usuario.has_perm("solicitudes.view_solicitudcotizacion"):
            return solicitudes
        return solicitudes.filter(Q(visitas__tecnico=usuario) | Q(visitas__ayudante=usuario)).distinct()
    if es_cliente(usuario):
        return solicitudes.filter(cliente_id=usuario.pk)
    return solicitudes.none()


def croquis_privado(request):
    raise Http404


class SolicitudesView(generics.ListCreateAPIView):
    serializer_class = SolicitudSerializer

    def get_permissions(self):
        return [IsAuthenticated() if self.request.method in SAFE_METHODS else EsCliente()]

    def get_queryset(self):
        filtro = FiltroSolicitudesSerializer(data=self.request.query_params.dict())
        filtro.is_valid(raise_exception=True)
        datos = filtro.validated_data
        solicitudes = solicitudes_visibles(self.request.user).select_related(
            "cliente__usuario", "producto__categoria",
        ).alias(
            fecha_local=TruncDate("fecha_registro", tzinfo=ZoneInfo(settings.VISITAS_TIME_ZONE)),
        )
        for parametro, campo in (
            ("estado", "estado"), ("producto_id", "producto_id"), ("cliente_id", "cliente_id"),
            ("desde", "fecha_local__gte"), ("hasta", "fecha_local__lte"),
        ):
            if parametro in datos:
                solicitudes = solicitudes.filter(**{campo: datos[parametro]})
        return solicitudes.prefetch_related("opciones", "visitas").order_by("-fecha_registro", "-id")

    def create(self, request, *args, **kwargs):
        serializer = CrearSolicitudSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        solicitud = serializer.save(cliente=request.user.cliente)
        datos = self.get_serializer(solicitud).data
        return Response(datos, status=status.HTTP_201_CREATED)


class SolicitudView(generics.RetrieveAPIView):
    permission_classes = [IsAuthenticated]
    serializer_class = SolicitudSerializer

    def get_queryset(self):
        return solicitudes_visibles(self.request.user).select_related(
            "cliente__usuario", "producto__categoria",
        ).prefetch_related("opciones", "visitas")


class CroquisView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, pk):
        solicitud = get_object_or_404(solicitudes_visibles(request.user), pk=pk)
        if not solicitud.croquis:
            raise Http404
        nombre = solicitud.croquis.name
        if nombre.startswith(("http://", "https://", "ik:")):
            return redirect(solicitud.croquis.url)
        try:
            archivo = solicitud.croquis.open("rb")
        except FileNotFoundError as error:
            raise Http404 from error
        respuesta = FileResponse(archivo, as_attachment=True, filename=PurePath(archivo.name).name)
        respuesta["Cache-Control"] = "private, no-store"
        return respuesta
