"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { APP_NAME } from "@/lib/config";
import { Icon } from "./icons";

export function Nav({ patterns, admin, asked, member }: { patterns: boolean; admin: boolean; asked: number; member: boolean }) {
  const path = usePathname();
  if (path === "/" || path === "/welcome" || path.endsWith("/reflect") || path.endsWith("/campfire")) return null;
  const tab = (href: string, label: string, icon: string, also?: string, count?: number) => {
    const on = path.startsWith(href) || Boolean(also && path.startsWith(also));
    return <Link key={href} href={href} aria-current={on ? "page" : undefined}><Icon name={icon} /><span>{label}</span>{count ? <b className="count">{count}<span className="sr"> new</span></b> : null}</Link>;
  };
  return (
    <nav className="dock glass" aria-label="Main">
      <Link href="/trail" className="logo" aria-label={`${APP_NAME} home`}><span>{APP_NAME}</span></Link>
      {tab("/trail", "My trail", "trail", "/reflection")}
      {tab("/patrol", "Patrol", "patrol", "/activity")}
      {member && <Link href="/patrol?add=1" className="plus" aria-label="Add an adventure"><Icon name="plus" size={26} /></Link>}
      {tab("/world", "World", "world")}
      {tab("/feedback", "Kudos", "heart", undefined, asked)}
      <span className="rest">{tab("/me", "Me", "me")}{patterns && tab("/patterns", "Patterns", "search")}{admin && tab("/admin", "Admin", "people")}</span>
    </nav>
  );
}
