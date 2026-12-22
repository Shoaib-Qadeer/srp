"use client";

import { useState } from "react";
import * as act from "@/app/actions";
import type { viewFeedback } from "@/lib/service";
import { Problem } from "./bits";
import { useAction } from "./use-action";

type Data = Awaited<ReturnType<typeof viewFeedback>>;

export function FeedbackPage({ data }: { data: Data }) {
  return (
    <main className="page narrow">
      <h1>What others noticed</h1>
      <p>Other people often see what we miss in ourselves.</p>
      {data.toMe.length > 0 && <section><h2>Questions for you</h2>{data.toMe.map((f) => <Answer key={f.id} f={f} />)}</section>}
      <section><h2>Your questions</h2>
        {data.mine.length ? data.mine.map((f) => (
          <article key={f.id} className={`noticed ${f.status}`}><p className="fine">{f.person} · {f.activity}</p><p className="asked">{f.question}</p>
            {f.status === "answered" ? <blockquote>{f.answer}</blockquote> : <p>{f.status === "asked" ? "Waiting for an answer." : "They would rather not answer. That is always allowed."}</p>}</article>
        )) : <p>Open an activity and ask someone who was there: “What did you see me doing differently?”</p>}
      </section>
    </main>
  );
}

function Answer({ f }: { f: Data["toMe"][number] }) {
  const { busy, error, setError, run } = useAction();
  const [text, setText] = useState("");
  const [idea, setIdea] = useState<string | null>(null);
  const [note, setNote] = useState("");
  return (
    <article className="noticed">
      <p className="fine">{f.person} · {f.activity}</p><p className="asked">{f.question}</p>
      <form onSubmit={(e) => { e.preventDefault(); run(() => act.answerPeer({ feedbackId: f.id, answer: text })); }}>
        <label className="field"><span>What did you see?</span><textarea rows={4} value={text} maxLength={600} minLength={10} placeholder="When we got lost, you… It meant that… Next time, you could…" onChange={(e) => { setText(e.target.value); setError(""); }} required /></label>
        <p className="fine">Honest is welcome. Describe what they did, not who they are.</p>
        {idea && <div className="idea"><p className="fine">A kinder way to say the same thing:</p><p>{idea}</p><button type="button" className="chip" onClick={() => { setText(idea); setIdea(null); }}>Use this wording</button> <button type="button" className="chip quiet" onClick={() => setIdea(null)}>Keep mine</button></div>}
        {note && <p className="fine">{note}</p>}
        <Problem text={error} />
        <p className="row"><button className="button" disabled={busy || text.trim().length < 10}>Send to {f.person}</button>
          <button type="button" className="button quiet" disabled={busy || text.trim().length < 10} onClick={() => run(() => act.suggestWording({ feedbackId: f.id, draft: text }), (d) => { setIdea(d.suggestion); setNote(d.suggestion ? "" : "Wording help is not available right now. Your own words are fine."); })}>Help me word it</button>
          <button type="button" className="link" disabled={busy} onClick={() => run(() => act.declinePeer(f.id))}>I&apos;d rather not</button></p>
      </form>
    </article>
  );
}
