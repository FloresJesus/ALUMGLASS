"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import type { ComponentType } from "react";
import Image from "next/image";

import { LayoutGrid, LogOut, Calendar, BookImage, AppWindow, X } from "lucide-react";

import { api } from "@/lib/api";

type SidebarProps = {
  collapsed?: boolean;
  mobileOpen?: boolean;
  onCloseMobile?: () => void;
};

type IconProps = {
  size?: number;
};

type MenuItem = {
  name: string;
  path: string;
  icon: ComponentType<IconProps>;
};

/* =========================================================
   Sidebar de administración (fijo en escritorio, drawer en móvil)
   ========================================================= */
export default function Sidebar({
  collapsed = false,
  mobileOpen = false,
  onCloseMobile,
}: SidebarProps) {
  const pathname = usePathname();
  const router = useRouter();

  // En móvil el drawer siempre muestra las etiquetas completas.
  const compact = collapsed && !mobileOpen;

  const menuItems: MenuItem[] = [
    { name: "Dashboard", path: "/admin", icon: LayoutGrid },
    { name: "Solicitudes", path: "/admin/solicitudes", icon: AppWindow },
    { name: "Catálogo", path: "/admin/catalogos", icon: BookImage },
    { name: "Visitas", path: "/admin/visitas", icon: Calendar },
  ];

  const isActive = (path: string) =>
    path === "/admin" ? pathname === "/admin" : pathname.startsWith(path);

  const footerButton =
    "flex w-full items-center justify-center gap-2 rounded-lg border border-white/15 py-2 text-xs font-semibold text-brand-border transition hover:border-white/30 hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/70";

  function closeMobile() {
    onCloseMobile?.();
  }

  async function logout() {
    closeMobile();
    try {
      await api.logout();
    } catch {
      // La sesión se cierra igualmente en el cliente.
    }
    router.push("/ingresar");
  }

  return (
    <>
      {/* Fondo del drawer en móvil */}
      {mobileOpen && (
        <button
          type="button"
          onClick={closeMobile}
          aria-label="Cerrar menú"
          className="fixed inset-0 z-40 bg-primary/50 backdrop-blur-[2px] md:hidden"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex h-screen w-64 shrink-0 flex-col overflow-y-auto bg-primary text-white shadow-2xl transition-transform duration-300 md:sticky md:top-0 md:z-30 md:translate-x-0 md:shadow-none md:transition-[width] ${
          mobileOpen ? "translate-x-0" : "-translate-x-full"
        } ${collapsed ? "md:w-20" : "md:w-64"}`}
        aria-label="Panel de administración"
      >
        {/* Cerrar drawer (solo móvil) */}
        <div className="flex items-center justify-between px-4 pt-4 md:hidden">
          <span className="text-[10px] font-extrabold tracking-[0.12em] text-[#7f93a8]">
            MENÚ
          </span>
          <button
            type="button"
            onClick={closeMobile}
            aria-label="Cerrar menú"
            title="Cerrar menú"
            className="grid h-9 w-9 place-items-center rounded-lg text-brand-border transition hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/70"
          >
            <X size={18} />
          </button>
        </div>

        {/* Marca con logo-alumglass.jpg */}
        <div className={`mt-4 ${compact ? "px-3" : "px-4"}`}>
          <Link
            href="/"
            onClick={closeMobile}
            aria-label="AlumGlass — inicio"
            title="AlumGlass — inicio"
            className={`grid place-items-center rounded-xl bg-surface shadow-sm ring-1 ring-white/10 transition hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/70 ${
              compact ? "mx-auto h-12 w-12 p-0" : "w-full p-2.5"
            }`}
          >
            {compact ? (
              <span className="text-sm font-black tracking-tight text-primary">AG</span>
            ) : (
              <Image
                src="/logo-alumglass.jpg"
                alt="AlumGlass — Aluminio y Vidrio"
                width={1100}
                height={614}
                sizes="(max-width: 1024px) 224px, 224px"
                priority
                className="h-auto w-full rounded-md object-contain"
              />
            )}
          </Link>
        </div>

        {/* Navegación */}
        <nav
          className={`mt-6 flex flex-1 flex-col gap-1.5 ${
            compact ? "px-3" : "px-4"
          }`}
        >
          {menuItems.map((item) => {
            const active = isActive(item.path);
            const Icon = item.icon;

            return (
              <Link
                key={item.path}
                href={item.path}
                onClick={closeMobile}
                title={compact ? item.name : undefined}
                aria-current={active ? "page" : undefined}
                className={`group flex items-center gap-3 rounded-xl py-2.5 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/70 ${
                  compact ? "justify-center px-0" : "px-3"
                } ${
                  active
                    ? "bg-accent text-white shadow-lg shadow-accent/25"
                    : "text-brand-border hover:bg-white/10 hover:text-white"
                }`}
              >
                <Icon size={18} />

                {!compact && <span className="flex-1 truncate">{item.name}</span>}
              </Link>
            );
          })}
        </nav>

        {/* Pie: usuario y acciones */}
        <div className={`mt-auto border-t border-white/10 p-4 ${compact ? "px-3" : ""}`}>
          <div className={`flex items-center gap-2.5 ${compact ? "justify-center" : ""}`}>
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-accent text-xs font-bold text-white">
              PA
            </span>
            {!compact && (
              <div className="min-w-0 text-xs">
                <strong className="block truncate text-white">Propietario</strong>
                <span className="block truncate text-brand-border">AlumGlass</span>
              </div>
            )}
          </div>

          <div className={`mt-3 flex flex-col gap-1.5 ${compact ? "items-center" : ""}`}>
            <button
              type="button"
              onClick={logout}
              title="Cerrar sesión"
              aria-label="Cerrar sesión"
              className={`${footerButton} ${compact ? "w-9 px-0" : "px-3"}`}
            >
              <LogOut size={18} />
              {!compact && "Cerrar sesión"}
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}
