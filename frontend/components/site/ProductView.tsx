"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import ProductArt from "@/components/admin/ProductArt";
import Icon from "@/components/site/Icon";
import ProductCard from "@/components/site/ProductCard";
import { selectionForProduct, useSiteStore } from "@/components/site/SiteStore";
import { api } from "@/lib/api";
import type { ProductoDetalle, ProductoResumen } from "@/lib/api-types";
import { TIPOS_ORDEN, TIPO_LABELS, categoryKind, money } from "@/lib/labels";

export default function ProductView({ id }: { id: string }) {
  const store = useSiteStore();
  const router = useRouter();

  const numericId = Number(id);
  const validId = Number.isInteger(numericId) && numericId > 0;

  const [result, setResult] = useState<{
    id: number;
    product: ProductoDetalle | null;
  } | null>(null);
  const [related, setRelated] = useState<ProductoResumen[]>([]);
  const [selectionEdit, setSelectionEdit] = useState<{
    productId: number;
    opciones: Record<string, number>;
  } | null>(null);
  const [photoChoice, setPhotoChoice] = useState<{
    productId: number;
    index: number;
  } | null>(null);

  useEffect(() => {
    if (!validId) return;
    let active = true;
    api
      .producto(numericId)
      .then((data) => {
        if (active) setResult({ id: numericId, product: data });
      })
      .catch(() => {
        if (active) setResult({ id: numericId, product: null });
      });
    return () => {
      active = false;
    };
  }, [numericId, validId]);

  const product = validId && result?.id === numericId ? result.product : null;
  const loading = validId && result?.id !== numericId;

  useEffect(() => {
    if (!product) return;
    const categoryId = product.categoria.id;
    const currentId = product.id;
    let active = true;
    api
      .productos({ categoria_id: categoryId, activo: true })
      .then((list) => {
        if (active) setRelated(list.filter((item) => item.id !== currentId).slice(0, 3));
      })
      .catch(() => {
        if (active) setRelated([]);
      });
    return () => {
      active = false;
    };
  }, [product]);

  if (loading) {
    return (
      <div className="container section">
        <div className="empty">
          <span className="empty-icon">
            <Icon name="refresh" size={26} />
          </span>
          <h2>Cargando producto…</h2>
          <p className="muted">Estamos consultando los detalles del taller.</p>
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="container section">
        <div className="empty">
          <span className="empty-icon">
            <Icon name="alert" size={26} />
          </span>
          <h2>Producto no encontrado</h2>
          <p className="muted">Puede que haya sido retirado del catálogo.</p>
          <Link className="btn btn-dark" href="/catalogo">
            Volver al catálogo
          </Link>
        </div>
      </div>
    );
  }

  const productId = product.id;
  const selection =
    selectionEdit && selectionEdit.productId === productId
      ? selectionEdit.opciones
      : selectionForProduct(product, store.draft);

  const activeOptions = product.opciones.filter((opcion) => opcion.activo);
  const extraTipos = Array.from(new Set(activeOptions.map((opcion) => opcion.tipo))).filter(
    (tipo) => !TIPOS_ORDEN.includes(tipo),
  );
  const groups = [...TIPOS_ORDEN, ...extraTipos]
    .map((tipo) => ({
      tipo,
      opciones: activeOptions.filter((opcion) => opcion.tipo === tipo),
    }))
    .filter((group) => group.opciones.length > 0);

  const photos = product.fotografias;
  const selectedPhotoIndex = photoChoice?.productId === productId ? photoChoice.index : 0;
  const galleryIndex = photos.length ? Math.min(selectedPhotoIndex, photos.length - 1) : 0;
  const activePhoto = photos[galleryIndex];

  const relatedProducts = related.filter((item) => item.id !== productId).slice(0, 3);
  const favorite = store.isFavorite(productId);

  function updateOption(tipo: string, opcionId: number): void {
    setSelectionEdit({
      productId,
      opciones: { ...selection, [tipo]: opcionId },
    });
  }

  function goQuote(): void {
    const url = `/cotizar/${productId}`;
    if (!store.user) {
      router.push(`/ingresar?redirect=${encodeURIComponent(url)}`);
      return;
    }
    store.setDraft(productId, selection);
    router.push(url);
  }

  return (
    <>
      <div className="page-head" style={{ paddingBottom: 10 }}>
        <div className="container">
          <nav className="breadcrumb" aria-label="Migas de pan">
            <Link href="/">Inicio</Link>
            <Icon name="chevron-right" size={13} />
            <Link href="/catalogo">Catálogo</Link>
            <Icon name="chevron-right" size={13} />
            <Link href={`/catalogo?categoria_id=${product.categoria.id}`}>
              {product.categoria.nombre}
            </Link>
            <Icon name="chevron-right" size={13} />
            <span>{product.nombre}</span>
          </nav>
        </div>
      </div>

      <section className="section-tight" style={{ paddingTop: 0 }}>
        <div className="container">
          <div className="product-layout">
            {/* GALERÍA */}
            <div>
              <div className="gallery-main">
                {activePhoto ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={activePhoto.archivo}
                    alt={product.nombre}
                    style={{
                      width: "100%",
                      height: "100%",
                      objectFit: "cover",
                      display: "block",
                    }}
                  />
                ) : (
                  <ProductArt
                    kind={categoryKind(product.categoria.nombre)}
                    className="h-full w-full"
                  />
                )}
                <span className="badge dark gallery-note">
                  {activePhoto ? (
                    <>
                      <Icon name="camera" size={13} /> Foto del taller
                    </>
                  ) : (
                    <>
                      <Icon name="eye" size={13} /> Ilustración referencial
                    </>
                  )}
                </span>
              </div>

              {photos.length > 0 && (
                <div className="gallery-thumbs">
                  {photos.map((photo, index) => (
                    <button
                      key={photo.id}
                      type="button"
                      className={index === galleryIndex ? "active" : undefined}
                      onClick={() => setPhotoChoice({ productId, index })}
                      aria-label={`Ver foto ${index + 1} de ${product.nombre}`}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={photo.archivo}
                        alt={`${product.nombre} - foto ${index + 1}`}
                        loading="lazy"
                        style={{
                          width: "100%",
                          height: "100%",
                          objectFit: "cover",
                          display: "block",
                        }}
                      />
                    </button>
                  ))}
                </div>
              )}

              <div
                className="row mt-2"
                style={{ justifyContent: "space-between", flexWrap: "wrap" }}
              >
                <span className="tiny muted">
                  <Icon name="info" size={13} />{" "}
                  {activePhoto
                    ? "Fotografía referencial del modelo."
                    : "Ilustración referencial del modelo."}
                </span>
              </div>
            </div>

            {/* INFO + OPCIONES */}
            <div className="product-info">
              <div className="row wrap" style={{ gap: 8 }}>
                <span className="badge glass">{product.categoria.nombre}</span>
                {product.requiere_visita ? (
                  <span className="badge copper">
                    <Icon name="calendar" size={13} /> Visita técnica
                  </span>
                ) : (
                  <span className="badge copper">
                    <Icon name="ruler" size={13} /> Medidas propias
                  </span>
                )}
              </div>

              <div>
                <h1>{product.nombre}</h1>
              </div>

              <div className="price-line">
                <div>
                  <span
                    className="tiny muted"
                    style={{
                      textTransform: "uppercase",
                      letterSpacing: "0.1em",
                      fontWeight: 800,
                    }}
                  >
                    Precio referencial
                  </span>
                  <div className="price-big">{money(product.precio_referencial)}</div>
                </div>
                <span className="badge">
                  <Icon name="sparkles" size={13} /> Fabricado a medida
                </span>
              </div>

              <p className="small muted" style={{ marginTop: -6 }}>
                Precio referencial para una medida estándar. El propietario confirma el costo final
                después de revisar las medidas o la visita.
              </p>

              {/* GRUPOS DE OPCIONES */}
              {groups.map((group) => {
                const selectedId = selection[group.tipo];
                const selectedOption = group.opciones.find((opcion) => opcion.id === selectedId);
                return (
                  <div className="config-block" key={group.tipo}>
                    <div className="config-label">
                      <b>{TIPO_LABELS[group.tipo] ?? group.tipo}</b>
                      {selectedOption && <span>{selectedOption.valor}</span>}
                    </div>
                    <div className="option-row">
                      {group.opciones.map((opcion) => (
                        <button
                          key={opcion.id}
                          type="button"
                          className={`opt${selectedId === opcion.id ? " active" : ""}`}
                          onClick={() => updateOption(group.tipo, opcion.id)}
                        >
                          {opcion.valor}
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })}

              {/* CTA */}
              <div className="buy-panel">
                <div className="row-between">
                  <div>
                    <span className="tiny muted">Total referencial</span>
                    <div className="price-big">{money(product.precio_referencial)}</div>
                  </div>
                  <span
                    className="badge"
                    style={{ background: "var(--copper-soft)", color: "var(--copper-deep)" }}
                  >
                    <Icon name="sparkles" size={13} /> Personalizado
                  </span>
                </div>

                <button
                  type="button"
                  className="btn btn-primary btn-lg btn-block"
                  onClick={goQuote}
                >
                  Solicitar cotización <Icon name="arrow-right" size={18} />
                </button>
                <button
                  type="button"
                  className={`btn btn-outline btn-block${favorite ? " saved" : ""}`}
                  onClick={() => store.toggleFavorite(productId)}
                >
                  <Icon name="heart" size={17} />
                  {favorite ? "Guardado en favoritos" : "Guardar en favoritos"}
                </button>
                <p className="tiny muted center">
                  {product.requiere_visita
                    ? "Coordinamos una visita para tomar las medidas reales."
                    : "Puedes adjuntar una foto o croquis en el siguiente paso."}
                </p>
              </div>
            </div>
          </div>

          {/* INFORMACIÓN */}
          <div className="info-section">
            <div className="info-grid">
              <div>
                <h2 style={{ fontSize: "1.6rem" }}>Sobre este producto</h2>
                <p className="muted mt-2" style={{ fontSize: "0.95rem" }}>
                  {product.descripcion ||
                    "Producto fabricado a medida en nuestro taller con aluminio y vidrio de primera calidad."}
                </p>
              </div>

              <div className="trust-list">
                <div>
                  <Icon name="shield" size={16} /> Garantía de 2 años en perfilería y 1 año en
                  herrajes
                </div>
                <div>
                  <Icon name="layers" size={16} /> Fabricación propia en taller con aluminio
                  nacional
                </div>
                <div>
                  <Icon name="card" size={16} /> Anticipo del 50% y saldo contra entrega
                </div>
              </div>
            </div>
          </div>

          {/* RELACIONADOS */}
          {relatedProducts.length > 0 && (
            <div className="info-section">
              <div className="section-head">
                <div>
                  <span className="eyebrow">También te puede interesar</span>
                  <h2 className="mt-1" style={{ fontSize: "1.7rem" }}>
                    Más de {product.categoria.nombre}
                  </h2>
                </div>
                <Link
                  className="btn btn-outline btn-sm"
                  href={`/catalogo?categoria_id=${product.categoria.id}`}
                >
                  Ver categoría
                </Link>
              </div>
              <div className="product-grid">
                {relatedProducts.map((item) => (
                  <ProductCard key={item.id} product={item} />
                ))}
              </div>
            </div>
          )}
        </div>
      </section>
    </>
  );
}
