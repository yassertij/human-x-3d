/**
 * Builds public/models/*.glb from the source datasets.
 *   npm run models:build -- <BodyParts3D 4.0 obj dir> <BodyParts3D 3.0 obj dir> <HRA glb dir> <Z-Anatomy fbx dir> [model ...]
 * The female body is the BodyParts3D body reshaped by male-to-female.json, with real female parts from HRA.
 * Every output node is named with its registry id, which is what makes it selectable.
 */
import { readFile, writeFile } from "node:fs/promises";
import { statSync } from "node:fs";
import path from "node:path";
import { Document, NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { meshopt, prune, dedup } from "@gltf-transform/functions";
import { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } from "meshoptimizer";
import { FBXLoader } from "three/addons/loaders/FBXLoader.js";
import { Box3, DoubleSide, FrontSide, Ray, Triangle, Vector3 } from "three";
import { endsOf, fibres, treeOf } from "./fibres.mjs";

/** Largest allowed distance between a simplified surface and its source, in metres. */
const BODY_ERROR = 0.0002;
/** The same for a detailed organ, as a fraction of the organ's size. */
const ORGAN_ERROR = 0.0003;

const [v4Dir, v3Dir, organDir, zDir, ...only] = process.argv.slice(2);
if (!zDir) throw new Error("Usage: build-models.mjs <v4 obj dir> <v3 obj dir> <HRA glb dir> <Z-Anatomy fbx dir> [model ...]");

const MODELS_DIR = path.join(import.meta.dirname, "../public/models");
const readJson = async (p) => JSON.parse(await readFile(new URL(p, import.meta.url), "utf8"));
await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready, MeshoptSimplifier.ready]);
const io = new NodeIO()
  .registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({ "meshopt.decoder": MeshoptDecoder, "meshopt.encoder": MeshoptEncoder });

/** BodyParts3D is in millimetres with z up; the scene is in metres with y up, facing +z. */
const toScene = (x, y, z, scale) => [x * scale, z * scale, -y * scale];

function parseObj(text) {
  const positions = [], normals = [], indices = [];
  for (const line of text.split("\n")) {
    const p = line.trim().split(/\s+/);
    if (p[0] === "v") positions.push(...toScene(+p[1], +p[2], +p[3], 0.001));
    else if (p[0] === "vn") normals.push(...toScene(+p[1], +p[2], +p[3], 1));
    else if (p[0] === "f") {
      const ids = p.slice(1).map((v) => {
        const [vertex, , normal] = v.split("/");
        if (normal && normal !== vertex) throw new Error("OBJ normals are not per-vertex");
        return +vertex - 1;
      });
      for (let i = 2; i < ids.length; i++) indices.push(ids[0], ids[i - 1], ids[i]);
    }
  }
  if (!indices.length || normals.length !== positions.length) throw new Error("Unexpected OBJ layout");
  return { positions, normals, indices };
}

/** Moves a version 3.0 part into the 4.0 body. The fit is close to rigid, so normals are kept as they are. */
function applyFit(part, m) {
  for (let i = 0; i < part.positions.length; i += 3) {
    const v = [part.positions[i], part.positions[i + 1], part.positions[i + 2], 1];
    for (let c = 0; c < 3; c++) part.positions[i + c] = v.reduce((sum, x, r) => sum + x * m[r][c], 0);
  }
  return part;
}

/** World-space triangles of one node of a source GLB. */
function readNode(node) {
  const m = node.getWorldMatrix();
  const flip = m[0] * (m[5] * m[10] - m[9] * m[6]) - m[4] * (m[1] * m[10] - m[9] * m[2]) + m[8] * (m[1] * m[6] - m[5] * m[2]) < 0;
  const move = ([x, y, z], w) => [0, 1, 2].map((r) => m[r] * x + m[4 + r] * y + m[8 + r] * z + m[12 + r] * w);
  return node.getMesh().listPrimitives().map((primitive) => {
    const [p, n, index] = [primitive.getAttribute("POSITION"), primitive.getAttribute("NORMAL"), primitive.getIndices()];
    const positions = [], normals = [], indices = [];
    for (let i = 0; i < p.getCount(); i++) {
      positions.push(...move(p.getElement(i, []), 1));
      normals.push(...move(n.getElement(i, []), 0));
    }
    const count = index ? index.getCount() : p.getCount();
    const at = (i) => (index ? index.getScalar(i) : i);
    for (let i = 0; i < count; i += 3) indices.push(at(i), at(i + (flip ? 2 : 1)), at(i + (flip ? 1 : 2)));
    return { positions, normals, indices };
  });
}

/** Joins parts, merges vertices that share a position, then simplifies within `error` metres. */
function toMesh(parts, error) {
  const seen = new Map(), positions = [], normals = [], indices = [];
  for (const part of parts) {
    const remap = [];
    for (let i = 0; i < part.positions.length; i += 3) {
      const p = part.positions.slice(i, i + 3);
      const key = p.map((x) => Math.round(x * 1e7)).join();
      let to = seen.get(key);
      if (to === undefined) {
        seen.set(key, (to = positions.length / 3));
        positions.push(...p);
        normals.push(0, 0, 0);
      }
      for (let c = 0; c < 3; c++) normals[to * 3 + c] += part.normals[i + c];
      remap.push(to);
    }
    for (let i = 0; i < part.indices.length; i += 3) {
      const [a, b, c] = [0, 1, 2].map((k) => remap[part.indices[i + k]]);
      if (a !== b && b !== c && a !== c) indices.push(a, b, c);
    }
  }
  for (let i = 0; i < normals.length; i += 3) {
    const length = Math.hypot(normals[i], normals[i + 1], normals[i + 2]) || 1;
    for (let c = 0; c < 3; c++) normals[i + c] /= length;
  }
  const source = new Float32Array(positions);
  let [out] = MeshoptSimplifier.simplify(new Uint32Array(indices), source, 3, 0, error, ["ErrorAbsolute"]);
  if (!out.length) out = new Uint32Array(indices); // thinner than the error: keep the source
  const [remap, count] = MeshoptSimplifier.compactMesh(out); // also rewrites `out`
  const pick = (src) => {
    const dst = new Float32Array(count * 3);
    remap.forEach((to, from) => to !== 0xffffffff && dst.set(src.slice(from * 3, from * 3 + 3), to * 3));
    return dst;
  };
  return { positions: pick(source), normals: pick(normals), indices: out };
}

/** `meshes` yields [registry id, mesh]. */
async function write(name, expectedIds, meshes) {
  const doc = new Document();
  const buffer = doc.createBuffer();
  const scene = doc.createScene(name);
  const accessor = (type, array) => doc.createAccessor().setType(type).setArray(array).setBuffer(buffer);
  for await (const [id, mesh] of meshes) {
    const primitive = doc.createPrimitive()
      .setAttribute("POSITION", accessor("VEC3", mesh.positions))
      .setAttribute("NORMAL", accessor("VEC3", mesh.normals))
      .setIndices(accessor("SCALAR", mesh.indices));
    if (mesh.fibres) primitive.setAttribute("_FIBRE", accessor("VEC4", mesh.fibres));
    scene.addChild(doc.createNode(id).setMesh(doc.createMesh(id).addPrimitive(primitive)));
  }
  await doc.transform(dedup(), prune(), meshopt({ encoder: MeshoptEncoder, level: "medium" }));
  const nodes = new Set(doc.getRoot().listNodes().filter((n) => n.getMesh()).map((n) => n.getName()));
  const missing = expectedIds.filter((id) => !nodes.has(id));
  if (missing.length || nodes.size !== expectedIds.length) throw new Error(`${name}: node/registry mismatch ${missing}`);
  const out = path.join(MODELS_DIR, `${name}.glb`);
  await io.write(out, doc);
  const triangles = doc.getRoot().listMeshes()
    .reduce((n, m) => n + m.listPrimitives().reduce((k, p) => k + p.getIndices().getCount() / 3, 0), 0);
  console.log(`${name}: ${nodes.size} structures, ${triangles} triangles, ${(statSync(out).size / 1e6).toFixed(1)} MB`);
}

/** The meshes of a Z-Anatomy file by name. They are in centimetres, y up, facing +z. */
const fbxFiles = {};
const zNodes = (name) => (fbxFiles[name] ??= (async () => {
  globalThis.window ??= globalThis; // FBXLoader asks for it, only to read textures
  const nodes = new Map();
  const root = new FBXLoader().parse((await readFile(path.join(zDir, `${name}.fbx`))).buffer, "");
  root.updateMatrixWorld(true);
  root.traverse((node) => node.isMesh && nodes.set(node.name, () => {
    const g = node.geometry.clone().applyMatrix4(node.matrixWorld); // both sides share one geometry
    const mirrored = node.matrixWorld.determinant() < 0;
    return {
      positions: Array.from(g.attributes.position.array, (x) => x * 0.01), normals: Array.from(g.attributes.normal.array),
      indices: Array.from({ length: g.attributes.position.count }, (_, i) => (mirrored ? i + [0, 1, -1][i % 3] : i)),
    };
  }));
  return nodes;
})());
/** A Z-Anatomy part moved into the 4.0 body, by a spline fitted on the bones that both have. */
async function zMesh({ z, nodes }) {
  const file = await zNodes(z);
  const missing = nodes.filter((n) => !file.has(n));
  if (missing.length) throw new Error(`${z} has no mesh named ${missing}`);
  return reshape(toMesh(nodes.map((n) => file.get(n)()), BODY_ERROR), await readJson("./z-to-v4.json"));
}

const bodyRows = await readJson("../src/data/body-structures.json");
const fits = await readJson("./v3-to-v4.json");
const once = (make) => {
  const made = new Map();
  return (row) => made.get(row) ?? (made.set(row, make(row)), made.get(row));
};
/** A part of the man's body. Both bodies start from it, so it is copied. */
const bodyMesh = async (row) => structuredClone(await bodyPart(row));
const boneTree = once(async (row) => treeOf(await bodyMesh(row)));
const FIBROUS = /ligament|membrane|labrum/i;
/** The two deep layers of the abdominal wall come from another atlas and stand out in places. This puts them back under the outer layer. */
const DEEP_WALL = [[/internal oblique/i, 0.001], [/transversus abdominis/i, 0.003]];
function tuck(mesh, covers, depth) {
  const ray = new Ray();
  for (let i = 0; i < mesh.positions.length; i += 3) {
    ray.origin.fromArray(mesh.positions, i);
    ray.direction.set(-ray.origin.x, 0, -0.02 - ray.origin.z).normalize(); // towards the middle of the trunk
    const out = Math.max(...covers.map((tree) => tree.raycastFirst(ray, DoubleSide, 0, 0.03)?.distance ?? 0));
    if (out) ray.at(out + depth, ray.origin).toArray(mesh.positions, i);
  }
  return shade(mesh);
}
const bodyPart = once(async (row) => {
  const mesh = await sourceMesh(row);
  const deep = DEEP_WALL.find(([wall]) => wall.test(row.name));
  if (deep) tuck(mesh, await Promise.all(bodyRows.filter((r) => /external oblique|linea alba|rectus abdominis/i.test(r.name)).map(boneTree)), deep[1]);
  if (row.system === "muscular" || (row.system === "skeletal" && FIBROUS.test(row.name))) {
    const other = /\bleft\b/i.test(row.name) ? /\bright\b/i : /\bright\b/i.test(row.name) ? /\bleft\b/i : /^$/;
    const ends = await Promise.all([0, 1].map((k) => {
      const bones = endsOf(row.name)[k];
      return bones ? Promise.all(bodyRows.filter((r) => r !== row && bones.test(r.name) && !other.test(r.name)).map(boneTree)) : [];
    }));
    mesh.fibres = fibres(row.name, mesh, ends);
  }
  return mesh;
});
async function sourceMesh(row) {
  if (row.z) return zMesh(row);
  const parts = await Promise.all(row.files.map(async (file) =>
    parseObj(await readFile(path.join(row.fit ? v3Dir : v4Dir, `${file}.obj`), "utf8"))));
  if (row.fit) parts.forEach((part) => applyFit(part, fits[row.fit]));
  const mesh = toMesh(parts, BODY_ERROR);
  return row.above || row.below ? cutAt(mesh, row.above ?? row.below, row.above ? 1 : -1) : mesh;
}
/** BodyParts3D has the sacrum and the coccyx in one piece. This keeps what is above (or below) a height, and closes the cut. */
function cutAt({ positions, indices }, height, side) {
  const p = [...positions], kept = [], rim = [], made = new Map();
  const keep = (i) => (p[i * 3 + 1] - height) * side >= 0;
  const cross = (a, b) => {
    const key = [Math.min(a, b), Math.max(a, b)].join();
    if (!made.has(key)) {
      const t = (height - p[a * 3 + 1]) / (p[b * 3 + 1] - p[a * 3 + 1]);
      made.set(key, p.length / 3);
      p.push(...[0, 1, 2].map((k) => p[a * 3 + k] + t * (p[b * 3 + k] - p[a * 3 + k])));
    }
    return made.get(key);
  };
  for (let i = 0; i < indices.length; i += 3) {
    const corners = [...indices.slice(i, i + 3)], out = [], edge = {};
    corners.forEach((a, k) => {
      const b = corners[(k + 1) % 3];
      if (keep(a)) out.push(a);
      if (keep(a) !== keep(b)) out.push((edge[keep(a) ? "leave" : "enter"] = cross(a, b)));
    });
    for (let k = 2; k < out.length; k++) kept.push(out[0], out[k - 1], out[k]);
    if (edge.leave !== undefined) rim.push([edge.enter, edge.leave]);
  }
  const middle = p.length / 3, points = [...made.values()];
  p.push(...[0, 1, 2].map((k) => points.reduce((sum, i) => sum + p[i * 3 + k], 0) / points.length));
  for (const [a, b] of rim) kept.push(middle, a, b); // the cut is almost round, so a fan closes it
  return shade(toMesh([{ positions: p, normals: p.map(() => 0), indices: kept }], BODY_ERROR));
}

/**
 * The female colon and liver reach up to 30 mm further forward than the reshaped abdominal wall, and the skin is
 * 45 to 80 mm in front of it. This moves the wall up to 38 mm forward, less towards its edges and none at the back.
 */
const ABDOMINAL_WALL = /rectus abdominis|linea alba|(ex|in)ternal oblique|transversus abdominis|pyramidalis/i;
const bulge = (x, y, z) =>
  0.038 * Math.exp(-((x / 0.1) ** 2) - ((y - 0.21) / 0.09) ** 2) * Math.min(1, Math.max(0, (z + 0.09) / 0.07));

/** Reshapes a mesh with a thin-plate spline: p -> affine(p) + sum of |p - point| * weight. */
function reshape(mesh, { points, weights }, isAbdominalWall) {
  const p = mesh.positions, n = points.length;
  for (let i = 0; i < p.length; i += 3) {
    const [x, y, z] = [p[i], p[i + 1], p[i + 2]];
    const [c, cx, cy, cz] = weights.slice(n);
    const out = [0, 1, 2].map((k) => c[k] + cx[k] * x + cy[k] * y + cz[k] * z);
    for (let j = 0; j < n; j++) {
      const r = Math.hypot(x - points[j][0], y - points[j][1], z - points[j][2]), w = weights[j];
      out[0] += r * w[0]; out[1] += r * w[1]; out[2] += r * w[2];
    }
    if (isAbdominalWall) out[2] += bulge(...out);
    p.set(out, i);
  }
  return shade(mesh);
}
/** Takes the normals of a surface that has moved again from its triangles. */
function shade(mesh) {
  const p = mesh.positions, normals = mesh.normals.fill(0), t = mesh.indices;
  for (let i = 0; i < t.length; i += 3) {
    const [a, b, c] = [t[i] * 3, t[i + 1] * 3, t[i + 2] * 3];
    const [ux, uy, uz, vx, vy, vz] = [p[b] - p[a], p[b + 1] - p[a + 1], p[b + 2] - p[a + 2], p[c] - p[a], p[c + 1] - p[a + 1], p[c + 2] - p[a + 2]];
    const face = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
    for (const v of [a, b, c]) for (let k = 0; k < 3; k++) normals[v + k] += face[k];
  }
  for (let i = 0; i < normals.length; i += 3) {
    const length = Math.hypot(normals[i], normals[i + 1], normals[i + 2]) || 1;
    for (let k = 0; k < 3; k++) normals[i + k] /= length;
  }
  return mesh;
}

/** Centre of a surface and the triangular root of its spread, from its longest direction to its shortest: a disk is thin in y. */
const DISK = [0, 2, 1];
function spread({ positions, indices }, order = DISK) {
  const sum = [0, 0, 0], both = [[0, 0, 0], [0, 0, 0], [0, 0, 0]], root = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
  let area = 0;
  for (let i = 0; i < indices.length; i += 3) {
    const [a, b, c] = [0, 1, 2].map((k) => order.map((o) => positions[indices[i + k] * 3 + o]));
    const [u, v] = [b, c].map((p) => p.map((x, k) => x - a[k])), middle = a.map((x, k) => (x + b[k] + c[k]) / 3);
    const w = Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]);
    area += w;
    for (let r = 0; r < 3; r++) {
      sum[r] += w * middle[r];
      for (let q = 0; q <= r; q++) both[r][q] += w * middle[r] * middle[q];
    }
  }
  const mean = sum.map((x) => x / area);
  for (let r = 0; r < 3; r++) for (let q = 0; q <= r; q++) {
    let s = both[r][q] / area - mean[r] * mean[q];
    for (let k = 0; k < q; k++) s -= root[r][k] * root[q][k];
    root[r][q] = r === q ? Math.sqrt(s) : s / root[q][q];
  }
  return { mean, root };
}
/** The woman's disks are her own but their soft centres are the man's: puts one in her disk where it sits in his. */
function intoDisk(mesh, from, to, order = DISK) {
  const p = mesh.positions, u = [0, 0, 0];
  for (let i = 0; i < p.length; i += 3) {
    for (let r = 0; r < 3; r++) {
      u[r] = p[i + order[r]] - from.mean[r];
      for (let q = 0; q < r; q++) u[r] -= from.root[r][q] * u[q];
      u[r] /= from.root[r][r];
    }
    for (let r = 0; r < 3; r++) p[i + order[r]] = to.mean[r] + to.root[r].reduce((s, x, q) => s + x * u[q], 0);
  }
  return shade(mesh);
}

async function buildBody() {
  await write("body", bodyRows.map((r) => r.id), (async function* () {
    for (const row of bodyRows) yield [row.id, await bodyMesh(row)];
  })());
}

async function buildFemaleBody() {
  const { maleOnly, structures } = await readJson("../src/data/female-structures.json");
  const replaced = new Set([...maleOnly, ...structures.map((r) => r.id.slice(2))]);
  const rows = bodyRows.filter((r) => !replaced.has(r.id));
  const isNucleus = (row) => /^nucleus pulposus/i.test(row.name), disks = new Map();
  const { inner, outer } = await readJson("./male-to-female.json"); // organs and vessels move with the organs, vessels of the legs with the muscles
  const onOrgans = new Set(["cardiovascular", "digestive", "respiratory", "urinary", "endocrine", "lymphatic"]);
  await write("femaleBody", [...rows.map((r) => `F_${r.id}`), ...structures.map((r) => r.id)], (async function* () {
    for (const row of rows) if (!isNucleus(row)) yield [`F_${row.id}`, reshape(await bodyMesh(row), onOrgans.has(row.system) && row.region !== "lower limb" ? inner : outer, ABDOMINAL_WALL.test(row.name))];
    for (const [source, parts] of Map.groupBy(structures, (r) => r.source)) {
      const nodes = await sourceNodes([source]);
      for (const { id, sourceNodes: names } of parts) {
        const mesh = toMesh(names.flatMap((name) => nodes.get(name)()), BODY_ERROR);
        disks.set(id, mesh);
        yield [id, mesh];
      }
    }
    const his = await Promise.all(bodyRows.filter((r) => /^intervertebral disk/i.test(r.name)).map(async (r) => [r.id, spread(await bodyMesh(r))]));
    for (const row of rows.filter(isNucleus)) {
      const mesh = await bodyMesh(row), { mean } = spread(mesh), far = ([, s]) => Math.hypot(...s.mean.map((x, k) => x - mean[k]));
      const [id, disk] = his.reduce((a, b) => (far(b) < far(a) ? b : a));
      yield [`F_${row.id}`, intoDisk(mesh, disk, spread(disks.get(`F_${id}`)))];
    }
  })());
}

/** The meshes of source GLBs by node name, read only when asked for. */
async function sourceNodes(sources) {
  const nodes = new Map();
  for (const source of sources)
    for (const node of (await io.read(path.join(organDir, `${source}.glb`))).getRoot().listNodes())
      if (node.getMesh()) nodes.set(node.getName(), () => readNode(node));
  return nodes;
}

const NOT_BONE = /ligament|membrane|labrum|dis[ck]\b|nucleus|menisc|capsule|retinaculum|fat pad|zona|oblique cord|bursa|tooth/i;
/** Height of a patch above the bone, and largest distance between a simplified patch and its source, in metres. */
const PATCH_LIFT = 0.0005, PATCH_ERROR = 0.00005;
/**
 * What Z-Anatomy draws on the bones, put on the finished bones of both bodies: muscle attachments as thin patches, and
 * landmarks as points. The woman's come from the man's: they follow his bones where hers are his reshaped, and are
 * stretched from his bone to hers where hers are real.
 */
async function buildOnBones() {
  const { maleOnly, structures } = await readJson("../src/data/female-structures.json");
  const real = new Set(structures.map((r) => r.id));
  const womanRows = [...bodyRows.filter((r) => !maleOnly.includes(r.id)).map((r) => ({ ...r, id: `F_${r.id}` })), ...structures];
  const at = new Vector3(), triangle = new Triangle(), normal = new Vector3(), weights = new Vector3(), way = new Vector3(), ray = new Ray();
  const faceAt = (p, indices, i) => [triangle.a, triangle.b, triangle.c].forEach((corner, k) => corner.fromArray(p, indices[i + k] * 3));
  /** 40 directions spread evenly over a sphere. */
  const AROUND = Array.from({ length: 40 }, (_, i) => new Vector3().setFromSphericalCoords(1, Math.acos(1 - (2 * i + 1) / 40), i * 2.399963));
  /** A bone without the walls of the cavities inside it, which some files draw: a patch must not stick to them. */
  const outside = (mesh) => {
    const tree = treeOf(mesh), seen = [];
    for (let i = 0; i < mesh.indices.length; i += 3) {
      faceAt(mesh.positions, mesh.indices, i);
      triangle.getNormal(normal);
      triangle.getMidpoint(ray.origin).addScaledVector(normal, 0.0001);
      if (AROUND.some((d) => d.dot(normal) > 0.05 && !tree.raycastFirst(Object.assign(ray, { direction: d }), DoubleSide))) seen.push(...mesh.indices.subarray(i, i + 3));
    }
    return { ...mesh, indices: new Uint32Array(seen) };
  };
  const readBones = async (body, rows) => {
    const byId = new Map(rows.map((r) => [r.id, r])), bones = new Map();
    for (const node of (await io.read(path.join(MODELS_DIR, `${body}.glb`))).getRoot().listNodes()) {
      const row = byId.get(node.getName());
      if (!row || !((row.system === "skeletal" && !NOT_BONE.test(row.name)) || /(thyroid|cricoid) cartilage/i.test(row.name))) continue;
      const { positions, normals, indices } = readNode(node)[0];
      const mesh = outside({ positions: new Float32Array(positions), normals, indices: new Uint32Array(indices) }), tree = treeOf(mesh);
      bones.set(row.id, { id: row.id, name: row.name, mesh, tree, box: tree.getBoundingBox(new Box3()) });
    }
    return bones;
  };
  const his = await readBones("body", bodyRows), hers = await readBones("femaleBody", womanRows);
  const nearest = ({ tree }, p, i) => tree.closestPointToPoint(at.fromArray(p, i));
  const cornersOf = ({ tree }, face) => [0, 1, 2].map((k) => tree.geometry.index.getX(face * 3 + k));
  const faceOf = (bone, face) => triangle.setFromAttributeAndIndices(bone.tree.geometry.attributes.position, ...cornersOf(bone, face));
  /** The closest point of a bone that faces `way`, up to `reach` metres away: on a thin bone, the closest of all may be on the other side. */
  const facing = (bone, p, i, way, reach = 0.005) => {
    const found = nearest(bone, p, i);
    if (faceOf(bone, found.faceIndex).getNormal(normal).dot(way) > 0) return found;
    ray.origin.fromArray(p, i).addScaledVector(way, reach);
    ray.direction = way.clone().negate();
    const off = ({ distance }) => Math.abs(distance - reach);
    return bone.tree.raycast(ray, FrontSide).filter((hit) => off(hit) < reach).sort((a, b) => off(a) - off(b))[0] ?? found;
  };
  /** The man's bone closest to a point, among those whose name holds `name`. Beyond `reach` metres there is none. */
  const boneAt = (p, reach, name = "") => {
    let best;
    for (const bone of his.values()) {
      if (!bone.name.includes(name) || bone.box.distanceToPoint(at.fromArray(p)) > (best?.distance ?? reach)) continue;
      const { distance } = nearest(bone, p, 0);
      if (distance <= (best?.distance ?? reach)) best = { bone, distance };
    }
    return best;
  };
  /**
   * The file draws patches as thin shells: this keeps the face turned away from the bone. On a thin bone the closest
   * surface may be the other side, so each triangle goes by its neighbours within 4 cm that are turned the same way.
   */
  const outerFace = ({ positions, normals, indices }, bone) => {
    const tiles = Array.from({ length: indices.length / 3 }, (_, i) => {
      faceAt(positions, indices, i * 3);
      const turned = triangle.getNormal(new Vector3()), middle = triangle.getMidpoint(new Vector3()), area = triangle.getArea();
      return { turned, middle, vote: area * faceOf(bone, nearest(bone, middle.toArray(), 0).faceIndex).getNormal(normal).dot(turned) };
    });
    const outer = tiles.map(({ turned, middle }) => tiles.reduce((sum, other) => {
      const near = turned.dot(other.turned) > 0.7 && at.copy(other.middle).sub(middle).lengthSq() < 0.04 ** 2 && Math.abs(at.dot(turned)) < 0.005;
      return near ? sum + other.vote : sum;
    }, 0) > 0);
    return shade({ positions, normals, indices: indices.filter((_, i) => outer[Math.floor(i / 3)]) });
  };
  /** Puts a patch on a bone and shades it like the bone. */
  const lay = (mesh, bone, reach) => {
    const p = mesh.positions, faces = [];
    for (let i = 0; i < p.length; i += 3) {
      const { point, faceIndex } = facing(bone, p, i, way.fromArray(mesh.normals, i), reach);
      faceOf(bone, faceIndex).getBarycoord(point, weights);
      normal.set(0, 0, 0);
      cornersOf(bone, faceIndex).forEach((v, k) => normal.addScaledVector(at.fromArray(bone.mesh.normals, v * 3), weights.getComponent(k)));
      point.addScaledVector(normal.normalize(), PATCH_LIFT).toArray(p, i);
      normal.toArray(mesh.normals, i);
    }
    for (let i = 0; i < mesh.indices.length; i += 3) {
      const [a, b, c] = mesh.indices.subarray(i, i + 3);
      faceAt(p, mesh.indices, i);
      faces.push(...(triangle.getNormal(normal).dot(at.fromArray(mesh.normals, a * 3)) < 0 ? [a, c, b] : [a, b, c]));
    }
    return { ...mesh, indices: new Uint32Array(faces) };
  };
  const { outer } = await readJson("./male-to-female.json");
  /** From the man's bone to the woman's. The longest direction of the bone leads. */
  const stretch = once((id) => {
    const from = his.get(id), size = from.box.getSize(new Vector3()).toArray();
    const order = [0, 1, 2].sort((a, b) => size[b] - size[a]);
    return [spread(from.mesh, order), spread(hers.get(`F_${id}`).mesh, order), order];
  });
  /** The mean of what the points around `p` do, the closest first. */
  const blend = (p, points, moves, width) => {
    const mean = new Vector3();
    let total = 1e-9;
    points.forEach((q, j) => {
      const weight = moves[j] ? Math.exp(-p.distanceToSquared(q) / (2 * width ** 2)) : 0;
      if (weight) mean.addScaledVector(moves[j], weight);
      total += weight;
    });
    return mean.divideScalar(total);
  };
  /**
   * How far his bone, once stretched, still is from hers: each point heads for the surface on its own side, and
   * neighbours move together, over shorter and shorter distances.
   */
  const settle = once((id) => {
    const bone = hers.get(`F_${id}`), { positions, normals } = intoDisk(structuredClone(his.get(id).mesh), ...stretch(id));
    const from = [], ways = [], each = 3 * Math.ceil(positions.length / 9000);
    for (let i = 0; i < positions.length; i += each) if (normals[i] || normals[i + 1] || normals[i + 2]) {
      from.push(new Vector3().fromArray(positions, i));
      ways.push(new Vector3().fromArray(normals, i));
    }
    let to = from.map((p) => p.clone());
    for (const width of [0.03, 0.02, 0.015, 0.01, 0.008, 0.006, 0.005, 0.004]) {
      const moves = to.map((p, j) => {
        const { point, faceIndex } = facing(bone, p.toArray(), 0, ways[j], 0.02);
        return faceOf(bone, faceIndex).getNormal(normal).dot(ways[j]) > 0 && point.clone().sub(p);
      });
      to = to.map((p) => blend(p, to, moves, width).add(p));
    }
    const left = to.map((p) => nearest(bone, p.toArray(), 0).distance).sort((a, b) => a - b);
    console.log(`  ${id} settles ${(left[Math.floor(left.length / 2)] * 1000).toFixed(1)} mm from hers, ${(left[Math.floor(left.length * 0.95)] * 1000).toFixed(1)} mm at worst for 95%`);
    return [from, to.map((p, j) => p.sub(from[j]))];
  });
  const follow = (mesh, [points, moves]) => {
    const p = new Vector3();
    for (let i = 0; i < mesh.positions.length; i += 3) p.fromArray(mesh.positions, i).add(blend(p, points, moves, 0.004)).toArray(mesh.positions, i);
    return shade(mesh);
  };
  const herBone = (id) => hers.get(`F_${id}`) ?? hers.get("F_SKE_BODY_OF_STERNUM"); // her xiphoid process is part of it
  const toHers = (mesh, id) => (real.has(`F_${id}`) ? follow(intoDisk(mesh, ...stretch(id)), settle(id)) : reshape(mesh, outer));

  const join = (meshes, error) => toMesh(meshes.map((m) => ({ positions: Array.from(m.positions), normals: Array.from(m.normals), indices: Array.from(m.indices) })), error);

  const nodes = await zNodes("SkeletalSystem100"), toBody = await readJson("./z-to-v4.json");
  const mirror = ({ positions, normals, indices }) => ({
    positions: positions.map((x, i) => (i % 3 ? x : -x)), normals: normals.map((x, i) => (i % 3 ? x : -x)),
    indices: indices.map((_, i) => indices[i + [0, 1, -1][i % 3]]),
  });
  /**
   * A patch cut into one piece per bone, without what lies on a membrane or on a cartilage that the model lacks.
   * The file has some patches on one side only, a few of them on the right under a left name: where they are decides,
   * and the other side is always the mirror image.
   */
  const patch = once((key) => {
    const [name, right] = key.split("|"), mesh = nodes.get(name)(), pieces = new Map();
    const isRight = mesh.positions.reduce((sum, x, i) => (i % 3 ? sum : sum + x), 0) < 0;
    const { positions, normals, indices } = reshape(toMesh([isRight === Boolean(right) ? mesh : mirror(mesh)], 1e-6), toBody);
    for (let i = 0; i < indices.length; i += 3) {
      const corners = [...indices.subarray(i, i + 3)];
      const found = boneAt([0, 1, 2].map((k) => corners.reduce((sum, v) => sum + positions[v * 3 + k], 0) / 3), 0.005);
      if (found) pieces.set(found.bone, [...(pieces.get(found.bone) ?? []), ...corners]);
    }
    if (!pieces.size) console.log(`  ${name} touches no bone`);
    return [...pieces].map(([bone, own]) => ({ id: bone.id, mesh: lay(outerFace(join([{ positions, normals, indices: own }], 1e-6), bone), bone) }));
  });
  const attachments = await readJson("../src/data/muscle-attachments.json");
  const pieces = bodyRows.filter((r) => r.system === "muscular").flatMap(({ id, name }) => {
    const sides = /\bleft\b/i.test(name) ? [""] : /\bright\b/i.test(name) ? ["right"] : ["", "right"];
    return Object.entries(attachments[name.toLowerCase().replace(/\b(left|right) /, "")] ?? {})
      .flatMap(([end, names]) => names.flatMap((n) => sides.flatMap((side) => patch(`${n}|${side}`))).map(({ id: bone, mesh }) => ({ id, end, bone, mesh })));
  });
  /** One mesh for each end of a muscle on each bone, so the app can show the attachments of the bones on screen. */
  const save = (name, pieces) => {
    const nodes = [...Map.groupBy(pieces, ({ id, end, bone }) => `${id}__${end}__${bone}`)]
      .map(([node, own]) => [node, join(own.map((piece) => piece.mesh), PATCH_ERROR)]).filter(([, mesh]) => mesh.indices.length); // some are only a sliver
    return write(name, nodes.map(([node]) => node), nodes);
  };
  await save("attachments", pieces);
  await save("femaleAttachments", pieces.filter(({ id }) => !maleOnly.includes(id)).map(({ id, end, bone, mesh }) =>
    ({ id: `F_${id}`, end, bone: herBone(bone).id, mesh: lay(toHers(structuredClone(mesh), bone), herBone(bone), real.has(`F_${bone}`) ? 0.012 : undefined) })));

  const points = {};
  const add = (bone, names, { point }) => (points[bone.id] ??= []).push([...names, ...point.toArray().map((x) => +x.toFixed(4))]);
  for (const [on, landmarks] of Object.entries(await readJson("./landmark-names.json"))) for (const [name, en, fr] of landmarks) {
    const ends = nodes.get(`${name}i`) ?? nodes.get(`${name}j`); // a thin line from the bone to its label
    let first;
    for (const right of [false, true]) {
      const { positions: p } = reshape({ positions: new Float32Array((right ? mirror(ends()) : ends()).positions), normals: [], indices: [] }, toBody);
      const { bone, distance, end } = Array.from({ length: p.length / 3 }, (_, i) => p.slice(i * 3, i * 3 + 3))
        .map((end) => ({ ...boneAt(end, 1, on), end })).reduce((a, b) => (b.distance < a.distance ? b : a));
      if (bone === first) continue; // both sides of one bone: one name is enough
      first ??= bone;
      if (distance > 0.004) console.log(`  ${name} is ${(distance * 1000).toFixed(1)} mm from ${bone.id}`);
      const found = nearest(bone, end, 0), hers = herBone(bone.id);
      add(bone, [en, fr], found);
      faceOf(bone, found.faceIndex).getNormal(way);
      add(hers, [en, fr], facing(hers, toHers({ positions: end.slice(), normals: [], indices: [] }, bone.id).positions, 0, way));
    }
  }
  const lines = Object.entries(points).map(([id, list]) => `  ${JSON.stringify(id)}: ${JSON.stringify(list)}`);
  await writeFile(new URL("../src/data/landmarks.json", import.meta.url), `{\n${lines.join(",\n")}\n}\n`);
}

async function buildOrgan(model, rows) {
  const nodes = await sourceNodes(new Set(rows.map((r) => r.source)));
  const parts = rows.map((row) => {
    if (!nodes.has(row.sourceNode)) throw new Error(`${row.source} has no mesh named ${row.sourceNode}`);
    return [row.id, nodes.get(row.sourceNode)()];
  });
  const size = [0, 1, 2].map((axis) => {
    let [min, max] = [Infinity, -Infinity];
    for (const [, primitives] of parts) for (const { positions } of primitives)
      for (let i = axis; i < positions.length; i += 3) { min = Math.min(min, positions[i]); max = Math.max(max, positions[i]); }
    return max - min;
  });
  await write(model, rows.map((r) => r.id), parts.map(([id, p]) => [id, toMesh(p, Math.max(...size) * ORGAN_ERROR)]));
}

const organs = Map.groupBy(await readJson("../src/data/organ-structures.json"), (row) => row.model);
const wanted = (model) => !only.length || only.includes(model);
if (wanted("body")) await buildBody();
if (wanted("femaleBody")) await buildFemaleBody();
for (const [model, rows] of organs) if (wanted(model)) await buildOrgan(model, rows);
if (wanted("attachments")) await buildOnBones();
