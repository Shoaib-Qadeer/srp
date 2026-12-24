import type { KindId, SdgId, SkillId, SpiceId, StyleId } from "./catalog";

export type Mood = "dawn" | "day" | "golden" | "campfire" | "aurora";
export type Role = "scout" | "guide" | "manager";
export type Membership = "none" | "pending" | "approved";

export interface User {
  _id: string;
  email: string;
  name: string;
  adult: boolean;
  adultConfirmedAt?: string | null;
  role: Role;
  wantsGuide: boolean;
  guideNote?: string;
  managerCountry?: string | null;
  patrolId?: string | null;
  membership: Membership;
  /** A real patrol this person has asked to join. */
  wants?: string | null;
  /** True while trying things out in a private practice patrol. */
  practice?: boolean;
  /** A made-up member of a practice patrol. Never a real person. */
  sample?: boolean;
  questionStyle: StyleId;
  useEarlier: boolean;
  ageBand?: string | null;
  /** Activities this person chose not to look back on. */
  skips?: string[];
  /** One message from the administrator, shown until the next step. */
  notice?: string | null;
  createdAt: string;
}

/** A local Scout group. A city can have many, and a group can have many patrols. */
export interface ScoutGroup {
  _id: string;
  name: string;
  city: string;
  country: string;
  /** Same letters, same group: "Les Hérons, Paris" and "les herons, paris". */
  key: string;
  cityKey: string;
  createdAt: string;
}

export interface Settings { _id: string; approvePatrols: boolean }

export interface Patrol {
  _id: string;
  name: string;
  country: string;
  emblem: string;
  /** The patrol's leader. */
  guideId: string | null;
  groupId?: string | null;
  /** Missing means active. */
  status?: "waiting" | "active";
  note?: string;
  code: string;
  practice?: boolean;
  createdAt: string;
}

export interface SdgLink {
  id: SdgId;
  quote: string;
}

/** Something a patrol set out on, such as a camp. Activities happen inside it. */
export interface Adventure {
  _id: string;
  patrolId: string;
  title: string;
  date: string;
  createdBy: string | null;
  createdAt: string;
}

export type Worked = "yes" | "partly" | "no";
/** What the patrol agreed on by the fire. It never says who said what. */
export interface Outcome { worked: Worked; how: "felt" | "measured"; saw: string; guess: string; next: string; at: string }
export interface Science { term?: string; means?: string; why: string; limit: string; test: string }

export interface Activity {
  _id: string;
  patrolId: string;
  title: string;
  kind: KindId;
  date: string;
  story: string;
  problem: string;
  outcome: string;
  sdgs: SdgLink[];
  published: boolean;
  planned?: boolean;
  steps?: string[];
  adventureId?: string | null;
  /** Goals a plan aims at. What was reached comes from what people report. */
  aims?: SdgId[];
  /** One line on the science behind a planned idea. */
  lens?: string;
  result?: Outcome | null;
  /** Only when no checked note fits: an explanation from AI. */
  science?: Science | null;
  invitedAt?: string | null;
  createdBy: string | null;
  createdAt: string;
}

export interface Fact {
  _id: string;
  activityId: string;
  patrolId: string;
  userId: string;
  text: string;
  createdAt: string;
}

export interface ChatMessage {
  role: "guide" | "scout";
  text: string;
  options?: string[];
  step: number;
}

export interface SkillEvidence {
  id: SkillId;
  quote: string;
}

export interface FinalReflection {
  title: string;
  moment: string;
  growth: string;
  meaning: string;
  outside: string;
  nextIf: string;
  nextThen: string;
  skills: SkillEvidence[];
  spices: SpiceId[];
  sdgs: SdgLink[];
}

export type Support = "full" | "light" | "solo";
export type ReflectionStatus = "talking" | "review" | "private" | "shared";

export interface Reflection {
  _id: string;
  activityId: string;
  patrolId: string;
  userId: string;
  status: ReflectionStatus;
  mode: "ai" | "cards";
  style: StyleId;
  support: Support;
  step: number;
  turnsInStep: number;
  turn: number;
  messages: ChatMessage[];
  paused: boolean;
  final: FinalReflection | null;
  sharedWithPatrol: boolean;
  checkInAt?: string | null;
  checkInAnswer?: "yes" | "partly" | "not_yet" | null;
  createdAt: string;
  finishedAt?: string | null;
}

export interface Feedback {
  _id: string;
  activityId: string;
  patrolId: string;
  askerId: string;
  responderId: string;
  question: string;
  status: "asked" | "answered" | "declined";
  answer: string;
  seen: boolean;
  /** Given without being asked. */
  kudos?: boolean;
  createdAt: string;
  answeredAt?: string | null;
}

export interface Usage {
  _id: string;
  userId: string;
  day: string;
  count: number;
}

export const REACTIONS = [
  { id: "inspired", label: "Inspired us", icon: "✨" },
  { id: "try", label: "We want to try this", icon: "🧭" },
  { id: "learned", label: "We learned something", icon: "💡" },
  { id: "thanks", label: "Thank you", icon: "💛" },
] as const;
export type ReactionId = (typeof REACTIONS)[number]["id"];

export interface Reaction {
  _id: string;
  activityId: string;
  patrolId: string;
  userId: string;
  kind: ReactionId;
}

/** One small question a day, only for the person who answers it. */
export interface Spark {
  _id: string;
  userId: string;
  day: string;
  question: string;
  answer: string;
}
