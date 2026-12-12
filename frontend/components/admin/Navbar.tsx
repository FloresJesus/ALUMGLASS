"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  CalendarDays,
  Eye,
  Inbox,
  PanelLeftClose,
  PanelLeftOpen,
  RefreshCw,
} from "lucide-react";

const TITLES: Record<string, string> = {
  "/admin": "Resumen general",
  "/admin/solicitudes": "Solicitudes de clientes",
  "/admin/catalogos": "Catálogo de productos",
  "/admin/visitas": "Visitas técnicas",
};

type NavbarProps = {
  today: string;
  newCount?: number;
  collapsed: boolean;
  onToggleMenu: () => void;
};

/* =========================================================
   Barra superior del panel administrativo
   ========================================================= */
export default function Navbar({ today, newCount = 0, collapsed, onToggleMenu }: NavbarProps) {
  const pathname = usePathname();
  const title = TITLES[pathname] ?? "Panel administrativo";
  const todayLabel = today.charAt(0).toUpperCase() + today.slice(1);

  function resetDemo() {
    if (
      !window.confirm(
        "¿Restablecer los datos de prueba? Se descartarán los cambios de esta sesión.",
      )
    ) {
      return;
    }
    window.location.reload();
  }

  const iconButton =
    "relative grid h-9 w-9 place-items-center rounded-lg border border-brand-border bg-surface text-brand-gray transition hover:border-accent hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/70";

  return (
    <header className="sticky top-0 z-30 border-b border-brand-border bg-surface/95 backdrop-blur">
      <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-3">
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={onToggleMenu}
            aria-expanded={!collapsed}
            aria-label={collapsed ? "Abrir menú" : "Cerrar menú"}
            title={collapsed ? "Abrir menú" : "Cerrar menú"}
            className={`${iconButton} shrink-0`}
          >
            {collapsed ? <PanelLeftOpen size={18} /> : <PanelLeftClose size={18} />}
          </button>

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-2.5 py-1 text-[10px] font-bold text-amber-700 ring-1 ring-amber-200">
                <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
                Modo demo
              </span>
              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-brand-gray">
                <CalendarDays size={12} />
                {todayLabel}
              </span>
            </div>
            <h1 className="mt-1 truncate text-xl font-bold tracking-tight text-primary">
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
            onClick={resetDemo}
            title="Restablecer datos de prueba"
            aria-label="Restablecer datos de prueba"
            className={iconButton}
          >
            <RefreshCw size={17} />
          </button>
        </div>
      </div>
    </header>
  );
}
