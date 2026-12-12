import { connection } from "next/server";

import Navbar from "@/components/admin/Navbar";
import Sidebar from "@/components/admin/Sidebar";
import { ToastProvider } from "@/components/admin/ToastProvider";
import { SEED_REQUESTS } from "@/lib/demo-data";

// La barra superior muestra la fecha actual y los contadores del panel.
export const instant = false;

export default async function AdminLayout({ children }: LayoutProps<"/admin">) {
  await connection();

  const today = new Intl.DateTimeFormat("es-BO", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "America/La_Paz",
  }).format(new Date());

  const newCount = SEED_REQUESTS.filter((request) => request.status === "cotizacion").length;

  return (
    <ToastProvider>
      <div className="flex min-h-screen bg-gray-100">
        <Sidebar />

        <div className="flex min-w-0 flex-1 flex-col">
          <Navbar today={today} newCount={newCount} />

          <main className="flex-1 p-6">{children}</main>
        </div>
      </div>
    </ToastProvider>
  );
}
