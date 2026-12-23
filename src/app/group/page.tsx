import { GroupPage } from "@/components/GroupPage";
import { groupView } from "@/lib/service";
import { pageUser } from "@/lib/session";

export const metadata = { title: "Scout group" };

export default async function Page() {
  return <GroupPage data={await groupView(await pageUser(true))} />;
}
