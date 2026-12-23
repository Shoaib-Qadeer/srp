import { redirect } from "next/navigation";
import { Welcome } from "@/components/Welcome";
import world from "@/data/world.json";
import { approvalNeeded, knownGroups, myRequest } from "@/lib/service";
import { currentUser } from "@/lib/session";

export const metadata = { title: "Welcome" };

export default async function Page() {
  const u = await currentUser();
  if (!u) redirect("/");
  if (u.adult && u.membership === "approved") redirect("/trail");
  const [request, approval, groups] = u.adult ? await Promise.all([myRequest(u), approvalNeeded(), knownGroups()]) : [null, true, []];
  return <Welcome key={String(u.adult)} name={u.name} adult={u.adult} request={request} notice={u.notice ?? ""} approval={approval} groups={groups} countries={world.countries.map((c) => c.name)} />;
}
