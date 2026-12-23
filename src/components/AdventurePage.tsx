"use client";

import Link from "next/link";
import { useState } from "react";
import * as act from "@/app/actions";
import { kind } from "@/lib/catalog";
import type { adventureView } from "@/lib/service";
import { useScene } from "@/scene/store";
import { AddActivity, type Plan } from "./AddActivity";
import { Back, niceDate, Problem, Sdgs, SpiceTags, TallyBar, Verdict } from "./bits";
import { Icon, KindIcon } from "./icons";
import { Ideas, Plans } from "./Ideas";
import { Panel, kindStyle } from "./kit";
import { useAction } from "./use-action";

type Data = Awaited<ReturnType<typeof adventureView>>;

export function AdventurePage({ a, adding, today }: { a: Data; adding: boolean; today: string }) {
  const { busy, error, run, router } = useAction();
  const [add, setAdd] = useState<{ plan?: Plan } | null>(adding ? {} : null);
  const [ideas, setIdeas] = useState(false);
  const [copied, setCopied] = useState(false);
  const [asked, setAsked] = useState(false);
  useScene({ mode: "island", seed: a.seed, mood: "golden", crew: a.crew + 1, grown: a.impact.spices, pins: a.activities.map((x) => ({ id: x.id, zone: kind(x.kind).zone, label: x.title, spices: x.spices, kind: x.kind, href: `/activity/${x.id}`, tone: x.reflected ? undefined : ("open" as const) })) }, [a]);
  const waiting = a.activities.some((x) => x.looked < a.crew);
  return (
    <Panel>
      <Back href="/patrol">Patrol</Back>
      <header className="cover" style={kindStyle(a.activities[0]?.kind ?? "camp")}><KindIcon kind={a.activities[0]?.kind ?? "camp"} size={96} /><small>Adventure · {niceDate(a.date)}</small><h1>{a.title}</h1></header>
      <button className="button big wide lead-action" onClick={() => setAdd({})}><Icon name="plus" />Add an activity</button>
      <Problem text={error} />
      {a.activities.length ? <section><h2>What we did</h2><ul className="list">{a.activities.map((x) => <li key={x.id}><Link href={`/activity/${x.id}`}><span className="thumb" style={kindStyle(x.kind)}><KindIcon kind={x.kind} size={22} /></span><span><b>{x.title}</b><small>{x.looked} of {a.crew} looked back</small></span>{x.worked ? <Verdict is={x.worked} /> : <em>Not decided yet</em>}</Link></li>)}</ul>
        {waiting && <button className="button glassy wide" disabled={busy || asked} onClick={() => run(() => act.invite({ adventureId: a.id }), () => setAsked(true))}><Icon name="flame" />{asked ? "Everyone will see it on their trail" : "Ask everyone to look back"}</button>}</section>
        : <section className="card"><h2>What happened there?</h2><p>Add one thing you did. “It was too hot, so we painted the roof white” is enough.</p></section>}
      {a.activities.length > 0 && <section className="card"><h2>What this adventure changed</h2><TallyBar t={a.tally} /><Sdgs ids={a.impact.sdgs} /><SpiceTags ids={a.impact.spices} />{!a.impact.spices.length && <p>Look back on it to see what changed in you.</p>}</section>}
      <Plans plans={a.plans} did={(p) => setAdd({ plan: { ...p, adventureId: a.id } })} />
      {ideas ? <Ideas ai={a.ai} adventureId={a.id} /> : <button className="tell" onClick={() => setIdeas(true)}><span className="way-icon"><Icon name="target" size={28} /></span><span><b>Need an idea?</b><small>Activities that fit a global goal</small></span></button>}
      {a.code && <section className="card invite"><h2>Bring your Scouts in</h2><button className="code" onClick={() => navigator.clipboard.writeText(a.code!).then(() => setCopied(true), () => {})}>{a.code}<small>{copied ? "Copied" : "Tap to copy the code"}</small></button></section>}
      {a.activities.length + a.plans.length === 0 && <p><button className="link danger" disabled={busy} onClick={() => run(() => act.removeAdventure(a.id), () => router.push("/patrol"))}>Remove this adventure</button></p>}
      {add && <AddActivity today={today} plan={add.plan} ai={a.ai} adventureId={a.id} close={() => { setAdd(null); if (adding) router.replace(`/adventure/${a.id}`); }} />}
    </Panel>
  );
}
