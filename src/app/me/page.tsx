import { MePage } from "@/components/MePage";
import { canSeeMovement, isAdmin } from "@/lib/service";
import { pageUser } from "@/lib/session";

export const metadata = { title: "Me" };

export default async function Page() {
  const u = await pageUser();
  return <MePage name={u.name} email={u.email} style={u.questionStyle} earlier={u.useEarlier} age={u.ageBand ?? ""} inPatrol={u.membership === "approved"} links={[...(canSeeMovement(u) ? [{ href: "/patterns", label: "Patterns" }] : []), ...(isAdmin(u) ? [{ href: "/admin", label: "Admin" }] : [])]} />;
}
