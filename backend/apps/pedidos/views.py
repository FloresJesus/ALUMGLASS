from zoneinfo import ZoneInfo

from django.conf import settings
from django.db.models import Count, Q
from django.db.models.functions import TruncDate
from rest_framework import generics, status
from rest_framework.permissions import SAFE_METHODS, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.cotizaciones.models import Cotizacion
from apps.solicitudes.models import SolicitudCotizacion
from apps.solicitudes.serializers import FiltroFechasSerializer
from apps.usuarios.permissions import EsAdministrador, es_administrador, es_cliente, es_personal
from apps.visitas.models import VisitaTecnica

from .models import Pedido
from .serializers import (
    CambiarEstadoPedidoSerializer, FiltrosPedidosSerializer, PedidoSerializer, RegistrarPedidoSerializer,
)
from .services import cambiar_estado_pedido, registrar_pedido


def pedidos_visibles(usuario):
    pedidos = Pedido.objects.select_related("cotizacion__solicitud")
    if es_administrador(usuario):
        return pedidos
    if es_personal(usuario):
        if usuario.has_perm("pedidos.view_pedido"):
            return pedidos
        return pedidos.filter(
            Q(cotizacion__solicitud__visitas__tecnico=usuario)
            | Q(cotizacion__solicitud__visitas__ayudante=usuario)
        ).distinct()
    if es_cliente(usuario):
        return pedidos.filter(cotizacion__solicitud__cliente_id=usuario.pk)
    return pedidos.none()


def filtrar_periodo(queryset, campo, datos):
    if not datos.keys() & {"desde", "hasta"}:
        return queryset
    if campo != "fecha":
        queryset = queryset.alias(fecha_local=TruncDate(campo, tzinfo=ZoneInfo(settings.VISITAS_TIME_ZONE)))
        campo = "fecha_local"
    limites = {"desde": "gte", "hasta": "lte"}
    return queryset.filter(**{
        f"{campo}__{operador}": datos[parametro]
        for parametro, operador in limites.items() if parametro in datos
    })


class PedidosView(generics.ListCreateAPIView):
    serializer_class = PedidoSerializer

    def get_permissions(self):
        return [IsAuthenticated() if self.request.method in SAFE_METHODS else EsAdministrador()]

    def get_queryset(self):
        filtros = FiltrosPedidosSerializer(data=self.request.query_params.dict())
        filtros.is_valid(raise_exception=True)
        datos = filtros.validated_data
        pedidos = filtrar_periodo(pedidos_visibles(self.request.user), "fecha_registro", datos)
        campos = {
            "estado": "estado", "cliente_id": "cotizacion__solicitud__cliente_id",
            "producto_id": "cotizacion__solicitud__producto_id",
        }
        return pedidos.filter(**{
            campo: datos[parametro] for parametro, campo in campos.items() if parametro in datos
        }).order_by("-fecha_registro", "-id")

    def create(self, request, *args, **kwargs):
        serializer = RegistrarPedidoSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        pedido, creado = registrar_pedido(**serializer.validated_data)
        return Response(
            self.get_serializer(pedido).data,
            status=status.HTTP_201_CREATED if creado else status.HTTP_200_OK,
        )


class PedidoView(generics.RetrieveAPIView):
    permission_classes = [IsAuthenticated]
    serializer_class = PedidoSerializer

    def get_queryset(self):
        return pedidos_visibles(self.request.user)


class EstadoPedidoView(APIView):
    permission_classes = [EsAdministrador]

    def post(self, request, pk):
        serializer = CambiarEstadoPedidoSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        pedido = cambiar_estado_pedido(pk, serializer.validated_data["estado"])
        return Response(PedidoSerializer(pedido).data)


class ResumenView(APIView):
    permission_classes = [EsAdministrador]

    def get(self, request):
        filtros = FiltroFechasSerializer(data=request.query_params.dict())
        filtros.is_valid(raise_exception=True)
        datos = filtros.validated_data
        recursos = {
            "solicitudes": (SolicitudCotizacion, "fecha_registro"),
            "cotizaciones": (Cotizacion, "fecha_envio"),
            "visitas": (VisitaTecnica, "fecha"),
            "pedidos": (Pedido, "fecha_registro"),
        }
        resumen = {}
        for nombre, (modelo, campo_fecha) in recursos.items():
            registros = filtrar_periodo(modelo.objects.all(), campo_fecha, datos)
            conteos = dict(registros.order_by().values_list("estado").annotate(total=Count("id")))
            estados = {estado: conteos.get(estado, 0) for estado in modelo.Estado.values}
            resumen[nombre] = {"total": sum(estados.values()), "por_estado": estados}
        return Response(resumen)
