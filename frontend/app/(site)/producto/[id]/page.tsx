import type { Metadata } from "next";

import ProductView from "@/components/site/ProductView";

export const metadata: Metadata = {
  title: "Producto · AlumGlass",
};

export const instant = false;

export function generateStaticParams() {
  return Array.from({ length: 12 }, (_, index) => ({ id: String(index + 1) }));
}

export default async function ProductoPage({ params }: PageProps<"/producto/[id]">) {
  const { id } = await params;

  return <ProductView id={id} />;
}
