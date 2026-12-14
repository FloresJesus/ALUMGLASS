import { Suspense } from "react";
import { connection } from "next/server";

import AdminShell from "@/components/admin/AdminShell";

async function TodayLabel() {
  await connection();
  const formatted = new Intl.DateTimeFormat("es-BO", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "America/La_Paz",
  }).format(new Date());
  return <>{formatted.charAt(0).toUpperCase() + formatted.slice(1)}</>;
}

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <AdminShell
      today={
        <Suspense fallback={null}>
          <TodayLabel />
        </Suspense>
      }
    >
      {children}
    </AdminShell>
  );
}
