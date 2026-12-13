from uuid import uuid4

from django.contrib.sessions.models import Session
from django.db import transaction
from django.utils import timezone

from apps.notificaciones.models import Notificacion
from apps.notificaciones.services import registrar_aviso

from .models import Cliente, Usuario


@transaction.atomic
def crear_cuenta(*, grupo, direccion=None, permisos=(), **datos):
    usuario = Usuario.objects.create_user(username=uuid4().hex[:30], **datos)
    usuario.groups.add(grupo)
    usuario.user_permissions.set(permisos)
    if direccion is not None:
        Cliente.objects.create(usuario=usuario, direccion=direccion)
    return usuario


def registrar_cambio_de_acceso(usuario):
    if not usuario.is_active:
        sesiones = Session.objects.filter(expire_date__gte=timezone.now())
        for sesion in sesiones.iterator():
            if sesion.get_decoded().get("_auth_user_id") == str(usuario.pk):
                sesion.delete()

    registrar_aviso(
        usuario=usuario,
        entidad=Notificacion.Entidad.CUENTA,
        id_entidad=usuario.pk,
        tipo=Notificacion.Tipo.CAMBIO_ESTADO,
        contenido="Se habilitó tu acceso." if usuario.is_active else "Se deshabilitó tu acceso.",
    )
