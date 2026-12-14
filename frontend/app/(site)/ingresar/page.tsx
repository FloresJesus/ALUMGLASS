import LoginView from "@/components/site/LoginView";

export const instant = false;

export default async function Page({ searchParams }: PageProps<"/ingresar">) {
  const { redirect } = await searchParams;

  return <LoginView redirect={typeof redirect === "string" ? redirect : "/solicitudes"} />;
}
