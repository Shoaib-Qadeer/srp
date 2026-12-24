"use server";

import { revalidatePath } from "next/cache";
import * as s from "@/lib/service";
import { currentUser } from "@/lib/session";
import type { User } from "@/lib/types";

export type Result<T> = { ok: true; data: T } | { ok: false; error: string };

async function run<T>(work: (u: User) => Promise<T>, refresh = true): Promise<Result<T>> {
  try {
    const u = await currentUser();
    if (!u) return { ok: false, error: "You were signed out. Please sign in again." };
    const data = await work(u);
    if (refresh) revalidatePath("/", "layout");
    return { ok: true, data };
  } catch (error) {
    if (error instanceof s.AppError) return { ok: false, error: error.message };
    console.error("Action failed:", (error as Error).name, (error as Error).message);
    return { ok: false, error: "Something went wrong on our side. Your text is still here, so please try again." };
  }
}

type In<F> = F extends (u: User, input: infer I) => unknown ? I : never;

export async function confirmAdult(i: In<typeof s.confirmAdult>) { return run((u) => s.confirmAdult(u, i)); }
export async function savePreferences(i: In<typeof s.savePreferences>) { return run((u) => s.savePreferences(u, i)); }
export async function createPatrol(i: In<typeof s.createPatrol>) { return run((u) => s.createPatrol(u, i)); }
export async function joinPatrol(code: string) { return run((u) => s.joinPatrol(u, code)); }
export async function leavePatrol() { return run((u) => s.leavePatrol(u)); }
export async function decideMember(i: In<typeof s.decideMember>) { return run((u) => s.decideMember(u, i)); }
export async function setRole(i: In<typeof s.setRole>) { return run((u) => s.setRole(u, i)); }
export async function assignGuide(i: In<typeof s.assignGuide>) { return run((u) => s.assignGuide(u, i)); }
export async function addActivity(i: In<typeof s.addActivity>) { return run((u) => s.addActivity(u, i)); }
export async function publishActivity(i: In<typeof s.publishActivity>) { return run((u) => s.publishActivity(u, i)); }
export async function removeActivity(id: string) { return run((u) => s.removeActivity(u, id)); }
export async function addFact(i: In<typeof s.addFact>) { return run((u) => s.addFact(u, i)); }
export async function removeFact(id: string) { return run((u) => s.removeFact(u, id)); }
export async function startReflection(i: In<typeof s.startReflection>) { return run((u) => s.startReflection(u, i)); }
export async function sendMessage(i: In<typeof s.sendMessage>) { return run((u) => s.sendMessage(u, i), false); }
export async function resumeElsewhere(id: string) { return run((u) => s.resumeElsewhere(u, id)); }
export async function saveFinal(i: In<typeof s.saveFinal>) { return run((u) => s.saveFinal(u, i)); }
export async function removeReflection(id: string) { return run((u) => s.removeReflection(u, id)); }
export async function answerCheckIn(i: In<typeof s.answerCheckIn>) { return run((u) => s.answerCheckIn(u, i)); }
export async function askPeer(i: In<typeof s.askPeer>) { return run((u) => s.askPeer(u, i)); }
export async function suggestWording(i: In<typeof s.suggestWording>) { return run((u) => s.suggestWording(u, i), false); }
export async function answerPeer(i: In<typeof s.answerPeer>) { return run((u) => s.answerPeer(u, i)); }
export async function declinePeer(id: string) { return run((u) => s.declinePeer(u, id)); }
export async function deleteAccount(word: string) { return run((u) => s.deleteAccount(u, word)); }
export async function startPractice() { return run((u) => s.startPractice(u)); }
export async function cancelJoin() { return run((u) => s.cancelJoin(u)); }
export async function react(i: In<typeof s.react>) { return run((u) => s.react(u, i)); }
export async function giveKudos(i: In<typeof s.giveKudos>) { return run((u) => s.giveKudos(u, i)); }
export async function answerSpark(text: string) { return run((u) => s.answerSpark(u, text)); }
export async function addPlan(i: In<typeof s.addPlan>) { return run((u) => s.addPlan(u, i)); }
export async function draftActivity(text: string) { return run((u) => s.draftActivity(u, text), false); }
export async function writingHint(i: In<typeof s.writingHint>) { return run((u) => s.writingHint(u, i), false); }
export async function ideas(wish: string, goal: number | null) { return run((u) => s.ideas(u, wish, goal), false); }
export async function adaptStory(i: In<typeof s.adaptStory>) { return run((u) => s.adaptStory(u, i), false); }
export async function askMap(i: In<typeof s.askMap>) { return run((u) => s.askMap(u, i), false); }
export async function trailInsight() { return run((u) => s.trailInsight(u), false); }
export async function outsideWords(i: In<typeof s.outsideWords>) { return run((u) => s.outsideWords(u, i), false); }
export async function renewCode() { return run((u) => s.renewCode(u)); }
export async function handOver(userId: string) { return run((u) => s.handOver(u, userId)); }
export async function setPatrolGroup(i: In<typeof s.setPatrolGroup>) { return run((u) => s.setPatrolGroup(u, i)); }
export async function setApproval(on: boolean) { return run((u) => s.setApproval(u, on)); }
export async function decidePatrol(i: In<typeof s.decidePatrol>) { return run((u) => s.decidePatrol(u, i)); }
export async function createAdventure(i: In<typeof s.createAdventure>) { return run((u) => s.createAdventure(u, i)); }
export async function editAdventure(i: In<typeof s.editAdventure>) { return run((u) => s.editAdventure(u, i)); }
export async function removeAdventure(id: string) { return run((u) => s.removeAdventure(u, id)); }
export async function invite(i: In<typeof s.invite>) { return run((u) => s.invite(u, i)); }
export async function skipActivity(id: string) { return run((u) => s.skipActivity(u, id)); }
export async function saveResult(i: In<typeof s.saveResult>) { return run((u) => s.saveResult(u, i)); }
export async function explain(id: string) { return run((u) => s.explain(u, id), false); }
export async function speedCheck() { return run((u) => s.speedCheck(u), false); }
