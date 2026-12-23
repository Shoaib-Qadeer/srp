"use client";

import Link from "next/link";
import { useState } from "react";
import * as act from "@/app/actions";
import { SPICES, kind, spice } from "@/lib/catalog";
import type { trail } from "@/lib/service";
import { MOODS } from "@/scene/SceneHost";
import { useScene } from "@/scene/store";
import { niceDate, Problem } from "./bits";
import { Icon, KindIcon } from "./icons";
import { Bloom, Mic, Orb, Panel, kindStyle } from "./kit";
import { PracticeNote } from "./PracticeNote";
import { useAction } from "./use-action";

type Data = Awaited<ReturnType<typeof trail>>;
const BUILT: Record<string, string> = { social: "Gathering table", physical: "Climbing tower", intellectual: "Observatory", character: "Lighthouse", emotional: "Garden", spiritual: "Standing stones" };
const where = (s: Data["stops"][number]) => (s.status === "talking" || s.status === "review" ? `/activity/${s.activityId}/reflect` : `/reflection/${s.id}`);

export function TrailView({ seed, name, data }: { seed: string; name: string; data: Data }) {
  const { busy, error, run } = useAction();
  const grown = data.spices.filter((s) => s.count).map((s) => s.id);
  useScene({
    mode: "island", seed, mood: data.mood, trail: true, crew: 3, grown,
    pins: data.stops.map((s) => ({ id: s.id, zone: kind(s.kind).zone, label: s.title, spices: s.spices, kind: s.kind, href: where(s), tone: s.status === "talking" || s.status === "review" ? "open" : undefined })),
  }, [data, seed]);
  const open = data.open[0];
  const next = open ? { href: `/activity/${open.activityId}/reflect`, top: "Pick up where you stopped", title: open.title, kind: open.kind }
    : data.waiting[0] ? { href: `/activity/${data.waiting[0].id}/reflect`, top: "Ready to look back on", title: data.waiting[0].title, kind: data.waiting[0].kind }
      : { href: data.patrol ? "/patrol?add=1" : "/welcome", top: data.stops.length ? "Every reflection is done" : "Your trail starts here", title: data.patrol ? "Add your next adventure" : "Find a patrol", kind: "camp" };

  return (
    <Panel>
      <header className="top"><div><h1>Hi {name.split(" ")[0]}</h1><p>{MOODS.find((m) => m.id === data.mood)!.about}</p></div></header>
      {data.practice && <PracticeNote waiting={data.waitingToJoin} />}
      <Link className="hero" href={next.href} style={kindStyle(next.kind)}><span className="hero-icon"><KindIcon kind={next.kind} size={44} /></span><span><small>{next.top}</small><b>{next.title}</b></span><Icon name="send" size={24} /></Link>
      {data.waiting.length > (open ? 0 : 1) && <div className="strip">{data.waiting.slice(open ? 0 : 1).map((w) => <Link key={w.id} href={`/activity/${w.id}/reflect`} className="mini"><span style={kindStyle(w.kind)}><KindIcon kind={w.kind} size={20} /></span>{w.title}</Link>)}</div>}
      {(data.inbox > 0 || data.news > 0) && <Link className="ping" href="/feedback"><Icon name="heart" /><span>{data.news > 0 ? "Someone noticed something about you" : "Someone would like to know what you noticed"}</span><Icon name="send" size={18} /></Link>}
      {data.due.map((d) => (
        <section className="card" key={d.id}><h2>Did it happen?</h2><p>A month ago you planned: <b>{d.nextIf ? `If ${d.nextIf}, ` : ""}{d.nextThen}</b></p>
          <div className="row">{([["yes", "Yes"], ["partly", "Partly"], ["not_yet", "Not yet"]] as const).map(([v, l]) => <button key={v} className="chip" disabled={busy} onClick={() => run(() => act.answerCheckIn({ reflectionId: d.id, answer: v }))}>{l}</button>)}</div></section>
      ))}
      <Problem text={error} />
      <SparkCard spark={data.spark} past={data.sparks} />
      <section className="card">
        <h2>What grew on your island</h2>
        <div className="grow"><Bloom counts={data.spices} />
          <ul>{SPICES.map((s) => { const n = data.spices.find((x) => x.id === s.id)!.count; return <li key={s.id} className={n ? "" : "off"}><i style={{ background: s.color }} /><span><b>{BUILT[s.id]}</b><small>{n ? `${s.label}, in ${n} of ${data.done}` : s.about}</small></span></li>; })}</ul></div>
        <p className="fine">Each one appears when your own words first show that dimension. It is a record, not a score.</p>
      </section>
      {data.done > 0 && <Insight />}
      {data.skills.length > 0 && (
        <section><h2>In your own words</h2>
          <div className="strip tall">{data.skills.map((s) => <article key={s.id} className="quote" style={{ "--c": spice(s.spicesOf[0]).color } as React.CSSProperties}><b>{s.label}</b><blockquote>{s.quotes[0]}</blockquote>{s.quotes.length > 1 && <small>and {s.quotes.length - 1} more</small>}</article>)}</div></section>
      )}
      {data.stops.length > 0 && (
        <section><h2>Every stop</h2>
          <ul className="list">{[...data.stops].reverse().map((s) => <li key={s.id}><Link href={where(s)}><span className="thumb" style={kindStyle(s.kind)}><KindIcon kind={s.kind} size={22} /></span><span><b>{s.title}</b><small>{niceDate(s.date)}</small></span><em className={s.status}>{{ talking: "In progress", review: "Read it", private: "Private", shared: "Shared" }[s.status]}</em></Link></li>)}</ul></section>
      )}
    </Panel>
  );
}

function SparkCard({ spark, past }: { spark: Data["spark"]; past: Data["sparks"] }) {
  const { busy, error, run, router } = useAction();
  const [text, setText] = useState(spark.answer);
  const [edit, setEdit] = useState(!spark.answer);
  return (
    <section className="card spark">
      <small className="tag">One small question for today</small><h2>{spark.question}</h2>
      {edit ? (
        <form onSubmit={(e) => { e.preventDefault(); run(() => act.answerSpark(text), () => { setEdit(false); router.refresh(); }); }}>
          <label className="sr" htmlFor="spark">Your answer</label>
          <div className="inline"><input id="spark" value={text} onChange={(e) => setText(e.target.value)} maxLength={400} placeholder="A few words" /><Mic onText={(t) => setText((x) => `${x} ${t}`.trim())} /><button className="round go" disabled={busy || !text.trim()} aria-label="Save"><Icon name="check" /></button></div>
          <Problem text={error} /></form>
      ) : <p className="said">{text} <button className="link" onClick={() => setEdit(true)}>Change</button></p>}
      {past.length > 0 && <details><summary>Earlier answers</summary>{past.map((p) => <p key={p.day}><small>{p.question}</small>{p.answer}</p>)}</details>}
      <p className="fine">Only you can see this.</p>
    </section>
  );
}

function Insight() {
  const { busy, error, run } = useAction();
  const [seen, setSeen] = useState<{ noticed: string; question: string; ai: boolean } | null>(null);
  return (
    <section className="card insight">
      {seen ? <><p className="noticed-line">{seen.noticed}</p><p><b>{seen.question}</b></p><p className="fine">{seen.ai ? "AI read your reflections for this. It can be wrong about you." : "Counted from your own reflections."}</p></>
        : <button className="ask-orb" disabled={busy} onClick={() => run(act.trailInsight, setSeen)}><Orb busy={busy} /><span><b>What keeps coming back?</b><small>Look for a thread across your reflections</small></span></button>}
      <Problem text={error} />
    </section>
  );
}
