"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import * as act from "@/app/actions";
import { kind } from "@/lib/catalog";
import type { patrolView } from "@/lib/service";
import { useScene } from "@/scene/store";
import { AddActivity, type Plan } from "./AddActivity";
import { niceDate, Problem, Sdgs, SpiceTags, TallyBar, Tried, Verdict } from "./bits";
import { GroupFields, type GroupName } from "./GroupFields";
import { Emblem, Icon, KindIcon } from "./icons";
import { Ideas, Plans } from "./Ideas";
import { burst, Face, Panel, Sheet, Tabs, kindStyle } from "./kit";
import { PracticeNote } from "./PracticeNote";
import { useAction } from "./use-action";

type Data = Awaited<ReturnType<typeof patrolView>>;
type Tab = "now" | "ideas" | "people";
const ago = (iso: string, today: string) => { const d = Math.round((Date.parse(today) - Date.parse(iso.slice(0, 10))) / 86400_000); return d <= 0 ? "today" : d === 1 ? "yesterday" : d < 30 ? `${d} days ago` : niceDate(iso); };

export function PatrolPage({ data, adding, start, today, groups, countries }: { data: Data; adding: boolean; start: Tab; today: string; groups: GroupName[]; countries: string[] }) {
  const { router } = useAction();
  const [tab, setTab] = useState<Tab>(start);
  const [did, setDid] = useState<Plan | null>(null);
  const [add, setAdd] = useState(adding);
  const [shown, setShown] = useState<number | null>(null);
  useEffect(() => { if (adding) setAdd(true); }, [adding]);
  useEffect(() => setTab(start), [start]);

  // "Play our story": activities appear one by one, in the order they happened.
  useEffect(() => {
    if (shown === null) return;
    const t = setTimeout(() => setShown(shown >= data.activities.length ? null : shown + 1), shown >= data.activities.length ? 3200 : 2800);
    return () => clearTimeout(t);
  }, [shown, data.activities.length]);
  const acts = shown === null ? data.activities : data.activities.slice(0, shown);
  const telling = shown ? data.activities[shown - 1] : null;
  const i = data.impact;
  useScene({
    mode: "island", seed: data.id, mood: shown === null ? data.mood : "golden", crew: data.members.length + 1, focus: telling?.id ?? null,
    grown: shown === null ? i.spices : i.spices.filter((s) => acts.some((a) => a.impact.spices.includes(s))),
    pins: [...acts.map((a) => ({ id: a.id, zone: kind(a.kind).zone, label: a.title, spices: a.impact.spices, kind: a.kind, href: `/activity/${a.id}`, tone: a.reflected ? undefined : ("open" as const) })),
      ...(shown === null ? data.plans.map((p) => ({ id: p.id, zone: kind(p.kind).zone, label: `Plan: ${p.title}`, spices: [], kind: p.kind, tone: "plan" as const, onPick: () => setTab("ideas") })) : [])],
  }, [data, shown]);
  const loose = data.activities.filter((a) => !a.adventureId);

  return (
    <Panel>
      <header className="top"><span className="crest"><Emblem id={data.emblem} size={26} /></span><div><h1>{data.name}</h1><p>{telling ? `${niceDate(telling.date)}: ${telling.title}` : data.group ? <Link href="/group">{data.group.name}, {data.group.city}</Link> : data.country}</p></div>
        {data.activities.length > 1 && <button className="round play" aria-label={shown === null ? "Play our story on the island" : "Stop the story"} onClick={() => setShown(shown === null ? 1 : null)}><Icon name={shown === null ? "play" : "close"} size={20} /></button>}</header>
      {data.practice && <PracticeNote waiting={data.waitingToJoin} />}
      <Tabs label="Patrol" tabs={[{ id: "now", label: "Adventures" }, { id: "ideas", label: "Ideas", count: data.plans.length }, { id: "people", label: "People", count: data.pending.length }]} on={tab} set={setTab} />
      {tab === "now" && <>
        <button className="button big wide lead-action" onClick={() => setAdd(true)}><Icon name="plus" />Add an adventure</button>
        {data.adventures.length ? <ul className="trips">{data.adventures.map((a) => <li key={a.id}><Link href={`/adventure/${a.id}`} style={kindStyle(a.kinds[0] ?? "camp")}><span className="trip-icons">{(a.kinds.length ? a.kinds : ["camp"]).map((k) => <KindIcon key={k} kind={k} size={30} />)}</span><b>{a.title}</b><small>{niceDate(a.date)} · {a.count === 1 ? "1 activity" : `${a.count} activities`}</small>{a.toDo > 0 && <em>{a.toDo} to look back on</em>}</Link></li>)}</ul>
          : <section className="card"><h2>Start with one adventure</h2><p>A camp, a hike, or one afternoon of helping out. Then add what you did there.</p></section>}
        {loose.length > 0 && <section><h2>Other activities</h2><ul className="list">{[...loose].reverse().map((a) => <li key={a.id}><Link href={`/activity/${a.id}`}><span className="thumb" style={kindStyle(a.kind)}><KindIcon kind={a.kind} size={22} /></span><span><b>{a.title}</b><small>{niceDate(a.date)}</small></span>{a.worked && <Verdict is={a.worked} />}</Link></li>)}</ul></section>}
        <section className="card"><h2>What we have changed</h2>
          {i.spices.length || i.sdgs.length || data.tried.length ? <><TallyBar t={data.tally} /><h3>In the world</h3>{i.sdgs.length ? <Sdgs ids={i.sdgs} /> : <p>Goals show up as you describe what you did.</p>}<h3>In us</h3>{i.spices.length ? <SpiceTags ids={i.spices} /> : <p>This fills in as people share reflections.</p>}{i.skills.length > 0 && <p>Shown in action: {i.skills.join(", ").toLowerCase()}.</p>}
            {data.tried.length > 0 && <details><summary>What worked, and what didn&apos;t</summary><Tried topics={data.tried} /></details>}
            <p className="fine">Works itself out. Private reflections never count.</p></> : <p>This fills in by itself as you add activities and look back on them.</p>}
          {!data.practice && <Link className="button glassy wide" href="/group">See our Scout group</Link>}</section>
        {data.notebook.length > 0 && <section className="card lab" id="notebook"><h2><Icon name="science" size={24} />Our science notebook</h2><p>{data.notebook.length === 1 ? "One idea" : `${data.notebook.length} ideas`} from science you have met so far.</p>
          {data.notebook.map((n) => <details key={n.id} className="page"><summary><b>{n.term}</b>{n.means && <small>{n.means}</small>}</summary><p>{n.why}{n.ai ? " (Written by AI, so check it.)" : ""}</p><ul>{n.acts.map((x) => <li key={x.id}><Link href={`/activity/${x.id}#science`}>{x.title}</Link>{x.worked && <Verdict is={x.worked} how={x.how ?? undefined} />}</li>)}</ul></details>)}</section>}
        {data.feed.length > 0 && <section><h2>Lately</h2><ul className="feed">{data.feed.map((f) => { const line = <><Face name={f.who} size={36} /><span><b>{f.who}</b> {f.what} <strong>{f.title}</strong><small>{ago(f.at, today)}</small></span></>; return <li key={f.id + f.what}>{f.href ? <Link href={f.href}>{line}</Link> : <button onClick={() => setTab("ideas")}>{line}</button>}</li>; })}</ul></section>}
      </>}
      {tab === "ideas" && <><Ideas ai={data.ai} /><Plans plans={data.plans} did={(p) => setDid({ ...p, adventureId: data.plans.find((x) => x.id === p.id)?.adventureId })} /></>}
      {tab === "people" && <People data={data} groups={groups} countries={countries} />}
      {add && <AddAdventure data={data} today={today} close={() => { setAdd(false); if (adding) router.replace("/patrol"); }} />}
      {did && <AddActivity today={today} plan={did} ai={data.ai} close={() => setDid(null)} adventures={data.adventures} />}
    </Panel>
  );
}

function AddAdventure({ data, today, close }: { data: Data; today: string; close: () => void }) {
  const { busy, error, run, router } = useAction();
  const [title, setTitle] = useState("");
  const [date, setDate] = useState(today);
  return (
    <Sheet title="Add an adventure" close={close}>
      <form onSubmit={(e) => { e.preventDefault(); run(() => act.createAdventure({ title, date }), (id) => { burst(); router.push(`/adventure/${id}`); }); }}>
        <label className="field"><span>What do you call it?</span><input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={80} minLength={2} required autoFocus placeholder="Summer camp" /></label>
        <div className="starters">{["Summer camp", "Weekend hike", "Helping our street"].map((s) => <button type="button" key={s} onClick={() => setTitle(s)}>{s}</button>)}</div>
        <label className="field"><span>When did it start?</span><input type="date" value={date} onChange={(e) => setDate(e.target.value)} required /></label>
        <Problem text={error} /><button className="button big wide" disabled={busy || title.trim().length < 2}>{busy ? "Adding it…" : "Next: add what you did"}</button>
      </form>
      {data.adventures.length > 0 && <><h3>Or add to one you have</h3><ul className="list">{data.adventures.slice(0, 4).map((a) => <li key={a.id}><Link href={`/adventure/${a.id}?add=1`}><span className="thumb" style={kindStyle(a.kinds[0] ?? "camp")}><KindIcon kind={a.kinds[0] ?? "camp"} size={22} /></span><span><b>{a.title}</b><small>{niceDate(a.date)}</small></span><Icon name="plus" /></Link></li>)}</ul></>}
    </Sheet>
  );
}

function People({ data, groups, countries }: { data: Data; groups: GroupName[]; countries: string[] }) {
  const { busy, error, run, router } = useAction();
  const [copied, setCopied] = useState(false);
  const [g, setG] = useState({ group: data.group?.name ?? "", city: data.group?.city ?? "", country: data.group?.country ?? data.country });
  const [edit, setEdit] = useState(false);
  return <>
    <Problem text={error} />
    {data.code && <section className="card invite"><h2>Invite your Scouts</h2><p>They sign in, type this code, and they&apos;re in.</p><button className="code" onClick={() => navigator.clipboard.writeText(data.code!).then(() => setCopied(true), () => {})}>{data.code}<small>{copied ? "Copied" : "Tap to copy"}</small></button>
      <button className="link" disabled={busy} onClick={() => confirm("Make a new code? The old one stops working.") && run(act.renewCode, () => { setCopied(false); router.refresh(); })}>Make a new code</button></section>}
    {data.pending.length > 0 && <section className="card"><h2>Asking to join</h2><ul className="people">{data.pending.map((p) => <li key={p.id}><Face name={p.name} /><span><b>{p.name}</b><small>{p.email}</small></span><button className="chip" disabled={busy} onClick={() => run(() => act.decideMember({ userId: p.id, approve: true }))}>Let in</button><button className="chip quiet" disabled={busy} onClick={() => run(() => act.decideMember({ userId: p.id, approve: false }))}>Decline</button></li>)}</ul></section>}
    <section><h2>In this patrol</h2><ul className="people">{data.members.map((m) => <li key={m.id}><Face name={m.name} /><span><b>{m.name}</b>{m.guide && <small>Patrol leader</small>}</span>
      <Link className="chip" href={`/feedback?to=${m.id}`}><Icon name="heart" size={16} />Kudos</Link>
      {data.isGuide && !data.practice && !m.guide && <select aria-label={`Change ${m.name}`} value="" disabled={busy} onChange={(e) => { const v = e.target.value; if (v === "lead" && confirm(`Make ${m.name} the patrol leader? You stay in the patrol.`)) run(() => act.handOver(m.id)); if (v === "out" && confirm(`Remove ${m.name}? Their reflections stay in their own account, and the patrol gets a new code.`)) run(() => act.decideMember({ userId: m.id, approve: false })); }}><option value="">More</option><option value="lead">Make leader</option><option value="out">Remove</option></select>}</li>)}</ul></section>
    {data.isGuide && !data.practice && <section className="card"><h2>Our Scout group</h2>{data.group && !edit ? <p>{data.group.name}, {data.group.city}, {data.group.country} <button className="link" onClick={() => setEdit(true)}>Change</button></p>
      : <form onSubmit={(e) => { e.preventDefault(); run(() => act.setPatrolGroup(g), () => { setEdit(false); router.refresh(); }); }}>{!data.group && <p>Add it to see what your patrols do together.</p>}<GroupFields value={g} set={setG} groups={groups} countries={countries} /><button className="button" disabled={busy}>Save</button></form>}</section>}
  </>;
}
