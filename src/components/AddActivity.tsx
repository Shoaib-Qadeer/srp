"use client";

import { useEffect, useRef, useState } from "react";
import * as act from "@/app/actions";
import { KINDS } from "@/lib/catalog";
import { Problem } from "./bits";
import { KindIcon } from "./icons";
import { burst, Orb, Sheet, SmartText, kindStyle } from "./kit";
import { useAction } from "./use-action";

export interface Plan { id: string; title: string; kind: string; story: string; adventureId?: string | null }

/** One sentence in, one activity out. Everything else is optional and filled in for them. */
export function AddActivity({ today, plan, ai, close, adventureId, adventures = [] }: { today: string; plan?: Plan; ai: boolean; close: () => void; adventureId?: string; adventures?: { id: string; title: string }[] }) {
  const { busy, error, run, router } = useAction();
  const [said, setSaid] = useState("");
  const [f, setF] = useState<null | { title: string; kind: string; date: string; story: string; problem: string; outcome: string }>(null);
  const [question, setQuestion] = useState("");
  const [trip, setTrip] = useState(adventureId ?? plan?.adventureId ?? adventures[0]?.id ?? "");
  const first = useRef<HTMLTextAreaElement>(null);
  useEffect(() => { first.current?.focus(); }, []);
  const set = (k: keyof NonNullable<typeof f>) => (e: { target: { value: string } }) => setF({ ...f!, [k]: e.target.value });
  if (!f) return (
    <Sheet title={plan ? plan.title : "What did you do?"} close={close}>
      <form onSubmit={(e) => { e.preventDefault(); run(() => act.draftActivity(said), (d) => { setF({ title: plan?.title ?? d.title, kind: plan?.kind ?? d.kind, date: today, story: d.story, problem: d.problem, outcome: d.outcome }); setQuestion(d.question); }); }}>
        <SmartText field="activity" label={plan ? "How did it go?" : "Tell it the way you'd tell a friend"} value={said} onChange={setSaid} ai={ai} rows={5} max={2000} inputRef={first} placeholder="It was too hot in the hut, so we painted the roof white…" context={plan ? `Planned: ${plan.title}. ${plan.story}` : ""} />
        <Problem text={error} /><button className="button big wide" disabled={busy || said.trim().length < 20}>{busy ? <><Orb busy />Sorting it out…</> : "Next"}</button>
        <p className="fine">Please leave out names and exact places.</p>
      </form>
    </Sheet>
  );
  return (
    <Sheet title="Does this look right?" close={close}>
      <form onSubmit={(e) => { e.preventDefault(); run(() => act.addActivity({ ...f, planId: plan?.id, adventureId: trip || null }), (id) => { burst(); router.push(`/activity/${id}`); }); }}>
        <label className="field"><span>Name</span><input value={f.title} onChange={set("title")} maxLength={90} minLength={3} required /></label>
        <label className="field"><span>What we did</span><textarea rows={3} value={f.story} onChange={set("story")} minLength={20} maxLength={2000} required /></label>
        {question && <p className="note"><Orb />{question}</p>}
        {!adventureId && adventures.length > 0 && <label className="field"><span>Part of</span><select value={trip} onChange={(e) => setTrip(e.target.value)}>{adventures.map((a) => <option key={a.id} value={a.id}>{a.title}</option>)}<option value="">No adventure</option></select></label>}
        <details className="more"><summary>Date, kind and more</summary>
          <label className="field"><span>When</span><input type="date" value={f.date} max={today} onChange={set("date")} required /></label>
          <fieldset className="kinds"><legend className="sr">Kind</legend>{KINDS.map((k) => <label key={k.id}><input type="radio" name="kind" checked={f.kind === k.id} onChange={() => setF({ ...f, kind: k.id })} /><span><i style={kindStyle(k.id)}><KindIcon kind={k.id} size={22} /></i>{k.label}</span></label>)}</fieldset>
          <label className="field"><span>The problem we worked on</span><textarea rows={2} value={f.problem} onChange={set("problem")} maxLength={800} /></label>
          <label className="field"><span>What happened</span><textarea rows={2} value={f.outcome} onChange={set("outcome")} maxLength={1200} /></label></details>
        <Problem text={error} /><button className="button big wide" disabled={busy}>{busy ? "Adding it…" : "Add this activity"}</button>
      </form>
    </Sheet>
  );
}
