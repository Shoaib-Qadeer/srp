"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import type { Mood } from "@/lib/service";
import { Icon } from "./icons";

export const MOODS: { id: Mood; label: string; about: string }[] = [
  { id: "dawn", label: "Dawn", about: "A new trail is about to start" },
  { id: "day", label: "Daylight", about: "Everything is up to date" },
  { id: "golden", label: "Golden hour", about: "An activity is waiting for you" },
  { id: "campfire", label: "Campfire", about: "Someone in your patrol has something to share" },
  { id: "aurora", label: "Aurora", about: "Something new was finished recently" },
];

const useIsoLayout = typeof window === "undefined" ? useEffect : useLayoutEffect;

interface Props {
  mood: Mood;
  width: number;
  height: number;
  label: string;
  art: ReactNode;
  children?: ReactNode;
  overlay?: ReactNode;
  focus?: { x: number; y: number };
  className?: string;
  still?: boolean;
}

/** A map that can be dragged, pinched and zoomed. Its light follows the mood. */
export function MapStage({ mood, width, height, label, art, children, overlay, focus, className = "", still }: Props) {
  const [chosen, setChosen] = useState<Mood | null>(null);
  const [open, setOpen] = useState(false);
  const stage = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  const view = useRef({ x: 0, y: 0, k: 1, base: 1 });
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const moved = useRef(false);

  const apply = useCallback(() => {
    const box = stage.current;
    const el = inner.current;
    if (!box || !el) return;
    const v = view.current;
    const s = v.base * v.k;
    const [w, h] = [width * s, height * s];
    // The sea goes on past the drawing, so pins near an edge can move clear of the title.
    const sea = 90;
    v.x = w <= box.clientWidth ? (box.clientWidth - w) / 2 : Math.min(sea, Math.max(box.clientWidth - w - sea, v.x));
    v.y = h <= box.clientHeight ? (box.clientHeight - h) / 2 : Math.min(sea, Math.max(box.clientHeight - h - sea, v.y));
    el.style.transform = `translate3d(${v.x}px, ${v.y}px, 0) scale(${s})`;
    el.style.setProperty("--inv", String(1 / s));
  }, [width, height]);

  const fit = useCallback(() => {
    const box = stage.current;
    if (!box) return;
    const v = view.current;
    // Wide screens show the whole map. Phones fill the height and start at the focus point.
    v.base = box.clientWidth / box.clientHeight > width / height ? box.clientHeight / height : Math.max(box.clientWidth / width, box.clientHeight / height);
    v.k = 1;
    const f = focus ?? { x: width / 2, y: height / 2 };
    v.x = box.clientWidth / 2 - f.x * v.base;
    v.y = box.clientHeight / 2 - f.y * v.base;
    apply();
  }, [apply, width, height, focus?.x, focus?.y]); // eslint-disable-line

  useIsoLayout(() => {
    fit();
    let last = 0;
    const watch = new ResizeObserver(([e]) => {
      if (Math.abs(e.contentRect.width - last) > 1) fit();
      last = e.contentRect.width;
    });
    watch.observe(stage.current!);
    return () => watch.disconnect();
  }, [fit]);

  const zoom = useCallback((by: number, px?: number, py?: number) => {
    const box = stage.current!;
    const v = view.current;
    const k = Math.min(4, Math.max(1, v.k * by));
    const [cx, cy] = [px ?? box.clientWidth / 2, py ?? box.clientHeight / 2];
    v.x = cx - ((cx - v.x) * k) / v.k;
    v.y = cy - ((cy - v.y) * k) / v.k;
    v.k = k;
    apply();
  }, [apply]);

  useEffect(() => {
    const box = stage.current!;
    const wheel = (e: WheelEvent) => {
      // Plain scrolling still moves the page. Ctrl, Cmd or a trackpad pinch zooms.
      if (!e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      const r = box.getBoundingClientRect();
      zoom(Math.exp(-e.deltaY / 200), e.clientX - r.left, e.clientY - r.top);
    };
    box.addEventListener("wheel", wheel, { passive: false });
    return () => box.removeEventListener("wheel", wheel);
  }, [zoom]);

  const now = chosen ?? mood;
  const night = now === "campfire" || now === "aurora";
  const drag = still ? {} : {
    onPointerDown: (e: React.PointerEvent) => {
      if ((e.target as HTMLElement).closest(".map-ui")) return;
      pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
      moved.current = false;
    },
    onPointerMove: (e: React.PointerEvent) => {
      const was = pointers.current.get(e.pointerId);
      if (!was) return;
      const all = [...pointers.current.entries()];
      const other = all.find(([id]) => id !== e.pointerId)?.[1];
      if (other) {
        const r = stage.current!.getBoundingClientRect();
        const before = Math.hypot(was.x - other.x, was.y - other.y) || 1;
        const after = Math.hypot(e.clientX - other.x, e.clientY - other.y);
        zoom(after / before, (e.clientX + other.x) / 2 - r.left, (e.clientY + other.y) / 2 - r.top);
        moved.current = true;
      } else {
        const [dx, dy] = [e.clientX - was.x, e.clientY - was.y];
        if (!moved.current && Math.hypot(dx, dy) < 6) return;
        if (!moved.current) stage.current!.setPointerCapture(e.pointerId);
        moved.current = true;
        view.current.x += dx;
        view.current.y += dy;
        apply();
      }
      pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    },
    onPointerUp: (e: React.PointerEvent) => pointers.current.delete(e.pointerId),
    onPointerCancel: (e: React.PointerEvent) => pointers.current.delete(e.pointerId),
    onClickCapture: (e: React.MouseEvent) => {
      if (moved.current && !(e.target as HTMLElement).closest(".map-ui")) { e.preventDefault(); e.stopPropagation(); }
      moved.current = false;
    },
  };

  return (
    <section className={`stage ${still ? "still" : ""} ${className}`} data-mood={now} ref={stage} aria-label={label} {...drag}>
      <div className="stage-inner" ref={inner} style={{ width, height }}>
        {art}
        <div className="pins">{children}</div>
      </div>
      <div className="sky" aria-hidden="true">
        <i className="wash" />
        {[0, 1, 2].map((i) => <i key={i} className={`cloud c${i}`} />)}
        {night && Array.from({ length: 14 }, (_, i) => <i key={i} className="firefly" style={{ left: `${(i * 37) % 97}%`, top: `${18 + ((i * 53) % 74)}%`, animationDelay: `${-i * 0.9}s` }} />)}
        <i className="ribbon one" /><i className="ribbon two" />
      </div>
      {overlay}
      {!still && (
        <div className="map-ui map-tools">
          <button type="button" onClick={() => zoom(1.5)} aria-label="Zoom in"><Icon name="plus" size={20} /></button>
          <button type="button" onClick={() => zoom(1 / 1.5)} aria-label="Zoom out"><Icon name="minus" size={20} /></button>
          <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} aria-label={`Light: ${MOODS.find((m) => m.id === now)!.label}. Change it`}><i className="mood-dot" data-dot={now} /></button>
        </div>
      )}
      {open && (
        <div className="map-ui mood-menu" role="group" aria-label="Light on the map">
          {MOODS.map((m) => (
            <button key={m.id} type="button" aria-pressed={m.id === now} onClick={() => { setChosen(m.id === mood ? null : m.id); setOpen(false); }}>
              <i className="mood-dot" data-dot={m.id} /><span><b>{m.label}{m.id === mood ? " (now)" : ""}</b><small>{m.about}</small></span>
            </button>
          ))}
        </div>
      )}
    </section>
  );
}
