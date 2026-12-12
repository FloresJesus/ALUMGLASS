"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ComponentType } from "react";
import Image from "next/image";

import { LayoutGrid, 
         LogOut,
         Menu,
         ChevronLeft,
         Calendar,
         BookImage,
         AppWindow } from "lucide-react";

type SidebarProps = {
  newCount?: number;
  visitCount?: number;
  onResetDemo?: () => void;
  onLogout?: () => void;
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
   Sidebar de administración
   ========================================================= */
export default function Sidebar({
  newCount = 0,
  visitCount = 0,
  onLogout,
}: SidebarProps) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);

  const menuItems: MenuItem[] = [
    { name: "Dashboard", path: "/admin", icon: LayoutGrid },
    { name: "Solicitudes", path: "/admin/solicitudes", icon: AppWindow },
    { name: "Catálogo", path: "/admin/catalogos", icon: BookImage },
    { name: "Visitas", path: "/admin/visitas", icon: Calendar },
  ];

  const isActive = (path: string) =>
    path === "/admin" ? pathname === "/admin" : pathname.startsWith(path);

  const countFor = (path: string) =>
    path === "/admin/solicitudes" ? newCount : path === "/admin/visitas" ? visitCount : 0;

  const footerButton =
    "flex w-full items-center justify-center gap-2 rounded-lg border border-white/15 py-2 text-xs font-semibold text-brand-border transition hover:border-white/30 hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/70";

  return (
    <aside
      className={`sticky top-0 flex h-screen shrink-0 flex-col bg-primary text-white transition-[width] duration-300 ${
        collapsed ? "w-20" : "w-64"
      }`}
      aria-label="Panel de administración"
    >
      {/* Herramientas + badge ADMIN */}
      <div
        className={`flex items-center px-4 pt-4 ${
          collapsed ? "justify-center" : "justify-end"
        }`}
      >
        <button
          type="button"
          onClick={() => setCollapsed((value) => !value)}
          aria-expanded={!collapsed}
          aria-label={collapsed ? "Abrir menú" : "Cerrar menú"}
          title={collapsed ? "Abrir menú" : "Cerrar menú"}
          className="grid h-9 w-9 place-items-center rounded-lg text-brand-border transition hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/70"
        >
          {collapsed ? <Menu size={18} /> : <ChevronLeft size={18} />}
        </button>
      </div>

      {/* Marca con logo-alumglass.jpg */}
      <div className={`mt-4 ${collapsed ? "px-3" : "px-4"}`}>
        <Link
          href="/"
          aria-label="AlumGlass — inicio"
          title="AlumGlass — inicio"
          className={`block rounded-xl bg-surface shadow-sm ring-1 ring-white/10 transition hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/70 ${
            collapsed ? "mx-auto w-12 p-1.5" : "w-full p-2.5"
          }`}
        >
          {collapsed ? (
            <div></div>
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
          collapsed ? "px-3" : "px-4"
        }`}
      >
        {menuItems.map((item) => {
          const active = isActive(item.path);
          const count = countFor(item.path);
          const Icon = item.icon;

          return (
            <Link
              key={item.path}
              href={item.path}
              title={collapsed ? item.name : undefined}
              aria-current={active ? "page" : undefined}
              className={`group flex items-center gap-3 rounded-xl py-2.5 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/70 ${
                collapsed ? "justify-center px-0" : "px-3"
              } ${
                active
                  ? "bg-accent text-white shadow-lg shadow-accent/25"
                  : "text-brand-border hover:bg-white/10 hover:text-white"
              }`}
            >
              <Icon size={18} />

              {!collapsed && <span className="flex-1 truncate">{item.name}</span>}

              {!collapsed && count > 0 && (
                <span
                  className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                    active ? "bg-white/20 text-white" : "bg-white/15 text-white"
                  }`}
                >
                  {count}
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      {/* Pie: usuario y acciones */}
      <div className={`mt-auto border-t border-white/10 p-4 ${collapsed ? "px-3" : ""}`}>
        <div className={`flex items-center gap-2.5 ${collapsed ? "justify-center" : ""}`}>
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-accent text-xs font-bold text-white">
            PA
          </span>
          {!collapsed && (
            <div className="min-w-0 text-xs">
              <strong className="block truncate text-white">Propietario</strong>
              <span className="block truncate text-brand-border">AlumGlass</span>
            </div>
          )}
        </div>

        <div className={`mt-3 flex flex-col gap-1.5 ${collapsed ? "items-center" : ""}`}>

          <button
            type="button"
            onClick={onLogout}
            title="Cerrar sesión"
            aria-label="Cerrar sesión"
            className={`${footerButton} ${collapsed ? "w-9 px-0" : "px-3"}`}
          >
            <LogOut size={18} />
            {!collapsed && "Cerrar sesión"}
          </button>
        </div>
      </div>
    </aside>
  );
}
