import type { Metadata } from "next";

import CatalogosView from "@/components/admin/CatalogosView";

export const metadata: Metadata = {
  title: "Catálogo · AlumGlass",
};

export default function CatalogosPage() {
  return <CatalogosView />;
}
