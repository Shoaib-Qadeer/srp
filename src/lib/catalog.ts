// Every label has one fixed meaning, so the same action always gets the same words.

export const SPICES = [
  { id: "social", label: "Social", lens: "With others", color: "#E4572E", about: "Working with people and including them" },
  { id: "physical", label: "Physical", lens: "Body and outdoors", color: "#2E86AB", about: "Caring for your body and moving safely outdoors" },
  { id: "intellectual", label: "Intellectual", lens: "Thinking and solving", color: "#7B4FA3", about: "Asking questions, planning and solving problems" },
  { id: "character", label: "Character", lens: "Values and choices", color: "#C98A00", about: "Taking responsibility and choosing well" },
  { id: "emotional", label: "Emotional", lens: "Feelings", color: "#C73E6B", about: "Noticing feelings, yours and other people's" },
  { id: "spiritual", label: "Spiritual", lens: "What matters to you", color: "#3C8D5A", about: "Finding meaning and purpose" },
] as const;
export type SpiceId = (typeof SPICES)[number]["id"];

export const SDGS = [
  { id: 1, label: "No poverty", color: "#E5243B", words: ["poverty", "homeless", "donat", "low-income", "second-hand"] },
  { id: 2, label: "Zero hunger", color: "#B7882B", words: ["food", "hunger", "meal", "garden", "harvest", "farm", "vegetable"] },
  { id: 3, label: "Good health and well-being", color: "#4C9F38", words: ["health", "first aid", "exercise", "wellbeing", "well-being", "medical", "injur", "heatwave"] },
  { id: 4, label: "Quality education", color: "#C5192D", words: ["teach", "taught", "school", "tutor", "lesson", "workshop", "reading"] },
  { id: 5, label: "Gender equality", color: "#FF3A21", words: ["gender", "girls", "women", "equality"] },
  { id: 6, label: "Clean water and sanitation", color: "#1597B0", words: ["clean water", "drinking water", "sanitation", "hygiene", "well water"] },
  { id: 7, label: "Affordable and clean energy", color: "#C99A00", words: ["solar", "energy", "electricity", "renewable"] },
  { id: 8, label: "Decent work and economic growth", color: "#A21942", words: ["jobs", "employment", "small business", "fair trade"] },
  { id: 9, label: "Industry, innovation and infrastructure", color: "#FD6925", words: ["prototype", "invent", "engineer", "infrastructure"] },
  { id: 10, label: "Reduced inequalities", color: "#DD1367", words: ["refugee", "disab", "inclusion", "included", "wheelchair", "elderly", "older resident"] },
  { id: 11, label: "Sustainable cities and communities", color: "#D97F0E", words: ["neighborhood", "neighbourhood", "community"] },
  { id: 12, label: "Responsible consumption and production", color: "#A37B1E", words: ["recycl", "reuse", "plastic", "waste", "litter", "compost", "trash"] },
  { id: 13, label: "Climate action", color: "#3F7E44", words: ["climate", "too hot", "heatwave", "emission", "carbon", "flood", "drought"] },
  { id: 14, label: "Life below water", color: "#0A97D9", words: ["ocean", "beach", "river", "marine", "coast"] },
  { id: 15, label: "Life on land", color: "#56A02B", words: ["tree", "forest", "wildlife", "bird", "biodiversity", "habitat", "planted"] },
  { id: 16, label: "Peace, justice and strong institutions", color: "#00689D", words: ["peace", "conflict", "vote", "justice", "mediat", "council"] },
  { id: 17, label: "Partnerships for the goals", color: "#19486A", words: ["partner", "other patrol", "together with", "association", "collaborat"] },
] as const;
export type SdgId = (typeof SDGS)[number]["id"];

export const KINDS = [
  { id: "hike", label: "Hike or expedition", zone: "mountain" },
  { id: "camp", label: "Camp", zone: "camp" },
  { id: "water", label: "Water or shore", zone: "water" },
  { id: "nature", label: "Nature and wildlife", zone: "forest" },
  { id: "service", label: "Helping the community", zone: "village" },
  { id: "build", label: "Building or repairing", zone: "village" },
  { id: "games", label: "Games and sport", zone: "field" },
  { id: "event", label: "Event or gathering", zone: "field" },
] as const;
export type KindId = (typeof KINDS)[number]["id"];
export type Zone = (typeof KINDS)[number]["zone"];

interface Skill {
  id: string;
  label: string;
  means: string;
  spices: readonly SpiceId[];
  words: RegExp;
}
const skill = <const T extends Skill>(s: T) => s;

// Wording is close to the European skills vocabulary (ESCO). It is not an official mapping.
export const SKILLS = [
  skill({ id: "teamwork", label: "Working in a team", means: "You did your part and helped the group do theirs.", spices: ["social"], words: /\b(together|as a team|teamwork|we (all )?(helped|shared|split|worked))\b/i }),
  skill({ id: "leading", label: "Leading others", means: "You gave the group a direction and people could follow it.", spices: ["social", "character"], words: /\b(i (led|organi[sz]ed|took charge|guided|directed|assigned))\b/i }),
  skill({ id: "listening", label: "Listening actively", means: "You asked for other people's views and took them in.", spices: ["social", "emotional"], words: /\b(i (listened|asked (everyone|each|them|her|him|what|the)))\b/i }),
  skill({ id: "communicating", label: "Communicating clearly", means: "You explained something so that others understood it.", spices: ["social", "intellectual"], words: /\b(i (explained|told|showed|presented|described|translated))\b/i }),
  skill({ id: "solving", label: "Solving problems", means: "You faced an obstacle and found a way through it.", spices: ["intellectual"], words: /\b(i (fixed|solved|figured out|worked out|found (a|another) way|repaired))\b/i }),
  skill({ id: "planning", label: "Planning and organizing", means: "You decided what was needed before starting.", spices: ["intellectual"], words: /\b(i (planned|prepared|made a (plan|list)|packed|scheduled))\b/i }),
  skill({ id: "deciding", label: "Making decisions", means: "You chose between options and acted on it.", spices: ["intellectual", "character"], words: /\b(i (decided|chose|stopped the group|turned (us )?back))\b/i }),
  skill({ id: "observing", label: "Observing carefully", means: "You noticed something that changed what happened next.", spices: ["intellectual", "physical"], words: /\b(i (noticed|spotted|observed|checked|measured|looked (at|for)))\b/i }),
  skill({ id: "adapting", label: "Adapting to change", means: "You changed your approach when things changed.", spices: ["character", "intellectual"], words: /\b(i (adapted|adjusted|switched|tried (another|again|a different))|changed (my|our) plan)\b/i }),
  skill({ id: "persisting", label: "Keeping going", means: "You continued with something difficult.", spices: ["character", "physical"], words: /\b(i (kept (going|trying|walking|on)|didn'?t give up|carried on|finished))\b/i }),
  skill({ id: "responsibility", label: "Taking responsibility", means: "You owned a task or a mistake.", spices: ["character"], words: /\b(i (took responsibility|admitted|apologi[sz]ed|volunteered|made sure|owned))\b/i }),
  skill({ id: "caring", label: "Caring for others", means: "You noticed what someone needed and helped.", spices: ["emotional", "social"], words: /\b(i (helped|comforted|supported|stayed with|cared|encouraged|waited for|carried))\b/i }),
  skill({ id: "including", label: "Including everyone", means: "You made room for someone who might have been left out.", spices: ["social", "character"], words: /\b(i (invited|included|made room)|(youngest|new|quiet(er)?) (member|one|scout|person))\b/i }),
  skill({ id: "calm", label: "Managing emotions", means: "You noticed a strong feeling and handled it.", spices: ["emotional"], words: /\b(i (stayed calm|calmed|breathed|was (scared|nervous|afraid|angry|frustrated)( but)?))\b/i }),
  skill({ id: "outdoors", label: "Moving safely outdoors", means: "You used outdoor skills to keep yourself or others safe.", spices: ["physical"], words: /\b(i (navigated|read the map|used the compass|pitched|climbed|tied|lit the fire|built the shelter))\b/i }),
  skill({ id: "nature", label: "Caring for nature", means: "You did something that protected a living place.", spices: ["physical", "spiritual"], words: /\b(i (planted|picked up|cleaned|collected|protected|watered))\b/i }),
  skill({ id: "making", label: "Making things by hand", means: "You built or repaired something real.", spices: ["physical", "intellectual"], words: /\b(i (built|made|sawed|cooked|carved|assembled|painted))\b/i }),
  skill({ id: "purpose", label: "Finding purpose", means: "You connected what you did to something that matters to you.", spices: ["spiritual"], words: /\b(i (realized|realised|understood) (why|that|how)|matters to me|meaningful|grateful)\b/i }),
] as const;
export type SkillId = (typeof SKILLS)[number]["id"];

export const STYLES = [
  { id: "camera", label: "Through a camera", about: "Describe the scene as if it had been filmed", sample: "If I had a camera there, what would I see you doing?" },
  { id: "beside", label: "Side by side", about: "Talk as if we had been there together", sample: "If I had been standing next to you, what would I have noticed?" },
  { id: "letter", label: "Quietly, in writing", about: "Take your time, as if writing to a friend", sample: "What would you write to a friend who wasn't there?" },
  { id: "direct", label: "Straight to the point", about: "Short, plain questions", sample: "What happened, and what did you do first?" },
] as const;
export type StyleId = (typeof STYLES)[number]["id"];

export const EMBLEMS = ["flame", "pine", "star", "wave", "peak", "leaf", "moon", "sun"] as const;
export const AGE_BANDS = ["18 to 20", "21 to 25", "26 and over"] as const;

const index = <T extends { id: string | number }>(list: readonly T[]) => new Map<string | number, T>(list.map((x) => [x.id, x]));
const spiceMap = index(SPICES);
const sdgMap = index(SDGS);
const skillMap = index(SKILLS);
const kindMap = index(KINDS);
export const spice = (id: string) => spiceMap.get(id)!;
export const sdg = (id: number) => sdgMap.get(id)!;
export const skillById = (id: string) => skillMap.get(id);
export const kind = (id: string) => kindMap.get(id) ?? KINDS[0];

export function spicesFromSkills(ids: readonly string[]): SpiceId[] {
  const found = new Set(ids.flatMap((id) => [...(skillById(id)?.spices ?? [])]));
  return SPICES.map((s) => s.id).filter((id) => found.has(id));
}
