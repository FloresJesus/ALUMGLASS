import type { Metadata } from "next";

import QuoteView from "@/components/site/QuoteView";

export const metadata: Metadata = {
  title: "Solicitar cotización · AlumGlass",
};

export const instant = false;

export function generateStaticParams() {
  return Array.from({ length: 12 }, (_, index) => ({ id: String(index + 1) }));
}

export default async function CotizarPage({ params }: PageProps<"/cotizar/[id]">) {
  const { id } = await params;

  return <QuoteView id={id} />;
}
