import type { Metadata, Viewport } from "next";
import "@fontsource-variable/gabarito";
import "@fontsource-variable/figtree";
import "./globals.css";
import { SceneHost } from "@/scene/SceneHost";
import { Nav } from "@/components/Nav";
import { APP_LONG_NAME, APP_NAME } from "@/lib/config";
import { canSeeMovement, isAdmin, waitingFor } from "@/lib/service";
import { currentUser } from "@/lib/session";

export const metadata: Metadata = {
  title: { default: `${APP_NAME} · ${APP_LONG_NAME}`, template: `%s · ${APP_NAME}` },
  description: "Look back on real activities, name what you learned, and see where your patrol makes a difference.",
  robots: { index: false },
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#12163a", viewportFit: "cover" };

export default async function Layout({ children }: { children: React.ReactNode }) {
  const u = await currentUser();
  return (
    <html lang="en" data-mood="day" suppressHydrationWarning>
      <body>
        <SceneHost />
        {u?.adult && <Nav patterns={canSeeMovement(u)} admin={isAdmin(u)} asked={await waitingFor(u)} member={u.membership === "approved"} />}
        {children}
      </body>
    </html>
  );
}
