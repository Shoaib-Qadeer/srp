// Reads a text while it is being typed. Runs in the browser, so it answers at once and sends nothing.
import { KINDS, SKILLS, type KindId } from "./catalog";
import { findSdgs, findSkills, soundsCruel } from "./evidence";

const KIND_WORDS: Record<KindId, RegExp> = {
  hike: /\b(hik\w*|walk(ed|ing)?|trek\w*|summit|ridge|mountain|expedition|compass|route|trail)\b/gi,
  camp: /\b(camp(ed|ing|fire|s)?|tents?|overnight|bivouac|slept)\b/gi,
  water: /\b(river|lake|beach|sea|shore|swim\w*|kayak\w*|canoe\w*|sail\w*|boat\w*|coast)\b/gi,
  nature: /\b(trees?|forest|birds?|wildlife|plant(ed|ing)?|garden\w*|insects?|flowers?|bees?|nature)\b/gi,
  service: /\b(help(ed|ing)?|volunteer\w*|cook(ed|ing)?|neighbou?rs?|elderly|older|food|donat\w*|shelter|refugees?|collected|clean(ed|up|ing)?)\b/gi,
  build: /\b(built|build\w*|repair\w*|fix(ed|ing)?|bench\w*|bridge|wood\w*|tools?|painted)\b/gi,
  games: /\b(games?|played|sports?|football|race|tournament|match)\b/gi,
  event: /\b(event|festival|party|ceremony|meeting|workshop|concert|gathering|exhibition)\b/gi,
};
export function guessKind(text: string): KindId {
  const best = KINDS.map((k) => ({ id: k.id, n: text.match(KIND_WORDS[k.id])?.length ?? 0 })).sort((a, b) => b.n - a.n)[0];
  return best.n ? best.id : "event";
}

const OWN = /(^|[^\p{L}])(i|i'm|i've|je|j|yo|ich)(?=$|[^\p{L}])/iu;
const RESULT = /\b(so|because|after that|then|in the end|finally|which meant|result|worked|didn'?t work|failed|learned|changed|helped|meant)\b/i;
const WHY = /\b(because|too \w+[^.]{0,30}\bso we|problem|so that|to help|in order to|wanted to|needed|every week|too (much|many))\b/i;
const SEEN = /\b(when|you (were|did|stopped|helped|asked|kept|took|said|showed|went|made|waited|carried|explained|listened|led|noticed|gave)|i (saw|noticed))\b/i;
const EFFECT = /\b(it (meant|made|helped|changed)|so (we|i|everyone|nobody)|because of (you|that)|thanks to|made (me|us|it)|helped (me|us)|felt|which)\b/i;
const NEXT = /\b(next time|could you|you could|maybe|try to|in future)\b/i;

export type Field = "activity" | "reflection" | "feedback" | "kudos" | "plan";
export interface Part { label: string; done: boolean; tip: string; start: string }

/** The few things that make this kind of text useful, and which are there already. */
export function partsOf(field: Field, t: string): Part[] {
  const long = (n: number) => t.trim().split(/\s+/).filter(Boolean).length >= n;
  switch (field) {
    case "activity":
      return [
        { label: "What you did", done: long(6), tip: "What did your group actually do?", start: "We " },
        { label: "Why", done: WHY.test(t), tip: "What problem or wish started it?", start: "We did it because " },
        { label: "What happened", done: long(9) && RESULT.test(t), tip: "What worked, and what didn't?", start: "In the end, " },
      ];
    case "reflection":
      return [
        { label: "A scene", done: long(8), tip: "Where were you, and what was going on?", start: "We were " },
        { label: "Your part", done: OWN.test(t) && long(5), tip: "What did you do yourself?", start: "I " },
        { label: "What came next", done: long(10) && RESULT.test(t), tip: "What happened after that?", start: "After that, " },
      ];
    case "feedback":
      return [
        { label: "What you saw", done: SEEN.test(t) && long(5), tip: "Name one thing they did.", start: "When we were stuck, you " },
        { label: "What it changed", done: EFFECT.test(t), tip: "What did that do for you or the group?", start: "It meant that " },
        { label: "An idea for next time", done: NEXT.test(t), tip: "Optional: one thing to try.", start: "Next time, you could " },
      ];
    case "kudos":
      return [
        { label: "What they did", done: SEEN.test(t) && long(5), tip: "Name one thing they did.", start: "I noticed that you " },
        { label: "What it changed", done: EFFECT.test(t), tip: "What did that do for you or the group?", start: "It made me " },
      ];
    default:
      return [
        { label: "The idea", done: long(4), tip: "What would you like to try?", start: "We could " },
        { label: "Who it helps", done: /\b(for|help|with)\b/i.test(t) && long(6), tip: "Who is it for?", start: "It would help " },
      ];
  }
}

/** Skills and goals that the words already show. */
export function readLive(field: Field, t: string) {
  return {
    skills: field === "reflection" ? findSkills([t]).map((s) => SKILLS.find((k) => k.id === s.id)!) : [],
    sdgs: field === "activity" ? findSdgs([t]).map((s) => s.id) : [],
    kind: field === "activity" && t.length > 14 ? guessKind(t) : null,
    harsh: (field === "feedback" || field === "kudos") && soundsCruel(t),
  };
}
