import { redirect } from "next/navigation";
import { Welcome } from "@/components/Welcome";
import world from "@/data/world.json";
import { isGuide } from "@/lib/service";
import { currentUser } from "@/lib/session";

export const metadata = { title: "Welcome" };

export default async function Page() {
  const u = await currentUser();
  if (!u) redirect("/");
  if (u.adult && u.membership === "approved") redirect("/trail");
  return <Welcome name={u.name} adult={u.adult} pending={Boolean(u.wants) || u.membership === "pending"} guide={isGuide(u)} asked={u.wantsGuide} countries={world.countries.map((c) => c.name)} />;
}
