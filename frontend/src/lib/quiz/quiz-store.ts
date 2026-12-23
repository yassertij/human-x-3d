import { create } from "zustand";
import { THEMES, type Mode, type ThemeId } from "@/data/quiz";
import { BODY, getStructure, withoutSide } from "@/lib/anatomy/registry";
import { useSelection } from "@/lib/anatomy/selection-store";
import { SYSTEMS } from "@/lib/anatomy/types";
import { LENGTH, makeRound, type Question } from "./quiz";

const KEY = "human-x-quiz";
interface QuizStore {
  theme: ThemeId;
  mode: Mode;
  /** The questions, or null when no round is on. `at` goes one past the last question to show the result. */
  round: Question[] | null;
  at: number;
  /** Wrong answers to the current question: options by their English name, or ids of clicked parts. */
  wrong: string[];
  solved: boolean;
  /** Which questions were right at once. */
  points: boolean[];
  set: (choice: { theme?: ThemeId; mode?: Mode }) => void;
  start: () => void;
  answer: (option: string) => void;
  click: (id: string) => void;
  reveal: () => void;
  next: () => void;
  stop: () => void;
}

/** The best result of each quiz, kept in this browser. */
export function bestOf(theme: ThemeId, mode: Mode, points?: number): number {
  try {
    const all = JSON.parse(localStorage.getItem(KEY) ?? "{}") as Record<string, number>, key = mode === "nerve" ? mode : `${theme}-${mode}`;
    if (points !== undefined && points > (all[key] ?? 0)) localStorage.setItem(KEY, JSON.stringify({ ...all, [key]: points }));
    return all[key] ?? 0;
  } catch {
    return 0; // storage can be blocked: there is then no record
  }
}

export const useQuiz = create<QuizStore>()((set, get) => {
  const ask = () => {
    const { round, at, mode, theme } = get(), target = round?.[at]?.target;
    if (!target) return;
    if (mode !== "find") return useSelection.getState().find(target.id);
    const { systems } = THEMES.find((t) => t.id === theme)!;
    const shown = theme === "muscles" ? [...systems, "skeletal"] : systems;
    useSelection.setState({ selectedId: null, hoveredId: null, removedIds: [], contextOpacity: 1, hiddenSystems: SYSTEMS.filter((s) => !shown.includes(s)), camera: { target: null, direction: "front" } });
  };
  const solve = (right: boolean) => {
    set((s) => ({ solved: true, points: [...s.points, right] }));
    useSelection.getState().find(get().round![get().at].target.id);
  };
  return {
    theme: "muscles", mode: "name", round: null, at: 0, wrong: [], solved: false, points: [],
    set: (choice) => set(choice),
    start: () => {
      const { theme, mode } = get(), { sex, openModel } = useSelection.getState();
      openModel(BODY[sex]);
      set({ round: makeRound(theme, mode, sex), at: 0, wrong: [], solved: false, points: [] });
      ask();
    },
    answer: (option) => {
      const { round, at, solved } = get();
      if (solved || !round) return;
      const right = option === round[at].answer[1];
      if (!right) set({ wrong: [option] });
      solve(right);
    },
    click: (id) => {
      const { round, at, solved, wrong, mode } = get();
      if (solved || !round?.[at] || mode !== "find") return;
      if (withoutSide(getStructure(id)!.name) === withoutSide(round[at].target.name)) return solve(wrong.length === 0);
      set({ wrong: [...wrong, id] });
      useSelection.setState((s) => ({ hoveredId: null, removedIds: [...s.removedIds, id] })); // what it covered can now be reached
    },
    reveal: () => solve(false),
    next: () => {
      const at = get().at + 1;
      set({ at, wrong: [], solved: false });
      if (at < LENGTH) return ask();
      bestOf(get().theme, get().mode, get().points.filter(Boolean).length);
      useSelection.getState().reset();
    },
    stop: () => {
      if (!get().round) return;
      set({ round: null });
      useSelection.getState().reset();
    },
  };
});
