"use client";

import { useState } from "react";
import * as act from "@/app/actions";
import { SDGS, type SdgId } from "@/lib/catalog";
import { Problem, Sdgs } from "./bits";
import { KindIcon } from "./icons";
import { Lens } from "./ScienceNotes";
import { Orb, kindStyle } from "./kit";
import { useAction } from "./use-action";

type Idea = { title: string; kind: string; why: string; science: string; steps: string[]; sdgs: SdgId[] };

/** Activities that suit a patrol and a global goal. */
export function Ideas({ ai, adventureId = null }: { ai: boolean; adventureId?: string | null }) {
  const { busy, error, run, router } = useAction();
  const [wish, setWish] = useState("");
  const [goal, setGoal] = useState<SdgId | null>(null);
  const [list, setList] = useState<Idea[] | null>(null);
  const [byAi, setByAi] = useState(false);
  const [taken, setTaken] = useState<string[]>([]);
  const ask = (w: string, g: SdgId | null) => { setWish(w); setGoal(g); run(() => act.ideas(w, g), (d) => { setList(d.ideas); setByAi(d.ai); setTaken([]); }); };
  return (
    <section className="card dream"><h2>What could we do next?</h2>
      <p>Pick a global goal you care about.</p>
      <div className="strip goals">{SDGS.map((g) => <button type="button" key={g.id} className="goal" disabled={busy} aria-pressed={goal === g.id} style={{ "--c": g.color } as React.CSSProperties} onClick={() => ask(wish, goal === g.id ? null : g.id)}><b>{g.id}</b><span>{g.label}</span></button>)}</div>
      <form onSubmit={(e) => { e.preventDefault(); ask(wish, goal); }}><div className="inline"><label className="sr" htmlFor="wish">Anything else you wish for?</label><input id="wish" value={wish} onChange={(e) => setWish(e.target.value)} maxLength={300} placeholder="Half a day, with water" /><button className="round go" disabled={busy} aria-label="Find ideas"><Orb busy={busy} /></button></div></form>
      <Problem text={error} />
      {list?.length === 0 && <p>No idea fits both. Clear the text, or try another goal.</p>}
      {list?.map((i, n) => (
        <article key={i.title} className="idea" style={{ animationDelay: `${n * 90}ms` }}><span className="thumb" style={kindStyle(i.kind)}><KindIcon kind={i.kind} size={24} /></span><div><h3>{i.title}</h3><p>{i.why}</p><Lens text={i.science} /><Sdgs ids={i.sdgs} small />
          <button className="chip" disabled={busy || taken.includes(i.title)} onClick={() => run(() => act.addPlan({ ...i, adventureId }), () => { setTaken([...taken, i.title]); router.refresh(); })}>{taken.includes(i.title) ? "Planned" : "Plan this"}</button></div></article>))}
      {list && list.length > 0 && <p className="fine">{ai && byAi ? "AI ideas can miss local rules or risks. " : ""}Check safety and local rules together.</p>}
      <p className="fine">World Scouting also has <a href="https://sdgs.scout.org" target="_blank" rel="noreferrer">activities and badges for these goals</a>.</p>
    </section>
  );
}

export interface PlanItem { id: string; title: string; kind: string; story: string; steps: string[]; aims: SdgId[]; lens: string; mine: boolean }
export function Plans({ plans, did }: { plans: PlanItem[]; did: (p: PlanItem) => void }) {
  const { busy, error, run } = useAction();
  if (!plans.length) return null;
  return <section><h2>Planned</h2><Problem text={error} />{plans.map((p) => (
    <article className="plan-card" key={p.id}><span className="thumb" style={kindStyle(p.kind)}><KindIcon kind={p.kind} size={24} /></span><div><h3>{p.title}</h3>{p.story && <p>{p.story}</p>}<Lens text={p.lens} />{p.steps.length > 0 && <ol>{p.steps.map((s, n) => <li key={n}>{s}</li>)}</ol>}<Sdgs ids={p.aims} />
      <div className="row"><button className="button small" onClick={() => did(p)}>We did it</button>{p.mine && <button className="link" disabled={busy} onClick={() => run(() => act.removeActivity(p.id))}>Drop this plan</button>}</div></div></article>))}</section>;
}
