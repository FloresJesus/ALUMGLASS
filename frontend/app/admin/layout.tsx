import { connection } from "next/server";

import AdminShell from "@/components/admin/AdminShell";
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
    <AdminShell today={today} newCount={newCount}>
      {children}
    </AdminShell>
  );
}
