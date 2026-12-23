"use client";

import { useState } from "react";
import * as act from "@/app/actions";
import { sdg, skillById } from "@/lib/catalog";
import type { FinalReflection } from "@/lib/types";
import { Problem, SpiceTags } from "./bits";
import { burst } from "./kit";
import { useAction } from "./use-action";

const FIELDS = [
  ["moment", "The moment", 4], ["growth", "What changed", 3], ["meaning", "What it meant, and what others noticed", 3], ["outside", "In words anyone would understand", 3],
] as const;

export function Skills({ final }: { final: FinalReflection }) {
  if (!final.skills.length) return <p>No skill is listed, because the conversation didn&apos;t include a clear action of yours. That&apos;s fine: the moment still counts.</p>;
  return <><ul className="evidence">{final.skills.map((s) => <li key={s.id}><b>{skillById(s.id)?.label}</b><small>{skillById(s.id)?.means}</small><blockquote>{s.quote}</blockquote></li>)}</ul><SpiceTags ids={final.spices} /></>;
}

export function FinalForm({ id, final, shared, withPatrol, ai, done }: { id: string; final: FinalReflection; shared: boolean; withPatrol: boolean; ai: boolean; done?: () => void }) {
  const { busy, error, run, router } = useAction();
  const [f, setF] = useState(final);
  const [patrol, setPatrol] = useState(withPatrol);
  const save = (share: boolean) => run(
    () => act.saveFinal({ reflectionId: id, share, withPatrol: patrol, title: f.title, moment: f.moment, growth: f.growth, meaning: f.meaning, outside: f.outside, nextIf: f.nextIf, nextThen: f.nextThen }),
    () => { if (share) burst(); done?.(); router.push(`/reflection/${id}`); router.refresh(); },
  );
  return (
    <form className="final" onSubmit={(e) => { e.preventDefault(); save(true); }}>
      <label className="field"><span>Title</span><input value={f.title} maxLength={140} required onChange={(e) => setF({ ...f, title: e.target.value })} /></label>
      {FIELDS.map(([k, label, rows]) => <label className="field" key={k}><span>{label}</span><textarea rows={rows} maxLength={1500} value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} /></label>)}
      <fieldset className="plan"><legend>One small next step</legend>
        <label className="field"><span>If</span><input value={f.nextIf} maxLength={300} placeholder="we get lost again" onChange={(e) => setF({ ...f, nextIf: e.target.value })} /></label>
        <label className="field"><span>Then</span><input value={f.nextThen} maxLength={300} placeholder="I will check the map first" onChange={(e) => setF({ ...f, nextThen: e.target.value })} /></label>
        <p className="fine">Optional. If you write one, you&apos;ll be asked about it in a month.</p></fieldset>
      <section><h2>What you showed</h2><Skills final={final} />{final.sdgs.length > 0 && <p className="fine">Goals touched: {final.sdgs.map((s) => sdg(s.id).label).join(", ")}</p>}</section>
      {ai && <p className="fine">AI wrote the first version from your answers. It can make mistakes, so please check it.</p>}
      <label className="check"><input type="checkbox" checked={patrol} onChange={(e) => setPatrol(e.target.checked)} /><span>Let my patrol read this too</span></label>
      <Problem text={error} />
      <button className="button big wide" disabled={busy}>{shared ? "Share with my patrol leader" : "Save and share with my patrol leader"}</button>
      <button type="button" className="button glassy wide" disabled={busy} onClick={() => save(false)}>Keep it private</button>
      <p className="fine">The conversation itself is never shared, whichever you choose.</p>
    </form>
  );
}
