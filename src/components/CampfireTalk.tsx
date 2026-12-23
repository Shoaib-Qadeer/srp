"use client";

import Link from "next/link";
import { useState } from "react";
import * as act from "@/app/actions";
import type { viewActivity } from "@/lib/service";
import { useScene } from "@/scene/store";
import { Problem, Verdict, WORKED, type WorkedId } from "./bits";
import { Icon } from "./icons";
import { burst, Mic, Panel } from "./kit";
import { ScienceNotes } from "./ScienceNotes";
import { useAction } from "./use-action";

type A = Extract<Awaited<ReturnType<typeof viewActivity>>, { member: true }>;
const TALK = [
  { q: "What happened?", hint: "Go around the circle. Each person names one moment." },
  { q: "Who did something that helped?", hint: "Speak to the person, not about them: “When you…, it meant that…”" },
];
const STEPS = 5;

/** One phone in the middle. Two questions to talk about, then three things to decide together. */
export function Campfire({ a }: { a: A }) {
  const { busy, error, run } = useAction();
  const [n, setN] = useState(0);
  const [f, setF] = useState({ worked: a.result?.worked ?? ("" as WorkedId | ""), how: a.result?.how ?? ("" as "felt" | "measured" | ""), saw: a.result?.saw ?? "", guess: a.result?.guess ?? "", next: a.result?.next ?? "" });
  const [done, setDone] = useState<NonNullable<A["science"]> | null>(null);
  useScene({ mode: "camp", seed: a.patrol.id, mood: "campfire", crew: Math.min(8, a.crew + 2), grown: [], pins: [] }, [a.patrol.id]);
  if (done && f.worked) return (
    <Panel className="fireside">
      <header className="center-top"><Verdict is={f.worked} how={f.how || "felt"} /><h1>{f.worked === "no" ? "Now you know more" : "Well decided, together"}</h1><p>{f.worked === "yes" ? "Others can build on this." : "What didn't work saves someone else the same try."}</p></header>
      <ScienceNotes science={done} guess={f.guess} plan={{ adventureId: a.adventure?.id ?? null }} />
      {f.next && <section className="card"><h2>Next time</h2><p>{f.next}</p></section>}
      <Link className="button big wide lead-action" href={a.mine.length ? `/activity/${a.id}` : `/activity/${a.id}/reflect`}>{a.mine.length ? "Back to the activity" : "Now my own story"}</Link>
    </Panel>
  );
  const ready = n < 2 || (n === 2 ? Boolean(f.worked) : n === 3 ? Boolean(f.how) : true);
  const save = () => run(() => act.saveResult({ activityId: a.id, ...f }), (s) => { setDone(s); burst(); });
  return (
    <Panel size="center" className="firetalk">
      <Link className="round leave" href={`/activity/${a.id}`} aria-label={`Back to ${a.title}`}><Icon name="close" /></Link>
      <div key={n} className="turn"><p className="fine">{n < 2 ? "Put the phone in the middle and talk" : "Decide together"} · {n + 1} of {STEPS}</p>
        {n < 2 && <><h1>{TALK[n].q}</h1><p>{TALK[n].hint}</p></>}
        {n === 2 && <><h1>Did it work?</h1><p>{a.title}</p><div className="verdicts">{(["yes", "partly", "no"] as const).map((w) => <button key={w} type="button" className={w} aria-pressed={f.worked === w} onClick={() => { setF({ ...f, worked: w }); setN(3); }}><Icon name={WORKED[w].icon} size={34} />{WORKED[w].label}</button>)}</div></>}
        {n === 3 && <><h1>How do you know?</h1><div className="verdicts two">{([["felt", "We felt it", "heart"], ["measured", "We measured it", "target"]] as const).map(([v, l, i]) => <button key={v} type="button" aria-pressed={f.how === v} onClick={() => setF({ ...f, how: v })}><Icon name={i} size={30} />{l}</button>)}</div>
          {f.how && <Line id="saw" label="What did you see?" value={f.saw} set={(saw) => setF({ ...f, saw })} max={600} hint={f.how === "measured" ? "4 degrees cooler at 3 pm" : "The room felt cooler"} />}</>}
        {n === 4 && <><h1>Why do you think so?</h1><p>A guess is fine. You&apos;ll see what science says after.</p><Line id="guess" label="Our guess" value={f.guess} set={(guess) => setF({ ...f, guess })} max={400} hint="White doesn't hold the heat" /><Line id="next" label="What we'd try next" value={f.next} set={(next) => setF({ ...f, next })} max={300} hint="Try it on a cloudy day" /></>}
        <Problem text={error} /></div>
      <div className="row center"><button className="button glassy" disabled={n === 0 || busy} onClick={() => setN(n - 1)}>Back</button>{n < STEPS - 1 ? <button className="button" disabled={!ready} onClick={() => setN(n + 1)}>Next</button> : <button className="button" disabled={busy} onClick={save}>{busy ? "Saving…" : "See why it may be"}</button>}</div>
      {n > 1 && <p className="fine">Your Scout group sees the title and what you decided. Never who said what.</p>}
    </Panel>
  );
}

function Line({ id, label, value, set, max, hint }: { id: string; label: string; value: string; set: (v: string) => void; max: number; hint: string }) {
  return <div className="field line"><label htmlFor={id}>{label}</label><div className="inline"><input id={id} value={value} onChange={(e) => set(e.target.value)} maxLength={max} placeholder={hint} /><Mic onText={(t) => set(`${value} ${t}`.trim().slice(0, max))} /></div></div>;
}
