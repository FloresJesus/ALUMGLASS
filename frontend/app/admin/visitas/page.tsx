import type { Metadata } from "next";

import VisitasView from "@/components/admin/VisitasView";

export const metadata: Metadata = {
  title: "Visitas · AlumGlass",
};

export default function VisitasPage() {
  return <VisitasView />;
}
