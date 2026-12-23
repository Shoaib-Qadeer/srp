import type { ReactNode } from "react";

const line = { fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round" } as const;

const KIND: Record<string, ReactNode> = {
  hike: <path d="M3 19 9 8l3.5 6L15 10l6 9ZM9 8l1.8 3" />,
  camp: <path d="M12 4 3 19h18L12 4Zm0 7-3.5 8M12 11l3.5 8M12 4l-1.4-1.6M12 4l1.4-1.6" />,
  water: <path d="M3 9c2-2 4-2 6 0s4 2 6 0 4-2 6 0M3 14c2-2 4-2 6 0s4 2 6 0 4-2 6 0M3 19c2-2 4-2 6 0s4 2 6 0 4-2 6 0" />,
  nature: <path d="M5 19C4 10 9 5 20 4c0 11-5 16-12 14M5 20c1-5 4-8 9-10" />,
  service: <path d="M12 20S4 15 4 9.2A4.2 4.2 0 0 1 12 7a4.2 4.2 0 0 1 8 2.2C20 15 12 20 12 20Z" />,
  build: <path d="m14 7 3-3 4 4-3 3M14 7l4 4M15.5 9.5 5 20l-2-2L13.5 7.5" />,
  games: <><circle cx="12" cy="12" r="8.5" /><path d="M12 3.5v17M3.5 12h17M6 6c3 3 3 9 0 12M18 6c-3 3-3 9 0 12" /></>,
  event: <path d="M6 21V4c4-2 6 2 12 0v9c-6 2-8-2-12 0" />,
};
export function KindIcon({ kind, size = 22 }: { kind: string; size?: number }) {
  return <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" {...line}>{KIND[kind] ?? KIND.camp}</svg>;
}

const EMBLEM: Record<string, ReactNode> = {
  flame: <path d="M12 2c1 4 6 6 6 12a6 6 0 0 1-12 0c0-3 2-4 2.5-7C10 8 11 5 12 2Z" />,
  pine: <path d="m12 2 5 7h-3l5 7h-6v6h-2v-6H5l5-7H7l5-7Z" />,
  star: <path d="m12 2 3 6.6 7 .8-5.2 4.8 1.4 7L12 17.7 5.8 21.2l1.4-7L2 9.4l7-.8L12 2Z" />,
  wave: <path d="M2 16C5 6 13 4 17 9c-4-1-6 2-4 4s6 1 9-1c0 5-4 9-10 9-5 0-8-2-10-5Z" />,
  peak: <path d="M1 20 9 5l4 7 2-3 8 11H1Zm8-10-2 4 2-1 2 1-2-4Z" />,
  leaf: <path d="M4 20C2 9 9 3 21 3c0 13-6 18-14 16l5-8-8 9Z" />,
  moon: <path d="M20 15A9 9 0 1 1 10 3a7 7 0 0 0 10 12Z" />,
  sun: <><circle cx="12" cy="12" r="5" /><path d="M12 1v4M12 19v4M1 12h4M19 12h4M4 4l3 3M17 17l3 3M20 4l-3 3M7 17l-3 3" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" /></>,
};
export function Emblem({ id, size = 24 }: { id: string; size?: number }) {
  return <svg viewBox="0 0 24 24" width={size} height={size} fill="currentColor" aria-hidden="true">{EMBLEM[id] ?? EMBLEM.flame}</svg>;
}

const UI: Record<string, ReactNode> = {
  plus: <path d="M12 5v14M5 12h14" />,
  minus: <path d="M5 12h14" />,
  back: <path d="M15 5l-7 7 7 7" />,
  send: <path d="M5 12h13M12 5l7 7-7 7" />,
  lock: <><rect x="5" y="11" width="14" height="9" rx="2" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></>,
  trail: <path d="M5 20c6 0 1-7 7-7s1-8 7-9M5 20h.01M19 4h.01" />,
  patrol: <path d="M12 4 3 19h18L12 4Zm0 8-3 7M12 12l3 7" />,
  world: <><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18" /></>,
  people: <path d="M4 20c0-4 2-6 5-6s5 2 5 6M9 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM16 14c3 0 4 2 4 5M15 5a3 3 0 0 1 0 6" />,
  me: <path d="M5 21c0-5 3-7 7-7s7 2 7 7M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z" />,
  camera: <><path d="M4 8h3l2-3h6l2 3h3v11H4Z" /><circle cx="12" cy="13" r="3.5" /></>,
  pen: <path d="M4 20l1-5L16 4l4 4L9 19l-5 1ZM13 7l4 4" />,
  target: <><circle cx="12" cy="12" r="8.5" /><circle cx="12" cy="12" r="3" /></>,
  mic: <><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5 11a7 7 0 0 0 14 0M12 18v3" /></>,
  check: <path d="m5 12 5 5 9-10" />,
  play: <path d="M8 5v14l11-7Z" fill="currentColor" />,
  heart: <path d="M12 20S4 15 4 9.2A4.2 4.2 0 0 1 12 7a4.2 4.2 0 0 1 8 2.2C20 15 12 20 12 20Z" />,
  search: <><circle cx="11" cy="11" r="6.5" /><path d="m16 16 5 5" /></>,
  flame: <path d="M12 3c1 4 6 6 6 11a6 6 0 0 1-12 0c0-3 2-4 3-6 1 1 2 1 2 2 1-2 1-4 1-7Z" />,
  science: <><path d="M9 3h6M10 3v6L5 18c-1 2 0 3 2 3h10c2 0 3-1 2-3l-5-9V3" /><path d="M7.5 15h9" /></>,
  half: <path d="M5 9c3-3 5 3 8 0s4-1 6 0M5 15c3-3 5 3 8 0s4-1 6 0" />,
  copy: <><rect x="8" y="8" width="12" height="12" rx="2" /><path d="M16 8V4H4v12h4" /></>,
  close: <path d="M6 6l12 12M18 6 6 18" />,
  reset: <path d="M4 9V4h5M20 15v5h-5M4 4l6 6M20 20l-6-6" />,
};
export function Icon({ name, size = 22 }: { name: keyof typeof UI | string; size?: number }) {
  return <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" {...line}>{UI[name]}</svg>;
}
