"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import Icon from "@/components/site/Icon";
import ProductCard from "@/components/site/ProductCard";
import { useSiteStore } from "@/components/site/SiteStore";
import { api } from "@/lib/api";
import type { Categoria, ProductoResumen } from "@/lib/api-types";

type SortKey = "relevancia" | "nombre" | "precio-asc" | "precio-desc";
type CategoryFilter = number | "todos";

const SORT_OPTIONS: { value: SortKey; label: string }[] = [
  { value: "relevancia", label: "Relevancia" },
  { value: "nombre", label: "Nombre A-Z" },
  { value: "precio-asc", label: "Menor precio" },
  { value: "precio-desc", label: "Mayor precio" },
];

export default function CatalogView({
  initialCategoryId,
}: {
  initialCategoryId?: number;
}) {
  const store = useSiteStore();
  const router = useRouter();

  const [categories, setCategories] = useState<Categoria[]>([]);
  const [products, setProducts] = useState<ProductoResumen[]>([]);
  const [loading, setLoading] = useState(true);

  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<CategoryFilter>(initialCategoryId ?? "todos");
  const [sort, setSort] = useState<SortKey>("relevancia");
  const [onlyFavorites, setOnlyFavorites] = useState(false);

  // Mantiene el filtro sincronizado si se llega con ?categoria_id= desde otra página.
  const [previousInitial, setPreviousInitial] = useState(initialCategoryId);
  if (initialCategoryId !== previousInitial) {
    setPreviousInitial(initialCategoryId);
    setCategory(initialCategoryId ?? "todos");
  }

  useEffect(() => {
    let active = true;
    Promise.all([api.categorias(), api.productos({ activo: true })])
      .then(([categorias, productos]) => {
        if (!active) return;
        setCategories(categorias);
        setProducts(productos);
      })
      .catch(() => {
        if (!active) return;
        setCategories([]);
        setProducts([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const activeProducts = products.filter((product) => product.activo);

  const productsFiltered = (() => {
    const term = query.trim().toLowerCase();
    let list = activeProducts;

    if (onlyFavorites && store.isClient) {
      list = list.filter((product) => store.favoriteIds.includes(product.id));
    }
    if (category !== "todos") {
      list = list.filter((product) => product.categoria.id === category);
    }
    if (term) {
      list = list.filter((product) =>
        [product.nombre, product.categoria.nombre].join(" ").toLowerCase().includes(term),
      );
    }

    if (sort === "nombre") {
      list = [...list].sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));
    }
    if (sort === "precio-asc") {
      list = [...list].sort(
        (a, b) =>
          Number.parseFloat(a.precio_referencial) - Number.parseFloat(b.precio_referencial),
      );
    }
    if (sort === "precio-desc") {
      list = [...list].sort(
        (a, b) =>
          Number.parseFloat(b.precio_referencial) - Number.parseFloat(a.precio_referencial),
      );
    }
    return list;
  })();

  const countBy = (id: number): number =>
    activeProducts.filter((product) => product.categoria.id === id).length;

  const selectedCategoryName =
    category === "todos"
      ? ""
      : (categories.find((item) => item.id === category)?.nombre ?? "");

  function setCategoryFilter(next: CategoryFilter): void {
    setCategory(next);
    router.replace(
      next === "todos" ? "/catalogo" : `/catalogo?categoria_id=${next}`,
      { scroll: false },
    );
  }

  function clearFilters(): void {
    setQuery("");
    setCategory("todos");
    setOnlyFavorites(false);
    router.replace("/catalogo", { scroll: false });
  }

  return (
    <>
      <div className="page-head">
        <div className="container">
          <nav className="breadcrumb" aria-label="Migas de pan">
            <Link href="/">Inicio</Link>
            <Icon name="chevron-right" size={13} />
            <span>Catálogo</span>
          </nav>
          <div className="page-title-row">
            <div>
              <span className="eyebrow">Catálogo 2026</span>
              <h1 className="mt-1">Encuentra tu próximo proyecto</h1>
              <p>
                {loading
                  ? "Cargando catálogo del taller..."
                  : `${activeProducts.length} productos fabricados a medida. Filtra por categoría, busca por nombre y personaliza aluminio, vidrio y herrajes con precio referencial.`}
              </p>
            </div>
            <div className="badge glass" style={{ padding: "10px 14px" }}>
              <Icon name="sparkles" size={15} /> Precios referenciales en Bs
            </div>
          </div>
        </div>
      </div>

      <section className="section-tight" style={{ paddingTop: 6 }}>
        <div className="container">
          <div className="catalog-toolbar">
            <div className="toolbar-row">
              <div className="search-box">
                <Icon name="search" size={18} />
                <input
                  className="input"
                  type="search"
                  placeholder="Buscar por nombre o categoría..."
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  aria-label="Buscar productos"
                />
              </div>
              <div className="row" style={{ gap: 8 }}>
                <label className="tiny muted" htmlFor="sort">
                  Ordenar
                </label>
                <select
                  id="sort"
                  className="select"
                  style={{ width: "auto" }}
                  value={sort}
                  onChange={(event) => setSort(event.target.value as SortKey)}
                >
                  {SORT_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="chip-row">
              <button
                type="button"
                className={`chip${category === "todos" && !onlyFavorites ? " active" : ""}`}
                onClick={() => {
                  setCategoryFilter("todos");
                  setOnlyFavorites(false);
                }}
              >
                Todas <span className="chip-count">{activeProducts.length}</span>
              </button>
              {categories.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={`chip${category === item.id ? " active" : ""}`}
                  onClick={() => setCategoryFilter(item.id)}
                >
                  {item.nombre} <span className="chip-count">{countBy(item.id)}</span>
                </button>
              ))}
              {store.isClient ? (
                <button
                  type="button"
                  className={`chip${onlyFavorites ? " active" : ""}`}
                  onClick={() => setOnlyFavorites((value) => !value)}
                >
                  <Icon name="heart" size={13} /> Favoritos
                  <span className="chip-count">{store.favorites.length}</span>
                </button>
              ) : null}
            </div>
          </div>

          <div className="results-line">
            <span>
              <strong>{productsFiltered.length}</strong>{" "}
              {productsFiltered.length === 1 ? "producto" : "productos"}
              {query ? ` para “${query}”` : ""}
              {category !== "todos" && selectedCategoryName ? ` en ${selectedCategoryName}` : ""}
              {onlyFavorites && store.isClient ? " en favoritos" : ""}
            </span>
            {query || category !== "todos" || onlyFavorites ? (
              <button type="button" className="btn btn-ghost btn-sm" onClick={clearFilters}>
                <Icon name="close" size={14} /> Limpiar filtros
              </button>
            ) : null}
          </div>

          {loading ? (
            <div className="product-grid" aria-hidden="true">
              {[0, 1, 2, 3].map((item) => (
                <div
                  key={item}
                  className="card"
                  style={{ minHeight: 340, background: "var(--sand)", opacity: 0.65 }}
                />
              ))}
            </div>
          ) : productsFiltered.length ? (
            <div className="product-grid">
              {productsFiltered.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          ) : (
            <div className="empty">
              <span className="empty-icon">
                <Icon name="search" size={26} />
              </span>
              <h3>No encontramos productos con ese filtro</h3>
              <p className="muted">
                Prueba con otra palabra, revisa todas las categorías o guarda algunos favoritos.
              </p>
              <button type="button" className="btn btn-dark" onClick={clearFilters}>
                Ver todo el catálogo
              </button>
            </div>
          )}

          <div
            className="card card-pad mt-4"
            style={{
              display: "flex",
              gap: 20,
              alignItems: "center",
              justifyContent: "space-between",
              flexWrap: "wrap",
              background: "var(--glass-soft)",
              borderColor: "#bae0f5",
            }}
          >
            <div className="row" style={{ gap: 14 }}>
              <span
                className="fc-icon"
                style={{
                  width: 46,
                  height: 46,
                  borderRadius: 12,
                  display: "grid",
                  placeItems: "center",
                  background: "var(--glass)",
                  color: "#fff",
                }}
              >
                <Icon name="message" size={22} />
              </span>
              <div>
                <h3 style={{ fontSize: "1.1rem" }}>
                  ¿No encuentras exactamente lo que buscas?
                </h3>
                <p className="small muted">
                  Diseñamos muebles especiales y series fuera de catálogo. Cuéntanos tu idea.
                </p>
              </div>
            </div>
            <a
              className="btn btn-dark"
              href="https://wa.me/59171234567"
              target="_blank"
              rel="noopener"
            >
              Hablar con el taller <Icon name="arrow-up-right" size={15} />
            </a>
          </div>
        </div>
      </section>
    </>
  );
}
