"use client";

import { useState } from "react";
import * as act from "@/app/actions";
import type { viewActivity } from "@/lib/service";
import { Problem } from "./bits";
import { Icon } from "./icons";
import { burst } from "./kit";
import { useAction } from "./use-action";

type Science = NonNullable<Awaited<ReturnType<typeof viewActivity>>["science"]>;

/** Why it may have happened, when it doesn't hold, and a small way to find out. */
export function ScienceNotes({ science, guess, plan }: { science: Science; guess: string; plan: { adventureId: string | null } | null }) {
  const { busy, error, run } = useAction();
  const [saved, setSaved] = useState<string[]>([]);
  if (!science.notes.length) return guess ? <section id="science" className="card lab"><h2>Your guess</h2><p>{guess}</p><p className="fine">There is no science note for this yet. How could you find out if your guess is right?</p></section> : null;
  return (
    <section id="science" className="card lab"><h2><Icon name="science" size={24} />Why might that be?</h2>
      {guess && <p className="guess"><small>Your guess</small>{guess}</p>}
      {science.notes.map((n) => <article key={n.id}>{n.method && <h3>{n.method}</h3>}<p className="because">{n.why}</p>{n.limit && <p><b>But: </b>{n.limit}</p>}
        <div className="test"><b>Find out yourselves</b><p>{n.test}</p>{plan && <button className="chip" disabled={busy || saved.includes(n.id)} onClick={() => run(() => act.addPlan({ title: `Experiment: ${n.method || "test our guess"}`.slice(0, 90), kind: "build", why: n.test, steps: ["Write down your guess first", "Change only one thing", "Measure, then compare"], adventureId: plan.adventureId }), () => { setSaved([...saved, n.id]); burst(); })}>{saved.includes(n.id) ? "Planned" : "Plan this experiment"}</button>}</div></article>)}
      <Problem text={error} />
      <p className="fine">{science.ai ? "Written by AI. It may be wrong, so check it with someone who knows the subject." : "A short science note that fits the words you used. Your own test tells you more."}</p></section>
  );
}
