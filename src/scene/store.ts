"use client";

import { useEffect, useSyncExternalStore } from "react";
import type { SpiceId } from "@/lib/catalog";
import type { Mood } from "@/lib/types";
import type { EnginePin, EngineState, Insets } from "./engine";

export interface ScenePin extends EnginePin {
  label: string;
  spices: readonly SpiceId[];
  kind?: string;
  emblem?: string;
  tone?: "open" | "plan" | "dim" | "example" | "home";
  href?: string;
  onPick?: () => void;
}
export interface View extends Omit<EngineState, "pins"> { pins: ScenePin[] }

const first: View = { mode: "island", seed: "welcome", mood: "day", pins: [], focus: null, trail: false, crew: 5, grown: ["character", "social", "intellectual"], arcs: [] };
let view = first;
let chosen: Mood | null = null;
let insets: Insets = { right: 0, bottom: 0 };
let snap: { view: View; chosen: Mood | null; insets: Insets } = { view, chosen, insets };
const ears = new Set<() => void>();
const tell = () => {
  snap = { view, chosen, insets };
  if (typeof document !== "undefined") document.documentElement.dataset.mood = view.mode === "globe" ? "space" : (chosen ?? view.mood);
  ears.forEach((f) => f());
};

export const showScene = (next: Partial<View>) => { view = { ...first, ...next }; tell(); };
export const chooseMood = (m: Mood | null) => { chosen = m; tell(); };
export const setInsets = (i: Insets) => { if (i.right !== insets.right || i.bottom !== insets.bottom) { insets = i; tell(); } };
export const useSceneState = () => useSyncExternalStore((f) => { ears.add(f); return () => ears.delete(f); }, () => snap, () => snap);

/** A page describes what the world behind it should show. The same world stays alive between pages. */
export function useScene(next: Partial<View>, deps: unknown[]) {
  useEffect(() => { showScene(next); }, deps); // eslint-disable-line
}
