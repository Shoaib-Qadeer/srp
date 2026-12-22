"use client";

import Link from "next/link";
import { useMemo } from "react";
import * as act from "@/app/actions";
import { kind, spice } from "@/lib/catalog";
import type { trail } from "@/lib/service";
import { makeTerritory, placePins, smooth } from "@/lib/territory";
import { niceDate, Problem, SpiceRing } from "./bits";
import { KindIcon } from "./icons";
import { MapStage, MOODS } from "./MapStage";
import { TerritoryArt } from "./scenery";
import { useAction } from "./use-action";

type Data = Awaited<ReturnType<typeof trail>>;

export function TrailView({ seed, name, data }: { seed: string; name: string; data: Data }) {
  const { busy, error, run } = useAction();
  const land = useMemo(() => makeTerritory(seed), [seed]);
  const pins = useMemo(() => placePins(land, data.stops.map((s) => ({ ...s, kindZone: kind(s.kind).zone }))), [land, data.stops]);
  const path = useMemo(() => (pins.length ? smooth([{ x: land.camp.x, y: land.camp.y + 12 }, ...pins], false) : undefined), [pins, land]);
  const next = data.open[0] ? { href: `/activity/${data.open[0].activityId}/reflect`, text: `Continue: ${data.open[0].title}` }
    : data.waiting[0] ? { href: `/activity/${data.waiting[0].id}/reflect`, text: `Look back on: ${data.waiting[0].title}` } : null;

  return (
    <main>
      <MapStage mood={data.mood} width={1200} height={900} focus={land.camp} label="Your trail map" art={<TerritoryArt land={land} trail={path} />}
        overlay={<header className="map-ui map-title"><h1>{name}&apos;s trail</h1><p>{MOODS.find((m) => m.id === data.mood)!.about}</p></header>}>
        {pins.map((p, i) => (
          <Link key={p.id} className={`pin ${p.status === "talking" || p.status === "review" ? "open" : ""}`} style={{ left: p.x, top: p.y, animationDelay: `${i * 90}ms` }}
            href={p.status === "talking" || p.status === "review" ? `/activity/${p.activityId}/reflect` : `/reflection/${p.id}`}>
            <SpiceRing on={p.spices}><KindIcon kind={p.kind} /></SpiceRing><span className="pin-label">{p.title}</span>
          </Link>
        ))}
      </MapStage>
      <div className="page">
        {next && <Link className="button big wide" href={next.href}>{next.text}</Link>}
        {(data.inbox > 0 || data.news > 0) && (
          <Link className="notice" href="/feedback">{data.news > 0 ? "Someone answered your question about what they noticed." : data.inbox === 1 ? "Someone asked what you noticed about them." : `${data.inbox} people asked what you noticed about them.`} <b>Open</b></Link>
        )}
        {data.due.map((d) => (
          <section className="notice stack" key={d.id}>
            <p>A month ago you planned: <b>{d.nextIf ? `If ${d.nextIf}, ` : ""}{d.nextThen}</b></p><p>Did it happen?</p>
            <p className="row">{([["yes", "Yes"], ["partly", "Partly"], ["not_yet", "Not yet"]] as const).map(([v, l]) => <button key={v} className="chip" disabled={busy} onClick={() => run(() => act.answerCheckIn({ reflectionId: d.id, answer: v }))}>{l}</button>)}</p>
          </section>
        ))}
        <Problem text={error} />
        {data.stops.length === 0 && !next && (
          <section className="empty"><h2>Your trail starts with one activity</h2><p>{data.patrol ? "Add something your patrol did, then look back on it." : "Join a patrol to begin."}</p><Link className="button" href={data.patrol ? "/patrol?add=1" : "/welcome"}>{data.patrol ? "Add an activity" : "Find my patrol"}</Link></section>
        )}
        {data.done > 0 && (
          <section>
            <h2>Where your reflections have touched</h2>
            <ul className="compass">{data.spices.map((s) => <li key={s.id} className={s.count ? "" : "off"}><i style={{ background: spice(s.id).color }} /><b>{spice(s.id).label}</b><span>{s.count ? `in ${s.count} of ${data.done}` : "not yet"}</span></li>)}</ul>
            <p className="fine">This is a record, not a score. Nothing here needs to be filled up.</p>
          </section>
        )}
        {data.skills.length > 0 && (
          <section>
            <h2>What you have shown</h2>
            <ul className="skills">{data.skills.map((s) => <li key={s.id}><details><summary><b>{s.label}</b><span>{s.quotes.length === 1 ? "1 example" : `${s.quotes.length} examples`}</span></summary><p>{s.means}</p>{s.quotes.map((q, i) => <blockquote key={i}>{q}</blockquote>)}</details></li>)}</ul>
          </section>
        )}
        {data.stops.length > 0 && (
          <section><h2>Every stop</h2>
            <ul className="list">{[...data.stops].reverse().map((s) => <li key={s.id}><Link href={s.status === "talking" || s.status === "review" ? `/activity/${s.activityId}/reflect` : `/reflection/${s.id}`}><KindIcon kind={s.kind} /><span><b>{s.title}</b><small>{niceDate(s.date)} · {{ talking: "In progress", review: "Ready to read", private: "Private", shared: "Shared" }[s.status]}</small></span></Link></li>)}</ul>
          </section>
        )}
      </div>
    </main>
  );
}
