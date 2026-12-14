from django.db import transaction
from django.db.models import Q
from django.shortcuts import get_object_or_404
from rest_framework import generics
from rest_framework.exceptions import ValidationError
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.usuarios.permissions import EsAdministrador, EsCliente, es_administrador, es_cliente, es_personal

from . import services
from .agenda import horarios_disponibles
from .models import ConfiguracionVisitas, VisitaTecnica
from .serializers import (
    ConfiguracionVisitasSerializer, ConfirmarVisitaSerializer, DisponibilidadSerializer,
    FiltroVisitasSerializer, MedidasVisitaSerializer, TurnoSerializer, VisitaSerializer,
)


def visitas_visibles(usuario):
    visitas = VisitaTecnica.objects.all()
    if es_administrador(usuario):
        return visitas
    if es_personal(usuario):
        return visitas.filter(Q(tecnico=usuario) | Q(ayudante=usuario))
    if es_cliente(usuario):
        return visitas.filter(solicitud__cliente_id=usuario.pk)
    return visitas.none()


class VisitaLecturaMixin:
    permission_classes = [IsAuthenticated]
    serializer_class = VisitaSerializer

    def get_queryset(self):
        return visitas_visibles(self.request.user).select_related(
            "tecnico", "ayudante", "solicitud__cliente__usuario", "solicitud__producto",
        )


class VisitasView(VisitaLecturaMixin, generics.ListAPIView):
    def get_queryset(self):
        filtro = FiltroVisitasSerializer(data=self.request.query_params.dict())
        filtro.is_valid(raise_exception=True)
        datos = filtro.validated_data
        visitas = super().get_queryset()
        for parametro, campo in (
            ("estado", "estado"), ("fecha", "fecha"), ("desde", "fecha__gte"),
            ("hasta", "fecha__lte"), ("cliente_id", "solicitud__cliente_id"),
            ("tecnico_id", "tecnico_id"), ("direccion", "direccion_obra__icontains"),
        ):
            if parametro in datos:
                visitas = visitas.filter(**{campo: datos[parametro]})
        return visitas.order_by("fecha", "horario", "id")


class VisitaView(VisitaLecturaMixin, generics.RetrieveAPIView):
    pass


class DisponibilidadView(APIView):
    permission_classes = [EsCliente | EsAdministrador]

    def get(self, request):
        filtro = DisponibilidadSerializer(data=request.query_params.dict())
        filtro.is_valid(raise_exception=True)
        fecha = filtro.validated_data["fecha"]
        visita_id = filtro.validated_data.get("visita_id")
        visita = None
        if visita_id:
            visita = get_object_or_404(
                visitas_visibles(request.user), pk=visita_id, estado=VisitaTecnica.Estado.PROGRAMADA,
            )
        turnos = horarios_disponibles(fecha, visita)
        return Response({"fecha": fecha, "horarios": [turno.isoformat(timespec="minutes") for turno in turnos]})


class ConfirmarVisitaView(APIView):
    permission_classes = [EsAdministrador]

    @transaction.atomic
    def post(self, request, pk):
        visita = get_object_or_404(VisitaTecnica.objects.select_for_update(), pk=pk)
        serializer = ConfirmarVisitaSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        services.confirmar(visita, **serializer.validated_data)
        return Response(VisitaSerializer(visita).data)


class ReprogramarVisitaView(APIView):
    permission_classes = [EsCliente]

    @transaction.atomic
    def post(self, request, pk):
        visita = get_object_or_404(
            VisitaTecnica.objects.select_for_update(of=("self",)), pk=pk, solicitud__cliente_id=request.user.pk,
        )
        serializer = TurnoSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        services.reprogramar(visita, **serializer.validated_data)
        return Response(VisitaSerializer(visita).data)


class CancelarVisitaView(APIView):
    permission_classes = [EsCliente]

    @transaction.atomic
    def post(self, request, pk):
        visita = get_object_or_404(
            VisitaTecnica.objects.select_for_update(of=("self",)), pk=pk, solicitud__cliente_id=request.user.pk,
        )
        services.cancelar(visita)
        return Response(VisitaSerializer(visita).data)


class MedidasVisitaView(APIView):
    permission_classes = [IsAuthenticated]

    @transaction.atomic
    def patch(self, request, pk):
        visita = get_object_or_404(visitas_visibles(request.user).select_for_update(of=("self",)), pk=pk)
        serializer = MedidasVisitaSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        services.registrar_medidas(visita, request.user, serializer.validated_data)
        return Response(VisitaSerializer(visita).data)


class ConfiguracionVisitasView(APIView):
    permission_classes = [EsAdministrador]

    def get(self, request):
        configuracion = ConfiguracionVisitas.objects.filter(pk=1).first()
        if configuracion is None:
            return Response({"anticipacion_minima_horas": None, "turnos_por_dia": {}})
        return Response(ConfiguracionVisitasSerializer(configuracion).data)

    @transaction.atomic
    def patch(self, request):
        serializer = ConfiguracionVisitasSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        datos = serializer.validated_data
        if "anticipacion_minima_horas" not in datos and not ConfiguracionVisitas.objects.filter(pk=1).exists():
            raise ValidationError({"anticipacion_minima_horas": "Define primero la anticipación mínima."})
        configuracion, _ = ConfiguracionVisitas.objects.update_or_create(pk=1, defaults=datos)
        return Response(ConfiguracionVisitasSerializer(configuracion).data)
