"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import Icon from "@/components/site/Icon";

export function SiteFooter() {
  const pathname = usePathname();

  if (pathname.startsWith("/ingresar")) return null;

  return (
    <footer className="site-footer">
      <div className="container">
        <div className="footer-grid">
          <div>
            <Link href="/" className="footer-logo" aria-label="AlumGlass inicio">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/logo-alumglass.jpg"
                alt="AlumGlass — Aluminio y Vidrio"
                width={1100}
                height={614}
                loading="lazy"
              />
            </Link>
            <p
              className="mt-2"
              style={{ maxWidth: "34ch", fontSize: "0.88rem", lineHeight: 1.7, color: "#94a3b8" }}
            >
              Carpintería de aluminio y vidrio a medida. Fabricamos ventanas, puertas,
              mostradores y mobiliario para tu hogar o negocio.
            </p>
            <div className="row mt-2" style={{ gap: 8 }}>
              <a
                className="social"
                href="https://wa.me/59171234567"
                target="_blank"
                rel="noopener"
                aria-label="WhatsApp"
              >
                <Icon name="phone" size={17} />
              </a>
              <a className="social" href="mailto:contacto@alumglass.bo" aria-label="Correo">
                <Icon name="mail" size={17} />
              </a>
              <a className="social" href="#" aria-label="Instagram">
                <Icon name="camera" size={17} />
              </a>
            </div>
          </div>

          <div>
            <h4>Catálogo</h4>
            <Link href="/catalogo?categoria_id=1">Ventanas</Link>
            <Link href="/catalogo?categoria_id=2">Puertas</Link>
            <Link href="/catalogo?categoria_id=3">Mostradores</Link>
            <Link href="/catalogo?categoria_id=4">Expositores</Link>
            <Link href="/catalogo?categoria_id=5">Muebles</Link>
          </div>

          <div>
            <h4>Ayuda</h4>
            <Link href="/solicitudes">Estado de mi pedido</Link>
            <Link href="/catalogo">Cómo cotizar</Link>
            <Link href="/solicitudes">Reprogramar una visita</Link>
            <Link href="/favoritos">Mis favoritos</Link>
            <Link href="/ingresar">Crear una cuenta</Link>
          </div>

          <div>
            <h4>Contacto</h4>
            <div className="footer-note">
              <Icon name="map-pin" size={16} /> FNI
            </div>
            <div className="footer-note mt-1">
              <Icon name="phone" size={16} /> +591 68336214
            </div>
            <div className="footer-note mt-1">
              <Icon name="mail" size={16} /> <span>alumglass@gmail.com</span>
            </div>
            <div className="footer-note mt-1">
              <Icon name="clock" size={16} /> Lun a Vie · 8:00 a 18:30
            </div>
            <div className="footer-note mt-1">
              <Icon name="calendar" size={16} /> Sábados · 8:00 a 12:00
            </div>
          </div>
        </div>

        <div className="footer-bottom">
          <span>© 2026 AlumGlass · Carpintería de aluminio y vidrio</span>
          <span className="row" style={{ gap: 16 }}>
            <span>Términos y condiciones</span>
            <span>Privacidad</span>
            <span>Hecho en Oruro, Bolivia</span>
          </span>
        </div>
      </div>
    </footer>
  );
}

export function WhatsAppFab() {
  const pathname = usePathname();

  if (pathname.startsWith("/ingresar")) return null;

  return (
    <a
      className="wa-fab"
      href="https://wa.me/59168336214"
      target="_blank"
      rel="noopener"
      aria-label="Escríbenos por WhatsApp"
    >
      <Icon name="message" size={22} />
      <span className="hide-mobile">Escríbenos</span>
    </a>
  );
}
