import { randomInt, randomUUID } from "node:crypto";
import { guessKind } from "./live";
import { AGE_BANDS, EMBLEMS, KINDS, SDGS, SKILLS, SPICES, STYLES, kind, spicesFromSkills, type KindId, type SdgId, type SpiceId, type StyleId } from "./catalog";
import { MAX_MESSAGE, MIN_GROUP } from "./config";
import { activityText, checkSdgs, checkSkills, findSdgs, plainFinal, scoutText, soundsCruel, soundsDistressed } from "./evidence";
import * as ai from "./gemini";
import { SOLO_QUESTIONS, card, soloUnlocked, stepsFor, supportFor } from "./steps";
import { DuplicateError, collection } from "./store";
import { IDEAS, SPARKS } from "@/data/ideas";
import { findNotes } from "@/data/science";
import { practiceContent } from "./practice";
import { REACTIONS, type Activity, type Adventure, type Fact, type Feedback, type FinalReflection, type Mood, type Patrol, type Reaction, type Reflection, type ScoutGroup, type Settings, type Spark, type Usage, type User, type Worked } from "./types";
import world from "@/data/world.json";

/** An error whose message is safe and useful to show. */
export class AppError extends Error {}

const users = () => collection<User>("users");
const patrols = () => collection<Patrol>("patrols");
const activities = () => collection<Activity>("activities");
const facts = () => collection<Fact>("facts");
const reflections = () => collection<Reflection>("reflections");
const feedback = () => collection<Feedback>("feedback");
const usage = () => collection<Usage>("usage");
const reactions = () => collection<Reaction>("reactions");
const sparks = () => collection<Spark>("sparks");
const groups = () => collection<ScoutGroup>("groups");
const adventures = () => collection<Adventure>("adventures");
const settings = () => collection<Settings>("settings");

const now = () => new Date().toISOString();
const countryNames = new Set(world.countries.map((c) => c.name));

function text(value: unknown, label: string, max: number, min = 0): string {
  const v = typeof value === "string" ? value.replace(/\u0000/g, "").trim() : "";
  if (v.length < min) throw new AppError(min === 1 ? `${label} is empty.` : `${label} needs at least ${min} characters.`);
  if (v.length > max) throw new AppError(`${label} can be up to ${max} characters.`);
  return v;
}
function id(value: unknown): string {
  if (typeof value !== "string" || !value || value.length > 80) throw new AppError("That link does not work.");
  return value;
}

/* ---------- People and permissions ---------- */

export const isAdmin = (u: User) =>
  (process.env.ADMIN_EMAILS ?? "").toLowerCase().split(",").map((e) => e.trim()).filter(Boolean).includes(u.email);
export const isGuide = (u: User) => u.role === "guide" || isAdmin(u);
export const canSeeMovement = (u: User) => u.role === "manager" || isAdmin(u);
const inPatrol = (u: User, patrolId: string) => u.membership === "approved" && u.patrolId === patrolId;
const leads = (u: User, p: Patrol) => p.guideId === u._id && inPatrol(u, p._id);

function requireAdult(u: User) {
  if (!u.adult) throw new AppError("Please confirm that you are 18 or over first.");
}
function requireMember(u: User): string {
  requireAdult(u);
  if (u.membership !== "approved" || !u.patrolId) throw new AppError("You need to be a member of a patrol.");
  return u.patrolId;
}
function requireAdmin(u: User) {
  if (!isAdmin(u)) throw new AppError("Only the platform administrator can do this.");
}

export async function ensureUser(email: string, name?: string | null): Promise<User> {
  const mail = email.toLowerCase();
  const known = await users().findOne({ email: mail });
  if (known) return known;
  const user: User = {
    _id: randomUUID(), email: mail, name: (name ?? "").trim().slice(0, 60) || "Scout", adult: false, role: "scout",
    wantsGuide: false, patrolId: null, membership: "none", questionStyle: "camera", useEarlier: true, createdAt: now(),
  };
  try {
    await users().insert(user);
    return user;
  } catch (error) {
    if (error instanceof DuplicateError) return (await users().findOne({ email: mail }))!;
    throw error;
  }
}

export async function confirmAdult(u: User, input: { name: string; adult: boolean }) {
  if (input.adult !== true) throw new AppError("This first version is only for people aged 18 and over.");
  await users().update({ _id: u._id }, { name: text(input.name, "Your name", 60, 1), adult: true, adultConfirmedAt: now() });
}

export async function savePreferences(u: User, input: { name: string; questionStyle: string; useEarlier: boolean; ageBand: string }) {
  const style = STYLES.find((s) => s.id === input.questionStyle);
  if (!style) throw new AppError("Choose one of the question styles.");
  const band = (AGE_BANDS as readonly string[]).includes(input.ageBand) ? input.ageBand : null;
  await users().update({ _id: u._id }, { name: text(input.name, "Your name", 60, 1), questionStyle: style.id, useEarlier: input.useEarlier === true, ageBand: band });
}

const LETTERS = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
const newCode = () => Array.from({ length: 7 }, () => LETTERS[randomInt(LETTERS.length)]).join("");

/* ---------- Scout groups, patrols and joining ---------- */

const plainKey = (t: string) => t.normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();

/** Finds the group, or adds it. Spelling, accents and capitals do not create a second one. */
async function groupFor(input: { group: string; city: string; country: string }): Promise<ScoutGroup> {
  if (!countryNames.has(input.country)) throw new AppError("Choose a country from the list.");
  const name = text(input.group, "Your Scout group", 80, 2);
  const city = text(input.city, "Your city", 60, 2);
  const cityKey = `${input.country}|${plainKey(city)}`;
  const key = `${cityKey}|${plainKey(name)}`;
  if (key.endsWith("|") || cityKey.endsWith("|")) throw new AppError("Please write the names of your city and Scout group.");
  const known = await groups().findOne({ key });
  if (known) return known;
  const group: ScoutGroup = { _id: randomUUID(), name, city, country: input.country, key, cityKey, createdAt: now() };
  try {
    await groups().insert(group);
    return group;
  } catch (error) {
    if (error instanceof DuplicateError) return (await groups().findOne({ key }))!;
    throw error;
  }
}

/** Names of known groups, so that people pick theirs instead of adding it twice. */
export async function knownGroups() {
  // Only groups with an approved patrol, so an unchecked name is never shown to others.
  const used = new Set((await patrols().find({ practice: { $ne: true } })).filter((p) => p.status !== "waiting").map((p) => p.groupId));
  return (await groups().find({}, { sort: { name: 1 }, limit: 2000 })).filter((g) => used.has(g._id)).map((g) => ({ name: g.name, city: g.city, country: g.country }));
}

export async function approvalNeeded() {
  return (await settings().findOne({ _id: "app" }))?.approvePatrols ?? true;
}

/** Anyone over 18 can sign up a patrol, and leads it. */
export async function createPatrol(u: User, input: { name: string; country: string; city: string; group: string; emblem: string; note?: string }) {
  requireAdult(u);
  if (u.patrolId && !u.practice) throw new AppError("You already belong to a patrol.");
  const tries = await usage().increment(`patrol:${u._id}:${now().slice(0, 10)}`, "count", { userId: u._id, day: now().slice(0, 10) });
  if (tries > 5) throw new AppError("You signed up several patrols today. Please try again tomorrow.");
  const name = text(input.name, "The patrol name", 50, 2);
  const note = text(input.note ?? "", "Your message", 300);
  const waiting = !isAdmin(u) && (await approvalNeeded());
  const group = await groupFor(input);
  const patrol: Patrol = {
    _id: randomUUID(), name, country: group.country, groupId: group._id, note, status: waiting ? "waiting" : "active",
    emblem: (EMBLEMS as readonly string[]).includes(input.emblem) ? input.emblem : EMBLEMS[0],
    guideId: u._id, code: newCode(), createdAt: now(),
  };
  await dropRequest(u);
  if (!waiting) await endPractice(u);
  await patrols().insert(patrol);
  await users().update({ _id: u._id }, waiting ? { wants: patrol._id, notice: null } : { patrolId: patrol._id, membership: "approved", wants: null, notice: null });
  return { waiting };
}

/** Takes back whatever this person was waiting for. */
async function dropRequest(u: User) {
  if (u.wants) await patrols().remove({ _id: u.wants, guideId: u._id, status: "waiting" });
}

export async function myRequest(u: User) {
  const p = u.wants ? await patrols().findOne({ _id: u.wants }) : null;
  return p ? { patrol: p.name, mine: p.status === "waiting" && p.guideId === u._id } : null;
}

/** A patrol's code lets a person in straight away. */
export async function joinPatrol(u: User, code: string) {
  requireAdult(u);
  if (u.membership === "approved" && !u.practice) throw new AppError("You already belong to a patrol.");
  const tries = await usage().increment(`join:${u._id}:${now().slice(0, 13)}`, "count", { userId: u._id, day: now().slice(0, 10) });
  if (tries > 10) throw new AppError("Too many tries. Please wait an hour and check the code with your patrol leader.");
  const patrol = await patrols().findOne({ code: text(code, "The code", 20, 1).toUpperCase().replace(/[^A-Z0-9]/g, "") });
  if (!patrol || patrol.practice || patrol.status === "waiting") throw new AppError("No patrol has that code. Check it with your patrol leader.");
  await dropRequest(u);
  await endPractice(u);
  await users().update({ _id: u._id }, { patrolId: patrol._id, membership: "approved", wants: null, notice: null });
  return patrol.name;
}

export async function cancelJoin(u: User) {
  await dropRequest(u);
  await users().update({ _id: u._id }, u.membership === "pending" ? { wants: null, patrolId: null, membership: "none" } : { wants: null });
}

async function ledPatrol(u: User): Promise<Patrol> {
  const patrol = u.patrolId ? await patrols().findOne({ _id: u.patrolId }) : null;
  if (!patrol || !leads(u, patrol)) throw new AppError("Only the patrol leader can do this.");
  return patrol;
}

export async function renewCode(u: User) {
  const p = await ledPatrol(u);
  if (!p.practice) await patrols().update({ _id: p._id }, { code: newCode() });
}

export async function handOver(u: User, userId: string) {
  const p = await ledPatrol(u);
  if (p.practice) throw new AppError("Teammates here are made up, so they cannot lead.");
  const next = await users().findOne({ _id: id(userId) });
  if (!next || !inPatrol(next, p._id)) throw new AppError("Choose someone from your patrol.");
  await patrols().update({ _id: p._id }, { guideId: next._id });
}

/** For patrols that signed up before Scout groups existed, or typed the wrong one. */
export async function setPatrolGroup(u: User, input: { group: string; city: string; country: string }) {
  const p = await ledPatrol(u);
  if (p.practice) throw new AppError("A practice patrol has no Scout group.");
  const g = await groupFor(input);
  await patrols().update({ _id: p._id }, { groupId: g._id, country: g.country });
}

/** A private patrol with made-up members, so anyone can try everything before joining a real one. */
export async function startPractice(u: User) {
  requireAdult(u);
  if (u.practice) return;
  if (u.membership === "approved") throw new AppError("You already belong to a patrol.");
  const kit = practiceContent(u._id, now());
  const wants = u.membership === "pending" ? u.patrolId : u.wants;
  await patrols().insert({ ...kit.patrol, code: `PRACTICE-${kit.patrol._id}` });
  await Promise.all([
    ...kit.users.map((x) => users().insert(x)), ...kit.activities.map((x) => activities().insert(x)), ...kit.facts.map((x) => facts().insert(x)), ...kit.adventures.map((x) => adventures().insert(x)),
    ...kit.reflections.map((x) => reflections().insert(x)), ...kit.feedback.map((x) => feedback().insert(x)),
  ]);
  await users().update({ _id: u._id }, { patrolId: kit.patrol._id, membership: "approved", practice: true, wants: wants ?? null });
}

/** Clears the practice patrol and everything in it. */
export async function endPractice(u: User) {
  if (!u.practice || !u.patrolId) return;
  const patrolId = u.patrolId;
  await Promise.all([activities(), adventures(), facts(), reflections(), feedback(), reactions()].map((c) => c.remove({ patrolId })));
  await users().remove({ patrolId, sample: true });
  await patrols().remove({ _id: patrolId, practice: true });
  await users().update({ _id: u._id }, { patrolId: null, membership: "none", practice: false });
}

export async function leavePatrol(u: User) {
  if (!u.patrolId) return;
  if (u.practice) return endPractice(u);
  await patrols().update({ _id: u.patrolId, guideId: u._id }, { guideId: null });
  await users().update({ _id: u._id }, { patrolId: null, membership: "none" });
}

export async function decideMember(u: User, input: { userId: string; approve: boolean }) {
  const patrol = await ledPatrol(u);
  if (input.userId === u._id) throw new AppError("You cannot change your own membership here.");
  const other = await users().findOne({ _id: id(input.userId) });
  if (!other || other.sample) return;
  const waiting = other.wants === patrol._id || (other.patrolId === patrol._id && other.membership === "pending");
  if (input.approve && waiting) {
    await endPractice(other);
    await users().update({ _id: other._id }, { patrolId: patrol._id, membership: "approved", wants: null });
  } else if (!input.approve && waiting) await cancelJoin(other);
  else if (!input.approve && other.patrolId === patrol._id) {
    await users().update({ _id: other._id }, { patrolId: null, membership: "none" });
    // The old code would let them straight back in.
    await patrols().update({ _id: patrol._id }, { code: newCode() });
  }
}

/* ---------- Administration ---------- */

export async function adminView(u: User) {
  requireAdmin(u);
  const [everyone, every, sites, acts, approve] = await Promise.all([
    users().find({ sample: { $ne: true } }, { sort: { createdAt: -1 }, limit: 1000 }), patrols().find({ practice: { $ne: true } }, { sort: { createdAt: -1 } }), groups().find(), activities().find({ planned: { $ne: true } }), approvalNeeded(),
  ]);
  const all = every.filter((p) => p.status !== "waiting");
  const real = new Set(all.map((p) => p._id));
  const mine = acts.filter((a) => real.has(a.patrolId));
  const site = (p: Patrol) => { const g = sites.find((x) => x._id === p.groupId); return g ? `${g.name}, ${g.city}, ${g.country}` : p.country; };
  const slim = (x: User) => ({ id: x._id, name: x.name, email: x.email, role: x.role, country: x.managerCountry ?? "" });
  return {
    approve,
    waiting: every.filter((p) => p.status === "waiting").map((p) => { const by = everyone.find((x) => x._id === p.guideId); return { id: p._id, name: p.name, emblem: p.emblem, group: site(p), note: p.note ?? "", by: by?.name ?? "Unknown", email: by?.email ?? "" }; }),
    people: everyone.map(slim),
    unled: all.filter((p) => !p.guideId).map((p) => ({ id: p._id, name: p.name, group: site(p), members: everyone.filter((x) => inPatrol(x, p._id)).map((x) => ({ id: x._id, name: x.name })) })),
    groups: sites.map((g) => { const own = all.filter((p) => p.groupId === g._id); return { id: g._id, name: g.name, city: g.city, country: g.country, patrols: own.map((p) => p.name), tally: tally(mine.filter((a) => own.some((p) => p._id === a.patrolId))) }; }).filter((g) => g.patrols.length),
    tried: whatWorked(mine), tally: tally(mine),
    counts: { people: everyone.length, patrols: all.length, activities: mine.length },
  };
}

/** How far apart the server and the database are. Every tap pays for this distance a few times. */
export async function speedCheck(u: User) {
  requireAdmin(u);
  const times: number[] = [];
  for (let i = 0; i < 4; i++) { const start = performance.now(); await settings().findOne({ _id: "app" }); times.push(performance.now() - start); }
  return { region: process.env.VERCEL_REGION ?? "this computer", ms: Math.round(Math.min(...times)) };
}

export async function setApproval(u: User, on: boolean) {
  requireAdmin(u);
  const set = { approvePatrols: on === true };
  if (await settings().update({ _id: "app" }, set)) return;
  try { await settings().insert({ _id: "app", ...set }); } catch (error) { if (!(error instanceof DuplicateError)) throw error; await settings().update({ _id: "app" }, set); }
}

export async function decidePatrol(u: User, input: { patrolId: string; approve: boolean }) {
  requireAdmin(u);
  const p = await patrols().findOne({ _id: id(input.patrolId), status: "waiting" });
  if (!p) throw new AppError("This patrol is no longer waiting.");
  const leader = p.guideId ? await users().findOne({ _id: p.guideId }) : null;
  if (!leader || !input.approve) {
    await patrols().remove({ _id: p._id, status: "waiting" });
    if (leader) await users().update({ _id: leader._id, wants: p._id }, { wants: null, notice: `The sign-up for ${p.name} was not approved. If that looks like a mistake, sign up again and add a message.` });
    if (!leader) throw new AppError("The person who signed up no longer has an account.");
    return;
  }
  if (!(await patrols().update({ _id: p._id, status: "waiting" }, { status: "active" }))) return;
  await endPractice(leader);
  await users().update({ _id: leader._id }, { patrolId: p._id, membership: "approved", wants: null, notice: null });
}

export async function setRole(u: User, input: { userId: string; role: string; country?: string }) {
  requireAdmin(u);
  const role = (["scout", "guide", "manager"] as const).find((r) => r === input.role);
  if (!role) throw new AppError("Choose a role.");
  const country = role === "manager" && input.country ? input.country : null;
  if (country && !countryNames.has(country)) throw new AppError("Choose a country from the list.");
  const target = await users().findOne({ _id: id(input.userId) });
  if (!target) throw new AppError("That person no longer has an account.");
  await users().update({ _id: target._id }, { role, wantsGuide: false, managerCountry: country });
}

/** For a patrol whose leader left. */
export async function assignGuide(u: User, input: { patrolId: string; userId: string }) {
  requireAdmin(u);
  const next = await users().findOne({ _id: id(input.userId) });
  if (!next || !inPatrol(next, input.patrolId)) throw new AppError("Choose someone from this patrol.");
  if (!(await patrols().update({ _id: id(input.patrolId), guideId: null }, { guideId: next._id }))) throw new AppError("That patrol already has a leader.");
}

/* ---------- Impact: worked out from what was shared, never typed in ---------- */

export interface Impact {
  spices: SpiceId[];
  sdgs: SdgId[];
  skills: string[];
  reflections: number;
}

function impactOf(acts: Activity[], shared: Reflection[]): Impact {
  const finals = shared.filter((r) => r.status === "shared" && r.final).map((r) => r.final!);
  const spices = new Set(finals.flatMap((f) => f.spices));
  const goals = new Set<SdgId>([...acts.flatMap((a) => a.sdgs.map((s) => s.id)), ...finals.flatMap((f) => f.sdgs.map((s) => s.id))]);
  const skills = new Set<string>(finals.flatMap((f) => f.skills.map((s) => s.id)));
  return {
    spices: SPICES.map((s) => s.id).filter((s) => spices.has(s)),
    sdgs: [...goals].sort((a, b) => a - b),
    skills: SKILLS.filter((s) => skills.has(s.id)).map((s) => s.label),
    reflections: finals.length,
  };
}

export type Tally = Record<Worked, number>;
const tally = (acts: Activity[]): Tally => ({ yes: 0, partly: 0, no: 0, ...Object.fromEntries((["yes", "partly", "no"] as const).map((w) => [w, acts.filter((a) => a.result?.worked === w).length])) });
const said = (a: Activity) => [...activityText(a), a.result?.saw ?? "", a.result?.guess ?? ""].filter(Boolean);

/** Which ways of tackling a problem worked, across patrols. Only counts what patrols decided themselves. */
function whatWorked(acts: Activity[]) {
  const topics = new Map<string, { patrols: Set<string>; acts: Set<Activity>; methods: Map<string, Activity[]> }>();
  for (const a of acts.filter((x) => x.result)) for (const n of findNotes(said(a), a.title)) {
    const t = topics.get(n.topic) ?? { patrols: new Set(), acts: new Set(), methods: new Map() };
    t.patrols.add(a.patrolId);
    t.acts.add(a);
    t.methods.set(n.method, [...(t.methods.get(n.method) ?? []), a]);
    topics.set(n.topic, t);
  }
  return [...topics].map(([topic, t]) => ({
    topic, patrols: t.patrols.size, tally: tally([...t.acts]),
    methods: [...t.methods].map(([method, list]) => ({ method, tally: tally(list), measured: list.filter((a) => a.result!.how === "measured").length })).sort((a, b) => b.tally.yes - a.tally.yes),
  })).sort((a, b) => b.patrols - a.patrols || b.methods.length - a.methods.length);
}

/* ---------- Adventures: activities happen inside them ---------- */

const dayOf = (value: unknown) => (typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(`${value}T12:00:00Z`)) ? value : null);

export async function createAdventure(u: User, input: { title: string; date: string }) {
  const patrolId = requireMember(u);
  const date = dayOf(input.date);
  if (!date) throw new AppError("Choose a date.");
  const a: Adventure = { _id: randomUUID(), patrolId, title: text(input.title, "The name", 80, 2), date, createdBy: u._id, createdAt: now() };
  await adventures().insert(a);
  return a._id;
}

async function ownAdventure(u: User, adventureId: string) {
  const a = await adventures().findOne({ _id: id(adventureId), patrolId: requireMember(u) });
  if (!a) throw new AppError("This adventure is not in your patrol.");
  return a;
}

export async function editAdventure(u: User, input: { adventureId: string; title: string; date: string }) {
  const a = await ownAdventure(u, input.adventureId);
  await adventures().update({ _id: a._id }, { title: text(input.title, "The name", 80, 2), date: dayOf(input.date) ?? a.date });
}

export async function removeAdventure(u: User, adventureId: string) {
  const a = await ownAdventure(u, adventureId);
  if ((await activities().find({ adventureId: a._id })).length) throw new AppError("Remove its activities first.");
  await adventures().remove({ _id: a._id });
}

export async function adventureView(u: User, adventureId: string) {
  const patrolId = requireMember(u);
  const [v, patrol, every, shared, mine, people] = await Promise.all([
    ownAdventure(u, adventureId), patrols().findOne({ _id: patrolId }), activities().find({ adventureId: id(adventureId), patrolId }, { sort: { date: 1 } }), reflections().find({ patrolId, status: "shared" }),
    reflections().find({ userId: u._id }), users().find({ patrolId, membership: "approved" }),
  ]);
  const acts = every.filter((a) => !a.planned);
  const own = shared.filter((r) => acts.some((a) => a._id === r.activityId));
  const done = new Set(mine.map((r) => r.activityId));
  return {
    id: v._id, title: v.title, date: v.date, seed: v.patrolId, emblem: patrol?.emblem ?? "flame", ai: aiAllowed(u), practice: patrol?.practice === true,
    code: patrol && leads(u, patrol) && !patrol.practice ? patrol.code : null, crew: people.length, impact: impactOf(acts, own), tally: tally(acts),
    plans: every.filter((a) => a.planned).map((a) => ({ id: a._id, title: a.title, kind: a.kind, story: a.story, steps: a.steps ?? [], aims: a.aims ?? [], lens: a.lens ?? "", mine: a.createdBy === u._id || Boolean(patrol && leads(u, patrol)) })),
    activities: acts.map((a) => ({ id: a._id, title: a.title, kind: a.kind, date: a.date, worked: a.result?.worked ?? null, reflected: done.has(a._id), invited: Boolean(a.invitedAt), looked: new Set(own.filter((r) => r.activityId === a._id).map((r) => r.userId)).size, spices: impactOf([a], own.filter((r) => r.activityId === a._id)).spices })),
  };
}

/** Asks everyone in the patrol to look back. They can always choose not to. */
export async function invite(u: User, input: { activityId?: string; adventureId?: string }) {
  const list = input.activityId ? [await ownActivity(u, input.activityId)] : await activities().find({ adventureId: (await ownAdventure(u, input.adventureId ?? "")) ._id });
  const ready = list.filter((a) => !a.planned);
  if (!ready.length) throw new AppError("Add an activity that has happened first.");
  for (const a of ready) await activities().update({ _id: a._id }, { invitedAt: now() });
}

export async function skipActivity(u: User, activityId: string) {
  const a = await ownActivity(u, activityId);
  await users().update({ _id: u._id }, { skips: [...new Set([...(u.skips ?? []), a._id])].slice(-300) });
}

/** What the patrol decided together by the fire. The latest version counts. */
export async function saveResult(u: User, input: { activityId: string; worked: string; how: string; saw: string; guess: string; next: string }) {
  const a = await ownActivity(u, input.activityId);
  if (a.planned) throw new AppError("Decide this once it has happened.");
  const worked = (["yes", "partly", "no"] as const).find((w) => w === input.worked);
  if (!worked) throw new AppError("Choose together: did it work?");
  const how = input.how === "measured" ? "measured" as const : "felt" as const;
  const result = { worked, how, saw: text(input.saw ?? "", "What you saw", 600), guess: text(input.guess ?? "", "Your guess", 400), next: text(input.next ?? "", "What you'd try next", 300), at: now() };
  if (soundsCruel([result.saw, result.guess, result.next].join(" "))) throw new AppError("This may hurt someone. Say what happened, not who is to blame.");
  const full: Activity = { ...a, result };
  // A checked note always wins. AI only fills the gap, and the page says so.
  const science = findNotes(said(full), full.title).length ? null : a.science ?? ((await spendAi(u)) ? await ai.explainWhy(a, result) : null);
  await activities().update({ _id: a._id }, { result, science });
  return scienceOf({ ...full, science });
}

/** Asked for by a person: AI looks for the science when no note fits. */
export async function explain(u: User, activityId: string) {
  const a = await ownActivity(u, activityId);
  if (a.planned) throw new AppError("Explain this once it has happened.");
  if (findNotes(said(a), a.title).length || a.science) return scienceOf(a);
  const science = (await spendAi(u)) ? await ai.explainWhy(a, a.result ?? null) : null;
  if (science) await activities().update({ _id: a._id }, { science });
  return scienceOf({ ...a, science });
}

/** Every science idea a patrol has met, with the activities it met it in. */
const notebookOf = (acts: Activity[]) => {
  const pages = new Map<string, { id: string; term: string; means: string; why: string; ai: boolean; acts: { id: string; title: string; worked: Worked | null; how: "felt" | "measured" | null }[] }>();
  for (const a of acts) for (const n of scienceOf(a).notes) {
    const key = n.term.toLowerCase() || a._id;
    const page = pages.get(key) ?? { id: key, term: n.term || a.title, means: n.means, why: n.why, ai: scienceOf(a).ai, acts: [] };
    page.acts.push({ id: a._id, title: a.title, worked: a.result?.worked ?? null, how: a.result?.how ?? null });
    pages.set(key, page);
  }
  return [...pages.values()];
};

const scienceOf = (a: Activity) => {
  const notes = findNotes(said(a), a.title).map(({ id: key, method, term, means, why, limit, test }) => ({ id: key, method, term, means, why, limit, test }));
  return notes.length ? { ai: false, notes } : a.science ? { ai: true, notes: [{ id: "ai", method: "", ...a.science, term: a.science.term ?? "", means: a.science.means ?? "" }] } : { ai: false, notes: [] };
};

/* ---------- Activities ---------- */

export interface ActivityInput {
  /** Set when a planned activity has now happened. */
  planId?: string;
  adventureId?: string | null;
  title: string;
  kind: string;
  date: string;
  story: string;
  problem: string;
  outcome: string;
}

export async function addActivity(u: User, input: ActivityInput) {
  const patrolId = requireMember(u);
  const k = KINDS.find((x) => x.id === input.kind);
  if (!k) throw new AppError("Choose what kind of activity it was.");
  const day = typeof input.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(input.date) ? new Date(`${input.date}T12:00:00Z`) : null;
  if (!day || Number.isNaN(day.getTime())) throw new AppError("Choose a date.");
  if (day.getTime() > Date.now() + 36 * 3600_000) throw new AppError("Add the activity once it has happened.");
  const fields = {
    title: text(input.title, "The title", 90, 3), story: text(input.story, "The description", 2000, 20),
    problem: text(input.problem, "The problem", 800), outcome: text(input.outcome, "What happened", 1200),
  };
  const adventureId = input.adventureId ? (await ownAdventure(u, input.adventureId))._id : null;
  const sources = activityText(fields);
  const fromAi = (await spendAi(u)) ? await ai.activitySdgs(sources) : null;
  const sdgs = fromAi ? checkSdgs(fromAi.sdgs, sources) : findSdgs(sources);
  if (input.planId) {
    const done = await activities().update({ _id: id(input.planId), patrolId, planned: true }, { ...fields, kind: k.id as KindId, date: input.date, sdgs, planned: false, createdAt: now(), ...(adventureId ? { adventureId } : {}) });
    if (!done) throw new AppError("This plan was already completed or removed.");
    return input.planId;
  }
  const activity: Activity = {
    _id: randomUUID(), patrolId, adventureId, ...fields, kind: k.id as KindId, date: input.date, sdgs, published: false, createdBy: u._id, createdAt: now(),
  };
  await activities().insert(activity);
  return activity._id;
}

async function ownActivity(u: User, activityId: string) {
  const patrolId = requireMember(u);
  const a = await activities().findOne({ _id: id(activityId), patrolId });
  if (!a) throw new AppError("This activity is not in your patrol.");
  return a;
}

export async function publishActivity(u: User, input: { activityId: string; published: boolean }) {
  const a = await ownActivity(u, input.activityId);
  const patrol = await patrols().findOne({ _id: a.patrolId });
  if (a.createdBy !== u._id && !(patrol && leads(u, patrol))) throw new AppError("Only the person who added this activity, or the patrol leader, can change this.");
  if (u.practice) throw new AppError("Practice activities stay private. Join a real patrol to share with the world.");
  if (a.planned) throw new AppError("Share it once it has happened.");
  await activities().update({ _id: a._id }, { published: input.published === true });
}

export async function removeActivity(u: User, activityId: string) {
  const a = await ownActivity(u, activityId);
  const patrol = await patrols().findOne({ _id: a.patrolId });
  if (a.createdBy !== u._id && !(patrol && leads(u, patrol))) throw new AppError("Only the person who added this activity, or the patrol leader, can remove it.");
  const others = (await reflections().find({ activityId: a._id })).some((r) => r.userId !== u._id);
  if (others) throw new AppError("Other people have reflected on this activity, so it cannot be removed.");
  await Promise.all([
    reflections().remove({ activityId: a._id }), facts().remove({ activityId: a._id }),
    feedback().remove({ activityId: a._id }), reactions().remove({ activityId: a._id }), activities().remove({ _id: a._id }),
  ]);
}

export async function addFact(u: User, input: { activityId: string; text: string }) {
  const a = await ownActivity(u, input.activityId);
  if ((await facts().find({ activityId: a._id, userId: u._id })).length >= 5) throw new AppError("You can share up to five facts for each activity.");
  await facts().insert({ _id: randomUUID(), activityId: a._id, patrolId: a.patrolId, userId: u._id, text: text(input.text, "The fact", 240, 5), createdAt: now() });
}
export async function removeFact(u: User, factId: string) {
  await facts().remove({ _id: id(factId), userId: u._id });
}

const countCheers = (list: Reaction[], me: string) => REACTIONS.map((r) => ({ id: r.id, count: list.filter((x) => x.kind === r.id).length, mine: list.some((x) => x.kind === r.id && x.userId === me) }));

/** One reaction for each person. Choosing the same one again takes it back. */
export async function react(u: User, input: { activityId: string; kind: string }) {
  requireAdult(u);
  const kindOf = REACTIONS.find((r) => r.id === input.kind)?.id;
  const a = await activities().findOne({ _id: id(input.activityId) });
  if (!a || !kindOf || (!a.published && !inPatrol(u, a.patrolId))) throw new AppError("This activity is private or no longer exists.");
  const key = `${a._id}:${u._id}`;
  const had = await reactions().findOne({ _id: key });
  await reactions().remove({ _id: key });
  if (had?.kind !== kindOf) await reactions().insert({ _id: key, activityId: a._id, patrolId: a.patrolId, userId: u._id, kind: kindOf });
}

export async function viewActivity(u: User, activityId: string) {
  requireAdult(u);
  const key = id(activityId);
  const [a, all, cheers, known, asked] = await Promise.all([
    activities().findOne({ _id: key }), reflections().find({ activityId: key }), reactions().find({ activityId: key }),
    facts().find({ activityId: key }, { sort: { createdAt: 1 } }), feedback().find({ activityId: key, askerId: u._id }, { sort: { createdAt: -1 } }),
  ]);
  const member = Boolean(a && inPatrol(u, a.patrolId));
  if (!a || (!member && !a.published)) throw new AppError("This activity is private or no longer exists.");
  const [patrol, adventure, people] = await Promise.all([
    patrols().findOne({ _id: a.patrolId }), member && a.adventureId ? adventures().findOne({ _id: a.adventureId }) : Promise.resolve(null),
    member ? users().find({ patrolId: a.patrolId, membership: "approved" }) : Promise.resolve([]),
  ]);
  const shared = all.filter((r) => r.status === "shared");
  const base = {
    id: a._id, title: a.title, kind: a.kind, date: a.date, story: a.story, problem: a.problem, outcome: a.outcome,
    published: a.published, planned: a.planned === true, steps: a.steps ?? [], result: a.result ? { worked: a.result.worked, how: a.result.how, saw: a.result.saw, guess: a.result.guess, next: a.result.next } : null, science: scienceOf(a), sdgs: a.sdgs, cheers: countCheers(cheers, u._id), impact: impactOf([a], shared),
    patrol: { id: a.patrolId, name: patrol?.name ?? "A patrol", country: patrol?.country ?? "", emblem: patrol?.emblem ?? "flame" },
  };
  if (!member) return { ...base, member: false as const };
  const name = (x: string) => people.find((p) => p._id === x)?.name ?? "A former member";
  const guide = Boolean(patrol && leads(u, patrol));
  const mine = all.filter((r) => r.userId === u._id).sort((x, y) => y.createdAt.localeCompare(x.createdAt));
  const visible = shared.filter((r) => r.userId !== u._id && (guide || r.sharedWithPatrol));
  // A person's own story comes first, so the group's version cannot shape it.
  const toldOwn = mine.some((r) => r.final);
  return {
    ...base, member: true as const, isGuide: guide, invited: Boolean(a.invitedAt), adventure: adventure ? { id: adventure._id, title: adventure.title } : null, crew: people.length, looked: new Set(shared.map((r) => r.userId)).size, canManage: guide || a.createdBy === u._id, toldOwn,
    hidden: toldOwn || guide ? 0 : visible.length + known.length,
    facts: toldOwn || guide ? known.map((f) => ({ id: f._id, text: f.text, by: name(f.userId), mine: f.userId === u._id })) : [],
    mine: mine.map((r) => ({ id: r._id, status: r.status, title: r.final?.title ?? a.title })),
    others: toldOwn || guide ? visible.map((r) => ({ id: r._id, by: name(r.userId), title: r.final!.title, spices: r.final!.spices })) : [],
    people: people.filter((p) => p._id !== u._id).map((p) => ({ id: p._id, name: p.name })),
    asked: asked.map((f) => ({ id: f._id, to: name(f.responderId), question: f.question, status: f.status })),
  };
}

/* ---------- Reflections ---------- */

const finishedBy = async (u: User) => (await reflections().find({ userId: u._id })).filter((r) => r.finishedAt).length;

export async function reflectionSetup(u: User, activityId: string) {
  const a = await ownActivity(u, activityId);
  if (a.planned) throw new AppError("Look back on it once it has happened.");
  const done = await finishedBy(u);
  return { title: a.title, kind: a.kind, style: u.questionStyle, ai: aiAllowed(u), solo: soloUnlocked(done), done };
}

/**
 * AI needs an adult who is in a real patrol. Before that, in a practice patrol,
 * only people on a trusted organization's email domain can use it.
 */
export function aiAllowed(u: User): boolean {
  if (!ai.aiAvailable() || !u.adult) return false;
  if (!u.practice) return u.membership === "approved" || isGuide(u);
  const domains = (process.env.AI_TRUSTED_DOMAINS ?? "learningplanetinstitute.org").toLowerCase().split(",").map((d) => d.trim()).filter(Boolean);
  return isGuide(u) || domains.includes(u.email.split("@")[1] ?? "");
}

/** Counts one AI call. False means: use the built-in version. */
async function spendAi(u: User, kindOf: "ai" | "hint" = "ai"): Promise<boolean> {
  if (!aiAllowed(u)) return false;
  const day = now().slice(0, 10);
  const limit = kindOf === "hint" ? Number(process.env.AI_HINT_LIMIT) || 200 : Number(process.env.AI_DAILY_LIMIT) || 80;
  if ((await usage().increment(`${kindOf}:${u._id}:${day}`, "count", { userId: u._id, day })) > limit) return false;
  // One ceiling for everybody, so open sign-up cannot empty the budget.
  return (await usage().increment(`all:${day}`, "count", { day })) <= (Number(process.env.AI_TOTAL_LIMIT) || 3000);
}

export async function startReflection(u: User, input: { activityId: string; mode: string; style: string }) {
  const a = await ownActivity(u, input.activityId);
  if (a.planned) throw new AppError("Look back on it once it has happened.");
  const mine = await reflections().find({ userId: u._id, activityId: a._id });
  const open = mine.find((r) => r.status === "talking" || r.status === "review");
  if (open) return open._id;
  const style = (STYLES.find((s) => s.id === input.style)?.id ?? u.questionStyle) as StyleId;
  const done = await finishedBy(u);
  const solo = input.mode === "solo" && soloUnlocked(done);
  const support = solo ? "solo" : supportFor(done);
  const mode = !solo && input.mode === "ai" && aiAllowed(u) ? "ai" : "cards";
  const first = solo ? { text: SOLO_QUESTIONS[0], options: [] } : card("moment", 0, style);
  const r: Reflection = {
    _id: randomUUID(), activityId: a._id, patrolId: a.patrolId, userId: u._id, status: "talking", mode, style, support,
    step: 0, turnsInStep: 0, turn: 0, messages: [{ role: "guide", ...first, step: 0 }], paused: false, final: null,
    sharedWithPatrol: false, checkInAt: null, checkInAnswer: null, createdAt: now(), finishedAt: null,
  };
  await reflections().insert(r);
  if (u.questionStyle !== style) await users().update({ _id: u._id }, { questionStyle: style });
  return r._id;
}

async function ownReflection(u: User, reflectionId: string) {
  requireAdult(u);
  const r = await reflections().findOne({ _id: id(reflectionId), userId: u._id });
  if (!r) throw new AppError("This reflection is private or no longer exists.");
  return r;
}

export async function openReflection(u: User, reflectionId: string) {
  const r = await ownReflection(u, reflectionId);
  const a = await activities().findOne({ _id: r.activityId });
  return {
    id: r._id, status: r.status, mode: r.mode, support: r.support, step: r.step, turn: r.turn, messages: r.messages, paused: r.paused,
    final: r.final, sharedWithPatrol: r.sharedWithPatrol, activityId: r.activityId, activityTitle: a?.title ?? "", kind: a?.kind ?? "camp",
    steps: stepsFor(r.support).map((s) => s.label),
  };
}

const PAUSE = "That sounds like it was really hard. We can stop here. You don't have to write about it, and nothing you wrote will be shared. Please talk to someone you trust, or contact a local helpline or emergency service if you are in danger.";

export async function sendMessage(u: User, input: { reflectionId: string; text: string; turn: number }) {
  const r = await ownReflection(u, input.reflectionId);
  if (r.status !== "talking") throw new AppError("This conversation is finished.");
  if (r.paused) throw new AppError("This conversation is paused.");
  if (input.turn !== r.turn) throw new AppError("This page was out of date. Please reload it.");
  const said = text(input.text, "Your answer", MAX_MESSAGE, 1);
  const a = await activities().findOne({ _id: r.activityId });
  if (!a) throw new AppError("The activity was removed.");
  const steps = stepsFor(r.support);
  const messages: Reflection["messages"] = [...r.messages, { role: "scout", text: said, step: r.step }];
  const draft: Reflection = { ...r, messages };
  const turnsInStep = r.turnsInStep + 1;
  const save = async (set: Partial<Reflection>) => {
    if (!(await reflections().update({ _id: r._id, turn: r.turn, status: "talking" }, { ...set, turn: r.turn + 1 }))) {
      throw new AppError("This page was out of date. Please reload it.");
    }
    return openReflection(u, r._id);
  };
  const pause = () => save({ paused: true, messages: [...messages, { role: "guide", text: PAUSE, step: r.step }] });
  if (soundsDistressed(said)) return pause();

  const step = steps[r.step];
  const spent = turnsInStep >= step.max[r.support];
  const last = r.step === steps.length - 1;
  if (last && spent) return finish(u, draft, a, save);

  if (r.support === "solo") {
    return save({ messages: [...messages, { role: "guide", text: SOLO_QUESTIONS[r.step + 1], step: r.step + 1 }], step: r.step + 1, turnsInStep: 0 });
  }

  // Guaranteed by code, not by the prompt: one question always asks for an action behind the change.
  const mustAskForAction = step.id === "growth" && turnsInStep === 1;
  if (r.mode === "ai" && (await spendAi(u))) {
    const [known, before] = await Promise.all([
      facts().find({ activityId: a._id }),
      u.useEarlier ? reflections().find({ userId: u._id }, { sort: { createdAt: -1 }, limit: 6 }) : Promise.resolve([]),
    ]);
    const turn = await ai.nextTurn({
      reflection: draft, activity: a, ageBand: u.ageBand, mustMoveOn: spent, mustAskForAction,
      facts: known.filter((f) => f.userId !== u._id).map((f) => f.text),
      earlier: before.filter((x) => x.final && x._id !== r._id).slice(0, 2).map((x) => [x.final!.growth, x.final!.nextThen].filter(Boolean).join(" Plan: ")),
    });
    if (turn?.distress) return pause();
    if (turn) {
      const move = !mustAskForAction && (spent || turn.goalReached);
      if (move && last) return finish(u, draft, a, save);
      const to = move ? r.step + 1 : r.step;
      const reply = [turn.acknowledge.trim(), turn.question.trim()].filter(Boolean).join("\n\n");
      return save({
        messages: [...messages, { role: "guide", text: reply, options: turn.options.map((o) => o.trim()).filter(Boolean).slice(0, 4), step: to }],
        step: to, turnsInStep: move ? 0 : turnsInStep,
      });
    }
  }
  const enough = said.split(/\s+/).length >= 12;
  const move = !mustAskForAction && (spent || enough || step.id === "growth");
  if (move && last) return finish(u, draft, a, save);
  const to = move ? r.step + 1 : r.step;
  const next = card(steps[to].id, move ? 0 : turnsInStep, r.style);
  return save({ messages: [...messages, { role: "guide", ...next, step: to }], step: to, turnsInStep: move ? 0 : turnsInStep });
}

/** After a pause, the person may choose to go on with a different, easier moment. */
export async function resumeElsewhere(u: User, reflectionId: string) {
  const r = await ownReflection(u, reflectionId);
  if (!r.paused || r.status !== "talking") return;
  const first = r.support === "solo" ? { text: SOLO_QUESTIONS[0], options: [] } : card("moment", 0, r.style);
  // Start clean, so the hard part is neither stored nor sent to the AI again.
  await reflections().update({ _id: r._id }, { paused: false, step: 0, turnsInStep: 0, turn: r.turn + 1, messages: [{ role: "guide", ...first, step: 0 }] });
}

async function finish(
  u: User, r: Reflection, a: Activity,
  save: (set: Partial<Reflection>) => ReturnType<typeof openReflection>,
) {
  const said = scoutText(r);
  let final: FinalReflection = plainFinal(r, a, stepsFor(r.support).map((s) => s.id));
  if (r.mode === "ai" && (await spendAi(u))) {
    const written = await ai.writeFinal(r, a);
    if (written) {
      const skills = checkSkills(written.skills, said);
      final = {
        ...written, title: written.title || a.title, moment: written.moment || final.moment, skills,
        spices: spicesFromSkills(skills.map((s) => s.id)), sdgs: checkSdgs(written.sdgs, said),
      };
    }
  }
  return save({ messages: r.messages, final, status: "review" });
}

export interface FinalInput {
  reflectionId: string;
  share: boolean;
  withPatrol: boolean;
  title: string;
  moment: string;
  growth: string;
  meaning: string;
  outside: string;
  nextIf: string;
  nextThen: string;
}

export async function saveFinal(u: User, input: FinalInput) {
  const r = await ownReflection(u, input.reflectionId);
  if (!r.final || r.status === "talking") throw new AppError("Finish the conversation first.");
  if (input.share && !inPatrol(u, r.patrolId)) throw new AppError("You have left this patrol, so this can only be kept private.");
  const final: FinalReflection = {
    ...r.final,
    title: text(input.title, "The title", 140, 1), moment: text(input.moment, "The moment", 1500),
    growth: text(input.growth, "What changed", 1500), meaning: text(input.meaning, "What it meant", 1500),
    outside: text(input.outside, "Your words", 1500), nextIf: text(input.nextIf, "Your plan", 300), nextThen: text(input.nextThen, "Your plan", 300),
  };
  await reflections().update({ _id: r._id }, {
    final, status: input.share === true ? "shared" : "private", sharedWithPatrol: input.share === true && input.withPatrol === true,
    finishedAt: r.finishedAt ?? now(),
    checkInAt: r.checkInAt ?? (final.nextThen ? new Date(Date.now() + 30 * 86400_000).toISOString() : null),
  });
}

export async function removeReflection(u: User, reflectionId: string) {
  const r = await ownReflection(u, reflectionId);
  await reflections().remove({ _id: r._id, userId: u._id });
}

export async function answerCheckIn(u: User, input: { reflectionId: string; answer: string }) {
  const r = await ownReflection(u, input.reflectionId);
  const answer = (["yes", "partly", "not_yet"] as const).find((x) => x === input.answer);
  if (!answer) throw new AppError("Choose an answer.");
  await reflections().update({ _id: r._id }, { checkInAnswer: answer });
}

export async function viewReflection(u: User, reflectionId: string) {
  requireAdult(u);
  const r = await reflections().findOne({ _id: id(reflectionId) });
  const denied = new AppError("This reflection is private or no longer exists.");
  if (!r?.final) throw denied;
  const own = r.userId === u._id;
  if (!own) {
    const patrol = await patrols().findOne({ _id: r.patrolId });
    const allowed = r.status === "shared" && patrol && inPatrol(u, r.patrolId) && (leads(u, patrol) || r.sharedWithPatrol);
    if (!allowed) throw denied;
  }
  const [a, author] = await Promise.all([activities().findOne({ _id: r.activityId }), users().findOne({ _id: r.userId })]);
  return {
    id: r._id, own, status: r.status, sharedWithPatrol: r.sharedWithPatrol, final: r.final, by: author?.name ?? "A former member",
    activity: { id: r.activityId, title: a?.title ?? "", kind: a?.kind ?? "camp", date: a?.date ?? "" }, science: a ? scienceOf(a) : null,
  };
}

/* ---------- What others noticed ---------- */

export async function askPeer(u: User, input: { activityId: string; userId: string; question: string }) {
  const a = await ownActivity(u, input.activityId);
  const peer = await users().findOne({ _id: id(input.userId), patrolId: a.patrolId, membership: "approved" });
  if (!peer || peer._id === u._id) throw new AppError("Choose someone from your patrol.");
  if (await feedback().findOne({ activityId: a._id, askerId: u._id, responderId: peer._id })) throw new AppError(`You have already asked ${peer.name} about this activity.`);
  const question = text(input.question, "Your question", 240, 5);
  if (soundsCruel(question)) throw new AppError("Please reword your question.");
  await feedback().insert({
    _id: randomUUID(), activityId: a._id, patrolId: a.patrolId, askerId: u._id, responderId: peer._id, question,
    status: "asked", answer: "", seen: false, createdAt: now(), answeredAt: null,
  });
  // Made-up members answer at once, so people can see how feedback works.
  if (peer.sample) await feedback().update({ activityId: a._id, askerId: u._id, responderId: peer._id }, { status: "answered", answeredAt: now(), answer: "When things got slow, you went around and asked each person what they needed. It changed the mood. Next time, ask us for help earlier too." });
}

export async function giveKudos(u: User, input: { userId: string; text: string }) {
  const patrolId = requireMember(u);
  const peer = await users().findOne({ _id: id(input.userId), patrolId, membership: "approved" });
  if (!peer || peer._id === u._id) throw new AppError("Choose someone from your patrol.");
  const answer = text(input.text, "Your message", 600, 10);
  if (soundsCruel(answer)) throw new AppError("Some of these words could hurt. Say what the person did and what it changed.");
  if ((await spendAi(u)) && (await ai.kinderWording("What did you notice?", answer))?.abusive) throw new AppError("This attacks the person. Say what they did and what it changed.");
  await feedback().insert({
    _id: randomUUID(), activityId: "", patrolId, askerId: peer._id, responderId: u._id, question: "", status: "answered",
    answer, seen: false, kudos: true, createdAt: now(), answeredAt: now(),
  });
}

async function openRequest(u: User, feedbackId: string) {
  requireMember(u);
  const f = await feedback().findOne({ _id: id(feedbackId), responderId: u._id, status: "asked" });
  if (!f) throw new AppError("This question is no longer open.");
  return f;
}

export async function suggestWording(u: User, input: { feedbackId: string; draft: string }) {
  const f = await openRequest(u, input.feedbackId);
  const draft = text(input.draft, "Your answer", 600, 10);
  const better = (await spendAi(u)) ? await ai.kinderWording(f.question, draft) : null;
  if (better?.abusive) throw new AppError("This attacks the person. Describe something they did and its effect instead.");
  return { suggestion: better?.rewrite ?? null };
}

export async function answerPeer(u: User, input: { feedbackId: string; answer: string }) {
  const f = await openRequest(u, input.feedbackId);
  const answer = text(input.answer, "Your answer", 800, 10);
  if (soundsCruel(answer)) throw new AppError("Some of these words could hurt. Describe what the person did and its effect, then a suggestion for next time.");
  if ((await spendAi(u)) && (await ai.kinderWording(f.question, answer))?.abusive) throw new AppError("This attacks the person. Describe something they did and its effect instead.");
  await feedback().update({ _id: f._id, status: "asked" }, { answer, status: "answered", answeredAt: now() });
}

export async function declinePeer(u: User, feedbackId: string) {
  const f = await openRequest(u, feedbackId);
  await feedback().update({ _id: f._id, status: "asked" }, { status: "declined" });
}

export async function viewFeedback(u: User) {
  requireAdult(u);
  const [toMe, mine] = await Promise.all([
    u.membership === "approved" ? feedback().find({ responderId: u._id, status: "asked" }, { sort: { createdAt: -1 } }) : Promise.resolve([]),
    feedback().find({ askerId: u._id }, { sort: { createdAt: -1 } }),
  ]);
  const every = [...toMe, ...mine];
  const [people, acts] = await Promise.all([
    users().find({ _id: { $in: [...new Set(every.flatMap((f) => [f.askerId, f.responderId]))] } }),
    activities().find({ _id: { $in: [...new Set(every.map((f) => f.activityId))] } }),
  ]);
  const show = (f: Feedback, other: string) => ({
    id: f._id, question: f.question, answer: f.answer, status: f.status, kudos: f.kudos === true, fresh: f.status === "answered" && !f.seen, at: f.answeredAt ?? f.createdAt,
    person: people.find((p) => p._id === other)?.name ?? "A former member", activity: acts.find((a) => a._id === f.activityId)?.title ?? "",
  });
  if (mine.some((f) => f.status === "answered" && !f.seen)) await feedback().update({ askerId: u._id, status: "answered" }, { seen: true });
  const peers = u.membership === "approved" && u.patrolId ? await users().find({ patrolId: u.patrolId, membership: "approved" }) : [];
  return {
    toMe: toMe.map((f) => show(f, f.askerId)), mine: mine.map((f) => show(f, f.responderId)), ai: aiAllowed(u),
    peers: peers.filter((p) => p._id !== u._id).map((p) => ({ id: p._id, name: p.name })),
  };
}

/* ---------- The three maps ---------- */

export type { Mood };

export async function trail(u: User) {
  requireAdult(u);
  const member = u.membership === "approved" && u.patrolId;
  const day = now().slice(0, 10);
  // Everything goes out together: each trip to the database costs time on every tap.
  const [mine, inbox, patrol, patrolActs, asked, trips, written] = await Promise.all([
    reflections().find({ userId: u._id }, { sort: { createdAt: 1 } }),
    member ? feedback().find({ responderId: u._id, status: "asked" }) : Promise.resolve([]),
    member ? patrols().findOne({ _id: u.patrolId! }) : Promise.resolve(null),
    member ? activities().find({ patrolId: u.patrolId! }, { sort: { date: -1 }, limit: 200 }) : Promise.resolve([]),
    feedback().find({ askerId: u._id }), member ? adventures().find({ patrolId: u.patrolId! }) : Promise.resolve([]),
    sparks().find({ userId: u._id }, { sort: { day: -1 }, limit: 5 }),
  ]);
  const news = asked.filter((f) => f.status === "answered" && f.seen === false);
  const missing = mine.map((r) => r.activityId).filter((x) => !patrolActs.some((a) => a._id === x));
  const acts = [...patrolActs, ...(missing.length ? await activities().find({ _id: { $in: missing } }) : [])];
  const skipped = new Set(u.skips ?? []);
  const happened = patrolActs.filter((a) => !a.planned);
  const stops = mine.flatMap((r) => {
    const a = acts.find((x) => x._id === r.activityId);
    return a ? [{ id: r._id, activityId: a._id, title: r.final?.title ?? a.title, kind: a.kind, date: a.date, status: r.status, spices: r.final?.spices ?? [] }] : [];
  });
  const done = mine.filter((r) => r.finishedAt && r.final);
  const waiting = happened.filter((a) => !skipped.has(a._id) && !mine.some((r) => r.activityId === a._id)).sort((a, b) => (b.invitedAt ?? "").localeCompare(a.invitedAt ?? "")).slice(0, 3).map((a) => ({ id: a._id, title: a.title, kind: a.kind, invited: Boolean(a.invitedAt) }));
  const record = happened.map((a) => {
    const r = mine.filter((x) => x.activityId === a._id).at(-1);
    const about = asked.filter((f) => f.activityId === a._id && !f.kudos);
    return {
      id: a._id, title: a.title, kind: a.kind, date: a.date, adventure: trips.find((t) => t._id === a.adventureId)?.title ?? "", worked: a.result?.worked ?? null, invited: Boolean(a.invitedAt),
      reflection: r?._id ?? null, status: r ? (r.status === "talking" || r.status === "review" ? "open" as const : "done" as const) : skipped.has(a._id) ? "skipped" as const : "new" as const,
      asked: about.length, answered: about.filter((f) => f.status === "answered").length, skills: (r?.final?.skills ?? []).map((k) => SKILLS.find((x) => x.id === k.id)?.label ?? "").filter(Boolean),
    };
  });
  const due = mine.filter((r) => r.checkInAt && !r.checkInAnswer && r.checkInAt <= now() && r.final?.nextThen)
    .map((r) => ({ id: r._id, nextIf: r.final!.nextIf, nextThen: r.final!.nextThen }));
  const open = stops.filter((s) => s.status === "talking" || s.status === "review");
  const fresh = done.some((r) => Date.now() - Date.parse(r.finishedAt!) < 24 * 3600_000);
  const mood: Mood = inbox.length || news.length ? "campfire" : fresh ? "aurora" : open.length || waiting.length ? "golden" : done.length ? "day" : "dawn";
  const skills = SKILLS.map((s) => ({ id: s.id, label: s.label, means: s.means, spicesOf: s.spices, quotes: done.flatMap((r) => r.final!.skills.filter((x) => x.id === s.id).map((x) => x.quote)) })).filter((s) => s.quotes.length);
  const recentSparks = written.slice(0, 5);
  const today = recentSparks.find((x) => x.day === day);
  return {
    spark: { question: today?.question ?? sparkFor(day), answer: today?.answer ?? "" },
    sparks: recentSparks.filter((x) => x.day !== day).map((x) => ({ day: x.day, question: x.question, answer: x.answer })),
    practice: u.practice === true, ai: aiAllowed(u), waitingToJoin: Boolean(u.wants),
    mood, stops, waiting, due, open, inbox: inbox.length, news: news.length, skills, done: done.length,
    record, things: member ? thingsToDo(record, happened, inbox.length) : [],
    spices: SPICES.map((s) => ({ id: s.id, count: done.filter((r) => r.final!.spices.includes(s.id)).length })),
    patrol: patrol ? { id: patrol._id, name: patrol.name, emblem: patrol.emblem } : null,
  };
}

export interface Thing { id: string; icon: string; title: string; about: string; href: string }
type Entry = { id: string; title: string; status: "open" | "done" | "new" | "skipped"; asked: number; worked: Worked | null };

/** Small things a Scout can do now, most useful first. Looking back has its own place above these. */
function thingsToDo(record: Entry[], acts: Activity[], inbox: number): Thing[] {
  const out: Thing[] = [];
  if (inbox) out.push({ id: "answer", icon: "heart", title: "Answer a teammate", about: inbox === 1 ? "One person asked what you noticed" : `${inbox} people asked what you noticed`, href: "/feedback" });
  const ask = record.find((r) => r.status === "done" && !r.asked);
  if (ask) out.push({ id: "ask", icon: "people", title: "Ask what they saw", about: ask.title, href: `/activity/${ask.id}#ask` });
  const fire = record.find((r) => !r.worked);
  if (fire) out.push({ id: "fire", icon: "flame", title: "Did it work?", about: `Decide by the fire: ${fire.title}`, href: `/activity/${fire.id}/campfire` });
  const test = acts.find((a) => scienceOf(a).notes.length);
  if (test) out.push({ id: "test", icon: "science", title: "The science of it", about: test.title, href: `/activity/${test._id}#science` });
  out.push({ id: "ideas", icon: "target", title: "Find an activity", about: "That fits a global goal", href: "/patrol?tab=ideas" });
  out.push({ id: "kudos", icon: "check", title: "Thank someone", about: "Say what they did well", href: "/feedback" });
  out.push({ id: "world", icon: "world", title: "See what others tried", about: "And what didn't work", href: "/world" });
  return out.slice(0, 6);
}

const sparkFor = (day: string) => SPARKS[Math.floor(Date.parse(`${day}T00:00:00Z`) / 86400_000) % SPARKS.length];

export async function answerSpark(u: User, answer: string) {
  requireAdult(u);
  const said = text(answer, "Your answer", 400, 1);
  const day = now().slice(0, 10);
  const key = `${u._id}:${day}`;
  if (await sparks().update({ _id: key }, { answer: said })) return;
  await sparks().insert({ _id: key, userId: u._id, day, question: sparkFor(day), answer: said });
}

export async function patrolView(u: User) {
  const patrolId = requireMember(u);
  const own = patrols().findOne({ _id: patrolId });
  const [patrol, group, looked, trips, every, all, people, asking] = await Promise.all([
    own, own.then((p) => (p?.groupId ? groups().findOne({ _id: p.groupId }) : null)), reflections().find({ userId: u._id }), adventures().find({ patrolId }, { sort: { date: -1 } }), activities().find({ patrolId }, { sort: { date: 1 } }),
    reflections().find({ patrolId, status: "shared" }), users().find({ patrolId }), users().find({ wants: patrolId }),
  ]);
  if (!patrol) throw new AppError("This patrol no longer exists.");
  const acts = every.filter((a) => !a.planned);
  const nameOf = (x: string | null) => (x === u._id ? "You" : people.find((p) => p._id === x)?.name ?? "A former member");
  const guide = leads(u, patrol);
  const mineDone = new Set(looked.map((r) => r.activityId));
  const recent = acts.some((a) => Date.now() - Date.parse(a.createdAt) < 3 * 86400_000);
  const mood: Mood = !acts.length ? "dawn" : acts.some((a) => !mineDone.has(a._id)) ? "golden" : recent ? "aurora" : "day";
  return {
    id: patrol._id, name: patrol.name, country: patrol.country, emblem: patrol.emblem, isGuide: guide, mood,
    practice: patrol.practice === true, ai: aiAllowed(u), waitingToJoin: Boolean(u.wants),
    group: group ? { name: group.name, city: group.city, country: group.country } : null, tally: tally(acts), tried: whatWorked(acts), notebook: notebookOf(acts),
    adventures: trips.map((t) => { const own = acts.filter((a) => a.adventureId === t._id); return { id: t._id, title: t.title, date: t.date, kinds: [...new Set(own.map((a) => a.kind))].slice(0, 4), count: own.length, plans: every.filter((a) => a.planned && a.adventureId === t._id).length, tally: tally(own), toDo: own.filter((a) => !mineDone.has(a._id)).length }; }),
    plans: every.filter((a) => a.planned).map((a) => ({ id: a._id, title: a.title, kind: a.kind, story: a.story, steps: a.steps ?? [], aims: a.aims ?? [], lens: a.lens ?? "", adventureId: a.adventureId ?? null, mine: a.createdBy === u._id || guide })),
    feed: [
      ...every.map((a) => ({ id: a._id, at: a.createdAt, who: nameOf(a.createdBy), what: a.planned ? "planned" : "added", title: a.title, href: a.planned ? null : `/activity/${a._id}` })),
      ...all.filter((r) => r.final && r.finishedAt && (guide || r.sharedWithPatrol || r.userId === u._id)).map((r) => ({ id: r._id, at: r.finishedAt!, who: nameOf(r.userId), what: "shared", title: r.final!.title, href: `/reflection/${r._id}` })),
    ].sort((a, b) => b.at.localeCompare(a.at)).slice(0, 8),
    code: guide && !patrol.practice ? patrol.code : null, impact: impactOf(acts, all),
    activities: acts.map((a) => ({
      id: a._id, title: a.title, kind: a.kind, date: a.date, published: a.published, adventureId: a.adventureId ?? null, worked: a.result?.worked ?? null,
      reflected: mineDone.has(a._id), impact: impactOf([a], all.filter((r) => r.activityId === a._id)),
    })),
    members: people.filter((p) => p.membership === "approved").map((p) => ({ id: p._id, name: p.name, guide: p._id === patrol.guideId })),
    pending: guide ? [...asking, ...people.filter((p) => p.membership === "pending")].map((p) => ({ id: p._id, name: p.name, email: p.email })) : [],
  };
}

/** What the patrols of one Scout group did together, and the other groups in the same city. */
export async function groupView(u: User) {
  const patrolId = requireMember(u);
  const [patrol, known] = await Promise.all([patrols().findOne({ _id: patrolId }), groups().find()]);
  const group = known.find((g) => g._id === patrol?.groupId);
  if (!patrol || !group) return { group: null, practice: patrol?.practice === true, isGuide: Boolean(patrol && leads(u, patrol)) };
  const sites = known.filter((g) => g.cityKey === group.cityKey);
  const near = (await patrols().find({ groupId: { $in: sites.map((g) => g._id) } })).filter((p) => p.status !== "waiting");
  const ids = near.map((p) => p._id);
  const [every, shared] = await Promise.all([activities().find({ patrolId: { $in: ids } }), reflections().find({ patrolId: { $in: ids }, status: "shared" })]);
  const acts = every.filter((a) => !a.planned);
  const sum = (list: Patrol[]) => {
    const own = acts.filter((a) => list.some((p) => p._id === a.patrolId));
    return { patrols: list.length, activities: own.length, tally: tally(own), impact: impactOf(own, shared.filter((r) => own.some((a) => a._id === r.activityId))), tried: whatWorked(own) };
  };
  const ours = near.filter((p) => p.groupId === group._id);
  const results = acts.filter((a) => a.result && ours.some((p) => p._id === a.patrolId)).sort((a, b) => b.result!.at.localeCompare(a.result!.at)).slice(0, 12);
  return {
    practice: false, isGuide: leads(u, patrol), group: { id: group._id, name: group.name, city: group.city, country: group.country }, mine: patrolId, ...sum(ours),
    list: ours.map((p) => ({ id: p._id, name: p.name, emblem: p.emblem, ...sum([p]) })),
    // Shared inside the group: the title and what the patrol decided by the fire. Stories, names and reflections are not.
    results: results.map((a) => ({ id: a._id, title: a.title, kind: a.kind, patrol: ours.find((p) => p._id === a.patrolId)!.name, worked: a.result!.worked, how: a.result!.how, next: a.result!.next, open: a.published || a.patrolId === patrolId })),
    city: { ...sum(near), groups: sites.map((g) => ({ id: g._id, name: g.name, mine: g._id === group._id, ...sum(near.filter((p) => p.groupId === g._id)) })).filter((g) => g.patrols) },
  };
}

export async function worldView(u: User) {
  requireAdult(u);
  const [acts, all] = await Promise.all([activities().find({ published: true }, { sort: { date: -1 }, limit: 1000 }), patrols().find({ practice: { $ne: true } })]);
  const ids = acts.map((a) => a._id);
  const [shared, cheers] = await Promise.all([reflections().find({ status: "shared", activityId: { $in: ids } }), reactions().find({ activityId: { $in: ids } })]);
  return all.flatMap((p) => {
    const own = acts.filter((a) => a.patrolId === p._id);
    if (!own.length) return [];
    const spot = world.countries.find((c) => c.name === p.country);
    return [{
      id: p._id, name: p.name, country: p.country, emblem: p.emblem, lat: spot?.lat ?? 0, lon: spot?.lon ?? 0, example: false,
      impact: impactOf(own, shared.filter((r) => own.some((a) => a._id === r.activityId))),
      activities: own.slice(0, 12).map((a) => ({
        id: a._id, title: a.title, kind: a.kind, story: a.story, problem: a.problem, outcome: a.outcome, result: a.result ? { worked: a.result.worked, how: a.result.how, next: a.result.next } : null, cheers: countCheers(cheers.filter((c) => c.activityId === a._id), u._id),
        impact: impactOf([a], shared.filter((r) => r.activityId === a._id)),
      })),
    }];
  });
}

/* ---------- Patterns for managers: groups only, never people ---------- */

const band = (n: number) => (n >= 50 ? "50 or more" : n >= 20 ? "20 to 49" : n >= 10 ? "10 to 19" : `${MIN_GROUP} to 9`);

export async function movementView(u: User) {
  if (!canSeeMovement(u)) throw new AppError("This page is for managers.");
  const all = (await patrols().find({ practice: { $ne: true } })).filter((p) => p.status !== "waiting");
  const scope = !isAdmin(u) && u.managerCountry ? u.managerCountry : null;
  const mine = scope ? all.filter((p) => p.country === scope) : all;
  const ids = mine.map((p) => p._id);
  const [shared, acts, people] = await Promise.all([
    reflections().find({ status: "shared", patrolId: { $in: ids } }), activities().find({ patrolId: { $in: ids } }), users().find({ patrolId: { $in: ids } }),
  ]);
  const rows = shared.filter((r) => r.final);
  const group = (label: string, list: Reflection[]) => {
    const size = new Set(list.map((r) => r.userId)).size;
    if (size < MIN_GROUP) return null;
    return {
      label, people: band(size),
      // Rounded to the nearest 10, so nobody can be singled out by comparing groups.
      spices: SPICES.map((s) => ({ id: s.id, share: Math.round((list.filter((r) => r.final!.spices.includes(s.id)).length / list.length) * 10) * 10 })),
    };
  };
  const split = (labels: readonly string[], of: (r: Reflection) => string | null | undefined) => {
    const groups = labels.map((l) => ({ l, list: rows.filter((r) => of(r) === l) })).filter((g) => g.list.length);
    const shown = groups.map((g) => group(g.l, g.list)).filter((g) => g !== null);
    return { shown, hidden: groups.length - shown.length };
  };
  const kindOf = new Map(acts.map((a) => [a._id, kind(a.kind).label as string]));
  const bandOf = new Map(people.map((p) => [p._id, p.ageBand]));
  const countryOf = new Map(mine.map((p) => [p._id, p.country]));
  return {
    scope, patrols: mine.length, groups: new Set(mine.map((p) => p.groupId).filter(Boolean)).size, tally: tally(acts), tried: whatWorked(acts), published: acts.filter((a) => a.published).length,
    overall: group("Everyone", rows),
    byKind: split(KINDS.map((k) => k.label), (r) => kindOf.get(r.activityId)),
    byAge: split(AGE_BANDS, (r) => bandOf.get(r.userId)),
    byCountry: scope ? { shown: [], hidden: 0 } : split([...new Set(mine.map((p) => p.country))].sort(), (r) => countryOf.get(r.patrolId)),
  };
}

/* ---------- Your data is yours ---------- */

export async function exportData(u: User) {
  const [mine, own, given, received, added, daily] = await Promise.all([
    reflections().find({ userId: u._id }), facts().find({ userId: u._id }),
    feedback().find({ responderId: u._id }), feedback().find({ askerId: u._id }), activities().find({ createdBy: u._id }), sparks().find({ userId: u._id }),
  ]);
  const plain = (f: Feedback) => ({ question: f.question, answer: f.answer, status: f.status, createdAt: f.createdAt });
  return {
    exportedAt: now(),
    account: { name: u.name, email: u.email, role: u.role, ageBand: u.ageBand ?? null, questionStyle: u.questionStyle, createdAt: u.createdAt },
    reflections: mine, dailySparks: daily.map(({ day, question, answer }) => ({ day, question, answer })), factsShared: own.map((f) => f.text), activitiesAdded: added, feedbackGiven: given.map(plain), feedbackReceived: received.map(plain),
  };
}

export async function deleteAccount(u: User, confirmation: string) {
  if (confirmation !== "DELETE") throw new AppError("Type DELETE to confirm.");
  await dropRequest(u);
  await endPractice(u);
  await sparks().remove({ userId: u._id });
  await reactions().remove({ userId: u._id });
  await reflections().remove({ userId: u._id });
  await facts().remove({ userId: u._id });
  await feedback().remove({ askerId: u._id });
  await feedback().remove({ responderId: u._id });
  await usage().remove({ userId: u._id });
  // Activities belong to the patrol, so they stay, without the person's name.
  await activities().update({ createdBy: u._id }, { createdBy: null });
  await adventures().update({ createdBy: u._id }, { createdBy: null });
  await patrols().update({ guideId: u._id }, { guideId: null });
  await users().remove({ _id: u._id });
}

export async function waitingFor(u: User): Promise<number> {
  if (u.membership !== "approved") return 0;
  const [asked, news] = await Promise.all([
    feedback().find({ responderId: u._id, status: "asked" }), feedback().find({ askerId: u._id, status: "answered", seen: false }),
  ]);
  return asked.length + news.length;
}

/* ---------- Help while writing. Each has a version that works without AI. ---------- */

const words = (t: string) => [...new Set(t.toLowerCase().match(/[\p{L}]{4,}/gu) ?? [])];
const FILLER = new Set(["what", "when", "that", "this", "with", "have", "they", "them", "their", "there", "from", "about", "other", "others", "patrol", "patrols", "deal", "does", "could", "would", "should", "want", "some", "people", "anyone", "tried"]);

/** Turns one loose sentence or voice note into the fields of an activity. */
export async function draftActivity(u: User, said: string) {
  requireMember(u);
  const raw = text(said, "Your description", 2000, 12);
  const d = (await spendAi(u)) ? await ai.draftActivity(raw) : null;
  const first = raw.split(/[.!?\n]/)[0].trim();
  const parts = first.split(/,\s*(?:so\s+)?|\s(?:because|when|while|so|but|and then|and|after|before|until)\s/i).map((x) => x.trim()).filter(Boolean);
  // What they did makes a better name than the problem that started it.
  const did = parts.find((x) => /^we\s/i.test(x))?.replace(/^we\s+(also\s+)?/i, "") ?? parts[0] ?? first;
  const clause = did[0].toUpperCase() + did.slice(1);
  const short = clause.split(/\s+/).length >= 2 ? clause : first;
  const title = d?.title.trim() || (short.split(/\s+/).length > 9 ? `${short.split(/\s+/).slice(0, 9).join(" ")}…` : short);
  return { title: title.slice(0, 90), kind: KINDS.find((k) => k.id === d?.kind)?.id ?? guessKind(raw), story: d?.story.trim() || raw, problem: d?.problem ?? "", outcome: d?.outcome ?? "", question: d?.question ?? "", ai: Boolean(d) };
}

export async function writingHint(u: User, input: { field: string; text: string; context: string }) {
  requireMember(u);
  const field = (["activity", "reflection", "feedback", "kudos", "plan"] as const).find((f) => f === input.field);
  const draft = typeof input.text === "string" ? input.text.slice(0, 1500) : "";
  if (!field || draft.length < 12 || soundsDistressed(draft) || !(await spendAi(u, "hint"))) return null;
  return ai.writingHint(field, draft, String(input.context ?? "").slice(0, 600));
}

export async function ideas(u: User, wish: string, goal?: number | null) {
  const v = await patrolView(u);
  const missing = SPICES.filter((s) => !v.impact.spices.includes(s.id)).map((s) => s.id);
  const asked = text(wish ?? "", "Your wish", 300);
  const aim = (SDGS.find((g) => g.id === goal)?.id ?? null) as SdgId | null;
  const list = (await spendAi(u)) ? await ai.adventureIdeas(asked, v.country, missing, v.activities.slice(-8).map((a) => a.title), aim) : null;
  if (list?.ideas.length) return { ideas: list.ideas.slice(0, 3).map((i) => ({ ...i, kind: KINDS.find((k) => k.id === i.kind)?.id ?? "event", steps: i.steps.slice(0, 4), sdgs: (aim ? [aim] : []) as SdgId[] })), ai: true };
  const want = words(asked);
  const taken = new Set([...v.plans, ...v.activities].map((a) => a.title));
  const score = (i: (typeof IDEAS)[number]) => want.filter((w) => `${i.title} ${i.why}`.toLowerCase().includes(w)).length * 3 + (missing.includes(i.spice) ? 1 : 0) + (aim && i.sdgs.includes(aim) ? 50 : 0);
  const spin = new Date().getUTCMinutes();
  return { ideas: IDEAS.map((i, n) => ({ i, k: score(i) + ((n * 7 + spin) % 13) / 14 })).filter((x) => !taken.has(x.i.title) && (!aim || x.i.sdgs.includes(aim))).sort((a, b) => b.k - a.k).slice(0, 3).map(({ i }) => ({ title: i.title, kind: i.kind as string, why: i.why, science: i.science, steps: i.steps, sdgs: i.sdgs })), ai: false };
}

/** Rebuilds another group's story as a first plan for this patrol. */
export async function adaptStory(u: User, input: { title: string; story: string; problem: string; outcome: string }) {
  const v = await patrolView(u);
  const from = { title: text(input.title, "The title", 90, 1), story: text(input.story ?? "", "The story", 2000), problem: text(input.problem ?? "", "The problem", 800), outcome: text(input.outcome ?? "", "The outcome", 1200) };
  const plan = (await spendAi(u)) ? await ai.adaptStory(from, v.country) : null;
  return plan ? { title: plan.title.slice(0, 90), why: plan.why, steps: plan.steps.slice(0, 4), question: plan.question, ai: true }
    : { title: `Our version: ${from.title}`.slice(0, 90), why: from.problem || from.story, steps: ["Find out whether we have the same problem here", "Choose one small part we can try in a day", from.outcome ? "Start from what they learned, not from zero" : "Ask someone local what has been tried", "Decide how we will know if it helped"], question: "What is different about our place?", ai: false };
}

export async function addPlan(u: User, input: { title: string; kind: string; why: string; steps: string[]; sdgs?: number[]; adventureId?: string | null; science?: string }) {
  const patrolId = requireMember(u);
  if ((await activities().find({ patrolId, planned: true })).length >= 12) throw new AppError("Your patrol already has 12 plans. Finish or remove one first.");
  const plan: Activity = {
    _id: randomUUID(), patrolId, adventureId: input.adventureId ? (await ownAdventure(u, input.adventureId))._id : null, aims: SDGS.map((g) => g.id).filter((g) => (input.sdgs ?? []).includes(g)).slice(0, 4), title: text(input.title, "The title", 90, 3), kind: (KINDS.find((k) => k.id === input.kind)?.id ?? "event") as KindId, date: now().slice(0, 10),
    story: text(input.why ?? "", "The reason", 2000), lens: text(input.science ?? "", "The science", 400), problem: "", outcome: "", sdgs: [], planned: true, published: false, createdBy: u._id, createdAt: now(),
    steps: (Array.isArray(input.steps) ? input.steps : []).slice(0, 6).map((x) => text(x, "A step", 200)).filter(Boolean),
  };
  await activities().insert(plan);
  return plan._id;
}

export interface MapStory { id: string; title: string; text: string; place: string }
/** Finds what other patrols tried, from a question in plain words. */
export async function askMap(u: User, input: { question: string; examples: MapStory[] }) {
  const question = text(input.question, "Your question", 300, 3);
  const real: MapStory[] = (await worldView(u)).flatMap((p) => p.activities.map((a) => ({ id: a.id, title: a.title, text: [a.story, a.problem, a.outcome].join(" "), place: p.country })));
  const list = [...real, ...(Array.isArray(input.examples) ? input.examples : []).slice(0, 40).map((x) => ({ id: String(x.id).slice(0, 80), title: String(x.title).slice(0, 90), text: String(x.text).slice(0, 700), place: String(x.place).slice(0, 60) }))];
  const known = new Set(list.map((x) => x.id));
  const found = list.length && (await spendAi(u)) ? await ai.searchStories(question, list.slice(0, 80)) : null;
  if (found) return { answer: found.answer, hits: found.hits.filter((h) => known.has(h.id)).slice(0, 5), ai: true };
  const want = words(question).filter((w) => !FILLER.has(w)).map((w) => w.replace(/(ing|ers|er|es|s|ed)$/, ""));
  const hits = list.map((x) => ({ id: x.id, n: want.filter((w) => `${x.title} ${x.text}`.toLowerCase().includes(w)).length })).filter((x) => x.n).sort((a, b) => b.n - a.n).slice(0, 5);
  return { answer: hits.length ? "These stories mention the same words." : "Nothing on the map mentions that yet. Try a simpler word, such as litter, water or trees.", hits: hits.map((h) => ({ id: h.id, why: "" })), ai: false };
}

/** What a person's own shared and private reflections have in common. Only they see it. */
export async function trailInsight(u: User) {
  requireAdult(u);
  const finals = (await reflections().find({ userId: u._id }, { sort: { createdAt: -1 }, limit: 12 })).filter((r) => r.final && r.finishedAt).map((r) => r.final!);
  if (!finals.length) throw new AppError("Finish one reflection first.");
  const seen = (await spendAi(u)) ? await ai.trailInsight(finals.map((f) => [f.moment, f.growth, ...f.skills.map((x) => x.quote)].filter(Boolean).join(" "))) : null;
  if (seen) return { ...seen, ai: true };
  const count = SKILLS.map((k) => ({ k, n: finals.filter((f) => f.skills.some((x) => x.id === k.id)).length })).sort((a, b) => b.n - a.n)[0];
  return { noticed: count.n ? `“${count.k.label}” comes up in ${count.n} of your ${finals.length} reflections.` : "Your reflections describe moments, but not yet what you did in them.", question: count.n ? "When does this come easily to you, and when does it not?" : "What is one thing you did yourself last time?", ai: false };
}

export const FORMATS = ["cv", "interview", "application", "profile"] as const;
export async function outsideWords(u: User, input: { reflectionId: string; format: string }) {
  const r = await ownReflection(u, input.reflectionId);
  const format = FORMATS.find((f) => f === input.format);
  if (!r.final || !format) throw new AppError("Finish the reflection first.");
  const f = r.final;
  const made = (await spendAi(u)) ? await ai.outsideWords(format, f) : null;
  if (made) return { text: made.text, ai: true };
  const skills = f.skills.map((x) => SKILLS.find((k) => k.id === x.id)!.label);
  const base = f.outside || f.moment;
  const list = {
    cv: [f.title, ...f.skills.map((x) => `• ${SKILLS.find((k) => k.id === x.id)!.label}: ${x.quote}`), f.outside && `• ${f.outside}`],
    interview: [`The situation: ${f.moment}`, f.skills.length ? `What I did: ${f.skills.map((x) => x.quote).join(" ")}` : "", f.growth && `What changed: ${f.growth}`],
    application: [[base, f.growth, f.nextThen && `Next, ${f.nextIf ? `if ${f.nextIf}, ` : ""}${f.nextThen}`].filter(Boolean).join(" ")],
    profile: [f.title, base, skills.length ? `Skills shown: ${skills.join(", ")}` : ""],
  }[format];
  return { text: list.filter(Boolean).join("\n"), ai: false };
}
