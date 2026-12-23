import { FeedbackPage } from "@/components/FeedbackPage";
import { viewFeedback } from "@/lib/service";
import { pageUser } from "@/lib/session";

export const metadata = { title: "Kudos" };

export default async function Page({ searchParams }: { searchParams: Promise<{ to?: string }> }) {
  const u = await pageUser(true);
  return <FeedbackPage data={await viewFeedback(u)} to={(await searchParams).to ?? ""} seed={u.patrolId!} />;
}
