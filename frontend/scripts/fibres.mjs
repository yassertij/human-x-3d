/**
 * Muscle fibres. A smooth field runs from one end of the muscle to the other and the fibres follow its slope, the idea
 * of Choi & Blemker 2013 (doi:10.1371/journal.pone.0077576), used here on the surface only: an estimate, not a dissection.
 *
 * Each vertex gets four numbers: the point where its fibre crosses the widest part of the muscle (the same for the whole
 * fibre, so a pattern drawn from it follows the fibre), and how much it is tendon (1) rather than flesh (0).
 */
import { BufferAttribute, BufferGeometry, DoubleSide, Ray, Vector3 } from "three";
import { MeshBVH } from "three-mesh-bvh";

/** Size of the box, in metres, in which the crossing points are written as numbers from -1 to 1. */
export const FIBRE_BOX = 0.3;

/** Which bones each end of a broad muscle is on: [muscle, first end, other end]. Long muscles do without: their tips are the ends. */
const ENDS = [
  [/clavicular part of pectoralis|clavicular part of deltoid/i, /clavicle/i, /humerus$/i],
  [/sternocostal part of pectoralis/i, null, /humerus$/i],
  [/part of deltoid|subscapularis|spinatus|teres minor|coracobrachialis/i, /scapula$/i, /humerus$/i],
  [/pectoralis minor/i, /\brib$/i, /scapula$/i],
  [/descending part of trapezius/i, /occipital bone|cervical vertebra|^axis|^atlas|nuchal/i, /clavicle|scapula$/i],
  [/part of trapezius/i, null, /scapula$/i],
  [/rhomboid|levator scapulae/i, /vertebra|^axis|^atlas/i, /scapula$/i],
  [/latissimus/i, /hip bone/i, /humerus$/i],
  [/gluteus (medius|minimus)|piriformis|gemellus|obturator|quadratus femoris|adductor (brevis|longus|magnus|minimus)|pectineus/i, /hip bone|sacrum|coccyx/i, /femur$|iliotibial/i],
  [/iliacus/i, /hip bone/i, /femur$/i],
  [/tensor fasciae/i, /hip bone/i, /iliotibial/i],
  [/temporalis|temporoparietalis/i, /parietal bone|frontal bone/i, /mandible/i],
  [/masseter|pterygoid/i, /zygomatic|sphenoid|maxilla/i, /mandible/i],
  [/diaphragm/i, /\brib$|costal cartilage|lumbar vertebra/i, null],
  [/vastus|rectus femoris/i, /hip bone|femur$/i, /patella$/i],
  [/soleus|gastrocnemius/i, /tibia$|fibula$|femur$/i, /calcaneal tendon|calcaneus/i],
  [/quadratus lumborum/i, /hip bone/i, /\brib$/i],
];
const noSide = (name) => name.replace(/\b(left|right) /gi, "");
export const endsOf = (name) => ENDS.find(([muscle]) => muscle.test(noSide(name)))?.slice(1) ?? [];
/** Muscles whose first end is their edge near the middle of the body, up to this distance from it. */
const INNER_EDGE = [[/sternocostal part of pectoralis/i, 0.045], [/(ascending|transverse) part of trapezius|latissimus/i, 0.02]];
/**
 * Flat muscles whose fibres keep one direction known from textbooks: the number that stays the same all along a fibre.
 * `x` is the distance from the middle of the body, `round` the angle round the trunk from the spine (0) to the navel (π).
 */
const LINES = [
  [/orbicularis|sphincter|orbital part|palpebral part|puborectalis/i, ({ dx, dy }) => Math.hypot(dx, dy)], // round an opening
  [/external intercostal/i, ({ y, round }) => y + 0.09 * round], // down and forwards
  [/external oblique/i, ({ y, round }) => y + 0.1 * round],
  [/(internal|innermost) intercostal/i, ({ y, round }) => y - 0.09 * round], // up and forwards
  [/internal oblique/i, ({ y, round }) => y - 0.1 * round],
  [/serratus anterior/i, ({ y, round }) => y + 0.04 * round],
  [/gluteus maximus/i, ({ y, round }) => y + 0.12 * round], // down and outwards
  [/serratus posterior superior/i, ({ x, y }) => y + 0.8 * x],
  [/serratus posterior inferior/i, ({ x, y }) => y - 0.5 * x], // up and outwards
  [/transversus abdominis|pronator quadratus|risorius|(superior|middle) pharyngeal constrictor/i, ({ y }) => y], // level
  [/frontalis|occipitalis|epicranial|rectus abdominis|calcaneal tendon|depressor (septi|labii)|levator anguli oris|mentalis|geniohyoid/i, ({ x }) => x], // upright
  [/hyoglossus/i, ({ z }) => z],
];
/** Sheets of tendon that thickness does not show, in the coordinates of the man's body: the share of tendon at a point. */
const SHEETS = [
  [/external oblique|transversus abdominis/i, ({ x, y, z }) => (z < 0.1 ? 0 : 1 - smooth(0.066, 0.084, x) * smooth(0.87, 0.9, y))],
  [/internal oblique/i, ({ x, z }) => (z < 0.1 ? 0 : 1 - smooth(0.06, 0.075, x))],
  // The bands across the "six-pack", where this mesh is thinnest.
  [/rectus abdominis/i, ({ x, y }) => Math.max(...[1.094, 1.031, 0.977].map((band) => Math.exp(-(((y + 0.002 * Math.sin(x * 260) - band) / 0.004) ** 2))))],
  [/latissimus/i, ({ x, y }) => 1 - smooth(0.8, 1.2, x / (0.012 + 0.35 * Math.max(0, 1.11 - y)))], // thoracolumbar fascia
];
/** The muscles of expression end in the skin, without a tendon. */
const FACE = /platysma|risorius|zygomaticus|buccinator|levator (labii|anguli)|depressor (labii|anguli|septi|supercilii)|mentalis|nasalis|procerus|corrugator|frontalis|frontal belly|occipital belly|auricular/i;

const sub = (p, a, b) => [p[a * 3] - p[b * 3], p[a * 3 + 1] - p[b * 3 + 1], p[a * 3 + 2] - p[b * 3 + 2]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

const geometry = (mesh) => {
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(mesh.positions, 3));
  g.setIndex(new BufferAttribute(mesh.indices.slice(), 1)); // the tree reorders it
  return g;
};
export const treeOf = (mesh) => new MeshBVH(geometry(mesh));

/** The vertices closest to any of these bones, if the muscle comes within 8 mm of one. */
function touching(mesh, trees) {
  const at = new Vector3(), distance = [];
  for (let v = 0; v < mesh.positions.length / 3; v++) {
    at.fromArray(mesh.positions, v * 3);
    distance.push(trees.reduce((d, tree) => Math.min(d, tree.closestPointToPoint(at, {}, 0, d)?.distance ?? d), 0.02));
  }
  const least = distance.reduce((a, b) => Math.min(a, b), 1);
  return least > 0.008 ? [] : distance.flatMap((d, v) => (d < least + 0.003 ? [v] : []));
}

/** Distance along the edges from a set of vertices. */
function spread(edges, positions, start) {
  const distance = new Float64Array(edges.length).fill(Infinity);
  let front = [...start];
  for (const v of start) distance[v] = 0;
  while (front.length) {
    const next = new Set();
    for (const v of front)
      for (const w of edges[v].keys()) {
        const d = distance[v] + Math.hypot(...sub(positions, v, w));
        if (d < distance[w] - 1e-9) { distance[w] = d; next.add(w); }
      }
    front = [...next];
  }
  return distance;
}
const furthest = (distance, among) => among.reduce((a, b) => (distance[b] > distance[a] ? b : a));

/** `ends` are the search trees of the bones at both ends, or empty lists. */
export function fibres(fullName, mesh, ends) {
  const name = noSide(fullName);
  const p = mesh.positions, t = mesh.indices, n = p.length / 3;
  const out = new Float32Array(n * 4);
  const clamp = (x) => Math.min(1, Math.max(-1, x / FIBRE_BOX));

  const middle = [0, 1, 2].map((k) => { let s = 0; for (let v = 0; v < n; v++) s += p[v * 3 + k]; return s / n; });
  const at = (v) => {
    const [x, y, z] = p.subarray(v * 3, v * 3 + 3);
    return { x: Math.abs(x), y, z, dx: x - middle[0], dy: y - middle[1], round: Math.atan2(Math.abs(x), 0.1 - z) };
  };
  const line = LINES.find(([r]) => r.test(name))?.[1], sheet = SHEETS.find(([r]) => r.test(name))?.[1];
  if (line) {
    const lines = Array.from({ length: n }, (_, v) => line(at(v))), mean = lines.reduce((s, l) => s + l, 0) / n;
    for (let v = 0; v < n; v++) {
      out[v * 4] = clamp(lines[v] - mean);
      if (sheet) out[v * 4 + 3] = sheet(at(v));
    }
    return out;
  }

  // Edge weights of the surface Laplacian, and which triangle lies on each side of an edge.
  const edges = Array.from({ length: n }, () => new Map()), across = new Map(), around = Array.from({ length: n }, () => []);
  const slopes = []; // of each corner's weight inside its triangle
  for (let f = 0; f < t.length / 3; f++) {
    const v = [t[f * 3], t[f * 3 + 1], t[f * 3 + 2]];
    const normal = cross(sub(p, v[1], v[0]), sub(p, v[2], v[0])), square = dot(normal, normal), twice = square > 1e-22 ? square : Infinity; // no slope on a sliver
    slopes.push([0, 1, 2].map((k) => cross(normal, sub(p, v[(k + 2) % 3], v[(k + 1) % 3])).map((x) => x / twice)));
    for (let k = 0; k < 3; k++) {
      const [a, b, c] = [v[k], v[(k + 1) % 3], v[(k + 2) % 3]];
      const [u, w] = [sub(p, a, c), sub(p, b, c)];
      const weight = Math.max(1e-3, dot(u, w) / (Math.hypot(...cross(u, w)) || 1e-12)) / 2;
      edges[a].set(b, (edges[a].get(b) ?? 0) + weight);
      edges[b].set(a, (edges[b].get(a) ?? 0) + weight);
      across.set(a * n + b, f);
      around[a].push(f);
    }
  }

  // Each separate piece of the muscle has its own two ends.
  const piece = new Int32Array(n).fill(-1), field = new Float64Array(n), fixed = new Uint8Array(n);
  const [first, last] = ends.map((trees) => (trees.length ? new Set(touching(mesh, trees)) : new Set()));
  const limit = INNER_EDGE.find(([r]) => r.test(name))?.[1];
  if (limit) {
    const least = new Map(), row = (v) => Math.round(p[v * 3 + 1] / 0.012), x = (v) => Math.abs(p[v * 3]);
    for (let v = 0; v < n; v++) least.set(row(v), Math.min(x(v), least.get(row(v)) ?? Infinity));
    for (let v = 0; v < n; v++) if (x(v) < limit && x(v) < least.get(row(v)) + 0.005) first.add(v);
  }
  const pieces = [];
  for (let s = 0; s < n; s++) {
    if (piece[s] >= 0) continue;
    const members = [s];
    piece[s] = pieces.length;
    for (let i = 0; i < members.length; i++) for (const w of edges[members[i]].keys()) if (piece[w] < 0) { piece[w] = pieces.length; members.push(w); }
    pieces.push(members);
    if (members.length < 8) continue;
    let [a, b] = [first, last].map((set) => members.filter((v) => set.has(v)));
    b = b.filter((v) => !first.has(v));
    const known = a.length ? a : b.length ? b : [furthest(spread(edges, p, [s]), members)];
    if (!a.length || !b.length) {
      const away = spread(edges, p, known), tip = furthest(away, members), size = away[tip];
      const back = spread(edges, p, [tip]);
      const far = members.filter((v) => back[v] < size * 0.05), near = a.length || b.length ? known : members.filter((v) => away[v] < size * 0.05);
      [a, b] = b.length ? [far, near] : [near, far];
    }
    const [da, db] = [spread(edges, p, a), spread(edges, p, b)];
    for (const v of members) field[v] = da[v] / (da[v] + db[v] || 1);
    for (const v of a) fixed[v] = 1;
    for (const v of b) fixed[v] = 1;
    solve(members, edges, field, fixed);
  }

  const steps = 24;
  const thickness = new Float64Array(n), tree = treeOf(mesh), ray = new Ray();
  for (let v = 0; v < n; v++) {
    ray.direction.fromArray(mesh.normals, v * 3).negate();
    ray.origin.fromArray(p, v * 3).addScaledVector(ray.direction, 1e-5);
    thickness[v] = Math.min(0.06, tree.raycastFirst(ray, DoubleSide)?.distance ?? 0);
  }
  pieces.forEach((members, id) => {
    if (members.length < 8) return;
    const order = members.toSorted((a, b) => field[a] - field[b]);
    // The mean thickness at each level tells the tendons from the flesh.
    const levels = Array.from({ length: steps }, (_, i) => {
      const slice = order.slice(Math.floor((i * order.length) / steps), Math.max(1, Math.ceil(((i + 1) * order.length) / steps)));
      return { at: field[slice[slice.length >> 1]], thick: slice.reduce((s, v) => s + thickness[v], 0) / slice.length };
    });
    const most = levels.reduce((m, l) => Math.max(m, l.thick), 0) || 1; // an open sheet has no thickness
    // The widest level: its line round the muscle is the longest.
    let level = 0.5, longest = 0;
    for (let i = 2; i < steps - 2; i++) {
      let length = 0;
      for (const v of members) for (const f of around[v]) if (t[f * 3] === v) length += crossing(p, t, f, field, levels[i].at);
      if (length > longest) [longest, level] = [length, levels[i].at];
    }
    const reached = new Map(members.map((v) => [v, trace(v, level)]).filter(([, q]) => q));
    // The few walks that end on a small bump take the place of a neighbour.
    for (let lost = members.filter((v) => !reached.has(v)); lost.length; ) {
      const found = lost.flatMap((v) => { const near = [...edges[v].keys()].find((w) => reached.has(w)); return near === undefined ? [] : [[v, reached.get(near)]]; });
      if (!found.length) return;
      for (const [v, q] of found) reached.set(v, q);
      lost = lost.filter((v) => !reached.has(v));
    }
    const points = straighten(members, reached);
    const middle = [0, 1, 2].map((k) => points.reduce((s, q) => s + q[k], 0) / points.length);
    members.forEach((v, i) => {
      for (let k = 0; k < 3; k++) out[v * 4 + k] = clamp(points[i][k] - middle[k] + (id % 7) * 0.004);
      const above = levels.findIndex((l) => l.at >= field[v]), hi = levels[above < 0 ? steps - 1 : above], lo = levels[Math.max(0, (above < 0 ? steps : above) - 1)];
      const share = hi.at > lo.at ? (field[v] - lo.at) / (hi.at - lo.at) : 1;
      out[v * 4 + 3] = sheet ? sheet(at(v)) : FACE.test(name) ? 0 : 1 - smooth(0.2, 0.42, (lo.thick + (hi.thick - lo.thick) * Math.min(1, Math.max(0, share))) / most);
    });
  });
  return out;

  /** Follows the slope of the field from a vertex to `level`, triangle by triangle. Nothing when it gets stuck. */
  function trace(start, level) {
    const up = field[start] < level ? 1 : -1;
    let vertex = start, a, b, share, face, at = [p[start * 3], p[start * 3 + 1], p[start * 3 + 2]], value = field[start];
    for (let step = 0; step < 3000; step++) {
      let next, newValue, onVertex = -1;
      if (vertex >= 0) {
        let found = false;
        for (const f of around[vertex]) {
          const k = t[f * 3] === vertex ? 0 : t[f * 3 + 1] === vertex ? 1 : 2;
          const g = slope(f), [rb, rc] = [dot(g, slopes[f][(k + 1) % 3]) * up, dot(g, slopes[f][(k + 2) % 3]) * up];
          if (rb < 0 || rc < 0 || rb + rc <= 0) continue;
          [a, b, share, face, found] = [t[f * 3 + ((k + 1) % 3)], t[f * 3 + ((k + 2) % 3)], rc / (rb + rc), f, true];
          break;
        }
        if (!found) onVertex = steepest(vertex, up);
      } else {
        const f = across.get(b * n + a) === face ? across.get(a * n + b) : across.get(b * n + a);
        const k = f === undefined ? -1 : [0, 1, 2].find((i) => t[f * 3 + i] !== a && t[f * 3 + i] !== b);
        const g = f === undefined ? null : slope(f);
        const rate = (v) => dot(g, slopes[f][[0, 1, 2].find((i) => t[f * 3 + i] === v)]) * up;
        if (g && dot(g, slopes[f][k]) * up > 0) {
          const c = t[f * 3 + k], [ra, rb] = [rate(a), rate(b)];
          const [ta, tb] = [ra < 0 ? (1 - share) / -ra : Infinity, rb < 0 ? share / -rb : Infinity], time = Math.min(ta, tb);
          const towards = dot(g, slopes[f][k]) * up * time; // weight of the far corner on leaving
          if (ta < tb) a = c; else b = c;
          share = ta < tb ? 1 - towards : towards; // weight of b
          face = f;
        } else onVertex = field[a] * up > field[b] * up ? a : b;
      }
      if (onVertex === -2) return;
      if (onVertex >= 0) {
        next = [p[onVertex * 3], p[onVertex * 3 + 1], p[onVertex * 3 + 2]];
        newValue = field[onVertex];
        vertex = onVertex;
      } else {
        next = [0, 1, 2].map((i) => p[a * 3 + i] * (1 - share) + p[b * 3 + i] * share);
        newValue = field[a] * (1 - share) + field[b] * share;
        vertex = -1;
      }
      if ((newValue - level) * up >= 0) {
        const part = newValue === value ? 0 : (level - value) / (newValue - value);
        return at.map((x, i) => x + (next[i] - x) * part);
      }
      if ((newValue - value) * up < 1e-12 && onVertex < 0) return;
      [at, value] = [next, newValue];
    }
  }
  /**
   * The surface is a little stepped, and so are the walks. This looks for the smoothest points close to them that do not
   * change along the fibres: the minimum of (change along the fibre)² + ACROSS (change)² + CLOSE (distance to the walk)².
   */
  function straighten(members, reached) {
    const ALONG = 0.05, WIDTH = 0.0015, CLOSE = 1 / ALONG ** 2, ACROSS = CLOSE * WIDTH ** 2; // metres
    const place = new Map(members.map((v, i) => [v, i])), m = members.length;
    const faces = [...new Set(members.flatMap((v) => around[v]))], corner = faces.map((f) => [0, 1, 2].map((k) => place.get(t[f * 3 + k])));
    const unit = (g) => { const l = Math.hypot(...g); return l > 1e-9 ? g.map((x) => x / l) : [0, 0, 0]; };
    // The direction of the fibres at each vertex, a mean with the neighbours, which also fills the flat ends.
    let way = members.map(() => [0, 0, 0]);
    faces.forEach((f, i) => { const g = unit(slope(f)); for (const v of corner[i]) for (let k = 0; k < 3; k++) way[v][k] += g[k]; });
    for (let pass = 0; pass < 8; pass++)
      way = members.map((v, i) => { const sum = [...way[i]]; for (const w of edges[v].keys()) for (let k = 0; k < 3; k++) sum[k] += way[place.get(w)][k]; return unit(sum); });
    const mass = new Float64Array(m), diagonal = new Float64Array(m);
    const parts = faces.map((f, i) => {
      const s = slopes[f], [a, b, c] = [0, 1, 2].map((k) => t[f * 3 + k]);
      const normal = cross(sub(p, b, a), sub(p, c, a)), size = Math.hypot(...normal) / 2;
      const g = [0, 1, 2].map((k) => way[corner[i][0]][k] + way[corner[i][1]][k] + way[corner[i][2]][k]);
      const off = dot(g, normal) / (dot(normal, normal) || 1), d = unit(g.map((x, k) => x - off * normal[k]));
      corner[i].forEach((v, k) => { mass[v] += size / 3; diagonal[v] += size * (dot(s[k], d) ** 2 + ACROSS * dot(s[k], s[k])); });
      return { s, d, size };
    });
    for (let v = 0; v < m; v++) diagonal[v] += CLOSE * mass[v];
    const apply = (x, y) => {
      for (let v = 0; v < m; v++) y[v] = CLOSE * mass[v] * x[v];
      for (let i = 0; i < parts.length; i++) {
        const { s, d, size } = parts[i], [a, b, c] = corner[i], [xa, xb, xc] = [x[a], x[b], x[c]];
        const gx = s[0][0] * xa + s[1][0] * xb + s[2][0] * xc, gy = s[0][1] * xa + s[1][1] * xb + s[2][1] * xc, gz = s[0][2] * xa + s[1][2] * xb + s[2][2] * xc;
        const along = gx * d[0] + gy * d[1] + gz * d[2];
        const [fx, fy, fz] = [size * (along * d[0] + ACROSS * gx), size * (along * d[1] + ACROSS * gy), size * (along * d[2] + ACROSS * gz)];
        y[a] += s[0][0] * fx + s[0][1] * fy + s[0][2] * fz;
        y[b] += s[1][0] * fx + s[1][1] * fy + s[1][2] * fz;
        y[c] += s[2][0] * fx + s[2][1] * fy + s[2][2] * fz;
      }
    };
    const result = members.map(() => [0, 0, 0]);
    for (let k = 0; k < 3; k++) {
      const x = Float64Array.from(members, (v) => reached.get(v)[k]), r = new Float64Array(m), d = new Float64Array(m), q = new Float64Array(m);
      const goal = x.map((value, v) => CLOSE * mass[v] * value);
      apply(x, r);
      let rz = 0;
      for (let v = 0; v < m; v++) { r[v] = goal[v] - r[v]; d[v] = r[v] / diagonal[v]; rz += r[v] * d[v]; }
      for (let i = 0, start = rz; i < 300 && rz > start * 1e-8 && rz > 1e-30; i++) {
        apply(d, q);
        let dq = 0, next = 0;
        for (let v = 0; v < m; v++) dq += d[v] * q[v];
        const step = rz / dq;
        for (let v = 0; v < m; v++) { x[v] += step * d[v]; r[v] -= step * q[v]; next += (r[v] * r[v]) / diagonal[v]; }
        for (let v = 0; v < m; v++) d[v] = r[v] / diagonal[v] + (next / rz) * d[v];
        rz = next;
      }
      for (let v = 0; v < m; v++) result[v][k] = x[v];
    }
    return result;
  }
  function slope(f) {
    const s = slopes[f];
    return [0, 1, 2].map((i) => field[t[f * 3]] * s[0][i] + field[t[f * 3 + 1]] * s[1][i] + field[t[f * 3 + 2]] * s[2][i]);
  }
  function steepest(v, up) {
    let best = -2, most = 1e-12;
    for (const w of edges[v].keys()) { const s = ((field[w] - field[v]) * up) / Math.hypot(...sub(p, v, w)); if (s > most) [best, most] = [w, s]; }
    return best;
  }
}

/** Length of the line where a triangle crosses a level of the field. */
function crossing(p, t, f, field, level) {
  const ends = [];
  for (let k = 0; k < 3; k++) {
    const [a, b] = [t[f * 3 + k], t[f * 3 + ((k + 1) % 3)]];
    if (field[a] < level === field[b] < level) continue;
    const s = (level - field[a]) / (field[b] - field[a]);
    ends.push([0, 1, 2].map((i) => p[a * 3 + i] + (p[b * 3 + i] - p[a * 3 + i]) * s));
  }
  return ends.length === 2 ? Math.hypot(...ends[0].map((x, i) => x - ends[1][i])) : 0;
}

/** Conjugate gradients for the Laplace equation on the vertices that are not fixed. */
function solve(members, edges, field, fixed) {
  const free = members.filter((v) => !fixed[v]);
  const r = new Map(), d = new Map();
  const diagonal = new Map(free.map((v) => [v, edges[v].values().reduce((a, b) => a + b, 0)]));
  let rz = 0;
  for (const v of free) {
    let s = 0;
    for (const [w, k] of edges[v]) s += k * (field[w] - field[v]);
    r.set(v, s);
    d.set(v, s / diagonal.get(v));
    rz += (s * s) / diagonal.get(v);
  }
  const start = rz, q = new Map();
  for (let i = 0; i < 400 && rz > start * 1e-8 && rz > 1e-18; i++) {
    let dq = 0;
    for (const v of free) {
      let s = diagonal.get(v) * d.get(v);
      for (const [w, k] of edges[v]) s -= k * (d.get(w) ?? 0);
      q.set(v, s);
      dq += s * d.get(v);
    }
    const alpha = rz / dq;
    let next = 0;
    for (const v of free) {
      field[v] += alpha * d.get(v);
      const s = r.get(v) - alpha * q.get(v);
      r.set(v, s);
      next += (s * s) / diagonal.get(v);
    }
    for (const v of free) d.set(v, r.get(v) / diagonal.get(v) + (next / rz) * d.get(v));
    rz = next;
  }
}
