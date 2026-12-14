"use client";
/* eslint-disable react-hooks/set-state-in-effect */
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";

import ProductArt from "@/components/admin/ProductArt";
import { useToast } from "@/components/admin/ToastProvider";
import Icon from "@/components/site/Icon";
import { useSiteStore } from "@/components/site/SiteStore";
import { api, ApiError } from "@/lib/api";
import type {
  Cotizacion,
  Mensaje,
  Pedido,
  ProductoResumen,
  Solicitud,
  SolicitudEstado,
  Visita,
} from "@/lib/api-types";
import {
  categoryKind,
  COTIZACION_META,
  fdate,
  fdateLong,
  fdatetime,
  money,
  PEDIDO_META,
  SOLICITUD_META,
  TIPO_LABELS,
  timeShort,
  VISITA_META,
  todayISO,
} from "@/lib/labels";

type FilterKey = "todas" | SolicitudEstado;
type ModalState =
  | { kind: "aceptar" | "rechazar" | "cambios" }
  | { kind: "cancelar-visita"; visitaId: number };

const FILTER_KEYS: FilterKey[] = [
  "todas",
  "en_cotizacion",
  "cotizada",
  "aceptada",
  "rechazada",
];

const FRAME_HEX: Record<string, string> = {
  Blanco: "#F4F7FA",
  "Negro mate": "#22282D",
  Grafito: "#4B545B",
  Natural: "#C3C8CC",
  Bronce: "#8A6443",
  Champaña: "#D8C6A5",
};

function frameFor(solicitud: Solicitud): string {
  const color = solicitud.opciones_detalle.find((opcion) => opcion.tipo === "color");
  return FRAME_HEX[color?.valor ?? ""] ?? "#22282D";
}

function glassFor(solicitud: Solicitud): string {
  return (
    solicitud.opciones_detalle.find((opcion) => opcion.tipo === "vidrio")?.valor ?? "Claro"
  );
}

function ProductThumb({
  solicitud,
  photo,
}: {
  solicitud: Solicitud;
  photo?: string;
}) {
  const [failed, setFailed] = useState(false);
  return (
    <span className="product-art">
      {photo && !failed ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={photo}
          alt={solicitud.producto_nombre}
          loading="lazy"
          onError={() => setFailed(true)}
        />
      ) : (
        <ProductArt
          kind={categoryKind(solicitud.categoria_nombre)}
          frame={frameFor(solicitud)}
          glass={glassFor(solicitud)}
        />
      )}
    </span>
  );
}

/* =========================================================
   Mis solicitudes y pedidos
   ========================================================= */
export default function SolicitudesPage() {
  const store = useSiteStore();
  const toast = useToast();

  const [solicitudes, setSolicitudes] = useState<Solicitud[]>([]);
  const [visitas, setVisitas] = useState<Visita[]>([]);
  const [pedidos, setPedidos] = useState<Pedido[]>([]);
  const [productos, setProductos] = useState<ProductoResumen[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const [filter, setFilter] = useState<FilterKey>("todas");
  const [selectedId, setSelectedId] = useState<number | null>(null);

  const [cotizaciones, setCotizaciones] = useState<Cotizacion[]>([]);
  const [mensajes, setMensajes] = useState<Mensaje[]>([]);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailTick, setDetailTick] = useState(0);

  const [busy, setBusy] = useState(false);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);

  const [modal, setModal] = useState<ModalState | null>(null);
  const [modalText, setModalText] = useState("");

  const [rescheduleId, setRescheduleId] = useState<number | null>(null);
  const [rescheduleDate, setRescheduleDate] = useState("");
  const [rescheduleHorario, setRescheduleHorario] = useState("");
  const [rescheduleSlots, setRescheduleSlots] = useState<string[]>([]);
  const [rescheduleLoading, setRescheduleLoading] = useState(false);
  const [rescheduleError, setRescheduleError] = useState("");

  const fetchAll = useCallback(
    async (showSpinner: boolean) => {
      if (showSpinner) setLoading(true);
      try {
        const [sol, vis, ped, prods] = await Promise.all([
          api.solicitudes(),
          api.visitas(),
          api.pedidos(),
          api.productos().catch(() => [] as ProductoResumen[]),
        ]);
        setSolicitudes(sol);
        setVisitas(vis);
        setPedidos(ped);
        setProductos(prods);
        setLoadError("");
      } catch (err) {
        const message =
          err instanceof ApiError
            ? err.message
            : "No se pudieron cargar tus solicitudes.";
        if (showSpinner) setLoadError(message);
        else toast(message);
      } finally {
        if (showSpinner) setLoading(false);
      }
    },
    [toast],
  );

  useEffect(() => {
    if (store.userLoading) return;
    if (!store.isClient) {
      setLoading(false);
      setSolicitudes([]);
      setVisitas([]);
      setPedidos([]);
      setCotizaciones([]);
      setMensajes([]);
      return;
    }
    void fetchAll(true);
  }, [store.userLoading, store.isClient, fetchAll]);

  const productPhoto = useCallback(
    (productoId: number): string | undefined => {
      return productos.find((producto) => producto.id === productoId)?.fotografias[0]
        ?.archivo;
    },
    [productos],
  );

  const counts = useMemo(() => {
    const base: Record<FilterKey, number> = {
      todas: solicitudes.length,
      en_cotizacion: 0,
      cotizada: 0,
      aceptada: 0,
      rechazada: 0,
    };
    for (const solicitud of solicitudes) {
      base[solicitud.estado] += 1;
    }
    return base;
  }, [solicitudes]);

  const visible = useMemo(
    () =>
      filter === "todas"
        ? solicitudes
        : solicitudes.filter((solicitud) => solicitud.estado === filter),
    [solicitudes, filter],
  );

  const selected = useMemo(
    () => visible.find((solicitud) => solicitud.id === selectedId) ?? visible[0] ?? null,
    [visible, selectedId],
  );
  const selectedKey = selected?.id ?? null;

  useEffect(() => {
    if (!selectedKey) {
      setCotizaciones([]);
      setMensajes([]);
      setDetailLoading(false);
      return;
    }
    let active = true;
    setCotizaciones([]);
    setMensajes([]);
    setDetailLoading(true);
    (async () => {
      try {
        const cots = await api.cotizacionesSolicitud(selectedKey);
        if (!active) return;
        setCotizaciones(cots);
        if (cots.length > 0) {
          const msgs = await api.mensajes(cots[0].id);
          if (active) setMensajes(msgs);
        }
      } catch (err) {
        if (!active) return;
        setCotizaciones([]);
        setMensajes([]);
        toast(
          err instanceof ApiError
            ? err.message
            : "No se pudo cargar la cotización de esta solicitud.",
        );
      } finally {
        if (active) setDetailLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [selectedKey, detailTick, toast]);

  const latest = cotizaciones[0] ?? null;

  const selectedVisitas = useMemo(() => {
    if (!selected) return [];
    const byIds = selected.visitas_ids
      .map((visitaId) => visitas.find((visita) => visita.id === visitaId))
      .filter((visita): visita is Visita => Boolean(visita));
    if (byIds.length > 0) return byIds;
    return visitas.filter((visita) => visita.solicitud_id === selected.id);
  }, [selected, visitas]);

  const selectedPedido = useMemo(() => {
    if (!selected) return null;
    return pedidos.find((pedido) => pedido.solicitud_id === selected.id) ?? null;
  }, [selected, pedidos]);

  useEffect(() => {
    if (rescheduleId === null || !rescheduleDate) {
      setRescheduleSlots([]);
      setRescheduleError("");
      setRescheduleLoading(false);
      return;
    }
    let active = true;
    setRescheduleLoading(true);
    setRescheduleError("");
    api
      .disponibilidad(rescheduleDate, rescheduleId)
      .then((data) => {
        if (!active) return;
        setRescheduleSlots(data.horarios);
        setRescheduleHorario((prev) =>
          prev && data.horarios.includes(prev) ? prev : data.horarios[0] ?? "",
        );
      })
      .catch((err) => {
        if (!active) return;
        setRescheduleSlots([]);
        setRescheduleError(
          err instanceof ApiError
            ? err.message
            : "No se pudo consultar la disponibilidad.",
        );
      })
      .finally(() => {
        if (active) setRescheduleLoading(false);
      });
    return () => {
      active = false;
    };
  }, [rescheduleId, rescheduleDate]);

  async function runAction(
    action: () => Promise<unknown>,
    successMessage: string,
  ): Promise<boolean> {
    setBusy(true);
    try {
      await action();
      toast(successMessage);
      await fetchAll(false);
      setDetailTick((value) => value + 1);
      return true;
    } catch (err) {
      toast(err instanceof ApiError ? err.message : "No se pudo completar la acción.");
      return false;
    } finally {
      setBusy(false);
    }
  }

  function selectSolicitud(id: number) {
    setSelectedId(id);
    setDraft("");
    setRescheduleId(null);
    setModal(null);
    setModalText("");
  }

  async function sendMessage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const text = draft.trim();
    if (!text || !latest || sending) return;
    setSending(true);
    try {
      const message = await api.enviarMensaje(latest.id, text);
      setMensajes((list) => [...list, message]);
      setDraft("");
      toast("Mensaje enviado al taller");
    } catch (err) {
      toast(err instanceof ApiError ? err.message : "No se pudo enviar el mensaje.");
    } finally {
      setSending(false);
    }
  }

  function openReschedule(visita: Visita) {
    setRescheduleId(visita.id);
    setRescheduleDate(visita.fecha);
    setRescheduleHorario(timeShort(visita.horario));
    setRescheduleSlots([]);
    setRescheduleError("");
  }

  async function confirmReschedule() {
    if (rescheduleId === null || !rescheduleDate || !rescheduleHorario) return;
    const ok = await runAction(
      () => api.reprogramarVisita(rescheduleId, {
        fecha: rescheduleDate,
        horario: rescheduleHorario,
      }),
      "Visita reprogramada",
    );
    if (ok) setRescheduleId(null);
  }

  async function confirmModal() {
    if (!modal) return;
    let ok = false;
    if (modal.kind === "aceptar") {
      if (!latest) return;
      ok = await runAction(
        () => api.aceptarCotizacion(latest.id),
        "Cotización aceptada",
      );
    } else if (modal.kind === "rechazar") {
      if (!latest) return;
      ok = await runAction(
        () => api.rechazarCotizacion(latest.id),
        "Cotización rechazada",
      );
    } else if (modal.kind === "cambios") {
      if (!latest) return;
      const text = modalText.trim();
      if (!text) return;
      ok = await runAction(
        () => api.solicitarCambios(latest.id, text),
        "Solicitud de cambios enviada al taller",
      );
    } else if (modal.kind === "cancelar-visita") {
      const visitaId = modal.visitaId;
      ok = await runAction(
        () => api.cancelarVisita(visitaId),
        "Visita técnica cancelada",
      );
      if (ok && rescheduleId === visitaId) setRescheduleId(null);
    }
    if (ok) {
      setModal(null);
      setModalText("");
    }
  }

  const isClient = store.isClient;

  return (
    <>
      <div className="page-head">
        <div className="container">
          <nav className="breadcrumb">
            <Link href="/">Inicio</Link>
            <Icon name="chevron-right" size={13} />
            <span>Mis solicitudes</span>
          </nav>
          <div className="page-title-row">
            <div>
              <span className="eyebrow">Seguimiento</span>
              <h1 className="mt-1">Mis solicitudes y pedidos</h1>
              <p>
                Revisa tus cotizaciones, acepta o solicita cambios, coordina visitas y conversa
                con el taller.
              </p>
            </div>
            {isClient && (
              <Link className="btn btn-outline" href="/catalogo">
                <Icon name="plus" size={15} /> Nueva solicitud
              </Link>
            )}
          </div>
        </div>
      </div>

      <section className="section-tight" style={{ paddingTop: 4 }}>
        <div className="container">
          {store.userLoading ? (
            <div className="card card-pad center">
              <p className="muted">Cargando tu sesión…</p>
            </div>
          ) : !store.user ? (
            <div className="empty">
              <span className="empty-icon">
                <Icon name="user" size={26} />
              </span>
              <h2>Ingresa para ver tus solicitudes</h2>
              <p className="muted">
                Tu historial, visitas técnicas, cotizaciones y pedidos están asociados a tu
                cuenta de cliente.
              </p>
              <Link className="btn btn-primary" href="/ingresar?redirect=/solicitudes">
                Ingresar o registrarme
              </Link>
            </div>
          ) : !isClient ? (
            <div className="empty">
              <span className="empty-icon">
                <Icon name="shield" size={26} />
              </span>
              <h2>Solo las cuentas de cliente tienen solicitudes</h2>
              <p className="muted">
                Tu cuenta actual no tiene perfil de cliente. Las solicitudes, visitas y pedidos
                se gestionan desde las cuentas de cliente.
              </p>
              <div className="row wrap" style={{ justifyContent: "center", gap: 10 }}>
                {store.isAdmin && (
                  <Link className="btn btn-dark" href="/admin">
                    Ir al panel de administración
                  </Link>
                )}
                <Link className="btn btn-outline" href="/catalogo">
                  Volver al catálogo
                </Link>
              </div>
            </div>
          ) : loading ? (
            <div className="card card-pad center">
              <p className="muted">Cargando tus solicitudes, visitas y pedidos…</p>
            </div>
          ) : loadError ? (
            <div className="card card-pad center" style={{ display: "grid", gap: 12 }}>
              <div className="error-box">
                <Icon name="alert" size={16} /> {loadError}
              </div>
              <div>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => void fetchAll(true)}
                >
                  <Icon name="refresh" size={16} /> Reintentar
                </button>
              </div>
            </div>
          ) : solicitudes.length === 0 ? (
            <div className="empty">
              <span className="empty-icon">
                <Icon name="clipboard" size={26} />
              </span>
              <h2>Todavía no tienes solicitudes</h2>
              <p className="muted">
                Explora el catálogo, personaliza un producto y envía tu primera solicitud de
                cotización.
              </p>
              <Link className="btn btn-primary" href="/catalogo">
                Ir al catálogo
              </Link>
            </div>
          ) : (
            <>
              {/* RESUMEN */}
              <div className="kpi-grid" style={{ marginBottom: 20 }}>
                <div className="kpi">
                  <div className="kpi-top">
                    <span className="kpi-icon">
                      <Icon name="clipboard" size={17} />
                    </span>
                  </div>
                  <strong>{solicitudes.length}</strong>
                  <span>Solicitudes en total</span>
                </div>
                <div className="kpi">
                  <div className="kpi-top">
                    <span
                      className="kpi-icon"
                      style={{ background: "var(--warn-soft)", color: "var(--warn)" }}
                    >
                      <Icon name="clock" size={17} />
                    </span>
                  </div>
                  <strong>{counts.en_cotizacion}</strong>
                  <span>En cotización</span>
                </div>
                <div className="kpi">
                  <div className="kpi-top">
                    <span
                      className="kpi-icon"
                      style={{ background: "var(--glass-soft)", color: "var(--glass)" }}
                    >
                      <Icon name="inbox" size={17} />
                    </span>
                  </div>
                  <strong>{counts.cotizada}</strong>
                  <span>Cotizadas</span>
                </div>
                <div className="kpi">
                  <div className="kpi-top">
                    <span
                      className="kpi-icon"
                      style={{ background: "var(--ok-soft)", color: "var(--ok)" }}
                    >
                      <Icon name="check-circle" size={17} />
                    </span>
                  </div>
                  <strong>{counts.aceptada}</strong>
                  <span>Aceptadas</span>
                </div>
              </div>

              <div className="chip-row" style={{ marginBottom: 16 }}>
                {FILTER_KEYS.map((key) => (
                  <button
                    key={key}
                    type="button"
                    className={`chip${filter === key ? " active" : ""}`}
                    onClick={() => setFilter(key)}
                  >
                    {key === "todas" ? "Todas" : SOLICITUD_META[key].label}{" "}
                    <span className="chip-count">{counts[key]}</span>
                  </button>
                ))}
              </div>

              <div className="req-layout">
                {/* LISTA */}
                <div className="req-list">
                  {visible.map((solicitud) => (
                    <button
                      key={solicitud.id}
                      type="button"
                      className={`req-item${selected?.id === solicitud.id ? " active" : ""}`}
                      onClick={() => selectSolicitud(solicitud.id)}
                    >
                      <div className="req-item-top">
                        <span className="req-thumb">
                          <ProductThumb
                            solicitud={solicitud}
                            photo={productPhoto(solicitud.producto_id)}
                          />
                        </span>
                        <div className="grow">
                          <h4>{solicitud.producto_nombre}</h4>
                          <small>
                            #{solicitud.id} · {fdate(solicitud.fecha_registro)}
                          </small>
                        </div>
                        <span style={{ color: "var(--ink-soft)" }}>
                          <Icon name="chevron-right" size={16} />
                        </span>
                      </div>
                      <div className="row-between">
                        <span className={`badge ${SOLICITUD_META[solicitud.estado].tone}`}>
                          {SOLICITUD_META[solicitud.estado].label}
                        </span>
                        {solicitud.precio_estimado ? (
                          <b style={{ fontSize: "0.84rem" }}>
                            {money(solicitud.precio_estimado)}
                          </b>
                        ) : (
                          <span className="tiny muted">Precio por cotizar</span>
                        )}
                      </div>
                    </button>
                  ))}

                  {visible.length === 0 && (
                    <div className="card card-pad center">
                      <p className="muted small">No hay solicitudes con este filtro.</p>
                    </div>
                  )}
                </div>

                {/* DETALLE */}
                {selected && (
                  <div
                    key={selected.id}
                    className="panel card-pad req-detail fade-up"
                    data-key={selected.id}
                  >
                    <div className="req-head">
                      <div>
                        <span className="tiny muted">
                          Solicitud #{selected.id} · {fdate(selected.fecha_registro)}
                        </span>
                        <h2 style={{ fontSize: "1.5rem", marginTop: 4 }}>
                          {selected.producto_nombre}
                        </h2>
                        <div className="row mt-1 wrap" style={{ gap: 8 }}>
                          <span className={`badge ${SOLICITUD_META[selected.estado].tone}`}>
                            {SOLICITUD_META[selected.estado].label}
                          </span>
                          <span className="badge">{selected.categoria_nombre}</span>
                          {selected.requiere_visita ? (
                            <span className="badge">
                              <Icon name="calendar" size={12} /> Visita técnica
                            </span>
                          ) : (
                            <span className="badge">
                              <Icon name="ruler" size={12} /> Medidas propias
                            </span>
                          )}
                        </div>
                      </div>
                      <div className="center">
                        <span className="tiny muted">Precio estimado</span>
                        <div className="price" style={{ fontSize: "1.5rem" }}>
                          {selected.precio_estimado
                            ? money(selected.precio_estimado)
                            : "Por cotizar"}
                        </div>
                      </div>
                    </div>

                    <div
                      className="row wrap"
                      style={{ gap: 18, fontSize: "0.78rem", color: "var(--ink-soft)" }}
                    >
                      <span className="row" style={{ gap: 6 }}>
                        <Icon name="user" size={14} /> {selected.cliente_nombre}
                      </span>
                      <span className="row" style={{ gap: 6 }}>
                        <Icon name="mail" size={14} /> {selected.cliente_email}
                      </span>
                      <span className="row" style={{ gap: 6 }}>
                        <Icon name="phone" size={14} /> {selected.cliente_telefono}
                      </span>
                    </div>

                    {/* PERSONALIZACIÓN / MEDIDAS */}
                    <div className="card card-pad" style={{ boxShadow: "none" }}>
                      <div className="row-between" style={{ marginBottom: 10 }}>
                        <span className="label">Personalización</span>
                        <Link
                          className="tiny"
                          style={{ fontWeight: 800, color: "var(--glass)" }}
                          href={`/producto/${selected.producto_id}`}
                        >
                          Ver producto
                        </Link>
                      </div>
                      <div className="chip-row">
                        {selected.opciones_detalle.length > 0 ? (
                          selected.opciones_detalle.map((opcion) => (
                            <span
                              key={opcion.id}
                              className="badge"
                              style={{ textTransform: "none", letterSpacing: 0 }}
                            >
                              {TIPO_LABELS[opcion.tipo] ?? opcion.tipo}: {opcion.valor}
                            </span>
                          ))
                        ) : (
                          <span className="tiny muted">Sin opciones registradas.</span>
                        )}
                      </div>

                      {!selected.requiere_visita &&
                        (selected.ancho_cm || selected.alto_cm || selected.profundidad_cm) && (
                          <div
                            className="row mt-2 wrap"
                            style={{ gap: 18, fontSize: "0.8rem", color: "var(--ink-2)" }}
                          >
                            {selected.ancho_cm && (
                              <span className="row" style={{ gap: 6 }}>
                                <Icon name="ruler" size={15} /> {selected.ancho_cm} cm ancho
                              </span>
                            )}
                            {selected.alto_cm && (
                              <span className="row" style={{ gap: 6 }}>
                                <Icon name="ruler" size={15} /> {selected.alto_cm} cm alto
                              </span>
                            )}
                            {selected.profundidad_cm && (
                              <span className="row" style={{ gap: 6 }}>
                                <Icon name="ruler" size={15} /> {selected.profundidad_cm} cm
                                profundidad
                              </span>
                            )}
                            {selected.croquis && (
                              <a
                                className="link-btn"
                                href={selected.croquis}
                                target="_blank"
                                rel="noreferrer"
                              >
                                <Icon name="camera" size={15} /> Ver croquis
                              </a>
                            )}
                          </div>
                        )}
                    </div>

                    {/* VISITAS */}
                    {selectedVisitas.map((visita) => (
                      <div key={visita.id} className="visit-card">
                        <div className="row-between wrap">
                          <div className="row" style={{ gap: 10 }}>
                            <span
                              style={{
                                width: 38,
                                height: 38,
                                borderRadius: 10,
                                display: "grid",
                                placeItems: "center",
                                background: "#fff",
                                color: "var(--glass)",
                                flex: "none",
                              }}
                            >
                              <Icon name="calendar" size={18} />
                            </span>
                            <div>
                              <small>Visita técnica #{visita.id}</small>
                              <strong style={{ display: "block", fontSize: "0.9rem" }}>
                                {fdateLong(visita.fecha)} · {timeShort(visita.horario)}
                              </strong>
                              <span
                                className={`badge ${VISITA_META[visita.estado].tone}`}
                                style={{ marginTop: 4 }}
                              >
                                {VISITA_META[visita.estado].label}
                              </span>
                            </div>
                          </div>
                          {visita.estado === "programada" && (
                            <div className="row" style={{ gap: 6 }}>
                              <button
                                type="button"
                                className="btn btn-outline btn-sm"
                                disabled={busy}
                                onClick={() => openReschedule(visita)}
                              >
                                <Icon name="refresh" size={14} /> Reprogramar
                              </button>
                              <button
                                type="button"
                                className="btn btn-ghost btn-sm"
                                disabled={busy}
                                onClick={() =>
                                  setModal({ kind: "cancelar-visita", visitaId: visita.id })
                                }
                              >
                                Cancelar
                              </button>
                            </div>
                          )}
                        </div>

                        {visita.estado === "pendiente_asignacion" && (
                          <p className="tiny muted">
                            <Icon name="info" size={14} /> Pendiente de confirmación por el taller
                          </p>
                        )}

                        {visita.estado === "programada" && rescheduleId === visita.id && (
                          <div className="reschedule">
                            <div className="form-grid">
                              <div className="field">
                                <label htmlFor={`rd-${visita.id}`}>Nueva fecha</label>
                                <input
                                  id={`rd-${visita.id}`}
                                  className="input"
                                  type="date"
                                  min={todayISO()}
                                  value={rescheduleDate}
                                  onChange={(event) => {
                                    setRescheduleDate(event.target.value);
                                    setRescheduleHorario("");
                                  }}
                                />
                              </div>
                              <div className="field">
                                <label htmlFor={`rt-${visita.id}`}>Horario</label>
                                {rescheduleLoading ? (
                                  <select className="select" disabled>
                                    <option>Consultando disponibilidad…</option>
                                  </select>
                                ) : !rescheduleDate ? (
                                  <select className="select" disabled>
                                    <option>Selecciona una fecha</option>
                                  </select>
                                ) : rescheduleError ? (
                                  <select className="select" disabled>
                                    <option>Disponibilidad no disponible</option>
                                  </select>
                                ) : rescheduleSlots.length === 0 ? (
                                  <select className="select" disabled>
                                    <option>Sin horarios disponibles</option>
                                  </select>
                                ) : (
                                  <select
                                    id={`rt-${visita.id}`}
                                    className="select"
                                    value={rescheduleHorario}
                                    onChange={(event) =>
                                      setRescheduleHorario(event.target.value)
                                    }
                                  >
                                    {rescheduleSlots.map((slot) => (
                                      <option key={slot} value={slot}>
                                        {slot}
                                      </option>
                                    ))}
                                  </select>
                                )}
                              </div>
                            </div>

                            {rescheduleError && (
                              <div className="error-box mt-1">
                                <Icon name="alert" size={16} /> {rescheduleError}
                              </div>
                            )}
                            {!rescheduleLoading &&
                              !rescheduleError &&
                              rescheduleDate &&
                              rescheduleSlots.length === 0 && (
                                <div
                                  className="error-box mt-1"
                                  style={{
                                    background: "var(--warn-soft)",
                                    color: "var(--warn)",
                                    borderColor: "#fde68a",
                                  }}
                                >
                                  <Icon name="calendar" size={16} /> No hay horarios
                                  disponibles para esta fecha. Elige otro día.
                                </div>
                              )}

                            <div className="row-between mt-1 wrap">
                              <span className="tiny muted">
                                Sujeto a la agenda y anticipación mínima del taller.
                              </span>
                              <div className="row" style={{ gap: 6 }}>
                                <button
                                  type="button"
                                  className="btn btn-ghost btn-sm"
                                  disabled={busy}
                                  onClick={() => setRescheduleId(null)}
                                >
                                  Cancelar
                                </button>
                                <button
                                  type="button"
                                  className="btn btn-dark btn-sm"
                                  disabled={
                                    busy ||
                                    rescheduleLoading ||
                                    !rescheduleDate ||
                                    !rescheduleHorario
                                  }
                                  onClick={() => void confirmReschedule()}
                                >
                                  Confirmar
                                </button>
                              </div>
                            </div>
                          </div>
                        )}

                        <div
                          className="row wrap"
                          style={{ gap: 22, fontSize: "0.82rem", color: "var(--ink-3)" }}
                        >
                          <span className="row" style={{ gap: 7 }}>
                            <Icon name="map-pin" size={15} /> {visita.direccion_obra}
                          </span>
                          <span className="row" style={{ gap: 7 }}>
                            <Icon name="wrench" size={15} /> Técnico:{" "}
                            <b>{visita.tecnico_nombre ?? "Por asignar"}</b>
                          </span>
                          <span className="row" style={{ gap: 7 }}>
                            <Icon name="users" size={15} /> Ayudante:{" "}
                            <b>{visita.ayudante_nombre ?? "Por asignar"}</b>
                          </span>
                        </div>

                        {(visita.ancho_real_cm ||
                          visita.alto_real_cm ||
                          visita.observaciones) && (
                          <div
                            className="row wrap"
                            style={{ gap: 18, fontSize: "0.8rem", color: "var(--ink-2)" }}
                          >
                            {visita.ancho_real_cm && visita.alto_real_cm && (
                              <span className="row" style={{ gap: 6 }}>
                                <Icon name="ruler" size={15} /> Medidas reales:{" "}
                                <b>
                                  {visita.ancho_real_cm} × {visita.alto_real_cm} cm
                                </b>
                              </span>
                            )}
                            {visita.observaciones && (
                              <span className="row" style={{ gap: 6 }}>
                                <Icon name="message" size={15} /> {visita.observaciones}
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                    ))}

                    {/* PEDIDO */}
                    {selectedPedido && (
                      <div
                        className="card card-pad"
                        style={{ boxShadow: "none", display: "grid", gap: 10 }}
                      >
                        <div className="row-between wrap">
                          <div className="row wrap" style={{ gap: 8 }}>
                            <span className="label">Pedido #{selectedPedido.id}</span>
                            <span
                              className={`badge ${PEDIDO_META[selectedPedido.estado].tone}`}
                            >
                              {PEDIDO_META[selectedPedido.estado].label}
                            </span>
                          </div>
                          <span className="tiny muted">
                            Registrado {fdate(selectedPedido.fecha_registro)}
                          </span>
                        </div>
                        <div className="pay-strip">
                          <div>
                            <span>Monto</span>
                            <b>{money(selectedPedido.monto)}</b>
                          </div>
                          <div>
                            <span>Anticipo</span>
                            <b>{money(selectedPedido.anticipo)}</b>
                          </div>
                          <div>
                            <span>Entrega estimada</span>
                            <b>{fdate(selectedPedido.fecha_entrega_estimada)}</b>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* COTIZACIONES / CHAT */}
                    {detailLoading ? (
                      <div className="card card-pad center tiny muted">
                        Cargando cotizaciones y mensajes…
                      </div>
                    ) : (
                      <>
                        {cotizaciones.length > 0 ? (
                          <div
                            className="card card-pad"
                            style={{ boxShadow: "none", display: "grid", gap: 10 }}
                          >
                            <div className="row-between" style={{ marginBottom: 2 }}>
                              <span className="label">Cotizaciones del taller</span>
                              <span className="tiny muted">
                                {cotizaciones.length} versión(es)
                              </span>
                            </div>
                            {cotizaciones.map((cotizacion, index) => (
                              <div
                                key={cotizacion.id}
                                className="card card-pad"
                                style={{
                                  boxShadow: "none",
                                  background: index === 0 ? "#f8fafc" : "#fff",
                                  display: "grid",
                                  gap: 8,
                                }}
                              >
                                <div className="row-between wrap">
                                  <div className="row wrap" style={{ gap: 8 }}>
                                    <b style={{ fontSize: "0.9rem" }}>
                                      Cotización #{cotizacion.id}
                                    </b>
                                    <span
                                      className={`badge ${
                                        COTIZACION_META[cotizacion.estado].tone
                                      }`}
                                    >
                                      {COTIZACION_META[cotizacion.estado].label}
                                    </span>
                                    {index === 0 && (
                                      <span className="badge glass">Más reciente</span>
                                    )}
                                  </div>
                                  <div className="price" style={{ fontSize: "1.25rem" }}>
                                    {money(cotizacion.precio_final)}
                                  </div>
                                </div>
                                <div
                                  className="row wrap"
                                  style={{
                                    gap: 18,
                                    fontSize: "0.78rem",
                                    color: "var(--ink-soft)",
                                  }}
                                >
                                  <span className="row" style={{ gap: 6 }}>
                                    <Icon name="calendar" size={14} /> Entrega estimada:{" "}
                                    <b style={{ color: "var(--ink)" }}>
                                      {fdate(cotizacion.fecha_entrega_estimada)}
                                    </b>
                                  </span>
                                  <span className="row" style={{ gap: 6 }}>
                                    <Icon name="clock" size={14} /> Enviada:{" "}
                                    <b style={{ color: "var(--ink)" }}>
                                      {fdatetime(cotizacion.fecha_envio)}
                                    </b>
                                  </span>
                                </div>
                                {index === 0 && cotizacion.estado === "cambios_solicitados" && (
                                  <p className="tiny muted">
                                    Solicitaste cambios a esta cotización. El taller revisará tu
                                    solicitud y enviará una nueva versión.
                                  </p>
                                )}
                                {index === 0 && cotizacion.estado === "rechazada" && (
                                  <p className="tiny muted">
                                    Esta cotización fue rechazada. Puedes contactar al taller por
                                    el chat si deseas retomarla.
                                  </p>
                                )}
                              </div>
                            ))}
                          </div>
                        ) : (
                          <div className="card card-pad center" style={{ boxShadow: "none" }}>
                            <p className="small muted">
                              Aún no hay una cotización del taller. Te avisaremos cuando esté
                              lista.
                            </p>
                          </div>
                        )}

                        {latest?.estado === "enviada" && (
                          <div className="actions-box">
                            <div>
                              <strong style={{ fontSize: "0.9rem" }}>
                                ¿Qué deseas hacer con la cotización?
                              </strong>
                              <p className="tiny muted">
                                Al aceptar, el taller coordinará contigo el anticipo y la
                                entrega.
                              </p>
                            </div>
                            <div className="row wrap" style={{ gap: 8 }}>
                              <button
                                type="button"
                                className="btn btn-ghost btn-sm"
                                disabled={busy}
                                onClick={() => {
                                  setModalText("");
                                  setModal({ kind: "rechazar" });
                                }}
                              >
                                Rechazar
                              </button>
                              <button
                                type="button"
                                className="btn btn-outline btn-sm"
                                disabled={busy}
                                onClick={() => {
                                  setModalText("");
                                  setModal({ kind: "cambios" });
                                }}
                              >
                                Solicitar cambios
                              </button>
                              <button
                                type="button"
                                className="btn btn-primary btn-sm"
                                disabled={busy}
                                onClick={() => {
                                  setModalText("");
                                  setModal({ kind: "aceptar" });
                                }}
                              >
                                <Icon name="check" size={15} /> Aceptar cotización
                              </button>
                            </div>
                          </div>
                        )}

                        {latest && (
                          <div className="chat">
                            <div className="chat-head">
                              <span className="row" style={{ gap: 8 }}>
                                <Icon name="message" size={16} /> Mensajes con el taller
                              </span>
                              <span className="tiny muted">
                                Cotización #{latest.id} · {mensajes.length} mensaje(s)
                              </span>
                            </div>
                            <div className="chat-body">
                              {mensajes.length === 0 && (
                                <p className="tiny muted center">
                                  Aún no hay mensajes. Escribe al taller si tienes dudas sobre
                                  tu cotización.
                                </p>
                              )}
                              {mensajes.map((mensaje) => (
                                <div
                                  key={mensaje.id}
                                  className={`msg ${
                                    mensaje.remitente === "cliente" ? "me" : "them"
                                  }`}
                                >
                                  {mensaje.texto}
                                  <small>
                                    {mensaje.remitente === "cliente"
                                      ? "Tú"
                                      : mensaje.autor_nombre || "Taller AlumGlass"}{" "}
                                    · {fdatetime(mensaje.fecha_envio)}
                                  </small>
                                </div>
                              ))}
                            </div>
                            <form className="chat-form" onSubmit={sendMessage}>
                              <input
                                className="input"
                                placeholder="Escribe un mensaje al taller..."
                                value={draft}
                                onChange={(event) => setDraft(event.target.value)}
                                aria-label="Mensaje"
                              />
                              <button
                                className="btn btn-dark"
                                type="submit"
                                disabled={!draft.trim() || sending}
                                aria-label="Enviar"
                              >
                                <Icon name="send" size={17} />
                              </button>
                            </form>
                          </div>
                        )}
                      </>
                    )}
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </section>

      {/* MODALES */}
      {modal && selected && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          onClick={() => {
            if (!busy) {
              setModal(null);
              setModalText("");
            }
          }}
        >
          <div className="modal" onClick={(event) => event.stopPropagation()}>
            {modal.kind === "aceptar" && (
              <>
                <div className="row-between">
                  <h3>Aceptar cotización</h3>
                  <button
                    type="button"
                    className="icon-btn"
                    disabled={busy}
                    onClick={() => setModal(null)}
                    aria-label="Cerrar"
                  >
                    <Icon name="close" size={17} />
                  </button>
                </div>
                <p className="small muted">
                  Al aceptar, confirmas que deseas continuar con el trabajo. El taller se
                  pondrá en contacto contigo para coordinar el anticipo y la entrega.
                </p>
                {latest && (
                  <div className="pay-strip">
                    <div>
                      <span>Total cotizado</span>
                      <b>{money(latest.precio_final)}</b>
                    </div>
                    <div>
                      <span>Entrega estimada</span>
                      <b>{fdate(latest.fecha_entrega_estimada)}</b>
                    </div>
                  </div>
                )}
                <div className="row" style={{ justifyContent: "flex-end", gap: 8 }}>
                  <button
                    type="button"
                    className="btn btn-ghost"
                    disabled={busy}
                    onClick={() => setModal(null)}
                  >
                    Cancelar
                  </button>
                  <button
                    type="button"
                    className="btn btn-primary"
                    disabled={busy}
                    onClick={() => void confirmModal()}
                  >
                    <Icon name="check" size={16} />{" "}
                    {busy ? "Procesando…" : "Confirmar y aceptar"}
                  </button>
                </div>
              </>
            )}

            {modal.kind === "rechazar" && (
              <>
                <div className="row-between">
                  <h3>Rechazar cotización</h3>
                  <button
                    type="button"
                    className="icon-btn"
                    disabled={busy}
                    onClick={() => setModal(null)}
                    aria-label="Cerrar"
                  >
                    <Icon name="close" size={17} />
                  </button>
                </div>
                <p className="small muted">
                  Esta acción marcará la cotización como rechazada. Si cambias de opinión,
                  puedes escribir al taller desde el chat.
                </p>
                <div className="row" style={{ justifyContent: "flex-end", gap: 8 }}>
                  <button
                    type="button"
                    className="btn btn-ghost"
                    disabled={busy}
                    onClick={() => setModal(null)}
                  >
                    Volver
                  </button>
                  <button
                    type="button"
                    className="btn btn-dark"
                    disabled={busy}
                    onClick={() => void confirmModal()}
                  >
                    {busy ? "Procesando…" : "Rechazar cotización"}
                  </button>
                </div>
              </>
            )}

            {modal.kind === "cambios" && (
              <>
                <div className="row-between">
                  <h3>Solicitar cambios</h3>
                  <button
                    type="button"
                    className="icon-btn"
                    disabled={busy}
                    onClick={() => setModal(null)}
                    aria-label="Cerrar"
                  >
                    <Icon name="close" size={17} />
                  </button>
                </div>
                <p className="small muted">
                  Cuéntanos qué te gustaría ajustar. El taller revisará tu mensaje y enviará
                  una nueva versión de la cotización.
                </p>
                <div className="field">
                  <label htmlFor="changes">¿Qué te gustaría ajustar?</label>
                  <textarea
                    id="changes"
                    className="textarea"
                    placeholder="Ej. Prefiero el aluminio en color natural y una hoja más..."
                    value={modalText}
                    onChange={(event) => setModalText(event.target.value)}
                  />
                </div>
                <div className="row" style={{ justifyContent: "flex-end", gap: 8 }}>
                  <button
                    type="button"
                    className="btn btn-ghost"
                    disabled={busy}
                    onClick={() => setModal(null)}
                  >
                    Cancelar
                  </button>
                  <button
                    type="button"
                    className="btn btn-dark"
                    disabled={busy || !modalText.trim()}
                    onClick={() => void confirmModal()}
                  >
                    {busy ? "Enviando…" : "Enviar solicitud"}
                  </button>
                </div>
              </>
            )}

            {modal.kind === "cancelar-visita" && (
              <>
                <div className="row-between">
                  <h3>Cancelar visita técnica</h3>
                  <button
                    type="button"
                    className="icon-btn"
                    disabled={busy}
                    onClick={() => setModal(null)}
                    aria-label="Cerrar"
                  >
                    <Icon name="close" size={17} />
                  </button>
                </div>
                <p className="small muted">
                  La visita quedará cancelada. Si deseas coordinar otra fecha, contacta al
                  taller o envía una nueva solicitud.
                </p>
                <div className="row" style={{ justifyContent: "flex-end", gap: 8 }}>
                  <button
                    type="button"
                    className="btn btn-ghost"
                    disabled={busy}
                    onClick={() => setModal(null)}
                  >
                    Mantener visita
                  </button>
                  <button
                    type="button"
                    className="btn btn-dark"
                    disabled={busy}
                    onClick={() => void confirmModal()}
                  >
                    {busy ? "Procesando…" : "Sí, cancelar"}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </>
  );
}

