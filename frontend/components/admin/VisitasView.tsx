"use client";

import { useState } from "react";
import Link from "next/link";
import { CalendarX, Check, CircleCheck, Eye, MapPin, Users, Wrench } from "lucide-react";

import { VisitStatusBadge } from "@/components/admin/StatusBadge";
import { useToast } from "@/components/admin/ToastProvider";
import {
  SEED_REQUESTS,
  TECHNICIANS,
  dayOfMonth,
  fdate,
  monthShort,
} from "@/lib/demo-data";
import type { RequestItem } from "@/lib/types";

function personFor(
  request: RequestItem,
  draft: Record<string, string>,
  key: "technician" | "helper",
  fallbackIndex: number,
): string {
  const saved = request.visit?.[key];
  return (
    draft[request.id] ??
    (saved && TECHNICIANS.includes(saved) ? saved : TECHNICIANS[fallbackIndex])
  );
}

/* =========================================================
   Agenda de visitas técnicas
   ========================================================= */
export default function VisitasView() {
  const [requests, setRequests] = useState<RequestItem[]>(SEED_REQUESTS);
  const [techDraft, setTechDraft] = useState<Record<string, string>>({});
  const [helperDraft, setHelperDraft] = useState<Record<string, string>>({});
  const toast = useToast();

  const visitList = requests
    .filter((request) => !!request.visit)
    .sort((a, b) => (a.visit?.date ?? "").localeCompare(b.visit?.date ?? ""));

  function updateVisit(id: string, patch: Partial<NonNullable<RequestItem["visit"]>>) {
    setRequests((list) =>
      list.map((request) =>
        request.id === id && request.visit
          ? { ...request, visit: { ...request.visit, ...patch } }
          : request,
      ),
    );
  }

  function assignVisit(request: RequestItem) {
    updateVisit(request.id, {
      technician: personFor(request, techDraft, "technician", 0),
      helper: personFor(request, helperDraft, "helper", 1),
      status: "programada",
    });
    toast("Visita asignada al equipo técnico");
  }

  function markDone(id: string) {
    updateVisit(id, { status: "realizada" });
    toast("Visita marcada como realizada");
  }

  function cancelVisit(id: string) {
    updateVisit(id, { status: "cancelada" });
    toast("Visita cancelada");
  }

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* ================= HERRAMIENTAS ================= */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs font-bold text-brand-gray">
          {visitList.length} visitas registradas · asigna técnico y ayudante
        </p>

        <span className="inline-flex items-center gap-2 rounded-full bg-brand-light px-3 py-1.5 text-[11px] font-bold text-brand-gray">
          <Users size={14} />
          Equipo de {TECHNICIANS.length} personas
        </span>
      </div>

      {/* ================= AGENDA ================= */}
      <div className="grid gap-3">
        {visitList.map((request) => {
          const visit = request.visit!;
          const canEdit = visit.status !== "realizada" && visit.status !== "cancelada";

          return (
            <section
              key={request.id}
              className="rounded-2xl border border-brand-border bg-surface p-4 shadow-sm sm:p-5"
            >
              <div className="flex flex-wrap items-start gap-4">
                <span className="grid w-14 shrink-0 place-items-center rounded-xl bg-sky-50 py-2 leading-tight text-sky-700">
                  <b className="text-lg font-bold">{dayOfMonth(visit.date)}</b>
                  <span className="text-[10px] font-bold uppercase tracking-wide text-sky-600">
                    {monthShort(visit.date)}
                  </span>
                </span>

                <div className="min-w-0 grow">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-base font-bold text-primary">{request.client}</h2>
                    <VisitStatusBadge status={visit.status} />
                  </div>
                  <p className="text-xs text-brand-gray">
                    {request.code} · {request.productName}
                  </p>
                  <p className="mt-1 flex items-center gap-1.5 text-xs text-brand-gray">
                    <MapPin size={13} />
                    {visit.address}
                  </p>
                </div>

                <div className="text-xs font-bold text-primary">{visit.time} hs</div>
              </div>

              {canEdit ? (
                <div className="mt-4 flex flex-wrap items-end gap-2.5 border-t border-brand-border/70 pt-4">
                  <label className="grid w-full gap-1 text-xs font-bold text-primary sm:w-auto">
                    Técnico
                    <select
                      value={personFor(request, techDraft, "technician", 0)}
                      onChange={(event) =>
                        setTechDraft((draft) => ({
                          ...draft,
                          [request.id]: event.target.value,
                        }))
                      }
                      className="w-full rounded-lg border border-brand-border bg-surface px-2.5 py-2 text-xs font-semibold text-primary focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20 sm:min-w-44"
                    >
                      {TECHNICIANS.map((technician) => (
                        <option key={technician} value={technician}>
                          {technician}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="grid w-full gap-1 text-xs font-bold text-primary sm:w-auto">
                    Ayudante
                    <select
                      value={personFor(request, helperDraft, "helper", 1)}
                      onChange={(event) =>
                        setHelperDraft((draft) => ({
                          ...draft,
                          [request.id]: event.target.value,
                        }))
                      }
                      className="w-full rounded-lg border border-brand-border bg-surface px-2.5 py-2 text-xs font-semibold text-primary focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20 sm:min-w-44"
                    >
                      {TECHNICIANS.map((technician) => (
                        <option key={technician} value={technician}>
                          {technician}
                        </option>
                      ))}
                    </select>
                  </label>

                  <button
                    type="button"
                    onClick={() => assignVisit(request)}
                    className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-primary px-3 py-2 text-xs font-bold text-white transition hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/70 sm:w-auto"
                  >
                    <Check size={14} />
                    Guardar asignación
                  </button>

                  <button
                    type="button"
                    onClick={() => markDone(request.id)}
                    className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-brand-border px-3 py-2 text-xs font-bold text-primary transition hover:border-accent hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/70 sm:w-auto"
                  >
                    <CircleCheck size={14} />
                    Marcar realizada
                  </button>

                  <Link
                    href={`/admin/solicitudes?req=${request.id}`}
                    className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-brand-border px-3 py-2 text-xs font-bold text-primary transition hover:border-accent hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/70 sm:w-auto"
                  >
                    <Eye size={14} />
                    Ver detalle
                  </Link>

                  <button
                    type="button"
                    onClick={() => cancelVisit(request.id)}
                    className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-bold text-red-600 transition hover:bg-red-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/70 sm:w-auto"
                  >
                    <CalendarX size={14} />
                    Cancelar visita
                  </button>
                </div>
              ) : (
                <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-brand-border/70 pt-4">
                  <span className="flex items-center gap-1.5 text-xs text-brand-gray">
                    <Wrench size={14} />
                    {visit.technician ?? "Sin técnico"} + {visit.helper ?? "Sin ayudante"}
                  </span>
                  <span className="text-xs text-brand-gray">·</span>
                  <span className="text-xs text-brand-gray">{fdate(visit.date)}</span>
                  <Link
                    href={`/admin/solicitudes?req=${request.id}`}
                    className="ml-auto inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-brand-border px-3 py-2 text-xs font-bold text-primary transition hover:border-accent hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/70 sm:w-auto"
                  >
                    <Eye size={14} />
                    Ver detalle
                  </Link>
                </div>
              )}
            </section>
          );
        })}
      </div>

      {visitList.length === 0 && (
        <div className="grid place-items-center rounded-2xl border border-brand-border bg-surface px-6 py-14 text-center shadow-sm">
          <span className="grid h-12 w-12 place-items-center rounded-full bg-brand-light text-brand-gray">
            <Users size={22} />
          </span>
          <h2 className="mt-3 text-base font-bold text-primary">No hay visitas registradas</h2>
          <p className="mt-1 text-sm text-brand-gray">
            Cuando un cliente solicite medición en obra aparecerá aquí.
          </p>
        </div>
      )}
    </div>
  );
}
