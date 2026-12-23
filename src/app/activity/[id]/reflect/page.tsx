import { ReflectPage } from "@/components/ReflectPage";
import { openReflection, reflectionSetup, trail } from "@/lib/service";
import { orNotFound, pageUser } from "@/lib/session";

export const metadata = { title: "Look back" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const u = await pageUser(true);
  const { id } = await params;
  const setup = await orNotFound(reflectionSetup(u, id));
  const open = (await trail(u)).open.find((r) => r.activityId === id);
  return <ReflectPage activityId={id} setup={setup} seed={u.patrolId!} current={open ? await openReflection(u, open.id) : null} />;
}
