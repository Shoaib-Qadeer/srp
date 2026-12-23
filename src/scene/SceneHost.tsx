"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { SpiceRing } from "@/components/bits";
import { Emblem, Icon, KindIcon } from "@/components/icons";
import type { Mood } from "@/lib/types";
import type { Engine } from "./engine";
import { chooseMood, useSceneState } from "./store";

export const MOODS: { id: Mood; label: string; about: string }[] = [
  { id: "dawn", label: "Dawn", about: "A new trail is about to start" },
  { id: "day", label: "Daylight", about: "Everything is up to date" },
  { id: "golden", label: "Golden hour", about: "An adventure is waiting for you" },
  { id: "campfire", label: "Campfire", about: "Someone has something to tell you" },
  { id: "aurora", label: "Aurora", about: "Something new was just finished" },
];

/** Closest two pins may stand, in pixels. */
const GAP = 54;

export function SceneHost() {
  const { view, chosen, insets } = useSceneState();
  const canvas = useRef<HTMLCanvasElement>(null);
  const engine = useRef<Engine | null>(null);
  const pins = useRef(new Map<string, HTMLElement>());
  const [ready, setReady] = useState<"wait" | "yes" | "no">("wait");
  const [menu, setMenu] = useState(false);
  const path = usePathname();
  const latest = useRef({ view, chosen, insets });
  latest.current = { view, chosen, insets };

  useEffect(() => {
    let gone = false;
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    import("./engine").then(({ Engine }) => {
      if (gone) return;
      try {
        const e = new Engine(canvas.current!, calm);
        engine.current = e;
        e.onSlow = () => { document.documentElement.dataset.lite = "1"; };
        e.onPins = (at) => {
          const shown = [...pins.current].map(([id, el]) => ({ el, ...(at.get(id) ?? { x: 0, y: 0, seen: false }) }));
          const live = shown.filter((p) => p.seen);
          // Pins that land on the same spot step aside for each other.
          for (let n = 0; n < 5; n++) live.forEach((a, i) => live.slice(i + 1).forEach((b) => {
            const dx = b.x - a.x || 0.5, dy = b.y - a.y || 0.5, far = Math.hypot(dx, dy);
            if (far < GAP) { const k = (GAP - far) / far / 2; a.x -= dx * k; a.y -= dy * k; b.x += dx * k; b.y += dy * k; }
          }));
          // A name shows only where it doesn't cover another pin or name.
          const taken: { x: number; y: number }[] = [];
          for (const p of live) {
            const y = p.y + 36;
            const free = !taken.some((t) => Math.abs(t.x - p.x) < 134 && Math.abs(t.y - y) < 24) && !live.some((o) => o !== p && Math.abs(o.x - p.x) < 88 && Math.abs(o.y - 12 - y) < 34);
            if (free) taken.push({ x: p.x, y });
            p.el.classList.toggle("bare", !free);
          }
          for (const p of shown) {
            p.el.style.visibility = p.seen ? "visible" : "hidden";
            if (p.seen) p.el.style.transform = `translate3d(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px,0) translate(-50%,-50%)`;
          }
        };
        const l = latest.current;
        e.setInsets(l.insets);
        e.set({ ...l.view, mood: l.chosen ?? l.view.mood });
        e.start();
        setReady("yes");
        // For automated checks: draws one still picture on request.
        (window as unknown as { __srp?: unknown }).__srp = e;
      } catch { setReady("no"); }
    }).catch(() => setReady("no"));
    const size = () => engine.current?.resize();
    const seen = () => (document.hidden ? engine.current?.stop() : engine.current?.start());
    addEventListener("resize", size);
    document.addEventListener("visibilitychange", seen);
    return () => { gone = true; removeEventListener("resize", size); document.removeEventListener("visibilitychange", seen); engine.current?.dispose(); engine.current = null; };
  }, []);

  useEffect(() => { engine.current?.set({ ...view, mood: chosen ?? view.mood }); }, [view, chosen]);
  useEffect(() => { engine.current?.setInsets(insets); }, [insets]);
  useEffect(() => { setMenu(false); }, [path]);

  const held = useRef(new Map<number, { x: number; y: number }>());
  const move = (e: React.PointerEvent) => {
    const was = held.current.get(e.pointerId);
    if (!was) return;
    const other = [...held.current].find(([id]) => id !== e.pointerId)?.[1];
    if (other) engine.current?.zoom((Math.hypot(e.clientX - other.x, e.clientY - other.y) || 1) / (Math.hypot(was.x - other.x, was.y - other.y) || 1));
    else engine.current?.turn(e.clientX - was.x, e.pointerType === "touch" && view.mode !== "globe" ? 0 : e.clientY - was.y);
    held.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
  };
  const drop = (e: React.PointerEvent) => held.current.delete(e.pointerId);
  const mood = chosen ?? view.mood;
  const tools = !["/", "/welcome"].includes(path) && !path.endsWith("/reflect") && !path.endsWith("/campfire");

  return (
    <>
      <div className={`world ${ready}`} aria-hidden="true">
        <canvas ref={canvas} onPointerDown={(e) => { held.current.set(e.pointerId, { x: e.clientX, y: e.clientY }); e.currentTarget.setPointerCapture(e.pointerId); }} onPointerMove={move} onPointerUp={drop} onPointerCancel={drop}
          onWheel={(e) => engine.current?.zoom(Math.exp(-e.deltaY / 700))} />
        <i className="veil" key={view.mode + view.seed} />
      </div>
      {ready === "yes" && (
        <nav className={`pins ${view.pins.length > 9 ? "many" : ""}`} aria-label="Places on the map">
          {view.pins.map((p) => {
            const inner = <><SpiceRing on={p.spices} size={46}>{p.emblem ? <Emblem id={p.emblem} size={19} /> : <KindIcon kind={p.kind ?? "camp"} size={20} />}</SpiceRing><span>{p.label}</span></>;
            const common = { ref: (el: HTMLElement | null) => { if (el) pins.current.set(p.id, el); else pins.current.delete(p.id); }, className: `pin ${p.tone ?? ""} ${view.focus === p.id ? "on" : ""}`, "aria-label": p.label };
            return p.href ? <Link key={p.id} href={p.href} {...common}>{inner}</Link> : <button key={p.id} type="button" onClick={p.onPick} {...common}>{inner}</button>;
          })}
        </nav>
      )}
      {tools && ready === "yes" && (
        <div className="tools glass">
          <button type="button" aria-label="Zoom in" onClick={() => engine.current?.zoom(1.35)}><Icon name="plus" size={19} /></button>
          <button type="button" aria-label="Zoom out" onClick={() => engine.current?.zoom(1 / 1.35)}><Icon name="minus" size={19} /></button>
          {view.mode !== "globe" && <button type="button" aria-expanded={menu} aria-label={`Light: ${MOODS.find((m) => m.id === mood)!.label}. Change it`} onClick={() => setMenu(!menu)}><i className="dot" data-dot={mood} /></button>}
          {menu && <div className="moods glass" role="group" aria-label="Light on the island">{MOODS.map((m) => <button type="button" key={m.id} aria-pressed={m.id === mood} onClick={() => { chooseMood(m.id === view.mood ? null : m.id); setMenu(false); }}><i className="dot" data-dot={m.id} /><span><b>{m.label}</b><small>{m.id === view.mood ? `Now: ${m.about.toLowerCase()}` : m.about}</small></span></button>)}</div>}
        </div>
      )}
    </>
  );
}
