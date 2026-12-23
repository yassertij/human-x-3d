/**
 * How a muscle changes shape when its bones move. The muscle is held where it is attached, its tendons keep their length, its flesh shortens
 * or stretches along the fibres and thickens or thins so that its volume stays the same, and bones push it aside. This is an elastic solid
 * after Sorkine & Alexa 2007 (as-rigid-as-possible), solved on a few hundred points spread over the surface. No force is computed.
 */
import { Quaternion, Vector3 } from "three";
import { rigidAt, type Joint, type Rigid } from "./pose";

/** One or several meshes that move as one muscle, in metres. `tendon` is the share of tendon at each vertex. */
export interface Muscle { p: Float32Array; normals: Float32Array; tendon: Float32Array; index: ArrayLike<number> }
/**
 * A bone near the muscle: how many links of each joint carry it, which end of the muscle it holds when that is known, whether tendons run along
 * it in a sheath, and its surface: distance and nearest point, or nothing beyond `limit`; `out` receives the way out of the bone there.
 */
export interface Hold { along: number[]; end?: 1 | 2; sheath: boolean; nearest: (p: Vector3, limit: number, at: Vector3, out?: Vector3) => number }
/** The vertices and their normals at regular moments of the movement. `places` has one more moment on each side, for a smooth curve in time. */
export interface Flesh { places: Float32Array[]; normals: Int8Array[] }
export const MOMENTS = 5;

const mix = (a: number, b: number, s: number) => a + (b - a) * s;
const clamp = (x: number, low: number, high: number) => Math.min(high, Math.max(low, x));
const apart = (p: ArrayLike<number>, a: number, b: number) => Math.hypot(p[a * 3] - p[b * 3], p[a * 3 + 1] - p[b * 3 + 1], p[a * 3 + 2] - p[b * 3 + 2]);
const dot = (a: ArrayLike<number>, i: number, b: ArrayLike<number>, j: number) => a[i * 3] * b[j * 3] + a[i * 3 + 1] * b[j * 3 + 1] + a[i * 3 + 2] * b[j * 3 + 2];

function neighbours(index: ArrayLike<number>, n: number) {
  const edges = Array.from({ length: n }, () => new Set<number>());
  for (let i = 0; i < index.length; i += 3) for (let k = 0; k < 3; k++) {
    const [a, b] = [index[i + k], index[i + ((k + 1) % 3)]];
    edges[a].add(b);
    edges[b].add(a);
  }
  return edges.map((set) => [...set]);
}

/** Spreads nodes over the surface, `gap` metres apart, and gives each vertex to the nearest one along the surface. */
function scatter(p: Float32Array, edges: number[][], gap: Float32Array) {
  const STEP = 0.0005, away = new Float32Array(edges.length).fill(Infinity), cell = new Int32Array(edges.length), limit = 2 * gap.reduce((a, b) => Math.max(a, b));
  let count = 0;
  for (let v = 0; v < edges.length; v++) {
    if (away[v] < gap[v]) continue;
    const rounds: number[][] = [[v]];
    away[v] = 0;
    cell[v] = count;
    for (let i = 0; i < rounds.length; i++) for (const a of rounds[i] ?? []) {
      if (cell[a] !== count || Math.round(away[a] / STEP) !== i) continue;
      for (const b of edges[a]) {
        const d = away[a] + Math.max(apart(p, a, b), STEP);
        if (d < away[b] && d < limit) { away[b] = d; cell[b] = count; (rounds[Math.round(d / STEP)] ??= []).push(b); }
      }
    }
    count++;
  }
  return { cell, count };
}

/** Distance along the links from one node. */
function walk(rest: ArrayLike<number>, links: number[][], start: number) {
  const distance = new Float64Array(links.length).fill(Infinity), done = new Uint8Array(links.length);
  distance[start] = 0;
  for (;;) {
    let a = -1;
    for (let i = 0; i < links.length; i++) if (!done[i] && distance[i] < Infinity && (a < 0 || distance[i] < distance[a])) a = i;
    if (a < 0) return distance;
    done[a] = 1;
    for (const b of links[a]) distance[b] = Math.min(distance[b], distance[a] + apart(rest, a, b));
  }
}
const furthest = (distance: ArrayLike<number>, among: number[]) => among.reduce((a, b) => (distance[b] > distance[a] ? b : a));

/** Solves a symmetric system whose matrix stays the same. `first` is the first column used in each row. */
function solver(matrix: Float64Array, n: number) {
  const first = Int32Array.from({ length: n }, (_, i) => { let j = 0; while (j < i && !matrix[i * n + j]) j++; return j; });
  for (let i = 0; i < n; i++) for (let j = first[i]; j <= i; j++) {
    let sum = matrix[i * n + j];
    for (let k = Math.max(first[i], first[j]); k < j; k++) sum -= matrix[i * n + k] * matrix[j * n + k];
    matrix[i * n + j] = i === j ? Math.sqrt(sum) : sum / matrix[j * n + j];
  }
  return (b: Float64Array) => {
    for (let i = 0; i < n; i++) {
      let [x, y, z] = [b[i * 3], b[i * 3 + 1], b[i * 3 + 2]];
      for (let k = first[i]; k < i; k++) { const m = matrix[i * n + k]; x -= m * b[k * 3]; y -= m * b[k * 3 + 1]; z -= m * b[k * 3 + 2]; }
      const m = matrix[i * n + i];
      b[i * 3] = x / m; b[i * 3 + 1] = y / m; b[i * 3 + 2] = z / m;
    }
    for (let i = n - 1; i >= 0; i--) {
      const m = matrix[i * n + i], x = (b[i * 3] /= m), y = (b[i * 3 + 1] /= m), z = (b[i * 3 + 2] /= m);
      for (let k = first[i]; k < i; k++) { const m = matrix[i * n + k]; b[k * 3] -= m * x; b[k * 3 + 1] -= m * y; b[k * 3 + 2] -= m * z; }
    }
  };
}

/** Stops after each moment, so that the page stays alive. `fan`: the bones at both ends are known, and the fibres spread between them. */
export function* fleshOf({ p, normals, tendon, index }: Muscle, joints: Joint[], holds: Hold[], { fan, joined }: { fan?: boolean; joined?: boolean } = {}): Generator<void, Flesh> {
  const vertices = p.length / 3, edges = neighbours(index, vertices), width = joints.length, point = new Vector3(), at = new Vector3(), out = new Vector3();
  let area = 0;
  for (let i = 0; i < index.length; i += 3) area += at.fromArray(p, index[i + 1] * 3).sub(point.fromArray(p, index[i] * 3)).cross(out.fromArray(p, index[i + 2] * 3).sub(point)).length() / 2;
  const gap = clamp(Math.sqrt(area / 170), 0.004, 0.03);
  const { cell, count } = scatter(p, edges, Float32Array.from(tendon, (t) => mix(gap, Math.min(gap, 0.007), t)));
  yield;

  // The nodes, in order along the muscle: this keeps the matrix thin.
  const middleOf = (from: ArrayLike<number>, place: ArrayLike<number>) => {
    const sum = new Float64Array(count * 3), size = new Float64Array(count);
    for (let v = 0; v < vertices; v++) { size[place[v]]++; for (let k = 0; k < 3; k++) sum[place[v] * 3 + k] += from[v * 3 + k]; }
    return sum.map((x, i) => x / size[Math.floor(i / 3)]);
  };
  const linksOf = (place: ArrayLike<number>, rest: ArrayLike<number>) => {
    const sets = Array.from({ length: count }, () => new Set<number>());
    edges.forEach((list, v) => { for (const w of list) if (place[v] !== place[w]) sets[place[v]].add(place[w]); });
    if (joined) for (let i = 0; i < count; i++) for (let j = 0; j < i; j++) if (apart(rest, i, j) < 0.008) { sets[i].add(j); sets[j].add(i); }
    return sets.map((set) => [...set]);
  };
  const first = middleOf(p, cell), sketch = linksOf(cell, first), seen = new Uint8Array(count), order: number[] = [];
  for (let i = 0; i < count; i++) if (!seen[i]) {
    const reached = (from: number) => { const d = walk(first, sketch, from); return { d, list: sketch.flatMap((_, j) => (d[j] < Infinity ? [j] : [])) }; };
    const start = reached(i), { d, list } = reached(furthest(start.d, start.list));
    list.sort((a, b) => d[a] - d[b]).forEach((j) => { seen[j] = 1; order.push(j); });
  }
  const rank = new Int32Array(count);
  order.forEach((old, i) => { rank[old] = i; });
  for (let v = 0; v < vertices; v++) cell[v] = rank[cell[v]];
  const rest = middleOf(p, cell), way = middleOf(normals, cell), links = linksOf(cell, rest), fibrous = middleOf(Float32Array.from({ length: vertices * 3 }, (_, i) => tendon[Math.floor(i / 3)]), cell).filter((_, i) => i % 3 === 0);

  // The bones around each node, nearest first, and the pose that these bones alone would give it.
  const groups = new Map<string, number>(), group = holds.map(({ along }) => { const key = along.join(); if (!groups.has(key)) groups.set(key, groups.size); return groups.get(key)!; });
  const near = Array.from({ length: count }, (_, i) => {
    const list: { hold: number; d: number }[] = [];
    point.fromArray(rest, i * 3);
    for (let limit = 0.03, last = false; !last; limit *= 3) {
      list.length = 0;
      holds.forEach(({ nearest }, hold) => { const d = nearest(point, limit, at); if (d < limit) list.push({ hold, d }); });
      last = list.length > 0 || limit > 1;
    }
    return list.sort((a, b) => a.d - b.d);
  });
  yield;
  const reach = (i: number, wanted: (hold: number) => boolean) => near[i].find(({ hold }) => wanted(hold)) ?? { hold: -1, d: Infinity };
  const along = new Float64Array(count * width);
  near.forEach((list, i) => {
    const best = new Map<number, { hold: number; d: number }>();
    for (const item of list) if ((!fan || holds[item.hold].end) && !best.has(group[item.hold])) best.set(group[item.hold], item);
    const items = best.size ? [...best.values()] : list.slice(0, 1), least = Math.max(items[0]?.d ?? 0, 2e-4);
    const weights = items.map(({ d }) => Math.max(0, least / Math.max(d, 2e-4) - 0.25) ** 2.5), sum = weights.reduce((a, b) => a + b, 0);
    items.forEach(({ hold }, k) => { for (let j = 0; j < width; j++) along[i * width + j] += (weights[k] / sum) * holds[hold].along[j]; });
  });

  // Where the muscle is attached: the bone for each node, or -1.
  const pin = new Int16Array(count).fill(-1), parts: number[][] = [], ends: [Float64Array, Float64Array][] = [], loose = new Set<number>();
  const taken = new Uint8Array(count);
  for (let i = 0; i < count; i++) if (!taken[i]) {
    const from = walk(rest, links, i), part = links.flatMap((_, j) => (from[j] < Infinity ? [j] : []));
    for (const j of part) taken[j] = 1;
    const a = furthest(from, part), away = walk(rest, links, a), b = furthest(away, part), back = walk(rest, links, b), size = away[b];
    parts.push(part);
    ends.push([away, back]);
    /** Lets go of what is attached to one end too close to the other: the flesh in between needs room to change its length. */
    const release = (one: (i: number) => boolean, other: (i: number) => boolean) => {
      const far = part.filter((i) => pin[i] >= 0 && other(i)), room = Math.min(0.04, 0.35 * size);
      return far.length ? part.filter((i) => pin[i] >= 0 && one(i) && far.some((j) => apart(rest, i, j) < room)) : [];
    };
    if (fan) {
      for (const end of [1, 2]) {
        const least = part.reduce((d, j) => Math.min(d, reach(j, (hold) => holds[hold].end === end).d), Infinity);
        if (least > 0.02) continue;
        for (const j of part) {
          const { hold, d } = reach(j, (hold) => holds[hold].end !== undefined);
          if (hold >= 0 && holds[hold].end === end && d < Math.max(0.003, least + 0.002)) pin[j] = hold;
        }
      }
      for (const j of release((i) => holds[pin[i]].end === 1, (i) => holds[pin[i]].end === 2)) pin[j] = -1;
      if (part.some((j) => pin[j] >= 0)) continue;
    }
    const top = (d: Float64Array, j: number) => links[j].every((k) => d[k] <= d[j] && links[k].every((l) => d[l] <= d[j]));
    for (const j of part) {
      const tip = j === a || j === b;
      if (!tip && !top(away, j) && !top(back, j)) continue;
      const known = reach(j, (hold) => holds[hold].end === 2), { hold, d } = known.d < 0.012 ? known : near[j][0] ?? known;
      if (hold < 0 || d > (tip ? 0.015 : fibrous[j] > 0.5 ? 0.01 : 0.004)) { if (tip) loose.add(j); continue; }
      pin[j] = hold;
      for (const k of part) if (pin[k] < 0 && apart(rest, j, k) < 0.01) { const same = reach(k, (h) => group[h] === group[hold]); if (same.d < 0.005) pin[k] = same.hold; }
    }
    // Flesh that lies on the bone of one end is attached there too, except near the other end.
    const [one, other] = [a, b].map((i) => (pin[i] >= 0 ? group[pin[i]] : -1)), lying: number[] = [];
    for (const j of part) if (pin[j] < 0 && fibrous[j] < 0.5 && near[j][0]?.d < 0.0025) {
      const own = group[near[j][0].hold];
      if ((own === one && away[j] < 0.65 * size) || (own === other && back[j] < 0.65 * size)) { pin[j] = near[j][0].hold; lying.push(j); }
    }
    if (one !== other) for (const j of [...release((i) => lying.includes(i) && group[pin[i]] === one, (i) => group[pin[i]] === other), ...release((i) => lying.includes(i) && group[pin[i]] === other, (i) => group[pin[i]] === one)]) pin[j] = -1;
  }
  for (let pass = 0; pass < 8; pass++) {
    const before = along.slice();
    for (let i = 0; i < count; i++) for (let j = 0; j < width; j++) {
      let sum = 0;
      for (const k of links[i]) sum += before[k * width + j];
      along[i * width + j] = pin[i] >= 0 ? holds[pin[i]].along[j] : links[i].length ? mix(before[i * width + j], sum / links[i].length, 0.5) : before[i * width + j];
    }
  }

  // The direction of the fibres: the way from one end to the other.
  const fibre = new Float64Array(count * 3);
  parts.forEach((part, c) => {
    const [away] = ends[c], sides = part.map((i) => holds[pin[i]]?.end), field = Float64Array.from(away);
    if (fan && sides.includes(1) && sides.includes(2)) {
      part.forEach((i, k) => { field[i] = sides[k] === 1 ? 0 : sides[k] === 2 ? 1 : 0.5; });
      for (let pass = 0; pass < 300; pass++) part.forEach((i, k) => { if (!sides[k] && links[i].length) field[i] = links[i].reduce((sum, j) => sum + field[j], 0) / links[i].length; });
    }
    for (const i of part) {
      point.set(0, 0, 0);
      for (const j of links[i]) { at.fromArray(rest, j * 3).sub(out.fromArray(rest, i * 3)); point.addScaledVector(at, (field[j] - field[i]) / at.lengthSq()); }
      point.normalize().toArray(fibre, i * 3);
    }
  });

  // What binds the nodes together: neighbours on the surface, and struts through the flesh that keep its thickness.
  const bonds = links.map((list, i) => {
    const across = fibrous[i] > 0.5 ? [] : links.flatMap((_, j) => { const d = apart(rest, i, j), depth = dot(rest, j, way, i) - dot(rest, i, way, i); return d < 5 * gap && depth < -0.6 * d && dot(way, i, way, j) < -0.3 ? [{ j, d }] : []; });
    return new Set([...list, ...across.sort((a, b) => a.d - b.d).slice(0, 2).map(({ j }) => j)]);
  });
  bonds.forEach((set, i) => { for (const j of set) bonds[j].add(i); });
  const from = new Int32Array(count + 1);
  bonds.forEach((set, i) => { from[i + 1] = from[i] + set.size; });
  const to = Int32Array.from(bonds.flatMap((set) => [...set]));
  const stiff = new Float64Array(to.length), gapX = new Float64Array(to.length * 3), alongFibre = new Float64Array(to.length);
  const matrix = new Float64Array(count * count), PIN = 1000, TOUCH = 4;
  const guided = near.map((list, i) => fibrous[i] > 0.5 && list[0]?.d < 0.012 && holds[list[0].hold].sheath), close = near.map((list, i) => (pin[i] < 0 && list[0]?.d < 0.015 ? list.slice(0, 5) : []));
  for (let i = 0; i < count; i++) {
    for (let b = from[i]; b < from[i + 1]; b++) {
      const j = to[b], d = apart(rest, i, j);
      stiff[b] = (gap / d) ** 2 * (1 + 4.5 * (fibrous[i] + fibrous[j]));
      for (let k = 0; k < 3; k++) gapX[b * 3 + k] = rest[j * 3 + k] - rest[i * 3 + k];
      alongFibre[b] = dot(gapX, b, fibre, i);
      matrix[i * count + j] = -2 * stiff[b];
      matrix[i * count + i] += 2 * stiff[b];
    }
    matrix[i * count + i] += pin[i] >= 0 || loose.has(i) ? PIN : close[i].length ? TOUCH : 1e-6;
  }
  const settle = solver(matrix, count);
  yield;

  // The movement itself.
  const poses = Array.from({ length: MOMENTS }, (_, k) => k / (MOMENTS - 1)), bones = poses.map((t) => holds.map(({ along }) => rigidAt(joints, along, t)));
  const free = poses.map((t) => Array.from({ length: count }, (_, i) => rigidAt(joints, [...along.subarray(i * width, (i + 1) * width)], t)));
  const x = Float64Array.from(rest), turns = Array.from({ length: count }, () => new Quaternion()), R = new Float64Array(count * 9), M = new Float64Array(count * 9), stretch = new Float64Array(count).fill(1);
  const goal = new Float64Array(count * 3), step = new Quaternion(), inverse = new Quaternion();

  /** Moves every node with the bones around it, from one pose to the next. */
  const follow = (a: Rigid | undefined, b: Rigid, i: number) => {
    point.fromArray(x, i * 3);
    if (a) point.sub(a.shift).applyQuaternion(inverse.copy(a.turn).invert());
    point.applyQuaternion(b.turn).add(b.shift).toArray(x, i * 3);
    step.copy(b.turn);
    if (a) step.multiply(inverse);
    turns[i].premultiply(step);
  };
  const shapes = () => {
    for (let i = 0; i < count; i++) {
      const { x: qx, y: qy, z: qz, w } = turns[i], r = i * 9;
      R[r] = 1 - 2 * (qy * qy + qz * qz); R[r + 1] = 2 * (qx * qy - qz * w); R[r + 2] = 2 * (qx * qz + qy * w);
      R[r + 3] = 2 * (qx * qy + qz * w); R[r + 4] = 1 - 2 * (qx * qx + qz * qz); R[r + 5] = 2 * (qy * qz - qx * w);
      R[r + 6] = 2 * (qx * qz - qy * w); R[r + 7] = 2 * (qy * qz + qx * w); R[r + 8] = 1 - 2 * (qx * qx + qy * qy);
      const s = 1 + (stretch[i] - 1) * (1 - fibrous[i]), thin = 1 / Math.sqrt(s);
      for (let a = 0; a < 3; a++) {
        const f = R[r + a * 3] * fibre[i * 3] + R[r + a * 3 + 1] * fibre[i * 3 + 1] + R[r + a * 3 + 2] * fibre[i * 3 + 2];
        for (let b = 0; b < 3; b++) M[r + a * 3 + b] = thin * R[r + a * 3 + b] + (s - thin) * f * fibre[i * 3 + b];
      }
    }
  };
  /** How much the fibres have stretched, evened out along them, then the turn that fits each node's neighbours best. */
  const adapt = () => {
    for (let i = 0; i < count; i++) {
      let measured = 0, size = 1e-12;
      const r = i * 9, [fx, fy, fz] = [0, 3, 6].map((a) => R[r + a] * fibre[i * 3] + R[r + a + 1] * fibre[i * 3 + 1] + R[r + a + 2] * fibre[i * 3 + 2]);
      for (let b = from[i]; b < from[i + 1]; b++) {
        const j = to[b];
        measured += stiff[b] * alongFibre[b] * ((x[j * 3] - x[i * 3]) * fx + (x[j * 3 + 1] - x[i * 3 + 1]) * fy + (x[j * 3 + 2] - x[i * 3 + 2]) * fz);
        size += stiff[b] * alongFibre[b] ** 2;
      }
      stretch[i] = clamp(measured / size, 0.4, 2.5);
    }
    for (let pass = 0; pass < 4; pass++) {
      const before = stretch.slice();
      for (let i = 0; i < count; i++) {
        let sum = before[i], size = 1;
        for (let b = from[i]; b < from[i + 1]; b++) {
          const share = (3 * (1 - fibrous[to[b]]) * alongFibre[b] ** 2) / (gapX[b * 3] ** 2 + gapX[b * 3 + 1] ** 2 + gapX[b * 3 + 2] ** 2);
          sum += share * before[to[b]];
          size += share;
        }
        stretch[i] = sum / size;
      }
    }
    shapes();
    const A = new Float64Array(9);
    for (let i = 0; i < count; i++) {
      if (pin[i] >= 0) continue;
      A.fill(0);
      let size = 0;
      const s = 1 + (stretch[i] - 1) * (1 - fibrous[i]), thin = 1 / Math.sqrt(s);
      for (let b = from[i]; b < from[i + 1]; b++) {
        const j = to[b];
        for (let c = 0; c < 3; c++) {
          const e = stiff[b] * (thin * gapX[b * 3 + c] + (s - thin) * alongFibre[b] * fibre[i * 3 + c]);
          size += Math.abs(e * gapX[b * 3 + c]);
          for (let a = 0; a < 3; a++) A[a * 3 + c] += (x[j * 3 + a] - x[i * 3 + a]) * e;
        }
      }
      // A thin tendon does not say how far it is twisted: its neighbours do.
      const share = (0.3 * size) / (from[i + 1] - from[i] || 1);
      for (let b = from[i]; b < from[i + 1]; b++) for (let k = 0; k < 9; k++) A[k] += share * R[to[b] * 9 + k];
      const r = R.slice(i * 9, i * 9 + 9);
      for (let turn = 0; turn < 3; turn++) {
        let [wx, wy, wz, fit] = [0, 0, 0, 1e-15];
        for (let c = 0; c < 3; c++) {
          wx += r[3 + c] * A[6 + c] - r[6 + c] * A[3 + c];
          wy += r[6 + c] * A[c] - r[c] * A[6 + c];
          wz += r[c] * A[3 + c] - r[3 + c] * A[c];
          fit += r[c] * A[c] + r[3 + c] * A[3 + c] + r[6 + c] * A[6 + c];
        }
        at.set(wx, wy, wz).divideScalar(Math.abs(fit));
        const angle = at.length();
        if (angle < 1e-6) break;
        turns[i].premultiply(step.setFromAxisAngle(at.divideScalar(angle), Math.min(angle, 1))).normalize();
        for (let c = 0; c < 3; c++) { at.set(r[c], r[3 + c], r[6 + c]).applyQuaternion(step); r[c] = at.x; r[3 + c] = at.y; r[6 + c] = at.z; }
      }
    }
    shapes();
  };
  /** Keeps the muscle out of the bones, and tendons in their sheaths. Without contact a node is asked to stay where it is. */
  const touch = (rigid: Rigid[]) => {
    for (let i = 0; i < count; i++) {
      goal[i * 3] = x[i * 3]; goal[i * 3 + 1] = x[i * 3 + 1]; goal[i * 3 + 2] = x[i * 3 + 2];
      if (!close[i].length) continue;
      const own = close[i][0].d, keep = Math.min(own, 0.003);
      let least = Infinity, bone = -1;
      const surface = new Vector3(), away = new Vector3();
      for (const { hold } of close[i]) {
        point.fromArray(x, i * 3).sub(rigid[hold].shift).applyQuaternion(inverse.copy(rigid[hold].turn).invert());
        const d = holds[hold].nearest(point, 0.02, at, out);
        if (d === Infinity) continue;
        point.sub(at);
        const signed = point.dot(out) < 0 ? -d : d;
        if (signed < least) { least = signed; bone = hold; surface.copy(at); away.copy(d > 1e-6 ? point.divideScalar(signed) : out); }
      }
      const wanted = least < keep ? keep : guided[i] && least > own + 0.0015 ? own + 0.0015 : undefined;
      if (bone >= 0 && wanted !== undefined) surface.addScaledVector(away, wanted).applyQuaternion(rigid[bone].turn).add(rigid[bone].shift).toArray(goal, i * 3);
    }
  };
  const balance = () => {
    const b = new Float64Array(count * 3);
    let most = 0;
    for (let i = 0; i < count; i++) {
      for (let k = from[i]; k < from[i + 1]; k++) for (let a = 0, r = i * 9, s = to[k] * 9; a < 9; a += 3)
        b[i * 3 + a / 3] -= stiff[k] * ((M[r + a] + M[s + a]) * gapX[k * 3] + (M[r + a + 1] + M[s + a + 1]) * gapX[k * 3 + 1] + (M[r + a + 2] + M[s + a + 2]) * gapX[k * 3 + 2]);
      const hold = pin[i] >= 0 || loose.has(i) ? PIN : close[i].length ? TOUCH : 1e-6;
      for (let k = 0; k < 3; k++) b[i * 3 + k] += hold * goal[i * 3 + k];
    }
    settle(b);
    for (let i = 0; i < b.length; i++) { most = Math.max(most, Math.abs(b[i] - x[i])); x[i] = b[i]; }
    return most;
  };

  // Each vertex follows the nodes around it.
  const SHARE = 6, who = new Int32Array(vertices * SHARE), share = new Float32Array(vertices * SHARE);
  const circle = links.map((list, i) => [...new Set([i, ...list, ...list.flatMap((j) => links[j])])]);
  for (let v = 0; v < vertices; v++) {
    const size = mix(gap, Math.min(gap, 0.007), tendon[v]) * 0.8;
    const best = circle[cell[v]].map((i) => ({ i, d: Math.hypot(rest[i * 3] - p[v * 3], rest[i * 3 + 1] - p[v * 3 + 1], rest[i * 3 + 2] - p[v * 3 + 2]) })).sort((a, b) => a.d - b.d).slice(0, SHARE);
    const weights = best.map(({ d }) => Math.exp((best[0].d ** 2 - d ** 2) / size ** 2)), sum = weights.reduce((a, b) => a + b, 0);
    best.forEach(({ i }, k) => { who[v * SHARE + k] = i; share[v * SHARE + k] = weights[k] / sum; });
  }
  const cover = () => {
    const place = new Float32Array(vertices * 3), normal = new Int8Array(vertices * 3);
    for (let v = 0; v < vertices; v++) {
      let [nx, ny, nz] = [0, 0, 0];
      for (let k = v * SHARE; k < v * SHARE + SHARE; k++) {
        const w = share[k], i = who[k] * 3, m = who[k] * 9;
        if (!w) continue;
        const [ex, ey, ez] = [p[v * 3] - rest[i], p[v * 3 + 1] - rest[i + 1], p[v * 3 + 2] - rest[i + 2]], [ux, uy, uz] = [normals[v * 3], normals[v * 3 + 1], normals[v * 3 + 2]];
        for (let a = 0; a < 3; a++) place[v * 3 + a] += w * (x[i + a] + M[m + a * 3] * ex + M[m + a * 3 + 1] * ey + M[m + a * 3 + 2] * ez);
        nx += w * (R[m] * ux + R[m + 1] * uy + R[m + 2] * uz);
        ny += w * (R[m + 3] * ux + R[m + 4] * uy + R[m + 5] * uz);
        nz += w * (R[m + 6] * ux + R[m + 7] * uy + R[m + 8] * uz);
      }
      const length = Math.hypot(nx, ny, nz) || 1;
      normal[v * 3] = (nx / length) * 127; normal[v * 3 + 1] = (ny / length) * 127; normal[v * 3 + 2] = (nz / length) * 127;
    }
    return { place, normal };
  };
  /** The shape one step beyond an end of the movement: everything goes on as it moved before. */
  const beyond = (k: number, before: number) => {
    const [kept, turned] = [x.slice(), turns.map((q) => q.clone())];
    for (let i = 0; i < count; i++) follow(free[before][i], free[k][i], i);
    shapes();
    const { place } = cover();
    x.set(kept);
    turned.forEach((q, i) => turns[i].copy(q));
    shapes();
    return place;
  };

  const places: Float32Array[] = [], ways: Int8Array[] = [];
  for (let k = 0; k < MOMENTS; k++) {
    for (let i = 0; i < count; i++) {
      follow(free[k - 1]?.[i], free[k][i], i);
      if (pin[i] >= 0) { const { turn, shift } = bones[k][pin[i]]; point.fromArray(rest, i * 3).applyQuaternion(turn).add(shift).toArray(x, i * 3); turns[i].copy(turn); }
    }
    shapes();
    const held = x.slice();
    for (let round = 0; round < (k ? 16 : 40); round++) {
      adapt();
      if (round % 2 === 0) touch(bones[k]);
      for (let i = 0; i < count; i++) if (pin[i] >= 0 || loose.has(i)) for (let a = i * 3; a < i * 3 + 3; a++) goal[a] = held[a];
      if (balance() < 5e-5) break;
    }
    if (!k) places.push(beyond(0, 1));
    const { place, normal } = cover();
    places.push(place);
    ways.push(normal);
    if (k === MOMENTS - 1) places.push(beyond(k, k - 1));
    yield;
  }
  return { places, normals: ways };
}
