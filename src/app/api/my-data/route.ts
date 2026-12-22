import { exportData } from "@/lib/service";
import { currentUser } from "@/lib/session";

export async function GET() {
  const u = await currentUser();
  if (!u) return new Response("Please sign in.", { status: 401 });
  return new Response(JSON.stringify(await exportData(u), null, 2), {
    headers: { "content-type": "application/json", "content-disposition": 'attachment; filename="my-srp-data.json"', "cache-control": "no-store" },
  });
}
