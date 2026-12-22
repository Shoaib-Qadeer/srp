"use client";

import Link from "next/link";
import { useState } from "react";
import * as act from "@/app/actions";
import { kind, sdg } from "@/lib/catalog";
import type { viewActivity } from "@/lib/service";
import { Back, niceDate, Problem, Sdgs, SpiceRing, SpiceTags } from "./bits";
import { Emblem, Icon, KindIcon } from "./icons";
import { useAction } from "./use-action";

type Data = Awaited<ReturnType<typeof viewActivity>>;
type Member = Extract<Data, { member: true }>;

export function ActivityPage({ a }: { a: Data }) {
  return (
    <main className="page">
      <Back href={a.member ? "/patrol" : "/world"}>{a.member ? "Patrol map" : "World map"}</Back>
      <header className="act-head"><SpiceRing on={a.impact.spices} size={84}><KindIcon kind={a.kind} size={34} /></SpiceRing>
        <div><h1>{a.title}</h1><p><span className="tiny"><Emblem id={a.patrol.emblem} size={16} /></span> {a.patrol.name}, {a.patrol.country} · {kind(a.kind).label} · {niceDate(a.date)}</p></div></header>
      {a.member && <Actions a={a} />}
      <section className="prose"><p>{a.story}</p>
        {a.problem && <><h2>The problem</h2><p>{a.problem}</p></>}{a.outcome && <><h2>What happened</h2><p>{a.outcome}</p></>}</section>
      <section><h2>What it touched</h2>
        <SpiceTags ids={a.impact.spices} /><Sdgs ids={a.impact.sdgs} />
        {!a.impact.spices.length && <p>The six dimensions light up when people share what they learned.</p>}
        {a.sdgs.length > 0 && <details><summary>Why these goals?</summary><ul className="why">{a.sdgs.map((s) => <li key={s.id}><b>{sdg(s.id).label}:</b> “{s.quote}”</li>)}</ul></details>}
      </section>
      {a.member && <Together a={a} />}
    </main>
  );
}

function Actions({ a }: { a: Member }) {
  const open = a.mine.find((r) => r.status === "talking" || r.status === "review");
  const done = a.mine.find((r) => r.status === "private" || r.status === "shared");
  return (
    <div className="row main-actions">
      {open ? <Link className="button big" href={`/activity/${a.id}/reflect`}>{open.status === "review" ? "Read my reflection" : "Continue looking back"}</Link>
        : done ? <Link className="button big" href={`/reflection/${done.id}`}>Open my reflection</Link>
          : <Link className="button big" href={`/activity/${a.id}/reflect`}>Look back on this</Link>}
      <Link className="button quiet big" href={`/activity/${a.id}/campfire`}>Talk it over together</Link>
    </div>
  );
}

function Together({ a }: { a: Member }) {
  const { busy, error, run, router } = useAction();
  const [fact, setFact] = useState("");
  const [to, setTo] = useState("");
  const [question, setQuestion] = useState("What did you see me doing differently?");
  const free = a.people.filter((p) => !a.asked.some((q) => q.to === p.name));
  return (
    <>
      <Problem text={error} />
      <section><h2>What we remember</h2>
        {!a.toldOwn && !a.isGuide ? (
          <p className="locked"><Icon name="lock" size={18} />{a.hidden ? `Others have shared ${a.hidden === 1 ? "something" : `${a.hidden} things`} about this. ` : ""}Tell your own story first, so theirs doesn&apos;t change what you remember.</p>
        ) : (
          <>
            {a.facts.length > 0 && <ul className="facts">{a.facts.map((f) => <li key={f.id}><span>{f.text}</span><small>{f.by}{f.mine && <button className="link" disabled={busy} onClick={() => run(() => act.removeFact(f.id))}>Remove</button>}</small></li>)}</ul>}
            <form className="row" onSubmit={(e) => { e.preventDefault(); run(() => act.addFact({ activityId: a.id, text: fact }), () => { setFact(""); router.refresh(); }); }}>
              <label className="sr" htmlFor="fact">Add a fact</label><input id="fact" value={fact} onChange={(e) => setFact(e.target.value)} maxLength={240} placeholder="It rained after lunch" /><button className="button" disabled={busy || fact.trim().length < 5}>Share a fact</button>
            </form>
            <p className="fine">Simple facts only. They help the next person get better questions.</p>
          </>
        )}
        {a.others.length > 0 && <><h3>Shared reflections</h3><ul className="list">{a.others.map((o) => <li key={o.id}><Link href={`/reflection/${o.id}`}><SpiceRing on={o.spices} size={36} /><span><b>{o.title}</b><small>{o.by}</small></span></Link></li>)}</ul></>}
      </section>
      <section><h2>Ask what others noticed</h2>
        {a.asked.length > 0 && <ul className="people">{a.asked.map((q) => <li key={q.id}><span><b>{q.to}</b><small>{{ asked: "Waiting for an answer", answered: "Answered", declined: "Would rather not answer" }[q.status]}</small></span>{q.status === "answered" && <Link className="chip" href="/feedback">Read</Link>}</li>)}</ul>}
        {free.length ? (
          <form onSubmit={(e) => { e.preventDefault(); run(() => act.askPeer({ activityId: a.id, userId: to, question }), () => { setTo(""); router.refresh(); }); }}>
            <label className="field"><span>Who was there?</span><select value={to} onChange={(e) => setTo(e.target.value)} required><option value="">Choose someone</option>{free.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
            <label className="field"><span>Your question</span><input value={question} onChange={(e) => setQuestion(e.target.value)} maxLength={240} minLength={5} required /></label>
            <button className="button" disabled={busy || !to}>Ask</button><p className="fine">Only you will see the answer. A conversation in person is even better.</p>
          </form>
        ) : a.asked.length === 0 && <p>Once more people join your patrol, you can ask them here.</p>}
      </section>
      {a.canManage && (
        <section className="manage"><h2>Share with other patrols</h2>
          <p>{a.published ? "Everyone on the platform can see the title, the description and what it touched. Names, facts and reflections stay in your patrol." : "Put the title, the description and what it touched on the world map. Names, facts and reflections stay in your patrol."}</p>
          <p className="row"><button className="button" disabled={busy} onClick={() => run(() => act.publishActivity({ activityId: a.id, published: !a.published }))}>{a.published ? "Take off the world map" : "Put on the world map"}</button>
            <button className="link danger" disabled={busy} onClick={() => confirm("Remove this activity and your own reflection on it?") && run(() => act.removeActivity(a.id), () => router.push("/patrol"))}>Remove activity</button></p>
        </section>
      )}
    </>
  );
}
