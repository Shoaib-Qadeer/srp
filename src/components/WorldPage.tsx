"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import * as act from "@/app/actions";
import { EXAMPLES } from "@/data/examples";
import { findNotes } from "@/data/science";
import world from "@/data/world.json";
import { SDGS, SPICES, type SdgId, type SpiceId } from "@/lib/catalog";
import type { worldView } from "@/lib/service";
import { useScene } from "@/scene/store";
import { Problem, Sdgs, SpiceTags, Verdict, WORKED, type WorkedId } from "./bits";
import { Cheers } from "./Cheers";
import { Emblem, Icon, KindIcon } from "./icons";
import { burst, Orb, Panel, kindStyle } from "./kit";
import { Lens } from "./ScienceNotes";
import { useAction } from "./use-action";

type Real = Awaited<ReturnType<typeof worldView>>[number];
interface Story { id: string; camp: string; from: string; title: string; kind: string; story: string; problem: string; outcome: string; spices: readonly SpiceId[]; sdgs: readonly SdgId[]; example: boolean; result: { worked: WorkedId; how: "felt" | "measured"; next: string } | null; cheers?: Real["activities"][number]["cheers"] }
interface Camp { id: string; name: string; country: string; emblem: string; lat: number; lon: number; example: boolean; spices: readonly SpiceId[]; sdgs: readonly SdgId[]; stories: Story[] }

const place = new Map(world.countries.map((c) => [c.name, c]));
const examples: Camp[] = EXAMPLES.map((e) => ({
  id: e.id, name: e.name, country: e.country, emblem: e.emblem, lat: place.get(e.country)?.lat ?? 0, lon: place.get(e.country)?.lon ?? 0, example: true, spices: e.story.spices, sdgs: e.story.sdgs,
  stories: [{ ...e.story, id: `${e.id}-story`, camp: e.id, from: `${e.name}, ${e.country}`, example: true }],
}));

export function WorldPage({ patrols, mine, canPlan }: { patrols: Real[]; mine: string | null; canPlan: boolean }) {
  const { busy, error, run } = useAction();
  const [show, setShow] = useState(patrols.length < 6);
  const [goal, setGoal] = useState<SdgId | null>(null);
  const [dim, setDim] = useState<SpiceId | null>(null);
  const [went, setWent] = useState<WorkedId | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const [found, setFound] = useState<{ answer: string; hits: { id: string; why: string }[]; ai: boolean } | null>(null);
  const camps = useMemo<Camp[]>(() => [
    ...patrols.map((p) => ({ ...p, spices: p.impact.spices, sdgs: p.impact.sdgs, stories: p.activities.map((a) => ({ ...a, camp: p.id, from: `${p.name}, ${p.country}`, spices: a.impact.spices, sdgs: a.impact.sdgs, example: false })) })),
    ...(show ? examples : [])], [patrols, show]);
  const all = camps.flatMap((c) => c.stories);
  const hits = found?.hits.map((h) => ({ s: all.find((x) => x.id === h.id), why: h.why })).filter((h): h is { s: Story; why: string } => Boolean(h.s));
  const fits = (s: Story) => (!goal || s.sdgs.includes(goal)) && (!dim || s.spices.includes(dim)) && (!went || s.result?.worked === went) && (!hits || hits.some((h) => h.s.id === s.id));
  const list = open ? all.filter((s) => s.camp === open) : hits ? hits.map((h) => h.s).filter(fits) : all.filter(fits);
  const lit = new Set(all.filter(fits).map((s) => s.camp));
  const arcs = useMemo(() => {
    const out: [string, string][] = [];
    const g = goal ?? undefined;
    const list = camps.filter((c) => !g || c.sdgs.includes(g));
    for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length && out.length < 18; j++) if (list[i].sdgs.some((s) => (g ? s === g : list[j].sdgs.includes(s))) && (g || (i + j) % 3 === 0)) out.push([list[i].id, list[j].id]);
    return out;
  }, [camps, goal]);
  useScene({
    mode: "globe", seed: "world", mood: "day", focus: open ?? (hits?.[0]?.s.camp ?? null), arcs,
    pins: camps.map((c) => ({ id: c.id, lat: c.lat, lon: c.lon, label: c.name, spices: c.spices, emblem: c.emblem, onPick: () => setOpen((o) => (o === c.id ? null : c.id)), tone: !lit.has(c.id) ? "dim" as const : c.id === mine ? "home" as const : c.example ? "example" as const : undefined })),
  }, [camps, open, found, goal, dim, went, mine]);
  const camp = camps.find((c) => c.id === open);
  const goals = SDGS.filter((g) => all.some((s) => s.sdgs.includes(g.id)));

  return (
    <Panel>
      <header className="top"><div><h1>What patrols have tried</h1><p>{patrols.length === 0 ? (show ? "Example camps for now. Yours could be the first real one" : "No patrol has shared yet") : patrols.length === 1 ? "1 patrol is sharing" : `${patrols.length} patrols are sharing`}</p></div></header>
      <form className="card dream" onSubmit={(e) => { e.preventDefault(); setOpen(null); run(() => act.askMap({ question: q, examples: show ? examples.flatMap((c) => c.stories.map((s) => ({ id: s.id, title: s.title, text: `${s.story} ${s.problem} ${s.outcome}`, place: c.country }))) : [] }), setFound); }}>
        <div className="inline"><label className="sr" htmlFor="ask">Ask the world</label><input id="ask" value={q} onChange={(e) => setQ(e.target.value)} maxLength={300} placeholder="What helps with litter?" /><button className="round go" disabled={busy || q.trim().length < 3} aria-label="Ask"><Orb busy={busy} /></button></div>
        {found ? <><p className="answer" aria-live="polite">{found.answer}</p><button type="button" className="link" onClick={() => { setFound(null); setQ(""); }}>Show everything again</button></>
          : <div className="starters">{["Keeping trees alive", "Heat in the city", "Including everyone"].map((s) => <button type="button" key={s} onClick={() => setQ(s)}>{s}</button>)}</div>}
        <Problem text={error} />
      </form>
      {!camp && all.length > 0 && <div className="filters">
        <div role="group" className="went" aria-label="Filter by how it went">{(["yes", "partly", "no"] as const).map((w) => <button type="button" key={w} className={w} aria-pressed={went === w} onClick={() => setWent(went === w ? null : w)}><Icon name={WORKED[w].icon} size={18} />{WORKED[w].label}</button>)}</div>
        <div role="group" className="strip goals" aria-label="Filter by goal">{goals.map((g) => <button type="button" key={g.id} className="goal" aria-pressed={goal === g.id} style={{ "--c": g.color } as React.CSSProperties} onClick={() => setGoal(goal === g.id ? null : g.id)} ><b>{g.id}</b><span>{g.label}</span></button>)}</div>
        {goal && <p className="fine">Lines on the globe join patrols that work on it.</p>}
        <div role="group" aria-label="Filter by dimension">{SPICES.map((s) => <button type="button" key={s.id} className="chip quiet" aria-pressed={dim === s.id} onClick={() => setDim(dim === s.id ? null : s.id)}><i style={{ background: s.color }} />{s.label}</button>)}</div></div>}
      {camp && <div className="campcard"><span className="crest"><Emblem id={camp.emblem} size={26} /></span><div><h2>{camp.name}</h2><p>{camp.country}{camp.example ? " · Example" : ""}</p></div><button className="round" aria-label="Back to all stories" onClick={() => setOpen(null)}><Icon name="close" size={18} /></button></div>}
      {list.length ? <div className="stories">{list.map((s) => <StoryCard key={s.id} s={s} why={hits?.find((h) => h.s.id === s.id)?.why} canPlan={canPlan} />)}</div>
        : <section className="card"><h2>{all.length ? "Nothing matches" : "The planet is waiting for its first camp"}</h2><p>{all.length ? "Try one filter at a time." : "Share an adventure from your patrol and it lands here for everyone."}</p></section>}
      <label className="check"><input type="checkbox" checked={show} onChange={(e) => { setShow(e.target.checked); setOpen(null); setFound(null); }} /><span>Show example camps. They are made up, to show how this works.</span></label>
      <p className="fine">Patrols report what they tried. These are ideas to adapt, not proof that something works everywhere.</p>
    </Panel>
  );
}

function StoryCard({ s, why, canPlan }: { s: Story; why?: string; canPlan: boolean }) {
  const { busy, error, run } = useAction();
  const [plan, setPlan] = useState<{ title: string; why: string; steps: string[]; question: string } | null>(null);
  const [saved, setSaved] = useState(false);
  const note = findNotes([s.story, s.problem, s.outcome], s.title, 2)[0];
  return (
    <article className="story"><header style={kindStyle(s.kind)}><KindIcon kind={s.kind} size={58} /><div><small>{s.from}{s.example && <em>Example</em>}</small><h3>{s.example ? s.title : <Link href={`/activity/${s.id}`}>{s.title}</Link>}</h3></div></header>
      <div className="story-in">{why && <p className="why">{why}</p>}
        {s.result && <Verdict is={s.result.worked} how={s.result.how} />}{s.problem && <p><b>The problem</b>{s.problem}</p>}<p><b>What they tried</b>{s.story}</p>{s.outcome && <p><b>What happened</b>{s.outcome}</p>}{s.result?.next && <p><b>What they&apos;d try next</b>{s.result.next}</p>}
        {note && <Lens text={`${note.term}: ${note.why}`} />}
        <SpiceTags ids={s.spices} /><Sdgs ids={s.sdgs} small />
        {s.cheers && <Cheers id={s.id} cheers={s.cheers} />}
        {canPlan && !plan && <button className="chip" disabled={busy} onClick={() => run(() => act.adaptStory(s), setPlan)}>{busy ? <Orb busy /> : <Icon name="patrol" size={17} />}{busy ? "Thinking about your place…" : "Make it ours"}</button>}
        {plan && <div className="adapt"><h4>{plan.title}</h4><p>{plan.why}</p><ol>{plan.steps.map((x, i) => <li key={i}>{x}</li>)}</ol>{plan.question && <p className="note"><Orb />{plan.question}</p>}
          {saved ? <Link className="button wide" href="/patrol?tab=ideas">It&apos;s in your plans. Open it</Link> : <button className="button wide" disabled={busy} onClick={() => run(() => act.addPlan({ title: plan.title, kind: s.kind, why: plan.why, steps: plan.steps, sdgs: [...s.sdgs] }), () => { setSaved(true); burst(); })}>Add to our plans</button>}</div>}
        <Problem text={error} /></div></article>
  );
}
