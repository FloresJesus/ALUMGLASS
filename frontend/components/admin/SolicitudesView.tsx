"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CalendarDays,
  Eye,
  ExternalLink,
  FileImage,
  Mail,
  MapPin,
  MessageSquare,
  Package,
  Phone,
  Ruler,
  Search,
  SendHorizontal,
  User,
  Users,
  Wrench,
  X,
} from "lucide-react";

import AdminBadge from "@/components/admin/AdminBadge";
import { useToast } from "@/components/admin/ToastProvider";
import { api, ApiError } from "@/lib/api";
import type {
  Cotizacion,
  Mensaje,
  Pedido,
  PedidoEstado,
  Solicitud,
  SolicitudEstado,
  Visita,
} from "@/lib/api-types";
import {
  COTIZACION_META,
  PEDIDO_META,
  SOLICITUD_META,
  TIPO_LABELS,
  VISITA_META,
  categoryImage,
  fdate,
  fdatetime,
  money,
  timeShort,
  todayISO,
} from "@/lib/labels";

const ESTADOS: SolicitudEstado[] = ["en_cotizacion", "cotizada", "aceptada", "rechazada"];

const SIGUIENTE_PEDIDO: Record<PedidoEstado, PedidoEstado | null> = {
  aceptado: "en_fabricacion",
  en_fabricacion: "listo_para_entrega",
  listo_para_entrega: "instalado",
  instalado: null,
};

function errorText(error: unknown): string {
  if (error instanceof ApiError) return error.message;
  if (error instanceof Error) return error.message;
  return "No se pudo completar la operación.";
}

function medida(value: string | null): string {
  if (!value) return "";
  const number = Number(value);
  return Number.isFinite(number) ? String(number) : value;
}

function dimensiones(solicitud: Solicitud): string {
  const partes: string[] = [];
  if (solicitud.ancho_cm) partes.push(`Ancho ${medida(solicitud.ancho_cm)} cm`);
  if (solicitud.alto_cm) partes.push(`Alto ${medida(solicitud.alto_cm)} cm`);
  if (solicitud.profundidad_cm) partes.push(`Prof. ${medida(solicitud.profundidad_cm)} cm`);
  return partes.join(" · ");
}

function motivoSinCotizar(solicitud: Solicitud, ultima: Cotizacion | null): string {
  if (!solicitud.medidas_completas) {
    return solicitud.requiere_visita
      ? "Las medidas se completan con la visita técnica; después podrás enviar la cotización."
      : "Completa las medidas de la solicitud antes de enviar una cotización.";
  }
  if (ultima?.estado === "enviada") {
    return "Ya existe una cotización enviada pendiente de respuesta del cliente.";
  }
  if (solicitud.estado === "cotizada") {
    return "La cotización ya fue enviada y está pendiente de respuesta del cliente.";
  }
  if (solicitud.estado === "aceptada") {
    return "El cliente aceptó la cotización; el pedido ya está en curso.";
  }
  if (solicitud.estado === "rechazada") {
    return "El cliente rechazó la cotización de esta solicitud.";
  }
  return "La solicitud no admite una nueva cotización en su estado actual.";
}

/* =========================================================
   Gestión de solicitudes de clientes
   ========================================================= */
export default function SolicitudesView({
  initialRequestId,
}: {
  initialRequestId?: string;
}) {
  const toast = useToast();
  const [solicitudes, setSolicitudes] = useState<Solicitud[] | null>(null);
  const [loadError, setLoadError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<SolicitudEstado | "todas">("todas");
  const [selectedId, setSelectedId] = useState<number | null>(() => {
    const parsed = Number(initialRequestId);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
  });

  // Carga y recarga el listado; cada solicitud nueva cancela la anterior.
  useEffect(() => {
    let active = true;

    api
      .solicitudes()
      .then((data) => {
        if (!active) return;
        setSolicitudes(data);
        setLoadError("");
      })
      .catch((error: unknown) => {
        if (!active) return;
        setSolicitudes((list) => list ?? []);
        setLoadError(errorText(error));
      });

    return () => {
      active = false;
    };
  }, [reloadKey]);

  const reload = useCallback(() => setReloadKey((value) => value + 1), []);
  const closeDrawer = useCallback(() => setSelectedId(null), []);

  const list = useMemo(() => solicitudes ?? [], [solicitudes]);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return list.filter((solicitud) => {
      if (statusFilter !== "todas" && solicitud.estado !== statusFilter) return false;
      if (!query) return true;
      const haystack = [
        solicitud.cliente_nombre,
        solicitud.cliente_email,
        solicitud.cliente_telefono,
        solicitud.producto_nombre,
        solicitud.categoria_nombre,
        `#${solicitud.id}`,
        String(solicitud.id),
      ]
        .join(" ")
        .toLowerCase();
      return haystack.includes(query);
    });
  }, [list, search, statusFilter]);

  const porCotizar = list.filter((solicitud) => solicitud.estado === "en_cotizacion").length;

  function countEstado(estado: SolicitudEstado): number {
    return list.filter((solicitud) => solicitud.estado === estado).length;
  }

  function notificarError(error: unknown) {
    toast(errorText(error));
  }

  const chipBase =
    "inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-bold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/70";
  const chipIdle =
    "border-brand-border bg-surface text-brand-gray hover:border-accent hover:text-accent";
  const chipActive = "border-primary bg-primary text-white";
  const countIdle = "bg-brand-light text-brand-gray";
  const countActive = "bg-white/20";

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* ================= HERRAMIENTAS ================= */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs font-bold text-brand-gray">
          {solicitudes === null
            ? "Cargando solicitudes…"
            : `${list.length} solicitudes · ${porCotizar} por cotizar`}
        </p>

        <div className="relative w-full sm:w-72">
          <Search
            size={17}
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-brand-gray"
          />
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Buscar cliente, producto o #id..."
            aria-label="Buscar solicitud, cliente o producto"
            className="w-full rounded-xl border border-brand-border bg-surface py-2.5 pl-10 pr-3 text-sm text-primary placeholder:text-brand-gray focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20"
          />
        </div>
      </div>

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
              statusFilter === "todas" ? countActive : countIdle
            }`}
          >
            {list.length}
          </span>
        </button>
        {ESTADOS.map((estado) => (
          <button
            key={estado}
            type="button"
            onClick={() => setStatusFilter(estado)}
            className={`${chipBase} ${statusFilter === estado ? chipActive : chipIdle}`}
          >
            {SOLICITUD_META[estado].label}
            <span
              className={`rounded-full px-1.5 py-0.5 text-[10px] font-extrabold ${
                statusFilter === estado ? countActive : countIdle
              }`}
            >
              {countEstado(estado)}
            </span>
          </button>
        ))}
      </div>

      {loadError && (
        <p
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-bold text-red-700"
        >
          {loadError}
        </p>
      )}

      {/* ================= TABLA ================= */}
      <section className="overflow-hidden rounded-2xl border border-brand-border bg-surface shadow-sm">
        {solicitudes === null ? (
          <div className="grid gap-2 p-5">
            {[0, 1, 2].map((item) => (
              <div key={item} className="h-12 animate-pulse rounded-xl bg-brand-light" />
            ))}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[860px] text-left text-sm">
              <thead>
                <tr className="border-b border-brand-border bg-brand-light text-[11px] uppercase tracking-wide text-brand-gray">
                  <th className="px-5 py-3 font-bold">Solicitud</th>
                  <th className="px-4 py-3 font-bold">Cliente</th>
                  <th className="px-4 py-3 font-bold">Fecha</th>
                  <th className="px-4 py-3 font-bold">Monto estimado</th>
                  <th className="px-4 py-3 font-bold">Estado</th>
                  <th className="px-5 py-3 text-right font-bold"></th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((solicitud) => (
                  <tr
                    key={solicitud.id}
                    className="border-b border-brand-border/70 last:border-0 hover:bg-brand-light/60"
                  >
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-2.5">
                        <span className="h-10 w-10 shrink-0 overflow-hidden rounded-lg bg-brand-light">
                          <img
                            src={categoryImage(solicitud.categoria_nombre)}
                            alt={solicitud.categoria_nombre}
                            className="h-full w-full object-cover"
                          />
                        </span>
                        <div className="min-w-0">
                          <b className="block max-w-56 truncate text-xs text-primary">
                            {solicitud.producto_nombre}
                          </b>
                          <span className="text-[11px] text-brand-gray">
                            #{solicitud.id} · {solicitud.categoria_nombre}
                          </span>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span className="block text-xs text-primary">{solicitud.cliente_nombre}</span>
                      <span className="text-[11px] text-brand-gray">
                        {solicitud.cliente_email || solicitud.cliente_telefono}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs text-brand-gray">
                      {fdate(solicitud.fecha_registro)}
                    </td>
                    <td className="px-4 py-3 text-xs font-bold text-primary">
                      {solicitud.precio_estimado ? money(solicitud.precio_estimado) : "—"}
                    </td>
                    <td className="px-4 py-3">
                      <AdminBadge {...SOLICITUD_META[solicitud.estado]} />
                    </td>
                    <td className="px-5 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => setSelectedId(solicitud.id)}
                        aria-label={`Revisar solicitud #${solicitud.id}`}
                        title="Revisar"
                        className="inline-grid h-8 w-8 place-items-center rounded-lg border border-brand-border text-brand-gray transition hover:border-accent hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/70"
                      >
                        <Eye size={15} />
                      </button>
                    </td>
                  </tr>
                ))}

                {filtered.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-5 py-12 text-center text-sm text-brand-gray">
                      {list.length === 0
                        ? "Aún no hay solicitudes registradas."
                        : "No hay solicitudes con este filtro."}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {selectedId !== null && (
        <SolicitudDrawer
          solicitudId={selectedId}
          onClose={closeDrawer}
          onChanged={reload}
          onError={notificarError}
        />
      )}
    </div>
  );
}

/* =========================================================
   Detalle de la solicitud: cliente, medidas, visitas,
   cotizaciones, mensajes y pedido.
   ========================================================= */
type Detalle = {
  solicitud: Solicitud;
  cotizaciones: Cotizacion[];
  visitas: Visita[];
  pedido: Pedido | null;
};

function SolicitudDrawer({
  solicitudId,
  onClose,
  onChanged,
  onError,
}: {
  solicitudId: number;
  onClose: () => void;
  onChanged: () => void;
  onError: (error: unknown) => void;
}) {
  const toast = useToast();
  const [detalle, setDetalle] = useState<Detalle | null>(null);
  const [error, setError] = useState("");
  const [tick, setTick] = useState(0);

  const [mensajesEstado, setMensajesEstado] = useState<{
    cotizacionId: number;
    lista: Mensaje[];
  } | null>(null);
  const [mensajesError, setMensajesError] = useState("");
  const [mensajesKey, setMensajesKey] = useState(0);

  const [costo, setCosto] = useState("");
  const [precio, setPrecio] = useState("");
  const [entrega, setEntrega] = useState("");
  const [formError, setFormError] = useState("");
  const [enviandoCotizacion, setEnviandoCotizacion] = useState(false);

  const [respuesta, setRespuesta] = useState("");
  const [enviandoMensaje, setEnviandoMensaje] = useState(false);
  const [avanzandoPedido, setAvanzandoPedido] = useState(false);

  const [minFecha] = useState(() => todayISO());

  // Cierra el panel con Escape y bloquea el scroll del fondo.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    const previousOverflow = document.body.style.overflow;

    document.addEventListener("keydown", onKeyDown);
    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [onClose]);

  // Detalle completo de la solicitud abierta.
  useEffect(() => {
    let active = true;

    Promise.all([
      api.solicitud(solicitudId),
      api.cotizacionesSolicitud(solicitudId),
      api.visitas(),
      api.pedidos(),
    ])
      .then(([solicitud, cotizaciones, visitas, pedidos]) => {
        if (!active) return;
        setDetalle({
          solicitud,
          cotizaciones,
          visitas: visitas.filter((visita) => solicitud.visitas_ids.includes(visita.id)),
          pedido: pedidos.find((pedido) => pedido.solicitud_id === solicitudId) ?? null,
        });
        setError("");
      })
      .catch((err: unknown) => {
        if (!active) return;
        setError(errorText(err));
      });

    return () => {
      active = false;
    };
  }, [solicitudId, tick]);

  const solicitud = detalle?.solicitud ?? null;
  const ultima = detalle?.cotizaciones[0] ?? null;
  const ultimaId = ultima?.id ?? null;

  // Conversación de la última cotización.
  useEffect(() => {
    if (!ultimaId) return;
    let active = true;

    api
      .mensajes(ultimaId)
      .then((lista) => {
        if (!active) return;
        setMensajesEstado({ cotizacionId: ultimaId, lista });
        setMensajesError("");
      })
      .catch((err: unknown) => {
        if (!active) return;
        setMensajesEstado({ cotizacionId: ultimaId, lista: [] });
        setMensajesError(errorText(err));
      });

    return () => {
      active = false;
    };
  }, [ultimaId, mensajesKey]);

  const mensajes =
    ultimaId !== null && mensajesEstado?.cotizacionId === ultimaId
      ? mensajesEstado.lista
      : null;

  const puedeCotizar = !!solicitud &&
    solicitud.medidas_completas &&
    solicitud.estado === "en_cotizacion" &&
    (!ultima || ultima.estado === "cambios_solicitados");

  const siguientePedido = detalle?.pedido ? SIGUIENTE_PEDIDO[detalle.pedido.estado] : null;

  async function enviarCotizacion(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const costoNumero = Number(costo);
    const precioNumero = Number(precio);

    if (!costo.trim() || !Number.isFinite(costoNumero) || costoNumero < 0) {
      setFormError("Ingresa un costo final válido (mayor o igual a 0).");
      return;
    }
    if (!precio.trim() || !Number.isFinite(precioNumero) || precioNumero < 0) {
      setFormError("Ingresa un precio final válido (mayor o igual a 0).");
      return;
    }
    if (!entrega) {
      setFormError("Selecciona la fecha de entrega estimada.");
      return;
    }
    if (entrega < minFecha) {
      setFormError("La fecha de entrega no puede ser anterior a hoy.");
      return;
    }

    setFormError("");
    setEnviandoCotizacion(true);
    try {
      await api.crearCotizacion(solicitudId, {
        costo_final: String(costoNumero),
        precio_final: String(precioNumero),
        fecha_entrega_estimada: entrega,
      });
      toast("Cotización enviada al cliente");
      setCosto("");
      setPrecio("");
      setEntrega("");
      setTick((value) => value + 1);
      onChanged();
    } catch (err: unknown) {
      const texto = errorText(err);
      setFormError(texto);
      toast(texto);
    } finally {
      setEnviandoCotizacion(false);
    }
  }

  async function enviarMensaje(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const texto = respuesta.trim();
    if (!texto || !ultimaId) return;

    setEnviandoMensaje(true);
    try {
      await api.enviarMensaje(ultimaId, texto);
      setRespuesta("");
      setMensajesKey((value) => value + 1);
      toast("Mensaje enviado al cliente");
    } catch (err: unknown) {
      onError(err);
    } finally {
      setEnviandoMensaje(false);
    }
  }

  async function avanzarPedido(pedido: Pedido, siguiente: PedidoEstado) {
    setAvanzandoPedido(true);
    try {
      await api.cambiarEstadoPedido(pedido.id, siguiente);
      toast(`Pedido actualizado a ${PEDIDO_META[siguiente].label.toLowerCase()}`);
      setTick((value) => value + 1);
      onChanged();
    } catch (err: unknown) {
      onError(err);
    } finally {
      setAvanzandoPedido(false);
    }
  }

  const fieldLabel = "text-[11px] font-bold text-primary";
  const fieldInput =
    "w-full rounded-lg border border-brand-border bg-surface px-3 py-2 text-sm text-primary placeholder:text-brand-gray focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20";
  const card = "rounded-2xl border border-brand-border bg-surface p-4";
  const sectionTitle = "flex items-center gap-2 text-xs font-bold text-primary";

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label={solicitud ? `Solicitud #${solicitud.id}` : `Solicitud #${solicitudId}`}
    >
      <button
        type="button"
        aria-label="Cerrar detalle"
        onClick={onClose}
        className="absolute inset-0 bg-primary/40 backdrop-blur-[2px]"
      />

      <aside className="relative z-10 flex h-full w-full max-w-md flex-col overflow-y-auto bg-background shadow-2xl sm:max-w-2xl">
        <div className="sticky top-0 z-10 flex items-start justify-between gap-3 border-b border-brand-border bg-surface px-4 py-4 sm:px-5">
          <div className="min-w-0">
            <span className="text-[11px] font-semibold text-brand-gray">
              #{solicitud?.id ?? solicitudId}
              {solicitud ? ` · ${fdate(solicitud.fecha_registro)}` : ""}
            </span>
            <h2 className="mt-0.5 truncate text-xl font-bold tracking-tight text-primary">
              {solicitud
                ? solicitud.producto_nombre
                : error
                  ? "Solicitud no disponible"
                  : "Cargando solicitud…"}
            </h2>
            {solicitud && (
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <AdminBadge {...SOLICITUD_META[solicitud.estado]} />
                <span className="inline-flex rounded-full bg-brand-light px-2.5 py-1 text-[10px] font-bold text-brand-gray">
                  {solicitud.categoria_nombre}
                </span>
                {solicitud.requiere_visita && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-brand-light px-2.5 py-1 text-[10px] font-bold text-brand-gray">
                    <Wrench size={11} />
                    Requiere visita
                  </span>
                )}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            title="Cerrar"
            className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-brand-gray transition hover:bg-brand-light hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/70"
          >
            <X size={17} />
          </button>
        </div>

        {error && (
          <p
            role="alert"
            className="mx-4 mt-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-bold text-red-700 sm:mx-5"
          >
            {error}
          </p>
        )}

        {!detalle ? (
          <div className="grid gap-3 p-4 sm:p-5">
            <div className="h-24 animate-pulse rounded-2xl bg-brand-light" />
            <div className="h-32 animate-pulse rounded-2xl bg-brand-light" />
            <div className="h-20 animate-pulse rounded-2xl bg-brand-light" />
          </div>
        ) : (
          <div className="grid gap-3 p-4 sm:p-5">
            {/* Cliente */}
            <section className={card}>
              <h3 className={sectionTitle}>
                <User size={15} />
                Cliente
              </h3>
              <div className="mt-2 grid gap-2 text-xs text-brand-gray">
                <span className="flex items-center gap-2 text-primary">
                  <User size={14} />
                  {detalle.solicitud.cliente_nombre}
                </span>
                {detalle.solicitud.cliente_email && (
                  <span className="flex items-center gap-2 break-all">
                    <Mail size={14} />
                    {detalle.solicitud.cliente_email}
                  </span>
                )}
                {detalle.solicitud.cliente_telefono && (
                  <span className="flex items-center gap-2">
                    <Phone size={14} />
                    {detalle.solicitud.cliente_telefono}
                  </span>
                )}
                {detalle.solicitud.cliente_direccion && (
                  <span className="flex items-start gap-2">
                    <MapPin size={14} className="mt-0.5 shrink-0" />
                    {detalle.solicitud.cliente_direccion}
                  </span>
                )}
              </div>
            </section>

            {/* Personalización */}
            {detalle.solicitud.opciones_detalle.length > 0 && (
              <section className={card}>
                <h3 className={sectionTitle}>Personalización</h3>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {detalle.solicitud.opciones_detalle.map((opcion) => (
                    <span
                      key={opcion.id}
                      className="inline-flex rounded-full bg-brand-light px-2.5 py-1 text-[11px] font-semibold text-brand-gray"
                    >
                      <span className="font-bold text-primary">
                        {TIPO_LABELS[opcion.tipo] ?? opcion.tipo}:
                      </span>
                      <span className="ml-1">{opcion.valor}</span>
                    </span>
                  ))}
                </div>
              </section>
            )}

            {/* Medidas y croquis */}
            {(detalle.solicitud.ancho_cm ||
              detalle.solicitud.alto_cm ||
              detalle.solicitud.profundidad_cm ||
              detalle.solicitud.croquis ||
              !detalle.solicitud.medidas_completas) && (
              <section className={card}>
                <h3 className={sectionTitle}>
                  <Ruler size={15} />
                  Medidas
                </h3>
                {dimensiones(detalle.solicitud) ? (
                  <p className="mt-2 flex items-center gap-2 text-xs text-brand-gray">
                    <Ruler size={14} />
                    {dimensiones(detalle.solicitud)}
                  </p>
                ) : (
                  <p className="mt-2 text-xs text-brand-gray">Sin medidas registradas.</p>
                )}
                {detalle.solicitud.precio_estimado && (
                  <p className="mt-1 text-xs text-brand-gray">
                    Monto estimado:{" "}
                    <b className="text-primary">{money(detalle.solicitud.precio_estimado)}</b>
                  </p>
                )}
                {detalle.solicitud.croquis && (
                  <a
                    href={detalle.solicitud.croquis}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-2 inline-flex items-center gap-1.5 text-xs font-bold text-accent transition hover:text-primary"
                  >
                    <FileImage size={14} />
                    Ver croquis
                    <ExternalLink size={12} />
                  </a>
                )}
                {!detalle.solicitud.medidas_completas && detalle.solicitud.requiere_visita && (
                  <p className="mt-2 rounded-lg bg-amber-50 px-2.5 py-1.5 text-[11px] font-semibold text-amber-700">
                    Las medidas se completan con la visita técnica.
                  </p>
                )}
              </section>
            )}

            {/* Visitas técnicas */}
            {detalle.visitas.length > 0 && (
              <section className={card}>
                <h3 className={sectionTitle}>
                  <CalendarDays size={15} />
                  Visitas técnicas
                </h3>
                <div className="mt-2 grid gap-2">
                  {detalle.visitas.map((visita) => (
                    <div
                      key={visita.id}
                      className="rounded-xl border border-brand-border bg-brand-light/60 p-3"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-[11px] font-bold text-primary">
                          Visita #{visita.id}
                        </span>
                        <AdminBadge {...VISITA_META[visita.estado]} />
                      </div>
                      <div className="mt-2 grid gap-1.5 text-[11px] text-brand-gray">
                        <span className="flex items-center gap-1.5">
                          <CalendarDays size={13} />
                          {fdate(visita.fecha)} · {timeShort(visita.horario)} hs
                        </span>
                        <span className="flex items-center gap-1.5">
                          <Wrench size={13} />
                          {visita.tecnico_nombre ?? "Sin técnico"}
                        </span>
                        <span className="flex items-center gap-1.5">
                          <Users size={13} />
                          {visita.ayudante_nombre ?? "Sin ayudante"}
                        </span>
                        <span className="flex items-start gap-1.5">
                          <MapPin size={13} className="mt-0.5 shrink-0" />
                          {visita.direccion_obra}
                        </span>
                        {(visita.ancho_real_cm || visita.alto_real_cm) && (
                          <span className="flex items-center gap-1.5">
                            <Ruler size={13} />
                            {[
                              visita.ancho_real_cm ? `Ancho ${medida(visita.ancho_real_cm)} cm` : "",
                              visita.alto_real_cm ? `Alto ${medida(visita.alto_real_cm)} cm` : "",
                            ]
                              .filter(Boolean)
                              .join(" · ")}
                          </span>
                        )}
                        {visita.observaciones && (
                          <p className="rounded-lg bg-surface px-2.5 py-1.5 text-[11px] text-primary">
                            {visita.observaciones}
                          </p>
                        )}
                      </div>
                      {visita.estado === "pendiente_asignacion" && (
                        <p className="mt-2 rounded-lg bg-amber-50 px-2.5 py-1.5 text-[11px] font-semibold text-amber-700">
                          Confírmala en la sección{" "}
                          <Link
                            href="/admin/visitas"
                            className="underline transition hover:text-primary"
                          >
                            Visitas
                          </Link>
                          .
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Cotizaciones */}
            <section className={card}>
              <h3 className={sectionTitle}>Cotizaciones</h3>

              <div className="mt-2 grid gap-2">
                {detalle.cotizaciones.length === 0 && (
                  <p className="text-xs text-brand-gray">Todavía no se envió ninguna cotización.</p>
                )}

                {detalle.cotizaciones.map((cotizacion, index) => (
                  <div
                    key={cotizacion.id}
                    className="rounded-xl border border-brand-border p-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="flex items-center gap-1.5 text-[11px] font-bold text-primary">
                        Cotización #{cotizacion.id}
                        {index === 0 && (
                          <span className="rounded-full bg-brand-light px-1.5 py-0.5 text-[9px] font-extrabold uppercase tracking-wide text-brand-gray">
                            Última
                          </span>
                        )}
                      </span>
                      <AdminBadge {...COTIZACION_META[cotizacion.estado]} />
                    </div>

                    <dl className="mt-2 grid gap-1">
                      <div className="flex items-baseline justify-between gap-3">
                        <dt className="text-[11px] text-brand-gray">Precio final</dt>
                        <dd className="text-xs font-bold text-primary">
                          {money(cotizacion.precio_final)}
                        </dd>
                      </div>
                      {cotizacion.costo_final && (
                        <div className="flex items-baseline justify-between gap-3">
                          <dt className="text-[11px] text-brand-gray">Costo final (admin)</dt>
                          <dd className="text-[11px] font-bold text-primary">
                            {money(cotizacion.costo_final)}
                          </dd>
                        </div>
                      )}
                      <div className="flex items-baseline justify-between gap-3">
                        <dt className="text-[11px] text-brand-gray">Entrega estimada</dt>
                        <dd className="text-[11px] font-bold text-primary">
                          {fdate(cotizacion.fecha_entrega_estimada)}
                        </dd>
                      </div>
                      <div className="flex items-baseline justify-between gap-3">
                        <dt className="text-[11px] text-brand-gray">Enviada</dt>
                        <dd className="text-[11px] font-bold text-primary">
                          {fdatetime(cotizacion.fecha_envio)}
                        </dd>
                      </div>
                    </dl>
                  </div>
                ))}
              </div>

              {puedeCotizar ? (
                <form
                  onSubmit={enviarCotizacion}
                  className="mt-3 grid gap-2.5 rounded-xl border border-dashed border-brand-border bg-brand-light/50 p-3"
                >
                  <span className="text-[11px] font-bold text-primary">Enviar cotización</span>

                  <div className="grid gap-2 sm:grid-cols-2">
                    <label className="grid gap-1">
                      <span className={fieldLabel}>Costo final (Bs)</span>
                      <input
                        type="number"
                        min={0}
                        step="0.01"
                        value={costo}
                        onChange={(event) => setCosto(event.target.value)}
                        placeholder="0"
                        className={fieldInput}
                      />
                    </label>
                    <label className="grid gap-1">
                      <span className={fieldLabel}>Precio final (Bs)</span>
                      <input
                        type="number"
                        min={0}
                        step="0.01"
                        value={precio}
                        onChange={(event) => setPrecio(event.target.value)}
                        placeholder="0"
                        className={fieldInput}
                      />
                    </label>
                  </div>

                  <label className="grid gap-1">
                    <span className={fieldLabel}>Fecha de entrega estimada</span>
                    <input
                      type="date"
                      min={minFecha}
                      value={entrega}
                      onChange={(event) => setEntrega(event.target.value)}
                      className={fieldInput}
                    />
                  </label>

                  {formError && (
                    <p role="alert" className="text-[11px] font-bold text-red-600">
                      {formError}
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={enviandoCotizacion}
                    className="inline-flex items-center justify-center gap-2 rounded-lg bg-accent px-3.5 py-2 text-xs font-bold text-white shadow-lg shadow-accent/25 transition hover:bg-[#1f7db5] disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/70"
                  >
                    <SendHorizontal size={14} />
                    {enviandoCotizacion ? "Enviando…" : "Enviar cotización"}
                  </button>
                </form>
              ) : (
                <p className="mt-3 rounded-xl border border-dashed border-brand-border bg-brand-light/50 px-3 py-2.5 text-[11px] text-brand-gray">
                  {motivoSinCotizar(detalle.solicitud, ultima)}
                </p>
              )}
            </section>

            {/* Mensajes de la última cotización */}
            {ultima && (
              <section className="overflow-hidden rounded-2xl border border-brand-border bg-surface">
                <div className="flex items-center justify-between gap-2 border-b border-brand-border px-4 py-2.5">
                  <span className="flex items-center gap-2 text-xs font-bold text-primary">
                    <MessageSquare size={15} />
                    Conversación · Cotización #{ultima.id}
                  </span>
                  <span className="text-[11px] font-semibold text-brand-gray">
                    {mensajes?.length ?? 0}
                  </span>
                </div>

                <div className="grid max-h-64 gap-2 overflow-y-auto bg-brand-light/60 p-3">
                  {mensajes === null && (
                    <div className="h-14 animate-pulse rounded-xl bg-surface/80" />
                  )}

                  {mensajes?.length === 0 && !mensajesError && (
                    <p className="text-[11px] text-brand-gray">Aún no hay mensajes.</p>
                  )}

                  {mensajes?.map((mensaje) => {
                    const taller = mensaje.remitente === "taller";
                    return (
                      <div
                        key={mensaje.id}
                        className={`max-w-[85%] rounded-xl px-3 py-2 text-xs leading-relaxed ${
                          taller
                            ? "ml-auto bg-accent text-white"
                            : "border border-brand-border bg-surface text-primary"
                        }`}
                      >
                        <p className="whitespace-pre-line break-words">{mensaje.texto}</p>
                        <small
                          className={`mt-1 block text-[10px] ${
                            taller ? "text-white/75" : "text-brand-gray"
                          }`}
                        >
                          {mensaje.autor_nombre} · {fdatetime(mensaje.fecha_envio)}
                        </small>
                      </div>
                    );
                  })}
                </div>

                {mensajesError && (
                  <p role="alert" className="px-3 pt-2 text-[11px] font-bold text-red-600">
                    {mensajesError}
                  </p>
                )}

                <form
                  onSubmit={enviarMensaje}
                  className="flex items-center gap-2 border-t border-brand-border p-3"
                >
                  <input
                    value={respuesta}
                    onChange={(event) => setRespuesta(event.target.value)}
                    placeholder="Responder al cliente..."
                    aria-label="Responder al cliente"
                    className="min-w-0 flex-1 rounded-lg border border-brand-border bg-surface px-3 py-2 text-sm text-primary placeholder:text-brand-gray focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20"
                  />
                  <button
                    type="submit"
                    disabled={!respuesta.trim() || enviandoMensaje}
                    aria-label="Enviar respuesta"
                    className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-primary text-white transition hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <SendHorizontal size={16} />
                  </button>
                </form>
              </section>
            )}

            {/* Pedido */}
            {detalle.pedido && (
              <section className={card}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className={sectionTitle}>
                    <Package size={15} />
                    Pedido #{detalle.pedido.id}
                  </h3>
                  <AdminBadge {...PEDIDO_META[detalle.pedido.estado]} />
                </div>

                <dl className="mt-2 grid gap-1">
                  <div className="flex items-baseline justify-between gap-3">
                    <dt className="text-[11px] text-brand-gray">Monto</dt>
                    <dd className="text-xs font-bold text-primary">
                      {money(detalle.pedido.monto)}
                    </dd>
                  </div>
                  <div className="flex items-baseline justify-between gap-3">
                    <dt className="text-[11px] text-brand-gray">Anticipo</dt>
                    <dd className="text-[11px] font-bold text-primary">
                      {money(detalle.pedido.anticipo)}
                    </dd>
                  </div>
                  <div className="flex items-baseline justify-between gap-3">
                    <dt className="text-[11px] text-brand-gray">Entrega estimada</dt>
                    <dd className="text-[11px] font-bold text-primary">
                      {fdate(detalle.pedido.fecha_entrega_estimada)}
                    </dd>
                  </div>
                </dl>

                {siguientePedido && (
                  <button
                    type="button"
                    onClick={() => avanzarPedido(detalle.pedido!, siguientePedido)}
                    disabled={avanzandoPedido}
                    className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-primary px-3.5 py-2 text-xs font-bold text-white transition hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/70"
                  >
                    <ArrowRight size={14} />
                    {avanzandoPedido
                      ? "Actualizando…"
                      : `Avanzar a ${PEDIDO_META[siguientePedido].label}`}
                  </button>
                )}
              </section>
            )}
          </div>
        )}
      </aside>
    </div>
  );
}
