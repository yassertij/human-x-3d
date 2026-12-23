import { expect, test } from "vitest";
import { TRAINING_GROUPS } from "@/data/training";
import { exercisesOf, useMine } from "./mine-store";

test("every exercise can be planned, and its sets are read from its dose", () => {
  const all = TRAINING_GROUPS.flatMap((g) => [...g.home, ...g.gym].map((e) => ({ group: g.id, exercise: e.name[1] })));
  const read = exercisesOf(all);
  expect(read).toHaveLength(all.length);
  for (const { sets, one, dose } of read) {
    expect(sets, dose).toBeGreaterThan(0);
    expect(sets, dose).toBeLessThan(7);
    expect(one).toBeTruthy();
  }
  expect(exercisesOf([{ group: "neck", exercise: "gone" }])).toEqual([]);
});

test("a favourite and a note belong to the part of both bodies", () => {
  const { toggleFavourite, setNote } = useMine.getState();
  toggleFavourite("F_DIG_STOMACH");
  setNote("DIG_STOMACH", "à revoir");
  expect(useMine.getState()).toMatchObject({ favourites: ["DIG_STOMACH"], notes: { DIG_STOMACH: "à revoir" } });
  toggleFavourite("DIG_STOMACH");
  setNote("F_DIG_STOMACH", " ");
  expect(useMine.getState()).toMatchObject({ favourites: [], notes: {} });
});
