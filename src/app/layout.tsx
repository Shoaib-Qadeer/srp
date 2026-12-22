import type { Metadata, Viewport } from "next";
import "@fontsource-variable/bricolage-grotesque";
import "@fontsource/atkinson-hyperlegible/400.css";
import "@fontsource/atkinson-hyperlegible/700.css";
import "./globals.css";
import "./map.css";
import { Nav } from "@/components/Nav";
import { APP_LONG_NAME, APP_NAME } from "@/lib/config";
import { canSeeMovement, isAdmin, waitingFor } from "@/lib/service";
import { currentUser } from "@/lib/session";

export const metadata: Metadata = {
  title: { default: `${APP_NAME} · ${APP_LONG_NAME}`, template: `%s · ${APP_NAME}` },
  description: "Look back on real activities, name what you learned, and see where your patrol makes a difference.",
  robots: { index: false },
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#16423C" };

export default async function Layout({ children }: { children: React.ReactNode }) {
  const u = await currentUser();
  return (
    <html lang="en">
      <body>
        {u?.adult && <Nav patterns={canSeeMovement(u)} admin={isAdmin(u)} asked={await waitingFor(u)} />}
        {children}
      </body>
    </html>
  );
}
