from rest_framework.permissions import BasePermission

from .models import Rol


def es_administrador(usuario):
    return usuario.is_authenticated and (
        usuario.is_superuser or usuario.groups.filter(name=Rol.ADMINISTRADOR).exists()
    )


def es_cliente(usuario):
    return (
        usuario.is_authenticated
        and usuario.groups.filter(name=Rol.CLIENTE).exists()
        and hasattr(usuario, "cliente")
    )


def es_personal(usuario):
    return usuario.is_authenticated and usuario.groups.filter(name=Rol.PERSONAL).exists()


class EsAdministrador(BasePermission):
    def has_permission(self, request, view):
        return es_administrador(request.user)


class EsCliente(BasePermission):
    def has_permission(self, request, view):
        return es_cliente(request.user)
