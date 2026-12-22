"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { APP_NAME } from "@/lib/config";
import { Icon } from "./icons";

export function Nav({ patterns, admin, asked }: { patterns: boolean; admin: boolean; asked: number }) {
  const path = usePathname();
  if (path === "/" || path === "/welcome" || path.endsWith("/reflect") || path.endsWith("/campfire")) return null;
  const tabs = [
    { href: "/trail", label: "My trail", icon: "trail" },
    { href: "/patrol", label: "Patrol", icon: "patrol", also: "/activity" },
    { href: "/world", label: "World", icon: "world" },
    { href: "/feedback", label: "Noticed", icon: "people", count: asked },
    { href: "/me", label: "Me", icon: "me" },
  ];
  return (
    <nav className="nav" aria-label="Main">
      <Link href="/trail" className="brand">{APP_NAME}</Link>
      <div className="tabs">
        {tabs.map((t) => {
          const on = path.startsWith(t.href) || Boolean(t.also && path.startsWith(t.also));
          return <Link key={t.href} href={t.href} aria-current={on ? "page" : undefined}><Icon name={t.icon} /><span>{t.label}</span>{t.count ? <b className="count">{t.count}<span className="sr"> waiting</span></b> : null}</Link>;
        })}
      </div>
      {(patterns || admin) && <div className="extra">{patterns && <Link href="/patterns">Patterns</Link>}{admin && <Link href="/admin">Admin</Link>}</div>}
    </nav>
  );
}
