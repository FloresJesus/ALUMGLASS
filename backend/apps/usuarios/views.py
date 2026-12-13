from django.contrib.auth import authenticate, login, logout
from django.contrib.auth.models import Group, Permission
from django.db import transaction
from django.db.models import Q, Value
from django.db.models.functions import Concat
from django.middleware.csrf import get_token
from django.shortcuts import get_object_or_404
from django.utils.decorators import method_decorator
from django.views.decorators.csrf import csrf_protect
from rest_framework import status
from rest_framework.generics import ListAPIView
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import Rol, Usuario
from .permissions import EsAdministrador
from .serializers import (
    AccesoPersonalSerializer,
    AltaPersonalSerializer,
    LoginSerializer,
    MODULOS_DELEGABLES,
    PermisoPersonalSerializer,
    PersonalSerializer,
    RegistroSerializer,
    UsuarioSerializer,
)
from .services import registrar_cambio_de_acceso


class CsrfView(APIView):
    permission_classes = [AllowAny]
    authentication_classes = []

    def get(self, request):
        return Response({"csrf_token": get_token(request)}, headers={"Cache-Control": "no-store"})


@method_decorator(csrf_protect, name="dispatch")
class RegistroView(APIView):
    permission_classes = [AllowAny]
    authentication_classes = []

    def post(self, request):
        serializer = RegistroSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        usuario = serializer.save(grupo=Group.objects.get(name=Rol.CLIENTE))
        return Response(UsuarioSerializer(usuario).data, status=status.HTTP_201_CREATED)


@method_decorator(csrf_protect, name="dispatch")
class LoginView(APIView):
    permission_classes = [AllowAny]
    authentication_classes = []

    def post(self, request):
        serializer = LoginSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        email = serializer.validated_data["email"]
        correos = list(
            Usuario.objects.filter(email__iexact=email).values_list("email", flat=True)[:2]
        )
        # Las cuentas anteriores al registro por API pueden conservar mayúsculas.
        correo = correos[0] if len(correos) == 1 else email
        usuario = authenticate(request, email=correo, password=serializer.validated_data["password"])
        if usuario is None:
            return Response(
                {"detail": "Correo o contraseña incorrectos."}, status=status.HTTP_400_BAD_REQUEST
            )
        login(request, usuario)
        datos = UsuarioSerializer(usuario).data
        datos["csrf_token"] = get_token(request)
        return Response(datos, headers={"Cache-Control": "no-store"})


class LogoutView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        logout(request)
        return Response(status=status.HTTP_204_NO_CONTENT)


class MeView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        return Response(UsuarioSerializer(request.user).data, headers={"Cache-Control": "no-store"})


class PersonalView(APIView):
    permission_classes = [EsAdministrador]

    def get(self, request):
        roles = [Rol.PERSONAL, Rol.ADMINISTRADOR]
        usuarios = Usuario.objects.filter(groups__name__in=roles)
        if rol := request.query_params.get("rol"):
            usuarios = usuarios.filter(groups__name=rol)
        if nombre := request.query_params.get("nombre"):
            usuarios = usuarios.alias(
                nombre_completo=Concat("first_name", Value(" "), "last_name")
            ).filter(
                Q(nombre_completo__icontains=nombre) | Q(email__icontains=nombre)
            )
        usuarios = usuarios.distinct().order_by("first_name", "last_name", "id")
        usuarios = usuarios.prefetch_related("groups", "user_permissions")
        return Response(PersonalSerializer(usuarios, many=True).data)

    def post(self, request):
        serializer = AltaPersonalSerializer(data=request.data, context={"request": request})
        serializer.is_valid(raise_exception=True)
        usuario = serializer.save(is_staff=True)
        return Response(PersonalSerializer(usuario).data, status=status.HTTP_201_CREATED)


class PermisosPersonalView(ListAPIView):
    permission_classes = [EsAdministrador]
    serializer_class = PermisoPersonalSerializer
    queryset = (
        Permission.objects.filter(content_type__app_label__in=MODULOS_DELEGABLES)
        .select_related("content_type")
        .order_by("content_type__app_label", "content_type__model", "codename")
    )


class AccesoPersonalView(APIView):
    permission_classes = [EsAdministrador]

    @transaction.atomic
    def patch(self, request, pk):
        roles = [Rol.PERSONAL, Rol.ADMINISTRADOR]
        if not request.user.is_superuser:
            roles = [Rol.PERSONAL]
        candidatos = Usuario.objects.filter(groups__name__in=roles)
        if not request.user.is_superuser:
            candidatos = candidatos.exclude(groups__name=Rol.ADMINISTRADOR)
        personal = Usuario.objects.select_for_update().filter(
            pk__in=candidatos.values("pk"), is_superuser=False,
        ).exclude(pk=request.user.pk)
        usuario = get_object_or_404(personal, pk=pk)
        serializer = AccesoPersonalSerializer(data=request.data, context={"request": request})
        serializer.is_valid(raise_exception=True)
        datos = serializer.validated_data

        if "grupo" in datos:
            usuario.groups.set([datos["grupo"]])
        if "permisos" in datos:
            usuario.user_permissions.set(datos["permisos"])
        if "activo" in datos and datos["activo"] != usuario.is_active:
            usuario.is_active = datos["activo"]
            usuario.save(update_fields=["is_active"])
            registrar_cambio_de_acceso(usuario)
        return Response(PersonalSerializer(usuario).data)
