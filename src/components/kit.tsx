"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { writingHint } from "@/app/actions";
import { SPICES, kind as kindOf, sdg, type SpiceId } from "@/lib/catalog";
import { partsOf, readLive, type Field } from "@/lib/live";
import { setInsets } from "@/scene/store";
import { Icon } from "./icons";

/** A sheet of glass over the world. It tells the camera how much of the view it covers. */
export function Panel({ size = "side", children, className = "" }: { size?: "side" | "wide" | "center"; children: ReactNode; className?: string }) {
  const ref = useRef<HTMLElement>(null);
  // The panel starts halfway down on a phone, so a new page would otherwise keep the old scroll position.
  useEffect(() => {
    const spot = location.hash.length > 1 ? document.getElementById(location.hash.slice(1)) : null;
    if (spot) spot.scrollIntoView({ block: "center" }); else window.scrollTo(0, 0);
  }, []);
  useEffect(() => {
    const measure = () => {
      const wide = innerWidth >= 1000;
      setInsets(size === "center" ? { right: 0, bottom: wide ? 0 : innerHeight * 0.4 } : wide ? { right: innerWidth - (ref.current?.getBoundingClientRect().left ?? innerWidth), bottom: 0 } : { right: 0, bottom: innerHeight * 0.5 });
    };
    measure();
    addEventListener("resize", measure);
    return () => removeEventListener("resize", measure);
  }, [size]);
  return <main ref={ref} className={`panel glass ${size} ${className}`}><i className="grip" aria-hidden="true" />{children}</main>;
}

export const Orb = ({ busy }: { busy?: boolean }) => <i className={`orb ${busy ? "busy" : ""}`} aria-hidden="true" />;

const FACE = ["#ff8a5c", "#4d9bff", "#ffc24a", "#2fc99b", "#a77bff", "#ff6f9c", "#38c3e0"];
export function Face({ name, size = 40 }: { name: string; size?: number }) {
  const n = [...name].reduce((a, c) => a + c.charCodeAt(0), 0);
  return <span className="face" style={{ width: size, height: size, background: FACE[n % FACE.length], fontSize: size * 0.42 }} aria-hidden="true">{name.trim()[0]?.toUpperCase()}</span>;
}

export const KIND_COLOR: Record<string, [string, string]> = {
  hike: ["#7f8cff", "#b9a7ff"], camp: ["#ff8a45", "#ffc24a"], water: ["#1f9ee8", "#4fe3d4"], nature: ["#22b573", "#a5e05a"],
  service: ["#ff5f7e", "#ffa27a"], build: ["#e0862f", "#ffd35a"], games: ["#e84fa0", "#ff9fce"], event: ["#7a5cff", "#4fc3ff"],
};
export const kindStyle = (k: string) => ({ background: `linear-gradient(140deg, ${(KIND_COLOR[k] ?? KIND_COLOR.event).join(", ")})` });

/** Six petals. Each grows with how many reflections touched that dimension. */
export function Bloom({ counts, children }: { counts: { id: SpiceId; count: number }[]; children?: ReactNode }) {
  const top = Math.max(1, ...counts.map((c) => c.count));
  return (
    <div className="bloom">
      <svg viewBox="-100 -100 200 200" role="img" aria-label={counts.map((c) => `${SPICES.find((s) => s.id === c.id)!.label}: ${c.count}`).join(", ")}>
        {SPICES.map((s, i) => {
          const n = counts.find((c) => c.id === s.id)?.count ?? 0;
          const k = n ? 0.55 + 0.45 * (n / top) : 0.36;
          return <g key={s.id} transform={`rotate(${i * 60})`}><path style={{ "--k": k, animationDelay: `${i * 70}ms` } as React.CSSProperties} d="M0-20C30-38 30-78 0-94-30-78-30-38 0-20Z" fill={s.color} fillOpacity={n ? 0.92 : 0.2} /></g>;
        })}
        <circle r="17" fill="#ffd35a" />
      </svg>
      {children}
    </div>
  );
}

export function burst() {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const box = document.createElement("div");
  box.className = "burst";
  for (let i = 0; i < 46; i++) {
    const s = document.createElement("i");
    s.style.cssText = `--x:${(Math.random() - 0.5) * 92}vw;--y:${-30 - Math.random() * 55}vh;--r:${Math.random() * 900}deg;background:${SPICES[i % 6].color};animation-delay:${Math.random() * 0.15}s`;
    box.append(s);
  }
  document.body.append(box);
  setTimeout(() => box.remove(), 2600);
}

interface Speech { lang: string; interimResults: boolean; continuous: boolean; start(): void; stop(): void; onresult: ((e: { resultIndex: number; results: { isFinal: boolean; 0: { transcript: string } }[] }) => void) | null; onend: (() => void) | null; onerror: (() => void) | null }

export function Mic({ onText }: { onText: (t: string) => void }) {
  const [can, setCan] = useState(false);
  const [on, setOn] = useState(false);
  const rec = useRef<Speech | null>(null);
  const out = useRef(onText);
  out.current = onText;
  useEffect(() => { const w = window as unknown as Record<string, unknown>; setCan(Boolean(w.SpeechRecognition ?? w.webkitSpeechRecognition)); return () => rec.current?.stop(); }, []);
  if (!can) return null;
  const toggle = () => {
    if (on) return rec.current?.stop();
    const w = window as unknown as Record<string, new () => Speech>;
    const r = new (w.SpeechRecognition ?? w.webkitSpeechRecognition)();
    r.lang = navigator.language || "en-US";
    r.continuous = true;
    r.interimResults = false;
    r.onresult = (e) => { for (let i = e.resultIndex; i < e.results.length; i++) if (e.results[i].isFinal) out.current(e.results[i][0].transcript.trim()); };
    r.onend = r.onerror = () => setOn(false);
    rec.current = r;
    r.start();
    setOn(true);
  };
  return <button type="button" className={`mic ${on ? "on" : ""}`} aria-pressed={on} onClick={toggle} title="Your browser turns speech into text, sometimes using its maker's servers">{on ? <span className="wave"><i /><i /><i /><i /></span> : <Icon name="mic" size={20} />}<span className="sr">{on ? "Stop speaking" : "Speak instead of typing"}</span></button>;
}

interface SmartProps {
  field: Field; value: string; onChange: (v: string) => void; label: string; ai: boolean; context?: string; placeholder?: string; rows?: number; max?: number; hideLabel?: boolean; bare?: boolean;
  onEnter?: () => void; inputRef?: React.RefObject<HTMLTextAreaElement | null>; children?: ReactNode;
}

/** A text box that reads along: it shows what is already there, and offers a way to start the next part. */
export function SmartText({ field, value, onChange, label, ai, context = "", placeholder, rows = 3, max = 1500, hideLabel, bare, onEnter, inputRef, children }: SmartProps) {
  const own = useRef<HTMLTextAreaElement>(null);
  const ref = inputRef ?? own;
  const [idea, setIdea] = useState<{ hint: string; starters: string[]; of: string } | null>(null);
  const [thinking, setThinking] = useState(false);
  const parts = partsOf(field, value);
  const live = readLive(field, value);
  const next = parts.find((p) => !p.done);
  const typed = value.trim().length > 0;

  useEffect(() => {
    if (!ai || value.trim().length < 12) { setIdea(null); setThinking(false); return; }
    let old = false;
    const t = setTimeout(async () => {
      setThinking(true);
      const r = await writingHint({ field, text: value, context }).catch(() => null);
      if (old) return;
      setThinking(false);
      if (r?.ok && r.data) setIdea({ ...r.data, of: value });
    }, 1300);
    return () => { old = true; clearTimeout(t); };
  }, [value, ai, field, context]);

  const add = (s: string) => {
    const clean = s.replace(/…$/, " ").replace(/\s+$/, " ");
    const gap = !value || /\s$/.test(value) ? "" : /[.!?…]$/.test(value.trim()) ? " " : ". ";
    onChange((value + gap + (gap === ". " || !value || /[.!?]\s*$/.test(value) ? clean : clean[0].toLowerCase() + clean.slice(1))).slice(0, max));
    requestAnimationFrame(() => { ref.current?.focus(); ref.current?.setSelectionRange(9999, 9999); });
  };
  const starters = idea?.starters.length ? idea.starters : next ? [next.start.trimEnd() + "…"] : [];

  return (
    <div className={`smart ${typed ? "typed" : ""} ${live.harsh ? "harsh" : ""}`}>
      <label className={hideLabel ? "sr" : "smart-label"} htmlFor={`f-${field}`}>{label}</label>
      <div className="smart-box">
        <textarea id={`f-${field}`} ref={ref} rows={rows} value={value} maxLength={max} placeholder={placeholder} aria-describedby={`h-${field}`} onChange={(e) => onChange(e.target.value)}
          onKeyDown={(e) => { if (onEnter && e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); onEnter(); } }} />
        <div className="smart-tools"><Mic onText={(t) => onChange(`${value}${value && !/\s$/.test(value) ? " " : ""}${t}`.slice(0, max))} />{children}</div>
      </div>
      {(!bare || typed) && (
        <div className="smart-help">
          <p id={`h-${field}`} className="hint" aria-live="polite">{ai && <Orb busy={thinking} />}<span>{live.harsh ? "This may hurt. Say what they did, not who they are." : idea?.hint ?? (next && (typed || !bare) ? next.tip : "This is clear. You can send it.")}</span></p>
          <ul className="parts" aria-label="What makes this clear">{parts.map((p) => <li key={p.label} className={p.done ? "done" : ""}>{p.done && <Icon name="check" size={14} />}{p.label}</li>)}</ul>
          {starters.length > 0 && <div className="starters">{starters.map((s) => <button type="button" key={s} onClick={() => add(s)}>{s}</button>)}</div>}
          {(live.skills.length > 0 || live.sdgs.length > 0 || live.kind) && (
            <ul className="found" aria-label="Showing in your words">
              {live.kind && <li style={kindStyle(live.kind)}>{kindOf(live.kind).label}</li>}
              {live.skills.map((s) => <li key={s.id} title={s.means}><i style={{ background: SPICES.find((x) => x.id === s.spices[0])!.color }} />{s.label}</li>)}
              {live.sdgs.map((g) => <li key={g} style={{ background: sdg(g).color, color: "#fff" }}>{g} {sdg(g).label}</li>)}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}

export function Tabs<T extends string>({ tabs, on, set, label }: { tabs: { id: T; label: string; count?: number }[]; on: T; set: (t: T) => void; label: string }) {
  const at = tabs.findIndex((t) => t.id === on);
  return (
    <div className="seg" role="tablist" aria-label={label} style={{ "--n": tabs.length, "--at": at } as React.CSSProperties}><i aria-hidden="true" />
      {tabs.map((t, i) => <button key={t.id} role="tab" type="button" aria-selected={t.id === on} tabIndex={t.id === on ? 0 : -1} onClick={() => set(t.id)} onKeyDown={(e) => { const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0; if (d) { const n = tabs[(i + d + tabs.length) % tabs.length]; set(n.id); (e.currentTarget.parentElement!.querySelectorAll("[role=tab]")[(i + d + tabs.length) % tabs.length] as HTMLElement).focus(); } }}>{t.label}{t.count ? <b>{t.count}</b> : null}</button>)}
    </div>
  );
}

export function Sheet({ title, close, children }: { title: string; close: () => void; children: ReactNode }) {
  const box = useRef<HTMLDialogElement>(null);
  useEffect(() => { box.current?.showModal(); }, []);
  return (
    <dialog ref={box} className="sheet" onClose={close} onClick={(e) => { if (e.target === box.current) box.current?.close(); }} aria-label={title}>
      <div className="sheet-in"><header><h2>{title}</h2><button type="button" className="round" aria-label="Close" onClick={() => box.current?.close()}><Icon name="close" /></button></header>{children}</div>
    </dialog>
  );
}
