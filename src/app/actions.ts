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
export async function askToGuide(note: string) { return run((u) => s.askToGuide(u, note)); }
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
