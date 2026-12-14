"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import {
  CalendarDays,
  Eye,
  Inbox,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
} from "lucide-react";

import { api } from "@/lib/api";

const TITLES: Record<string, string> = {
  "/admin": "Resumen general",
  "/admin/solicitudes": "Solicitudes de clientes",
  "/admin/catalogos": "Catálogo de productos",
  "/admin/visitas": "Visitas técnicas",
};

type NavbarProps = {
  newCount: number;
  menuExpanded: boolean;
  onToggleMenu: () => void;
};

/* =========================================================
   Barra superior del panel administrativo
   ========================================================= */
export default function Navbar({
  newCount,
  menuExpanded,
  onToggleMenu,
}: NavbarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [loggingOut, setLoggingOut] = useState(false);
  const title = TITLES[pathname] ?? "Panel administrativo";
  const todayLabel = (() => {
    const formatted = new Intl.DateTimeFormat("es-BO", {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
      timeZone: "America/La_Paz",
    }).format(new Date());
    return formatted.charAt(0).toUpperCase() + formatted.slice(1);
  })();

  async function logout() {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      await api.logout();
    } catch {
      // La sesión se cierra igualmente en el cliente.
    } finally {
      router.push("/ingresar");
    }
  }

  const iconButton =
    "relative grid h-9 w-9 place-items-center rounded-lg border border-brand-border bg-surface text-brand-gray transition hover:border-accent hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/70";

  return (
    <header className="sticky top-0 z-30 border-b border-brand-border bg-surface/95 backdrop-blur">
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 sm:gap-3 sm:px-6">
        <div className="flex min-w-0 items-center gap-2 sm:gap-3">
          <button
            type="button"
            onClick={onToggleMenu}
            aria-label="Menú"
            title="Menú"
            className={`${iconButton} shrink-0`}
          >
            <span className="md:hidden">
              <Menu size={18} />
            </span>
            <span className="hidden md:inline-flex">
              {menuExpanded ? <PanelLeftClose size={18} /> : <PanelLeftOpen size={18} />}
            </span>
          </button>

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-brand-gray">
                <CalendarDays size={12} />
                {todayLabel}
              </span>
            </div>
            <h1 className="mt-1 truncate text-lg font-bold tracking-tight text-primary sm:text-xl">
              {title}
            </h1>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {newCount > 0 && (
            <span className="rounded-full bg-sky-100 px-2.5 py-1 text-[10px] font-bold text-sky-700">
              {newCount} nuevas
            </span>
          )}

          <Link
            href="/admin/solicitudes"
            title="Solicitudes por cotizar"
            aria-label="Solicitudes por cotizar"
            className={iconButton}
          >
            <Inbox size={17} />
          </Link>

          <Link
            href="/"
            title="Ver sitio"
            aria-label="Ver sitio"
            className={iconButton}
          >
            <Eye size={17} />
          </Link>

          <button
            type="button"
            onClick={logout}
            disabled={loggingOut}
            title="Cerrar sesión"
            aria-label="Cerrar sesión"
            className={`${iconButton} disabled:cursor-not-allowed disabled:opacity-60`}
          >
            <LogOut size={17} />
          </button>
        </div>
      </div>
    </header>
  );
}
