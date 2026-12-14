"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import {
  CalendarDays,
  Check,
  CircleCheck,
  Eye,
  Loader2,
  MapPin,
  PencilLine,
  Ruler,
  Users,
  Wrench,
} from "lucide-react";

import AdminBadge from "@/components/admin/AdminBadge";
import { useToast } from "@/components/admin/ToastProvider";
import { ApiError, api } from "@/lib/api";
import type { Disponibilidad, Usuario, Visita } from "@/lib/api-types";
import { VISITA_META, fdate, timeShort } from "@/lib/labels";

const inputClass =
  "w-full rounded-lg border border-brand-border bg-surface px-2.5 py-2 text-xs font-semibold text-primary focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20 disabled:cursor-not-allowed disabled:bg-brand-light disabled:text-brand-gray";

const actionButton =
  "inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-bold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/70 disabled:cursor-not-allowed disabled:opacity-40";

function apiMessage(error: unknown): string {
  return error instanceof ApiError ? error.message : "No se pudo completar la operación.";
}

function personName(usuario: Usuario): string {
  return `${usuario.nombre} ${usuario.apellido}`.trim() || usuario.email;
}

function visitDateParts(iso: string): { day: string; month: string } {
  const date = new Date(`${iso}T12:00:00`);
  if (!iso || Number.isNaN(date.getTime())) return { day: "—", month: "" };
  return {
    day: new Intl.DateTimeFormat("es-BO", { day: "2-digit" }).format(date),
    month: new Intl.DateTimeFormat("es-BO", { month: "short" })
      .format(date)
      .replace(".", "")
      .toUpperCase(),
  };
}

/* =========================================================
   Asignación de equipo y horario (visitas pendientes)
   ========================================================= */
function AsignacionForm({
  visita,
  personal,
  onDone,
}: {
  visita: Visita;
  personal: Usuario[];
  onDone: () => void;
}) {
  const toast = useToast();
  const [fecha, setFecha] = useState(visita.fecha);
  const [disponible, setDisponible] = useState<Disponibilidad | null>(null);
  const [horario, setHorario] = useState("");
  const [tecnico, setTecnico] = useState("");
  const [ayudante, setAyudante] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const suficiente = personal.length >= 2;
  const loadingHorarios = disponible === null || disponible.fecha !== fecha;

  // Consulta los turnos libres cada vez que cambia la fecha.
  useEffect(() => {
    let active = true;

    api.disponibilidad(fecha).then(
      (data) => {
        if (!active) return;
        setDisponible(data);
        setHorario((actual) => (data.horarios.includes(actual) ? actual : (data.horarios[0] ?? "")));
        setError("");
      },
      (err) => {
        if (!active) return;
        setDisponible({ fecha, horarios: [] });
        setError(apiMessage(err));
      },
    );

    return () => {
      active = false;
    };
  }, [fecha]);

  function confirmar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    const tecnicoId = Number(tecnico);
    const ayudanteId = Number(ayudante);

    if (!fecha || !horario) {
      setError("Selecciona una fecha y un horario disponibles.");
      return;
    }
    if (!tecnicoId || !ayudanteId) {
      setError("Selecciona el técnico y el ayudante.");
      return;
    }
    if (tecnicoId === ayudanteId) {
      setError("El técnico y el ayudante deben ser personas distintas.");
      return;
    }

    setSaving(true);
    api.confirmarVisita(visita.id, {
      fecha,
      horario,
      tecnico_id: tecnicoId,
      ayudante_id: ayudanteId,
    }).then(
      () => {
        toast("Visita confirmada y programada.");
        onDone();
      },
      (err) => {
        const message = apiMessage(err);
        setError(message);
        toast(message);
      },
    ).finally(() => setSaving(false));
  }

  return (
    <form onSubmit={confirmar} className="mt-4 border-t border-brand-border/70 pt-4">
      <p className="mb-2.5 text-[11px] font-bold uppercase tracking-wide text-brand-gray">
        Programar visita
      </p>

      <div className="grid gap-2.5 sm:grid-cols-2 xl:grid-cols-4">
        <label className="grid gap-1">
          <span className="text-[11px] font-bold text-primary">Fecha</span>
          <input
            type="date"
            value={fecha}
            onChange={(event) => {
              setFecha(event.target.value);
              setHorario("");
              setError("");
            }}
            disabled={saving}
            className={inputClass}
          />
        </label>

        <label className="grid gap-1">
          <span className="text-[11px] font-bold text-primary">Horario</span>
          <select
            value={horario}
            onChange={(event) => setHorario(event.target.value)}
            disabled={saving || loadingHorarios || !suficiente || !disponible?.horarios.length}
            className={inputClass}
          >
            {loadingHorarios ? (
              <option value="">Cargando horarios…</option>
            ) : disponible && disponible.horarios.length > 0 ? (
              <>
                <option value="">Selecciona horario</option>
                {disponible.horarios.map((hora) => (
                  <option key={hora} value={hora}>
                    {timeShort(hora)} hs
                  </option>
                ))}
              </>
            ) : (
              <option value="">Sin horarios disponibles</option>
            )}
          </select>
        </label>

        <label className="grid gap-1">
          <span className="text-[11px] font-bold text-primary">Técnico</span>
          <select
            value={tecnico}
            onChange={(event) => {
              const value = event.target.value;
              setTecnico(value);
              if (value !== "" && value === ayudante) setAyudante("");
            }}
            disabled={saving || !suficiente}
            className={inputClass}
          >
            <option value="">Selecciona técnico</option>
            {personal.map((persona) => (
              <option key={persona.id} value={persona.id}>
                {personName(persona)}
              </option>
            ))}
          </select>
        </label>

        <label className="grid gap-1">
          <span className="text-[11px] font-bold text-primary">Ayudante</span>
          <select
            value={ayudante}
            onChange={(event) => setAyudante(event.target.value)}
            disabled={saving || !suficiente}
            className={inputClass}
          >
            <option value="">Selecciona ayudante</option>
            {personal
              .filter((persona) => String(persona.id) !== tecnico)
              .map((persona) => (
                <option key={persona.id} value={persona.id}>
                  {personName(persona)}
                </option>
              ))}
          </select>
        </label>
      </div>

      {!suficiente && (
        <p className="mt-2.5 text-[11px] font-semibold text-amber-700">
          Se necesitan al menos dos personas activas del grupo Personal para asignar la visita.
        </p>
      )}

      {suficiente && !loadingHorarios && disponible?.horarios.length === 0 && (
        <p className="mt-2.5 text-[11px] font-semibold text-amber-700">
          No hay turnos disponibles para esta fecha. Prueba con otro día.
        </p>
      )}

      {error && (
        <p className="mt-2.5 text-[11px] font-bold text-red-600" role="alert">
          {error}
        </p>
      )}

      <div className="mt-3 flex justify-end">
        <button
          type="submit"
          disabled={
            saving ||
            !suficiente ||
            loadingHorarios ||
            !horario ||
            !tecnico ||
            !ayudante ||
            tecnico === ayudante
          }
          className={`${actionButton} bg-primary text-white hover:bg-primary/90`}
        >
          {saving ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} />}
          {saving ? "Confirmando…" : "Confirmar visita"}
        </button>
      </div>
    </form>
  );
}

/* =========================================================
   Registro de medidas reales (visitas programadas / realizadas)
   ========================================================= */
function MedidasForm({
  visita,
  onDone,
  onCancel,
}: {
  visita: Visita;
  onDone: () => void;
  onCancel?: () => void;
}) {
  const toast = useToast();
  const [ancho, setAncho] = useState(visita.ancho_real_cm ?? "");
  const [alto, setAlto] = useState(visita.alto_real_cm ?? "");
  const [observaciones, setObservaciones] = useState(visita.observaciones ?? "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  function registrar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    const anchoNumero = Number(ancho);
    const altoNumero = Number(alto);

    if (!Number.isFinite(anchoNumero) || anchoNumero <= 0) {
      setError("Ingresa un ancho real mayor a cero.");
      return;
    }
    if (!Number.isFinite(altoNumero) || altoNumero <= 0) {
      setError("Ingresa un alto real mayor a cero.");
      return;
    }

    setSaving(true);
    api.registrarMedidas(visita.id, {
      ancho_real_cm: anchoNumero.toFixed(2),
      alto_real_cm: altoNumero.toFixed(2),
      observaciones: observaciones.trim(),
    }).then(
      () => {
        toast("Medidas registradas. La visita quedó como realizada.");
        onDone();
      },
      (err) => {
        const message = apiMessage(err);
        setError(message);
        toast(message);
      },
    ).finally(() => setSaving(false));
  }

  return (
    <form onSubmit={registrar} className="mt-4 border-t border-brand-border/70 pt-4">
      <p className="mb-2.5 text-[11px] font-bold uppercase tracking-wide text-brand-gray">
        Medidas reales en obra
      </p>

      <div className="grid gap-2.5 sm:grid-cols-3">
        <label className="grid gap-1">
          <span className="text-[11px] font-bold text-primary">Ancho real (cm)</span>
          <input
            type="number"
            min={0}
            step="0.01"
            required
            value={ancho}
            onChange={(event) => setAncho(event.target.value)}
            disabled={saving}
            placeholder="0.00"
            className={inputClass}
          />
        </label>

        <label className="grid gap-1">
          <span className="text-[11px] font-bold text-primary">Alto real (cm)</span>
          <input
            type="number"
            min={0}
            step="0.01"
            required
            value={alto}
            onChange={(event) => setAlto(event.target.value)}
            disabled={saving}
            placeholder="0.00"
            className={inputClass}
          />
        </label>

        <label className="grid gap-1 sm:col-span-3">
          <span className="text-[11px] font-bold text-primary">Observaciones (opcional)</span>
          <textarea
            value={observaciones}
            onChange={(event) => setObservaciones(event.target.value)}
            rows={2}
            maxLength={2000}
            disabled={saving}
            placeholder="Detalles del vano, novedades en obra…"
            className={`${inputClass} resize-y`}
          />
        </label>
      </div>

      {error && (
        <p className="mt-2.5 text-[11px] font-bold text-red-600" role="alert">
          {error}
        </p>
      )}

      <div className="mt-3 flex flex-wrap justify-end gap-2">
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            disabled={saving}
            className={`${actionButton} text-brand-gray hover:bg-brand-light hover:text-primary`}
          >
            Cancelar
          </button>
        )}
        <button
          type="submit"
          disabled={saving}
          className={`${actionButton} bg-accent text-white shadow-lg shadow-accent/25 hover:bg-[#1f7db5]`}
        >
          {saving ? <Loader2 size={14} className="animate-spin" /> : <CircleCheck size={14} />}
          {saving ? "Guardando…" : "Registrar medidas"}
        </button>
      </div>
    </form>
  );
}

function MedidasResumen({ visita }: { visita: Visita }) {
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-brand-gray">
      <span className="flex items-center gap-1.5">
        <Ruler size={14} />
        {visita.ancho_real_cm ?? "—"} × {visita.alto_real_cm ?? "—"} cm
      </span>
      {visita.observaciones.trim() && (
        <span className="w-full sm:w-auto">Observaciones: {visita.observaciones}</span>
      )}
    </div>
  );
}

/* =========================================================
   Agenda de visitas técnicas
   ========================================================= */
export default function VisitasView() {
  const toast = useToast();

  const [visitas, setVisitas] = useState<Visita[]>([]);
  const [personal, setPersonal] = useState<Usuario[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [reloadToken, setReloadToken] = useState(0);
  const [corrigiendo, setCorrigiendo] = useState<number | null>(null);

  // Carga inicial de la agenda y del equipo disponible.
  useEffect(() => {
    let active = true;

    Promise.all([api.visitas(), api.personal("Personal")]).then(
      ([listaVisitas, equipo]) => {
        if (!active) return;
        setVisitas(listaVisitas);
        setPersonal(equipo.filter((persona) => persona.activo));
        setLoadError("");
        setLoading(false);
      },
      (error) => {
        if (!active) return;
        setLoadError(apiMessage(error));
        setLoading(false);
        toast(apiMessage(error));
      },
    );

    return () => {
      active = false;
    };
  }, [reloadToken, toast]);

  const ordenadas = useMemo(
    () =>
      [...visitas].sort((a, b) =>
        a.fecha === b.fecha
          ? a.horario.localeCompare(b.horario)
          : a.fecha.localeCompare(b.fecha),
      ),
    [visitas],
  );

  const pendientes = visitas.filter((visita) => visita.estado === "pendiente_asignacion").length;
  const programadas = visitas.filter((visita) => visita.estado === "programada").length;

  function reload() {
    setReloadToken((token) => token + 1);
  }

  function onMutated() {
    setCorrigiendo(null);
    reload();
  }

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* ================= HERRAMIENTAS ================= */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs font-bold text-brand-gray">
          {visitas.length} visitas registradas · {pendientes} pendientes · {programadas}{" "}
          programadas
        </p>

        <span className="inline-flex items-center gap-2 rounded-full bg-brand-light px-3 py-1.5 text-[11px] font-bold text-brand-gray">
          <Users size={14} />
          Equipo de {personal.length} personas
        </span>
      </div>

      {/* ================= AGENDA ================= */}
      {loading ? (
        <div className="grid place-items-center rounded-2xl border border-brand-border bg-surface px-6 py-14 text-center shadow-sm">
          <Loader2 size={22} className="animate-spin text-accent" />
          <p className="mt-3 text-sm font-semibold text-brand-gray">Cargando agenda de visitas…</p>
        </div>
      ) : loadError ? (
        <div className="grid place-items-center gap-3 rounded-2xl border border-brand-border bg-surface px-6 py-14 text-center shadow-sm">
          <p className="text-sm font-semibold text-brand-gray">{loadError}</p>
          <button
            type="button"
            onClick={() => {
              setLoading(true);
              reload();
            }}
            className={`${actionButton} border border-brand-border text-primary hover:border-accent hover:text-accent`}
          >
            Reintentar
          </button>
        </div>
      ) : ordenadas.length === 0 ? (
        <div className="grid place-items-center rounded-2xl border border-brand-border bg-surface px-6 py-14 text-center shadow-sm">
          <span className="grid h-12 w-12 place-items-center rounded-full bg-brand-light text-brand-gray">
            <CalendarDays size={22} />
          </span>
          <h2 className="mt-3 text-base font-bold text-primary">No hay visitas registradas</h2>
          <p className="mt-1 text-sm text-brand-gray">
            Cuando un cliente solicite medición en obra aparecerá aquí.
          </p>
        </div>
      ) : (
        <div className="grid gap-3">
          {ordenadas.map((visita) => {
            const partes = visitDateParts(visita.fecha);
            const meta = VISITA_META[visita.estado];

            return (
              <section
                key={visita.id}
                className="rounded-2xl border border-brand-border bg-surface p-4 shadow-sm sm:p-5"
              >
                <div className="flex flex-wrap items-start gap-4">
                  <span
                    className="grid w-14 shrink-0 place-items-center rounded-xl bg-sky-50 py-2 leading-tight text-sky-700"
                    title={fdate(visita.fecha)}
                  >
                    <b className="text-lg font-bold">{partes.day}</b>
                    <span className="text-[10px] font-bold uppercase tracking-wide text-sky-600">
                      {partes.month}
                    </span>
                  </span>

                  <div className="min-w-0 grow">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-base font-bold text-primary">{visita.cliente_nombre}</h2>
                      <AdminBadge label={meta.label} tone={meta.tone} />
                    </div>
                    <p className="text-xs text-brand-gray">
                      #{visita.id} · {visita.producto_nombre}
                    </p>
                    <p className="mt-1 flex items-center gap-1.5 text-xs text-brand-gray">
                      <MapPin size={13} />
                      {visita.direccion_obra || "Sin dirección de obra"}
                    </p>

                    {(visita.tecnico_nombre || visita.ayudante_nombre) && (
                      <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-brand-gray">
                        <span className="flex items-center gap-1.5">
                          <Wrench size={13} />
                          Técnico: {visita.tecnico_nombre ?? "Sin asignar"}
                        </span>
                        <span className="flex items-center gap-1.5">
                          <Users size={13} />
                          Ayudante: {visita.ayudante_nombre ?? "Sin asignar"}
                        </span>
                      </p>
                    )}
                  </div>

                  <div className="flex shrink-0 flex-col items-start gap-2 sm:items-end">
                    <span className="text-xs font-bold text-primary">
                      {timeShort(visita.horario)} hs
                    </span>
                    <Link
                      href={`/admin/solicitudes?req=${visita.solicitud_id}`}
                      className="inline-flex items-center gap-1 text-[11px] font-bold text-accent hover:underline"
                    >
                      <Eye size={13} />
                      Ver solicitud
                    </Link>
                  </div>
                </div>

                {visita.estado === "pendiente_asignacion" && (
                  <AsignacionForm visita={visita} personal={personal} onDone={onMutated} />
                )}

                {visita.estado === "programada" && (
                  <MedidasForm visita={visita} onDone={onMutated} />
                )}

                {visita.estado === "realizada" && (
                  <div className="mt-4 border-t border-brand-border/70 pt-4">
                    <MedidasResumen visita={visita} />
                    <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
                      <span className="flex items-center gap-1.5 text-[11px] text-brand-gray">
                        <Check size={13} className="text-emerald-600" />
                        Medición completada el {fdate(visita.fecha)}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setCorrigiendo((actual) => (actual === visita.id ? null : visita.id))
                        }
                        className={`${actionButton} border border-brand-border text-primary hover:border-accent hover:text-accent`}
                      >
                        <PencilLine size={14} />
                        {corrigiendo === visita.id ? "Ocultar corrección" : "Corregir medidas"}
                      </button>
                    </div>

                    {corrigiendo === visita.id && (
                      <MedidasForm
                        visita={visita}
                        onDone={onMutated}
                        onCancel={() => setCorrigiendo(null)}
                      />
                    )}
                  </div>
                )}

                {visita.estado === "cancelada" && (
                  <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-brand-border/70 pt-4 text-xs text-brand-gray">
                    <span className="font-semibold text-red-600">Visita cancelada por el cliente.</span>
                    {(visita.tecnico_nombre || visita.ayudante_nombre) && (
                      <span className="flex items-center gap-1.5">
                        <Wrench size={13} />
                        {visita.tecnico_nombre ?? "Sin técnico"} +{" "}
                        {visita.ayudante_nombre ?? "Sin ayudante"}
                      </span>
                    )}
                  </div>
                )}
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
