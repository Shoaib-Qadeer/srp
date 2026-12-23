import { randomUUID } from "node:crypto";
import { spicesFromSkills, type KindId, type SkillId } from "./catalog";
import { findSdgs } from "./evidence";
import type { Activity, Adventure, Fact, Feedback, Patrol, Reflection, User } from "./types";

/** Everything in a practice patrol. The names say "sample" wherever people see them. */
export function practiceContent(ownerId: string, now: string) {
  const day = (back: number) => new Date(Date.parse(now) - back * 86400_000).toISOString();
  const patrol: Patrol = { _id: randomUUID(), name: "Practice Patrol", country: "France", emblem: "flame", guideId: ownerId, code: "", practice: true, createdAt: day(60) };
  const patrolId = patrol._id;
  const users: User[] = ["Noor", "Leo", "Amara", "Kenji"].map((n) => {
    const id = randomUUID();
    return { _id: id, email: `${id}@sample.invalid`, name: `${n} (sample)`, adult: true, role: "scout", wantsGuide: false, patrolId, membership: "approved", sample: true, questionStyle: "camera", useEarlier: false, createdAt: day(60) };
  });
  const trip = (title: string, back: number): Adventure => ({ _id: randomUUID(), patrolId, title, date: day(back).slice(0, 10), createdBy: users[0]._id, createdAt: day(back) });
  const adventures = [trip("A weekend on the ridge", 41), trip("Good neighbors month", 27), trip("Camp by the lake", 9)];
  const act = (title: string, kind: KindId, back: number, by: number, story: string, problem = "", outcome = ""): Activity => ({
    _id: randomUUID(), patrolId, title, kind, date: day(back).slice(0, 10), story, problem, outcome, sdgs: findSdgs([story, problem, outcome]), published: false, createdBy: users[by]._id, createdAt: day(back - 1),
  });
  const list = [
    act("Fog on the ridge", "hike", 41, 0, "We crossed the ridge and the fog came in. We could not see the markers, so we stopped and decided together what to do."),
    act("Soup for sixty", "service", 27, 1, "We cooked a warm meal for older residents and stayed to eat with them.", "Some people in the building had not met their neighbors.", "We made far too much soup. The conversations lasted longer than the meal."),
    act("Three hundred seedlings", "nature", 15, 2, "We planted young trees at the edge of the forest with a local association."),
    act("White roof on the hut", "build", 8, 0, "The hut was too hot to sleep in, so we painted the roof white and left the shed next to it dark.", "It was too hot inside in the afternoon."),
    act("Raft that almost floated", "water", 6, 3, "We built a raft from barrels and rope and tried it on the lake.", "", "It sank at the first try. The second one held four people for ten minutes."),
  ];
  const [fog, soup, trees, roof, raft] = list;
  Object.assign(fog, { adventureId: adventures[0]._id, result: { worked: "yes", how: "felt", saw: "We asked everyone what they remembered, and found the path again.", guess: "", next: "Agree on a meeting point before we start", at: day(40) } });
  Object.assign(soup, { adventureId: adventures[1]._id, result: { worked: "partly", how: "felt", saw: "People stayed and talked, but half the soup was left.", guess: "", next: "Ask how many are coming", at: day(26) } });
  Object.assign(trees, { adventureId: adventures[1]._id });
  Object.assign(roof, { adventureId: adventures[2]._id, invitedAt: day(1), result: { worked: "yes", how: "measured", saw: "At 3 pm the hut was 4 degrees cooler than the shed.", guess: "White does not hold the heat.", next: "Measure on a cloudy day too", at: day(7) } });
  Object.assign(raft, { adventureId: adventures[2]._id });
  const plan: Activity = { ...act("Repair café for one afternoon", "build", 0, 1, "Fix things together so that fewer of them are thrown away."), planned: true, steps: ["Ask who can repair what", "Borrow a room and tools", "Write down what could be saved"], sdgs: [], createdAt: day(2) };
  const look = (a: Activity, by: number, back: number, title: string, moment: string, growth: string, meaning: string, skills: { id: SkillId; quote: string }[]): Reflection => ({
    _id: randomUUID(), activityId: a._id, patrolId, userId: users[by]._id, status: "shared", mode: "cards", style: "camera", support: "full", step: 5, turnsInStep: 1, turn: 8, messages: [], paused: false,
    final: { title, moment, growth, meaning, outside: "", nextIf: "", nextThen: "", skills, spices: spicesFromSkills(skills.map((s) => s.id)), sdgs: [] },
    sharedWithPatrol: true, checkInAt: null, checkInAnswer: null, createdAt: day(back), finishedAt: day(back),
  });
  const reflections = [
    look(list[0], 0, 40, "The minute we stood still", "The fog came in and nobody could see the markers. I stopped the group and asked everyone what they remembered.", "Before, I would have kept walking and hoped.", "Leo said later that he had been scared too.", [{ id: "deciding", quote: "I stopped the group" }, { id: "listening", quote: "asked everyone what they remembered" }]),
    look(list[1], 1, 26, "Listening is also work", "One man told me about the war for almost an hour. I listened and I asked him what he wanted people to know.", "I used to fill every silence.", "He came to the door to say goodbye.", [{ id: "listening", quote: "I asked him what he wanted people to know" }, { id: "caring", quote: "I listened" }]),
    look(list[2], 2, 14, "The hundredth hole", "My hands hurt and it rained. I kept going because the person next to me did.", "I noticed that I can go on longer when I am not alone.", "", [{ id: "persisting", quote: "I kept going" }]),
  ];
  const fact = (a: Activity, by: number, text: string): Fact => ({ _id: randomUUID(), activityId: a._id, patrolId, userId: users[by]._id, text, createdAt: day(5) });
  const facts = [fact(list[0], 1, "We could hear bells but not see the cows"), fact(list[0], 2, "Kenji's thermos was the best thing that happened all day"), fact(raft, 0, "The orange barrel came loose first"), fact(raft, 2, "Everyone laughed when it sank"), fact(list[1], 2, "The lift was broken, so we carried the pots up")];
  const feedback: Feedback[] = [
    { _id: randomUUID(), activityId: raft._id, patrolId, askerId: users[0]._id, responderId: ownerId, question: "What did you see me doing differently?", status: "asked", answer: "", seen: false, createdAt: day(1), answeredAt: null },
    { _id: randomUUID(), activityId: "", patrolId, askerId: ownerId, responderId: users[2]._id, question: "", status: "answered", kudos: true, answer: "Welcome! I noticed that you came to look around before joining. That is how good explorers start.", seen: false, createdAt: now, answeredAt: now },
  ];
  return { patrol, users, adventures, activities: [...list, plan], reflections, facts, feedback };
}
