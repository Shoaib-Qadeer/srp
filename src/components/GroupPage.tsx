"use client";

import Link from "next/link";
import { useState } from "react";
import { kind } from "@/lib/catalog";
import type { groupView } from "@/lib/service";
import { useScene } from "@/scene/store";
import { Back, Sdgs, SpiceTags, TallyBar, Tried, Verdict } from "./bits";
import { Emblem, KindIcon } from "./icons";
import { Panel, Tabs, kindStyle } from "./kit";

type Data = Awaited<ReturnType<typeof groupView>>;
type Full = Extract<Data, { mine: string }>;
const n = (x: number, one: string, many = `${one}s`) => `${x} ${x === 1 ? one : many}`;

export function GroupPage({ data }: { data: Data }) {
  const full = data.group ? (data as Full) : null;
  const [tab, setTab] = useState<"group" | "city">("group");
  useScene({ mode: "island", seed: full?.group.id ?? "group", mood: "day", crew: 8, grown: full?.impact.spices ?? [], pins: (full?.results ?? []).slice(0, 8).map((r) => ({ id: r.id, zone: kind(r.kind).zone, label: r.title, spices: [], kind: r.kind, href: r.open ? `/activity/${r.id}` : undefined })) }, [data]);
  if (!full) return <Panel><Back href="/patrol">Patrol</Back><h1>Your Scout group</h1><p>{data.practice ? "Once you're in a real patrol, you see here what all patrols of your Scout group did together." : data.isGuide ? "Add your Scout group under People, and this page fills in by itself." : "Your patrol leader hasn't added the Scout group yet."}</p><Link className="button" href={data.practice ? "/patrol" : "/patrol?tab=people"}>Back to the patrol</Link></Panel>;
  const g = tab === "group" ? full : full.city;
  return (
    <Panel>
      <Back href="/patrol">Patrol</Back>
      <h1>{tab === "group" ? full.group.name : full.group.city}</h1>
      <p>{tab === "group" ? `${full.group.city}, ${full.group.country}` : `${n(full.city.groups.length, "Scout group")} in this city`}</p>
      <Tabs label="View" tabs={[{ id: "group", label: "Our group" }, { id: "city", label: "Our city" }]} on={tab} set={setTab} />
      <section className="card"><h2>Together</h2><p>{n(g.patrols, "patrol")}, {n(g.activities, "activity", "activities")}</p><TallyBar t={g.tally} /><Sdgs ids={g.impact.sdgs} /><SpiceTags ids={g.impact.spices} />{!g.activities && <p>This fills in by itself as patrols add activities.</p>}</section>
      {g.tried.length > 0 && <section><h2>What worked, and what didn&apos;t</h2><Tried topics={g.tried} /><p className="fine">Patrols decide this themselves. It shows what is worth trying, not proof.</p></section>}
      {tab === "group" ? <>
        <section><h2>Patrols</h2><ul className="people">{full.list.map((p) => <li key={p.id}><span className="crest small"><Emblem id={p.emblem} size={20} /></span><span><b>{p.name}{p.id === full.mine ? " (yours)" : ""}</b><small>{n(p.activities, "activity", "activities")}</small></span><TallyBar t={p.tally} /></li>)}</ul></section>
        {full.results.length > 0 && <section><h2>Latest from the fire</h2><ul className="list">{full.results.map((r) => { const line = <><span className="thumb" style={kindStyle(r.kind)}><KindIcon kind={r.kind} size={22} /></span><span><b>{r.title}</b><small>{r.patrol}{r.next ? `. Next: ${r.next}` : ""}</small></span><Verdict is={r.worked} /></>; return <li key={r.id}>{r.open ? <Link href={`/activity/${r.id}`}>{line}</Link> : <div className="still">{line}</div>}</li>; })}</ul></section>}
      </> : <section><h2>Scout groups</h2><ul className="people">{full.city.groups.map((x) => <li key={x.id}><span><b>{x.name}{x.mine ? " (yours)" : ""}</b><small>{n(x.patrols, "patrol")}, {n(x.activities, "activity", "activities")}</small></span><TallyBar t={x.tally} /></li>)}</ul></section>}
    </Panel>
  );
}
