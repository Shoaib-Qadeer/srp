import { PatrolPage } from "@/components/PatrolPage";
import { patrolView } from "@/lib/service";
import { pageUser } from "@/lib/session";

export const metadata = { title: "Patrol" };

export default async function Page({ searchParams }: { searchParams: Promise<{ add?: string }> }) {
  const u = await pageUser(true);
  return <PatrolPage data={await patrolView(u)} adding={(await searchParams).add === "1"} today={new Date().toISOString().slice(0, 10)} />;
}
