import { connection } from "next/server";

import AdminShell from "@/components/admin/AdminShell";

// La barra superior muestra la fecha actual del panel.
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

  return <AdminShell today={today}>{children}</AdminShell>;
}
