import type { StyleId } from "./catalog";
import type { Support } from "./types";

export interface Step {
  id: string;
  label: string;
  goal: string;
  max: Record<Support, number>;
}

// Adapted from the six-step conversation written at the Learning Planet Institute.
export const STEPS: Step[] = [
  { id: "moment", label: "The moment", goal: "One specific scene, with a place, people and something happening. Not a summary.", max: { full: 3, light: 2, solo: 0 } },
  { id: "action", label: "What you did", goal: "What this person did themselves in that scene, in order. Not what the group did.", max: { full: 2, light: 1, solo: 0 } },
  { id: "growth", label: "What changed", goal: "One thing they can do, notice or understand now that they could not before, and an action that shows it.", max: { full: 3, light: 2, solo: 0 } },
  { id: "others", label: "Who saw it", goal: "What other people who were there said or might have noticed. Roles only, never names.", max: { full: 1, light: 1, solo: 0 } },
  { id: "words", label: "Your words", goal: "How they would explain this to someone who has never been a Scout, in one or two sentences.", max: { full: 1, light: 1, solo: 0 } },
  { id: "next", label: "What next", goal: "Where they could use this next, as a small plan: if this happens, I will do that. Saying no is fine.", max: { full: 1, light: 1, solo: 0 } },
];

export const SOLO_STEPS: Step[] = [
  { id: "moment", label: "What happened", goal: "", max: { full: 0, light: 0, solo: 1 } },
  { id: "growth", label: "What it meant", goal: "", max: { full: 0, light: 0, solo: 1 } },
  { id: "next", label: "What next", goal: "", max: { full: 0, light: 0, solo: 1 } },
];

export const SOLO_QUESTIONS = [
  "What happened? Include what you did yourself.",
  "What did it mean for you, and for the group?",
  "What will you do next?",
];

export const stepsFor = (support: Support) => (support === "solo" ? SOLO_STEPS : STEPS);

/** Help fades as people finish more reflections. */
export function supportFor(finished: number): Support {
  return finished >= 3 ? "light" : "full";
}
export const soloUnlocked = (finished: number) => finished >= 5;

const OPENING: Record<StyleId, string> = {
  camera: "Pick one moment that was hard, surprising or new. If I had a camera there, what would I see?",
  beside: "Pick one moment that was hard, surprising or new. If I had been standing next to you, what would I have noticed?",
  letter: "Think of one moment that was hard, surprising or new. How would you describe it to a friend who wasn't there?",
  direct: "Which one moment was hard, surprising or new? What happened?",
};

const MORE: Record<StyleId, string> = {
  camera: "Zoom in on that scene. Who was there, and what happened next?",
  beside: "And then? What was going on around us?",
  letter: "Add a detail your friend would want to know. What happened next?",
  direct: "What happened next?",
};

const ACTION: Record<StyleId, string> = {
  camera: "Now point the camera at you. What did you do first, and then?",
  beside: "What did I see you do yourself, step by step?",
  letter: "Tell your friend about your own part. What did you do?",
  direct: "What did you do yourself? Start with \"I\".",
};

export interface Prompt {
  text: string;
  options: string[];
}

/** Built-in question cards: used without AI, and whenever the AI does not answer. */
export function card(stepId: string, turnsInStep: number, style: StyleId): Prompt {
  switch (stepId) {
    case "moment":
      return { text: turnsInStep === 0 ? OPENING[style] : MORE[style], options: [] };
    case "action":
      return turnsInStep === 0
        ? { text: ACTION[style], options: [] }
        : { text: "What was the hardest part of that, and what did you do about it?", options: [] };
    case "growth":
      return turnsInStep === 0
        ? { text: "Think back to before. In that moment, what would the earlier you have done differently?", options: ["I would have waited for someone else", "I would have done the same", "I'm not sure anything changed"] }
        : { text: "What did you do that shows this? One small example is enough.", options: [] };
    case "others":
      return { text: "Has anyone who was there talked with you about it? What did they notice?", options: ["We haven't talked about it yet", "Someone thanked me", "They saw it differently"] };
    case "words":
      return { text: "Imagine someone who has never been a Scout. How would you explain what you did, in a sentence or two?", options: [] };
    default:
      return { text: "Where could you use this again? Try: \"If this happens, I will do that.\"", options: ["I'd rather stop here"] };
  }
}
