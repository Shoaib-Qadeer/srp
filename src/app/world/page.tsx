import { WorldPage } from "@/components/WorldPage";
import { worldView } from "@/lib/service";
import { pageAdult } from "@/lib/session";

export const metadata = { title: "World" };

export default async function Page() {
  const u = await pageAdult();
  return <WorldPage patrols={await worldView(u)} mine={u.membership === "approved" ? u.patrolId ?? null : null} canPlan={u.membership === "approved"} />;
}
