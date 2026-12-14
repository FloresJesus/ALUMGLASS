"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import Icon from "@/components/site/Icon";
import ProductCard from "@/components/site/ProductCard";
import { api } from "@/lib/api";
import type { Categoria, ProductoResumen } from "@/lib/api-types";
import { categoryImage, categoryKind, type ArtKind } from "@/lib/labels";

interface Testimonial {
  name: string;
  role: string;
  text: string;
  initials: string;
}

const CATEGORY_BLURBS: Record<ArtKind, string> = {
  ventanas: "Ventanas corredizas, fijas y de abrir a medida.",
  puertas: "Puertas de aluminio y vidrio para interior y exterior.",
  mostradores: "Mostradores con estructura de aluminio y vidrio.",
  expositores: "Expositores y vitrinas para comercios y tiendas.",
  muebles: "Muebles y alacenas de aluminio a medida.",
};

const TESTIMONIALS: Testimonial[] = [
  {
    name: "Carla Mendoza",
    role: "Remodelación de departamento",
    text: "Cotizamos las ventanas desde el celular y en dos días fueron a medir. Todo clarísimo, sin sorpresas con el precio.",
    initials: "CM",
  },
  {
    name: "Jorge Tapia",
    role: "Café de especialidad",
    text: "El mostrador y el expositor quedaron exactos a lo que pedimos. Nos ayudó mucho ver el precio mientras elegíamos los acabados.",
    initials: "JT",
  },
  {
    name: "Lucía Rojas",
    role: "Casa en Quillacollo",
    text: "Me encantó poder seguir el estado del pedido. Siempre supe quién venía a medir y cuándo entraba a fabricación.",
    initials: "LR",
  },
];

export default function HomePage() {
  const [categories, setCategories] = useState<Categoria[]>([]);
  const [products, setProducts] = useState<ProductoResumen[]>([]);
  const [loading, setLoading] = useState(true);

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

  const featured = products.slice(0, 4);

  return (
    <>
      {/* HERO */}
      <section className="hero">
        <div className="container hero-grid">
          <div className="hero-copy fade-up">
            <span className="eyebrow">
              <span className="dot" style={{ background: "var(--copper)" }} /> Carpintería de
              aluminio · Oruro
            </span>
            <h1>
              Ventanas y puertas que <em>dejan entrar la luz</em>
            </h1>
            <p>
              Diseña tu ventana, puerta o mueble desde casa, mira el precio referencial y coordina
              la medición en obra. Fabricamos a medida en nuestro taller, con aluminio y vidrio de
              primera.
            </p>
            <div className="hero-actions">
              <Link className="btn btn-primary btn-lg" href="/catalogo">
                Ver catálogo <Icon name="arrow-right" size={18} />
              </Link>
              <a className="btn btn-outline btn-lg" href="#como-funciona">
                Cómo funciona
              </a>
            </div>
            <div className="hero-trust">
              <div className="avatar-stack" aria-hidden="true">
                <span>MF</span>
                <span>CM</span>
                <span>LR</span>
                <span>+9</span>
              </div>
              <div>
                <div className="stars">
                  <Icon name="star" size={14} filled />
                  <Icon name="star" size={14} filled />
                  <Icon name="star" size={14} filled />
                  <Icon name="star" size={14} filled />
                  <Icon name="star" size={14} filled />
                  <span style={{ marginLeft: 4 }}>4.9</span>
                </div>
                <small className="muted">+320 trabajos entregados en Oruro</small>
              </div>
            </div>
          </div>

          <div className="hero-art fade-up" style={{ animationDelay: "0.08s" }}>
            <div className="art-frame">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/hero-interior.jpg"
                srcSet="/images/hero-interior-sm.jpg 800w, /images/hero-interior.jpg 1600w"
                sizes="(max-width: 960px) 100vw, 46vw"
                alt="Sala luminosa con ventanales corredizos de aluminio y vista al jardín"
                width={1600}
                height={1200}
                fetchPriority="high"
              />
            </div>
            <div className="float-card float-a">
              <span className="fc-icon">
                <Icon name="ruler" size={18} />
              </span>
              <div>
                <strong>Medición en obra</strong>
                <small>Sin costo adicional</small>
              </div>
            </div>
            <div className="float-card float-b">
              <span
                className="fc-icon"
                style={{ background: "var(--glass-soft)", color: "var(--glass)" }}
              >
                <Icon name="shield" size={18} />
              </span>
              <div>
                <strong>Garantía 2 años</strong>
                <small>Perfilería y herrajes</small>
              </div>
            </div>
            <div className="float-card float-c">
              <span className="fc-icon">
                <Icon name="sparkles" size={18} />
              </span>
              <div>
                <strong>Cotización en 24 h</strong>
                <small>Precio final del taller</small>
              </div>
            </div>
          </div>
        </div>

        <div className="container mt-4">
          <div className="stat-strip fade-up">
            <div>
              <strong>18 años</strong>
              <span>Fabricando en Oruro</span>
            </div>
            <div>
              <strong>+320</strong>
              <span>Obras entregadas</span>
            </div>
            <div>
              <strong>24 h</strong>
              <span>Para recibir tu cotización</span>
            </div>
            <div>
              <strong>5 categorías</strong>
              <span>Ventanas, puertas y mobiliario</span>
            </div>
          </div>
        </div>
      </section>

      {/* CATEGORÍAS */}
      <section className="section-tight">
        <div className="container">
          <div className="section-head">
            <div>
              <span className="eyebrow">Catálogo</span>
              <h2 className="mt-1">Todo lo que podemos fabricar</h2>
              <p>Elige una categoría, personaliza el producto y envía tu solicitud en minutos.</p>
            </div>
            <Link className="btn btn-outline" href="/catalogo">
              Ver todo el catálogo <Icon name="arrow-up-right" size={16} />
            </Link>
          </div>

          {loading ? (
            <div className="cat-grid" aria-hidden="true">
              {[0, 1, 2, 3, 4].map((item) => (
                <div
                  key={item}
                  className="card"
                  style={{ minHeight: 280, background: "var(--sand)", opacity: 0.65 }}
                />
              ))}
            </div>
          ) : categories.length > 0 ? (
            <div className="cat-grid">
              {categories.map((category) => (
                <Link
                  key={category.id}
                  className="cat-card"
                  href={`/catalogo?categoria_id=${category.id}`}
                >
                  <div className="cat-art">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={categoryImage(category.nombre)}
                      alt={`Ejemplo de ${category.nombre.toLowerCase()} en aluminio y vidrio`}
                      width={900}
                      height={765}
                      loading="lazy"
                    />
                  </div>
                  <div className="cat-body">
                    <h3>{category.nombre}</h3>
                    <p>{CATEGORY_BLURBS[categoryKind(category.nombre)]}</p>
                    <span className="cat-link">
                      Explorar <Icon name="arrow-right" size={13} />
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <div className="empty">
              <span className="empty-icon">
                <Icon name="grid" size={26} />
              </span>
              <h3>No hay categorías disponibles</h3>
              <p className="muted">Vuelve a intentarlo en unos minutos.</p>
            </div>
          )}
          <p className="tiny muted mt-2" style={{ textAlign: "right" }}>
            Fotografías de referencia · cada trabajo se fabrica a medida.
          </p>
        </div>
      </section>

      {/* DESTACADOS */}
      <section className="section-tight">
        <div className="container">
          <div className="section-head">
            <div>
              <span className="eyebrow copper">Los más pedidos</span>
              <h2 className="mt-1">Seleccionados por el taller</h2>
              <p>
                Modelos probados en obra, con las combinaciones de aluminio y vidrio que más eligen
                nuestros clientes.
              </p>
            </div>
            <Link className="btn btn-outline" href="/catalogo">
              Ver todos <Icon name="arrow-right" size={16} />
            </Link>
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
          ) : featured.length > 0 ? (
            <div className="product-grid">
              {featured.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          ) : (
            <div className="empty">
              <span className="empty-icon">
                <Icon name="package" size={26} />
              </span>
              <h3>Pronto publicaremos nuevos modelos</h3>
              <p className="muted">
                Estamos actualizando el catálogo del taller. Escríbenos si tienes un proyecto en
                mente.
              </p>
            </div>
          )}
        </div>
      </section>

      {/* BANDA CTA */}
      <section className="section-tight">
        <div className="container">
          <div className="band" style={{ gridTemplateColumns: "minmax(0, 1fr)" }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              className="band-photo"
              src="/images/taller-cta.jpg"
              alt=""
              aria-hidden="true"
              loading="lazy"
              width={1600}
              height={900}
            />
            <div>
              <span className="eyebrow dark">Fabricación propia</span>
              <h2 className="mt-2">Del taller a tu obra, con medidas exactas</h2>
              <p>
                Ventanas, puertas, mostradores, expositores y muebles de aluminio y vidrio.
                Cuéntanos tu idea y te acompañamos desde la medición hasta la instalación.
              </p>
              <div className="mt-3 row wrap" style={{ gap: 10 }}>
                <Link className="btn btn-primary" href="/catalogo">
                  Explorar catálogo <Icon name="arrow-right" size={16} />
                </Link>
                <a
                  className="btn btn-outline-light"
                  href="https://wa.me/59168336214"
                  target="_blank"
                  rel="noopener"
                >
                  <Icon name="message" size={16} /> Escribir por WhatsApp
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* PASOS */}
      <section className="section" id="como-funciona">
        <div className="container">
          <div className="section-head">
            <div>
              <span className="eyebrow">Proceso simple</span>
              <h2 className="mt-1">De la idea a la instalación, en 4 pasos</h2>
              <p>Sin filas ni visitas innecesarias. Tú decides cuándo y cómo avanzar.</p>
            </div>
          </div>
          <div className="steps">
            <div className="step">
              <h3>Explora y guarda</h3>
              <p>Navega el catálogo por categorías, busca por nombre y guarda tus modelos favoritos.</p>
            </div>
            <div className="step">
              <h3>Personaliza</h3>
              <p>
                Elige aluminio, vidrio, cerraduras o repisas y revisa el precio referencial al
                instante.
              </p>
            </div>
            <div className="step">
              <h3>Solicita</h3>
              <p>
                Para muebles ingresa tus medidas; para ventanas y puertas agenda una visita técnica.
              </p>
            </div>
            <div className="step">
              <h3>Recibe y sigue</h3>
              <p>
                Acepta la cotización, paga el anticipo y consulta el estado de tu pedido en todo
                momento.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* TESTIMONIOS */}
      <section
        className="section-tight"
        style={{ background: "#fff", borderBlock: "1px solid var(--line)" }}
      >
        <div className="container">
          <div className="section-head">
            <div>
              <span className="eyebrow copper">Clientes AlumGlass</span>
              <h2 className="mt-1">Lo que dicen quienes ya confiaron</h2>
            </div>
            <div className="stars" style={{ fontSize: "0.95rem" }}>
              <Icon name="star" size={16} filled /> 4.9 / 5 · 214 reseñas verificadas
            </div>
          </div>
          <div className="testimonials">
            {TESTIMONIALS.map((testimonial) => (
              <article className="quote-card" key={testimonial.name}>
                <div className="stars">
                  <Icon name="star" size={14} filled />
                  <Icon name="star" size={14} filled />
                  <Icon name="star" size={14} filled />
                  <Icon name="star" size={14} filled />
                  <Icon name="star" size={14} filled />
                </div>
                <p>“{testimonial.text}”</p>
                <div className="quote-person">
                  <span className="avatar">{testimonial.initials}</span>
                  <div>
                    <strong style={{ fontSize: "0.86rem" }}>{testimonial.name}</strong>
                    <br />
                    <small className="muted">{testimonial.role}</small>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* CTA FINAL */}
      <section className="section">
        <div className="container">
          <div className="cta-final">
            <div>
              <span className="eyebrow">Empieza hoy</span>
              <h2 className="mt-2">
                Cotiza desde donde estés.
                <br />
                Nosotros nos encargamos del resto.
              </h2>
              <p className="mt-2">
                Atención en Oruro y alrededores. Visitas técnicas de lunes a sábado.
              </p>
            </div>
            <div className="cta-actions">
              <Link className="btn btn-primary btn-lg" href="/catalogo">
                Explorar catálogo <Icon name="arrow-right" size={18} />
              </Link>
              <a
                className="btn btn-outline btn-lg"
                href="https://wa.me/59171234567"
                target="_blank"
                rel="noopener"
              >
                <Icon name="phone" size={17} /> +591 712 34567
              </a>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
