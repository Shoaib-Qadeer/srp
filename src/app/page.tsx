import { redirect } from "next/navigation";
import { Landing } from "@/components/Landing";
import { demoLogin, googleReady, missingSettings } from "@/lib/auth";
import { currentUser } from "@/lib/session";

export default async function Home({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const u = await currentUser();
  if (u) redirect(u.adult && u.membership === "approved" ? "/trail" : "/welcome");
  return <Landing missing={missingSettings()} google={googleReady()} demo={demoLogin()} failed={Boolean((await searchParams).error)} />;
}
