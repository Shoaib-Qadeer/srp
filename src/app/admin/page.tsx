import { notFound } from "next/navigation";
import { AdminPage, AdminSignIn } from "@/components/AdminPage";
import world from "@/data/world.json";
import { demoLogin, googleReady } from "@/lib/auth";
import { adminView, isAdmin } from "@/lib/service";
import { currentUser } from "@/lib/session";

export const metadata = { title: "Administration" };

// Nothing in the app links here. The real lock is ADMIN_EMAILS, checked on the server for every action.
export default async function Page() {
  const u = await currentUser();
  if (!u) return <AdminSignIn google={googleReady()} demo={demoLogin()} />;
  if (!isAdmin(u)) notFound();
  return <AdminPage data={await adminView(u)} countries={world.countries.map((c) => c.name)} />;
}
