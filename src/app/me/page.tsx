import { MePage } from "@/components/MePage";
import { pageUser } from "@/lib/session";

export const metadata = { title: "Me" };

export default async function Page() {
  const u = await pageUser();
  return <MePage name={u.name} email={u.email} style={u.questionStyle} earlier={u.useEarlier} age={u.ageBand ?? ""} inPatrol={u.membership === "approved"} links={u.role === "manager" ? [{ href: "/patterns", label: "Patterns" }] : []} />;
}
