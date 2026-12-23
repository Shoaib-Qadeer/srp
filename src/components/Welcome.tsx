"use client";

import { signOut } from "next-auth/react";
import { useState } from "react";
import * as act from "@/app/actions";
import { EMBLEMS } from "@/lib/catalog";
import { useScene } from "@/scene/store";
import { Problem } from "./bits";
import { Emblem, Icon } from "./icons";
import { Panel } from "./kit";
import { useAction } from "./use-action";

interface Props { name: string; adult: boolean; pending: boolean; guide: boolean; asked: boolean; countries: string[] }
type Way = "" | "code" | "lead";

export function Welcome(p: Props) {
  const { busy, error, setError, run, router } = useAction();
  const [name, setName] = useState(p.name);
  const [adult, setAdult] = useState(false);
  const [way, setWay] = useState<Way>("");
  const [code, setCode] = useState("");
  const [note, setNote] = useState("");
  const [patrol, setPatrol] = useState({ name: "", country: "", emblem: EMBLEMS[0] as string });
  useScene({ mode: "island", seed: "welcome", mood: p.adult ? "golden" : "dawn", crew: 6, grown: ["character", "social"], pins: [], trail: false }, [p.adult]);
  const go = (w: Way) => { setError(""); setWay(way === w ? "" : w); };

  if (!p.adult) return (
    <Panel size="wide">
      <form onSubmit={(e) => { e.preventDefault(); run(() => act.confirmAdult({ name, adult })); }}>
        <h1>Before you set off</h1>
        <label className="field"><span>What should your patrol call you?</span><input value={name} onChange={(e) => setName(e.target.value)} maxLength={60} required /></label>
        <ul className="promises">
          <li><Icon name="lock" /><p><b>Your conversation stays yours.</b> Your guide only gets the final reflection, after you have read it.</p></li>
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
      {p.pending && <p className="note"><b>Your guide has your request.</b> While you wait, look around in a practice patrol. <button className="link" disabled={busy} onClick={() => run(act.cancelJoin)}>Cancel the request</button></p>}
      <Problem text={error} />
      <button className="way try" disabled={busy} onClick={() => run(act.startPractice, () => router.push("/patrol"))}>
        <span className="way-icon"><Icon name="play" size={26} /></span><span><b>{busy ? "Building your island…" : "Try it now"}</b><small>Your own practice island with made-up teammates and adventures. Only you can see it.</small></span></button>
      {!p.pending && !p.guide && <button className="way" aria-expanded={way === "code"} onClick={() => go("code")}><span className="way-icon"><Icon name="people" size={26} /></span><span><b>Join my patrol</b><small>With the code from your guide</small></span></button>}
      {way === "code" && <form className="way-in" onSubmit={(e) => { e.preventDefault(); run(() => act.joinPatrol(code)); }}><label className="field"><span>Code from your guide</span><input className="code" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} maxLength={12} autoCapitalize="characters" autoComplete="off" required /></label><button className="button wide" disabled={busy || !code.trim()}>Ask to join</button></form>}
      <button className="way" aria-expanded={way === "lead"} onClick={() => go("lead")}><span className="way-icon"><Icon name="patrol" size={26} /></span><span><b>{p.guide ? "Create my patrol" : "I lead a patrol"}</b><small>{p.guide ? "Choose a name, a country and an emblem" : p.asked ? "Your request is waiting for approval" : "Ask to become a guide"}</small></span></button>
      {way === "lead" && (p.guide ? <NewPatrol {...{ patrol, setPatrol, countries: p.countries, busy }} save={() => run(() => act.createPatrol(patrol), () => router.push("/patrol"))} />
        : p.asked ? <p className="way-in">You will be able to create your patrol here once it is approved.</p>
          : <form className="way-in" onSubmit={(e) => { e.preventDefault(); run(() => act.askToGuide(note)); }}><label className="field"><span>Which group do you lead, and where?</span><textarea rows={3} value={note} onChange={(e) => setNote(e.target.value)} maxLength={400} required /></label><button className="button wide" disabled={busy}>Ask to become a guide</button></form>)}
      <p className="fine"><button className="link" onClick={() => signOut({ callbackUrl: "/" })}>Sign out</button></p>
    </Panel>
  );
}

function NewPatrol({ patrol, setPatrol, countries, busy, save }: { patrol: { name: string; country: string; emblem: string }; setPatrol: (p: { name: string; country: string; emblem: string }) => void; countries: string[]; busy: boolean; save: () => void }) {
  return (
    <form className="way-in" onSubmit={(e) => { e.preventDefault(); save(); }}>
      <label className="field"><span>Patrol name</span><input value={patrol.name} onChange={(e) => setPatrol({ ...patrol, name: e.target.value })} maxLength={50} required /></label>
      <label className="field"><span>Country</span><select value={patrol.country} onChange={(e) => setPatrol({ ...patrol, country: e.target.value })} required><option value="">Choose a country</option>{countries.map((c) => <option key={c}>{c}</option>)}</select><small>The world map shows only your country, never an exact place.</small></label>
      <fieldset className="emblems"><legend>Emblem</legend>{EMBLEMS.map((e) => <label key={e}><input type="radio" name="emblem" checked={patrol.emblem === e} onChange={() => setPatrol({ ...patrol, emblem: e })} /><span><Emblem id={e} size={26} /><span className="sr">{e}</span></span></label>)}</fieldset>
      <button className="button wide" disabled={busy}>Create my patrol</button>
    </form>
  );
}
