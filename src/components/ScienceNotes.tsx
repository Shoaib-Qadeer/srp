"use client";

import { useState } from "react";
import * as act from "@/app/actions";
import type { viewActivity } from "@/lib/service";
import { Problem } from "./bits";
import { Icon } from "./icons";
import { burst, Orb } from "./kit";
import { useAction } from "./use-action";

type Science = Awaited<ReturnType<typeof viewActivity>>["science"];

/** One line of science: "Word: what it means here." */
export function Lens({ text }: { text: string }) {
  if (!text) return null;
  const at = text.indexOf(": ");
  return <p className="lens"><Icon name="science" size={18} /><span>{at > 0 && at < 40 ? <><b>{text.slice(0, at)}</b>{text.slice(at)}</> : text}</span></p>;
}

/**
 * The science behind an activity: the word for it, why it may have happened, when it doesn't hold, and a small test.
 * With `ask`, people think of their own guess first, then look.
 */
export function ScienceNotes({ science: given, guess: known, plan, ask = null }: { science: Science; guess: string; plan: { adventureId: string | null } | null; ask?: string | null }) {
  const { busy, error, run } = useAction();
  const [science, setScience] = useState(given);
  const [open, setOpen] = useState(!ask);
  const [guess, setGuess] = useState(known);
  const [looked, setLooked] = useState(false);
  const [saved, setSaved] = useState<string[]>([]);
  if (!open && ask) {
    const method = science.notes[0]?.method;
    return (
      <section id="science" className="card lab"><h2><Icon name="science" size={24} />The science behind it</h2>
        <p className="because">{method ? `${method}: what does it do, and why?` : "Why do you think it went the way it did?"}</p>
        <form onSubmit={(e) => { e.preventDefault(); if (science.notes.length) setOpen(true); else run(() => act.explain(ask), (s) => { setScience(s); setLooked(true); setOpen(true); }); }}>
          <label className="sr" htmlFor="my-guess">My guess</label><input id="my-guess" value={guess} onChange={(e) => setGuess(e.target.value)} maxLength={400} placeholder="My guess (you can skip this)" />
          <Problem text={error} /><button className="button wide" disabled={busy}>{busy ? <><Orb busy />Looking it up…</> : "Show me the science"}</button></form></section>
    );
  }
  if (!science.notes.length) return guess || looked ? <section id="science" className="card lab"><h2><Icon name="science" size={24} />The science behind it</h2>{guess && <p className="guess"><small>Your guess</small>{guess}</p>}<p>There is no science note for this yet. What could you count or measure next time to find out?</p></section> : null;
  return (
    <section id="science" className="card lab"><h2><Icon name="science" size={24} />The science behind it</h2>
      {guess && <p className="guess"><small>Your guess</small>{guess}</p>}
      {science.notes.map((n) => <article key={n.id}>{n.method && <h3>{n.method}</h3>}
        {n.term && <p className="term"><small>Scientists call it</small><b>{n.term}</b><span>{n.means}</span></p>}
        <p className="because">{n.why}</p>{n.limit && <p><b>But: </b>{n.limit}</p>}
        <div className="test"><b>Test it yourselves</b><p>{n.test}</p>{plan && <button className="chip" disabled={busy || saved.includes(n.id)} onClick={() => run(() => act.addPlan({ title: `Experiment: ${n.method || "test our guess"}`.slice(0, 90), kind: "build", why: n.test, science: n.term ? `${n.term}: ${n.why}` : n.why, steps: ["Write down your guess first", "Change only one thing", "Measure, then compare"], adventureId: plan.adventureId }), () => { setSaved([...saved, n.id]); burst(); })}>{saved.includes(n.id) ? "Planned" : "Plan this experiment"}</button>}</div></article>)}
      <Problem text={error} />
      <p className="fine">{science.ai ? "Written by AI. It may be wrong, so check it with someone who knows the subject." : "A short science note that fits the words you used. Your own test tells you more."}</p></section>
  );
}
