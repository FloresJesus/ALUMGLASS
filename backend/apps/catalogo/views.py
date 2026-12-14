from django.db import transaction
from django.db.models import Prefetch
from django.shortcuts import get_object_or_404
from rest_framework import generics, serializers, status
from rest_framework.parsers import FormParser, MultiPartParser
from rest_framework.permissions import SAFE_METHODS, AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.usuarios.permissions import EsAdministrador, EsCliente, es_administrador

from .models import Categoria, Favorito, OpcionPersonalizacion, Producto
from .services import calcular_precio_estimado, seleccionar_opciones
from .serializers import (
    CategoriaSerializer,
    EstimacionSerializer,
    FavoritoSerializer,
    FotografiaSerializer,
    OpcionSerializer,
    ProductoDetalleSerializer,
    ProductoEscrituraSerializer,
    ProductoResumenSerializer,
)


class LecturaPublica:
    def get_permissions(self):
        permiso = AllowAny if self.request.method in SAFE_METHODS else EsAdministrador
        return [permiso()]


class CategoriasView(LecturaPublica, generics.ListCreateAPIView):
    queryset = Categoria.objects.order_by("nombre", "id")
    serializer_class = CategoriaSerializer


class CategoriaView(generics.UpdateAPIView):
    permission_classes = [EsAdministrador]
    http_method_names = ["patch", "options"]
    queryset = Categoria.objects.all()
    serializer_class = CategoriaSerializer


class FiltrosProducto(serializers.Serializer):
    buscar = serializers.CharField(required=False, max_length=100, allow_blank=True)
    categoria_id = serializers.IntegerField(required=False, min_value=1)
    activo = serializers.BooleanField(required=False)


def productos_para_detalle(incluir_inactivos=False):
    opciones = OpcionPersonalizacion.objects.order_by("tipo", "valor", "id")
    if not incluir_inactivos:
        opciones = opciones.filter(activo=True)
    return Producto.objects.select_related("categoria").prefetch_related(
        "fotografias", Prefetch("opciones", queryset=opciones, to_attr="opciones_visibles")
    )


class ProductosView(LecturaPublica, generics.ListCreateAPIView):
    def get_queryset(self):
        filtro = FiltrosProducto(data=self.request.query_params.dict())
        filtro.is_valid(raise_exception=True)
        datos = filtro.validated_data
        activo = datos.get("activo", True) if es_administrador(self.request.user) else True
        productos = Producto.objects.select_related("categoria").prefetch_related("fotografias")
        productos = productos.filter(activo=activo)
        if categoria_id := datos.get("categoria_id"):
            productos = productos.filter(categoria_id=categoria_id)
        if nombre := datos.get("buscar"):
            productos = productos.filter(nombre__icontains=nombre)
        return productos.order_by("nombre", "id")

    def get_serializer_class(self):
        if self.request.method == "POST":
            return ProductoEscrituraSerializer
        return ProductoResumenSerializer

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        producto = serializer.save()
        producto = productos_para_detalle(incluir_inactivos=True).get(pk=producto.pk)
        datos = ProductoDetalleSerializer(producto, context=self.get_serializer_context()).data
        return Response(datos, status=status.HTTP_201_CREATED)


class ProductoView(LecturaPublica, generics.RetrieveUpdateAPIView):
    http_method_names = ["get", "head", "patch", "options"]

    def get_queryset(self):
        administrador = es_administrador(self.request.user)
        productos = productos_para_detalle(incluir_inactivos=administrador)
        return productos if administrador else productos.filter(activo=True)

    def get_serializer_class(self):
        if self.request.method == "PATCH":
            return ProductoEscrituraSerializer
        return ProductoDetalleSerializer

    def patch(self, request, *args, **kwargs):
        producto = self.get_object()
        serializer = self.get_serializer(producto, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        producto = self.get_object()
        return Response(ProductoDetalleSerializer(producto, context=self.get_serializer_context()).data)


class EstimarPrecioView(APIView):
    permission_classes = [AllowAny]

    def post(self, request, pk):
        producto = get_object_or_404(Producto, pk=pk, activo=True)
        serializer = EstimacionSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        ids = serializer.validated_data["opciones_ids"]
        try:
            opciones = seleccionar_opciones(producto, ids)
        except serializers.ValidationError as error:
            raise serializers.ValidationError({"opciones_ids": error.detail}) from error
        return Response({
            "producto_id": producto.pk,
            "opciones_ids": ids,
            "precio_estimado": str(calcular_precio_estimado(producto, opciones)),
            "criterio": "precio_referencial",
        })


class FotografiasView(APIView):
    permission_classes = [EsAdministrador]
    parser_classes = [MultiPartParser, FormParser]

    def post(self, request, pk):
        producto = get_object_or_404(Producto, pk=pk)
        serializer = FotografiaSerializer(data=request.data, context={"request": request})
        serializer.is_valid(raise_exception=True)
        serializer.save(producto=producto)
        return Response(serializer.data, status=status.HTTP_201_CREATED)


class FotografiaView(APIView):
    permission_classes = [EsAdministrador]

    def delete(self, request, pk, foto_id):
        producto = get_object_or_404(Producto, pk=pk)
        foto = get_object_or_404(producto.fotografias, pk=foto_id)
        archivo = foto.archivo
        foto.delete()
        if archivo:
            archivo.delete(save=False)
        return Response(status=status.HTTP_204_NO_CONTENT)


class OpcionesView(APIView):
    permission_classes = [EsAdministrador]

    @transaction.atomic
    def post(self, request, pk):
        producto = get_object_or_404(Producto.objects.select_for_update(), pk=pk)
        serializer = OpcionSerializer(data=request.data, context={"producto": producto})
        serializer.is_valid(raise_exception=True)
        serializer.save(producto=producto)
        return Response(serializer.data, status=status.HTTP_201_CREATED)


class OpcionView(APIView):
    permission_classes = [EsAdministrador]

    @transaction.atomic
    def patch(self, request, pk, opcion_id):
        producto = get_object_or_404(Producto.objects.select_for_update(), pk=pk)
        opcion = get_object_or_404(producto.opciones, pk=opcion_id)
        serializer = OpcionSerializer(opcion, data=request.data, partial=True, context={"producto": producto})
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data)

    @transaction.atomic
    def delete(self, request, pk, opcion_id):
        producto = get_object_or_404(Producto.objects.select_for_update(), pk=pk)
        opcion = get_object_or_404(producto.opciones, pk=opcion_id)
        opcion.activo = False
        opcion.save(update_fields=["activo"])
        return Response(status=status.HTTP_204_NO_CONTENT)


class FavoritosView(generics.ListAPIView):
    permission_classes = [EsCliente]
    serializer_class = FavoritoSerializer

    def get_queryset(self):
        return (
            Favorito.objects.filter(cliente=self.request.user.cliente, producto__activo=True)
            .select_related("producto__categoria")
            .prefetch_related("producto__fotografias")
            .order_by("id")
        )


class FavoritoView(APIView):
    permission_classes = [EsCliente]

    def put(self, request, producto_id):
        producto = get_object_or_404(Producto, activo=True, pk=producto_id)
        favorito, creado = Favorito.objects.get_or_create(cliente=request.user.cliente, producto=producto)
        datos = FavoritoSerializer(favorito, context={"request": request}).data
        return Response(datos, status=status.HTTP_201_CREATED if creado else status.HTTP_200_OK)

    def delete(self, request, producto_id):
        Favorito.objects.filter(cliente=request.user.cliente, producto_id=producto_id).delete()
        return Response(status=status.HTTP_204_NO_CONTENT)
