import { memo } from "react";
import { TH, TW, type Item, type Territory } from "@/lib/territory";
import world from "@/data/world.json";

function Thing({ i }: { i: Item }) {
  const g = `translate(${i.x} ${i.y}) scale(${i.s})`;
  switch (i.t) {
    case "pine":
      return <g transform={g}><ellipse className="m-shade" cx="3" cy="1" rx="13" ry="4" /><path className="m-trunk" d="M-2-6h4V1h-4z" /><path className="m-tree" d="M0-40 11-20H6l9 15h-30l9-15h-5z" /><path className="m-tree-d" d="M0-40 11-20H6l9 15H0z" /></g>;
    case "oak":
      return <g transform={g}><ellipse className="m-shade" cx="3" cy="1" rx="15" ry="4.5" /><path className="m-trunk" d="M-2.5-12h5V1h-5z" /><circle className="m-oak" cx="0" cy="-22" r="14" /><path className="m-oak-d" d="M4-35.4A14 14 0 0 1-7-10 16 16 0 0 0 4-35.4z" /></g>;
    case "peak":
      return <g transform={g}><path className="m-shade" d="M-46 3 60 3 40-8z" /><path className="m-rock" d="M-46 2C-30-22-18-46-2-74 12-50 30-22 48 2z" /><path className="m-rock-d" d="M-2-74C12-50 30-22 48 2H8C2-14 8-26 0-40 4-52-4-60-2-74z" /><path className="m-snow" d="M-2-74c6 10 11 19 16 27l-8-2-6 7-7-7-9 4c5-9 9-18 14-29z" /></g>;
    case "hut":
      return <g transform={g}><ellipse className="m-shade" cx="4" cy="2" rx="19" ry="4" /><path className="m-wall" d="M-13-15h26V2h-26z" /><path className="m-roof" d="M-17-14 0-29l17 15z" /><path className="m-window" d="M-8-10h6v6h-6z" /><path className="m-door" d="M3-10h6V2H3z" /></g>;
    case "tent":
      return <g transform={g}><ellipse className="m-shade" cx="2" cy="2" rx="26" ry="5" /><path className="m-tent" d="M-24 2 0-32 24 2z" /><path className="m-tent-d" d="M0-32 24 2H7z" /><path className="m-window" d="M-7 2 0-20 7 2z" /></g>;
    case "rock":
      return <path transform={g} className="m-stone" d="M-9 1c-2-6 3-10 8-9 6-1 10 4 9 9z" />;
    default:
      return <path transform={g} className="m-reed" d="M-4 2c0-8-1-12-3-16M0 2v-20M4 2c0-8 1-11 4-14" />;
  }
}

export function Campfire({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <defs><radialGradient id="fireglow"><stop offset="0" stopColor="#ffc061" stopOpacity=".95" /><stop offset=".35" stopColor="#ff9b3d" stopOpacity=".45" /><stop offset="1" stopColor="#ff9b3d" stopOpacity="0" /></radialGradient></defs>
      <circle className="m-fireglow" r="125" fill="url(#fireglow)" />
      <path className="m-log" d="M-15 5 15-2M-15-2 15 5" />
      <path className="m-flame a" d="M0-32C4-20 13-16 11-5 9 3-9 3-11-5-12-13-3-16 0-32z" />
      <path className="m-flame b" d="M1-19c2 7 6 9 5 14S-6 0-6-5s5-6 7-14z" />
      {[0, 1, 2].map((i) => <circle key={i} className="m-smoke" cx={i * 3 - 3} cy="-34" r="5" style={{ animationDelay: `${i * -1.7}s` }} />)}
    </g>
  );
}

const Ripples = ({ d }: { d: string }) => (
  <>
    <path className="m-ripple r3" d={d} />
    <path className="m-ripple r2" d={d} />
    <path className="m-ripple r1" d={d} />
  </>
);

function Waves({ w, h, n }: { w: number; h: number; n: number }) {
  return <>{Array.from({ length: n }, (_, i) => {
    const x = ((i * 377) % 1000) / 1000 * w;
    const y = ((i * 613) % 1000) / 1000 * h;
    return <path key={i} className="m-wave" style={{ animationDelay: `${-(i % 7)}s` }} d={`M${x} ${y}q7-6 14 0t14 0`} />;
  })}</>;
}

export const TerritoryArt = memo(function TerritoryArt({ land, trail }: { land: Territory; trail?: string }) {
  return (
    <svg className="art" viewBox={`0 0 ${TW} ${TH}`} aria-hidden="true">
      <Waves w={TW} h={TH} n={26} />
      <Ripples d={land.coast} />
      <path className="m-sand" d={land.coast} />
      <path className="m-land" d={land.meadow} />
      <g className="m-field">{land.fields.map((f, i) => <path key={i} d={`M${f.x - f.r} ${f.y}l${f.r}-${f.r * 0.6} ${f.r} ${f.r * 0.6}-${f.r} ${f.r * 0.6}z`} />)}</g>
      <path className="m-river" d={land.river} />
      <path className="m-lake" d={land.lake} />
      <path className="m-flow" d={land.river} />
      {trail && <path className="m-trail" d={trail} />}
      {land.items.map((i, k) => <Thing key={k} i={i} />)}
      <Campfire x={land.camp.x} y={land.camp.y} />
    </svg>
  );
});

export const WorldArt = memo(function WorldArt() {
  return (
    <svg className="art world" viewBox={`0 0 ${world.width} ${world.height}`} aria-hidden="true">
      <Waves w={world.width} h={world.height} n={40} />
      <Ripples d={world.land} />
      <path className="m-land-drop" d={world.land} />
      <path className="m-land" d={world.land} />
      {world.decor.map(([x, y, t], i) => {
        const g = `translate(${x} ${y}) scale(.55)`;
        if (t === "p" || t === "s") return <path key={i} transform={g} className={t === "s" ? "m-snow" : "m-tree"} d="M0-26 11-4h-22z" />;
        if (t === "t") return <circle key={i} transform={g} className="m-oak" cy="-9" r="9" />;
        if (t === "m") return <g key={i} transform={g}><path className="m-rock" d="M-18 0 0-28 18 0z" /><path className="m-rock-d" d="M0-28 18 0H4z" /></g>;
        return <path key={i} transform={g} className="m-dune" d="M-16 0q8-12 16-6t16 6" />;
      })}
      <g className="m-ship"><path className="m-hull" d="M-14 0h28l-5 8h-18z" /><path className="m-sail" d="M-1-3v-22L-13-3zM2-3v-18l10 18z" /></g>
      <g className="m-ship two"><path className="m-hull" d="M-14 0h28l-5 8h-18z" /><path className="m-sail" d="M-1-3v-22L-13-3zM2-3v-18l10 18z" /></g>
    </svg>
  );
});
