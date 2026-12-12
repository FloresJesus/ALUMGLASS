"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import {
  Camera,
  CalendarDays,
  Eye,
  MapPin,
  MessageSquare,
  Phone,
  Ruler,
  Search,
  SendHorizontal,
  Trash,
  User,
  Users,
  Wrench,
  X,
} from "lucide-react";

import ProductArt from "@/components/admin/ProductArt";
import { StatusBadge, VisitStatusBadge } from "@/components/admin/StatusBadge";
import {
  ALUMINUM_HEX,
  CATEGORIES,
  SEED_REQUESTS,
  STATUS_META,
  fdate,
  money,
} from "@/lib/demo-data";
import type { RequestItem, RequestStatus } from "@/lib/types";

const STATUSES: RequestStatus[] = ["cotizacion", "aceptado", "fabricacion", "listo", "instalado"];

function frameFor(request: RequestItem): string {
  return ALUMINUM_HEX[String(request.config.color ?? "")] ?? "#22282D";
}

function glassFor(request: RequestItem): string {
  return String(request.config.glass ?? "Claro");
}

function categoryName(id: string): string {
  return CATEGORIES.find((category) => category.id === id)?.name ?? id;
}

/* =========================================================
   Gestión de solicitudes de clientes
   ========================================================= */
export default function SolicitudesView({
  initialRequestId,
}: {
  initialRequestId?: string;
}) {
  const [requests, setRequests] = useState<RequestItem[]>(SEED_REQUESTS);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<RequestStatus | "todas">("todas");
  const [selectedId, setSelectedId] = useState<string | null>(initialRequestId ?? null);
  const [replyText, setReplyText] = useState("");

  const selected = requests.find((request) => request.id === selectedId) ?? null;

  const newCount = requests.filter((request) => request.status === "cotizacion").length;

  const filteredRequests = useMemo(() => {
    const query = search.toLowerCase().trim();
    return requests.filter((request) => {
      if (statusFilter !== "todas" && request.status !== statusFilter) return false;
      if (
        query &&
        !`${request.code} ${request.client} ${request.productName} ${request.phone}`
          .toLowerCase()
          .includes(query)
      ) {
        return false;
      }
      return true;
    });
  }, [requests, search, statusFilter]);

  const countStatus = (status: RequestStatus) =>
    requests.filter((request) => request.status === status).length;

  // Cierra el panel con Escape y bloquea el scroll del fondo.
  useEffect(() => {
    if (!selectedId) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setSelectedId(null);
    };
    const previousOverflow = document.body.style.overflow;

    document.addEventListener("keydown", onKeyDown);
    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [selectedId]);

  function openRequest(id: string) {
    setSelectedId(id);
    setReplyText("");
  }

  function closeRequest() {
    setSelectedId(null);
    setReplyText("");
  }

  function setStatus(id: string, status: RequestStatus) {
    setRequests((list) =>
      list.map((request) => (request.id === id ? { ...request, status } : request)),
    );
  }

  function updatePrice(id: string, raw: string) {
    const price = Math.max(0, Math.round(Number(raw) || 0));
    setRequests((list) =>
      list.map((request) => (request.id === id ? { ...request, price } : request)),
    );
  }

  function removeRequest(id: string) {
    if (!window.confirm("¿Eliminar esta solicitud? Esta acción no se puede deshacer.")) return;
    setRequests((list) => list.filter((request) => request.id !== id));
    closeRequest();
  }

  function sendReply(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const text = replyText.trim();
    if (!text || !selected) return;

    const at = new Date().toLocaleString("es-BO", {
      dateStyle: "short",
      timeStyle: "short",
    });

    setRequests((list) =>
      list.map((request) =>
        request.id === selected.id
          ? { ...request, messages: [...request.messages, { from: "taller", text, at }] }
          : request,
      ),
    );
    setReplyText("");
  }

  const chipBase =
    "inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-bold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/70";
  const chipIdle = "border-brand-border bg-surface text-brand-gray hover:border-accent hover:text-accent";
  const chipActive = "border-primary bg-primary text-white";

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
            <span className="text-xs font-bold text-brand-gray">
              {requests.length} solicitudes · {newCount} por cotizar
            </span>
          </div>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-primary">
            Solicitudes de clientes
          </h1>
        </div>

        <div className="relative w-full sm:w-72">
          <Search
            size={17}
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-brand-gray"
          />
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Buscar solicitud o cliente..."
            aria-label="Buscar solicitud o cliente"
            className="w-full rounded-xl border border-brand-border bg-surface py-2.5 pl-10 pr-3 text-sm text-primary placeholder:text-brand-gray focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20"
          />
        </div>
      </header>

      {/* ================= FILTROS ================= */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setStatusFilter("todas")}
          className={`${chipBase} ${statusFilter === "todas" ? chipActive : chipIdle}`}
        >
          Todas
          <span
            className={`rounded-full px-1.5 py-0.5 text-[10px] font-extrabold ${
              statusFilter === "todas" ? "bg-white/20" : "bg-brand-light text-brand-gray"
            }`}
          >
            {requests.length}
          </span>
        </button>
        {STATUSES.map((status) => (
          <button
            key={status}
            type="button"
            onClick={() => setStatusFilter(status)}
            className={`${chipBase} ${statusFilter === status ? chipActive : chipIdle}`}
          >
            {STATUS_META[status].label}
            <span
              className={`rounded-full px-1.5 py-0.5 text-[10px] font-extrabold ${
                statusFilter === status ? "bg-white/20" : "bg-brand-light text-brand-gray"
              }`}
            >
              {countStatus(status)}
            </span>
          </button>
        ))}
      </div>

      {/* ================= TABLA ================= */}
      <section className="overflow-hidden rounded-2xl border border-brand-border bg-surface shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] text-left text-sm">
            <thead>
              <tr className="border-b border-brand-border bg-brand-light text-[11px] uppercase tracking-wide text-brand-gray">
                <th className="px-5 py-3 font-bold">Solicitud</th>
                <th className="px-4 py-3 font-bold">Cliente</th>
                <th className="px-4 py-3 font-bold">Categoría</th>
                <th className="px-4 py-3 font-bold">Fecha</th>
                <th className="px-4 py-3 font-bold">Monto</th>
                <th className="px-4 py-3 font-bold">Estado</th>
                <th className="px-5 py-3 text-right font-bold"></th>
              </tr>
            </thead>
            <tbody>
              {filteredRequests.map((request) => (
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
                        <b className="block max-w-56 truncate text-xs text-primary">
                          {request.productName}
                        </b>
                        <span className="text-[11px] text-brand-gray">{request.code}</span>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <span className="block text-xs text-primary">{request.client}</span>
                    <span className="text-[11px] text-brand-gray">{request.phone}</span>
                  </td>
                  <td className="px-4 py-3 text-xs text-brand-gray">
                    {categoryName(request.category)}
                  </td>
                  <td className="px-4 py-3 text-xs text-brand-gray">
                    {fdate(request.createdAt)}
                  </td>
                  <td className="px-4 py-3 text-xs font-bold text-primary">
                    {money(request.price)}
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge status={request.status} />
                  </td>
                  <td className="px-5 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => openRequest(request.id)}
                      aria-label={`Revisar solicitud ${request.code}`}
                      title="Revisar"
                      className="inline-grid h-8 w-8 place-items-center rounded-lg border border-brand-border text-brand-gray transition hover:border-accent hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/70"
                    >
                      <Eye size={15} />
                    </button>
                  </td>
                </tr>
              ))}

              {filteredRequests.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-5 py-12 text-center text-sm text-brand-gray">
                    No hay solicitudes con este filtro.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* ================= PANEL DE DETALLE ================= */}
      {selected && (
        <div
          className="fixed inset-0 z-50 flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-label={`Solicitud ${selected.code}`}
        >
          <button
            type="button"
            aria-label="Cerrar detalle"
            onClick={closeRequest}
            className="absolute inset-0 bg-primary/40 backdrop-blur-[2px]"
          />

          <aside className="relative z-10 flex h-full w-full max-w-md flex-col overflow-y-auto bg-background shadow-2xl">
            <div className="sticky top-0 z-10 flex items-start justify-between gap-3 border-b border-brand-border bg-surface px-5 py-4">
              <div className="min-w-0">
                <span className="text-[11px] font-semibold text-brand-gray">
                  {selected.code} · {fdate(selected.createdAt)}
                </span>
                <h2 className="mt-0.5 truncate text-xl font-bold tracking-tight text-primary">
                  {selected.productName}
                </h2>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <StatusBadge status={selected.status} />
                  <span className="inline-flex rounded-full bg-brand-light px-2.5 py-1 text-[10px] font-bold text-brand-gray">
                    {categoryName(selected.category)}
                  </span>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => removeRequest(selected.id)}
                  aria-label="Eliminar solicitud"
                  title="Eliminar solicitud"
                  className="grid h-8 w-8 place-items-center rounded-lg text-brand-gray transition hover:bg-red-50 hover:text-red-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/70"
                >
                  <Trash size={16} />
                </button>
                <button
                  type="button"
                  onClick={closeRequest}
                  aria-label="Cerrar"
                  title="Cerrar"
                  className="grid h-8 w-8 place-items-center rounded-lg text-brand-gray transition hover:bg-brand-light hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/70"
                >
                  <X size={17} />
                </button>
              </div>
            </div>

            <div className="grid gap-3 p-5">
              {/* Precio */}
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-brand-border bg-surface p-4">
                <div>
                  <span className="text-xs font-semibold text-brand-gray">
                    Monto de la cotización
                  </span>
                  <div className="text-2xl font-bold tracking-tight text-primary">
                    {money(selected.price)}
                  </div>
                </div>
                <label className="flex items-center gap-2 text-xs font-semibold text-brand-gray">
                  Ajustar
                  <input
                    type="number"
                    min={0}
                    value={selected.price}
                    onChange={(event) => updatePrice(selected.id, event.target.value)}
                    aria-label="Ajustar precio"
                    className="w-24 rounded-lg border border-brand-border bg-surface px-2 py-1.5 text-right text-sm font-bold text-primary focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20"
                  />
                </label>
              </div>

              {/* Cliente */}
              <div className="rounded-2xl border border-brand-border bg-surface p-4">
                <span className="text-xs font-bold text-primary">Cliente</span>
                <div className="mt-2 grid gap-2 text-xs text-brand-gray">
                  <div className="flex items-center gap-2">
                    <User size={15} />
                    {selected.client}
                  </div>
                  <div className="flex items-center gap-2">
                    <Phone size={15} />
                    {selected.phone}
                  </div>
                  <div className="flex items-center gap-2">
                    <MapPin size={15} />
                    {selected.address}
                  </div>
                  {selected.measures && (
                    <div className="flex items-center gap-2">
                      <Ruler size={15} />
                      {selected.measures.width} × {selected.measures.height} ×{" "}
                      {selected.measures.depth} cm
                    </div>
                  )}
                  {!!selected.attachments && (
                    <div className="flex items-center gap-2">
                      <Camera size={15} />
                      {selected.attachments} foto(s) del lugar
                    </div>
                  )}
                </div>
              </div>

              {/* Visita técnica */}
              {selected.visit && (
                <div className="rounded-2xl border border-sky-200 bg-sky-50 p-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-sky-800">Visita técnica</span>
                    <VisitStatusBadge status={selected.visit.status} />
                  </div>
                  <div className="mt-2 grid gap-2 text-xs text-sky-900">
                    <span className="flex items-center gap-2">
                      <CalendarDays size={14} />
                      {fdate(selected.visit.date)} · {selected.visit.time}
                    </span>
                    <span className="flex items-center gap-2">
                      <Wrench size={14} />
                      {selected.visit.technician}
                    </span>
                    <span className="flex items-center gap-2">
                      <Users size={14} />
                      {selected.visit.helper}
                    </span>
                  </div>
                </div>
              )}

              {/* Estado */}
              <div className="rounded-2xl border border-brand-border bg-surface p-4">
                <span className="text-xs font-bold text-primary">Cambiar estado</span>
                <div className="mt-2 flex flex-wrap gap-2">
                  {STATUSES.map((status) => (
                    <button
                      key={status}
                      type="button"
                      onClick={() => setStatus(selected.id, status)}
                      className={`${chipBase} ${
                        selected.status === status ? chipActive : chipIdle
                      }`}
                    >
                      {STATUS_META[status].label}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => setStatus(selected.id, "rechazado")}
                    className={`${chipBase} ${
                      selected.status === "rechazado" ? chipActive : chipIdle
                    }`}
                  >
                    Rechazado
                  </button>
                </div>
              </div>

              {/* Conversación */}
              <div className="overflow-hidden rounded-2xl border border-brand-border bg-surface">
                <div className="flex items-center justify-between border-b border-brand-border px-4 py-2.5">
                  <span className="flex items-center gap-2 text-xs font-bold text-primary">
                    <MessageSquare size={15} />
                    Conversación
                  </span>
                  <span className="text-[11px] font-semibold text-brand-gray">
                    {selected.messages.length}
                  </span>
                </div>

                <div className="grid max-h-64 gap-2 overflow-y-auto bg-brand-light/60 p-3">
                  {selected.messages.map((message, index) => {
                    const mine = message.from === "taller";
                    return (
                      <div
                        key={index}
                        className={`max-w-[85%] rounded-xl px-3 py-2 text-xs leading-relaxed ${
                          mine
                            ? "ml-auto bg-accent text-white"
                            : "border border-brand-border bg-surface text-primary"
                        }`}
                      >
                        <p>{message.text}</p>
                        <small
                          className={`mt-1 block text-[10px] ${
                            mine ? "text-white/75" : "text-brand-gray"
                          }`}
                        >
                          {mine ? "Taller" : selected.client} · {message.at}
                        </small>
                      </div>
                    );
                  })}
                </div>

                <form
                  onSubmit={sendReply}
                  className="flex items-center gap-2 border-t border-brand-border p-3"
                >
                  <input
                    value={replyText}
                    onChange={(event) => setReplyText(event.target.value)}
                    placeholder="Responder al cliente..."
                    aria-label="Responder al cliente"
                    className="min-w-0 flex-1 rounded-lg border border-brand-border bg-surface px-3 py-2 text-sm text-primary placeholder:text-brand-gray focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20"
                  />
                  <button
                    type="submit"
                    disabled={!replyText.trim()}
                    aria-label="Enviar respuesta"
                    className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-primary text-white transition hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <SendHorizontal size={16} />
                  </button>
                </form>
              </div>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
