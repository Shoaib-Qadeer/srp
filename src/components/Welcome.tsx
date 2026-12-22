"use client";

import Link from "next/link";
import { signOut } from "next-auth/react";
import { useState } from "react";
import * as act from "@/app/actions";
import { EMBLEMS } from "@/lib/catalog";
import { Problem } from "./bits";
import { Emblem } from "./icons";
import { useAction } from "./use-action";

interface Props { name: string; adult: boolean; pending: boolean; guide: boolean; asked: boolean; countries: string[] }

export function Welcome(p: Props) {
  const { busy, error, run, router } = useAction();
  const [name, setName] = useState(p.name);
  const [adult, setAdult] = useState(false);
  const [code, setCode] = useState("");
  const [note, setNote] = useState("");
  const [patrol, setPatrol] = useState({ name: "", country: "", emblem: EMBLEMS[0] as string });

  return (
    <main className="page narrow">
      {!p.adult ? (
        <form onSubmit={(e) => { e.preventDefault(); run(() => act.confirmAdult({ name, adult })); }}>
          <h1>Before you set off</h1>
          <label className="field"><span>What should your patrol call you?</span><input value={name} onChange={(e) => setName(e.target.value)} maxLength={60} required /></label>
          <ul className="promises">
            <li><b>Your conversation stays yours.</b> Your guide only receives the final reflection, after you have read it. You can always keep it private.</li>
            <li><b>Nothing scores you.</b> A skill appears only when you described something you did.</li>
            <li><b>You can leave with everything.</b> Download or delete your data at any time.</li>
          </ul>
          <label className="check"><input type="checkbox" checked={adult} onChange={(e) => setAdult(e.target.checked)} /><span>I am 18 or over. If I use AI questions, my answers are sent to Google&apos;s Gemini to write the next question.</span></label>
          <Problem text={error} />
          <button className="button big" disabled={busy || !adult || !name.trim()}>Continue</button>
        </form>
      ) : p.pending ? (
        <>
          <h1>Your guide will let you in</h1>
          <p>Your request is with the patrol&apos;s guide. Until they approve it, you can explore what other patrols have shared.</p>
          <p className="row"><Link className="button" href="/world">See the world map</Link><button className="button quiet" disabled={busy} onClick={() => run(act.leavePatrol)}>Use another code</button></p>
          <Problem text={error} />
        </>
      ) : p.guide ? (
        <form onSubmit={(e) => { e.preventDefault(); run(() => act.createPatrol(patrol), () => router.push("/patrol")); }}>
          <h1>Set up your patrol</h1>
          <label className="field"><span>Patrol name</span><input value={patrol.name} onChange={(e) => setPatrol({ ...patrol, name: e.target.value })} maxLength={50} required /></label>
          <label className="field"><span>Country</span>
            <select value={patrol.country} onChange={(e) => setPatrol({ ...patrol, country: e.target.value })} required><option value="">Choose a country</option>{p.countries.map((c) => <option key={c}>{c}</option>)}</select>
            <small>The world map shows only your country, never an exact place.</small>
          </label>
          <fieldset className="emblems"><legend>Emblem</legend>
            {EMBLEMS.map((e) => <label key={e}><input type="radio" name="emblem" checked={patrol.emblem === e} onChange={() => setPatrol({ ...patrol, emblem: e })} /><span><Emblem id={e} size={28} /><span className="sr">{e}</span></span></label>)}
          </fieldset>
          <Problem text={error} />
          <button className="button big" disabled={busy}>Create the patrol</button>
        </form>
      ) : (
        <>
          <h1>Find your patrol</h1>
          <form onSubmit={(e) => { e.preventDefault(); run(() => act.joinPatrol(code)); }}>
            <label className="field"><span>Code from your guide</span><input className="code" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} maxLength={12} autoCapitalize="characters" autoComplete="off" required /></label>
            <button className="button big" disabled={busy || !code.trim()}>Ask to join</button>
          </form>
          <Problem text={error} />
          <hr />
          {p.asked ? <p><b>Your guide request is waiting for approval.</b> You will be able to create a patrol here once it is accepted.</p> : (
            <details><summary>I lead a patrol</summary>
              <form onSubmit={(e) => { e.preventDefault(); run(() => act.askToGuide(note)); }}>
                <label className="field"><span>Which group do you lead, and where?</span><textarea rows={3} value={note} onChange={(e) => setNote(e.target.value)} maxLength={400} required /></label>
                <button className="button" disabled={busy}>Ask to become a guide</button>
              </form>
            </details>
          )}
          <p><Link href="/world">Look at the world map first</Link></p>
        </>
      )}
      <p className="fine"><button className="link" onClick={() => signOut({ callbackUrl: "/" })}>Sign out</button></p>
    </main>
  );
}
