import { expect, test } from "vitest";
import { beatOf, RANGE, type HeartSettings } from "./heart-model";

/** Figures of the article: table 2 (mean pressure, share ejected, stroke, fullest volume), then figure 10 (output). */
const PUBLISHED: [name: string, change: Partial<HeartSettings>, mean: number, ejected: number, stroke: number, fullest: number][] = [
  ["healthy", {}, 79, 67, 71, 107],
  ["weak pull", { force: 1 }, 62, 39, 52, 133],
  ["stiff ventricle", { stiffness: 0.12 }, 66, 69, 66, 83],
  ["narrow aortic valve", { open: 0.7 }, 68, 46, 58, 126],
  ["leaking aortic valve", { leak: 0.2 }, 65, 76, 101, 133],
];
/** The furthest is the stroke of the stiff ventricle, 24% too small. The screen states this limit too (heart.tsx). */
const near = (found: number, published: number) => expect(Math.abs(found / published - 1)).toBeLessThan(0.25);

test.each(PUBLISHED)("%s: close to the published model", (_, change, mean, ejected, stroke, fullest) => {
  const beat = beatOf(change);
  near(beat.mean, mean);
  near(beat.ejected, ejected);
  near(beat.stroke, stroke);
  near(beat.fullest, fullest);
});

test("effort: more output, as in the published steps", () => {
  near(beatOf({ rate: 144 }).output, 7.08);
  near(beatOf({ rate: 144, force: 4.2, right: 0.9 }).output, 8.41);
  near(beatOf({ rate: 144, force: 4.2, right: 0.9, width: 1.5 }).output, 10.18);
});

test("stiff arteries: a higher and a lower pressure further apart", () => {
  const usual = beatOf(), stiff = beatOf({ wall: 6000 });
  expect(stiff.systolic).toBeGreaterThan(usual.systolic);
  expect(stiff.diastolic).toBeLessThan(usual.diastolic);
});

test("a settled beat: both sides pump the same, blood only goes forward, two valves in a row are never open", () => {
  const { moments, stroke } = beatOf();
  const right = moments.map((m) => m.volume.rightVentricle);
  expect(Math.max(...right) - Math.min(...right)).toBeCloseTo(stroke, -1);
  for (const { flow } of moments) {
    expect(Math.min(...Object.values(flow))).toBeGreaterThanOrEqual(0);
    expect(Math.min(flow.mitral, flow.aortic)).toBeLessThan(5);
  }
});

test("the whole range of the sliders gives a beating heart", { timeout: 60000 }, () => {
  for (const rate of RANGE.rate) for (const force of RANGE.force) for (const wall of RANGE.wall) for (const width of RANGE.width) for (const open of RANGE.open) {
    const { output, stroke, moments } = beatOf({ rate, force, wall, width, open });
    expect(output).toBeGreaterThan(1);
    expect(stroke).toBeLessThan(200);
    const pressures = moments.flatMap((m) => Object.values(m.pressure));
    expect(Math.min(...pressures)).toBeGreaterThan(-10);
    expect(Math.max(...pressures)).toBeLessThan(400);
  }
});
