import type { Zone } from "./catalog";

export const TW = 1200;
export const TH = 900;

/** Small repeatable random numbers, so each patrol always gets the same land. */
export function seeded(seed: string) {
  let h = 2166136261;
  for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507) ^ Math.imul(h ^ (h >>> 13), 3266489909);
    h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  };
}

export interface Point {
  x: number;
  y: number;
}
export type Item = Point & { t: "pine" | "oak" | "peak" | "hut" | "tent" | "rock" | "reed"; s: number };

const r1 = (n: number) => Math.round(n * 10) / 10;

export function smooth(points: Point[], closed: boolean): string {
  const n = points.length;
  const at = (i: number) => (closed ? points[(i + n) % n] : points[Math.max(0, Math.min(n - 1, i))]);
  let d = `M${r1(points[0].x)} ${r1(points[0].y)}`;
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const [a, b, c, e] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    d += `C${r1(b.x + (c.x - a.x) / 6)} ${r1(b.y + (c.y - a.y) / 6)} ${r1(c.x - (e.x - b.x) / 6)} ${r1(c.y - (e.y - b.y) / 6)} ${r1(c.x)} ${r1(c.y)}`;
  }
  return closed ? `${d}Z` : d;
}

export interface Territory {
  coast: string;
  meadow: string;
  lake: string;
  river: string;
  fields: { x: number; y: number; r: number }[];
  items: Item[];
  camp: Point;
  riverPoints: Point[];
  /** Height of the ground, in scene units. Below zero is under water. */
  height(x: number, y: number): number;
  depth(x: number, y: number): number;
  place(zone: Zone, n: number): Point;
}

export function makeTerritory(seed: string): Territory {
  const rnd = seeded(seed);
  const flip = rnd() < 0.5 ? -1 : 1;
  const [cx, cy] = [600, 460];
  const p = [rnd() * 6.28, rnd() * 6.28, rnd() * 6.28];
  const edge = (a: number) => 1 + 0.09 * Math.sin(2 * a + p[0]) + 0.07 * Math.sin(3 * a + p[1]) + 0.04 * Math.sin(5 * a + p[2]);
  const ring = (k: number) =>
    Array.from({ length: 30 }, (_, i) => {
      const a = (i / 30) * Math.PI * 2;
      return { x: cx + Math.cos(a) * 455 * edge(a) * k, y: cy + Math.sin(a) * 325 * edge(a) * k };
    });
  const depth = (x: number, y: number) => {
    const [dx, dy] = [(x - cx) / 455, (y - cy) / 325];
    return Math.hypot(dx, dy) / edge(Math.atan2(dy, dx));
  };
  const at = (dx: number, dy: number): Point => ({ x: cx + dx * flip, y: cy + dy });
  const centers: Record<Zone, Point> = {
    mountain: at(-60, -190), forest: at(-280, 10), water: at(235, 95), village: at(245, -110), field: at(-120, 200), camp: at(0, 20),
  };
  const blob = (c: Point, rx: number, ry: number) =>
    smooth(Array.from({ length: 11 }, (_, i) => {
      const a = (i / 11) * Math.PI * 2;
      const k = 0.86 + rnd() * 0.26;
      return { x: c.x + Math.cos(a) * rx * k, y: c.y + Math.sin(a) * ry * k };
    }), true);
  const lake = blob(centers.water, 100, 62);
  const m = centers.mountain;
  const w = centers.water;
  const riverPoints = [{ x: m.x + 20 * flip, y: m.y + 40 }, { x: m.x + 105 * flip, y: m.y + 105 }, { x: w.x - 95 * flip, y: w.y - 75 }, { x: w.x - 50 * flip, y: w.y - 25 }];
  const river = smooth(riverPoints, false);

  const items: Item[] = [];
  const free = (x: number, y: number, gap: number) =>
    depth(x, y) < 0.86 && items.every((i) => Math.hypot(i.x - x, (i.y - y) * 1.4) > gap) &&
    ((x - w.x) / 125) ** 2 + ((y - w.y) / 86) ** 2 > 1 && Math.hypot(x - centers.camp.x, y - centers.camp.y) > 82;
  const scatter = (t: Item["t"], c: Point, rx: number, ry: number, count: number, gap: number, s: [number, number]) => {
    for (let i = 0, made = 0; i < count * 14 && made < count; i++) {
      const a = rnd() * 6.28;
      const k = Math.sqrt(rnd());
      const [x, y] = [c.x + Math.cos(a) * rx * k, c.y + Math.sin(a) * ry * k];
      if (!free(x, y, gap)) continue;
      items.push({ t, x: r1(x), y: r1(y), s: r1(s[0] + rnd() * (s[1] - s[0])) });
      made++;
    }
  };
  scatter("peak", m, 215, 70, 8, 62, [0.85, 1.6]);
  scatter("hut", centers.village, 105, 62, 7, 42, [0.9, 1.15]);
  scatter("pine", centers.forest, 130, 135, 34, 24, [0.75, 1.25]);
  scatter("oak", centers.field, 260, 70, 12, 40, [0.8, 1.15]);
  scatter("pine", { x: cx, y: cy }, 400, 270, 20, 44, [0.6, 1]);
  scatter("rock", { x: cx, y: cy }, 420, 285, 9, 40, [0.7, 1.2]);
  const camp = centers.camp;
  items.push({ t: "tent", x: camp.x - 46, y: camp.y - 8, s: 1 }, { t: "tent", x: camp.x + 46, y: camp.y - 14, s: 0.9 });
  for (let i = 0; i < 5; i++) items.push({ t: "reed", x: r1(w.x + (i - 2) * 30), y: r1(w.y + 58 + rnd() * 10), s: 1 });
  items.sort((a, b) => a.y - b.y);

  const offsets = Array.from({ length: 40 }, (_, i) => {
    const a = i * 2.399 + p[0];
    const k = Math.sqrt((i + 0.6) / 9);
    return { x: Math.cos(a) * 78 * k, y: Math.sin(a) * 50 * k };
  });
  const peaks = items.filter((i) => i.t === "peak");
  const ease = (a: number, b: number, v: number) => {
    const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
    return t * t * (3 - 2 * t);
  };
  const height = (x: number, y: number) => {
    const d = depth(x, y);
    let h = -0.75 * ease(0.985, 1.2, d) + 0.17 * (1 - ease(0.86, 1, d)) + 0.2 * (1 - ease(0.25, 0.88, d));
    if (d < 0.95) h += (Math.sin(x * 0.021 + p[1]) * Math.cos(y * 0.027 + p[2])) * 0.05;
    let mountain = 0;
    for (const k of peaks) {
      const t = 1 - Math.hypot(x - k.x, (y - k.y) * 1.15) / (78 * k.s);
      if (t > 0) mountain = Math.max(mountain, k.s * 1.35 * t ** 1.25);
    }
    h += mountain;
    const e = ((x - w.x) / 112) ** 2 + ((y - w.y) / 76) ** 2;
    if (e < 1.25) h = -0.22 + (h + 0.22) * ease(0.62, 1.25, e);
    return h;
  };
  return {
    height, depth, riverPoints,
    coast: smooth(ring(1), true), meadow: smooth(ring(0.87), true), lake, river, items, camp,
    fields: [0, 1, 2].map((i) => ({ x: centers.field.x + (i - 1) * 62, y: centers.field.y + (i % 2) * 24, r: 24 + rnd() * 10 })),
    place(zone, n) {
      const c = centers[zone];
      const o = offsets[n % offsets.length];
      const base = zone === "camp" ? { x: 0, y: 62 } : { x: 0, y: 0 };
      let q = { x: c.x + o.x + base.x, y: c.y + o.y + base.y };
      for (let i = 0; i < 12 && depth(q.x, q.y) > 0.84; i++) q = { x: q.x + (cx - q.x) * 0.12, y: q.y + (cy - q.y) * 0.12 };
      return { x: r1(q.x), y: r1(q.y) };
    },
  };
}

/** Puts pins in the zone that fits the activity, and keeps them from covering each other. */
export function placePins<T extends { kindZone: Zone }>(land: Territory, list: T[]): (T & Point)[] {
  const used: Point[] = [];
  const count = new Map<Zone, number>();
  return list.map((item) => {
    let spot = land.place(item.kindZone, 0);
    for (let tries = 0; tries < 40; tries++) {
      const n = count.get(item.kindZone) ?? 0;
      count.set(item.kindZone, n + 1);
      spot = land.place(item.kindZone, n);
      if (used.every((u) => Math.hypot(u.x - spot.x, u.y - spot.y) > 58)) break;
    }
    used.push(spot);
    return { ...item, ...spot };
  });
}
