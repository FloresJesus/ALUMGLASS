import type { Tone } from "@/lib/labels";

const TONE_CLASSES: Record<Tone, string> = {
  warn: "bg-amber-100 text-amber-700",
  glass: "bg-sky-100 text-sky-700",
  copper: "bg-blue-100 text-blue-700",
  ok: "bg-emerald-100 text-emerald-700",
  danger: "bg-red-100 text-red-700",
};

export default function AdminBadge({
  label,
  tone,
  className = "",
}: {
  label: string;
  tone: Tone;
  className?: string;
}) {
  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-1 text-[10px] font-bold ${TONE_CLASSES[tone]} ${className}`}
    >
      {label}
    </span>
  );
}
