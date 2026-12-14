"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useRef, useState } from "react";

import Icon from "@/components/site/Icon";
import { useSiteStore } from "@/components/site/SiteStore";

const NAV = [
  { href: "/", label: "Inicio" },
  { href: "/catalogo", label: "Catálogo" },
  { href: "/favoritos", label: "Favoritos" },
  { href: "/solicitudes", label: "Mis solicitudes" },
];

/* =========================================================
   Cabecera del sitio público
   ========================================================= */
export default function SiteHeader() {
  const pathname = usePathname();
  const router = useRouter();
  const store = useSiteStore();
  const accountRef = useRef<HTMLDetailsElement>(null);
  const [mobileOpen, setMobileOpen] = useState(false);

  const user = store.user;
  const fullName = user ? `${user.nombre} ${user.apellido}`.trim() : "Invitado";
  const initials = fullName
    .split(" ")
    .filter(Boolean)
    .map((part) => part[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
  const isAdmin = store.isAdmin;
  const roleLabel = isAdmin ? "Administrador" : store.isPersonal ? "Personal" : "Cliente";

  const active = (href: string) =>
    href === "/"
      ? pathname === "/"
      : pathname === href ||
        pathname.startsWith(`${href}/`) ||
        (href === "/catalogo" && pathname.startsWith("/producto"));

  function closeAccount() {
    if (accountRef.current) accountRef.current.open = false;
  }

  function closeMobile() {
    setMobileOpen(false);
  }

  async function handleLogout() {
    closeAccount();
    closeMobile();
    await store.logout();
    router.push("/");
  }

  return (
    <header className="site-header">
      <div className="container header-inner">
        <Link href="/" className="brand brand-logo-link" aria-label="AlumGlass inicio">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            className="brand-logo"
            src="/images/logo-emblem.jpg"
            alt=""
            width={560}
            height={485}
          />
          <span className="brand-name">
            ALUM<span>GLASS</span>
          </span>
        </Link>

        <nav className="main-nav" aria-label="Navegación principal">
          {NAV.map((item) => (
            <Link key={item.href} href={item.href} className={active(item.href) ? "active" : ""}>
              {item.label}
            </Link>
          ))}
          {isAdmin && (
            <Link href="/admin" className={active("/admin") ? "active" : ""}>
              Administración
            </Link>
          )}
        </nav>

        <div className="header-actions">
          <Link
            href="/favoritos"
            className="icon-btn header-badge hide-mobile"
            aria-label="Favoritos"
            title="Favoritos"
          >
            <Icon name="heart" size={19} filled={store.favorites.length > 0} />
            {store.favorites.length > 0 && (
              <span className="count">{store.favorites.length}</span>
            )}
          </Link>

          {user ? (
            <details className="account-menu" ref={accountRef}>
              <summary className="user-menu" title="Mi cuenta">
                <span className="avatar">{initials}</span>
                <span className="hide-mobile">
                  <strong>{user.nombre}</strong>
                  <small>{roleLabel}</small>
                </span>
                <Icon name="chevron-down" size={14} className="hide-mobile" />
              </summary>
              <div className="account-drop fade-up">
                <div className="account-head">
                  <span className="avatar" style={{ width: 34, height: 34, fontSize: "0.7rem" }}>
                    {initials}
                  </span>
                  <div>
                    <strong>{fullName}</strong>
                    <small>{user.email}</small>
                  </div>
                </div>
                <Link href="/solicitudes" onClick={closeAccount}>
                  <Icon name="clipboard" size={16} /> Mis solicitudes
                </Link>
                <Link href="/favoritos" onClick={closeAccount}>
                  <Icon name="heart" size={16} /> Favoritos
                </Link>
                {isAdmin && (
                  <Link href="/admin" onClick={closeAccount}>
                    <Icon name="dashboard" size={16} /> Administración
                  </Link>
                )}
                <button type="button" onClick={handleLogout}>
                  <Icon name="logout" size={16} /> Cerrar sesión
                </button>
              </div>
            </details>
          ) : (
            <Link className="btn btn-primary btn-sm hide-mobile" href="/ingresar">
              <Icon name="user" size={16} /> Ingresar
            </Link>
          )}

          <button
            className="icon-btn menu-toggle"
            type="button"
            onClick={() => setMobileOpen((value) => !value)}
            aria-expanded={mobileOpen}
            aria-label="Menú"
          >
            <Icon name={mobileOpen ? "close" : "menu"} size={20} />
          </button>
        </div>
      </div>

      {mobileOpen && (
        <nav className="container mobile-nav fade-up" aria-label="Navegación móvil">
          {NAV.map((item) => (
            <Link key={item.href} href={item.href} onClick={closeMobile}>
              <Icon
                name={
                  item.href === "/"
                    ? "home"
                    : item.href === "/catalogo"
                      ? "grid"
                      : item.href === "/favoritos"
                        ? "heart"
                        : "clipboard"
                }
                size={18}
              />
              {item.label}
              {item.href === "/favoritos" ? ` (${store.favorites.length})` : ""}
            </Link>
          ))}
          {isAdmin && (
            <Link href="/admin" onClick={closeMobile}>
              <Icon name="dashboard" size={18} /> Administración
            </Link>
          )}
          {user ? (
            <button type="button" onClick={handleLogout}>
              <Icon name="logout" size={18} /> Cerrar sesión ({user.nombre})
            </button>
          ) : (
            <Link href="/ingresar" onClick={closeMobile}>
              <Icon name="user" size={18} /> Ingresar / Registrarme
            </Link>
          )}
        </nav>
      )}
    </header>
  );
}
