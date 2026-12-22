import { notFound } from "next/navigation";
import { AdminPage } from "@/components/AdminPage";
import world from "@/data/world.json";
import { adminView, isAdmin } from "@/lib/service";
import { pageUser } from "@/lib/session";

export const metadata = { title: "Admin" };

export default async function Page() {
  const u = await pageUser();
  if (!isAdmin(u)) notFound();
  return <AdminPage data={await adminView(u)} countries={world.countries.map((c) => c.name)} />;
}
