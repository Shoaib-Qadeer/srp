import { TrailView } from "@/components/TrailView";
import { trail } from "@/lib/service";
import { pageUser } from "@/lib/session";

export const metadata = { title: "My trail" };

export default async function Page() {
  const u = await pageUser();
  return <TrailView seed={u._id} name={u.name} data={await trail(u)} />;
}
