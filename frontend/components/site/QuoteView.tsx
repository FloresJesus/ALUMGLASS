"use client";
/* eslint-disable react-hooks/set-state-in-effect */
import Link from "next/link";
import {
  Fragment,
  useEffect,
  useMemo,
  useState,
  type ChangeEvent,
} from "react";

import ProductArt from "@/components/admin/ProductArt";
import Icon from "@/components/site/Icon";
import { selectionForProduct, useSiteStore } from "@/components/site/SiteStore";
import { api, ApiError } from "@/lib/api";
import type { ProductoDetalle, Solicitud } from "@/lib/api-types";
import {
  categoryKind,
  fdateLong,
  money,
  SOLICITUD_META,
  TIPO_LABELS,
  TIPOS_ORDEN,
  todayISO,
} from "@/lib/labels";

type Step = 1 | 2 | 3;

const STEPS: { n: Step; label: string }[] = [
  { n: 1, label: "Personalización" },
  { n: 2, label: "Detalles" },
  { n: 3, label: "Confirmación" },
];

const FRAME_HEX: Record<string, string> = {
  Blanco: "#F4F7FA",
  "Negro mate": "#22282D",
  Grafito: "#4B545B",
  Natural: "#C3C8CC",
  Bronce: "#8A6443",
  Champaña: "#D8C6A5",
};

function optionLabel(tipo: string): string {
  return TIPO_LABELS[tipo] ?? tipo.charAt(0).toUpperCase() + tipo.slice(1);
}

/* =========================================================
   Asistente de solicitud de cotización
   ========================================================= */
export default function QuoteView({ id }: { id: string }) {
  const store = useSiteStore();
  const productId = Number(id);

  const [product, setProduct] = useState<ProductoDetalle | null>(null);
  const [productLoading, setProductLoading] = useState(true);
  const [productError, setProductError] = useState("");
  const [estimate, setEstimate] = useState<string | null>(null);

  const [step, setStep] = useState<Step>(1);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState<Solicitud | null>(null);

  const [addressEdited, setAddressEdited] = useState<string | null>(null);
  const [visitDate, setVisitDate] = useState("");
  const [visitHorario, setVisitHorario] = useState("");
  const [slots, setSlots] = useState<string[]>([]);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [slotsError, setSlotsError] = useState("");

  const [ancho, setAncho] = useState("");
  const [alto, setAlto] = useState("");
  const [profundidad, setProfundidad] = useState("");
  const [croquis, setCroquis] = useState<File | null>(null);
  const [croquisUrl, setCroquisUrl] = useState("");

  const [agree, setAgree] = useState(false);

  const address = addressEdited ?? store.user?.direccion ?? "";

  /* Producto */
  useEffect(() => {
    if (!Number.isFinite(productId) || productId <= 0) {
      setProductError("El identificador del producto no es válido.");
      setProductLoading(false);
      return;
    }
    let active = true;
    setProduct(null);
    setEstimate(null);
    setProductLoading(true);
    setProductError("");
    api
      .producto(productId)
      .then((data) => {
        if (active) setProduct(data);
      })
      .catch((err) => {
        if (!active) return;
        setProductError(
          err instanceof ApiError ? err.message : "No pudimos cargar el producto.",
        );
      })
      .finally(() => {
        if (active) setProductLoading(false);
      });
    return () => {
      active = false;
    };
  }, [productId]);

  /* Selección de opciones */
  const selection = useMemo(
    () => (product ? selectionForProduct(product, store.draft) : {}),
    [product, store.draft],
  );
  const selectedIds = useMemo(
    () => Array.from(new Set(Object.values(selection))),
    [selection],
  );

  const optionGroups = useMemo(() => {
    if (!product) return [];
    const activas = product.opciones.filter((opcion) => opcion.activo);
    const tipos = Array.from(new Set(activas.map((opcion) => opcion.tipo)));
    tipos.sort((a, b) => {
      const ia = TIPOS_ORDEN.indexOf(a);
      const ib = TIPOS_ORDEN.indexOf(b);
      return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
    });
    return tipos.map((tipo) => ({
      tipo,
      label: optionLabel(tipo),
      opciones: activas.filter((opcion) => opcion.tipo === tipo),
    }));
  }, [product]);

  const summary = useMemo(
    () =>
      optionGroups.map((group) => {
        const option = group.opciones.find((item) => item.id === selection[group.tipo]);
        return { label: group.label, value: option?.valor ?? "Por definir" };
      }),
    [optionGroups, selection],
  );
  const summaryText = summary.map((item) => `${item.label}: ${item.value}`).join(" · ");

  /* Precio estimado real desde la API */
  useEffect(() => {
    if (!product) {
      setEstimate(null);
      return;
    }
    if (selectedIds.length === 0) {
      setEstimate(null);
      return;
    }
    let active = true;
    api
      .estimarPrecio(product.id, selectedIds)
      .then((data) => {
        if (active) setEstimate(data.precio_estimado);
      })
      .catch(() => {
        if (active) setEstimate(null);
      });
    return () => {
      active = false;
    };
  }, [product, selectedIds]);

  /* Disponibilidad de visitas */
  useEffect(() => {
    if (!product?.requiere_visita || !visitDate || !store.isClient) {
      setSlots([]);
      setSlotsError("");
      setSlotsLoading(false);
      return;
    }
    let active = true;
    setSlotsLoading(true);
    setSlotsError("");
    api
      .disponibilidad(visitDate)
      .then((data) => {
        if (!active) return;
        setSlots(data.horarios);
        setVisitHorario((prev) =>
          prev && data.horarios.includes(prev) ? prev : "",
        );
      })
      .catch((err) => {
        if (!active) return;
        setSlots([]);
        setSlotsError(
          err instanceof ApiError
            ? err.message
            : "No se pudo consultar la disponibilidad.",
        );
      })
      .finally(() => {
        if (active) setSlotsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [product?.requiere_visita, visitDate, store.isClient]);

  function selectOption(tipo: string, optionId: number) {
    if (!product) return;
    setError("");
    store.setDraft(product.id, { ...selection, [tipo]: optionId });
  }

  function onCroquisChange(event: ChangeEvent<HTMLInputElement>) {
    const input = event.target;
    const file = input.files?.[0] ?? null;
    input.value = "";
    if (!file) return;
    if (croquisUrl) URL.revokeObjectURL(croquisUrl);
    setCroquis(file);
    setCroquisUrl(typeof URL !== "undefined" ? URL.createObjectURL(file) : "");
    setError("");
  }

  function clearCroquis() {
    if (croquisUrl) URL.revokeObjectURL(croquisUrl);
    setCroquis(null);
    setCroquisUrl("");
  }

  function validateStepTwo(): boolean {
    if (!product) return false;
    if (product.requiere_visita) {
      if (!address.trim()) {
        setError("Ingresa la dirección de la obra donde se realizará la visita.");
        return false;
      }
      if (!visitDate) {
        setError("Selecciona una fecha para la visita técnica.");
        return false;
      }
      if (!visitHorario) {
        setError("Selecciona un horario disponible para la visita.");
        return false;
      }
      return true;
    }
    const w = Number(ancho);
    const h = Number(alto);
    const d = Number(profundidad);
    if (
      !ancho.trim() ||
      !alto.trim() ||
      !profundidad.trim() ||
      !Number.isFinite(w) ||
      !Number.isFinite(h) ||
      !Number.isFinite(d) ||
      w <= 0 ||
      h <= 0 ||
      d <= 0
    ) {
      setError("Ingresa ancho, alto y profundidad válidos mayores a 0 cm.");
      return false;
    }
    return true;
  }

  function next() {
    if (!product) return;
    setError("");
    if (step === 1) {
      const missing = optionGroups.find((group) => !selection[group.tipo]);
      if (missing) {
        setError(`Selecciona una opción para ${missing.label}.`);
        return;
      }
      setStep(2);
      return;
    }
    if (step === 2) {
      if (!validateStepTwo()) return;
      setStep(3);
    }
  }

  function back() {
    setError("");
    setStep((current) => Math.max(1, current - 1) as Step);
  }

  async function submit() {
    if (!product || !agree || submitting) return;
    setError("");
    if (!validateStepTwo()) return;
    if (selectedIds.length === 0 && optionGroups.length > 0) {
      setError("Selecciona las opciones de tu producto antes de enviar.");
      return;
    }
    setSubmitting(true);
    try {
      let created: Solicitud;
      if (product.requiere_visita) {
        created = await api.crearSolicitudJson({
          producto_id: product.id,
          opciones_ids: selectedIds,
          direccion_obra: address.trim(),
          fecha: visitDate,
          horario: visitHorario,
        });
      } else {
        const payload = {
          producto_id: product.id,
          opciones_ids: selectedIds,
          ancho_cm: String(Number(ancho)),
          alto_cm: String(Number(alto)),
          profundidad_cm: String(Number(profundidad)),
        };
        if (croquis) {
          const formData = new FormData();
          formData.append("producto_id", String(product.id));
          for (const opcionId of selectedIds) {
            formData.append("opciones_ids", String(opcionId));
          }
          formData.append("ancho_cm", payload.ancho_cm);
          formData.append("alto_cm", payload.alto_cm);
          formData.append("profundidad_cm", payload.profundidad_cm);
          formData.append("croquis", croquis);
          created = await api.crearSolicitud(formData);
        } else {
          created = await api.crearSolicitudJson(payload);
        }
      }
      store.clearDraft();
      setSuccess(created);
      if (typeof window !== "undefined") {
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "No se pudo enviar la solicitud. Inténtalo de nuevo.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  /* ---------- Estados de sesión ---------- */
  if (store.userLoading) {
    return (
      <section className="section">
        <div className="container" style={{ maxWidth: 720 }}>
          <div className="card card-pad center">
            <p className="muted">Cargando tu sesión…</p>
          </div>
        </div>
      </section>
    );
  }

  if (!store.user) {
    return (
      <section className="section">
        <div className="container">
          <div className="empty">
            <span className="empty-icon">
              <Icon name="user" size={26} />
            </span>
            <h2>Ingresa para solicitar tu cotización</h2>
            <p className="muted">
              Inicia sesión como cliente para registrar tu solicitud y dar seguimiento a la
              cotización del taller.
            </p>
            <Link
              className="btn btn-primary"
              href={`/ingresar?redirect=${encodeURIComponent(`/cotizar/${id}`)}`}
            >
              Ingresar o registrarme
            </Link>
          </div>
        </div>
      </section>
    );
  }

  if (!store.isClient) {
    return (
      <section className="section">
        <div className="container">
          <div className="empty">
            <span className="empty-icon">
              <Icon name="shield" size={26} />
            </span>
            <h2>Solo las cuentas de cliente pueden crear solicitudes</h2>
            <p className="muted">
              Tu cuenta actual no tiene perfil de cliente, por lo que no puede enviar
              solicitudes de cotización.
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
        </div>
      </section>
    );
  }

  /* ---------- Éxito ---------- */
  if (success) {
    const isVisit = success.requiere_visita;
    return (
      <section className="section">
        <div className="container" style={{ maxWidth: 720 }}>
          <div
            className="card card-pad center fade-up"
            style={{
              display: "grid",
              gap: 16,
              justifyItems: "center",
              padding: "clamp(28px, 5vw, 52px)",
            }}
          >
            <span className="success-icon">
              <Icon name="check-circle" size={40} />
            </span>
            <span className="eyebrow glass">Solicitud #{success.id}</span>
            <h1 style={{ fontSize: "clamp(1.8rem, 4vw, 2.6rem)" }}>
              ¡Recibimos tu solicitud!
            </h1>
            <p className="muted" style={{ maxWidth: "48ch" }}>
              {isVisit
                ? "El taller revisará tu solicitud y confirmará la visita técnica con el técnico y su ayudante asignados."
                : "El taller revisará tus medidas y te enviará la cotización final en tu panel de Mis solicitudes."}
            </p>

            <div
              className="card card-pad"
              style={{
                width: "100%",
                textAlign: "left",
                display: "grid",
                gap: 10,
                background: "#f8fafc",
                boxShadow: "none",
              }}
            >
              <div className="row-between">
                <span className="tiny muted">Producto</span>
                <b style={{ textAlign: "right" }}>{success.producto_nombre}</b>
              </div>
              <div className="row-between">
                <span className="tiny muted">Precio estimado</span>
                <b>
                  {money(success.precio_estimado ?? estimate ?? product?.precio_referencial)}
                </b>
              </div>
              {isVisit ? (
                <div className="row-between">
                  <span className="tiny muted">Visita solicitada</span>
                  <b style={{ textAlign: "right" }}>
                    {visitDate ? fdateLong(visitDate) : "Por definir"} · {visitHorario}
                  </b>
                </div>
              ) : (
                <div className="row-between">
                  <span className="tiny muted">Medidas</span>
                  <b>
                    {success.ancho_cm ?? ancho} × {success.alto_cm ?? alto} ×{" "}
                    {success.profundidad_cm ?? profundidad} cm
                  </b>
                </div>
              )}
              <div className="row-between">
                <span className="tiny muted">Estado</span>
                <span className={`badge ${SOLICITUD_META[success.estado].tone}`}>
                  {SOLICITUD_META[success.estado].label}
                </span>
              </div>
            </div>

            <div className="row wrap" style={{ justifyContent: "center", gap: 10 }}>
              <Link className="btn btn-primary" href="/solicitudes">
                Ver mis solicitudes <Icon name="arrow-right" size={16} />
              </Link>
              <Link className="btn btn-outline" href="/catalogo">
                Seguir explorando
              </Link>
            </div>
          </div>
        </div>
      </section>
    );
  }

  /* ---------- Carga / error de producto ---------- */
  if (productLoading) {
    return (
      <section className="section">
        <div className="container" style={{ maxWidth: 720 }}>
          <div className="card card-pad center">
            <p className="muted">Cargando el producto…</p>
          </div>
        </div>
      </section>
    );
  }

  if (!product || productError) {
    return (
      <div className="container section">
        <div className="empty">
          <span className="empty-icon">
            <Icon name="alert" size={26} />
          </span>
          <h2>No pudimos cargar el producto</h2>
          <p className="muted">{productError || "El producto solicitado no está disponible."}</p>
          <Link className="btn btn-dark" href="/catalogo">
            Volver al catálogo
          </Link>
        </div>
      </div>
    );
  }

  const isVisit = product.requiere_visita;
  const displayPrice = money(estimate ?? product.precio_referencial);
  const colorOption = summary.find((item) => item.label === optionLabel("color"))?.value;
  const glassOption = summary.find((item) => item.label === optionLabel("vidrio"))?.value;
  const frameHex = FRAME_HEX[colorOption ?? ""] ?? "#22282D";
  const glassName = glassOption ?? "Claro";

  const stepTitle =
    step === 1
      ? "Revisa tu personalización"
      : step === 2
        ? isVisit
          ? "Agenda tu visita técnica"
          : "Medidas y referencia"
        : "Confirma tu solicitud";

  const stepHelp =
    step === 1
      ? "Elige los acabados y la configuración de tu producto."
      : step === 2
        ? isVisit
          ? "Indica la dirección de la obra y el horario disponible para la visita."
          : "Ingresa las medidas del espacio y adjunta un croquis si lo deseas."
        : "Revisa los datos y envía tu solicitud al taller.";

  return (
    <>
      <div className="page-head">
        <div className="container">
          <nav className="breadcrumb">
            <Link href="/">Inicio</Link>
            <Icon name="chevron-right" size={13} />
            <Link href="/catalogo">Catálogo</Link>
            <Icon name="chevron-right" size={13} />
            <Link href={`/producto/${product.id}`}>{product.nombre}</Link>
            <Icon name="chevron-right" size={13} />
            <span>Cotización</span>
          </nav>
          <div className="page-title-row">
            <div>
              <span className="eyebrow">Paso {step} de 3</span>
              <h1 className="mt-1">{stepTitle}</h1>
              <p>{stepHelp}</p>
            </div>
            <span className="badge glass" style={{ padding: "10px 14px" }}>
              <Icon name="shield" size={14} /> Sin compromiso
            </span>
          </div>
        </div>
      </div>

      <section className="section-tight" style={{ paddingTop: 6 }}>
        <div className="container">
          <div className="stepper-track">
            {STEPS.map((item) => (
              <Fragment key={item.n}>
                <button
                  type="button"
                  className={`step-pill${step === item.n ? " active" : ""}${
                    step > item.n ? " done" : ""
                  }`}
                  disabled={item.n > step || submitting}
                  onClick={() => {
                    setError("");
                    setStep(item.n);
                  }}
                >
                  <i>{step > item.n ? <Icon name="check" size={13} /> : item.n}</i>
                  {item.label}
                </button>
                {item.n < 3 && <span className="step-line" />}
              </Fragment>
            ))}
          </div>

          <div className="wizard-grid">
            <div className="card card-pad" style={{ display: "grid", gap: 20 }}>
              {/* PASO 1 */}
              {step === 1 && (
                <>
                  <div>
                    <h3 style={{ fontSize: "1.15rem" }}>Personaliza tu producto</h3>
                    <p className="small muted mt-1">
                      Selecciona una opción en cada categoría disponible. Puedes cambiarlas
                      antes de enviar la solicitud.
                    </p>
                  </div>

                  {optionGroups.length === 0 && (
                    <div className="error-box" style={{ background: "var(--glass-soft)", color: "var(--glass)", borderColor: "#cfe6f4" }}>
                      <Icon name="info" size={16} /> Este producto no tiene opciones de
                      personalización configurables.
                    </div>
                  )}

                  {optionGroups.map((group) => (
                    <div className="config-block" key={group.tipo}>
                      <div className="config-label">
                        {group.label}
                        <span>
                          {group.opciones.find((item) => item.id === selection[group.tipo])
                            ?.valor ?? "Elige una opción"}
                        </span>
                      </div>
                      <div className="option-row">
                        {group.opciones.map((opcion) => {
                          const active = selection[group.tipo] === opcion.id;
                          const swatchHex =
                            group.tipo === "color"
                              ? FRAME_HEX[opcion.valor] ?? "#cbd5e1"
                              : null;
                          return (
                            <button
                              key={opcion.id}
                              type="button"
                              className={`opt${swatchHex ? " swatch-opt" : ""}${
                                active ? " active" : ""
                              }`}
                              onClick={() => selectOption(group.tipo, opcion.id)}
                            >
                              {swatchHex && (
                                <span
                                  className="swatch"
                                  style={{ background: swatchHex }}
                                />
                              )}
                              {opcion.valor}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))}

                  {isVisit ? (
                    <div className="visit-card">
                      <div className="row" style={{ gap: 10 }}>
                        <Icon name="calendar" size={18} />
                        <div>
                          <strong style={{ fontSize: "0.9rem" }}>
                            Este producto requiere visita técnica
                          </strong>
                          <p className="tiny">
                            Las medidas se toman en obra. En el siguiente paso eliges la
                            dirección, fecha y horario disponible.
                          </p>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div
                      className="card card-pad"
                      style={{ background: "#f8fafc", boxShadow: "none" }}
                    >
                      <div className="row" style={{ gap: 10 }}>
                        <Icon name="ruler" size={18} />
                        <div>
                          <strong style={{ fontSize: "0.9rem" }}>
                            Cotización con tus medidas
                          </strong>
                          <p className="tiny muted" style={{ marginTop: 2 }}>
                            En el siguiente paso ingresas ancho, alto y profundidad en cm, con
                            la opción de adjuntar un croquis.
                          </p>
                        </div>
                      </div>
                    </div>
                  )}
                </>
              )}

              {/* PASO 2 */}
              {step === 2 && (
                <>
                  <div>
                    <h3 style={{ fontSize: "1.15rem" }}>
                      {isVisit ? "Agenda tu visita técnica" : "Cuéntanos sobre tu espacio"}
                    </h3>
                    <p className="small muted mt-1">
                      {isVisit
                        ? "Un técnico y su ayudante asistirán a tomar las medidas reales."
                        : "Revisaremos tus medidas y te enviaremos la cotización final."}
                    </p>
                  </div>

                  {isVisit ? (
                    <>
                      <div className="field">
                        <label htmlFor="addr">Dirección de la obra</label>
                        <div style={{ position: "relative" }}>
                          <span
                            style={{
                              position: "absolute",
                              left: 13,
                              top: 13,
                              color: "var(--ink-soft)",
                              display: "inline-flex",
                            }}
                          >
                            <Icon name="map-pin" size={17} />
                          </span>
                          <input
                            id="addr"
                            className="input"
                            style={{ paddingLeft: 40 }}
                            placeholder="Calle, número, zona y ciudad"
                            value={address}
                            onChange={(event) => setAddressEdited(event.target.value)}
                          />
                        </div>
                      </div>

                      <div className="form-grid">
                        <div className="field">
                          <label htmlFor="date">Fecha de la visita</label>
                          <input
                            id="date"
                            className="input"
                            type="date"
                            min={todayISO()}
                            value={visitDate}
                            onChange={(event) => {
                              const nextDate = event.target.value;
                              if (nextDate === visitDate) return;
                              setVisitDate(nextDate);
                              setVisitHorario("");
                              setError("");
                            }}
                          />
                        </div>
                        <div className="field">
                          <label>Horario</label>
                          <div className="row wrap" style={{ minHeight: 46, gap: 6 }}>
                            {visitHorario ? (
                              <span className="badge glass" style={{ fontSize: "0.78rem" }}>
                                <Icon name="clock" size={13} /> {visitHorario} seleccionado
                              </span>
                            ) : (
                              <span className="tiny muted">
                                {visitDate
                                  ? "Elige un horario disponible"
                                  : "Primero selecciona una fecha"}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      {!visitDate ? (
                        <p className="tiny muted">
                          Selecciona una fecha para consultar los horarios disponibles en la
                          agenda del taller.
                        </p>
                      ) : slotsLoading ? (
                        <p className="tiny muted">Consultando disponibilidad…</p>
                      ) : slotsError ? (
                        <div className="error-box">
                          <Icon name="alert" size={16} /> {slotsError}
                        </div>
                      ) : slots.length === 0 ? (
                        <div
                          className="error-box"
                          style={{
                            background: "var(--warn-soft)",
                            color: "var(--warn)",
                            borderColor: "#fde68a",
                          }}
                        >
                          <Icon name="calendar" size={16} /> No hay horarios disponibles para
                          esta fecha. Elige otro día.
                        </div>
                      ) : (
                        <div className="field">
                          <span className="label">Horarios disponibles</span>
                          <div className="chip-row">
                            {slots.map((slot) => (
                              <button
                                key={slot}
                                type="button"
                                className={`chip${visitHorario === slot ? " active" : ""}`}
                                onClick={() => {
                                  setVisitHorario(slot);
                                  setError("");
                                }}
                              >
                                <Icon name="clock" size={14} /> {slot}
                              </button>
                            ))}
                          </div>
                        </div>
                      )}

                      <p className="tiny muted">
                        La disponibilidad se consulta en tiempo real. Podrás reprogramar o
                        cancelar la visita desde “Mis solicitudes”.
                      </p>
                    </>
                  ) : (
                    <>
                      <div className="measure-grid">
                        <div className="measure">
                          <label htmlFor="mw">Ancho (cm)</label>
                          <input
                            id="mw"
                            className="input"
                            type="number"
                            min="0.01"
                            step="any"
                            inputMode="decimal"
                            placeholder="Ej. 180"
                            value={ancho}
                            onChange={(event) => setAncho(event.target.value)}
                          />
                        </div>
                        <div className="measure">
                          <label htmlFor="mh">Alto (cm)</label>
                          <input
                            id="mh"
                            className="input"
                            type="number"
                            min="0.01"
                            step="any"
                            inputMode="decimal"
                            placeholder="Ej. 110"
                            value={alto}
                            onChange={(event) => setAlto(event.target.value)}
                          />
                        </div>
                        <div className="measure">
                          <label htmlFor="md">Profundidad (cm)</label>
                          <input
                            id="md"
                            className="input"
                            type="number"
                            min="0.01"
                            step="any"
                            inputMode="decimal"
                            placeholder="Ej. 60"
                            value={profundidad}
                            onChange={(event) => setProfundidad(event.target.value)}
                          />
                        </div>
                      </div>

                      <div>
                        <span className="label">Foto o croquis del lugar (opcional)</span>
                        <label className="upload-zone mt-1">
                          <Icon name="upload" size={24} />
                          <strong>Sube una foto o croquis</strong>
                          <small>JPG o PNG · una imagen</small>
                          <input
                            type="file"
                            accept="image/*"
                            hidden
                            onChange={onCroquisChange}
                          />
                        </label>
                        {croquis && (
                          <>
                            <div className="upload-preview">
                              {croquisUrl && (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img src={croquisUrl} alt={croquis.name} />
                              )}
                            </div>
                            <div
                              className="row-between mt-1"
                              style={{ gap: 8 }}
                            >
                              <span className="tiny muted">{croquis.name}</span>
                              <button
                                type="button"
                                className="link-btn"
                                onClick={clearCroquis}
                              >
                                Quitar imagen
                              </button>
                            </div>
                          </>
                        )}
                      </div>
                    </>
                  )}
                </>
              )}

              {/* PASO 3 */}
              {step === 3 && (
                <>
                  <div>
                    <h3 style={{ fontSize: "1.15rem" }}>Confirma tu solicitud</h3>
                    <p className="small muted mt-1">
                      Revisa los datos antes de enviar. No se cobra nada en este paso.
                    </p>
                  </div>

                  <div className="review">
                    <div className="row-between">
                      <span className="tiny muted">Cliente</span>
                      <b>
                        {store.user.nombre} {store.user.apellido}
                      </b>
                    </div>
                    <div className="row-between">
                      <span className="tiny muted">Teléfono</span>
                      <b>{store.user.telefono}</b>
                    </div>
                    {isVisit ? (
                      <>
                        <div className="row-between">
                          <span className="tiny muted">Dirección de la obra</span>
                          <b style={{ textAlign: "right", maxWidth: "60%" }}>
                            {address.trim()}
                          </b>
                        </div>
                        <div className="row-between">
                          <span className="tiny muted">Visita técnica</span>
                          <b style={{ textAlign: "right" }}>
                            {visitDate ? fdateLong(visitDate) : "Por definir"} · {visitHorario}
                          </b>
                        </div>
                      </>
                    ) : (
                      <>
                        <div className="row-between">
                          <span className="tiny muted">Medidas</span>
                          <b>
                            {Number(ancho)} × {Number(alto)} × {Number(profundidad)} cm
                          </b>
                        </div>
                        <div className="row-between">
                          <span className="tiny muted">Croquis</span>
                          <b style={{ textAlign: "right", maxWidth: "60%" }}>
                            {croquis ? croquis.name : "Sin adjuntar"}
                          </b>
                        </div>
                      </>
                    )}
                    <div className="row-between">
                      <span className="tiny muted">Personalización</span>
                      <b style={{ textAlign: "right", maxWidth: "60%" }}>
                        {summaryText || "Sin opciones adicionales"}
                      </b>
                    </div>
                    <div className="row-between">
                      <span className="tiny muted">Precio estimado</span>
                      <b>{displayPrice}</b>
                    </div>
                  </div>

                  <label className="check">
                    <input
                      type="checkbox"
                      checked={agree}
                      onChange={(event) => setAgree(event.target.checked)}
                    />
                    <span>
                      Acepto que el precio mostrado es referencial y que el taller confirmará el
                      costo final después de revisar mi solicitud. Autorizo el contacto por
                      correo, teléfono o mensaje.
                    </span>
                  </label>

                  <div
                    className="error-box"
                    style={{
                      background: "var(--copper-soft)",
                      color: "var(--copper-deep)",
                      borderColor: "#cfe6f4",
                    }}
                  >
                    <Icon name="info" size={16} />
                    Recibirás la cotización final en “Mis solicitudes”, donde también podrás
                    responder y conversar con el taller.
                  </div>
                </>
              )}

              {error && (
                <div className="error-box" role="alert">
                  <Icon name="alert" size={16} /> {error}
                </div>
              )}

              <div
                className="row-between"
                style={{ borderTop: "1px solid var(--line)", paddingTop: 16 }}
              >
                <button
                  type="button"
                  className="btn btn-ghost"
                  disabled={step === 1 || submitting}
                  onClick={back}
                >
                  <Icon name="arrow-left" size={16} /> Atrás
                </button>
                {step < 3 ? (
                  <button type="button" className="btn btn-primary" onClick={next}>
                    Continuar <Icon name="arrow-right" size={16} />
                  </button>
                ) : (
                  <button
                    type="button"
                    className="btn btn-primary btn-lg"
                    disabled={!agree || submitting}
                    onClick={() => void submit()}
                  >
                    <Icon name="send" size={17} />{" "}
                    {submitting ? "Enviando…" : "Enviar solicitud"}
                  </button>
                )}
              </div>
            </div>

            {/* RESUMEN */}
            <aside className="summary-card">
              <div className="card" style={{ overflow: "hidden" }}>
                <div className="summary-art">
                  <span className="product-art">
                    <ProductArt
                      kind={categoryKind(product.categoria.nombre)}
                      frame={frameHex}
                      glass={glassName}
                    />
                  </span>
                </div>
                <div className="card-pad" style={{ display: "grid", gap: 12 }}>
                  <div>
                    <span className="pc-cat">{product.categoria.nombre}</span>
                    <h3 style={{ fontSize: "1.02rem", marginTop: 3 }}>
                      {product.nombre}
                    </h3>
                  </div>
                  <div className="chip-row">
                    {summary.length > 0 ? (
                      summary.map((item) => (
                        <span
                          key={item.label}
                          className="badge"
                          style={{ textTransform: "none", letterSpacing: 0 }}
                        >
                          {item.label}: {item.value}
                        </span>
                      ))
                    ) : (
                      <span className="badge">Sin opciones</span>
                    )}
                  </div>
                  <div className="price-line">
                    <div>
                      <span className="tiny muted">Precio estimado</span>
                      <div className="price-big">
                        {displayPrice}
                        <small> referencial</small>
                      </div>
                    </div>
                    <span className="badge glass">Personalizable</span>
                  </div>
                  <div className="trust-list">
                    <div>
                      <Icon name="check-circle" size={14} /> Sin compromiso de compra
                    </div>
                    <div>
                      <Icon name={isVisit ? "calendar" : "ruler"} size={14} />{" "}
                      {isVisit ? "Visita técnica coordinada" : "Cotización con tus medidas"}
                    </div>
                    <div>
                      <Icon name="message" size={14} /> Seguimiento en Mis solicitudes
                    </div>
                  </div>
                  <Link
                    className="btn btn-outline btn-sm"
                    href={`/producto/${product.id}`}
                  >
                    Ver ficha del producto
                  </Link>
                </div>
              </div>
            </aside>
          </div>
        </div>
      </section>
    </>
  );
}

