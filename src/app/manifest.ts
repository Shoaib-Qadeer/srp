import type { MetadataRoute } from "next";
import { APP_LONG_NAME, APP_NAME } from "@/lib/config";

/** Lets phones install the app, and tells the Android app its name, colors and icon. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/", name: `${APP_NAME}: ${APP_LONG_NAME}`, short_name: APP_NAME, lang: "en",
    description: "Look back on real activities, name what you learned, and see where your patrol makes a difference.",
    start_url: "/", scope: "/", display: "standalone", orientation: "portrait", background_color: "#12163a", theme_color: "#12163a",
    categories: ["education", "lifestyle"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
