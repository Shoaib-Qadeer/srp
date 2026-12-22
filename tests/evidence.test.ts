import { describe, expect, it } from "vitest";
import { checkSdgs, checkSkills, findSdgs, findSkills, isQuoted, parsePlan, soundsCruel, soundsDistressed } from "@/lib/evidence";

describe("evidence", () => {
  const said = ["We got lost near the river. I stopped the group and asked everyone what they remembered.", "I would have waited before."];

  it("accepts only words the person wrote", () => {
    expect(isQuoted("i stopped the group", said[0])).toBe(true);
    expect(isQuoted("I bravely led everyone to safety", said[0])).toBe(false);
    expect(isQuoted("lost", said[0])).toBe(false);
  });
  it("drops invented, unknown and repeated skills", () => {
    const out = checkSkills([
      { id: "deciding", quote: "I stopped the group" }, { id: "deciding", quote: "asked everyone what" },
      { id: "leading", quote: "I led the team to victory" }, { id: "genius", quote: "I stopped the group" },
    ], said);
    expect(out).toEqual([{ id: "deciding", quote: "I stopped the group" }]);
  });
  it("finds skills in actions, not in wishes", () => {
    expect(findSkills(said).map((s) => s.id)).toContain("deciding");
    expect(findSkills(["I would have planned the route better.", "I didn't help anyone that day."])).toEqual([]);
    expect(findSkills(["It was great."])).toEqual([]);
  });
  it("links goals only with a real quote", () => {
    expect(findSdgs(["We collected plastic waste from the beach."]).map((s) => s.id)).toEqual(expect.arrayContaining([12, 14]));
    expect(findSdgs(["We played football."])).toEqual([]);
    expect(checkSdgs([{ id: 99, quote: "We played football today" }], ["We played football today"])).toEqual([]);
  });
  it("does not turn a passing mention into impact", () => {
    expect(findSdgs(["I noticed the old bridge on the map.", "We walked in the park near the street."])).toEqual([]);
  });
  it("reads plans and respects no", () => {
    expect(parsePlan("If we get lost again, I will check the map first.")).toEqual({ nextIf: "we get lost again", nextThen: "I will check the map first." });
    expect(parsePlan("I'd rather stop here")).toEqual({ nextIf: "", nextThen: "" });
  });
  it("notices distress and cruelty without flagging ordinary words", () => {
    expect(soundsDistressed("I wanted to hurt myself")).toBe(true);
    expect(soundsDistressed("The climb was hard and my leg hurt")).toBe(false);
    expect(soundsCruel("You were useless")).toBe(true);
    expect(soundsCruel("When we got lost, you kept the map. Next time, show us.")).toBe(false);
  });
});
