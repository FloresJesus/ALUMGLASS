from datetime import datetime, time, timedelta
from zoneinfo import ZoneInfo

from django.conf import settings
from django.db.models import Q
from django.utils import timezone
from rest_framework.exceptions import ValidationError

from apps.usuarios.models import Rol, Usuario

from .models import ConfiguracionVisitas, VisitaTecnica

DIAS = ("lunes", "martes", "miercoles", "jueves", "viernes", "sabado", "domingo")


def fecha_hora_local(fecha, horario):
    return datetime.combine(fecha, horario, tzinfo=ZoneInfo(settings.VISITAS_TIME_ZONE))


def personal_activo():
    equipo = Usuario.objects.filter(groups__name=Rol.PERSONAL).values("pk")
    return Usuario.objects.filter(is_active=True, pk__in=equipo)


def turnos_configurados(config, fecha):
    if not config:
        return []
    return [time.fromisoformat(hora) for hora in config.turnos_por_dia.get(DIAS[fecha.weekday()], [])]


def reservas(fecha, excluir=None):
    return VisitaTecnica.objects.filter(
        fecha=fecha, estado__in=(VisitaTecnica.Estado.PROGRAMADA, VisitaTecnica.Estado.REALIZADA),
    ).exclude(pk=excluir)


def horarios_disponibles(fecha, visita=None):
    config = ConfiguracionVisitas.objects.filter(pk=1).first()
    ahora = timezone.now()
    equipo_activo = set(personal_activo().values_list("pk", flat=True))
    asignados = {visita.tecnico_id, visita.ayudante_id} if visita else set()
    ocupados = {}
    for hora, tecnico, ayudante in reservas(
        fecha, excluir=visita.pk if visita else None
    ).values_list("horario", "tecnico_id", "ayudante_id"):
        ocupados.setdefault(hora, set()).update((tecnico, ayudante))
    disponibles = []
    for turno in turnos_configurados(config, fecha):
        libres = equipo_activo - ocupados.get(turno, set())
        if fecha_hora_local(fecha, turno) > ahora and len(libres) >= 2 and asignados <= libres:
            disponibles.append(turno)
    return disponibles


def validar_turno(fecha, horario, ids_personal=(), visita=None):
    if not ids_personal:
        if horario not in horarios_disponibles(fecha):
            raise ValidationError({"horario": "El horario no está disponible."})
        return

    config = ConfiguracionVisitas.objects.filter(pk=1).first()
    if horario not in turnos_configurados(config, fecha) or fecha_hora_local(fecha, horario) <= timezone.now():
        raise ValidationError({"horario": "El horario no está disponible."})
    # Ambos roles comparten agenda. Se bloquea al equipo en un orden estable antes de consultar.
    equipo = list(personal_activo().select_for_update().filter(pk__in=ids_personal).order_by("pk"))
    if len(equipo) != 2:
        raise ValidationError({"personal": "Selecciona dos personas activas y distintas del grupo Personal."})
    ocupada = reservas(fecha, excluir=visita.pk if visita else None).filter(
        Q(tecnico_id__in=ids_personal) | Q(ayudante_id__in=ids_personal), horario=horario,
    )
    if ocupada.exists():
        raise ValidationError({"horario": "El técnico o el ayudante ya tiene una visita en ese horario."})


def validar_anticipacion(visita):
    config = ConfiguracionVisitas.objects.filter(pk=1).first()
    if not config:
        raise ValidationError({"detail": "El administrador debe configurar la anticipación de visitas."})
    pendiente = fecha_hora_local(visita.fecha, visita.horario) - timezone.now()
    if pendiente <= timedelta(0) or pendiente < timedelta(hours=config.anticipacion_minima_horas):
        raise ValidationError({"detail": "Ya pasó el plazo para modificar la visita."})
