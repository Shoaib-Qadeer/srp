import { ActivityPage } from "@/components/ActivityPage";
import { viewActivity } from "@/lib/service";
import { orNotFound, pageUser } from "@/lib/session";

export const metadata = { title: "Activity" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const u = await pageUser();
  return <ActivityPage a={await orNotFound(viewActivity(u, (await params).id))} />;
}
