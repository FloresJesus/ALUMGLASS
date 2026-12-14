"use client";

import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { ShieldAlert } from "lucide-react";

import Navbar from "@/components/admin/Navbar";
import Sidebar from "@/components/admin/Sidebar";
import { ToastProvider } from "@/components/admin/ToastProvider";
import { api } from "@/lib/api";
import type { Usuario } from "@/lib/api-types";

type AdminShellProps = {
  children: ReactNode;
  today: ReactNode;
};

/* =========================================================
   Estructura del panel: sidebar + navbar + contenido
   ========================================================= */
export default function AdminShell({ children, today }: AdminShellProps) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [user, setUser] = useState<Usuario | null>(null);
  const [checking, setChecking] = useState(true);
  const [newCount, setNewCount] = useState(0);

  const menuExpanded = mobileOpen || !collapsed;

  // Verifica la sesión y el grupo Administrador.
  useEffect(() => {
    let active = true;

    async function loadUser() {
      try {
        const current = await api.me();
        if (!active) return;
        if (current && current.grupos?.includes("Administrador")) {
          setUser(current);
        } else {
          setUser(null);
        }
      } catch {
        if (active) setUser(null);
      } finally {
        if (active) setChecking(false);
      }
    }

    void loadUser();
    return () => {
      active = false;
    };
  }, []);

  // Cuenta las solicitudes pendientes de cotizar para el admin.
  useEffect(() => {
    if (!user) return;
    let active = true;

    async function loadCount() {
      try {
        const list = await api.solicitudes({ estado: "en_cotizacion" });
        if (active) setNewCount(list.length);
      } catch {
        if (active) setNewCount(0);
      }
    }

    void loadCount();
    return () => {
      active = false;
    };
  }, [user]);

  // Cierra el drawer con Escape y bloquea el scroll de fondo.
  useEffect(() => {
    if (!mobileOpen) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMobileOpen(false);
    };
    const previousOverflow = document.body.style.overflow;

    document.addEventListener("keydown", onKeyDown);
    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [mobileOpen]);

  // Cierra el drawer al pasar a escritorio.
  useEffect(() => {
    const query = window.matchMedia("(min-width: 768px)");
    const onChange = (event: MediaQueryListEvent) => {
      if (event.matches) setMobileOpen(false);
    };

    query.addEventListener("change", onChange);
    return () => query.removeEventListener("change", onChange);
  }, []);

  function toggleMenu() {
    if (window.matchMedia("(max-width: 767px)").matches) {
      setMobileOpen((value) => !value);
      return;
    }
    setCollapsed((value) => !value);
  }

  const oculto = checking || !user;

  return (
    <ToastProvider>
      {checking ? (
        <div className="flex min-h-screen items-center justify-center bg-gray-100 p-4">
          <p className="text-sm font-semibold text-brand-gray">Cargando panel…</p>
        </div>
      ) : !user ? (
        <div className="flex min-h-screen items-center justify-center bg-gray-100 p-4">
          <div className="w-full max-w-md rounded-2xl border border-brand-border bg-surface p-6 text-center shadow-sm sm:p-8">
            <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-sky-50 text-accent">
              <ShieldAlert size={28} />
            </span>
            <h1 className="mt-4 text-xl font-bold tracking-tight text-primary">
              Acceso restringido
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-brand-gray">
              Esta sección es solo para administradores de AlumGlass. Inicia sesión con una cuenta
              con permisos de administrador para continuar.
            </p>
            <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:justify-center">
              <Link
                href="/ingresar?redirect=/admin"
                className="inline-flex items-center justify-center rounded-lg bg-accent px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-[#1f7db5] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/70"
              >
                Iniciar sesión
              </Link>
              <Link
                href="/"
                className="inline-flex items-center justify-center rounded-lg border border-brand-border px-4 py-2.5 text-sm font-bold text-primary transition hover:border-accent hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/70"
              >
                Volver al sitio
              </Link>
            </div>
          </div>
        </div>
      ) : null}

      <div className={`${oculto ? "hidden" : "flex"} min-h-screen bg-gray-100`}>
        <Sidebar
          collapsed={collapsed}
          mobileOpen={mobileOpen}
          onCloseMobile={() => setMobileOpen(false)}
        />

        <div className="flex min-w-0 flex-1 flex-col">
          <Navbar
            today={today}
            newCount={newCount}
            menuExpanded={menuExpanded}
            onToggleMenu={toggleMenu}
          />

          <main className="flex-1 p-4 sm:p-6">{children}</main>
        </div>
      </div>
    </ToastProvider>
  );
}
