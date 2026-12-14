from rest_framework.exceptions import PermissionDenied, ValidationError

from apps.notificaciones.models import Notificacion
from apps.notificaciones.services import registrar_aviso
from apps.usuarios.permissions import es_administrador

from .agenda import validar_anticipacion, validar_turno
from .models import VisitaTecnica


def exigir_estado(visita, *estados):
    if visita.estado not in estados:
        raise ValidationError({"estado": "La operación no está permitida en el estado actual de la visita."})


def notificar(visita, tipo):
    cambios = {
        Notificacion.Tipo.VISITA_PROGRAMADA: "Visita programada",
        Notificacion.Tipo.VISITA_REPROGRAMADA: "Visita reprogramada",
        Notificacion.Tipo.VISITA_CANCELADA: "Visita cancelada",
    }
    contenido = f"{cambios[tipo]} para el {visita.fecha:%d/%m/%Y} a las {visita.horario:%H:%M}."
    if visita.tecnico_id and visita.ayudante_id:
        contenido += f" Técnico: {visita.tecnico.get_full_name()}. Ayudante: {visita.ayudante.get_full_name()}."
    registrar_aviso(
        usuario=visita.solicitud.cliente.usuario,
        entidad=Notificacion.Entidad.VISITA,
        id_entidad=visita.pk,
        tipo=tipo,
        contenido=contenido,
    )


def confirmar(visita, *, fecha, horario, tecnico_id, ayudante_id):
    exigir_estado(visita, VisitaTecnica.Estado.PENDIENTE_ASIGNACION)
    validar_turno(fecha, horario, (tecnico_id, ayudante_id), visita)
    visita.fecha, visita.horario = fecha, horario
    visita.tecnico_id, visita.ayudante_id = tecnico_id, ayudante_id
    visita.estado = VisitaTecnica.Estado.PROGRAMADA
    visita.save(update_fields=["fecha", "horario", "tecnico", "ayudante", "estado"])
    notificar(visita, Notificacion.Tipo.VISITA_PROGRAMADA)


def reprogramar(visita, *, fecha, horario):
    exigir_estado(visita, VisitaTecnica.Estado.PROGRAMADA)
    validar_anticipacion(visita)
    if (visita.fecha, visita.horario) == (fecha, horario):
        return
    validar_turno(fecha, horario, (visita.tecnico_id, visita.ayudante_id), visita)
    visita.fecha, visita.horario = fecha, horario
    visita.save(update_fields=["fecha", "horario"])
    notificar(visita, Notificacion.Tipo.VISITA_REPROGRAMADA)


def cancelar(visita):
    if visita.estado == VisitaTecnica.Estado.CANCELADA:
        return
    exigir_estado(visita, VisitaTecnica.Estado.PROGRAMADA)
    validar_anticipacion(visita)
    visita.estado = VisitaTecnica.Estado.CANCELADA
    visita.save(update_fields=["estado"])
    # Se conserva quién estaba asignado en el historial. Una visita cancelada no ocupa el turno.
    notificar(visita, Notificacion.Tipo.VISITA_CANCELADA)


def registrar_medidas(visita, usuario, datos):
    administrador = es_administrador(usuario)
    if not administrador and visita.tecnico_id != usuario.pk:
        raise PermissionDenied("Solo el técnico asignado o un administrador puede guardar medidas.")
    estados = [VisitaTecnica.Estado.PROGRAMADA]
    if administrador:
        estados.append(VisitaTecnica.Estado.REALIZADA)
    exigir_estado(visita, *estados)
    if not datos:
        raise ValidationError({"detail": "Ingresa las medidas u observaciones."})
    campos = ("ancho_real_cm", "alto_real_cm")
    faltantes = [campo for campo in campos if datos.get(campo, getattr(visita, campo)) is None]
    if faltantes:
        raise ValidationError({campo: "Este campo es obligatorio." for campo in faltantes})
    for campo, valor in datos.items():
        setattr(visita, campo, valor)
    visita.estado = VisitaTecnica.Estado.REALIZADA
    visita.save(update_fields=[*datos, "estado"])
