import { create } from "zustand";

/** Seconds for the muscles to shorten and lengthen once, at normal speed. */
export const CYCLE = 4;

interface Player {
  /** How much of the movement has been prepared, from 0 to 1. It can be played from 1 on. */
  ready: number;
  playing: boolean;
  /** How far through the cycle: the muscles shorten until 0.5, then lengthen until 1. */
  progress: number;
  speed: number;
}
export const usePlayer = create<Player>()(() => ({ ready: 0, playing: false, progress: 0, speed: 1 }));

/** The moment of the movement at a point of the cycle: it starts and stops gently at both ends. */
export const momentAt = (progress: number) => (1 - Math.cos(2 * Math.PI * progress)) / 2;
