"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import * as act from "@/app/actions";
import { KINDS, kind } from "@/lib/catalog";
import type { patrolView } from "@/lib/service";
import { MOODS } from "@/scene/SceneHost";
import { useScene } from "@/scene/store";
import { niceDate, Problem, Sdgs, SpiceTags } from "./bits";
import { Emblem, Icon, KindIcon } from "./icons";
import { burst, Face, Orb, Panel, Sheet, SmartText, Tabs, kindStyle } from "./kit";
import { PracticeNote } from "./PracticeNote";
import { useAction } from "./use-action";

type Data = Awaited<ReturnType<typeof patrolView>>;
type Plan = Data["plans"][number];
type Tab = "now" | "ideas" | "people";
const ago = (iso: string, today: string) => { const d = Math.round((Date.parse(today) - Date.parse(iso.slice(0, 10))) / 86400_000); return d <= 0 ? "today" : d === 1 ? "yesterday" : d < 30 ? `${d} days ago` : niceDate(iso); };

export function PatrolPage({ data, adding, today }: { data: Data; adding: boolean; today: string }) {
  const { busy, error, run, router } = useAction();
  const [tab, setTab] = useState<Tab>("now");
  const [add, setAdd] = useState<{ plan?: Plan } | null>(adding ? {} : null);
  const [shown, setShown] = useState<number | null>(null);
  useEffect(() => { if (adding) setAdd({}); }, [adding]);

  // "Play our story": adventures appear one by one, in the order they happened.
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
  const closeAdd = () => { setAdd(null); if (adding) router.replace("/patrol"); };

  return (
    <Panel>
      <header className="top"><span className="crest"><Emblem id={data.emblem} size={26} /></span><div><h1>{data.name}</h1><p>{telling ? `${niceDate(telling.date)}: ${telling.title}` : MOODS.find((m) => m.id === data.mood)!.about}</p></div>
        {data.activities.length > 1 && <button className="round play" aria-label={shown === null ? "Play our story on the island" : "Stop the story"} onClick={() => setShown(shown === null ? 1 : null)}><Icon name={shown === null ? "play" : "close"} size={20} /></button>}</header>
      {data.practice && <PracticeNote waiting={data.waitingToJoin} />}
      <Tabs label="Patrol" tabs={[{ id: "now", label: "Now" }, { id: "ideas", label: "Adventures", count: data.plans.length }, { id: "people", label: "People", count: data.pending.length }]} on={tab} set={setTab} />
      <Problem text={error} />
      {tab === "now" && <>
        <button className="tell" onClick={() => setAdd({})}><Orb /><span><b>What did you do together?</b><small>Say it in a sentence. It gets a place on the island.</small></span></button>
        <section className="card"><h2>What this patrol has touched</h2>
          {i.spices.length || i.sdgs.length ? <><SpiceTags ids={i.spices} /><Sdgs ids={i.sdgs} />{i.skills.length > 0 && <p>Shown in action: {i.skills.join(", ").toLowerCase()}.</p>}<p className="fine">Works itself out from your adventures and {i.reflections} shared {i.reflections === 1 ? "reflection" : "reflections"}. Private ones never count.</p></>
            : <p>Impact appears here by itself, and on the island, as you add adventures and share reflections.</p>}</section>
        {data.feed.length > 0 && <section><h2>Lately</h2><ul className="feed">{data.feed.map((f) => { const line = <><Face name={f.who} size={36} /><span><b>{f.who}</b> {f.what} <strong>{f.title}</strong><small>{ago(f.at, today)}</small></span></>; return <li key={f.id + f.what}>{f.href ? <Link href={f.href}>{line}</Link> : <button onClick={() => setTab("ideas")}>{line}</button>}</li>; })}</ul></section>}
      </>}
      {tab === "ideas" && <>
        <Ideas ai={data.ai} />
        {data.plans.length > 0 && <section><h2>Planned</h2>{data.plans.map((p) => (
          <article className="plan-card" key={p.id}><span className="thumb" style={kindStyle(p.kind)}><KindIcon kind={p.kind} size={24} /></span><div><h3>{p.title}</h3>{p.story && <p>{p.story}</p>}{p.steps.length > 0 && <ol>{p.steps.map((s, n) => <li key={n}>{s}</li>)}</ol>}
            <div className="row"><button className="button small" onClick={() => setAdd({ plan: p })}>We did it</button>{p.mine && <button className="link" disabled={busy} onClick={() => run(() => act.removeActivity(p.id))}>Drop this plan</button>}</div></div></article>))}</section>}
        <section><h2>Done</h2>{data.activities.length ? <div className="tiles">{[...data.activities].reverse().map((a) => <Link key={a.id} href={`/activity/${a.id}`} className="tile" style={kindStyle(a.kind)}><KindIcon kind={a.kind} size={54} /><b>{a.title}</b><small>{niceDate(a.date)}{a.reflected ? "" : " · look back"}</small></Link>)}</div> : <p>Nothing yet. Add the last thing you did together.</p>}</section>
      </>}
      {tab === "people" && <People data={data} busy={busy} run={run} />}
      {add && <AddActivity today={today} plan={add.plan} ai={data.ai} close={closeAdd} />}
    </Panel>
  );
}

function Ideas({ ai }: { ai: boolean }) {
  const { busy, error, run, router } = useAction();
  const [wish, setWish] = useState("");
  const [list, setList] = useState<{ title: string; kind: string; why: string; steps: string[] }[]>([]);
  const [taken, setTaken] = useState<string[]>([]);
  const ask = (w: string) => { setWish(w); run(() => act.ideas(w), (d) => { setList(d.ideas); setTaken([]); }); };
  return (
    <section className="card dream"><h2>What could we do next?</h2>
      <form onSubmit={(e) => { e.preventDefault(); ask(wish); }}><div className="inline"><label className="sr" htmlFor="wish">What are you in the mood for?</label><input id="wish" value={wish} onChange={(e) => setWish(e.target.value)} maxLength={300} placeholder="Half a day, with water" /><button className="round go" disabled={busy} aria-label="Find ideas"><Orb busy={busy} /></button></div></form>
      <div className="starters">{["Help neighbors", "Out in nature", "Build something", "Surprise us"].map((s) => <button key={s} type="button" disabled={busy} onClick={() => ask(s === "Surprise us" ? "" : s)}>{s}</button>)}</div>
      <Problem text={error} />
      {list.map((i, n) => (
        <article key={i.title} className="idea" style={{ animationDelay: `${n * 90}ms` }}><span className="thumb" style={kindStyle(i.kind)}><KindIcon kind={i.kind} size={24} /></span><div><h3>{i.title}</h3><p>{i.why}</p>
          <button className="chip" disabled={busy || taken.includes(i.title)} onClick={() => run(() => act.addPlan(i), () => { setTaken([...taken, i.title]); router.refresh(); })}>{taken.includes(i.title) ? "On the island" : "Plan this"}</button></div></article>))}
      {list.length > 0 && <p className="fine">{ai ? "AI ideas can miss local rules or risks. Check safety together." : "Check safety and local rules together."}</p>}
    </section>
  );
}

function People({ data, busy, run }: { data: Data; busy: boolean; run: ReturnType<typeof useAction>["run"] }) {
  const [copied, setCopied] = useState(false);
  return <>
    {data.pending.length > 0 && <section className="card"><h2>Asking to join</h2><ul className="people">{data.pending.map((p) => <li key={p.id}><Face name={p.name} /><span><b>{p.name}</b><small>{p.email}</small></span><button className="chip" disabled={busy} onClick={() => run(() => act.decideMember({ userId: p.id, approve: true }))}>Let in</button><button className="chip quiet" disabled={busy} onClick={() => run(() => act.decideMember({ userId: p.id, approve: false }))}>Decline</button></li>)}</ul></section>}
    <section><ul className="people">{data.members.map((m) => <li key={m.id}><Face name={m.name} /><span><b>{m.name}</b>{m.guide && <small>Guide</small>}</span>
      <Link className="chip" href={`/feedback?to=${m.id}`}><Icon name="heart" size={16} />Kudos</Link>
      {data.isGuide && !data.practice && !m.guide && <button className="link" disabled={busy} onClick={() => confirm(`Remove ${m.name} from the patrol? Their reflections stay in their own account.`) && run(() => act.decideMember({ userId: m.id, approve: false }))}>Remove</button>}</li>)}</ul></section>
    {data.code && <section className="card invite"><h2>Invite people</h2><p>They enter this code after signing in, and you let them in here.</p><button className="code" onClick={() => navigator.clipboard.writeText(data.code!).then(() => setCopied(true), () => {})}>{data.code}<small>{copied ? "Copied" : "Tap to copy"}</small></button></section>}
  </>;
}

function AddActivity({ today, plan, ai, close }: { today: string; plan?: Plan; ai: boolean; close: () => void }) {
  const { busy, error, run, router } = useAction();
  const [said, setSaid] = useState("");
  const [f, setF] = useState<null | { title: string; kind: string; date: string; story: string; problem: string; outcome: string }>(null);
  const [question, setQuestion] = useState("");
  const first = useRef<HTMLTextAreaElement>(null);
  useEffect(() => { first.current?.focus(); }, []);
  const set = (k: keyof NonNullable<typeof f>) => (e: { target: { value: string } }) => setF({ ...f!, [k]: e.target.value });
  if (!f) return (
    <Sheet title={plan ? plan.title : "What did you do together?"} close={close}>
      <form onSubmit={(e) => { e.preventDefault(); run(() => act.draftActivity(said), (d) => { setF({ title: plan?.title ?? d.title, kind: plan?.kind ?? d.kind, date: today, story: d.story, problem: d.problem, outcome: d.outcome }); setQuestion(d.question); }); }}>
        <SmartText field="activity" label={plan ? "How did it go?" : "Tell it the way you'd tell a friend"} value={said} onChange={setSaid} ai={ai} rows={5} max={2000} inputRef={first} placeholder="We cleaned the river bank with some neighbors, because…" context={plan ? `Planned: ${plan.title}. ${plan.story}` : ""} />
        <Problem text={error} /><button className="button big wide" disabled={busy || said.trim().length < 20}>{busy ? <><Orb busy />Sorting it out…</> : "Next"}</button>
        <p className="fine">Please leave out names and exact places.</p>
      </form>
    </Sheet>
  );
  return (
    <Sheet title="Does this look right?" close={close}>
      <form onSubmit={(e) => { e.preventDefault(); run(() => act.addActivity({ ...f, planId: plan?.id }), (id) => { burst(); router.push(`/activity/${id}`); }); }}>
        <label className="field"><span>Name</span><input value={f.title} onChange={set("title")} maxLength={90} minLength={3} required /></label>
        <fieldset className="kinds"><legend className="sr">Kind</legend>{KINDS.map((k) => <label key={k.id}><input type="radio" name="kind" checked={f.kind === k.id} onChange={() => setF({ ...f, kind: k.id })} /><span><i style={kindStyle(k.id)}><KindIcon kind={k.id} size={22} /></i>{k.label}</span></label>)}</fieldset>
        <label className="field"><span>When</span><input type="date" value={f.date} max={today} onChange={set("date")} required /></label>
        <label className="field"><span>What we did</span><textarea rows={3} value={f.story} onChange={set("story")} minLength={20} maxLength={2000} required /></label>
        {question && <p className="note"><Orb />{question}</p>}
        <label className="field"><span>The problem we worked on</span><textarea rows={2} value={f.problem} onChange={set("problem")} maxLength={800} placeholder="Optional" /></label>
        <label className="field"><span>What happened, including what didn&apos;t work</span><textarea rows={2} value={f.outcome} onChange={set("outcome")} maxLength={1200} placeholder="Optional. This helps other patrols most." /></label>
        <Problem text={error} /><button className="button big wide" disabled={busy}>{busy ? "Placing it…" : "Place it on the island"}</button>
      </form>
    </Sheet>
  );
}
