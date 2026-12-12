"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import type { ComponentType } from "react";
import Image from "next/image";

import { LayoutGrid, 
         LogOut,
         Calendar,
         BookImage,
         AppWindow } from "lucide-react";

type SidebarProps = {
  collapsed?: boolean;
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
export default function Sidebar({ collapsed = false }: SidebarProps) {
  const pathname = usePathname();
  const router = useRouter();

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

  return (
    <aside
      className={`sticky top-0 flex h-screen shrink-0 flex-col bg-primary text-white transition-[width] duration-300 ${
        collapsed ? "w-20" : "w-64"
      }`}
      aria-label="Panel de administración"
    >
      {/* Marca con logo-alumglass.jpg */}
      <div className={`mt-4 ${collapsed ? "px-3" : "px-4"}`}>
        <Link
          href="/"
          aria-label="AlumGlass — inicio"
          title="AlumGlass — inicio"
          className={`grid place-items-center rounded-xl bg-surface shadow-sm ring-1 ring-white/10 transition hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/70 ${
            collapsed ? "mx-auto h-12 w-12 p-0" : "w-full p-2.5"
          }`}
        >
          {collapsed ? (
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
          collapsed ? "px-3" : "px-4"
        }`}
      >
        {menuItems.map((item) => {
          const active = isActive(item.path);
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
            onClick={() => router.push("/")}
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
