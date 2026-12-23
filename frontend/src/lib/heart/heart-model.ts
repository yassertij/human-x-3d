/**
 * The heart and the circulation as pressures, volumes and flows. Nothing here knows about the screen.
 *
 * Equations and values: Broomé et al. 2013, doi:10.1186/1475-925X-12-69, additional file 2, equations S1–S9 and tables
 * S1 to S4 and S6. This is a shorter version of that model: its vessels in parallel are added together, and it leaves
 * out the septum, the coronary flow, the baroreflex, the inertia of blood in the vessels and the change
 * of a vessel's resistance with its volume. The test beside this file compares both. For learning, never for care.
 */

/** What can be changed; `REST` is the healthy adult of the article. */
export interface HeartSettings {
  /** Beats per minute. */
  rate: number;
  /** Strongest pull of the left ventricle, mmHg/ml. The right one keeps its proportion to it unless `right` says otherwise. */
  force: number;
  right: number;
  /** Stiffness of the resting left ventricle, mmHg/ml. */
  stiffness: number;
  /** Area of the aortic valve, open and closed, cm². */
  open: number;
  leak: number;
  /** Stiffness of the arteries' wall, mmHg. */
  wall: number;
  /** Diameter of the small arteries, 1 at rest. */
  width: number;
}
export const REST: HeartSettings = { rate: 72, force: 2.8, right: 0.6, stiffness: 0.05, open: 5, leak: 0, wall: 3000, width: 1 };

/** How far each setting can go: inside what the article itself tried, or close to it. */
export const RANGE = { rate: [45, 150], force: [1, 4.2], wall: [2000, 6000], width: [0.9, 1.5], open: [0.7, 5] } as const;

export const CHAMBERS = ["rightAtrium", "rightVentricle", "leftAtrium", "leftVentricle"] as const;
export const VALVES = ["tricuspid", "pulmonary", "mitral", "aortic"] as const;
type Of<K extends string> = Record<K, number>;
/** One moment of the beat: ml, mmHg and ml/s. */
export interface Moment { t: number; volume: Of<(typeof CHAMBERS)[number]>; pressure: Of<(typeof CHAMBERS)[number] | "aorta" | "lungArtery">; flow: Of<(typeof VALVES)[number]> }
export interface Beat {
  period: number;
  moments: Moment[];
  /** ml, %, l/min and mmHg. */
  stroke: number; ejected: number; output: number; systolic: number; diastolic: number; mean: number; filling: number; fullest: number;
}

/** Table S1 (delay in ms at 72 beats per minute, α1, n1, α2, n2) and table S2 (Emin, σ, largest volume, largest flow, wall). */
const CHAMBER = [
  { pull: 0.04, delay: 85, rise: 0.1, fall: 0.2, sharp: 10, rest: 0.06, sigma: 0.0015, most: 4000, damping: 0.0005 },
  { pull: 0.6, delay: 245, rise: 0.2, fall: 0.25, sharp: 10, rest: 0.04, sigma: 0.003, most: 2000, damping: 0.0002 },
  { pull: 0.05, delay: 95, rise: 0.1, fall: 0.2, sharp: 10, rest: 0.07, sigma: 0.0015, most: 4000, damping: 0.0005 },
  { pull: 2.8, delay: 245, rise: 0.2, fall: 0.25, sharp: 20, rest: 0.05, sigma: 0.003, most: 2000, damping: 0.00005 },
];
const LARGEST = 400, BLOOD = 5600, DENSITY = 1.06, MMHG = 1333.22, STEP = 0.00025;

/** Table S6, vessels in parallel added together: volume and pressure at rest, φ, and the resistance on the way in. */
interface Vessel { volume: number; phi: number; at: number; resistance: number; small?: boolean; artery?: boolean }
const BODY: Vessel[] = [
  { volume: 133.35, phi: 68.06, at: 80, resistance: 0, artery: true }, // aorta and carotid arteries
  { volume: 266.84, phi: 41.53, at: 80, resistance: 0.1072, artery: true }, // arteries of the limbs and organs, down to the small ones
  { volume: 251.33, phi: 50.27, at: 6, resistance: 0.789, small: true }, // capillaries; with this the whole way from aorta to heart resists as the three branches of the article do, 0.917
  { volume: 3966.96, phi: 1010.23, at: 4, resistance: 0.0126 }, // veins
];
const LUNGS: Vessel[] = [
  { volume: 93.31, phi: 8.16, at: 12, resistance: 0 },
  { volume: 125.66, phi: 41.89, at: 10, resistance: 0.02426 + 0.02674 },
  { volume: 398.86, phi: 155.45, at: 8, resistance: 0.03046 },
];
const BACK = [0.0082, 0.00393]; // veins to right atrium, lung veins to left atrium

/** Equation S1: the two Hill curves, from 0 to 1 at the strongest moment. */
const hills = (x: number, c: (typeof CHAMBER)[number], slow: number) => {
  const a = (x / (c.rise * slow)) ** 1.2, b = (x / (c.fall * slow)) ** c.sharp;
  return (a / (1 + a)) / (1 + b);
};

export function beatOf(change: Partial<HeartSettings> = {}, samples = 200): Beat {
  const set = { ...REST, ...change }, period = 60 / set.rate, slow = Math.sqrt(set.rate / REST.rate);
  const steps = Math.round(period / STEP), dt = period / steps;
  // The pull of each chamber along the beat. The article widens the curves with the root of the rate; the delays follow them here.
  const pull = CHAMBER.map((c) => {
    const y = Float64Array.from({ length: steps }, (_, i) => {
      const x = i / steps - ((c.delay / 1000) * REST.rate * slow) / 60;
      return hills(x - Math.floor(x), c, slow);
    });
    const top = y.reduce((a, b) => Math.max(a, b));
    return y.map((v) => v / top);
  });
  const force = [0.04, set.right, 0.05, set.force], rest = CHAMBER.map((c, i) => (i === 3 ? set.stiffness : c.rest));
  const vessels = [BODY, LUNGS].map((row) => row.map((v) => ({
    ...v, phi: v.artery ? (v.phi * REST.wall) / set.wall : v.phi, resistance: v.small ? v.resistance / set.width ** 4 : v.resistance,
  })));
  // In the lungs only the small arteries' share of the resistance follows their width.
  vessels[1][1].resistance = 0.02426 / set.width ** 4 + 0.02674;
  const heart = [70, 107, 70, 107], held = vessels.map((row) => row.map((v) => v.volume));
  held[0][3] += BLOOD - heart.concat(held.flat()).reduce((a, b) => a + b);
  const flow = [0, 0, 0, 0], full = [...heart], inflow = [0, 0, 0, 0], p = [0, 0, 0, 0], out = [0, 0, 0, 0];
  const press = (v: (typeof vessels)[0][0], volume: number) => v.at * Math.exp((volume - v.volume) / v.phi);
  /** Equations 1, S4 and S5: the inertia and the resistance of blood going through a valve of this area. */
  const valve = (area: number) => ({ inertia: (2 * DENSITY) / Math.sqrt(Math.PI * area) / MMHG, loss: DENSITY / (2 * area * area) / MMHG });
  const wide = valve(5), aortic = valve(set.open), leaky = set.leak ? valve(set.leak) : null;

  let moments: Moment[] = [], before = 0;
  for (let beat = 0; beat < 60; beat++) {
    moments = [];
    let pumped = 0;
    for (let i = 0; i < steps; i++) {
      // The bag around the heart (equation S6, table S3): it pulls a little on a small heart and squeezes a large one.
      const bag = -2 + Math.exp((heart[0] + heart[1] + heart[2] + heart[3] - 320) / 50);
      const pressures = vessels.map((row, k) => row.map((v, j) => press(v, held[k][j])));
      for (let c = 0; c < 4; c++) {
        // The fullest volume of the beat sets how strongly the fibres can pull (equation S2).
        if (pull[c][i] < 0.02) full[c] = heart[c];
        const strength = force[c] * (1 - (full[c] / LARGEST) ** 4) * (1 - Math.min(1, Math.max(0, out[c]) / CHAMBER[c].most));
        const still = (strength * pull[c][i] + rest[c] * Math.exp(CHAMBER[c].sigma * heart[c])) * heart[c], { damping } = CHAMBER[c];
        // The vein that fills an atrium answers to its pressure at once: both are solved together, or the steps would swing.
        const vein = c % 2 ? null : { pressure: pressures[c / 2].at(-1)!, back: BACK[c / 2] };
        p[c] = vein
          ? (bag + still * (1 + damping * (vein.pressure / vein.back - out[c]))) / (1 + (still * damping) / vein.back)
          : still * (1 + damping * (inflow[c] - out[c])) + bag;
      }
      const after = [p[1], pressures[1][0], p[3], pressures[0][0]];
      for (let c = 0; c < 4; c++) {
        const drop = p[c] - after[c], { inertia, loss } = c === 3 ? (flow[c] < 0 && leaky ? leaky : aortic) : wide;
        flow[c] = (flow[c] + (dt * drop) / inertia) / (1 + (dt * loss * Math.abs(flow[c])) / inertia);
        if (flow[c] < 0) flow[c] = c === 3 && leaky ? -Math.sqrt(Math.max(0, -drop) / leaky.loss) : 0;
      }
      const through = vessels.map((row, k) => row.map((v, j) => (j ? (pressures[k][j - 1] - pressures[k][j]) / v.resistance : flow[k ? 1 : 3])));
      const home = [(pressures[0][3] - p[0]) / BACK[0], (pressures[1][2] - p[2]) / BACK[1]];
      if (i % Math.max(1, Math.round(steps / samples)) === 0) {
        moments.push({
          t: i * dt,
          volume: { rightAtrium: heart[0], rightVentricle: heart[1], leftAtrium: heart[2], leftVentricle: heart[3] },
          pressure: { rightAtrium: p[0], rightVentricle: p[1], leftAtrium: p[2], leftVentricle: p[3], aorta: after[3], lungArtery: after[1] },
          flow: { tricuspid: flow[0], pulmonary: flow[1], mitral: flow[2], aortic: flow[3] },
        });
      }
      inflow[0] = home[0]; inflow[1] = flow[0]; inflow[2] = home[1]; inflow[3] = flow[2];
      for (let c = 0; c < 4; c++) { out[c] = flow[c]; heart[c] += dt * (inflow[c] - out[c]); }
      for (let k = 0; k < 2; k++) held[k].forEach((_, j) => { held[k][j] += dt * (through[k][j] - (through[k][j + 1] ?? home[k])); });
      pumped += dt * flow[3];
    }
    const settled = Math.abs(pumped - before) < 0.02 && beat > 8;
    before = pumped;
    if (settled) break;
  }
  const lv = moments.map((m) => m.volume.leftVentricle), ao = moments.map((m) => m.pressure.aorta);
  const average = (list: number[]) => list.reduce((a, b) => a + b) / list.length, fullest = Math.max(...lv), stroke = fullest - Math.min(...lv);
  return {
    period, moments, stroke, ejected: (100 * stroke) / fullest, output: (before * set.rate) / 1000, fullest,
    systolic: Math.max(...ao), diastolic: Math.min(...ao), mean: average(ao), filling: average(moments.map((m) => m.pressure.leftAtrium)),
  };
}
