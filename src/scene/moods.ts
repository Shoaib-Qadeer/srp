import type { Mood } from "@/lib/types";

export interface Light {
  top: string; low: string; sun: string; sunPower: number; sunAt: [number, number, number];
  hemiSky: string; hemiGround: string; hemi: number; shallow: string; deep: string; foam: string;
  stars: number; aurora: number; glow: number; cloud: string; cloudAlpha: number;
}

/** Five kinds of light. The same land feels different depending on what is happening. */
export const LIGHT: Record<Mood, Light> = {
  dawn: { top: "#6f8fd8", low: "#ffc9b0", sun: "#ffc6a0", sunPower: 2.5, sunAt: [-8, 4, 4], hemiSky: "#ffdcd2", hemiGround: "#8a8fc0", hemi: 1.9, shallow: "#8fe0dc", deep: "#4f7fc4", foam: "#fff3ea", stars: 0.15, aurora: 0, glow: 0.35, cloud: "#ffe6dc", cloudAlpha: 0.9 },
  day: { top: "#2a8cf0", low: "#bdf0ff", sun: "#fff4d6", sunPower: 2.35, sunAt: [6, 10, 5], hemiSky: "#e4f8ff", hemiGround: "#6f9a86", hemi: 1.5, shallow: "#4fe3d4", deep: "#1273cf", foam: "#ffffff", stars: 0, aurora: 0, glow: 0.12, cloud: "#ffffff", cloudAlpha: 0.94 },
  golden: { top: "#6a4fc0", low: "#ffb066", sun: "#ffa04d", sunPower: 3.5, sunAt: [-9, 3.4, -2], hemiSky: "#ffd0a0", hemiGround: "#8a5a9a", hemi: 1.7, shallow: "#6fd6c4", deep: "#3f62bd", foam: "#fff0d2", stars: 0.1, aurora: 0, glow: 0.75, cloud: "#ffd0b0", cloudAlpha: 0.85 },
  campfire: { top: "#0b1440", low: "#3b2f78", sun: "#8fa8ff", sunPower: 1.1, sunAt: [5, 8, -5], hemiSky: "#6f80d8", hemiGround: "#2a2350", hemi: 1.15, shallow: "#2f62a8", deep: "#101a55", foam: "#a9c4ff", stars: 1, aurora: 0, glow: 1, cloud: "#5a62a8", cloudAlpha: 0.4 },
  aurora: { top: "#081a48", low: "#1d6a78", sun: "#9dffe0", sunPower: 1.4, sunAt: [-4, 9, -6], hemiSky: "#6fe0d0", hemiGround: "#3a2a78", hemi: 1.35, shallow: "#38c8b0", deep: "#122a70", foam: "#c8fff0", stars: 1, aurora: 1, glow: 0.95, cloud: "#6aa8b8", cloudAlpha: 0.35 },
};
