"use client";

import Link from "next/link";
import { useState } from "react";
import * as act from "@/app/actions";
import type { viewReflection } from "@/lib/service";
import { useScene } from "@/scene/store";
import { Back, niceDate, Problem, Sdgs, SpiceRing } from "./bits";
import { FinalForm, Skills } from "./FinalForm";
import { Icon, KindIcon } from "./icons";
import { Orb, Panel } from "./kit";
import { useAction } from "./use-action";

const USES = [["cv", "CV"], ["interview", "Interview"], ["application", "Application"], ["profile", "Profile"]] as const;

export function ReflectionPage({ r }: { r: Awaited<ReturnType<typeof viewReflection>> }) {
  const { busy, error, run, router } = useAction();
  const [edit, setEdit] = useState(false);
  const f = r.final;
  useScene({ mode: "island", seed: r.activity.id, mood: "aurora", crew: 3, grown: f.spices, pins: [] }, [r.id]);
  if (edit) return <Panel size="wide"><h1>Change your reflection</h1><FinalForm id={r.id} final={f} shared={false} withPatrol={r.sharedWithPatrol} ai={false} done={() => setEdit(false)} /></Panel>;
  return (
    <Panel size="wide">
      <Back href={r.own ? "/trail" : `/activity/${r.activity.id}`}>{r.own ? "My trail" : r.activity.title}</Back>
      <article className="keepsake">
        <header><SpiceRing on={f.spices} size={104}><KindIcon kind={r.activity.kind} size={42} /></SpiceRing><h1>{f.title}</h1><p>{r.own ? "" : `${r.by} · `}<Link href={`/activity/${r.activity.id}`}>{r.activity.title}</Link> · {niceDate(r.activity.date)}</p></header>
        {f.moment && <section><h2>The moment</h2><p>{f.moment}</p></section>}
        {f.growth && <section><h2>What changed</h2><p>{f.growth}</p></section>}
        {f.meaning && <section><h2>What it meant</h2><p>{f.meaning}</p></section>}
        <section><h2>Shown in action</h2><Skills final={f} /></section>
        {f.outside && <section className="outside"><h2>In words anyone would understand</h2><p>{f.outside}</p></section>}
        {r.science && r.science.notes.length > 0 && <section><h2>The science in it</h2>{r.science.notes.map((n) => <div key={n.id} className="science-line"><Icon name="science" size={22} /><p>{n.term && <><b>{n.term}</b>, {n.means}. </>}{n.why}{r.science!.ai && <small> Written by AI, so check it.</small>}</p></div>)}</section>}
        {f.nextThen && <section><h2>Next</h2><p>{f.nextIf ? `If ${f.nextIf}, ` : ""}{f.nextThen}</p></section>}
        <Sdgs ids={f.sdgs.map((s) => s.id)} />
      </article>
      {r.own && <>
        <Outside id={r.id} />
        <section className="card"><p className="with"><Icon name={r.status === "private" ? "lock" : "people"} size={20} /><span>{r.status === "private" ? "Only you can see this." : r.sharedWithPatrol ? "Your patrol leader and your patrol can read this." : "Your patrol leader can read this."}</span></p>
          <div className="row"><button className="button" onClick={() => setEdit(true)}>Change text or sharing</button><Link className="button glassy" href={`/activity/${r.activity.id}`}>Ask what others noticed</Link></div>
          <p><button className="link danger" disabled={busy} onClick={() => confirm("Delete this reflection and its conversation? This cannot be undone.") && run(() => act.removeReflection(r.id), () => router.push("/trail"))}>Delete this reflection</button></p><Problem text={error} /></section></>}
    </Panel>
  );
}

function Outside({ id }: { id: string }) {
  const { busy, error, run } = useAction();
  const [on, setOn] = useState("");
  const [out, setOut] = useState<{ text: string; ai: boolean } | null>(null);
  const [copied, setCopied] = useState(false);
  return (
    <section className="card"><h2>Use it outside Scouting</h2><p>Where would you like to tell this?</p>
      <div className="row">{USES.map(([v, l]) => <button key={v} className="chip" aria-pressed={on === v} disabled={busy} onClick={() => { setOn(v); setCopied(false); run(() => act.outsideWords({ reflectionId: id, format: v }), setOut); }}>{busy && on === v && <Orb busy />}{l}</button>)}</div>
      {out && <div className="made"><p>{out.text}</p><button className="chip" onClick={() => navigator.clipboard.writeText(out.text).then(() => setCopied(true), () => {})}>{copied ? "Copied" : "Copy"}</button><p className="fine">{out.ai ? "AI wrote this from your reflection. Check that every word is true before you use it." : "Put together from your own sentences. Change it until it sounds like you."}</p></div>}
      <Problem text={error} /></section>
  );
}
