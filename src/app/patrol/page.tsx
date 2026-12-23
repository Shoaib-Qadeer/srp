import { PatrolPage } from "@/components/PatrolPage";
import world from "@/data/world.json";
import { knownGroups, patrolView } from "@/lib/service";
import { pageUser } from "@/lib/session";

export const metadata = { title: "Patrol" };

export default async function Page({ searchParams }: { searchParams: Promise<{ add?: string; tab?: string }> }) {
  const u = await pageUser(true);
  const q = await searchParams;
  const [data, groups] = await Promise.all([patrolView(u), knownGroups()]);
  return <PatrolPage data={data} groups={groups} countries={world.countries.map((c) => c.name)} adding={q.add === "1"} start={q.tab === "ideas" || q.tab === "people" ? q.tab : "now"} today={new Date().toISOString().slice(0, 10)} />;
}
