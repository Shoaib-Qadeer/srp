"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import * as act from "@/app/actions";
import { STYLES } from "@/lib/catalog";
import { AI_NOTICE, MAX_MESSAGE } from "@/lib/config";
import type { openReflection, reflectionSetup } from "@/lib/service";
import { useScene } from "@/scene/store";
import { Problem } from "./bits";
import { FinalForm } from "./FinalForm";
import { Icon } from "./icons";
import { Orb, Panel, SmartText } from "./kit";
import { useAction } from "./use-action";

type Current = Awaited<ReturnType<typeof openReflection>>;
type Setup = Awaited<ReturnType<typeof reflectionSetup>>;

export function ReflectPage({ activityId, setup, current, seed }: { activityId: string; setup: Setup; current: Current | null; seed: string }) {
  const [r, setR] = useState(current);
  useEffect(() => setR(current), [current]);
  const reading = r?.status === "review" && r.final;
  useScene({ mode: reading ? "island" : "camp", seed, mood: reading ? "aurora" : "campfire", crew: 3, grown: reading ? r.final!.spices : [], pins: [] }, [Boolean(reading), seed]);
  if (!r) return <Start activityId={activityId} setup={setup} />;
  if (reading) return <Panel size="wide"><h1>Read it before anyone else does</h1><p>This is made from what you said. Change anything that doesn&apos;t sound like you.</p><FinalForm id={r.id} final={r.final!} shared withPatrol={false} ai={r.mode === "ai"} /></Panel>;
  return <Chat r={r} setR={setR} aiOn={setup.ai} />;
}

const SIGN: Record<string, string> = { camera: "camera", beside: "people", letter: "pen", direct: "target" };
const LOOK: Record<string, string> = { camera: "linear-gradient(140deg,#4d9bff,#4fe3d4)", beside: "linear-gradient(140deg,#ff8a45,#ffc24a)", letter: "linear-gradient(140deg,#a77bff,#ff9fce)", direct: "linear-gradient(140deg,#22b573,#a5e05a)" };

function Start({ activityId, setup }: { activityId: string; setup: Setup }) {
  const { busy, error, run } = useAction();
  const [style, setStyle] = useState<string>(setup.style);
  const [mode, setMode] = useState(setup.ai ? "ai" : "cards");
  return (
    <Panel size="wide">
      <Link className="round leave" href={`/activity/${activityId}`} aria-label={`Back to ${setup.title}`}><Icon name="close" /></Link>
      <h1>How would you like to be asked?</h1>
      <fieldset className="styles" disabled={mode === "solo"}><legend className="sr">Way of asking</legend>
        {STYLES.map((s) => <label key={s.id}><input type="radio" name="style" checked={style === s.id} onChange={() => setStyle(s.id)} /><span><i style={{ background: LOOK[s.id] }}><Icon name={SIGN[s.id]} size={24} /></i><b>{s.label}</b><q>{s.sample}</q></span></label>)}</fieldset>
      <fieldset className="modes"><legend>Who asks?</legend>
        {setup.ai && <label><input type="radio" name="mode" checked={mode === "ai"} onChange={() => setMode("ai")} /><span><b>AI</b><small>Questions follow what you say</small></span></label>}
        <label><input type="radio" name="mode" checked={mode === "cards"} onChange={() => setMode("cards")} /><span><b>Question cards</b><small>The same for everyone, no AI</small></span></label>
        {setup.solo && <label><input type="radio" name="mode" checked={mode === "solo"} onChange={() => setMode("solo")} /><span><b>I&apos;ll ask myself</b><small>Three questions you know by now</small></span></label>}</fieldset>
      <Problem text={error} />
      <button className="button big wide" disabled={busy} onClick={() => run(() => act.startReflection({ activityId, mode, style }))}>{busy ? "Lighting the fire…" : "Sit down by the fire"}</button>
      <p className="fine">About 10 minutes. You can stop and come back later.</p>
    </Panel>
  );
}

function Chat({ r, setR, aiOn }: { r: Current; setR: (r: Current) => void; aiOn: boolean }) {
  const { busy, error, run } = useAction();
  const [text, setText] = useState("");
  const [sending, setSending] = useState("");
  const end = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLTextAreaElement>(null);
  const last = r.messages.at(-1);
  useEffect(() => { end.current?.scrollIntoView({ block: "end", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); }, [r.messages.length, sending]);
  const send = async (value: string) => {
    if (!value.trim() || busy) return;
    setSending(value.trim());
    setText("");
    const ok = await run(() => act.sendMessage({ reflectionId: r.id, text: value, turn: r.turn }), setR);
    setSending("");
    if (!ok) setText(value);
    else field.current?.focus({ preventScroll: true });
  };
  return (
    <Panel size="wide" className="chat">
      <header><Link className="round" href={`/activity/${r.activityId}`} aria-label="Save and leave"><Icon name="close" size={20} /></Link>
        <ol className="steps" aria-label={`Step ${r.step + 1} of ${r.steps.length}: ${r.steps[r.step]}`}>{r.steps.map((s, i) => <li key={s} className={i < r.step ? "done" : i === r.step ? "now" : ""} aria-hidden="true" />)}</ol><b>{r.steps[r.step]}</b></header>
      <div className="talk">
        <div aria-live="polite">
          {r.messages.map((m, i) => <div key={i} className={`bubble ${m.role === "scout" ? "you" : ""} ${m.role === "guide" && i === r.messages.length - 1 ? "latest" : ""}`}><span className="sr">{m.role === "scout" ? "You: " : "Question: "}</span>{m.text}</div>)}
          {sending && <><div className="bubble you">{sending}</div><div className="bubble typing" role="status"><Orb busy /><span>Listening…</span></div></>}</div>
        {!sending && !r.paused && Boolean(last?.options?.length) && <div className="options">{last!.options!.map((o) => <button key={o} disabled={busy} onClick={() => send(o)}>{o}</button>)}</div>}
        {r.paused && <div className="options"><button disabled={busy} onClick={() => run(() => act.resumeElsewhere(r.id))}>Start again with a different moment</button><button disabled={busy} onClick={() => run(() => act.removeReflection(r.id))}>Stop and delete this conversation</button></div>}
        <Problem text={error} /><div ref={end} />
      </div>
      {!r.paused && <form className="say" onSubmit={(e) => { e.preventDefault(); send(text); }}>
        <SmartText field="reflection" label="Your answer" hideLabel bare value={text} onChange={setText} ai={aiOn && r.mode === "ai"} context={last?.text ?? ""} rows={2} max={MAX_MESSAGE} placeholder="In your own words" inputRef={field} onEnter={() => send(text)}><button className="round go" disabled={busy || !text.trim()} aria-label="Send"><Icon name="send" /></button></SmartText>
        <p className="fine">{r.mode === "ai" ? AI_NOTICE : "Please do not share sensitive personal information."}</p></form>}
    </Panel>
  );
}
