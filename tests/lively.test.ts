import { beforeEach, describe, expect, it, vi } from "vitest";
import { partsOf, readLive } from "@/lib/live";
import * as s from "@/lib/service";
import { clearStore, collection } from "@/lib/store";
import type { User } from "@/lib/types";

const fresh = async (u: User) => (await collection<User>("users").findOne({ _id: u._id }))!;
async function person(email: string) {
  const u = await s.ensureUser(email, email.split("@")[0]);
  await s.confirmAdult(u, { name: email.split("@")[0], adult: true });
  return fresh(u);
}
const practicing = async (email: string) => { const u = await person(email); await s.startPractice(u); return fresh(u); };
const real = async () => {
  const admin = await person("admin@example.org");
  await s.createPatrol(admin, { name: "Real Foxes", country: "France", city: "Paris", group: "Loups", emblem: "pine" });
  return fresh(admin);
};

beforeEach(async () => {
  process.env.ADMIN_EMAILS = "admin@example.org";
  delete process.env.GEMINI_API_KEY;
  vi.unstubAllGlobals();
  await clearStore();
});

describe("practice patrol", () => {
  it("is full of things to try, and labeled as sample", async () => {
    const u = await practicing("ana@example.org");
    const v = await s.patrolView(u);
    expect(v.activities.length).toBe(5);
    expect(v.adventures.length).toBe(3);
    expect(v.plans.length).toBe(1);
    expect(v.impact.spices.length).toBeGreaterThan(2);
    expect(v.members.filter((m) => m.id !== u._id).every((m) => m.name.includes("(sample)"))).toBe(true);
    expect((await s.trail(u)).waiting.length).toBeGreaterThan(0);
  });
  it("never reaches the world map, the patterns, or the admin list", async () => {
    const u = await practicing("ana@example.org");
    const admin = await real();
    const [a] = (await s.patrolView(u)).activities;
    await expect(s.publishActivity(u, { activityId: a.id, published: true })).rejects.toThrow(/Practice/);
    expect(await s.worldView(admin)).toEqual([]);
    expect(await s.movementView(admin)).toMatchObject({ patrols: 1, overall: null });
    expect(JSON.stringify(await s.adminView(admin))).not.toContain("sample");
    await expect(s.viewActivity(admin, a.id)).rejects.toThrow(/private/);
  });
  it("lets someone practice while their patrol waits for approval, then clears itself", async () => {
    const admin = await real();
    const u = await person("ana@example.org");
    await s.createPatrol(u, { name: "Owls", country: "France", city: "Lyon", group: "Loups", emblem: "moon" });
    await s.startPractice(await fresh(u));
    expect(await fresh(u)).toMatchObject({ practice: true, wants: expect.any(String) });
    const [w] = (await s.adminView(admin)).waiting;
    await s.decidePatrol(admin, { patrolId: w.id, approve: true });
    expect(await fresh(u)).toMatchObject({ practice: false, patrolId: w.id, wants: null, membership: "approved" });
    expect(await collection<User>("users").find({ sample: true })).toEqual([]);
    expect(await collection("adventures").find()).toEqual([]);
  });
  it("cannot be joined by code or used to reach a real patrol", async () => {
    const u = await practicing("ana@example.org");
    const other = await person("eve@example.org");
    await expect(s.joinPatrol(other, `PRACTICE-${u.patrolId}`)).rejects.toThrow();
    const admin = await real();
    const id = await s.addPlan(admin, { title: "Secret plan", kind: "camp", why: "", steps: [] });
    await expect(s.viewActivity(u, id)).rejects.toThrow(/private/);
  });
  it("uses AI only for trusted people", async () => {
    process.env.GEMINI_API_KEY = "x";
    expect(s.aiAllowed(await practicing("ana@example.org"))).toBe(false);
    expect(s.aiAllowed(await practicing("f@learningplanetinstitute.org"))).toBe(true);
    expect(s.aiAllowed(await practicing("f@evil-learningplanetinstitute.org"))).toBe(false);
  });
});

describe("plans, kudos, reactions and sparks", () => {
  it("turns a plan into an activity once it has happened", async () => {
    const u = await real();
    const id = await s.addPlan(u, { title: "Repair café", kind: "build", why: "Fix things", steps: ["Ask around"] });
    await expect(s.startReflection(u, { activityId: id, mode: "cards", style: "camera" })).rejects.toThrow(/happened/);
    await expect(s.publishActivity(u, { activityId: id, published: true })).rejects.toThrow(/happened/);
    await s.addActivity(u, { planId: id, title: "Repair café", kind: "build", date: new Date().toISOString().slice(0, 10), story: "We repaired twelve lamps and recycled the rest.", problem: "", outcome: "" });
    const v = await s.patrolView(u);
    expect([v.plans.length, v.activities.length, v.impact.sdgs]).toEqual([0, 1, [12]]);
  });
  it("keeps kudos between two people, and refuses cruel ones", async () => {
    const u = await practicing("ana@example.org");
    const peer = (await s.patrolView(u)).members.find((m) => m.id !== u._id)!;
    await expect(s.giveKudos(u, { userId: peer.id, text: "You are such an idiot today" })).rejects.toThrow(/hurt/);
    await s.giveKudos(u, { userId: peer.id, text: "I noticed that you waited for me on the hill" });
    expect((await s.viewFeedback(u)).mine.some((f) => f.answer.includes("on the hill"))).toBe(false);
    const other = await person("eve@example.org");
    await expect(s.giveKudos(other, { userId: peer.id, text: "I noticed that you waited" })).rejects.toThrow(/member/);
  });
  it("counts one reaction for each person, and none on private activities", async () => {
    const u = await real();
    const id = await s.addActivity(u, { title: "River day", kind: "water", date: "2026-12-01", story: "We cleaned the river with neighbors.", problem: "", outcome: "" });
    const eve = await person("eve@example.org");
    await expect(s.react(eve, { activityId: id, kind: "thanks" })).rejects.toThrow(/private/);
    await s.publishActivity(u, { activityId: id, published: true });
    await s.react(eve, { activityId: id, kind: "thanks" });
    await s.react(eve, { activityId: id, kind: "try" });
    expect((await s.viewActivity(u, id)).cheers.filter((c) => c.count).map((c) => c.id)).toEqual(["try"]);
    await s.react(eve, { activityId: id, kind: "try" });
    expect((await s.viewActivity(u, id)).cheers.every((c) => c.count === 0)).toBe(true);
  });
  it("keeps the daily spark private, exports it and deletes it", async () => {
    const u = await practicing("ana@example.org");
    await s.answerSpark(u, "I asked for help");
    await s.answerSpark(u, "I asked for help twice");
    expect((await s.trail(u)).spark.answer).toBe("I asked for help twice");
    expect((await s.exportData(u)).dailySparks.length).toBe(1);
    expect(JSON.stringify(await s.patrolView(u))).not.toContain("asked for help twice");
    await s.deleteAccount(u, "DELETE");
    for (const c of ["users", "patrols", "activities", "reflections", "feedback", "facts", "sparks", "adventures"]) expect(await collection(c).find()).toEqual([]);
  });
});

describe("help while writing", () => {
  it("works without AI", async () => {
    const u = await practicing("ana@example.org");
    const d = await s.draftActivity(u, "We planted trees near the forest because the old ones fell in the storm");
    expect(d).toMatchObject({ kind: "nature", ai: false });
    expect((await s.ideas(u, "something with repair")).ideas.length).toBe(3);
    expect((await s.askMap(u, { question: "How do others deal with litter?", examples: [{ id: "ex-1", title: "River bins", text: "Litter came back", place: "France" }] })).hits).toEqual([{ id: "ex-1", why: "" }]);
    expect((await s.adaptStory(u, { title: "River bins", story: "", problem: "Litter", outcome: "" })).steps.length).toBeGreaterThan(2);
    expect(await s.writingHint(u, { field: "reflection", text: "I stopped the group there", context: "" })).toBeNull();
  });
  it("never lets search return something that is not on the map", async () => {
    const u = await practicing("x@learningplanetinstitute.org");
    process.env.GEMINI_API_KEY = "x";
    vi.stubGlobal("fetch", async () => new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: JSON.stringify({ answer: "Yes", hits: [{ id: "made-up", why: "" }, { id: "ex-1", why: "fits" }] }) }] } }] })));
    expect((await s.askMap(u, { question: "litter?", examples: [{ id: "ex-1", title: "River bins", text: "Litter", place: "France" }] })).hits.map((h) => h.id)).toEqual(["ex-1"]);
  });
  it("does not send distress to the AI for hints", async () => {
    const u = await practicing("x@learningplanetinstitute.org");
    process.env.GEMINI_API_KEY = "x";
    const spy = vi.fn();
    vi.stubGlobal("fetch", spy);
    await s.writingHint(u, { field: "reflection", text: "I wanted to hurt myself that night", context: "" });
    expect(spy).not.toHaveBeenCalled();
  });
  it("reads a text while it is typed", () => {
    expect(readLive("reflection", "I stopped the group and I explained the plan").skills.map((k) => k.id)).toEqual(expect.arrayContaining(["communicating", "deciding"]));
    expect(partsOf("feedback", "When we got lost, you stopped. It meant that nobody panicked. Next time, you could show the map.").every((p) => p.done)).toBe(true);
    expect(partsOf("reflection", "It was great").some((p) => p.done)).toBe(false);
    expect(readLive("feedback", "you are useless").harsh).toBe(true);
  });
});
