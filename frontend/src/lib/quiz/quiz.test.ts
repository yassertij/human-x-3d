import { expect, test } from "vitest";
import { MODES, THEMES } from "@/data/quiz";
import { withoutSide } from "@/lib/anatomy/registry";
import { LENGTH, makeRound, poolOf } from "./quiz";

const rounds = (["male", "female"] as const).flatMap((sex) => THEMES.flatMap((t) => MODES.map((m) => [sex, t.id, m.id] as const)));

test.each(rounds)("%s, %s, %s: ten different questions, each with one right answer out of four", (sex, theme, mode) => {
  const round = makeRound(theme, mode, sex);
  expect(new Set(round.map((q) => q.target.id)).size).toBe(LENGTH);
  for (const { answer, options, target } of round) {
    expect(answer.join(), target.id).not.toMatch(/\bleft\b|gauche/i);
    if (mode === "find") continue;
    for (const lang of [0, 1]) expect(new Set(options.map((o) => o[lang])).size, `${answer}`).toBe(4);
    expect(options.filter((o) => o[1] === answer[1])).toHaveLength(1);
  }
});

test("every well-known name of a theme exists in a body", () => {
  for (const { id, known } of THEMES) {
    const found = new Set((["male", "female"] as const).flatMap((sex) => poolOf(id, "name", sex).map((s) => withoutSide(s.name))));
    // Each word group between bars must match at least one part.
    const names = known.source.slice(2, -2).split(/\|(?![^(]*\))/);
    for (const name of names) expect([...found].some((f) => new RegExp(`^(${name})$`).test(f)), name).toBe(true);
  }
});
