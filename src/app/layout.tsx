import type { Metadata, Viewport } from "next";
import { Suspense } from "react";
import "@fontsource-variable/gabarito";
import "@fontsource-variable/figtree";
import "./globals.css";
import { SceneHost } from "@/scene/SceneHost";
import { Nav } from "@/components/Nav";
import { APP_LONG_NAME, APP_NAME } from "@/lib/config";
import { waitingFor } from "@/lib/service";
import { EnglishForms } from "@/components/EnglishForms";
import { currentUser } from "@/lib/session";
import type { User } from "@/lib/types";

export const metadata: Metadata = {
  title: { default: `${APP_NAME} · ${APP_LONG_NAME}`, template: `%s · ${APP_NAME}` },
  description: "Look back on real activities, name what you learned, and see where your patrol makes a difference.",
  robots: { index: false },
  appleWebApp: { capable: true, title: APP_NAME, statusBarStyle: "black-translucent" },
  icons: { icon: "/icon.svg", apple: "/icons/apple-180.png" },
  other: { google: "notranslate" },
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#12163a", viewportFit: "cover" };

export default async function Layout({ children }: { children: React.ReactNode }) {
  const u = await currentUser();
  return (
    <html lang="en" translate="no" data-mood="day" suppressHydrationWarning>
      <body>
        <SceneHost /><EnglishForms />
        {u?.adult && <Suspense fallback={<Nav patterns={u.role === "manager"} asked={0} member={u.membership === "approved"} />}><CountedNav u={u} /></Suspense>}
        {children}
      </body>
    </html>
  );
}

/** The number on "Kudos" arrives a moment later, so the page never waits for it. */
async function CountedNav({ u }: { u: User }) {
  return <Nav patterns={u.role === "manager"} asked={await waitingFor(u)} member={u.membership === "approved"} />;
}
