"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import * as act from "@/app/actions";
import { KINDS, kind } from "@/lib/catalog";
import type { patrolView } from "@/lib/service";
import { makeTerritory, placePins } from "@/lib/territory";
import { niceDate, Problem, Sdgs, SpiceRing, SpiceTags } from "./bits";
import { Emblem, Icon, KindIcon } from "./icons";
import { MapStage, MOODS } from "./MapStage";
import { TerritoryArt } from "./scenery";
import { useAction } from "./use-action";

type Data = Awaited<ReturnType<typeof patrolView>>;

export function PatrolPage({ data, adding, today }: { data: Data; adding: boolean; today: string }) {
  const { busy, error, run } = useAction();
  const [add, setAdd] = useState(adding);
  const land = useMemo(() => makeTerritory(data.id), [data.id]);
  const pins = useMemo(() => placePins(land, data.activities.map((a) => ({ ...a, kindZone: kind(a.kind).zone }))), [land, data.activities]);
  const i = data.impact;

  return (
    <main>
      <MapStage mood={data.mood} width={1200} height={900} focus={land.camp} label={`Map of ${data.name}`} art={<TerritoryArt land={land} />}
        overlay={<header className="map-ui map-title"><h1><Emblem id={data.emblem} /> {data.name}</h1><p>{MOODS.find((m) => m.id === data.mood)!.about}</p></header>}>
        {pins.map((p, n) => (
          <Link key={p.id} className={`pin ${p.reflected ? "" : "open"}`} style={{ left: p.x, top: p.y, animationDelay: `${n * 70}ms` }} href={`/activity/${p.id}`}>
            <SpiceRing on={p.impact.spices}><KindIcon kind={p.kind} /></SpiceRing><span className="pin-label">{p.title}</span>
          </Link>
        ))}
      </MapStage>
      <div className="page">
        <button className="button big wide" onClick={() => setAdd(true)}><Icon name="plus" size={20} /> Add an activity</button>
        <Problem text={error} />
        {data.pending.length > 0 && (
          <section className="notice stack"><h2>Asking to join</h2>
            <ul className="people">{data.pending.map((p) => <li key={p.id}><span><b>{p.name}</b><small>{p.email}</small></span>
              <button className="chip" disabled={busy} onClick={() => run(() => act.decideMember({ userId: p.id, approve: true }))}>Let in</button>
              <button className="chip quiet" disabled={busy} onClick={() => run(() => act.decideMember({ userId: p.id, approve: false }))}>Decline</button></li>)}</ul>
          </section>
        )}
        <section>
          <h2>What this patrol has touched</h2>
          {i.spices.length || i.sdgs.length ? (
            <div className="impact"><SpiceRing on={i.spices} size={92}><Emblem id={data.emblem} size={34} /></SpiceRing>
              <div><SpiceTags ids={i.spices} /><Sdgs ids={i.sdgs} />{i.skills.length > 0 && <p>Shown in action: {i.skills.join(", ").toLowerCase()}.</p>}</div></div>
          ) : <p>Impact appears here by itself, from the activities you add and the reflections people share.</p>}
          {i.reflections > 0 && <p className="fine">Worked out from {i.reflections} shared {i.reflections === 1 ? "reflection" : "reflections"} and the activity descriptions. Private reflections are never counted.</p>}
        </section>
        <section>
          <h2>Activities</h2>
          {data.activities.length ? (
            <ul className="list">{[...data.activities].reverse().map((a) => <li key={a.id}><Link href={`/activity/${a.id}`}><KindIcon kind={a.kind} /><span><b>{a.title}</b><small>{niceDate(a.date)}{a.published ? " · On the world map" : ""}{a.reflected ? "" : " · Not looked back on yet"}</small></span></Link></li>)}</ul>
          ) : <p>No activities yet. Add the last thing you did together.</p>}
        </section>
        <section>
          <h2>People</h2>
          <ul className="people">{data.members.map((m) => <li key={m.id}><span><b>{m.name}</b>{m.guide && <small>Guide</small>}</span>
            {data.isGuide && !m.guide && <button className="chip quiet" disabled={busy} onClick={() => confirm(`Remove ${m.name} from the patrol? Their reflections stay in their own account.`) && run(() => act.decideMember({ userId: m.id, approve: false }))}>Remove</button>}</li>)}</ul>
          {data.code && <p className="invite">Invite people with this code: <b>{data.code}</b></p>}
        </section>
      </div>
      {add && <AddActivity today={today} close={() => setAdd(false)} />}
    </main>
  );
}

function AddActivity({ today, close }: { today: string; close: () => void }) {
  const { busy, error, run, router } = useAction();
  const box = useRef<HTMLDialogElement>(null);
  const [f, setF] = useState({ title: "", kind: "hike", date: today, story: "", problem: "", outcome: "" });
  useEffect(() => { box.current?.showModal(); }, []);
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value });
  return (
    <dialog ref={box} className="sheet" onClose={close} aria-labelledby="add-title">
      <form onSubmit={(e) => { e.preventDefault(); run(() => act.addActivity(f), (id) => router.push(`/activity/${id}`)); }}>
        <div className="sheet-head"><h2 id="add-title">Add an activity</h2><button type="button" className="icon" aria-label="Close" onClick={() => box.current?.close()}><Icon name="close" /></button></div>
        <label className="field"><span>What was it?</span><input value={f.title} onChange={set("title")} maxLength={90} minLength={3} placeholder="River cleanup" required /></label>
        <fieldset className="kinds"><legend>Kind</legend>{KINDS.map((k) => <label key={k.id}><input type="radio" name="kind" checked={f.kind === k.id} onChange={() => setF({ ...f, kind: k.id })} /><span><KindIcon kind={k.id} />{k.label}</span></label>)}</fieldset>
        <label className="field"><span>When?</span><input type="date" value={f.date} max={today} onChange={set("date")} required /></label>
        <label className="field"><span>What did you do?</span><textarea rows={4} value={f.story} onChange={set("story")} minLength={20} maxLength={2000} required /><small>Two or three sentences. Please leave out names and exact places.</small></label>
        <details><summary>Help other patrols learn from it</summary>
          <label className="field"><span>What problem were you working on?</span><textarea rows={2} value={f.problem} onChange={set("problem")} maxLength={800} /></label>
          <label className="field"><span>What happened, including what didn&apos;t work?</span><textarea rows={3} value={f.outcome} onChange={set("outcome")} maxLength={1200} /></label>
        </details>
        <Problem text={error} />
        <button className="button big wide" disabled={busy}>{busy ? "Placing it on the map…" : "Add to the map"}</button>
      </form>
    </dialog>
  );
}
