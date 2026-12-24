import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import * as s from "@/lib/service";
import { clearStore, collection } from "@/lib/store";
import type { Reflection, User } from "@/lib/types";

const today = new Date().toISOString().slice(0, 10);
const fresh = async (u: User) => (await collection<User>("users").findOne({ _id: u._id }))!;
async function person(name: string, adult = true) {
  const u = await s.ensureUser(`${name}@example.org`, name);
  if (adult) await s.confirmAdult(u, { name, adult: true });
  return fresh(u);
}
const site = { country: "France", city: "Paris", group: "Hérons de la Seine" };
async function patrol(tag: string, where = site) {
  const admin = await person("admin");
  let guide = await person(`guide-${tag}`);
  await s.createPatrol(guide, { name: `Patrol ${tag}`, emblem: "pine", ...where });
  const [w] = (await s.adminView(admin)).waiting;
  await s.decidePatrol(admin, { patrolId: w.id, approve: true });
  guide = await fresh(guide);
  const code = (await s.patrolView(guide)).code!;
  const join = async (name: string) => {
    const u = await person(name);
    await s.joinPatrol(u, code);
    return fresh(u);
  };
  return { id: guide.patrolId!, admin, guide, code, join };
}
const act = (u: User, extra = {}) =>
  s.addActivity(u, { title: "River cleanup", kind: "water", date: today, story: "We collected plastic waste along the river with neighbors.", problem: "", outcome: "", ...extra });
async function reflect(u: User, activityId: string, share = true, withPatrol = false) {
  const id = await s.startReflection(u, { activityId, mode: "cards", style: "camera" });
  let r = await s.openReflection(u, id);
  const say = [
    "We got lost by the river. I stopped the group and asked everyone what they remembered about the path.",
    "I noticed the old bridge on the map, and I explained to the others how we could reach it before dark.",
    "I would have waited for someone else", "I asked the youngest member what she thought first.",
    "Someone thanked me", "I kept a tired group moving by asking questions.", "If we get lost again, I will check the map first.",
  ];
  for (const text of say) {
    if (r.status !== "talking") break;
    r = await s.sendMessage(await fresh(u), { reflectionId: id, text, turn: r.turn });
  }
  expect(r.status).toBe("review");
  await s.saveFinal(await fresh(u), { ...r.final!, reflectionId: id, share, withPatrol });
  return id;
}

beforeEach(async () => {
  process.env.ADMIN_EMAILS = "admin@example.org";
  delete process.env.GEMINI_API_KEY;
  await clearStore();
});
afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); });

describe("joining", () => {
  it("needs 18+, and lets a scout in at once with the code", async () => {
    const p = await patrol("a");
    await expect(s.joinPatrol(await person("young", false), p.code)).rejects.toThrow(/18/);
    await expect(s.patrolView(await person("nobody"))).rejects.toThrow(/member/);
    const scout = await p.join("scout");
    expect((await s.patrolView(scout)).name).toBe("Patrol a");
    expect((await s.patrolView(scout)).code).toBeNull();
    await expect(s.decideMember(scout, { userId: p.guide._id, approve: false })).rejects.toThrow(/leader/);
    await expect(s.renewCode(scout)).rejects.toThrow(/leader/);
  });
  it("holds a new patrol until the administrator approves it", async () => {
    const admin = await person("admin");
    const lea = await person("lea");
    expect(await s.createPatrol(lea, { name: "Foxes", emblem: "pine", ...site })).toEqual({ waiting: true });
    const code = (await collection<{ _id: string; code: string }>("patrols").find())[0].code;
    await expect(s.joinPatrol(await person("eve"), code)).rejects.toThrow(/No patrol/);
    await expect(s.patrolView(await fresh(lea))).rejects.toThrow(/member/);
    expect(await s.knownGroups()).toEqual([]);
    const [w] = (await s.adminView(admin)).waiting;
    expect(w).toMatchObject({ name: "Foxes", email: "lea@example.org" });
    await expect(s.decidePatrol(lea, { patrolId: w.id, approve: true })).rejects.toThrow(/administrator/);
    await s.decidePatrol(admin, { patrolId: w.id, approve: false });
    expect(await fresh(lea)).toMatchObject({ wants: null, membership: "none", notice: expect.stringContaining("not approved") });
    expect(await collection("patrols").find()).toEqual([]);
  });
  it("starts patrols at once when approval is switched off", async () => {
    const admin = await person("admin");
    await expect(s.setApproval(await person("eve"), false)).rejects.toThrow(/administrator/);
    await s.setApproval(admin, false);
    const lea = await person("lea");
    expect(await s.createPatrol(lea, { name: "Foxes", emblem: "pine", ...site })).toEqual({ waiting: false });
    expect((await s.patrolView(await fresh(lea))).isGuide).toBe(true);
  });
  it("changes the code when someone is removed, and can hand over the lead", async () => {
    const p = await patrol("a");
    const [ana, ben] = [await p.join("ana"), await p.join("ben")];
    await s.decideMember(p.guide, { userId: ana._id, approve: false });
    await expect(s.joinPatrol(await fresh(ana), p.code)).rejects.toThrow(/No patrol/);
    await s.handOver(p.guide, ben._id);
    expect((await s.patrolView(ben)).code).toBeTruthy();
    await expect(s.renewCode(p.guide)).rejects.toThrow(/leader/);
  });
  it("keeps administration for administrators", async () => {
    const p = await patrol("a");
    await expect(s.adminView(p.guide)).rejects.toThrow(/administrator/);
    await expect(s.setRole(p.guide, { userId: p.guide._id, role: "manager" })).rejects.toThrow(/administrator/);
    await expect(s.movementView(p.guide)).rejects.toThrow(/managers/);
  });
  it("slows down guessing of patrol codes", async () => {
    const u = await person("guesser");
    for (let i = 0; i < 10; i++) await expect(s.joinPatrol(u, `WRONG${i}`)).rejects.toThrow(/No patrol/);
    await expect(s.joinPatrol(u, "WRONG")).rejects.toThrow(/Too many/);
  });
});

describe("privacy", () => {
  it("never shows a private reflection or a conversation to anyone else", async () => {
    const p = await patrol("a");
    const [ana, ben] = [await p.join("ana"), await p.join("ben")];
    const a = await act(ana);
    const id = await reflect(ana, a, false);
    for (const other of [p.guide, ben, p.admin]) {
      await expect(s.viewReflection(other, id)).rejects.toThrow(/private/);
      await expect(s.openReflection(other, id)).rejects.toThrow(/private/);
      await expect(s.sendMessage(other, { reflectionId: id, text: "hi", turn: 0 })).rejects.toThrow(/private/);
    }
    const seen = await s.viewActivity(p.guide, a);
    expect(seen.impact.reflections).toBe(0);
    expect(JSON.stringify(seen)).not.toContain("stopped the group");
  });
  it("sends the final reflection to the guide, and to the patrol only if chosen", async () => {
    const p = await patrol("a");
    const [ana, ben] = [await p.join("ana"), await p.join("ben")];
    const id = await reflect(ana, await act(ana), true, false);
    const seen = await s.viewReflection(p.guide, id);
    expect(seen.final.skills.length).toBeGreaterThan(0);
    expect(seen).not.toHaveProperty("messages");
    await expect(s.viewReflection(ben, id)).rejects.toThrow(/private/);
    await s.saveFinal(ana, { ...seen.final, reflectionId: id, share: true, withPatrol: true });
    expect((await s.viewReflection(ben, id)).by).toBe("ana");
  });
  it("keeps patrols apart, and publishes without names or reflections", async () => {
    const p = await patrol("a");
    const q = await patrol("b");
    const ana = await p.join("ana");
    const a = await act(ana);
    const id = await reflect(ana, a, true, true);
    await s.addFact(ana, { activityId: a, text: "Ana found the old bridge" });
    await expect(s.viewActivity(q.guide, a)).rejects.toThrow(/private/);
    await expect(s.publishActivity(q.guide, { activityId: a, published: true })).rejects.toThrow();
    await s.publishActivity(ana, { activityId: a, published: true });
    const seen = JSON.stringify(await s.viewActivity(q.guide, a)) + JSON.stringify(await s.worldView(q.guide));
    expect(seen).not.toMatch(/\bana\b|old bridge|stopped the group|example\.org/i);
    await expect(s.viewReflection(q.guide, id)).rejects.toThrow(/private/);
  });
  it("hides what others said until a scout has told their own story", async () => {
    const p = await patrol("a");
    const [ana, ben] = [await p.join("ana"), await p.join("ben")];
    const a = await act(ana);
    await reflect(ana, a, true, true);
    await s.addFact(ana, { activityId: a, text: "It rained after lunch" });
    const before = await s.viewActivity(ben, a);
    expect(before.member && before.facts.length + before.others.length).toBe(0);
    expect(before.member && before.hidden).toBe(2);
    await reflect(ben, a, false);
    const after = await s.viewActivity(ben, a);
    expect(after.member && [after.facts.length, after.others.length]).toEqual([1, 1]);
  });
  it("stops access when someone leaves", async () => {
    const p = await patrol("a");
    const [ana, ben] = [await p.join("ana"), await p.join("ben")];
    const id = await reflect(ana, await act(ana), true, true);
    await s.leavePatrol(ben);
    await expect(s.viewReflection(await fresh(ben), id)).rejects.toThrow(/private/);
  });
});

describe("reflection", () => {
  it("makes impact only from shared reflections", async () => {
    const p = await patrol("a");
    const ana = await p.join("ana");
    const a = await act(ana);
    expect((await s.patrolView(ana)).impact.spices).toEqual([]);
    await reflect(ana, a);
    const impact = (await s.patrolView(ana)).impact;
    expect(impact.spices).toContain("social");
    expect(impact.sdgs).toContain(12);
  });
  it("always asks for an action behind the change, even when the AI wants to move on", async () => {
    const p = await patrol("a");
    const ana = await p.join("ana");
    process.env.GEMINI_API_KEY = "test";
    const bodies: string[] = [];
    vi.stubGlobal("fetch", async (_: string, init: RequestInit) => {
      const body = String(init.body);
      bodies.push(body);
      const answer = body.includes("You write a short record")
        ? { title: "T", moment: "M", growth: "G", meaning: "", outside: "", nextIf: "", nextThen: "", skills: [{ id: "leading", quote: "I heroically saved everyone" }, { id: "deciding", quote: "I stopped the group" }], sdgs: [{ id: 13, quote: "we fixed the climate" }] }
        : body.includes("You link a Scout") ? { sdgs: [] }
          : { acknowledge: "", question: "What next?", options: [], goalReached: true, distress: false };
      return new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: JSON.stringify(answer) }] } }] }));
    });
    const a = await act(ana);
    const id = await s.startReflection(ana, { activityId: a, mode: "ai", style: "direct" });
    let r = await s.openReflection(ana, id);
    const steps: number[] = [];
    for (let i = 0; i < 20 && r.status === "talking"; i++) {
      steps.push(r.step);
      r = await s.sendMessage(ana, { reflectionId: id, text: "I stopped the group there", turn: r.turn });
    }
    expect(steps.filter((x) => x === 2).length).toBeGreaterThanOrEqual(2);
    expect(bodies.some((b) => b.includes("what did you do that shows this"))).toBe(true);
    // English, always: the rule opens the instructions and closes the message in every single request.
    for (const b of bodies.map((x) => JSON.parse(x))) {
      expect(b.systemInstruction.parts[0].text.startsWith("Always write in English")).toBe(true);
      expect(b.contents[0].parts[0].text).toMatch(/Always write in English[^\n]*$/);
    }
    expect(r.final!.skills).toEqual([{ id: "deciding", quote: "I stopped the group" }]);
    expect(r.final!.sdgs).toEqual([]);
  });
  it("continues with question cards when the AI fails", async () => {
    const p = await patrol("a");
    const ana = await p.join("ana");
    process.env.GEMINI_API_KEY = "test";
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.stubGlobal("fetch", async () => new Response("no", { status: 429 }));
    const id = await s.startReflection(ana, { activityId: await act(ana), mode: "ai", style: "camera" });
    const r = await s.sendMessage(ana, { reflectionId: id, text: "It rained", turn: 0 });
    expect(r.messages.at(-1)!.role).toBe("guide");
  });
  it("pauses on distress and does not keep the text when going on", async () => {
    const p = await patrol("a");
    const ana = await p.join("ana");
    const id = await s.startReflection(ana, { activityId: await act(ana), mode: "cards", style: "camera" });
    const r = await s.sendMessage(ana, { reflectionId: id, text: "I wanted to hurt myself", turn: 0 });
    expect(r.paused).toBe(true);
    await expect(s.sendMessage(ana, { reflectionId: id, text: "more", turn: 1 })).rejects.toThrow(/paused/);
    await s.resumeElsewhere(ana, id);
    expect(JSON.stringify(await s.openReflection(ana, id))).not.toContain("hurt myself");
  });
  it("accepts each answer once, even when sent twice at the same time", async () => {
    const p = await patrol("a");
    const ana = await p.join("ana");
    const id = await s.startReflection(ana, { activityId: await act(ana), mode: "cards", style: "camera" });
    const both = await Promise.allSettled([1, 2].map(() => s.sendMessage(ana, { reflectionId: id, text: "It rained", turn: 0 })));
    expect(both.filter((x) => x.status === "fulfilled").length).toBe(1);
  });
});

describe("peer feedback", () => {
  it("reaches only the person who asked, and refuses cruelty", async () => {
    const p = await patrol("a");
    const [ana, ben] = [await p.join("ana"), await p.join("ben")];
    const a = await act(ana);
    const ask = { activityId: a, userId: ben._id, question: "What did you see me doing differently?" };
    await s.askPeer(ana, ask);
    await expect(s.askPeer(ana, ask)).rejects.toThrow(/already/);
    const [{ id }] = (await s.viewFeedback(ben)).toMe;
    await expect(s.answerPeer(ben, { feedbackId: id, answer: "You were useless with the map" })).rejects.toThrow(/hurt/);
    await expect(s.answerPeer(p.guide, { feedbackId: id, answer: "Let me answer for him" })).rejects.toThrow(/no longer open/);
    await s.answerPeer(ben, { feedbackId: id, answer: "You kept the map to yourself. Next time, show us the route." });
    expect((await s.viewFeedback(ana)).mine[0].answer).toContain("Next time");
    expect(JSON.stringify(await s.viewActivity(p.guide, a)) + JSON.stringify(await s.viewFeedback(p.guide))).not.toContain("kept the map");
  });
});

describe("patterns and personal data", () => {
  it("hides groups under five people and never lists names", async () => {
    const p = await patrol("a");
    const people = [];
    for (const n of ["ana", "ben", "cleo", "dan"]) people.push(await p.join(n));
    const a = await act(people[0]);
    for (const u of people) await reflect(u, a);
    expect((await s.movementView(p.admin)).overall).toBeNull();
    await reflect(await p.join("eve"), a);
    const view = await s.movementView(p.admin);
    expect(view.overall?.people).toBe("5 to 9");
    expect(JSON.stringify(view)).not.toMatch(/\b(ana|ben|cleo)\b|stopped/);
  });
  it("limits a manager to their country", async () => {
    const p = await patrol("a");
    const m = await person("mia");
    await s.setRole(p.admin, { userId: m._id, role: "manager", country: "Singapore" });
    expect(await s.movementView(await fresh(m))).toMatchObject({ scope: "Singapore", patrols: 0 });
  });
  it("exports and deletes everything personal", async () => {
    const p = await patrol("a");
    const ana = await p.join("ana");
    const a = await act(ana);
    await reflect(ana, a);
    expect((await s.exportData(ana)).reflections.length).toBe(1);
    await expect(s.deleteAccount(ana, "yes")).rejects.toThrow(/DELETE/);
    await s.deleteAccount(ana, "DELETE");
    expect(await collection<Reflection>("reflections").find({ userId: ana._id })).toEqual([]);
    expect(await collection<User>("users").findOne({ email: "ana@example.org" })).toBeNull();
    expect((await s.viewActivity(p.guide, a)).title).toBe("River cleanup");
  });
});

describe("adventures, results and Scout groups", () => {
  const roof = { title: "White roof", kind: "build", story: "The hut was too hot, so we painted the roof white and compared it with the shed." };
  it("keeps activities inside an adventure of the same patrol", async () => {
    const [p, q] = [await patrol("a"), await patrol("b")];
    const trip = await s.createAdventure(p.guide, { title: "Summer camp", date: today });
    const id = await act(p.guide, { ...roof, adventureId: trip });
    expect((await s.adventureView(p.guide, trip)).activities.map((x) => x.id)).toEqual([id]);
    await expect(s.adventureView(q.guide, trip)).rejects.toThrow(/not in your patrol/);
    await expect(act(q.guide, { ...roof, adventureId: trip })).rejects.toThrow(/not in your patrol/);
    await expect(s.removeAdventure(p.guide, trip)).rejects.toThrow(/first/);
  });
  it("shows the science from the start, with the word for it, and keeps a notebook", async () => {
    const p = await patrol("a");
    const ana = await p.join("ana");
    const id = await act(ana, roof);
    expect((await s.viewActivity(ana, id)).science).toMatchObject({ ai: false, notes: [{ id: "white", term: "Albedo" }] });
    expect((await s.patrolView(ana)).notebook).toMatchObject([{ term: "Albedo", acts: [{ id, worked: null }] }]);
    const sci = await s.saveResult(ana, { activityId: id, worked: "yes", how: "measured", saw: "4 degrees cooler", guess: "White does not hold heat", next: "Try a wall" });
    expect(sci).toMatchObject({ ai: false, notes: [{ id: "white" }] });
    await expect(s.saveResult(ana, { activityId: id, worked: "great", how: "felt", saw: "", guess: "", next: "" })).rejects.toThrow(/did it work/);
    expect((await s.adminView(p.admin)).tried[0]).toMatchObject({ topic: "Heat", patrols: 1, methods: [{ method: "Painting it white", measured: 1 }] });
  });
  it("uses AI for the explanation only when no note fits, and says so", async () => {
    const p = await patrol("a");
    const id = await act(p.guide, { title: "Singing on the bus", kind: "event", story: "We sang songs on the bus for two whole hours." });
    process.env.GEMINI_API_KEY = "x";
    vi.stubGlobal("fetch", async () => new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: JSON.stringify({ sure: true, term: "Synchrony", means: "moving in time together", why: "Moving in time can bond people.", limit: "Not always.", test: "Ask people before and after." }) }] } }] })));
    expect(await s.saveResult(p.guide, { activityId: id, worked: "partly", how: "felt", saw: "", guess: "", next: "" })).toMatchObject({ ai: true, notes: [{ why: "Moving in time can bond people." }] });
  });
  it("adds patrols up to one Scout group and city, however it is spelled, and keeps stories inside", async () => {
    const p = await patrol("a");
    const q = await patrol("b", { country: "France", city: "PARIS", group: "herons  de la seine" });
    const far = await patrol("c", { country: "France", city: "Paris", group: "Loups" });
    const id = await act(q.guide, roof);
    await s.saveResult(q.guide, { activityId: id, worked: "no", how: "felt", saw: "Secret detail", guess: "", next: "Measure it" });
    const g = await s.groupView(p.guide);
    expect(g).toMatchObject({ patrols: 2, tally: { yes: 0, partly: 0, no: 1 }, city: { patrols: 3 }, results: [{ title: "White roof", worked: "no", open: false }] });
    expect(JSON.stringify(g)).not.toMatch(/Secret detail|compared it with|guide-b|example\.org/);
    const other = await s.groupView(far.guide);
    expect(other).toMatchObject({ patrols: 1, results: [], city: { patrols: 3, tally: { no: 1 } } });
    expect(JSON.stringify(other)).not.toContain("White roof");
  });
  it("invites everyone to look back, and accepts a no", async () => {
    const p = await patrol("a");
    const ana = await p.join("ana");
    const id = await act(p.guide, roof);
    await s.invite(p.guide, { activityId: id });
    expect((await s.trail(ana)).waiting).toMatchObject([{ id, invited: true }]);
    await s.skipActivity(ana, id);
    const t = await s.trail(await fresh(ana));
    expect([t.waiting, t.record[0].status]).toEqual([[], "skipped"]);
  });
  it("has one daily ceiling for AI across everyone", async () => {
    const p = await patrol("a");
    process.env.GEMINI_API_KEY = "x";
    process.env.AI_TOTAL_LIMIT = "1";
    const spy = vi.fn(async () => new Response("no", { status: 500 }));
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.stubGlobal("fetch", spy);
    await s.draftActivity(p.guide, "We walked along the river today");
    await s.draftActivity(await p.join("ana"), "We walked along the river today");
    delete process.env.AI_TOTAL_LIMIT;
    expect(spy).toHaveBeenCalledTimes(1);
  });
  it("suggests activities for the goal that was asked for", async () => {
    const p = await patrol("a");
    for (let goal = 1; goal <= 17; goal++) {
      const { ideas } = await s.ideas(p.guide, "", goal);
      expect(ideas.length, `goal ${goal}`).toBeGreaterThan(0);
      expect(ideas.every((i) => i.sdgs.some((g) => g === goal))).toBe(true);
    }
  });
});
