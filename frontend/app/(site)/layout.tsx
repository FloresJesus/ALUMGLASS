import type { Metadata } from "next";

import "./site.css";
import "./site-extra.css";

import { ToastProvider } from "@/components/admin/ToastProvider";
import { SiteStoreProvider } from "@/components/site/SiteStore";
import { SiteFooter, WhatsAppFab } from "@/components/site/SiteChrome";
import SiteHeader from "@/components/site/SiteHeader";

export const metadata: Metadata = {
  title: "AlumGlass · Ventanas, puertas y muebles de aluminio",
  description:
    "Ventanas, puertas, mostradores, expositores y muebles de aluminio y vidrio a medida. Cotiza desde casa y agenda tu medición en Cochabamba.",
  icons: { icon: "/favicon-logo.png" },
};

// El sitio usa rutas dinámicas con parámetros y datos locales del navegador.
export const instant = false;

export default function SiteLayout({ children }: LayoutProps<"/">) {
  return (
    <ToastProvider>
      <SiteStoreProvider>
        <div className="site-root flex min-h-screen flex-col">
          <SiteHeader />
          <main className="flex-1">{children}</main>
          <SiteFooter />
          <WhatsAppFab />
        </div>
      </SiteStoreProvider>
    </ToastProvider>
  );
}
