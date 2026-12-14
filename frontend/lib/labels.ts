import type {
  CotizacionEstado,
  PedidoEstado,
  SolicitudEstado,
  VisitaEstado,
} from "@/lib/api-types";

export type Tone = "glass" | "copper" | "ok" | "warn" | "danger";

export const SOLICITUD_META: Record<SolicitudEstado, { label: string; tone: Tone }> = {
  en_cotizacion: { label: "En cotización", tone: "warn" },
  cotizada: { label: "Cotizada", tone: "glass" },
  aceptada: { label: "Aceptada", tone: "ok" },
  rechazada: { label: "Rechazada", tone: "danger" },
};

export const COTIZACION_META: Record<CotizacionEstado, { label: string; tone: Tone }> = {
  enviada: { label: "Enviada", tone: "warn" },
  aceptada: { label: "Aceptada", tone: "ok" },
  rechazada: { label: "Rechazada", tone: "danger" },
  cambios_solicitados: { label: "Cambios solicitados", tone: "glass" },
};

export const VISITA_META: Record<VisitaEstado, { label: string; tone: Tone }> = {
  pendiente_asignacion: { label: "Pendiente de asignación", tone: "warn" },
  programada: { label: "Programada", tone: "glass" },
  realizada: { label: "Realizada", tone: "ok" },
  cancelada: { label: "Cancelada", tone: "danger" },
};

export const PEDIDO_META: Record<PedidoEstado, { label: string; tone: Tone }> = {
  aceptado: { label: "Aceptado", tone: "glass" },
  en_fabricacion: { label: "En fabricación", tone: "copper" },
  listo_para_entrega: { label: "Listo para entrega", tone: "warn" },
  instalado: { label: "Instalado", tone: "ok" },
};

export const TIPO_LABELS: Record<string, string> = {
  aluminio: "Aluminio",
  color: "Color del aluminio",
  vidrio: "Tipo de vidrio",
  cerradura: "Cerradura",
  hojas: "Número de hojas",
  repisas: "Repisas",
};

export const TIPOS_ORDEN = ["color", "aluminio", "vidrio", "hojas", "repisas", "cerradura"];
export const TIPOS_OPCION = ["color", "aluminio", "vidrio", "hojas", "repisas", "cerradura"];

export function money(value: string | number | null | undefined): string {
  const number = typeof value === "number" ? value : Number.parseFloat(String(value ?? 0));
  return (
    "Bs " +
    new Intl.NumberFormat("es-BO", { maximumFractionDigits: 0 }).format(
      Math.round(Number.isFinite(number) ? number : 0),
    )
  );
}

export function fdate(iso: string | null | undefined): string {
  if (!iso) return "—";
  const isDateOnly = /^\d{4}-\d{2}-\d{2}$/.test(iso);
  const date = new Date(isDateOnly ? `${iso}T12:00:00` : iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat("es-BO", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
}

export function fdateLong(iso: string | null | undefined): string {
  if (!iso) return "—";
  const isDateOnly = /^\d{4}-\d{2}-\d{2}$/.test(iso);
  const date = new Date(isDateOnly ? `${iso}T12:00:00` : iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat("es-BO", {
    weekday: "long",
    day: "numeric",
    month: "long",
  }).format(date);
}

export function fdatetime(iso: string | null | undefined): string {
  if (!iso) return "—";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat("es-BO", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export function timeShort(value: string | null | undefined): string {
  return value ? value.slice(0, 5) : "—";
}

export type ArtKind = "ventanas" | "puertas" | "mostradores" | "expositores" | "muebles";

export function categoryKind(nombre: string): ArtKind {
  const normalized = nombre
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
  if (normalized.includes("puerta")) return "puertas";
  if (normalized.includes("mostrador")) return "mostradores";
  if (normalized.includes("expositor") || normalized.includes("vitrina")) return "expositores";
  if (normalized.includes("mueble") || normalized.includes("alacena")) return "muebles";
  return "ventanas";
}

export function categoryImage(nombre: string): string {
  return `/images/categoria-${categoryKind(nombre)}.jpg`;
}

export function todayISO(offsetDays = 0): string {
  const date = new Date(Date.now() + offsetDays * 86400000);
  return date.toISOString().slice(0, 10);
}
