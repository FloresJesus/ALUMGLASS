import Link from "next/link";
import { connection } from "next/server";
import type { Metadata } from "next";
import {
  ArrowUpRight,
  CalendarDays,
  ChartColumn,
  ChevronRight,
  Inbox,
  Plus,
  Wrench,
} from "lucide-react";

import ProductArt from "@/components/admin/ProductArt";
import {
  ALUMINUM_HEX,
  CATEGORIES,
  CATEGORY_COLORS,
  SEED_REQUESTS,
  STATUS_META,
  dayOfMonth,
  fdate,
  monthShort,
  money,
} from "@/lib/demo-data";
import type { RequestItem } from "@/lib/types";

export const metadata: Metadata = {
  title: "Dashboard · AlumGlass",
};

// El resumen usa la fecha actual y estadísticas por semana,
// por eso la ruta se renderiza en cada petición.
export const instant = false;

const TONE_CLASSES: Record<string, string> = {
  warn: "bg-amber-100 text-amber-700",
  glass: "bg-sky-100 text-sky-700",
  copper: "bg-blue-100 text-blue-700",
  ok: "bg-emerald-100 text-emerald-700",
  danger: "bg-red-100 text-red-700",
};

function frameFor(request: RequestItem): string {
  return ALUMINUM_HEX[String(request.config.color ?? "")] ?? "#22282D";
}

function glassFor(request: RequestItem): string {
  return String(request.config.glass ?? "Claro");
}

/* =========================================================
   Panel de administración · Resumen general
   ========================================================= */
export default async function DashboardPage() {
  // La fecha y las estadísticas por semana dependen del momento
  // de la petición, por eso se calculan en tiempo de ejecución.
  await connection();

  const requests = SEED_REQUESTS;
  const now = new Date();

  const today = new Intl.DateTimeFormat("es-BO", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "America/La_Paz",
  }).format(now);

  const newCount = requests.filter((r) => r.status === "cotizacion").length;
  const fabricationCount = requests.filter((r) => r.status === "fabricacion").length;
  const visitCount = requests.filter(
    (r) => r.visit && (r.visit.status === "programada" || r.visit.status === "pendiente"),
  ).length;
  const revenue = requests
    .filter((r) => ["aceptado", "fabricacion", "listo", "instalado"].includes(r.status))
    .reduce((sum, r) => sum + r.price, 0);

  const recent = [...requests]
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, 5);

  const catStats = CATEGORIES.map((category) => ({
    ...category,
    color: CATEGORY_COLORS[category.id],
    count: requests.filter((r) => r.category === category.id).length,
  }));

  const donutStops = (() => {
    const withData = catStats.filter((s) => s.count > 0);
    const total = withData.reduce((sum, s) => sum + s.count, 0) || 1;
    const { stops } = withData.reduce<{ stops: string[]; acc: number }>(
      (state, s) => {
        const start = state.acc / total;
        const acc = state.acc + s.count;
        return {
          stops: [...state.stops, `${s.color} ${start * 100}% ${(acc / total) * 100}%`],
          acc,
        };
      },
      { stops: [], acc: 0 },
    );
    return stops;
  })();
  const donut = donutStops.length
    ? `conic-gradient(${donutStops.join(", ")})`
    : "conic-gradient(#cbd5e1 0% 100%)";

  const weeks = (() => {
    const out: { label: string; value: number }[] = [];
    for (let i = 5; i >= 0; i--) {
      const end = new Date(now.getTime() - i * 7 * 86400000);
      const start = new Date(end.getTime() - 6 * 86400000);
      start.setUTCHours(0, 0, 0, 0);
      const value = requests.filter((r) => {
        const d = new Date(r.createdAt + (r.createdAt.length <= 10 ? "T12:00:00Z" : ""));
        return d >= start && d <= end;
      }).length;
      const label = new Intl.DateTimeFormat("es-BO", {
        day: "2-digit",
        month: "short",
        timeZone: "UTC",
      }).format(end);
      out.push({ label, value });
    }
    return out;
  })();

  const maxWeek = Math.max(1, ...weeks.map((w) => w.value));
  const trendPoints = weeks.map((week, index) => ({
    ...week,
    x: 40 + index * 104,
    y: 140 - (week.value / maxWeek) * 110,
  }));
  const trendPath = trendPoints.reduce((path, point, index) => {
    if (index === 0) return `M ${point.x} ${point.y}`;
    const previous = trendPoints[index - 1];
    const middle = (previous.x + point.x) / 2;
    return `${path} C ${middle} ${previous.y}, ${middle} ${point.y}, ${point.x} ${point.y}`;
  }, "");
  const trendArea = trendPoints.length
    ? `${trendPath} L ${trendPoints[trendPoints.length - 1].x} 150 L ${trendPoints[0].x} 150 Z`
    : "";

  const upcomingVisits = requests
    .filter((r) => r.visit && r.visit.status !== "cancelada" && r.visit.status !== "realizada")
    .sort((a, b) => (a.visit?.date ?? "").localeCompare(b.visit?.date ?? ""))
    .slice(0, 4);

  const actionLink =
    "inline-flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-bold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/70";

  return (
    <div className="space-y-6">
      {/* ================= ENCABEZADO ================= */}
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-brand-border pb-5">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-2.5 py-1 text-[11px] font-bold text-amber-700 ring-1 ring-amber-200">
              <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
              Modo demo
            </span>
            <span className="text-xs font-bold text-brand-gray first-letter:uppercase">{today}</span>
          </div>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-primary">
            Resumen general
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/admin/solicitudes"
            className="inline-flex items-center gap-2 rounded-lg border border-brand-border bg-surface px-3 py-2 text-xs font-bold text-primary transition hover:border-accent hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/70"
          >
            <Inbox size={16} />
            Solicitudes
          </Link>
          {newCount > 0 && (
            <span className="rounded-full bg-sky-100 px-2.5 py-1 text-[11px] font-bold text-sky-700">
              {newCount} nuevas
            </span>
          )}
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-lg border border-brand-border bg-surface px-3 py-2 text-xs font-bold text-primary transition hover:border-accent hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/70"
          >
            <ArrowUpRight size={16} />
            Ver sitio
          </Link>
        </div>
      </header>

      {/* ================= INDICADORES ================= */}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <div className="overflow-hidden rounded-2xl bg-[linear-gradient(135deg,#0f2a44,#2998d8)] p-5 text-white shadow-sm">
          <div className="flex items-center justify-between">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-white/15">
              <Inbox size={18} />
            </span>
            <span className="rounded-full bg-white/15 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide">
              Nuevas
            </span>
          </div>
          <strong className="mt-3 block text-3xl font-bold tracking-tight">{newCount}</strong>
          <span className="text-xs font-semibold text-white/80">Solicitudes por cotizar</span>
        </div>

        <div className="overflow-hidden rounded-2xl bg-[linear-gradient(135deg,#123a5c,#2f7fb8)] p-5 text-white shadow-sm">
          <div className="flex items-center justify-between">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-white/15">
              <Wrench size={18} />
            </span>
          </div>
          <strong className="mt-3 block text-3xl font-bold tracking-tight">
            {fabricationCount}
          </strong>
          <span className="text-xs font-semibold text-white/80">En fabricación</span>
        </div>

        <div className="overflow-hidden rounded-2xl bg-[linear-gradient(135deg,#1e3a5f,#4f8cc9)] p-5 text-white shadow-sm">
          <div className="flex items-center justify-between">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-white/15">
              <CalendarDays size={18} />
            </span>
          </div>
          <strong className="mt-3 block text-3xl font-bold tracking-tight">{visitCount}</strong>
          <span className="text-xs font-semibold text-white/80">Visitas programadas</span>
        </div>

        <div className="overflow-hidden rounded-2xl bg-[linear-gradient(135deg,#1f7db5,#66c2f0)] p-5 text-white shadow-sm">
          <div className="flex items-center justify-between">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-white/15">
              <ChartColumn size={18} />
            </span>
          </div>
          <strong className="mt-3 block text-2xl font-bold tracking-tight">
            {money(revenue)}
          </strong>
          <span className="text-xs font-semibold text-white/80">Monto en pedidos activos</span>
        </div>
      </div>

      {/* ================= GRÁFICOS ================= */}
      <div className="grid gap-4 lg:grid-cols-3">
        <section className="rounded-2xl border border-brand-border bg-surface p-5 shadow-sm lg:col-span-2">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-sm font-bold text-primary">Solicitudes por semana</h2>
              <p className="text-xs text-brand-gray">Últimas 6 semanas</p>
            </div>
            <span className="rounded-full bg-brand-light px-2.5 py-1 text-[10px] font-bold text-brand-gray">
              Últimas 6 semanas
            </span>
          </div>

          <svg
            className="mt-4 block h-auto w-full overflow-visible"
            viewBox="0 0 600 180"
            role="img"
            aria-label="Gráfico de solicitudes de las últimas seis semanas"
          >
            <defs>
              <linearGradient id="adminTrendFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#2998d8" stopOpacity="0.32" />
                <stop offset="100%" stopColor="#2998d8" stopOpacity="0" />
              </linearGradient>
            </defs>
            <g stroke="#cbd5e1" strokeWidth="1" strokeDasharray="4 6" opacity="0.55">
              <line x1="24" y1="25" x2="576" y2="25" />
              <line x1="24" y1="65" x2="576" y2="65" />
              <line x1="24" y1="105" x2="576" y2="105" />
              <line x1="24" y1="145" x2="576" y2="145" />
            </g>
            <path d={trendArea} fill="url(#adminTrendFill)" />
            <path
              d={trendPath}
              fill="none"
              stroke="#2998d8"
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            {trendPoints.map((point) => (
              <g key={point.x}>
                <circle
                  cx={point.x}
                  cy={point.y}
                  r="4.5"
                  fill="#ffffff"
                  stroke="#2998d8"
                  strokeWidth="3"
                />
                <text
                  x={point.x}
                  y={point.y - 12}
                  textAnchor="middle"
                  className="fill-primary text-[10px] font-extrabold"
                >
                  {point.value}
                </text>
                <text
                  x={point.x}
                  y="172"
                  textAnchor="middle"
                  className="fill-brand-gray text-[10px] font-bold"
                >
                  {point.label}
                </text>
              </g>
            ))}
          </svg>
        </section>

        <section className="rounded-2xl border border-brand-border bg-surface p-5 shadow-sm">
          <h2 className="text-sm font-bold text-primary">Solicitudes por categoría</h2>
          <div
            className="relative mx-auto mt-4 grid h-[150px] w-[150px] place-items-center rounded-full"
            style={{ background: donut }}
            role="img"
            aria-label="Distribución de solicitudes por categoría"
          >
            <div className="absolute inset-[22px] rounded-full bg-surface" />
            <b className="relative z-10 text-xs font-bold text-primary">
              {requests.length} total
            </b>
          </div>
          <div className="mt-4 grid gap-2 text-xs">
            {catStats.map((category) => (
              <div key={category.id} className="flex items-center gap-2 text-brand-gray">
                <i
                  className="h-2.5 w-2.5 rounded-[3px]"
                  style={{ background: category.color }}
                  aria-hidden
                />
                {category.name}
                <b className="ml-auto text-primary">{category.count}</b>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* ================= SOLICITUDES RECIENTES ================= */}
      <section className="overflow-hidden rounded-2xl border border-brand-border bg-surface shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-3 p-5 pb-3">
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

        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead>
              <tr className="border-y border-brand-border bg-brand-light text-[11px] uppercase tracking-wide text-brand-gray">
                <th className="px-5 py-3 font-bold">Cliente</th>
                <th className="px-4 py-3 font-bold">Solicitud</th>
                <th className="px-4 py-3 font-bold">Fecha</th>
                <th className="px-4 py-3 font-bold">Monto</th>
                <th className="px-4 py-3 font-bold">Estado</th>
                <th className="px-5 py-3 text-right font-bold"></th>
              </tr>
            </thead>
            <tbody>
              {recent.map((request) => {
                const status = STATUS_META[request.status];
                return (
                  <tr
                    key={request.id}
                    className="border-b border-brand-border/70 last:border-0 hover:bg-brand-light/60"
                  >
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-2.5">
                        <span className="h-10 w-10 shrink-0 overflow-hidden rounded-lg bg-brand-light">
                          <ProductArt
                            kind={request.category}
                            frame={frameFor(request)}
                            glass={glassFor(request)}
                            className="h-full w-full"
                          />
                        </span>
                        <div className="min-w-0">
                          <b className="block truncate text-xs text-primary">
                            {request.client}
                          </b>
                          <span className="text-[11px] text-brand-gray">{request.code}</span>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs text-primary">{request.productName}</td>
                    <td className="px-4 py-3 text-xs text-brand-gray">
                      {fdate(request.createdAt)}
                    </td>
                    <td className="px-4 py-3 text-xs font-bold text-primary">
                      {money(request.price)}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-1 text-[10px] font-bold ${TONE_CLASSES[status.tone]}`}
                      >
                        {status.label}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-right">
                      <Link
                        href="/admin/solicitudes"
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
      </section>

      {/* ================= VISITAS Y ACCIONES ================= */}
      <div className="grid items-start gap-4 lg:grid-cols-3">
        <section className="rounded-2xl border border-brand-border bg-surface p-5 shadow-sm lg:col-span-2">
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
            {upcomingVisits.map((request) => (
              <Link
                key={request.id}
                href="/admin/visitas"
                className="flex items-center gap-3 border-b border-brand-border/70 py-2.5 last:border-0 hover:bg-brand-light/60"
              >
                <span className="grid w-12 shrink-0 place-items-center rounded-xl bg-brand-light py-1.5 leading-tight">
                  <b className="text-base font-bold text-primary">
                    {dayOfMonth(request.visit!.date)}
                  </b>
                  <span className="text-[10px] uppercase tracking-wide text-brand-gray">
                    {monthShort(request.visit!.date)}
                  </span>
                </span>
                <div className="min-w-0 grow">
                  <strong className="block truncate text-sm text-primary">
                    {request.client}
                  </strong>
                  <p className="truncate text-xs text-brand-gray">
                    {request.visit!.time} · {request.visit!.technician}
                  </p>
                </div>
                <ChevronRight size={16} className="shrink-0 text-brand-gray" />
              </Link>
            ))}

            {upcomingVisits.length === 0 && (
              <p className="text-sm text-brand-gray">No hay visitas programadas.</p>
            )}
          </div>
        </section>

        <section className="rounded-2xl bg-primary p-5 text-white shadow-sm">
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
              href="/admin/catalogos"
              className={`${actionLink} border border-white/25 text-white hover:border-white/50 hover:bg-white/10`}
            >
              Administrar catálogo
            </Link>
            <Link
              href="/admin/solicitudes"
              className={`${actionLink} border border-white/25 text-white hover:border-white/50 hover:bg-white/10`}
            >
              Revisar solicitudes
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
