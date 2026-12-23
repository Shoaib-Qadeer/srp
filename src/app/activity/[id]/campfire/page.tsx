import { Campfire } from "@/components/CampfireTalk";
import { viewActivity } from "@/lib/service";
import { orNotFound, pageUser } from "@/lib/session";

export const metadata = { title: "Talk it over" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const a = await orNotFound(viewActivity(await pageUser(true), (await params).id));
  return <Campfire id={a.id} title={a.title} seed={a.patrol.id} />;
}
