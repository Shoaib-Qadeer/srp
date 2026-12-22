import { ReflectionPage } from "@/components/ReflectionPage";
import { viewReflection } from "@/lib/service";
import { orNotFound, pageUser } from "@/lib/session";

export const metadata = { title: "Reflection" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  return <ReflectionPage r={await orNotFound(viewReflection(await pageUser(), (await params).id))} />;
}
