"use client";

import Link from "next/link";

import ProductArt from "@/components/admin/ProductArt";
import Icon from "@/components/site/Icon";
import { useSiteStore } from "@/components/site/SiteStore";
import type { ProductoResumen } from "@/lib/api-types";
import { categoryKind, money } from "@/lib/labels";

export default function ProductCard({ product }: { product: ProductoResumen }) {
  const store = useSiteStore();
  const favorite = store.isFavorite(product.id);
  const photo = product.fotografias[0]?.archivo;

  return (
    <article className="product-card">
      <div className="pc-art">
        <Link href={`/producto/${product.id}`} aria-label={`Ver ${product.nombre}`}>
          <span className="product-art">
            {photo ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={photo} alt={product.nombre} loading="lazy" />
            ) : (
              <ProductArt kind={categoryKind(product.categoria.nombre)} />
            )}
          </span>
        </Link>

        <div className="pc-badges"></div>

        <button
          type="button"
          className={`pc-fav ${favorite ? "fav-on" : ""}`}
          onClick={() => store.toggleFavorite(product.id)}
          aria-label={favorite ? "Quitar de favoritos" : "Guardar en favoritos"}
        >
          <Icon name="heart" size={18} filled={favorite} />
        </button>
      </div>

      <div className="pc-body">
        <div className="pc-meta">
          <span className="pc-cat">{product.categoria.nombre}</span>
          <span className="pc-flow">
            {product.requiere_visita ? "Visita técnica" : "Medidas propias"}
          </span>
        </div>

        <h3 className="pc-title">
          <Link href={`/producto/${product.id}`}>{product.nombre}</Link>
        </h3>

        <div className="pc-foot">
          <div className="pc-price">
            <span>Desde</span>
            <div className="price">{money(product.precio_referencial)}</div>
          </div>
          <Link className="btn btn-dark btn-sm" href={`/producto/${product.id}`}>
            Personalizar <Icon name="arrow-up-right" size={14} />
          </Link>
        </div>
      </div>
    </article>
  );
}
