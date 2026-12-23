"use client";

import { useEffect, useRef, useState } from "react";
import * as act from "@/app/actions";
import type { viewFeedback } from "@/lib/service";
import { useScene } from "@/scene/store";
import { Problem } from "./bits";
import { Icon } from "./icons";
import { burst, Face, Orb, Panel, SmartText, Tabs } from "./kit";
import { useAction } from "./use-action";

type Data = Awaited<ReturnType<typeof viewFeedback>>;
const TINT = ["linear-gradient(150deg,#ffe08a,#ffb56b)", "linear-gradient(150deg,#ffc2d6,#ff9a9a)", "linear-gradient(150deg,#b8f0d0,#7fd8e8)", "linear-gradient(150deg,#cdd8ff,#c3a9ff)"];
const SEEN = ["You kept calm when ", "You helped when ", "You asked a question that ", "You made room for ", "You tried again after ", "You shared the work by "];

export function FeedbackPage({ data, to, seed }: { data: Data; to: string; seed: string }) {
  const got = data.mine.filter((f) => f.status === "answered");
  const waiting = data.mine.filter((f) => f.status !== "answered");
  const [tab, setTab] = useState<"got" | "ask" | "give">(to ? "give" : data.toMe.length ? "ask" : "got");
  useScene({ mode: "camp", seed, mood: "campfire", crew: 6, grown: [], pins: [] }, [seed]);
  return (
    <Panel>
      <header className="top"><div><h1>Kudos</h1><p>Others often see what we miss in ourselves</p></div></header>
      <Tabs label="Kudos" tabs={[{ id: "got", label: "For me" }, { id: "ask", label: "Asked", count: data.toMe.length }, { id: "give", label: "Give" }]} on={tab} set={setTab} />
      {tab === "got" && <>
        {got.length ? <div className="notes">{got.map((f, i) => <article key={f.id} className={f.fresh ? "fresh" : ""} style={{ background: TINT[i % 4] }}>{f.question && <small>{f.question}</small>}<p>{f.answer}</p><footer><Face name={f.person} size={34} /><span><b>{f.person}</b>{f.activity && <small>{f.activity}</small>}</span></footer></article>)}</div>
          : <section className="card"><h2>Nothing here yet</h2><p>Open an adventure and ask someone who was there: “What did you see me doing differently?”</p></section>}
        {waiting.length > 0 && <section><h2>Still open</h2><ul className="people">{waiting.map((f) => <li key={f.id}><Face name={f.person} /><span><b>{f.person}</b><small>{f.status === "asked" ? "Thinking about it" : "Would rather not answer, and that's fine"}</small></span></li>)}</ul></section>}</>}
      {tab === "ask" && (data.toMe.length ? data.toMe.map((f) => <Write key={f.id} ai={data.ai} ask={f} />) : <section className="card"><h2>No one is waiting</h2><p>You can still tell someone what you noticed.</p><button className="button" onClick={() => setTab("give")}>Give kudos</button></section>)}
      {tab === "give" && <Give data={data} first={to} />}
    </Panel>
  );
}

function Give({ data, first }: { data: Data; first: string }) {
  const [to, setTo] = useState(data.peers.some((p) => p.id === first) ? first : "");
  const peer = data.peers.find((p) => p.id === to);
  if (!data.peers.length) return <section className="card"><h2>Just you so far</h2><p>Kudos need a teammate. Invite someone from the Patrol page.</p></section>;
  return <><fieldset className="faces"><legend>Who did something worth noticing?</legend>{data.peers.map((p) => <label key={p.id}><input type="radio" name="peer" checked={to === p.id} onChange={() => setTo(p.id)} /><span><Face name={p.name} size={52} />{p.name.split(" ")[0]}</span></label>)}</fieldset>{peer && <Write key={peer.id} ai={data.ai} peer={peer} done={() => setTo("")} />}</>;
}

/** Writing to someone: start with a tap, see what is still missing, and get a kinder version without asking for it. */
function Write({ ask, peer, ai, done }: { ask?: Data["toMe"][number]; peer?: { id: string; name: string }; ai: boolean; done?: () => void }) {
  const { busy, error, setError, run, router } = useAction();
  const [text, setText] = useState("");
  const [idea, setIdea] = useState("");
  const [used, setUsed] = useState("");
  const [sent, setSent] = useState(false);
  const box = useRef<HTMLTextAreaElement>(null);
  const who = (ask?.person ?? peer!.name).split(" ")[0];
  useEffect(() => {
    setIdea("");
    if (!ask || !ai || text === used || text.trim().split(/\s+/).length < 9) return;
    let old = false;
    const t = setTimeout(async () => { const r = await act.suggestWording({ feedbackId: ask.id, draft: text }).catch(() => null); if (!old && r?.ok && r.data.suggestion && r.data.suggestion !== text) setIdea(r.data.suggestion); }, 2200);
    return () => { old = true; clearTimeout(t); };
  }, [text, ask, ai, used]);
  if (sent) return <section className="card sent"><h2>Sent to {who}</h2><p>Only {who} can read it.</p></section>;
  return (
    <form className="card write" onSubmit={(e) => { e.preventDefault(); run(() => (ask ? act.answerPeer({ feedbackId: ask.id, answer: text }) : act.giveKudos({ userId: peer!.id, text })), () => { burst(); setSent(true); setTimeout(() => { done?.(); router.refresh(); }, 1600); }); }}>
      {ask && <header className="asker"><Face name={ask.person} size={44} /><div><small>{ask.person} asks{ask.activity ? ` about ${ask.activity}` : ""}</small><h2>{ask.question}</h2></div></header>}
      {!text && <div className="starters big">{SEEN.map((s) => <button type="button" key={s} onClick={() => { setText(s); requestAnimationFrame(() => { box.current?.focus(); box.current?.setSelectionRange(999, 999); }); }}>{s.trim()}…</button>)}</div>}
      <SmartText field={ask ? "feedback" : "kudos"} label={ask ? `What did you see ${who} do?` : `Tell ${who} what you noticed`} hideLabel={Boolean(ask)} value={text} onChange={(v) => { setText(v); setError(""); }} ai={ai} bare max={600} rows={4} inputRef={box} context={ask?.question ?? "Kudos to a teammate"} placeholder="Tap a start above, or just write" />
      {idea && <div className="better"><p className="fine"><Orb />The same message, a little clearer</p><p>{idea}</p><div className="row"><button type="button" className="chip" onClick={() => { setUsed(idea); setText(idea); }}>Use this</button><button type="button" className="link" onClick={() => { setUsed(text); setIdea(""); }}>Keep mine</button></div></div>}
      <Problem text={error} />
      <div className="row"><button className="button" disabled={busy || text.trim().length < 10}>{busy ? <Orb busy /> : <Icon name="heart" size={18} />}Send to {who}</button>{ask && <button type="button" className="link" disabled={busy} onClick={() => run(() => act.declinePeer(ask.id))}>I&apos;d rather not</button>}</div>
    </form>
  );
}
