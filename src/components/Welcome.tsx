"use client";

import { signOut } from "next-auth/react";
import { useState } from "react";
import * as act from "@/app/actions";
import { EMBLEMS } from "@/lib/catalog";
import { useScene } from "@/scene/store";
import { Problem } from "./bits";
import { GroupFields, type GroupName } from "./GroupFields";
import { Emblem, Icon } from "./icons";
import { Panel } from "./kit";
import { useAction } from "./use-action";

interface Props { name: string; adult: boolean; request: { patrol: string; mine: boolean } | null; notice: string; approval: boolean; groups: GroupName[]; countries: string[] }
type Way = "" | "code" | "lead";

export function Welcome(p: Props) {
  const { busy, error, setError, run, router } = useAction();
  const [name, setName] = useState(p.name);
  const [adult, setAdult] = useState(false);
  const [way, setWay] = useState<Way>("");
  const [code, setCode] = useState("");
  const [patrol, setPatrol] = useState({ name: "", country: "", city: "", group: "", note: "", emblem: EMBLEMS[0] as string });
  useScene({ mode: "island", seed: "welcome", mood: p.adult ? "golden" : "dawn", crew: 6, grown: ["character", "social"], pins: [], trail: false }, [p.adult]);
  const go = (w: Way) => { setError(""); setWay(way === w ? "" : w); };

  if (!p.adult) return (
    <Panel size="wide">
      <form onSubmit={(e) => { e.preventDefault(); run(() => act.confirmAdult({ name, adult })); }}>
        <h1>Before you set off</h1>
        <label className="field"><span>What should your patrol call you?</span><input value={name} onChange={(e) => setName(e.target.value)} maxLength={60} required /></label>
        <ul className="promises">
          <li><Icon name="lock" /><p><b>Your conversation stays yours.</b> Your patrol leader only gets the final reflection, after you have read it.</p></li>
          <li><Icon name="heart" /><p><b>Nothing scores you.</b> A skill appears only when you described something you did.</p></li>
          <li><Icon name="world" /><p><b>You can leave with everything.</b> Download or delete your data at any time.</p></li>
        </ul>
        <label className="check"><input type="checkbox" checked={adult} onChange={(e) => setAdult(e.target.checked)} /><span>I am 18 or over. When AI helps me, what I type is sent to Google&apos;s Gemini, even before I press send.</span></label>
        <Problem text={error} /><button className="button big wide" disabled={busy || !adult || !name.trim()}>Set off</button>
      </form>
    </Panel>
  );
  return (
    <Panel size="wide">
      <h1>Where would you like to start?</h1>
      {p.request && <div className="note stack"><p><b>{p.request.mine ? `${p.request.patrol} is waiting for approval.` : `${p.request.patrol} has your request.`}</b> You can try everything in a practice patrol until then.</p><button className="link" disabled={busy} onClick={() => confirm(p.request!.mine ? "Take back the sign-up for this patrol?" : "Take back your request?") && run(act.cancelJoin)}>Cancel</button></div>}
      {!p.request && p.notice && <p className="note">{p.notice}</p>}
      <Problem text={error} />
      {!p.request && <>
        <button className="way try" aria-expanded={way === "code"} onClick={() => go("code")}><span className="way-icon"><Icon name="people" size={26} /></span><span><b>I have a code</b><small>Join your patrol straight away</small></span></button>
        {way === "code" && <form className="way-in" onSubmit={(e) => { e.preventDefault(); run(() => act.joinPatrol(code), () => router.push("/trail")); }}><label className="field"><span>Code from your patrol</span><input className="code" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} maxLength={12} autoCapitalize="characters" autoComplete="off" autoFocus required /></label><button className="button wide" disabled={busy || !code.trim()}>Join</button></form>}
        <button className="way" aria-expanded={way === "lead"} onClick={() => go("lead")}><span className="way-icon"><Icon name="patrol" size={26} /></span><span><b>Sign up my patrol</b><small>{p.approval ? "We check it first, then you get your code" : "You get a code for your Scouts"}</small></span></button>
        {way === "lead" && <form className="way-in" onSubmit={(e) => { e.preventDefault(); run(() => act.createPatrol(patrol), (d) => { if (d.waiting) { setWay(""); router.refresh(); } else router.push("/patrol"); }); }}>
          <label className="field"><span>Patrol name</span><input value={patrol.name} onChange={(e) => setPatrol({ ...patrol, name: e.target.value })} maxLength={50} minLength={2} required /></label>
          <GroupFields value={patrol} set={setPatrol} groups={p.groups} countries={p.countries} />
          <fieldset className="emblems"><legend>Emblem</legend>{EMBLEMS.map((e) => <label key={e}><input type="radio" name="emblem" checked={patrol.emblem === e} onChange={() => setPatrol({ ...patrol, emblem: e })} /><span><Emblem id={e} size={26} /><span className="sr">{e}</span></span></label>)}</fieldset>
          {p.approval && <label className="field"><span>Anything we should know? (optional)</span><textarea rows={2} value={patrol.note} onChange={(e) => setPatrol({ ...patrol, note: e.target.value })} maxLength={300} /></label>}
          <button className="button wide" disabled={busy}>Sign up</button><p className="fine">The world map shows only your country. Your city is seen by patrols in the same city.</p></form>}
      </>}
      <button className={`way ${p.request ? "try" : ""}`} disabled={busy} onClick={() => run(act.startPractice, () => router.push("/trail"))}>
        <span className="way-icon"><Icon name="play" size={26} /></span><span><b>{busy ? "One moment…" : "Just look around"}</b><small>A practice patrol with made-up teammates. Only you can see it.</small></span></button>
      <p className="fine"><button className="link" onClick={() => signOut({ callbackUrl: "/" })}>Sign out</button></p>
    </Panel>
  );
}
