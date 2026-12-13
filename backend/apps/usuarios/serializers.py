from django.contrib.auth.models import Group, Permission
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError
from django.db import IntegrityError
from rest_framework import serializers

from .models import Rol, Usuario
from .services import crear_cuenta


MODULOS_DELEGABLES = (
    "catalogo", "solicitudes", "visitas", "cotizaciones", "pedidos", "notificaciones",
)


class UsuarioSerializer(serializers.ModelSerializer):
    nombre = serializers.CharField(source="first_name")
    apellido = serializers.CharField(source="last_name")
    direccion = serializers.CharField(source="cliente.direccion", default=None)
    grupos = serializers.SlugRelatedField(many=True, read_only=True, source="groups", slug_field="name")
    activo = serializers.BooleanField(source="is_active")

    class Meta:
        model = Usuario
        fields = ("id", "nombre", "apellido", "email", "telefono", "direccion", "grupos", "activo")


class PersonalSerializer(UsuarioSerializer):
    permisos = serializers.PrimaryKeyRelatedField(source="user_permissions", many=True, read_only=True)

    class Meta(UsuarioSerializer.Meta):
        fields = (*UsuarioSerializer.Meta.fields, "permisos")


class CuentaSerializer(serializers.Serializer):
    nombre = serializers.CharField(source="first_name", max_length=50)
    apellido = serializers.CharField(source="last_name", max_length=50)
    email = serializers.EmailField(max_length=100)
    telefono = serializers.CharField(max_length=10)
    password = serializers.CharField(write_only=True, trim_whitespace=False, max_length=128)

    def validate_email(self, email):
        email = email.lower()
        if Usuario.objects.filter(email__iexact=email).exists():
            raise serializers.ValidationError("Ya existe una cuenta con este correo.")
        return email

    def validate(self, attrs):
        usuario = Usuario(
            first_name=attrs["first_name"], last_name=attrs["last_name"], email=attrs["email"]
        )
        try:
            validate_password(attrs["password"], usuario)
        except ValidationError as error:
            raise serializers.ValidationError({"password": error.messages}) from error
        return attrs

    def create(self, validated_data):
        try:
            return crear_cuenta(**validated_data)
        except IntegrityError:
            if Usuario.objects.filter(email__iexact=validated_data["email"]).exists():
                raise serializers.ValidationError({"email": "Ya existe una cuenta con este correo."})
            raise


class RegistroSerializer(CuentaSerializer):
    direccion = serializers.CharField(max_length=150)


class LoginSerializer(serializers.Serializer):
    email = serializers.EmailField(max_length=100)
    password = serializers.CharField(write_only=True, trim_whitespace=False, max_length=128)


class RolPersonalField(serializers.SlugRelatedField):
    def get_queryset(self):
        nombres = [Rol.PERSONAL]
        if self.context["request"].user.is_superuser:
            nombres.append(Rol.ADMINISTRADOR)
        return Group.objects.filter(name__in=nombres)


class PermisoPersonalField(serializers.PrimaryKeyRelatedField):
    def get_queryset(self):
        return Permission.objects.filter(content_type__app_label__in=MODULOS_DELEGABLES)


class PermisoPersonalSerializer(serializers.ModelSerializer):
    modulo = serializers.CharField(source="content_type.app_label")
    modelo = serializers.CharField(source="content_type.model")

    class Meta:
        model = Permission
        fields = ("id", "modulo", "modelo", "codename", "name")


class AltaPersonalSerializer(CuentaSerializer):
    rol = RolPersonalField(source="grupo", slug_field="name")
    permisos = PermisoPersonalField(many=True, required=False)
    telefono = serializers.CharField(max_length=10, required=False, allow_blank=True)


class AccesoPersonalSerializer(serializers.Serializer):
    rol = RolPersonalField(source="grupo", slug_field="name", required=False)
    permisos = PermisoPersonalField(many=True, required=False)
    activo = serializers.BooleanField(required=False)
