from django.conf import settings
from django.core.mail import send_mail
from django.db import transaction

from .models import Notificacion


def registrar_aviso(*, usuario, entidad, id_entidad, contenido, tipo=Notificacion.Tipo.CAMBIO_ESTADO):
    aviso = Notificacion.objects.create(
        usuario=usuario,
        entidad=entidad,
        id_entidad=id_entidad,
        tipo=tipo,
        contenido=contenido,
    )
    if usuario.email:
        def enviar_correo():
            send_mail(
                f"AlumGlass | {aviso.get_tipo_display()}", contenido,
                settings.DEFAULT_FROM_EMAIL, [usuario.email],
            )

        transaction.on_commit(enviar_correo, robust=True)
    return aviso
