"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { SDGS, SPICES, type SdgId, type SpiceId } from "@/lib/catalog";
import type { Mood, worldView } from "@/lib/service";
import world from "@/data/world.json";
import { Sdgs, SpiceRing, SpiceTags } from "./bits";
import { Emblem, Icon, KindIcon } from "./icons";
import { MapStage } from "./MapStage";
import { WorldArt } from "./scenery";

type Patrol = Awaited<ReturnType<typeof worldView>>[number];

/** Patrols in the same country fan out around it. */
function spread(list: Patrol[]) {
  const seen = new Map<string, number>();
  return list.map((p) => {
    const n = seen.get(p.country) ?? 0;
    seen.set(p.country, n + 1);
    const a = n * 2.4;
    const r = n ? 26 * Math.sqrt(n) : 0;
    return { ...p, px: p.x + Math.cos(a) * r, py: p.y + Math.sin(a) * r };
  });
}

export function WorldPage({ patrols, mine }: { patrols: Patrol[]; mine: string | null }) {
  const [goal, setGoal] = useState<SdgId | null>(null);
  const [dim, setDim] = useState<SpiceId | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const pins = useMemo(() => spread(patrols), [patrols]);
  const fits = (i: Patrol["impact"]) => (!goal || i.sdgs.includes(goal)) && (!dim || i.spices.includes(dim));
  const shown = pins.filter((p) => p.activities.some((a) => fits(a.impact)));
  const picked = pins.find((p) => p.id === open);
  const goals = SDGS.filter((g) => patrols.some((p) => p.impact.sdgs.includes(g.id)));
  const home = pins.find((p) => p.id === mine);
  const mood: Mood = patrols.length ? "day" : "dawn";

  return (
    <main>
      <MapStage className="tall" mood={mood} width={world.width} height={world.height} focus={home ? { x: home.px, y: home.py - 20 } : { x: 800, y: 330 }} label="World map of what patrols have shared" art={<WorldArt />}
        overlay={<header className="map-ui map-title"><h1>What patrols have tried</h1><p>{shown.length === 1 ? "1 patrol" : `${shown.length} patrols`} on the map</p></header>}>
        {pins.map((p, i) => (
          <button key={p.id} type="button" className={`pin camp ${fits(p.impact) ? "" : "dim"} ${p.id === mine ? "home" : ""}`} aria-pressed={p.id === open} style={{ left: p.px, top: p.py, animationDelay: `${i * 60}ms` }} onClick={() => setOpen(p.id === open ? null : p.id)}>
            <SpiceRing on={p.impact.spices} size={48}><Emblem id={p.emblem} size={20} /></SpiceRing><span className="pin-label">{p.name}</span>
          </button>
        ))}
      </MapStage>
      <div className="page">
        {patrols.length > 0 && (
          <div className="filters">
            <div role="group" aria-label="Filter by goal"><span>Goal</span>{goals.map((g) => <button key={g.id} className="goal" aria-pressed={goal === g.id} style={{ "--c": g.color } as React.CSSProperties} onClick={() => setGoal(goal === g.id ? null : g.id)} title={g.label}>{g.id}<span className="sr"> {g.label}</span></button>)}</div>
            <div role="group" aria-label="Filter by dimension"><span>Dimension</span>{SPICES.map((s) => <button key={s.id} className="chip" aria-pressed={dim === s.id} onClick={() => setDim(dim === s.id ? null : s.id)}><i style={{ background: s.color }} />{s.label}</button>)}</div>
          </div>
        )}
        {picked ? (
          <section className="picked">
            <div className="sheet-head"><h2><Emblem id={picked.emblem} /> {picked.name}</h2><button className="icon" aria-label="Close" onClick={() => setOpen(null)}><Icon name="close" /></button></div>
            <p>{picked.country}</p><SpiceTags ids={picked.impact.spices} /><Sdgs ids={picked.impact.sdgs} />
            <Stories list={picked.activities} />
          </section>
        ) : patrols.length === 0 ? (
          <section className="empty"><h2>The map is waiting for its first camp</h2><p>When a patrol chooses to share an activity, it appears here for everyone.</p></section>
        ) : shown.length === 0 ? (
          <section className="empty"><h2>No activity matches both filters</h2><button className="button quiet" onClick={() => { setGoal(null); setDim(null); }}>Clear the filters</button></section>
        ) : (
          <section><h2>{goal ? SDGS.find((g) => g.id === goal)!.label : "Latest from the trail"}</h2>
            <Stories list={shown.flatMap((p) => p.activities.filter((a) => fits(a.impact)).map((a) => ({ ...a, from: `${p.name}, ${p.country}` })))} /></section>
        )}
        {patrols.length > 0 && <p className="fine">These are things patrols tried and reported. They are ideas to adapt, not proof that something works everywhere.</p>}
      </div>
    </main>
  );
}

function Stories({ list }: { list: (Patrol["activities"][number] & { from?: string })[] }) {
  return (
    <ul className="stories">{list.map((a) => (
      <li key={a.id}><Link href={`/activity/${a.id}`}><h3><KindIcon kind={a.kind} />{a.title}</h3>{a.from && <small>{a.from}</small>}
        {a.problem && <p><b>Problem:</b> {a.problem}</p>}{a.outcome && <p><b>What happened:</b> {a.outcome}</p>}<Sdgs ids={a.impact.sdgs} small /></Link></li>
    ))}</ul>
  );
}
