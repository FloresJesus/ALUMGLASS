"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import Icon from "@/components/site/Icon";
import ProductCard from "@/components/site/ProductCard";
import { useSiteStore } from "@/components/site/SiteStore";
import { api } from "@/lib/api";
import type { ProductoResumen } from "@/lib/api-types";

export default function FavoritesPage() {
  const store = useSiteStore();
  const [suggested, setSuggested] = useState<ProductoResumen[]>([]);
  const [suggestionsLoading, setSuggestionsLoading] = useState(true);

  useEffect(() => {
    if (!store.isClient) return;
    let active = true;
    api
      .productos({ activo: true })
      .then((list) => {
        if (active) setSuggested(list);
      })
      .catch(() => {
        if (active) setSuggested([]);
      })
      .finally(() => {
        if (active) setSuggestionsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [store.isClient]);

  const favorites = store.favorites.map((favorito) => favorito.producto);
  const suggestions = suggested
    .filter((product) => !store.favoriteIds.includes(product.id))
    .slice(0, 4);

  const loading = store.userLoading || (store.isClient && store.favoritesLoading);
  const accessDenied = !store.userLoading && (!store.user || !store.isClient);

  return (
    <>
      <div className="page-head">
        <div className="container">
          <nav className="breadcrumb" aria-label="Migas de pan">
            <Link href="/">Inicio</Link>
            <Icon name="chevron-right" size={13} />
            <span>Favoritos</span>
          </nav>
          <div className="page-title-row">
            <div>
              <span className="eyebrow copper">
                <Icon name="heart" size={13} /> Tu selección
              </span>
              <h1 className="mt-1">Favoritos</h1>
              <p>
                Guarda los modelos que te gustan para compararlos y cotizarlos cuando estés listo.
              </p>
            </div>
            {!store.userLoading && store.isClient && favorites.length > 0 ? (
              <span className="badge glass" style={{ padding: "10px 14px" }}>
                {favorites.length} {favorites.length === 1 ? "guardado" : "guardados"}
              </span>
            ) : null}
          </div>
        </div>
      </div>

      <section className="section-tight" style={{ paddingTop: 4 }}>
        <div className="container">
          {loading ? (
            <div className="empty">
              <span className="empty-icon">
                <Icon name="refresh" size={26} />
              </span>
              <h2>Cargando favoritos…</h2>
              <p className="muted">Estamos consultando tu selección.</p>
            </div>
          ) : accessDenied ? (
            <div className="empty">
              <span className="empty-icon">
                <Icon name="heart" size={26} />
              </span>
              <h2>
                {store.user
                  ? "Los favoritos son para cuentas de cliente"
                  : "Inicia sesión para ver tus favoritos"}
              </h2>
              <p className="muted" style={{ maxWidth: "44ch" }}>
                {store.user
                  ? "Ingresa con una cuenta de cliente para guardar modelos y consultarlos cuando quieras cotizarlos."
                  : "Guarda los modelos que más te gustan y encuéntralos aquí para cotizarlos cuando estés listo."}
              </p>
              <div className="row wrap" style={{ justifyContent: "center", gap: 10 }}>
                <Link className="btn btn-primary" href="/ingresar">
                  <Icon name="user" size={16} />{" "}
                  {store.user ? "Ingresar con otra cuenta" : "Ingresar"}
                </Link>
                <Link className="btn btn-outline" href="/catalogo">
                  Explorar catálogo
                </Link>
              </div>
            </div>
          ) : favorites.length ? (
            <>
              <div className="product-grid">
                {favorites.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>

              <div
                className="card card-pad mt-4"
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 18,
                  flexWrap: "wrap",
                }}
              >
                <div className="row" style={{ gap: 14 }}>
                  <span
                    className="empty-icon"
                    style={{
                      width: 46,
                      height: 46,
                      borderRadius: "50%",
                      background: "var(--glass-soft)",
                      color: "var(--glass)",
                      display: "grid",
                      placeItems: "center",
                    }}
                  >
                    <Icon name="sparkles" size={22} />
                  </span>
                  <div>
                    <h3 style={{ fontSize: "1.05rem" }}>¿Listo para cotizar?</h3>
                    <p className="small muted">
                      Puedes solicitar varias cotizaciones y compararlas en “Mis solicitudes”.
                    </p>
                  </div>
                </div>
                <Link className="btn btn-primary" href="/solicitudes">
                  Ver mis solicitudes <Icon name="arrow-right" size={16} />
                </Link>
              </div>
            </>
          ) : (
            <>
              <div className="empty">
                <span className="empty-icon">
                  <Icon name="heart" size={26} />
                </span>
                <h2>Aún no tienes favoritos</h2>
                <p className="muted" style={{ maxWidth: "44ch" }}>
                  Toca el corazón en cualquier producto del catálogo para guardarlo aquí y
                  encontrarlo más rápido.
                </p>
                <Link className="btn btn-primary" href="/catalogo">
                  Explorar catálogo <Icon name="arrow-right" size={16} />
                </Link>
              </div>

              <div className="section-head mt-4">
                <div>
                  <span className="eyebrow">Para empezar</span>
                  <h2 className="mt-1" style={{ fontSize: "1.6rem" }}>
                    Los más pedidos del taller
                  </h2>
                </div>
              </div>
              {suggestionsLoading ? (
                <p className="small muted">Cargando sugerencias…</p>
              ) : suggestions.length > 0 ? (
                <div className="product-grid">
                  {suggestions.map((product) => (
                    <ProductCard key={product.id} product={product} />
                  ))}
                </div>
              ) : (
                <p className="small muted">
                  Pronto publicaremos nuevos modelos en el catálogo.
                </p>
              )}
            </>
          )}
        </div>
      </section>
    </>
  );
}
