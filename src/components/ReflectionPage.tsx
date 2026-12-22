"use client";

import Link from "next/link";
import { useState } from "react";
import * as act from "@/app/actions";
import type { viewReflection } from "@/lib/service";
import { Back, niceDate, Problem, Sdgs, SpiceRing } from "./bits";
import { FinalForm, Skills } from "./FinalForm";
import { Icon, KindIcon } from "./icons";
import { useAction } from "./use-action";

export function ReflectionPage({ r }: { r: Awaited<ReturnType<typeof viewReflection>> }) {
  const { busy, error, run, router } = useAction();
  const [edit, setEdit] = useState(false);
  const [copied, setCopied] = useState(false);
  const f = r.final;
  if (edit) return <main className="page narrow"><h1>Change your reflection</h1><FinalForm id={r.id} final={f} shared={false} withPatrol={r.sharedWithPatrol} ai={false} done={() => setEdit(false)} /></main>;
  return (
    <main className="page narrow">
      <Back href={r.own ? "/trail" : `/activity/${r.activity.id}`}>{r.own ? "My trail" : r.activity.title}</Back>
      <article className="keepsake">
        <header><SpiceRing on={f.spices} size={96}><KindIcon kind={r.activity.kind} size={38} /></SpiceRing><h1>{f.title}</h1><p>{r.own ? "" : `${r.by} · `}<Link href={`/activity/${r.activity.id}`}>{r.activity.title}</Link> · {niceDate(r.activity.date)}</p></header>
        {f.moment && <section><h2>The moment</h2><p>{f.moment}</p></section>}
        {f.growth && <section><h2>What changed</h2><p>{f.growth}</p></section>}
        {f.meaning && <section><h2>What it meant</h2><p>{f.meaning}</p></section>}
        <section><h2>Shown in action</h2><Skills final={f} /></section>
        {f.outside && <section className="outside"><h2>In words anyone would understand</h2><p>{f.outside}</p>
          {r.own && <button className="chip" onClick={() => navigator.clipboard.writeText(f.outside).then(() => setCopied(true), () => setCopied(false))}>{copied ? "Copied" : "Copy"}</button>}</section>}
        {f.nextThen && <section><h2>Next</h2><p>{f.nextIf ? `If ${f.nextIf}, ` : ""}{f.nextThen}</p></section>}
        <Sdgs ids={f.sdgs.map((s) => s.id)} />
      </article>
      {r.own && (
        <section className="manage"><p className="locked"><Icon name={r.status === "private" ? "lock" : "people"} size={18} />{r.status === "private" ? "Only you can see this." : r.sharedWithPatrol ? "Your guide and your patrol can read this." : "Your guide can read this."}</p>
          <p className="row"><button className="button" onClick={() => setEdit(true)}>Change text or sharing</button><Link className="button quiet" href={`/activity/${r.activity.id}`}>Ask what others noticed</Link></p>
          <p><button className="link danger" disabled={busy} onClick={() => confirm("Delete this reflection and its conversation? This cannot be undone.") && run(() => act.removeReflection(r.id), () => router.push("/trail"))}>Delete this reflection</button></p><Problem text={error} /></section>
      )}
    </main>
  );
}
