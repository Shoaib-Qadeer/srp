import { FeedbackPage } from "@/components/FeedbackPage";
import { viewFeedback } from "@/lib/service";
import { pageUser } from "@/lib/session";

export const metadata = { title: "What others noticed" };

export default async function Page() {
  return <FeedbackPage data={await viewFeedback(await pageUser(true))} />;
}
