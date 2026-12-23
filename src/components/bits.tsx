import Link from "next/link";
import type { ReactNode } from "react";
import { Icon } from "./icons";
import { SPICES, sdg, spice, type SdgId, type SpiceId } from "@/lib/catalog";

/** Six arcs, one per dimension. An arc lights up when a shared reflection touched it. */
export function SpiceRing({ on, size = 54, children }: { on: readonly SpiceId[]; size?: number; children?: ReactNode }) {
  const [r, gap] = [22, 5];
  const arc = (2 * Math.PI * r) / 6;
  const names = on.map((id) => spice(id).label).join(", ");
  return (
    <span className="ring" style={{ width: size, height: size }}>
      <svg viewBox="0 0 50 50" role="img" aria-label={names ? `Dimensions: ${names}` : "No dimensions yet"}>
        {SPICES.map((s, i) => (
          <circle key={s.id} cx="25" cy="25" r={r} fill="none" stroke={on.includes(s.id) ? s.color : "currentColor"} strokeOpacity={on.includes(s.id) ? 1 : 0.18}
            strokeWidth="5" strokeDasharray={`${arc - gap} ${2 * Math.PI * r - arc + gap}`} strokeDashoffset={-arc * i} transform="rotate(-88 25 25)" />
        ))}
      </svg>
      <span>{children}</span>
    </span>
  );
}

export function Sdgs({ ids, small }: { ids: readonly SdgId[]; small?: boolean }) {
  if (!ids.length) return null;
  return <ul className="sdgs">{ids.map((id) => <li key={id}><b style={{ background: sdg(id).color }}>{id}</b>{small ? <span className="sr">{sdg(id).label}</span> : sdg(id).label}</li>)}</ul>;
}

export function SpiceTags({ ids }: { ids: readonly SpiceId[] }) {
  if (!ids.length) return null;
  return <ul className="spices">{ids.map((id) => <li key={id} title={spice(id).about}><i style={{ background: spice(id).color }} />{spice(id).label}</li>)}</ul>;
}

export function Back({ href, children }: { href: string; children: ReactNode }) {
  return <Link href={href} className="back">← {children}</Link>;
}

export const niceDate = (d: string) =>
  d ? new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" }).format(new Date(d.length === 10 ? `${d}T12:00:00Z` : d)) : "";

export function Problem({ text }: { text: string }) {
  return text ? <p className="problem" role="alert">{text}</p> : null;
}

export const WORKED = {
  yes: { label: "Worked", icon: "check" }, partly: { label: "Partly", icon: "half" }, no: { label: "Didn't work", icon: "close" },
} as const;
export type WorkedId = keyof typeof WORKED;

export function Verdict({ is, how }: { is: WorkedId; how?: "felt" | "measured" }) {
  return <span className={`verdict ${is}`}><Icon name={WORKED[is].icon} size={16} />{WORKED[is].label}{how && <small>{how === "measured" ? "we measured it" : "we felt it"}</small>}</span>;
}

/** How many things worked, partly worked and didn't. All three count as something learned. */
export function TallyBar({ t }: { t: Record<WorkedId, number> }) {
  const all = t.yes + t.partly + t.no;
  if (!all) return null;
  const ids = (["yes", "partly", "no"] as const).filter((k) => t[k]);
  return <div className="tally"><div aria-hidden="true">{ids.map((k) => <i key={k} className={k} style={{ flex: t[k] }} />)}</div><p>{ids.map((k) => <span key={k}><i className={k} /><b>{t[k]}</b> {{ yes: "worked", partly: "partly", no: "didn't" }[k]}</span>)}</p></div>;
}

export interface Topic { topic: string; patrols: number; tally: Record<WorkedId, number>; methods: { method: string; tally: Record<WorkedId, number>; measured: number }[] }
/** What was tried against a problem, and how it went. */
export function Tried({ topics }: { topics: Topic[] }) {
  return <div className="tried">{topics.map((t) => <article key={t.topic}><h3>{t.topic} <small>{t.patrols === 1 ? "1 patrol" : `${t.patrols} patrols`}</small></h3>
    <ul>{t.methods.map((m) => <li key={m.method}><b>{m.method}</b><TallyBar t={m.tally} />{m.measured > 0 && <small>{m.measured} measured</small>}</li>)}</ul></article>)}</div>;
}
