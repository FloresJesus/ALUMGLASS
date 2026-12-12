"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Pencil, Plus, Trash, Upload, X } from "lucide-react";

import ProductArt from "@/components/admin/ProductArt";
import { ALUMINUM_HEX, CATEGORIES, PRODUCTS } from "@/lib/demo-data";
import type { CategoryId, Product } from "@/lib/types";

type ModalMode = "new" | "edit" | null;

function frameOf(color: string | undefined): string {
  return ALUMINUM_HEX[color ?? ""] ?? "#22282D";
}

function categoryName(id: string): string {
  return CATEGORIES.find((category) => category.id === id)?.name ?? id;
}

/* =========================================================
   Administración del catálogo de productos
   ========================================================= */
export default function CatalogosView() {
  const [products, setProducts] = useState<Product[]>(PRODUCTS);
  const [mode, setMode] = useState<ModalMode>(null);
  const [editId, setEditId] = useState<string | null>(null);

  const [name, setName] = useState("");
  const [category, setCategory] = useState<CategoryId>("ventanas");
  const [price, setPrice] = useState("900");
  const [tagline, setTagline] = useState("");
  const [error, setError] = useState("");

  const activeCount = products.filter((product) => product.active).length;

  // Cierra el modal con Escape y bloquea el scroll del fondo.
  useEffect(() => {
    if (!mode) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMode(null);
        setEditId(null);
      }
    };
    const previousOverflow = document.body.style.overflow;

    document.addEventListener("keydown", onKeyDown);
    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [mode]);

  function openNew() {
    setMode("new");
    setEditId(null);
    setName("");
    setTagline("");
    setPrice("900");
    setCategory("ventanas");
    setError("");
  }

  function openEdit(product: Product) {
    setMode("edit");
    setEditId(product.id);
    setName(product.name);
    setTagline(product.tagline);
    setPrice(String(product.basePrice));
    setCategory(product.category);
    setError("");
  }

  function closeModal() {
    setMode(null);
    setEditId(null);
    setError("");
  }

  function updatePrice(id: string, raw: string) {
    const value = Math.max(0, Math.round(Number(raw) || 0));
    setProducts((list) =>
      list.map((product) => (product.id === id ? { ...product, basePrice: value } : product)),
    );
  }

  function toggleActive(id: string, active: boolean) {
    setProducts((list) =>
      list.map((product) => (product.id === id ? { ...product, active } : product)),
    );
  }

  function saveProduct(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const basePrice = Number(price);
    if (!name.trim() || !tagline.trim() || basePrice <= 0) {
      setError("Completa el nombre, la descripción y un precio mayor a cero.");
      return;
    }

    if (mode === "new") {
      const colors =
        PRODUCTS.find((product) => product.category === category)?.colors ?? ["Blanco"];
      const newProduct: Product = {
        id: `n${Date.now().toString(36)}`,
        name: name.trim(),
        category,
        tagline: tagline.trim(),
        basePrice,
        reviews: 0,
        active: true,
        colors,
      };
      setProducts((list) => [newProduct, ...list]);
    } else if (mode === "edit" && editId) {
      setProducts((list) =>
        list.map((product) =>
          product.id === editId
            ? {
                ...product,
                name: name.trim(),
                category,
                tagline: tagline.trim(),
                basePrice,
              }
            : product,
        ),
      );
    }

    closeModal();
  }

  const fieldLabel = "text-xs font-bold text-primary";
  const fieldInput =
    "w-full rounded-lg border border-brand-border bg-surface px-3 py-2 text-sm text-primary placeholder:text-brand-gray focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20";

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
              {products.length} modelos · {activeCount} publicados
            </span>
          </div>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-primary">
            Catálogo de productos
          </h1>
        </div>

        <button
          type="button"
          onClick={openNew}
          className="inline-flex items-center gap-2 rounded-lg bg-accent px-3.5 py-2.5 text-xs font-bold text-white shadow-lg shadow-accent/25 transition hover:bg-[#1f7db5] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/70"
        >
          <Plus size={16} />
          Nuevo producto
        </button>
      </header>

      {/* ================= TABLA ================= */}
      <section className="overflow-hidden rounded-2xl border border-brand-border bg-surface shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[860px] text-left text-sm">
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
              {products.map((product) => (
                <tr
                  key={product.id}
                  className="border-b border-brand-border/70 last:border-0 hover:bg-brand-light/60"
                >
                  <td className="px-5 py-3">
                    <div className="flex items-center gap-2.5">
                      <span className="h-10 w-10 shrink-0 overflow-hidden rounded-lg bg-brand-light">
                        <ProductArt
                          kind={product.category}
                          frame={frameOf(product.colors[0])}
                          glass="Claro"
                          className="h-full w-full"
                        />
                      </span>
                      <div className="min-w-0">
                        <b className="block max-w-64 truncate text-xs text-primary">
                          {product.name}
                        </b>
                        <span className="text-[11px] text-brand-gray">
                          {product.id.toUpperCase()} · {product.reviews} reseñas
                        </span>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-xs text-brand-gray">
                    {categoryName(product.category)}
                  </td>
                  <td className="px-4 py-3">
                    <input
                      type="number"
                      min={0}
                      key={product.basePrice}
                      defaultValue={product.basePrice}
                      onBlur={(event) => updatePrice(product.id, event.target.value)}
                      onKeyDown={(event) => {
                        if (event.key === "Enter") event.currentTarget.blur();
                      }}
                      aria-label={`Precio base de ${product.name}`}
                      className="w-28 rounded-lg border border-brand-border bg-surface px-2.5 py-1.5 text-right text-xs font-bold text-primary focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20"
                    />
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex rounded-full px-2.5 py-1 text-[10px] font-bold ${
                        product.active
                          ? "bg-emerald-100 text-emerald-700"
                          : "bg-red-100 text-red-700"
                      }`}
                    >
                      {product.active ? "Publicado" : "Retirado"}
                    </span>
                  </td>
                  <td className="px-5 py-3">
                    <div className="flex justify-end gap-1.5">
                      <button
                        type="button"
                        onClick={() => openEdit(product)}
                        aria-label={`Editar ${product.name}`}
                        title="Editar producto"
                        className="grid h-8 w-8 place-items-center rounded-lg border border-brand-border text-brand-gray transition hover:border-accent hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/70"
                      >
                        <Pencil size={15} />
                      </button>
                      {product.active ? (
                        <button
                          type="button"
                          onClick={() => toggleActive(product.id, false)}
                          aria-label={`Retirar ${product.name} del catálogo`}
                          title="Retirar del catálogo"
                          className="grid h-8 w-8 place-items-center rounded-lg border border-brand-border text-brand-gray transition hover:border-red-300 hover:bg-red-50 hover:text-red-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/70"
                        >
                          <Trash size={15} />
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => toggleActive(product.id, true)}
                          aria-label={`Publicar ${product.name}`}
                          title="Publicar"
                          className="grid h-8 w-8 place-items-center rounded-lg border border-brand-border text-brand-gray transition hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/70"
                        >
                          <Upload size={15} />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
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
            onClick={closeModal}
            className="absolute inset-0 bg-primary/40 backdrop-blur-[2px]"
          />

          <form
            onSubmit={saveProduct}
            className="relative z-10 w-full max-w-lg rounded-2xl border border-brand-border bg-surface p-5 shadow-2xl"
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
                className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-brand-gray transition hover:bg-brand-light hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/70"
              >
                <X size={17} />
              </button>
            </div>

            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <label className="grid gap-1 sm:col-span-2">
                <span className={fieldLabel}>Nombre</span>
                <input
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  placeholder="Ej. Ventana proyectante Serie 25"
                  className={fieldInput}
                />
              </label>

              <label className="grid gap-1">
                <span className={fieldLabel}>Categoría</span>
                <select
                  value={category}
                  onChange={(event) => setCategory(event.target.value as CategoryId)}
                  className={fieldInput}
                >
                  {CATEGORIES.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name}
                    </option>
                  ))}
                </select>
              </label>

              <label className="grid gap-1">
                <span className={fieldLabel}>Precio base (Bs)</span>
                <input
                  type="number"
                  min={0}
                  value={price}
                  onChange={(event) => setPrice(event.target.value)}
                  className={fieldInput}
                />
              </label>

              <label className="grid gap-1 sm:col-span-2">
                <span className={fieldLabel}>Descripción corta</span>
                <input
                  value={tagline}
                  onChange={(event) => setTagline(event.target.value)}
                  placeholder="Una frase que lo describa"
                  className={fieldInput}
                />
              </label>
            </div>

            {error && (
              <p className="mt-3 text-xs font-bold text-red-600" role="alert">
                {error}
              </p>
            )}

            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={closeModal}
                className="rounded-lg px-3 py-2 text-xs font-bold text-brand-gray transition hover:bg-brand-light hover:text-primary"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-2 rounded-lg bg-accent px-3.5 py-2 text-xs font-bold text-white shadow-lg shadow-accent/25 transition hover:bg-[#1f7db5] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/70"
              >
                {mode === "new" ? <Plus size={15} /> : <Pencil size={15} />}
                {mode === "new" ? "Agregar producto" : "Guardar cambios"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
