"use client";

import Link from "next/link";
import { signOut } from "next-auth/react";
import { useState } from "react";
import * as act from "@/app/actions";
import { AGE_BANDS, STYLES } from "@/lib/catalog";
import { useScene } from "@/scene/store";
import { Problem } from "./bits";
import { Panel } from "./kit";
import { useAction } from "./use-action";

export function MePage(p: { name: string; email: string; style: string; earlier: boolean; age: string; inPatrol: boolean; links: { href: string; label: string }[] }) {
  useScene({ mode: "island", seed: p.email, mood: "day", crew: 1, grown: [], pins: [] }, []);
  const { busy, error, run, router } = useAction();
  const [f, setF] = useState({ name: p.name, questionStyle: p.style, useEarlier: p.earlier, ageBand: p.age });
  const [saved, setSaved] = useState(false);
  const [word, setWord] = useState("");
  const change = (x: Partial<typeof f>) => { setF({ ...f, ...x }); setSaved(false); };
  return (
    <Panel size="wide">
      <h1>Me</h1><p>{p.email}</p>
      {p.links.length > 0 && <p className="row">{p.links.map((l) => <Link key={l.href} className="chip" href={l.href}>{l.label}</Link>)}</p>}
      <form onSubmit={(e) => { e.preventDefault(); run(() => act.savePreferences(f), () => { setSaved(true); router.refresh(); }); }}>
        <label className="field"><span>Name</span><input value={f.name} maxLength={60} required onChange={(e) => change({ name: e.target.value })} /></label>
        <label className="field"><span>How I like to be asked</span><select value={f.questionStyle} onChange={(e) => change({ questionStyle: e.target.value })}>{STYLES.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}</select></label>
        <label className="field"><span>Age range (optional)</span><select value={f.ageBand} onChange={(e) => change({ ageBand: e.target.value })}><option value="">Rather not say</option>{AGE_BANDS.map((a) => <option key={a}>{a}</option>)}</select><small>Helps choose the wording of questions, and helps the movement see who benefits. Shown only for groups of five or more.</small></label>
        <label className="check"><input type="checkbox" checked={f.useEarlier} onChange={(e) => change({ useEarlier: e.target.checked })} /><span>Let new questions build on my last two reflections</span></label>
        <Problem text={error} />
        <button className="button" disabled={busy}>{saved ? "Saved" : "Save"}</button>
      </form>
      <section className="manage"><h2>My data</h2>
        <p>Your reflections belong to you. Take a copy whenever you like. <Link className="link" href="/privacy">How your data is handled</Link></p>
        <p><a className="button glassy" href="/api/my-data" download>Download my data</a></p>
        {p.inPatrol && <p><button className="link" disabled={busy} onClick={() => confirm("Leave your patrol? You keep your reflections.") && run(act.leavePatrol, () => router.push("/welcome"))}>Leave my patrol</button></p>}
        <details><summary>Delete my data</summary>
          <p>This deletes your account, conversations, reflections, shared facts, and daily answers, kudos, and everything you asked or answered. Activities you added stay with the patrol, without your name. It cannot be undone.</p>
          <form onSubmit={(e) => { e.preventDefault(); run(() => act.deleteAccount(word), () => signOut({ callbackUrl: "/" })); }}>
            <label className="field"><span>Type DELETE to confirm</span><input value={word} onChange={(e) => setWord(e.target.value)} autoComplete="off" /></label><button className="button danger" disabled={busy || word !== "DELETE"}>Delete everything</button>
          </form></details>
      </section>
      <p><button className="link" onClick={() => signOut({ callbackUrl: "/" })}>Sign out</button></p>
    </Panel>
  );
}
