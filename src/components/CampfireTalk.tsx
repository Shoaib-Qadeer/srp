"use client";

import Link from "next/link";
import { useState } from "react";
import { Campfire as Fire } from "./scenery";

const CARDS = [
  { q: "What happened?", hint: "Go around the circle. Each person names one moment, without explaining it yet." },
  { q: "Who did something that helped, and what exactly did they do?", hint: "Speak to the person, not about them: “When you…, it meant that…”" },
  { q: "Did anyone see it differently?", hint: "Two people can remember the same hour in different ways. Both can be true." },
  { q: "What did it mean for us?", hint: "What can this group do now that it could not do before?" },
  { q: "What will we do next time?", hint: "Choose one thing, and who will remind you." },
];

export function Campfire({ id, title }: { id: string; title: string }) {
  const [n, setN] = useState(0);
  const c = CARDS[n];
  return (
    <main className="campfire" data-mood="campfire">
      <header><Link href={`/activity/${id}`}>← {title}</Link></header>
      <svg viewBox="-150 -130 300 240" aria-hidden="true"><Fire x={0} y={10} s={1.05} /></svg>
      <div className="fire-card" key={n}><p className="fine">{n + 1} of {CARDS.length}. Put the phone in the middle and talk.</p><h1>{c.q}</h1><p>{c.hint}</p></div>
      <p className="row center"><button className="button quiet" disabled={n === 0} onClick={() => setN(n - 1)}>Back</button>
        {n < CARDS.length - 1 ? <button className="button" onClick={() => setN(n + 1)}>Next question</button> : <Link className="button" href={`/activity/${id}`}>We&apos;re done</Link>}</p>
    </main>
  );
}
