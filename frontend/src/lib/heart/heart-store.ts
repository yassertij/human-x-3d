import { create } from "zustand";
import { beatOf, REST, type Beat, type HeartSettings } from "./heart-model";

interface HeartStore {
  settings: HeartSettings;
  beat: Beat | null;
  playing: boolean;
  /** How far through the beat, from 0 to 1. */
  progress: number;
  speed: number;
  change: (settings: Partial<HeartSettings>) => void;
}
export const useHeart = create<HeartStore>()((set, get) => ({
  settings: REST,
  beat: null,
  playing: false,
  progress: 0,
  speed: 0.25,
  change: (some) => {
    const settings = { ...get().settings, ...some };
    set({ settings, beat: beatOf(settings) });
  },
}));

export const momentOf = (beat: Beat, progress: number) => beat.moments[Math.min(beat.moments.length - 1, Math.floor(progress * beat.moments.length))];
