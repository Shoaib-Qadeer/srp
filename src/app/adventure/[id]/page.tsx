import { AdventurePage } from "@/components/AdventurePage";
import { adventureView } from "@/lib/service";
import { orNotFound, pageUser } from "@/lib/session";

export const metadata = { title: "Adventure" };

export default async function Page({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ add?: string }> }) {
  const u = await pageUser(true);
  return <AdventurePage a={await orNotFound(adventureView(u, (await params).id))} adding={(await searchParams).add === "1"} today={new Date().toISOString().slice(0, 10)} />;
}
