"use client";

import Link from "next/link";
import { useState } from "react";
import * as act from "@/app/actions";
import { SPICES, kind, spice } from "@/lib/catalog";
import type { trail } from "@/lib/service";
import { MOODS } from "@/scene/SceneHost";
import { useScene } from "@/scene/store";
import { niceDate, Problem, Verdict } from "./bits";
import { Icon, KindIcon } from "./icons";
import { Bloom, Mic, Orb, Panel, Tabs, kindStyle } from "./kit";
import { PracticeNote } from "./PracticeNote";
import { useAction } from "./use-action";

type Data = Awaited<ReturnType<typeof trail>>;
const BUILT: Record<string, string> = { social: "Gathering table", physical: "Climbing tower", intellectual: "Observatory", character: "Lighthouse", emotional: "Garden", spiritual: "Standing stones" };
const where = (s: Data["stops"][number]) => (s.status === "talking" || s.status === "review" ? `/activity/${s.activityId}/reflect` : `/reflection/${s.id}`);

export function TrailView({ seed, name, data }: { seed: string; name: string; data: Data }) {
  const { busy, error, run, router } = useAction();
  const [tab, setTab] = useState<"todo" | "acts" | "skills">("todo");
  const grown = data.spices.filter((s) => s.count).map((s) => s.id);
  useScene({
    mode: "island", seed, mood: data.mood, trail: true, crew: 3, grown,
    pins: data.stops.map((s) => ({ id: s.id, zone: kind(s.kind).zone, label: s.title, spices: s.spices, kind: s.kind, href: where(s), tone: s.status === "talking" || s.status === "review" ? "open" : undefined })),
  }, [data, seed]);
  const open = data.open[0];
  const next = open ? { href: `/activity/${open.activityId}/reflect`, top: "Pick up where you stopped", title: open.title, kind: open.kind }
    : data.waiting[0] ? { href: `/activity/${data.waiting[0].id}/reflect`, top: data.waiting[0].invited ? "Your patrol asks you to look back" : "Ready to look back on", title: data.waiting[0].title, kind: data.waiting[0].kind }
      : { href: data.patrol ? "/patrol?add=1" : "/welcome", top: data.stops.length ? "Every reflection is done" : "Your trail starts here", title: data.patrol ? "Add your next adventure" : "Find a patrol", kind: "camp" };

  return (
    <Panel>
      <header className="top"><div><h1>Hi {name.split(" ")[0]}</h1><p>{MOODS.find((m) => m.id === data.mood)!.about}</p></div></header>
      {data.practice && <PracticeNote waiting={data.waitingToJoin} />}
      <Tabs label="My trail" tabs={[{ id: "todo", label: "To do", count: data.waiting.length + data.open.length }, { id: "acts", label: "Activities" }, { id: "skills", label: "My skills" }]} on={tab} set={setTab} />
      <Problem text={error} />
      {tab === "todo" && <>
        <Link className="hero" href={next.href} style={kindStyle(next.kind)}><span className="hero-icon"><KindIcon kind={next.kind} size={44} /></span><span><small>{next.top}</small><b>{next.title}</b></span><Icon name="send" size={24} /></Link>
        {!open && data.waiting[0] && <p className="not-now"><button className="link" disabled={busy} onClick={() => run(() => act.skipActivity(data.waiting[0].id), () => router.refresh())}>Not this one</button></p>}
        {(data.inbox > 0 || data.news > 0) && <Link className="ping" href="/feedback"><Icon name="heart" /><span>{data.news > 0 ? "Someone noticed something about you" : "Someone would like to know what you noticed"}</span><Icon name="send" size={18} /></Link>}
        {data.due.map((d) => (
          <section className="card" key={d.id}><h2>Did it happen?</h2><p>A month ago you planned: <b>{d.nextIf ? `If ${d.nextIf}, ` : ""}{d.nextThen}</b></p>
            <div className="row">{([["yes", "Yes"], ["partly", "Partly"], ["not_yet", "Not yet"]] as const).map(([v, l]) => <button key={v} className="chip" disabled={busy} onClick={() => run(() => act.answerCheckIn({ reflectionId: d.id, answer: v }))}>{l}</button>)}</div></section>
        ))}
        {data.things.length > 0 && <section><h2>More you can do</h2><div className="things">{data.things.map((t) => <Link key={t.id} href={t.href} className={`thing t-${t.id}`}><Icon name={t.icon} size={26} /><b>{t.title}</b><small>{t.about}</small></Link>)}</div></section>}
        <SparkCard spark={data.spark} past={data.sparks} />
      </>}
      {tab === "acts" && <section>
        {data.record.length ? <><p>Tap one to say what you did there.</p><ul className="list record">{data.record.map((r) => <li key={r.id}><Link href={r.status === "done" ? `/activity/${r.id}` : `/activity/${r.id}/reflect`}><span className="thumb" style={kindStyle(r.kind)}><KindIcon kind={r.kind} size={22} /></span>
          <span><b>{r.title}</b><small>{[r.adventure, niceDate(r.date)].filter(Boolean).join(" · ")}</small>{r.skills.length > 0 && <small className="got">{r.skills.join(", ")}</small>}{r.asked > 0 && <small>{r.answered} of {r.asked} teammates answered</small>}</span>
          <em className={r.status}>{{ new: r.invited ? "Your turn" : "Tell yours", open: "Go on", done: "Done", skipped: "Tell yours" }[r.status]}</em></Link>{r.worked && <Verdict is={r.worked} />}</li>)}</ul></>
          : <p>Nothing here yet. Activities your patrol adds show up in this list.</p>}
        {data.stops.some((s) => !data.record.some((r) => r.id === s.activityId)) && <><h2>From before</h2><ul className="list">{data.stops.filter((s) => !data.record.some((r) => r.id === s.activityId)).map((s) => <li key={s.id}><Link href={where(s)}><span className="thumb" style={kindStyle(s.kind)}><KindIcon kind={s.kind} size={22} /></span><span><b>{s.title}</b><small>{niceDate(s.date)}</small></span></Link></li>)}</ul></>}</section>}
      {tab === "skills" && <>
        {data.skills.length > 0 ? <section><h2>You showed this</h2><p>Each skill comes with your own words as evidence.</p><div className="skills">{data.skills.map((s) => <details key={s.id} style={{ "--c": spice(s.spicesOf[0]).color } as React.CSSProperties}><summary><i />{s.label}<small>{s.quotes.length === 1 ? "once" : `${s.quotes.length} times`}</small></summary><p>{s.means}</p>{s.quotes.map((q, n) => <blockquote key={n}>“{q}”</blockquote>)}</details>)}</div></section>
          : <section className="card"><h2>Your skills will be here</h2><p>Look back on one activity. When you describe something you did, its name appears here, with your words next to it.</p></section>}
        {data.done > 0 && <Insight />}
        <section className="card">
          <h2>What grew on your island</h2>
          <div className="grow"><Bloom counts={data.spices} />
            <ul>{SPICES.map((s) => { const n = data.spices.find((x) => x.id === s.id)!.count; return <li key={s.id} className={n ? "" : "off"}><i style={{ background: s.color }} /><span><b>{BUILT[s.id]}</b><small>{n ? `${s.label}, in ${n} of ${data.done}` : s.about}</small></span></li>; })}</ul></div>
          <p className="fine">A record of what you described, not a score.</p>
        </section>
        {data.stops.some((s) => s.status === "private" || s.status === "shared") && <section><h2>My reflections</h2><p>Open one to turn it into words for a CV or an interview.</p><ul className="list">{[...data.stops].reverse().filter((s) => s.status === "private" || s.status === "shared").map((s) => <li key={s.id}><Link href={where(s)}><span className="thumb" style={kindStyle(s.kind)}><KindIcon kind={s.kind} size={22} /></span><span><b>{s.title}</b><small>{niceDate(s.date)}</small></span><em>{s.status === "shared" ? "Shared" : "Private"}</em></Link></li>)}</ul></section>}
      </>}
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
