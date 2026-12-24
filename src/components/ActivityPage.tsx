"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import * as act from "@/app/actions";
import { kind, sdg } from "@/lib/catalog";
import type { viewActivity } from "@/lib/service";
import { useScene } from "@/scene/store";
import { Back, niceDate, Problem, Sdgs, SpiceRing, SpiceTags, Verdict } from "./bits";
import { Cheers } from "./Cheers";
import { Emblem, Icon, KindIcon } from "./icons";
import { Face, Mic, Panel, kindStyle } from "./kit";
import { ScienceNotes } from "./ScienceNotes";
import { useAction } from "./use-action";

type Data = Awaited<ReturnType<typeof viewActivity>>;
type Member = Extract<Data, { member: true }>;

export function ActivityPage({ a }: { a: Data }) {
  useScene({ mode: "island", seed: a.patrol.id, mood: a.member && !a.mine.length ? "golden" : "day", focus: a.id, crew: 5, grown: a.impact.spices, pins: [{ id: a.id, zone: kind(a.kind).zone, label: a.title, spices: a.impact.spices, kind: a.kind }] }, [a]);
  return (
    <Panel>
      <Back href={a.member ? (a.adventure ? `/adventure/${a.adventure.id}` : "/patrol") : "/world"}>{a.member ? a.adventure?.title ?? "Patrol" : "World"}</Back>
      <header className="cover" style={kindStyle(a.kind)}><KindIcon kind={a.kind} size={96} /><small><Emblem id={a.patrol.emblem} size={14} /> {a.patrol.name}, {a.patrol.country} · {niceDate(a.date)}</small><h1>{a.title}</h1></header>
      {a.member && <Actions a={a} />}
      {a.result && <section className="card outcome"><Verdict is={a.result.worked} how={a.result.how} />{a.result.saw && <p>{a.result.saw}</p>}{a.result.next && <p><b>Next time: </b>{a.result.next}</p>}{a.member && <Link className="link" href={`/activity/${a.id}/campfire`}>Decide again</Link>}</section>}
      {!a.planned && <ScienceNotes key={a.result?.guess ?? ""} science={a.science} guess={a.result?.guess ?? ""} ask={a.member && !a.result ? a.id : a.member && !a.science.notes.length ? a.id : null} plan={a.member ? { adventureId: a.adventure?.id ?? null } : null} />}
      <section className="prose"><p>{a.story}</p>{a.problem && <><h2>The problem</h2><p>{a.problem}</p></>}{a.outcome && <><h2>What happened</h2><p>{a.outcome}</p></>}<Cheers id={a.id} cheers={a.cheers} /></section>
      <section className="card"><h2>What it touched</h2><SpiceTags ids={a.impact.spices} /><Sdgs ids={a.impact.sdgs} />
        {!a.impact.spices.length && <p>The six dimensions light up as people share what they learned.</p>}
        {a.sdgs.length > 0 && <details><summary>Why these goals?</summary><ul className="whys">{a.sdgs.map((s) => <li key={s.id}><b>{sdg(s.id).label}:</b> “{s.quote}”</li>)}</ul></details>}</section>
      {a.member && <Together a={a} />}
    </Panel>
  );
}

function Actions({ a }: { a: Member }) {
  const open = a.mine.find((r) => r.status === "talking" || r.status === "review");
  const done = a.mine.find((r) => r.status === "private" || r.status === "shared");
  const { busy, run } = useAction();
  const [sent, setSent] = useState(false);
  return (
    <div className="duo">
      <Link className="button big" href={open || !done ? `/activity/${a.id}/reflect` : `/reflection/${done.id}`}>{open ? (open.status === "review" ? "Read my reflection" : "Pick up my reflection") : done ? "Open my reflection" : "What did you do there?"}</Link>
      <Link className="button glassy big" href={`/activity/${a.id}/campfire`}>{a.result ? "Talk it over again" : "Decide by the fire: did it work?"}</Link>
      {a.looked < a.crew && <p className="looked">{a.looked} of {a.crew} looked back. <button className="link" disabled={busy || sent} onClick={() => run(() => act.invite({ activityId: a.id }), () => setSent(true))}>{sent ? "Asked everyone" : a.invited ? "Ask them again" : "Ask everyone"}</button></p>}
    </div>
  );
}

const MEMORY = ["The weather was ", "The funniest part was ", "The hardest part was ", "We nearly forgot ", "Someone helped by ", "I can still hear "];
const NOTE = ["#ffe28a", "#ffb9a3", "#b9ecc8", "#bcd9ff", "#e0c8ff", "#ffc7de"];

function Together({ a }: { a: Member }) {
  const { busy, error, run, router } = useAction();
  const [text, setText] = useState("");
  const box = useRef<HTMLInputElement>(null);
  const [to, setTo] = useState("");
  const [question, setQuestion] = useState("What did you see me doing differently?");
  const free = a.people.filter((p) => !a.asked.some((q) => q.to === p.name));
  const locked = !a.toldOwn && !a.isGuide;
  return (
    <>
      <Problem text={error} />
      <section><h2>Memory wall</h2>
        {locked ? <div className="veiled"><div aria-hidden="true">{NOTE.slice(0, 4).map((c) => <i key={c} style={{ background: c }} />)}</div><p><Icon name="lock" size={20} /><span>{a.hidden ? `Your teammates left ${a.hidden === 1 ? "something" : `${a.hidden} things`} here. ` : ""}Look back on your own first, so their version doesn&apos;t change yours.</span></p></div> : <>
          <p>Little things worth keeping. Tap one to begin.</p>
          <div className="starters">{MEMORY.map((m) => <button type="button" key={m} onClick={() => { setText(m); requestAnimationFrame(() => box.current?.focus()); }}>{m.trim()}…</button>)}</div>
          <form onSubmit={(e) => { e.preventDefault(); run(() => act.addFact({ activityId: a.id, text }), () => { setText(""); router.refresh(); }); }}><div className="inline"><label className="sr" htmlFor="memory">A memory</label><input id="memory" ref={box} value={text} onChange={(e) => setText(e.target.value)} maxLength={240} placeholder="What do you remember?" /><Mic onText={(t) => setText((x) => `${x}${t}`)} /><button className="round go" disabled={busy || text.trim().length < 5} aria-label="Pin it to the wall"><Icon name="plus" /></button></div></form>
          {a.facts.length > 0 && <ul className="wall">{a.facts.map((f, i) => <li key={f.id} style={{ background: NOTE[i % 6], "--tilt": `${((i * 37) % 7) - 3}deg` } as React.CSSProperties}><p>{f.text}</p><small>{f.by}{f.mine && <button className="link" disabled={busy} onClick={() => run(() => act.removeFact(f.id))}>Remove</button>}</small></li>)}</ul>}
        </>}
        {a.others.length > 0 && <><h3>Reflections from teammates</h3><ul className="list">{a.others.map((o) => <li key={o.id}><Link href={`/reflection/${o.id}`}><SpiceRing on={o.spices} size={44}><Face name={o.by} size={28} /></SpiceRing><span><b>{o.title}</b><small>{o.by}</small></span></Link></li>)}</ul></>}
      </section>
      <section className="card" id="ask"><h2>Ask what they noticed</h2>
        {a.asked.length > 0 && <ul className="people">{a.asked.map((q) => <li key={q.id}><Face name={q.to} /><span><b>{q.to}</b><small>{{ asked: "Thinking about it", answered: "Answered you", declined: "Would rather not answer" }[q.status]}</small></span>{q.status === "answered" && <Link className="chip" href="/feedback">Read</Link>}</li>)}</ul>}
        {free.length > 0 ? <form onSubmit={(e) => { e.preventDefault(); run(() => act.askPeer({ activityId: a.id, userId: to, question }), () => { setTo(""); router.refresh(); }); }}>
          <fieldset className="faces"><legend>Who was there with you?</legend>{free.map((p) => <label key={p.id}><input type="radio" name="who" checked={to === p.id} onChange={() => setTo(p.id)} /><span><Face name={p.name} size={52} />{p.name.split(" ")[0]}</span></label>)}</fieldset>
          {to && <><div className="starters">{["What did you see me doing differently?", "When did I help most?", "What should I try next time?"].map((q) => <button type="button" key={q} aria-pressed={q === question} onClick={() => setQuestion(q)}>{q}</button>)}</div>
            <div className="inline"><label className="sr" htmlFor="question">Your question</label><input id="question" value={question} onChange={(e) => setQuestion(e.target.value)} maxLength={240} minLength={5} required /><button className="round go" disabled={busy} aria-label="Ask"><Icon name="send" /></button></div></>}
          <p className="fine">Only you see the answer.</p></form> : a.asked.length === 0 && <p>Once more people join your patrol, you can ask them here.</p>}
      </section>
      {a.canManage && <section className="card"><h2>{a.published ? "On the world map" : "Share it with the world"}</h2>
        <p>Other patrols {a.published ? "can see" : "would see"} the story and what it touched. Names, memories and reflections always stay in your patrol.</p>
        <div className="row"><button className="button" disabled={busy} onClick={() => run(() => act.publishActivity({ activityId: a.id, published: !a.published }))}>{a.published ? "Take it off the map" : "Put it on the map"}</button><button className="link danger" disabled={busy} onClick={() => confirm("Remove this adventure and your own reflection on it?") && run(() => act.removeActivity(a.id), () => router.push("/patrol"))}>Remove</button></div></section>}
    </>
  );
}
