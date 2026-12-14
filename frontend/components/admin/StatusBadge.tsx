import { STATUS_META } from "@/lib/demo-data";
import type { RequestStatus } from "@/lib/types";

const TONE_CLASSES: Record<string, string> = {
  warn: "bg-amber-100 text-amber-700",
  glass: "bg-sky-100 text-sky-700",
  copper: "bg-blue-100 text-blue-700",
  ok: "bg-emerald-100 text-emerald-700",
  danger: "bg-red-100 text-red-700",
};

const VISIT_TONE_CLASSES: Record<string, string> = {
  realizada: "bg-emerald-100 text-emerald-700",
  programada: "bg-amber-100 text-amber-700",
  pendiente: "bg-sky-100 text-sky-700",
  cancelada: "bg-red-100 text-red-700",
};

export function StatusBadge({
  status,
  className = "",
}: {
  status: RequestStatus;
  className?: string;
}) {
  const meta = STATUS_META[status];

  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-1 text-[10px] font-bold capitalize ${TONE_CLASSES[meta.tone]} ${className}`}
    >
      {meta.label}
    </span>
  );
}

export function VisitStatusBadge({
  status,
  className = "",
}: {
  status: string;
  className?: string;
}) {
  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-1 text-[10px] font-bold capitalize ${VISIT_TONE_CLASSES[status] ?? "bg-brand-light text-brand-gray"} ${className}`}
    >
      {status}
    </span>
  );
}
