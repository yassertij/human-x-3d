import { ELSEWHERE, muscleNotes } from "@/data/muscles";
import { THEMES, type Mode, type ThemeId } from "@/data/quiz";
import type { Text } from "@/data/training";
import { BODY, COVERS_BONE, partNamed, sideOf, STRUCTURES, withoutSide, type Sex } from "@/lib/anatomy/registry";
import type { AnatomicalStructure } from "@/lib/anatomy/types";

export interface Question {
  target: AnatomicalStructure;
  answer: Text;
  /** The answer and three others, in any order; empty when the answer is a click in the model. */
  options: Text[];
}
export const LENGTH = 10;

const capital = (text: string) => text[0].toUpperCase() + text.slice(1);
/** The name of a left part said for both sides: French, then English. */
export const bothSides = ({ name, nameFr }: AnatomicalStructure): Text => [capital(nameFr.replace(/ gauches?\b/i, "")), capital(name.replace(/\bleft /i, ""))];

/** The nerve of a muscle that has a single one, when its French name is known. */
function nerveOf(muscle: AnatomicalStructure): Text | undefined {
  const nerves = muscleNotes(muscle.name)?.nerves ?? [];
  const part = nerves.length === 1 && partNamed(nerves[0], muscle);
  if (part) return bothSides(part);
  return ELSEWHERE[nerves[0]] && nerves.length === 1 ? [capital(ELSEWHERE[nerves[0]]), capital(nerves[0])] : undefined;
}

/** The parts asked about, one for each name: the left one of a pair. */
export function poolOf(theme: ThemeId, mode: Mode, sex: Sex) {
  const { systems, known } = THEMES.find((t) => t.id === (mode === "nerve" ? "muscles" : theme))!;
  const parts = STRUCTURES[BODY[sex]].filter((s) => {
    const name = withoutSide(s.name);
    if (!systems.includes(s.system) || sideOf(s.name) === "RIGHT") return false;
    if (mode === "nerve") return s.group !== undefined && nerveOf(s) !== undefined;
    if (mode !== "expert") return known.test(name);
    return !COVERS_BONE.test(name) && !/\bnodes?\b|segment/.test(name); // many of them look alike
  });
  return [...new Map(parts.map((s) => [withoutSide(s.name), s])).values()];
}

export function shuffled<T>(list: T[], random = Math.random) {
  const all = [...list];
  for (let i = all.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [all[i], all[j]] = [all[j], all[i]];
  }
  return all;
}

export function makeRound(theme: ThemeId, mode: Mode, sex: Sex, random = Math.random): Question[] {
  const pool = poolOf(theme, mode, sex);
  const say = (s: AnatomicalStructure) => (mode === "nerve" ? nerveOf(s)! : bothSides(s));
  return shuffled(pool, random).slice(0, LENGTH).map((target) => {
    const answer = say(target);
    // Neighbours first: they are the names one really mixes up.
    const others = shuffled(pool, random).sort((a, b) => Number(b.region === target.region) - Number(a.region === target.region)).map(say);
    const names = [...new Map([answer, ...others].map((text) => [text[1], text])).values()].slice(0, 4);
    return { target, answer, options: mode === "find" ? [] : shuffled(names, random) };
  });
}
