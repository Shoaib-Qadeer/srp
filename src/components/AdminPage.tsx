"use client";

import Link from "next/link";
import { signIn, signOut } from "next-auth/react";
import { useState } from "react";
import * as act from "@/app/actions";
import type { adminView } from "@/lib/service";
import { useScene } from "@/scene/store";
import { Problem, TallyBar, Tried } from "./bits";
import { Emblem } from "./icons";
import { Panel, Tabs } from "./kit";
import { useAction } from "./use-action";

type Data = Awaited<ReturnType<typeof adminView>>;

export function AdminSignIn({ google, demo }: { google: boolean; demo: boolean }) {
  const [name, setName] = useState("");
  useScene({ mode: "island", seed: "admin", mood: "dawn", crew: 0, grown: [], pins: [] }, []);
  return (
    <Panel size="wide"><h1>Administration</h1><p>Sign in with the administrator&apos;s account.</p>
      {google && <button className="button big wide" onClick={() => signIn("google", { callbackUrl: "/admin" })}>Continue with Google</button>}
      {demo && <form className="row" onSubmit={(e) => { e.preventDefault(); if (name.trim()) signIn("demo", { name, callbackUrl: "/admin" }); }}><label className="sr" htmlFor="demo">Test name</label><input id="demo" value={name} onChange={(e) => setName(e.target.value)} placeholder="Test name" /><button className="button">Test sign-in</button></form>}
      {!google && !demo && <p className="note">Google sign-in is not set up yet.</p>}
    </Panel>
  );
}

export function AdminPage({ data, countries }: { data: Data; countries: string[] }) {
  const { busy, error, run } = useAction();
  const [tab, setTab] = useState<"new" | "impact" | "people">("new");
  const [find, setFind] = useState("");
  useScene({ mode: "island", seed: "admin", mood: "day", crew: 4, grown: [], pins: [] }, []);
  const people = data.people.filter((p) => `${p.name} ${p.email}`.toLowerCase().includes(find.toLowerCase())).slice(0, 40);
  const cities = [...new Set(data.groups.map((g) => `${g.city}, ${g.country}`))].sort();
  return (
    <Panel size="wide">
      <h1>Administration</h1><p>People: {data.counts.people}. Patrols: {data.counts.patrols}. Activities: {data.counts.activities}. Reflections and conversations are never visible here.</p>
      <Tabs label="Administration" tabs={[{ id: "new", label: "Patrols", count: data.waiting.length }, { id: "impact", label: "Impact" }, { id: "people", label: "People" }]} on={tab} set={setTab} />
      <Problem text={error} />
      {tab === "new" && <>
        <section className="card"><label className="switch"><input type="checkbox" role="switch" checked={data.approve} disabled={busy} onChange={(e) => { const on = e.target.checked; run(() => act.setApproval(on)); }} /><i aria-hidden="true" /><span><b>New patrols need my approval</b><small>{data.approve ? "A new patrol waits here until you let it in." : "Anyone over 18 can start a patrol straight away, and use the AI help."}</small></span></label></section>
        <section><h2>Waiting for you</h2>{data.waiting.length ? data.waiting.map((p) => <article className="card ask" key={p.id}><header className="top"><span className="crest"><Emblem id={p.emblem} size={24} /></span><div><h3>{p.name}</h3><p>{p.group}</p></div></header><p>{p.by}, {p.email}</p>{p.note && <p className="note">{p.note}</p>}
          <div className="row"><button className="button small" disabled={busy} onClick={() => run(() => act.decidePatrol({ patrolId: p.id, approve: true }))}>Let them in</button><button className="button small glassy" disabled={busy} onClick={() => confirm(`Decline ${p.name}? They can sign up again.`) && run(() => act.decidePatrol({ patrolId: p.id, approve: false }))}>Decline</button></div></article>) : <p>No patrol is waiting.</p>}</section>
        {data.unled.length > 0 && <section><h2>Patrols without a leader</h2><ul className="people">{data.unled.map((p) => <li key={p.id}><span><b>{p.name}</b><small>{p.group}</small></span>
          {p.members.length ? <select aria-label={`Leader for ${p.name}`} defaultValue="" disabled={busy} onChange={(e) => e.target.value && run(() => act.assignGuide({ patrolId: p.id, userId: e.target.value }))}><option value="">Choose a leader</option>{p.members.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}</select> : <small>No one is left in it</small>}</li>)}</ul></section>}
        {cities.length > 0 && <section><h2>Cities and Scout groups</h2>{cities.map((c) => <div key={c}><h3>{c}</h3><ul className="people">{data.groups.filter((g) => `${g.city}, ${g.country}` === c).map((g) => <li key={g.id}><span><b>{g.name}</b><small>{g.patrols.join(", ")}</small></span><TallyBar t={g.tally} /></li>)}</ul></div>)}</section>}
      </>}
      {tab === "impact" && <>
        <section className="card"><h2>What patrols decided by the fire</h2>{data.tally.yes + data.tally.partly + data.tally.no ? <TallyBar t={data.tally} /> : <p>No patrol has decided on a result yet.</p>}</section>
        {data.tried.length > 0 && <section><h2>By problem</h2><Tried topics={data.tried} /><p className="fine">These are the patrols&apos; own decisions, sorted by the words they used. Good for spotting what to look into, not proof.</p></section>}
        <p><Link className="button glassy wide" href="/patterns">What people learned from it</Link></p>
      </>}
      {tab === "people" && <section>
        <label className="field"><span>Find by name or email</span><input value={find} onChange={(e) => setFind(e.target.value)} /></label>
        <ul className="people">{people.map((p) => <Person key={`${p.id}${p.role}${p.country}`} p={p} countries={countries} busy={busy} save={(role, country) => run(() => act.setRole({ userId: p.id, role, country }))} />)}</ul>
        <p className="fine">A manager sees patterns for one country or for all, never names or reflections.</p></section>}
      <Speed />
      <p className="row"><Link className="link" href="/">Open the app</Link><button className="link" onClick={() => signOut({ callbackUrl: "/admin" })}>Sign out</button></p>
    </Panel>
  );
}

function Person({ p, countries, busy, save }: { p: Data["people"][number]; countries: string[]; busy: boolean; save: (role: string, country: string) => void }) {
  const [role, setRole] = useState<string>(p.role === "manager" ? "manager" : "scout");
  const [country, setCountry] = useState(p.country);
  return (
    <li><span><b>{p.name}</b><small>{p.email}</small></span>
      <select aria-label={`Role of ${p.name}`} value={role} onChange={(e) => setRole(e.target.value)}><option value="scout">Scout</option><option value="manager">Manager</option></select>
      {role === "manager" && <select aria-label={`Country for ${p.name}`} value={country} onChange={(e) => setCountry(e.target.value)}><option value="">Every country</option>{countries.map((c) => <option key={c}>{c}</option>)}</select>}
      {(role === "manager" ? p.role !== "manager" || country !== p.country : p.role === "manager") && <button className="chip" disabled={busy} onClick={() => save(role, country)}>Save</button>}
    </li>
  );
}

function Speed() {
  const { busy, error, run } = useAction();
  const [s, setS] = useState<{ region: string; ms: number } | null>(null);
  return (
    <section className="card"><h2>Speed</h2>
      {s ? <p>Server: <b>{s.region}</b>. The database answers in <b>{s.ms} ms</b>. {s.ms <= 25 ? "They are close together. That is good." : "They are far apart, and every screen pays for it. In Vercel, set the function region to the one nearest your MongoDB cluster, then deploy again."}</p> : <p>See how far the server is from the database.</p>}
      <Problem text={error} /><button className="button small glassy" disabled={busy} onClick={() => run(act.speedCheck, setS)}>{busy ? "Measuring…" : s ? "Measure again" : "Measure"}</button></section>
  );
}
