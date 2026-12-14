"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import {
  CalendarDays,
  ChartColumn,
  ChevronRight,
  Inbox,
  Plus,
  RefreshCw,
  Wrench,
} from "lucide-react";

import AdminBadge from "@/components/admin/AdminBadge";
import { api } from "@/lib/api";
import type {
  Pedido,
  ProductoResumen,
  ResumenAdmin,
  ResumenEstados,
  Solicitud,
  Visita,
} from "@/lib/api-types";
import {
  COTIZACION_META,
  PEDIDO_META,
  SOLICITUD_META,
  VISITA_META,
  categoryImage,
  fdate,
  money,
  timeShort,
  type Tone,
} from "@/lib/labels";

type DashboardData = {
  resumen: ResumenAdmin;
  solicitudes: Solicitud[];
  visitas: Visita[];
  pedidos: Pedido[];
  productos: ProductoResumen[];
};

type BadgeMeta = { label: string; tone: Tone };

const FLOW_GROUPS: {
  title: string;
  data: (resumen: ResumenAdmin) => ResumenEstados;
  meta: Record<string, BadgeMeta>;
}[] = [
  {
    title: "Solicitudes",
    data: (resumen) => resumen.solicitudes,
    meta: SOLICITUD_META as Record<string, BadgeMeta>,
  },
  {
    title: "Cotizaciones",
    data: (resumen) => resumen.cotizaciones,
    meta: COTIZACION_META as Record<string, BadgeMeta>,
  },
  {
    title: "Visitas",
    data: (resumen) => resumen.visitas,
    meta: VISITA_META as Record<string, BadgeMeta>,
  },
  {
    title: "Pedidos",
    data: (resumen) => resumen.pedidos,
    meta: PEDIDO_META as Record<string, BadgeMeta>,
  },
];

function dayNumber(iso: string | null | undefined): string {
  if (!iso) return "—";
  const date = new Date(/^\d{4}-\d{2}-\d{2}$/.test(iso) ? `${iso}T12:00:00` : iso);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("es-BO", { day: "2-digit" }).format(date);
}

function monthShort(iso: string | null | undefined): string {
  if (!iso) return "";
  const date = new Date(/^\d{4}-\d{2}-\d{2}$/.test(iso) ? `${iso}T12:00:00` : iso);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("es-BO", { month: "short" }).format(date).replace(".", "");
}

/* =========================================================
   Panel de administración · Resumen general
   ========================================================= */
export default function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- recarga manual de datos del panel
    setLoading(true);
    setError(null);

    async function load() {
      try {
        const [resumen, solicitudes, visitas, pedidos, productos] = await Promise.all([
          api.resumen(),
          api.solicitudes(),
          api.visitas(),
          api.pedidos(),
          api.productos({ activo: true }),
        ]);
        if (!active) return;
        setData({ resumen, solicitudes, visitas, pedidos, productos });
      } catch (err) {
        if (!active) return;
        setError(err instanceof Error ? err.message : "No se pudo cargar el resumen.");
      } finally {
        if (active) setLoading(false);
      }
    }

    void load();
    return () => {
      active = false;
    };
  }, [reloadKey]);

  if (loading) {
    return (
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map((item) => (
          <div
            key={item}
            className="h-[128px] animate-pulse rounded-2xl border border-brand-border bg-surface shadow-sm"
          />
        ))}
        <div className="h-56 animate-pulse rounded-2xl border border-brand-border bg-surface shadow-sm sm:col-span-2 xl:col-span-4" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="rounded-2xl border border-brand-border bg-surface p-6 text-center shadow-sm sm:p-8">
        <h2 className="text-base font-bold text-primary">No se pudo cargar el panel</h2>
        <p className="mt-1 text-sm text-brand-gray">
          {error ?? "Ocurrió un error al consultar los datos."}
        </p>
        <button
          type="button"
          onClick={() => setReloadKey((value) => value + 1)}
          className="mt-4 inline-flex items-center justify-center gap-2 rounded-lg bg-accent px-4 py-2 text-xs font-bold text-white transition hover:bg-[#1f7db5] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/70"
        >
          <RefreshCw size={14} />
          Reintentar
        </button>
      </div>
    );
  }

  const { resumen, solicitudes, visitas, pedidos, productos } = data;

  const enCotizacion = resumen.solicitudes.por_estado.en_cotizacion ?? 0;
  const fabricacion = resumen.pedidos.por_estado.en_fabricacion ?? 0;
  const visitasProgramadas = resumen.visitas.por_estado.programada ?? 0;
  const montoActivo = pedidos
    .filter((pedido) => pedido.estado !== "instalado")
    .reduce((sum, pedido) => sum + (Number(pedido.monto) || 0), 0);

  const recent = [...solicitudes]
    .sort((a, b) => b.fecha_registro.localeCompare(a.fecha_registro))
    .slice(0, 5);

  const upcomingVisits = [...visitas]
    .filter(
      (visita) =>
        visita.estado === "programada" || visita.estado === "pendiente_asignacion",
    )
    .sort((a, b) => {
      const byDate = a.fecha.localeCompare(b.fecha);
      if (byDate !== 0) return byDate;
      return a.horario.localeCompare(b.horario);
    })
    .slice(0, 4);

  const actionLink =
    "inline-flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-bold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/70";

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* ================= INDICADORES ================= */}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <div className="overflow-hidden rounded-2xl bg-[linear-gradient(135deg,#0f2a44,#2998d8)] p-4 text-white shadow-sm sm:p-5">
          <div className="flex items-center justify-between">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-white/15">
              <Inbox size={18} />
            </span>
            <span className="rounded-full bg-white/15 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide">
              Nuevas
            </span>
          </div>
          <strong className="mt-3 block text-3xl font-bold tracking-tight">{enCotizacion}</strong>
          <span className="text-xs font-semibold text-white/80">Solicitudes en cotización</span>
        </div>

        <div className="overflow-hidden rounded-2xl bg-[linear-gradient(135deg,#123a5c,#2f7fb8)] p-4 text-white shadow-sm sm:p-5">
          <div className="flex items-center justify-between">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-white/15">
              <Wrench size={18} />
            </span>
          </div>
          <strong className="mt-3 block text-3xl font-bold tracking-tight">{fabricacion}</strong>
          <span className="text-xs font-semibold text-white/80">Pedidos en fabricación</span>
        </div>

        <div className="overflow-hidden rounded-2xl bg-[linear-gradient(135deg,#1e3a5f,#4f8cc9)] p-4 text-white shadow-sm sm:p-5">
          <div className="flex items-center justify-between">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-white/15">
              <CalendarDays size={18} />
            </span>
          </div>
          <strong className="mt-3 block text-3xl font-bold tracking-tight">
            {visitasProgramadas}
          </strong>
          <span className="text-xs font-semibold text-white/80">Visitas programadas</span>
        </div>

        <div className="overflow-hidden rounded-2xl bg-[linear-gradient(135deg,#1f7db5,#66c2f0)] p-4 text-white shadow-sm sm:p-5">
          <div className="flex items-center justify-between">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-white/15">
              <ChartColumn size={18} />
            </span>
          </div>
          <strong className="mt-3 block text-2xl font-bold tracking-tight">
            {money(montoActivo)}
          </strong>
          <span className="text-xs font-semibold text-white/80">Monto en pedidos activos</span>
        </div>
      </div>

      {/* ================= ESTADO DEL FLUJO ================= */}
      <section className="rounded-2xl border border-brand-border bg-surface p-4 shadow-sm sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-sm font-bold text-primary">Estado del flujo</h2>
            <p className="text-xs text-brand-gray">
              Distribución actual de solicitudes, cotizaciones, visitas y pedidos
            </p>
          </div>
          <span className="rounded-full bg-brand-light px-2.5 py-1 text-[10px] font-bold text-brand-gray">
            {productos.length} productos publicados
          </span>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {FLOW_GROUPS.map((group) => {
            const summary = group.data(resumen);
            const entries = Object.entries(group.meta);
            return (
              <div
                key={group.title}
                className="rounded-xl border border-brand-border/70 bg-brand-light/40 p-3.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-xs font-bold uppercase tracking-wide text-brand-gray">
                    {group.title}
                  </h3>
                  <span className="text-xs font-bold text-primary">{summary.total}</span>
                </div>
                <div className="mt-2.5 grid gap-2">
                  {entries.map(([key, meta]) => (
                    <div key={key} className="flex items-center justify-between gap-2">
                      <AdminBadge label={meta.label} tone={meta.tone} />
                      <b className="text-xs font-bold text-primary">
                        {summary.por_estado[key] ?? 0}
                      </b>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* ================= SOLICITUDES RECIENTES ================= */}
      <section className="overflow-hidden rounded-2xl border border-brand-border bg-surface shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-3 p-4 pb-3 sm:p-5">
          <div>
            <h2 className="text-sm font-bold text-primary">Solicitudes recientes</h2>
            <p className="text-xs text-brand-gray">
              Revisa, responde y asigna las solicitudes de tus clientes
            </p>
          </div>
          <Link
            href="/admin/solicitudes"
            className="rounded-lg border border-brand-border px-3 py-2 text-xs font-bold text-primary transition hover:border-accent hover:text-accent"
          >
            Ver todas
          </Link>
        </div>

        {recent.length === 0 ? (
          <p className="border-t border-brand-border px-5 py-8 text-center text-sm text-brand-gray">
            Todavía no hay solicitudes registradas.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead>
                <tr className="border-y border-brand-border bg-brand-light text-[11px] uppercase tracking-wide text-brand-gray">
                  <th className="px-5 py-3 font-bold">Cliente</th>
                  <th className="px-4 py-3 font-bold">Solicitud</th>
                  <th className="px-4 py-3 font-bold">Fecha</th>
                  <th className="px-4 py-3 font-bold">Monto estimado</th>
                  <th className="px-4 py-3 font-bold">Estado</th>
                  <th className="px-5 py-3 text-right font-bold"></th>
                </tr>
              </thead>
              <tbody>
                {recent.map((solicitud) => {
                  const meta = SOLICITUD_META[solicitud.estado] ?? {
                    label: solicitud.estado,
                    tone: "glass" as Tone,
                  };
                  return (
                    <tr
                      key={solicitud.id}
                      className="border-b border-brand-border/70 last:border-0 hover:bg-brand-light/60"
                    >
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-2.5">
                          <span className="h-10 w-10 shrink-0 overflow-hidden rounded-lg bg-brand-light">
                            <Image
                              src={categoryImage(solicitud.categoria_nombre)}
                              alt={solicitud.categoria_nombre}
                              width={40}
                              height={40}
                              className="h-full w-full object-cover"
                            />
                          </span>
                          <div className="min-w-0">
                            <b className="block truncate text-xs text-primary">
                              {solicitud.cliente_nombre}
                            </b>
                            <span className="text-[11px] text-brand-gray">
                              #{solicitud.id}
                            </span>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-xs text-primary">
                        <span className="block truncate font-semibold">
                          {solicitud.producto_nombre}
                        </span>
                        <span className="text-[11px] text-brand-gray">
                          {solicitud.categoria_nombre}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-xs text-brand-gray">
                        {fdate(solicitud.fecha_registro)}
                      </td>
                      <td className="px-4 py-3 text-xs font-bold text-primary">
                        {solicitud.precio_estimado != null
                          ? money(solicitud.precio_estimado)
                          : "—"}
                      </td>
                      <td className="px-4 py-3">
                        <AdminBadge label={meta.label} tone={meta.tone} />
                      </td>
                      <td className="px-5 py-3 text-right">
                        <Link
                          href={`/admin/solicitudes?req=${solicitud.id}`}
                          className="inline-flex rounded-lg px-2.5 py-1.5 text-xs font-bold text-accent transition hover:bg-sky-50"
                        >
                          Revisar
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* ================= VISITAS Y ACCIONES ================= */}
      <div className="grid items-start gap-4 lg:grid-cols-3">
        <section className="rounded-2xl border border-brand-border bg-surface p-4 shadow-sm sm:p-5 lg:col-span-2">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-sm font-bold text-primary">Próximas visitas técnicas</h2>
            <Link
              href="/admin/visitas"
              className="inline-flex items-center gap-1 text-xs font-bold text-accent transition hover:text-primary"
            >
              Ver agenda
              <ChevronRight size={14} />
            </Link>
          </div>

          <div className="mt-3">
            {upcomingVisits.length === 0 ? (
              <p className="py-4 text-sm text-brand-gray">No hay visitas programadas.</p>
            ) : (
              upcomingVisits.map((visita) => (
                <Link
                  key={visita.id}
                  href="/admin/visitas"
                  className="flex items-center gap-3 border-b border-brand-border/70 py-2.5 last:border-0 hover:bg-brand-light/60"
                >
                  <span className="grid w-12 shrink-0 place-items-center rounded-xl bg-brand-light py-1.5 leading-tight">
                    <b className="text-base font-bold text-primary">
                      {dayNumber(visita.fecha)}
                    </b>
                    <span className="text-[10px] uppercase tracking-wide text-brand-gray">
                      {monthShort(visita.fecha)}
                    </span>
                  </span>
                  <div className="min-w-0 grow">
                    <strong className="block truncate text-sm text-primary">
                      {visita.cliente_nombre}
                    </strong>
                    <p className="truncate text-xs text-brand-gray">
                      {visita.producto_nombre} · {timeShort(visita.horario)}
                    </p>
                  </div>
                  <ChevronRight size={16} className="shrink-0 text-brand-gray" />
                </Link>
              ))
            )}
          </div>
        </section>

        <section className="rounded-2xl bg-primary p-4 text-white shadow-sm sm:p-5">
          <span className="inline-flex rounded-full bg-white/10 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.12em] text-sky-200">
            Acciones rápidas
          </span>
          <h2 className="mt-2.5 text-lg font-bold tracking-tight">
            Mantén tu catálogo al día
          </h2>
          <p className="mt-1.5 text-xs text-brand-border">
            Agrega nuevos modelos o actualiza precios referenciales.
          </p>

          <div className="mt-4 grid gap-2">
            <Link
              href="/admin/catalogos"
              className={`${actionLink} bg-accent text-white shadow-lg shadow-accent/25 hover:bg-[#1f7db5]`}
            >
              <Plus size={15} />
              Nuevo producto
            </Link>
            <Link
              href="/admin/solicitudes"
              className={`${actionLink} border border-white/25 text-white hover:border-white/50 hover:bg-white/10`}
            >
              Revisar solicitudes
            </Link>
            <Link
              href="/admin/visitas"
              className={`${actionLink} border border-white/25 text-white hover:border-white/50 hover:bg-white/10`}
            >
              Agenda de visitas
            </Link>
            <Link
              href="/"
              className={`${actionLink} border border-white/25 text-white hover:border-white/50 hover:bg-white/10`}
            >
              Ver sitio público
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
