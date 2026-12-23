import * as T from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { SPICES, type SpiceId } from "@/lib/catalog";

type V3 = [number, number, number];
interface At { at?: V3; turn?: V3; size?: V3 | number }

/** One colored piece of a model. Pieces are merged, so each model is a single draw. */
export function piece(geo: T.BufferGeometry, color: string, { at = [0, 0, 0], turn = [0, 0, 0], size = 1 }: At = {}) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  const s = typeof size === "number" ? [size, size, size] : size;
  g.applyMatrix4(new T.Matrix4().compose(new T.Vector3(...at), new T.Quaternion().setFromEuler(new T.Euler(...turn)), new T.Vector3(s[0], s[1], s[2])));
  const c = new T.Color(color);
  const n = g.attributes.position.count;
  const colors = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) colors.set([c.r, c.g, c.b], i * 3);
  g.setAttribute("color", new T.BufferAttribute(colors, 3));
  g.deleteAttribute("uv");
  return g;
}
export const join = (...parts: T.BufferGeometry[]) => mergeGeometries(parts)!;

const cone = (r: number, h: number, n = 6) => new T.ConeGeometry(r, h, n);
const tube = (a: number, b: number, h: number, n = 6) => new T.CylinderGeometry(a, b, h, n);
const box = (x: number, y: number, z: number) => new T.BoxGeometry(x, y, z);
const rock = (r: number) => new T.IcosahedronGeometry(r, 0);

export const pine = () => join(
  piece(tube(0.022, 0.03, 0.12, 5), "#7a4a2e", { at: [0, 0.06, 0] }),
  piece(cone(0.15, 0.24), "#1f8a5b", { at: [0, 0.21, 0] }), piece(cone(0.12, 0.2), "#2ba36a", { at: [0, 0.32, 0], turn: [0, 0.5, 0] }), piece(cone(0.08, 0.17), "#43bf7b", { at: [0, 0.43, 0] }));
export const oak = (leaf: string) => join(
  piece(tube(0.025, 0.035, 0.16, 5), "#7a4a2e", { at: [0, 0.08, 0] }),
  piece(rock(0.15), leaf, { at: [0, 0.27, 0] }), piece(rock(0.1), leaf, { at: [0.1, 0.21, 0.03] }), piece(rock(0.09), leaf, { at: [-0.09, 0.22, -0.04] }));
export const boulder = () => piece(rock(0.09), "#9aa0b8", { at: [0, 0.03, 0], size: [1.2, 0.8, 1] });
export const flower = (c: string) => join(piece(tube(0.006, 0.006, 0.07, 4), "#2c9a55", { at: [0, 0.035, 0] }), piece(rock(0.026), c, { at: [0, 0.08, 0] }));

export const house = (wall: string, roof: string) => join(
  piece(box(0.3, 0.2, 0.24), wall, { at: [0, 0.1, 0] }),
  piece(new T.CylinderGeometry(0.001, 0.235, 0.17, 4), roof, { at: [0, 0.285, 0], turn: [0, Math.PI / 4, 0], size: [1.08, 1, 0.9] }),
  piece(box(0.04, 0.12, 0.04), "#8a5a4a", { at: [0.09, 0.31, 0.03] }), piece(box(0.06, 0.11, 0.01), "#6b3f2c", { at: [0.07, 0.055, 0.122] }));
export const windows = () => join(piece(box(0.06, 0.06, 0.01), "#ffffff", { at: [-0.06, 0.11, 0.122] }), piece(box(0.01, 0.06, 0.06), "#ffffff", { at: [0.152, 0.11, 0] }), piece(box(0.01, 0.06, 0.06), "#ffffff", { at: [-0.152, 0.11, 0] }));
export const tent = (a: string, b: string) => join(
  piece(cone(0.23, 0.28, 4), a, { at: [0, 0.14, 0], turn: [0, Math.PI / 4, 0] }), piece(cone(0.09, 0.17, 3), b, { at: [0, 0.075, 0.115], turn: [0.1, 0, 0] }), piece(tube(0.006, 0.006, 0.1, 4), "#7a4a2e", { at: [0, 0.31, 0] }));
export const boat = () => join(
  piece(box(0.3, 0.07, 0.12), "#a85a32", { at: [0, 0.03, 0] }), piece(cone(0.06, 0.12, 4), "#a85a32", { at: [0.2, 0.03, 0], turn: [0, 0, -Math.PI / 2] }),
  piece(tube(0.008, 0.008, 0.4, 4), "#6b3f2c", { at: [0, 0.24, 0] }), piece(new T.ConeGeometry(0.15, 0.32, 3), "#fff7ea", { at: [0.02, 0.25, 0], size: [1, 1, 0.12] }));
export const deer = () => join(
  piece(box(0.13, 0.07, 0.055), "#b9794a", { at: [0, 0.12, 0] }), piece(box(0.035, 0.1, 0.035), "#b9794a", { at: [0.07, 0.18, 0], turn: [0, 0, -0.3] }), piece(box(0.06, 0.04, 0.035), "#c98a58", { at: [0.105, 0.23, 0] }),
  ...[[0.05, 0.02], [0.05, -0.02], [-0.05, 0.02], [-0.05, -0.02]].map(([x, z]) => piece(box(0.014, 0.1, 0.014), "#8a5636", { at: [x, 0.05, z] })),
  piece(tube(0.004, 0.006, 0.08, 4), "#e8d2b0", { at: [0.085, 0.28, 0.015], turn: [0.4, 0, 0] }), piece(tube(0.004, 0.006, 0.08, 4), "#e8d2b0", { at: [0.085, 0.28, -0.015], turn: [-0.4, 0, 0] }));
export const scout = (shirt: string, skin: string) => join(
  piece(tube(0.022, 0.028, 0.07, 6), "#3f4a78", { at: [0, 0.035, 0] }), piece(tube(0.026, 0.038, 0.09, 7), shirt, { at: [0, 0.11, 0] }), piece(cone(0.03, 0.035, 5), "#ffd23f", { at: [0, 0.145, 0.014], turn: [Math.PI, 0, 0] }),
  piece(new T.IcosahedronGeometry(0.034, 1), skin, { at: [0, 0.19, 0] }), piece(tube(0.055, 0.055, 0.008, 10), "#7a5230", { at: [0, 0.21, 0] }), piece(tube(0.024, 0.032, 0.035, 8), "#7a5230", { at: [0, 0.23, 0] }), piece(box(0.05, 0.065, 0.03), "#ef6a3a", { at: [0, 0.12, -0.04] }));
export const logs = () => join(...[0, 1, 2].map((i) => piece(tube(0.018, 0.018, 0.22, 6), "#7a4a2e", { at: [0, 0.025, 0], turn: [Math.PI / 2, (i * Math.PI) / 3, 0] })), ...Array.from({ length: 8 }, (_, i) => piece(rock(0.025), "#8d93a8", { at: [Math.cos(i * 0.785) * 0.13, 0.012, Math.sin(i * 0.785) * 0.13] })));
export const seats = () => join(...Array.from({ length: 5 }, (_, i) => { const a = i * 1.257 + 0.5; return piece(tube(0.03, 0.03, 0.2, 7), "#9a6238", { at: [Math.cos(a) * 0.38, 0.03, Math.sin(a) * 0.38], turn: [Math.PI / 2, 0, a] }); }));
export const flameShape = () => { const g = new T.ConeGeometry(0.07, 0.22, 6, 3); g.translate(0, 0.11, 0); return g; };
export const puff = () => join(piece(rock(0.34), "#ffffff"), piece(rock(0.26), "#ffffff", { at: [0.32, -0.04, 0.04] }), piece(rock(0.22), "#ffffff", { at: [-0.32, -0.05, -0.03] }), piece(rock(0.2), "#ffffff", { at: [0.08, 0.12, 0.2] }));

const color = Object.fromEntries(SPICES.map((s) => [s.id, s.color])) as Record<SpiceId, string>;
/** Something is built on the island when a dimension first appears in a shared reflection. */
export const LANDMARKS: Record<SpiceId, { name: string; shape: () => T.BufferGeometry }> = {
  social: { name: "Gathering table", shape: () => join(piece(box(0.5, 0.025, 0.16), "#c98a4e", { at: [0, 0.13, 0] }), piece(box(0.03, 0.12, 0.12), "#8a5636", { at: [-0.18, 0.06, 0] }), piece(box(0.03, 0.12, 0.12), "#8a5636", { at: [0.18, 0.06, 0] }), piece(box(0.5, 0.02, 0.06), "#a86f3e", { at: [0, 0.07, 0.15] }), piece(box(0.5, 0.02, 0.06), "#a86f3e", { at: [0, 0.07, -0.15] }), piece(tube(0.008, 0.008, 0.5, 4), "#8a5636", { at: [-0.28, 0.25, 0] }), piece(tube(0.008, 0.008, 0.5, 4), "#8a5636", { at: [0.28, 0.25, 0] }), ...Array.from({ length: 7 }, (_, i) => piece(cone(0.026, 0.06, 3), i % 2 ? "#ffd23f" : color.social, { at: [-0.24 + i * 0.08, 0.45 - Math.sin((i / 6) * Math.PI) * 0.06, 0], turn: [Math.PI, 0, 0] }))) },
  physical: { name: "Climbing tower", shape: () => join(...[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, z]) => piece(tube(0.014, 0.018, 0.62, 5), "#9a6238", { at: [x * 0.12, 0.31, z * 0.12] })), piece(box(0.3, 0.02, 0.3), "#c98a4e", { at: [0, 0.4, 0] }), piece(cone(0.24, 0.18, 4), color.physical, { at: [0, 0.71, 0], turn: [0, Math.PI / 4, 0] }), ...Array.from({ length: 5 }, (_, i) => piece(box(0.2, 0.012, 0.012), "#fff7ea", { at: [0, 0.06 + i * 0.07, 0.13] }))) },
  intellectual: { name: "Observatory", shape: () => join(piece(tube(0.17, 0.19, 0.22, 10), "#f3eefc", { at: [0, 0.11, 0] }), piece(new T.SphereGeometry(0.175, 10, 5, 0, 6.3, 0, 1.57), color.intellectual, { at: [0, 0.22, 0] }), piece(tube(0.03, 0.038, 0.26, 8), "#ffd23f", { at: [0.09, 0.36, 0.05], turn: [0.35, 0, -0.75] }), piece(box(0.07, 0.12, 0.02), "#4a2f6a", { at: [0, 0.06, 0.18] })) },
  character: { name: "Lighthouse", shape: () => join(piece(tube(0.1, 0.13, 0.2, 9), "#ffffff", { at: [0, 0.1, 0] }), piece(tube(0.088, 0.1, 0.16, 9), "#ef5a3a", { at: [0, 0.28, 0] }), piece(tube(0.075, 0.088, 0.16, 9), "#ffffff", { at: [0, 0.44, 0] }), piece(tube(0.05, 0.05, 0.09, 8), "#ffe27a", { at: [0, 0.565, 0] }), piece(cone(0.085, 0.1, 9), "#ef5a3a", { at: [0, 0.66, 0] })) },
  emotional: { name: "Garden", shape: () => join(...Array.from({ length: 22 }, (_, i) => { const a = i * 2.4; const r = 0.05 * Math.sqrt(i + 0.5); const c = ["#ff6f9c", "#ffd23f", "#ffffff", "#b06fe8", color.emotional][i % 5]; const f = flower(c); f.applyMatrix4(new T.Matrix4().makeScale(1.35, 1.35, 1.35)); f.translate(Math.cos(a) * r, 0, Math.sin(a) * r); return f; }), piece(new T.TorusGeometry(0.15, 0.012, 5, 14, Math.PI), "#fff7ea", { at: [0, 0.05, -0.22], size: [1, 1.7, 1] })) },
  spiritual: { name: "Standing stones", shape: () => join(...Array.from({ length: 7 }, (_, i) => { const a = (i / 7) * 6.283; return piece(box(0.055, 0.2 + (i % 3) * 0.045, 0.035), i % 2 ? "#a8b4c8" : "#8fa0b8", { at: [Math.cos(a) * 0.22, 0.11, Math.sin(a) * 0.22], turn: [0, -a + 1.57, 0.05 * (i % 2 ? 1 : -1)] }); }), piece(rock(0.05), color.spiritual, { at: [0, 0.08, 0] })) },
};
