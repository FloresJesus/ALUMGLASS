import CatalogView from "@/components/site/CatalogView";

export const instant = false;

export default async function Page({ searchParams }: PageProps<"/catalogo">) {
  const { categoria_id } = await searchParams;
  const raw = Array.isArray(categoria_id) ? categoria_id[0] : categoria_id;
  const parsed = raw ? Number.parseInt(raw, 10) : Number.NaN;
  const initialCategoryId = Number.isFinite(parsed) ? parsed : undefined;

  return <CatalogView initialCategoryId={initialCategoryId} />;
}
