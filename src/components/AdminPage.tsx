"use client";

import { useState } from "react";
import * as act from "@/app/actions";
import type { adminView } from "@/lib/service";
import { useScene } from "@/scene/store";
import { Problem } from "./bits";
import { Panel } from "./kit";
import { useAction } from "./use-action";

type Data = Awaited<ReturnType<typeof adminView>>;

export function AdminPage({ data, countries }: { data: Data; countries: string[] }) {
  const { busy, error, run } = useAction();
  useScene({ mode: "island", seed: "admin", mood: "day", crew: 4, grown: [], pins: [] }, []);
  const [find, setFind] = useState("");
  const people = data.people.filter((p) => `${p.name} ${p.email}`.toLowerCase().includes(find.toLowerCase())).slice(0, 40);
  return (
    <Panel size="wide">
      <h1>Admin</h1><p>{data.counts.people} people, {data.counts.patrols} patrols. Reflections and conversations are not visible here.</p>
      <Problem text={error} />
      <section><h2>Guide requests</h2>
        {data.requests.length ? <ul className="people">{data.requests.map((p) => <li key={p.id}><span><b>{p.name}</b><small>{p.email}</small><em>{p.note}</em></span>
          <button className="chip" disabled={busy} onClick={() => run(() => act.setRole({ userId: p.id, role: "guide" }))}>Approve</button>
          <button className="chip quiet" disabled={busy} onClick={() => run(() => act.setRole({ userId: p.id, role: "scout" }))}>Decline</button></li>)}</ul> : <p>No one is waiting.</p>}
      </section>
      {data.unguided.length > 0 && <section><h2>Patrols without a guide</h2><ul className="people">{data.unguided.map((p) => <li key={p.id}><span><b>{p.name}</b><small>{p.country}</small></span>
        <select aria-label={`Guide for ${p.name}`} defaultValue="" disabled={busy} onChange={(e) => e.target.value && run(() => act.assignGuide({ patrolId: p.id, userId: e.target.value }))}><option value="">Choose a guide</option>{data.freeGuides.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}</select></li>)}</ul></section>}
      <section><h2>People</h2>
        <label className="field"><span>Find by name or email</span><input value={find} onChange={(e) => setFind(e.target.value)} /></label>
        <ul className="people">{people.map((p) => <Person key={`${p.id}${p.role}${p.country}`} p={p} countries={countries} busy={busy} save={(role, country) => run(() => act.setRole({ userId: p.id, role, country }))} />)}</ul>
      </section>
    </Panel>
  );
}

function Person({ p, countries, busy, save }: { p: Data["people"][number]; countries: string[]; busy: boolean; save: (role: string, country: string) => void }) {
  const [role, setRole] = useState<string>(p.role);
  const [country, setCountry] = useState(p.country);
  return (
    <li><span><b>{p.name}</b><small>{p.email}</small></span>
      <select aria-label={`Role of ${p.name}`} value={role} onChange={(e) => setRole(e.target.value)}><option value="scout">Scout</option><option value="guide">Guide</option><option value="manager">Manager</option></select>
      {role === "manager" && <select aria-label={`Country for ${p.name}`} value={country} onChange={(e) => setCountry(e.target.value)}><option value="">Every country</option>{countries.map((c) => <option key={c}>{c}</option>)}</select>}
      {(role !== p.role || country !== p.country) && <button className="chip" disabled={busy} onClick={() => save(role, country)}>Save</button>}
    </li>
  );
}
