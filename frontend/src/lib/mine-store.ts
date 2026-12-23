import { create } from "zustand";
import { persist } from "zustand/middleware";
import { TRAINING_GROUPS } from "@/data/training";

/** The same part has one entry for both bodies. */
export const plainId = (id: string) => id.replace(/^F_/, "");
/** An exercise is known by its group and its English name. */
export interface Planned { group: string; exercise: string }

interface Mine {
  favourites: string[];
  notes: Record<string, string>;
  session: Planned[];
  toggleFavourite: (id: string) => void;
  setNote: (id: string, text: string) => void;
  togglePlanned: (planned: Planned) => void;
}
const same = (a: Planned) => (b: Planned) => a.group === b.group && a.exercise === b.exercise;

/** What the user keeps. It stays in this browser and is sent nowhere. Read by `Workspace` once it is on the page, so the server's page and the first one agree. */
export const useMine = create<Mine>()(persist((set) => ({
  favourites: [],
  notes: {},
  session: [],
  toggleFavourite: (id) => set(({ favourites }) => ({ favourites: favourites.includes(plainId(id)) ? favourites.filter((x) => x !== plainId(id)) : [...favourites, plainId(id)] })),
  setNote: (id, text) => set((s) => {
    const notes = { ...s.notes, [plainId(id)]: text };
    if (!text.trim()) delete notes[plainId(id)];
    return { notes };
  }),
  togglePlanned: (planned) => set(({ session }) => ({ session: session.some(same(planned)) ? session.filter((x) => !same(planned)(x)) : [...session, planned] })),
}), { name: "human-x-mine", skipHydration: true }));

export const isPlanned = (session: Planned[], planned: Planned) => session.some(same(planned));

/** The exercises of a session, each with its number of sets and what one set is. An exercise that no longer exists is left out. */
export const exercisesOf = (session: Planned[]) => session.flatMap(({ group: id, exercise }) => {
  const group = TRAINING_GROUPS.find((g) => g.id === id), found = group && [...group.home, ...group.gym].find((e) => e.name[1] === exercise);
  if (!found) return [];
  const [, sets, one] = /^(\d+) × (.+)$/.exec(found.dose) ?? [null, "1", found.dose];
  return [{ ...found, group, sets: Number(sets), one }];
});
