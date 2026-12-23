"use client";

import Link from "next/link";
import { useState } from "react";
import { useScene } from "@/scene/store";
import { Icon } from "./icons";
import { Panel } from "./kit";

const CARDS = [
  { q: "What happened?", hint: "Go around the circle. Each person names one moment, without explaining it yet." },
  { q: "Who did something that helped, and what exactly did they do?", hint: "Speak to the person, not about them: “When you…, it meant that…”" },
  { q: "Did anyone see it differently?", hint: "Two people can remember the same hour in different ways. Both can be true." },
  { q: "What did it mean for us?", hint: "What can this group do now that it could not do before?" },
  { q: "What will we do next time?", hint: "Choose one thing, and who will remind you." },
];

export function Campfire({ id, title, seed }: { id: string; title: string; seed: string }) {
  const [n, setN] = useState(0);
  useScene({ mode: "camp", seed, mood: "campfire", crew: 7, grown: [], pins: [] }, [seed]);
  const c = CARDS[n];
  return (
    <Panel size="center" className="firetalk">
      <Link className="round leave" href={`/activity/${id}`} aria-label={`Back to ${title}`}><Icon name="close" /></Link>
      <div key={n} className="turn"><p className="fine">Put the phone in the middle and talk. {n + 1} of {CARDS.length}</p><h1>{c.q}</h1><p>{c.hint}</p></div>
      <div className="row center"><button className="button glassy" disabled={n === 0} onClick={() => setN(n - 1)}>Back</button>{n < CARDS.length - 1 ? <button className="button" onClick={() => setN(n + 1)}>Next question</button> : <Link className="button" href={`/activity/${id}`}>We&apos;re done</Link>}</div>
    </Panel>
  );
}
