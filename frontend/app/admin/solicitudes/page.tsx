import type { Metadata } from "next";

import SolicitudesView from "@/components/admin/SolicitudesView";

export const metadata: Metadata = {
  title: "Solicitudes · AlumGlass",
};

// El detalle se puede abrir desde un enlace con ?req=<id>,
// por eso la ruta se renderiza en cada petición.
export const instant = false;

export default async function SolicitudesPage({
  searchParams,
}: PageProps<"/admin/solicitudes">) {
  const { req } = await searchParams;
  const initialRequestId = typeof req === "string" ? req : undefined;

  return <SolicitudesView initialRequestId={initialRequestId} />;
}
