"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ChangeEvent,
  type FocusEvent,
  type FormEvent,
} from "react";
import Image from "next/image";
import Link from "next/link";
import {
  Archive,
  ExternalLink,
  ImagePlus,
  Loader2,
  Pencil,
  Plus,
  Trash,
  Upload,
  X,
} from "lucide-react";

import AdminBadge from "@/components/admin/AdminBadge";
import ProductArt from "@/components/admin/ProductArt";
import { useToast } from "@/components/admin/ToastProvider";
import { ApiError, api } from "@/lib/api";
import type { Categoria, ProductoDetalle, ProductoResumen } from "@/lib/api-types";
import { TIPO_LABELS, TIPOS_OPCION, categoryKind, money } from "@/lib/labels";

type ModalMode = "new" | "edit" | null;

function apiMessage(error: unknown): string {
  return error instanceof ApiError ? error.message : "No se pudo completar la operación.";
}

function sortProducts(list: ProductoResumen[]): ProductoResumen[] {
  return [...list].sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));
}

const fieldLabel = "text-xs font-bold text-primary";
const fieldInput =
  "w-full rounded-lg border border-brand-border bg-surface px-3 py-2 text-sm text-primary placeholder:text-brand-gray focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20";
const iconButton =
  "grid h-8 w-8 place-items-center rounded-lg border border-brand-border text-brand-gray transition hover:border-accent hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/70";

/* =========================================================
   Precio editable en línea (PATCH al salir del campo)
   ========================================================= */
function PriceCell({
  producto,
  onSaved,
}: {
  producto: ProductoResumen;
  onSaved: () => void;
}) {
  const toast = useToast();
  const [saving, setSaving] = useState(false);
  const base = Number(producto.precio_referencial);

  function commit(event: FocusEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const value = Number(input.value);
    if (!Number.isFinite(value) || value <= 0) {
      input.value = String(base);
      toast("El precio base debe ser mayor a cero.");
      return;
    }
    if (Math.abs(value - base) < 0.005) return;

    setSaving(true);
    api.actualizarProducto(producto.id, { precio_referencial: value.toFixed(2) }).then(
      () => {
        toast("Precio base actualizado");
        onSaved();
      },
      (error) => {
        input.value = String(base);
        toast(apiMessage(error));
      },
    ).finally(() => setSaving(false));
  }

  return (
    <div className="flex items-center gap-1.5">
      <span className="text-[11px] font-semibold text-brand-gray">Bs</span>
      <input
        type="number"
        min={0}
        step="0.01"
        key={producto.precio_referencial}
        defaultValue={base}
        disabled={saving}
        onBlur={commit}
        onKeyDown={(event) => {
          if (event.key === "Enter") event.currentTarget.blur();
        }}
        aria-label={`Precio base de ${producto.nombre}`}
        title={`Valor actual: ${money(producto.precio_referencial)}`}
        className="w-24 rounded-lg border border-brand-border bg-surface px-2.5 py-1.5 text-right text-xs font-bold text-primary focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20 disabled:opacity-60"
      />
      {saving && <Loader2 size={13} className="animate-spin text-accent" />}
    </div>
  );
}

/* =========================================================
   Administración del catálogo de productos
   ========================================================= */
export default function CatalogosView() {
  const toast = useToast();

  const [productos, setProductos] = useState<ProductoResumen[]>([]);
  const [categorias, setCategorias] = useState<Categoria[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [reloadToken, setReloadToken] = useState(0);

  const [mode, setMode] = useState<ModalMode>(null);
  const [editId, setEditId] = useState<number | null>(null);
  const [detail, setDetail] = useState<ProductoDetalle | null>(null);
  const [detailError, setDetailError] = useState("");

  const [nombre, setNombre] = useState("");
  const [categoriaId, setCategoriaId] = useState<number | "">("");
  const [precio, setPrecio] = useState("");
  const [descripcion, setDescripcion] = useState("");
  const [activo, setActivo] = useState(true);

  const [foto, setFoto] = useState<File | null>(null);
  const [photoBusy, setPhotoBusy] = useState(false);

  const [optTipo, setOptTipo] = useState(TIPOS_OPCION[0]);
  const [optValor, setOptValor] = useState("");
  const [optPorDefecto, setOptPorDefecto] = useState(false);
  const [optionBusy, setOptionBusy] = useState(false);

  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");

  const activeCount = productos.filter((producto) => producto.activo).length;

  const closeModal = useCallback(() => {
    setMode(null);
    setEditId(null);
    setDetail(null);
    setDetailError("");
    setFormError("");
    setFoto(null);
    setSaving(false);
    setOptionBusy(false);
    setOptTipo(TIPOS_OPCION[0]);
    setOptValor("");
    setOptPorDefecto(false);
  }, []);

  // Carga inicial (y recargas tras cada cambio) del catálogo completo.
  useEffect(() => {
    let active = true;

    Promise.all([
      api.categorias(),
      api.productos({ activo: true }),
      api.productos({ activo: false }),
    ]).then(
      ([listaCategorias, publicados, retirados]) => {
        if (!active) return;
        setCategorias(listaCategorias);
        setProductos(sortProducts([...publicados, ...retirados]));
        setLoadError("");
        setLoading(false);
      },
      (error) => {
        if (!active) return;
        setLoadError(apiMessage(error));
        setLoading(false);
        toast(apiMessage(error));
      },
    );

    return () => {
      active = false;
    };
  }, [reloadToken, toast]);

  // Detalle del producto en edición (descripción y opciones).
  useEffect(() => {
    if (mode !== "edit" || editId == null) return;
    let active = true;

    api.producto(editId).then(
      (data) => {
        if (!active) return;
        setDetail(data);
        setDetailError("");
        setDescripcion(data.descripcion ?? "");
      },
      (error) => {
        if (!active) return;
        const message = apiMessage(error);
        setDetailError(message);
        toast(message);
      },
    );

    return () => {
      active = false;
    };
  }, [mode, editId, toast]);

  // Cierra el modal con Escape y bloquea el scroll del fondo.
  useEffect(() => {
    if (!mode) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !saving) closeModal();
    };
    const previousOverflow = document.body.style.overflow;

    document.addEventListener("keydown", onKeyDown);
    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [mode, saving, closeModal]);

  const detailLoading = mode === "edit" && !detail && !detailError;

  const groupedOptions = useMemo(() => {
    const activas = (detail?.opciones ?? []).filter((opcion) => opcion.activo);
    const groups = TIPOS_OPCION.map((tipo) => ({
      tipo,
      label: TIPO_LABELS[tipo] ?? tipo,
      opciones: activas.filter((opcion) => opcion.tipo === tipo),
    }));

    const extras = Array.from(
      new Set(activas.filter((opcion) => !TIPOS_OPCION.includes(opcion.tipo)).map((opcion) => opcion.tipo)),
    );
    for (const tipo of extras) {
      groups.push({
        tipo,
        label: TIPO_LABELS[tipo] ?? tipo,
        opciones: activas.filter((opcion) => opcion.tipo === tipo),
      });
    }

    return groups.filter((group) => group.opciones.length > 0);
  }, [detail]);

  function reload() {
    setReloadToken((token) => token + 1);
  }

  function openNew() {
    setMode("new");
    setEditId(null);
    setDetail(null);
    setDetailError("");
    setNombre("");
    setCategoriaId(categorias[0]?.id ?? "");
    setPrecio("");
    setDescripcion("");
    setActivo(true);
    setFoto(null);
    setFormError("");
    setOptTipo(TIPOS_OPCION[0]);
    setOptValor("");
    setOptPorDefecto(false);
  }

  function openEdit(producto: ProductoResumen) {
    setMode("edit");
    setEditId(producto.id);
    setDetail(null);
    setDetailError("");
    setNombre(producto.nombre);
    setCategoriaId(producto.categoria.id);
    setPrecio(String(Number(producto.precio_referencial)));
    setDescripcion("");
    setActivo(producto.activo);
    setFoto(null);
    setFormError("");
    setOptTipo(TIPOS_OPCION[0]);
    setOptValor("");
    setOptPorDefecto(false);
  }

  function toggleActive(producto: ProductoResumen) {
    api.actualizarProducto(producto.id, { activo: !producto.activo }).then(
      () => {
        toast(producto.activo ? "Producto retirado del catálogo" : "Producto publicado nuevamente");
        reload();
      },
      (error) => toast(apiMessage(error)),
    );
  }

  function saveProduct(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError("");

    const nombreLimpio = nombre.trim();
    const precioNumero = Number(precio);

    if (!nombreLimpio) {
      setFormError("Ingresa el nombre del producto.");
      return;
    }
    if (categoriaId === "") {
      setFormError("Selecciona una categoría.");
      return;
    }
    if (!Number.isFinite(precioNumero) || precioNumero <= 0) {
      setFormError("El precio base debe ser mayor a cero.");
      return;
    }

    const payload = {
      nombre: nombreLimpio,
      categoria_id: categoriaId,
      precio_referencial: precioNumero.toFixed(2),
      ...(mode === "new" || detail ? { descripcion: descripcion.trim() } : {}),
    };

    setSaving(true);

    if (mode === "new") {
      api.crearProducto({ ...payload, activo: true }).then(
        async (creado) => {
          let avisoFoto = "";
          if (foto) {
            try {
              await api.subirFoto(creado.id, foto);
            } catch (error) {
              avisoFoto = apiMessage(error);
            }
          }
          toast(
            avisoFoto
              ? `Producto creado, pero no se pudo subir la foto: ${avisoFoto}`
              : "Producto agregado al catálogo",
          );
          closeModal();
          reload();
        },
        (error) => {
          const message = apiMessage(error);
          setFormError(message);
          toast(message);
        },
      ).finally(() => setSaving(false));
      return;
    }

    if (editId == null) {
      setSaving(false);
      return;
    }

    api.actualizarProducto(editId, { ...payload, activo }).then(
      async () => {
        toast("Producto actualizado");
        closeModal();
        reload();
      },
      (error) => {
        const message = apiMessage(error);
        setFormError(message);
        toast(message);
      },
    ).finally(() => setSaving(false));
  }

  function refreshDetail(productoId: number) {
    api.producto(productoId).then(
      (data) => {
        setDetail(data);
        setDetailError("");
      },
      (error) => {
        const message = apiMessage(error);
        setDetailError(message);
        toast(message);
      },
    );
  }

  function uploadPhoto(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const archivo = input.files?.[0];
    input.value = "";
    if (!archivo || editId == null) return;

    setPhotoBusy(true);
    api.subirFoto(editId, archivo).then(
      () => {
        toast("Fotografía agregada");
        refreshDetail(editId);
        reload();
      },
      (error) => toast(apiMessage(error)),
    ).finally(() => setPhotoBusy(false));
  }

  function deletePhoto(fotoId: number) {
    if (editId == null) return;

    setPhotoBusy(true);
    api.borrarFoto(editId, fotoId).then(
      () => {
        toast("Fotografía eliminada");
        refreshDetail(editId);
        reload();
      },
      (error) => toast(apiMessage(error)),
    ).finally(() => setPhotoBusy(false));
  }

  function addOption() {
    if (editId == null) return;
    const valor = optValor.trim();
    if (!valor) {
      toast("Escribe el valor de la opción.");
      return;
    }

    setOptionBusy(true);
    api.crearOpcion(editId, { tipo: optTipo, valor, por_defecto: optPorDefecto }).then(
      () => {
        toast("Opción agregada");
        setOptValor("");
        setOptPorDefecto(false);
        refreshDetail(editId);
      },
      (error) => toast(apiMessage(error)),
    ).finally(() => setOptionBusy(false));
  }

  function deleteOption(opcionId: number) {
    if (editId == null) return;

    setOptionBusy(true);
    api.borrarOpcion(editId, opcionId).then(
      () => {
        toast("Opción retirada");
        refreshDetail(editId);
      },
      (error) => toast(apiMessage(error)),
    ).finally(() => setOptionBusy(false));
  }

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* ================= HERRAMIENTAS ================= */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs font-bold text-brand-gray">
          {productos.length} modelos · {activeCount} publicados
        </p>

        <button
          type="button"
          onClick={openNew}
          className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-accent px-3.5 py-2.5 text-xs font-bold text-white shadow-lg shadow-accent/25 transition hover:bg-[#1f7db5] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/70 sm:w-auto"
        >
          <Plus size={16} />
          Nuevo producto
        </button>
      </div>

      {/* ================= TABLA ================= */}
      <section className="overflow-hidden rounded-2xl border border-brand-border bg-surface shadow-sm">
        {loading ? (
          <p className="px-5 py-14 text-center text-sm font-semibold text-brand-gray">
            Cargando catálogo…
          </p>
        ) : loadError ? (
          <div className="grid place-items-center gap-3 px-5 py-14 text-center">
            <p className="text-sm font-semibold text-brand-gray">{loadError}</p>
            <button
              type="button"
              onClick={() => {
                setLoading(true);
                reload();
              }}
              className="rounded-lg border border-brand-border px-3.5 py-2 text-xs font-bold text-primary transition hover:border-accent hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/70"
            >
              Reintentar
            </button>
          </div>
        ) : productos.length === 0 ? (
          <p className="px-5 py-14 text-center text-sm text-brand-gray">
            No hay productos en el catálogo. Agrega el primero con “Nuevo producto”.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-left text-sm">
              <thead>
                <tr className="border-b border-brand-border bg-brand-light text-[11px] uppercase tracking-wide text-brand-gray">
                  <th className="px-5 py-3 font-bold">Producto</th>
                  <th className="px-4 py-3 font-bold">Categoría</th>
                  <th className="px-4 py-3 font-bold">Precio base (Bs)</th>
                  <th className="px-4 py-3 font-bold">Estado</th>
                  <th className="px-5 py-3 text-right font-bold"></th>
                </tr>
              </thead>
              <tbody>
                {productos.map((producto) => {
                  const portada = producto.fotografias[0]?.archivo;
                  return (
                    <tr
                      key={producto.id}
                      className="border-b border-brand-border/70 last:border-0 hover:bg-brand-light/60"
                    >
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-2.5">
                          <span className="h-10 w-10 shrink-0 overflow-hidden rounded-lg bg-brand-light">
                            {portada ? (
                              <Image
                                src={portada}
                                alt={producto.nombre}
                                width={40}
                                height={40}
                                unoptimized
                                loading="lazy"
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <ProductArt
                                kind={categoryKind(producto.categoria.nombre)}
                                className="h-full w-full"
                              />
                            )}
                          </span>
                          <div className="min-w-0">
                            <b className="block max-w-64 truncate text-xs text-primary">
                              {producto.nombre}
                            </b>
                            <span className="text-[11px] text-brand-gray">#{producto.id}</span>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-xs text-brand-gray">
                        {producto.categoria.nombre}
                      </td>
                      <td className="px-4 py-3">
                        <PriceCell producto={producto} onSaved={reload} />
                      </td>
                      <td className="px-4 py-3">
                        <AdminBadge
                          label={producto.activo ? "Publicado" : "Retirado"}
                          tone={producto.activo ? "ok" : "danger"}
                        />
                      </td>
                      <td className="px-5 py-3">
                        <div className="flex justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEdit(producto)}
                            aria-label={`Editar ${producto.nombre}`}
                            title="Editar producto"
                            className={iconButton}
                          >
                            <Pencil size={15} />
                          </button>
                          {producto.activo ? (
                            <button
                              type="button"
                              onClick={() => toggleActive(producto)}
                              aria-label={`Retirar ${producto.nombre} del catálogo`}
                              title="Retirar del catálogo"
                              className="grid h-8 w-8 place-items-center rounded-lg border border-brand-border text-brand-gray transition hover:border-red-300 hover:bg-red-50 hover:text-red-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/70"
                            >
                              <Archive size={15} />
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => toggleActive(producto)}
                              aria-label={`Publicar ${producto.nombre}`}
                              title="Publicar"
                              className="grid h-8 w-8 place-items-center rounded-lg border border-brand-border text-brand-gray transition hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/70"
                            >
                              <Upload size={15} />
                            </button>
                          )}
                          <Link
                            href={`/producto/${producto.id}`}
                            target="_blank"
                            rel="noreferrer"
                            aria-label={`Ver ${producto.nombre} en el sitio`}
                            title="Ver en el sitio"
                            className={iconButton}
                          >
                            <ExternalLink size={15} />
                          </Link>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* ================= MODAL NUEVO / EDITAR ================= */}
      {mode && (
        <div
          className="fixed inset-0 z-50 grid place-items-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label={mode === "new" ? "Nuevo producto" : "Editar producto"}
        >
          <button
            type="button"
            aria-label="Cerrar"
            onClick={() => {
              if (!saving) closeModal();
            }}
            className="absolute inset-0 bg-primary/40 backdrop-blur-[2px]"
          />

          <form
            onSubmit={saveProduct}
            className="relative z-10 max-h-[calc(100vh-2rem)] w-full max-w-2xl overflow-y-auto rounded-2xl border border-brand-border bg-surface p-4 shadow-2xl sm:p-5"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="inline-flex rounded-full bg-brand-light px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.12em] text-brand-gray">
                  Catálogo
                </span>
                <h2 className="mt-2 text-lg font-bold tracking-tight text-primary">
                  {mode === "new" ? "Nuevo producto" : "Editar producto"}
                </h2>
              </div>
              <button
                type="button"
                onClick={closeModal}
                aria-label="Cerrar"
                title="Cerrar"
                disabled={saving}
                className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-brand-gray transition hover:bg-brand-light hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/70 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <X size={17} />
              </button>
            </div>

            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <label className="grid gap-1 sm:col-span-2">
                <span className={fieldLabel}>Nombre</span>
                <input
                  value={nombre}
                  onChange={(event) => setNombre(event.target.value)}
                  maxLength={50}
                  placeholder="Ej. Ventana proyectante Serie 25"
                  className={fieldInput}
                />
              </label>

              <label className="grid gap-1">
                <span className={fieldLabel}>Categoría</span>
                <select
                  value={categoriaId === "" ? "" : String(categoriaId)}
                  onChange={(event) =>
                    setCategoriaId(event.target.value === "" ? "" : Number(event.target.value))
                  }
                  className={fieldInput}
                >
                  {categoriaId === "" && <option value="">Selecciona categoría</option>}
                  {categorias.map((categoria) => (
                    <option key={categoria.id} value={categoria.id}>
                      {categoria.nombre}
                    </option>
                  ))}
                </select>
              </label>

              <label className="grid gap-1">
                <span className={fieldLabel}>Precio base (Bs)</span>
                <input
                  type="number"
                  min={0}
                  step="0.01"
                  value={precio}
                  onChange={(event) => setPrecio(event.target.value)}
                  placeholder="0.00"
                  className={fieldInput}
                />
              </label>

              <label className="grid gap-1 sm:col-span-2">
                <span className={fieldLabel}>Descripción</span>
                <textarea
                  value={descripcion}
                  onChange={(event) => setDescripcion(event.target.value)}
                  rows={3}
                  placeholder="Detalles del producto, acabados, medidas de referencia…"
                  className={`${fieldInput} resize-y`}
                />
              </label>

              {mode === "edit" && (
                <label className="flex items-center gap-2 text-xs font-bold text-primary sm:col-span-2">
                  <input
                    type="checkbox"
                    checked={activo}
                    onChange={(event) => setActivo(event.target.checked)}
                    className="h-4 w-4 rounded border-brand-border text-accent focus:ring-accent/30"
                  />
                  Publicado en el catálogo
                </label>
              )}

              {mode === "new" && (
                <div className="grid gap-1 sm:col-span-2">
                  <span className={fieldLabel}>Fotografía (opcional)</span>
                  <div className="flex flex-wrap items-center gap-2">
                    <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-brand-border px-3 py-2 text-xs font-bold text-primary transition hover:border-accent hover:text-accent">
                      <ImagePlus size={15} />
                      Seleccionar foto
                      <input
                        type="file"
                        accept="image/*"
                        className="sr-only"
                        onChange={(event) => {
                          const input = event.currentTarget;
                          setFoto(input.files?.[0] ?? null);
                          input.value = "";
                        }}
                      />
                    </label>
                    <span className="min-w-0 truncate text-[11px] text-brand-gray">
                      {foto ? foto.name : "Se sube después de crear el producto."}
                    </span>
                    {foto && (
                      <button
                        type="button"
                        onClick={() => setFoto(null)}
                        aria-label="Quitar fotografía seleccionada"
                        className="grid h-7 w-7 place-items-center rounded-lg text-brand-gray transition hover:bg-brand-light hover:text-primary"
                      >
                        <X size={14} />
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>

            {mode === "edit" && (
              <>
                {/* ================= FOTOGRAFÍAS ================= */}
                <section className="mt-5 rounded-xl border border-brand-border bg-brand-light/40 p-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-bold text-primary">Fotografías</span>
                    <label
                      className={`inline-flex items-center gap-2 rounded-lg border border-brand-border bg-surface px-2.5 py-1.5 text-[11px] font-bold text-primary transition hover:border-accent hover:text-accent ${
                        photoBusy ? "cursor-not-allowed opacity-50" : "cursor-pointer"
                      }`}
                    >
                      <ImagePlus size={14} />
                      {photoBusy ? "Subiendo…" : "Agregar foto"}
                      <input
                        type="file"
                        accept="image/*"
                        className="sr-only"
                        disabled={photoBusy}
                        onChange={uploadPhoto}
                      />
                    </label>
                  </div>

                  {detailLoading ? (
                    <p className="mt-3 text-xs text-brand-gray">Cargando fotografías…</p>
                  ) : detailError ? (
                    <p className="mt-3 text-xs font-semibold text-red-600">{detailError}</p>
                  ) : detail && detail.fotografias.length > 0 ? (
                    <div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-4">
                      {detail.fotografias.map((fotografia) => (
                        <div
                          key={fotografia.id}
                          className="group relative aspect-square overflow-hidden rounded-lg border border-brand-border bg-surface"
                        >
                          <Image
                            src={fotografia.archivo}
                            alt={`Fotografía de ${detail.nombre}`}
                            width={400}
                            height={400}
                            unoptimized
                            loading="lazy"
                            className="h-full w-full object-cover"
                          />
                          <button
                            type="button"
                            onClick={() => deletePhoto(fotografia.id)}
                            aria-label="Eliminar fotografía"
                            title="Eliminar fotografía"
                            disabled={photoBusy}
                            className="absolute right-1 top-1 grid h-7 w-7 place-items-center rounded-lg bg-surface/90 text-brand-gray shadow-sm transition hover:bg-red-50 hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            <Trash size={14} />
                          </button>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="mt-3 text-xs text-brand-gray">Este producto todavía no tiene fotos.</p>
                  )}
                </section>

                {/* ================= OPCIONES ================= */}
                <section className="mt-3 rounded-xl border border-brand-border bg-brand-light/40 p-3">
                  <span className="text-xs font-bold text-primary">Opciones de personalización</span>

                  {detailLoading ? (
                    <p className="mt-3 text-xs text-brand-gray">Cargando opciones…</p>
                  ) : detailError ? (
                    <p className="mt-3 text-xs font-semibold text-red-600">{detailError}</p>
                  ) : groupedOptions.length > 0 ? (
                    <div className="mt-3 grid gap-2.5">
                      {groupedOptions.map((group) => (
                        <div key={group.tipo} className="grid gap-1.5">
                          <span className="text-[10px] font-bold uppercase tracking-wide text-brand-gray">
                            {group.label}
                          </span>
                          <div className="flex flex-wrap gap-1.5">
                            {group.opciones.map((opcion) => (
                              <span
                                key={opcion.id}
                                className="inline-flex items-center gap-1.5 rounded-full border border-brand-border bg-surface px-2.5 py-1 text-[11px] font-semibold text-primary"
                              >
                                {opcion.valor}
                                {opcion.por_defecto && (
                                  <span className="text-[9px] font-bold uppercase text-accent">
                                    por defecto
                                  </span>
                                )}
                                <button
                                  type="button"
                                  onClick={() => deleteOption(opcion.id)}
                                  aria-label={`Eliminar opción ${opcion.valor}`}
                                  title="Eliminar opción"
                                  disabled={optionBusy}
                                  className="grid h-4 w-4 place-items-center rounded-full text-brand-gray transition hover:bg-red-50 hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-40"
                                >
                                  <X size={11} />
                                </button>
                              </span>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="mt-3 text-xs text-brand-gray">Sin opciones activas registradas.</p>
                  )}

                  <div className="mt-3 grid gap-2 border-t border-brand-border/70 pt-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)_auto_auto] sm:items-end">
                    <label className="grid gap-1">
                      <span className="text-[10px] font-bold uppercase tracking-wide text-brand-gray">
                        Tipo
                      </span>
                      <select
                        value={optTipo}
                        onChange={(event) => setOptTipo(event.target.value)}
                        className={fieldInput}
                      >
                        {TIPOS_OPCION.map((tipo) => (
                          <option key={tipo} value={tipo}>
                            {TIPO_LABELS[tipo] ?? tipo}
                          </option>
                        ))}
                      </select>
                    </label>

                    <label className="grid gap-1">
                      <span className="text-[10px] font-bold uppercase tracking-wide text-brand-gray">
                        Valor
                      </span>
                      <input
                        value={optValor}
                        onChange={(event) => setOptValor(event.target.value)}
                        onKeyDown={(event) => {
                          if (event.key === "Enter") {
                            event.preventDefault();
                            addOption();
                          }
                        }}
                        maxLength={30}
                        placeholder="Ej. Natural"
                        className={fieldInput}
                      />
                    </label>

                    <label className="flex items-center gap-1.5 pb-2 text-[11px] font-bold text-primary">
                      <input
                        type="checkbox"
                        checked={optPorDefecto}
                        onChange={(event) => setOptPorDefecto(event.target.checked)}
                        className="h-4 w-4 rounded border-brand-border text-accent focus:ring-accent/30"
                      />
                      Por defecto
                    </label>

                    <button
                      type="button"
                      onClick={addOption}
                      disabled={optionBusy || detailLoading || !optValor.trim()}
                      className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-primary px-3 py-2 text-[11px] font-bold text-white transition hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <Plus size={14} />
                      Agregar
                    </button>
                  </div>
                </section>
              </>
            )}

            {formError && (
              <p className="mt-3 text-xs font-bold text-red-600" role="alert">
                {formError}
              </p>
            )}

            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={closeModal}
                disabled={saving}
                className="rounded-lg px-3 py-2 text-xs font-bold text-brand-gray transition hover:bg-brand-light hover:text-primary disabled:cursor-not-allowed disabled:opacity-40"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 rounded-lg bg-accent px-3.5 py-2 text-xs font-bold text-white shadow-lg shadow-accent/25 transition hover:bg-[#1f7db5] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/70 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {saving ? <Loader2 size={15} className="animate-spin" /> : mode === "new" ? <Plus size={15} /> : <Pencil size={15} />}
                {saving ? "Guardando…" : mode === "new" ? "Agregar producto" : "Guardar cambios"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
