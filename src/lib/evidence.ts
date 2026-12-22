import { SDGS, SKILLS, skillById, spicesFromSkills, type SdgId } from "./catalog";
import type { Activity, FinalReflection, Reflection, SdgLink, SkillEvidence } from "./types";

const normal = (s: string) =>
  s.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^\p{L}\p{N}]+/gu, " ").trim();

/** True when the quote is really in the text. The app never shows evidence that nobody wrote. */
export function isQuoted(quote: string, source: string): boolean {
  const q = normal(quote);
  return q.split(" ").length >= 3 && ` ${normal(source)} `.includes(` ${q} `);
}

const FIRST_PERSON = /(^|[^\p{L}])(i|i'm|i'd|i've|my|me|we|je|j|yo|ich|io|eu|ik|main|mein|maine)(?=$|[^\p{L}])/iu;

export const scoutText = (r: Pick<Reflection, "messages">) =>
  r.messages.filter((m) => m.role === "scout").map((m) => m.text);

const sentences = (text: string) =>
  text.split(/(?<=[.!?])\s+|\n+/).map((s) => s.trim()).filter(Boolean);

/** Keep only skills with a real quote about something the person did. */
export function checkSkills(skills: { id: string; quote: string }[], said: string[]): SkillEvidence[] {
  const seen = new Set<string>();
  return skills
    .filter((s) => {
      if (!skillById(s.id) || seen.has(s.id)) return false;
      if (!said.some((t) => isQuoted(s.quote, t))) return false;
      seen.add(s.id);
      return true;
    })
    .slice(0, 3) as SkillEvidence[];
}

const NOT_DONE = /\b(would have|wouldn'?t|should have|could have|wish|didn'?t|did not|never|not sure|if i)\b/i;

export function findSkills(said: string[]): SkillEvidence[] {
  const lines = said.flatMap(sentences).filter((l) => FIRST_PERSON.test(l) && !NOT_DONE.test(l) && l.split(/\s+/).length >= 3);
  const out: SkillEvidence[] = [];
  for (const s of SKILLS) {
    const quote = lines.find((l) => s.words.test(l));
    if (quote) out.push({ id: s.id, quote: quote.slice(0, 240) });
    if (out.length === 3) break;
  }
  return out;
}

export function checkSdgs(links: { id: number; quote: string }[], sources: string[]): SdgLink[] {
  const seen = new Set<number>();
  return links
    .filter((l) => {
      if (!SDGS.some((s) => s.id === l.id) || seen.has(l.id)) return false;
      if (!sources.some((t) => isQuoted(l.quote, t))) return false;
      seen.add(l.id);
      return true;
    })
    .slice(0, 3)
    .map((l) => ({ id: l.id as SdgId, quote: l.quote }));
}

export function findSdgs(sources: string[]): SdgLink[] {
  const lines = sources.flatMap(sentences);
  return SDGS.map((s) => {
    const re = new RegExp(`\\b(${s.words.join("|")})`, "gi");
    const hits = lines.reduce((n, l) => n + (l.match(re)?.length ?? 0), 0);
    return { id: s.id, hits, quote: lines.find((l) => l.match(re))?.slice(0, 240) ?? "" };
  })
    .filter((x) => x.hits > 0)
    .sort((a, b) => b.hits - a.hits)
    .slice(0, 3)
    .map(({ id, quote }) => ({ id, quote }));
}

export const activityText = (a: Pick<Activity, "title" | "story" | "problem" | "outcome">) =>
  [a.title, a.story, a.problem, a.outcome].filter(Boolean);

const skip = /^(i'?d rather stop here|no|skip|nothing)\b/i;

export function parsePlan(text: string): { nextIf: string; nextThen: string } {
  const t = text.trim();
  if (!t || skip.test(t)) return { nextIf: "", nextThen: "" };
  const m = t.match(/^if\s+(.+?),?\s+(?:then\s+)?(i(?:'ll| will)\s+.+)$/i);
  return m ? { nextIf: m[1], nextThen: m[2] } : { nextIf: "", nextThen: t };
}

/** The final reflection without AI: only the person's own sentences. */
export function plainFinal(r: Reflection, a: Activity, ids: string[]): FinalReflection {
  const at = (id: string) => {
    const i = ids.indexOf(id);
    return i < 0 ? [] : r.messages.filter((m) => m.role === "scout" && m.step === i).map((m) => m.text);
  };
  const said = scoutText(r);
  const skills = findSkills(said);
  const first = at("moment")[0] ?? said[0] ?? "";
  return {
    title: a.title,
    moment: first,
    growth: at("growth").at(-1) ?? "",
    meaning: at("others")[0] ?? "",
    outside: at("words")[0] ?? "",
    ...parsePlan(at("next")[0] ?? ""),
    skills,
    spices: spicesFromSkills(skills.map((s) => s.id)),
    // Mentioning a river is not working on "Life below water". Without AI, goals come from the activity itself.
    sdgs: [],
  };
}

// Signs that a person may need a human, not a question. Kept broad on purpose.
const DISTRESS = /\b(suicid\w*|kill (myself|me)|end my life|want to die|self[- ]harm\w*|hurt(ing)? myself|cut(ting)? myself|abus(e|ed|ing)|raped?|assault(ed)?|molest\w*)\b/i;
export const soundsDistressed = (text: string) => DISTRESS.test(text);

const CRUEL = /\b(stupid|idiot|useless|pathetic|loser|ugly|dumb|moron|worthless|shut up|hate you|disgusting|fat|retard\w*|bitch|fuck\w*|shit\w*|asshole)\b/i;
export const soundsCruel = (text: string) => CRUEL.test(text);
