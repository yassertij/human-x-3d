import { Box3, BufferAttribute, MathUtils, Matrix4, Triangle, Vector3, type Mesh, type MeshStandardMaterial } from "three";
import { FANS, TENDONS } from "@/data/muscle-ends";
import { lookOf } from "@/data/tissues";
import { isBone, movementOf, roleIn, type Playing } from "./movement";
import { carries, jointsOf, rigidAt, SHEATHED, type Joint } from "./pose";
import { getStructure, sideOf, withoutSide, type Sex } from "./registry";
import { fleshOf, MOMENTS, type Flesh, type Hold } from "./soft-body";
import { between } from "./tissue-material";
import type { AnatomicalStructure } from "./types";

const UP = new Vector3(0, 1, 0);
/** Meshes that shorten as one muscle: the calf and its tendon. */
const JOINED = /gastrocnemius|soleus|calcaneal tendon/i;
/** The layers of the belly's wall are one sheet when it folds. Its fibres cross, so that even its tendons can shorten. */
const BELLY = /rectus abdominis|linea alba|abdominal oblique|(internal|external) oblique|transversus abdominis/i;

/** The part of the skeleton a bone belongs to: the trunk, or a limb and how far along it. */
function segmentOf(bone: AnatomicalStructure) {
  const side = sideOf(bone.name), name = bone.name.toLowerCase();
  if (!side || !bone.region.endsWith("limb")) return { limb: "", rank: 0 };
  const names = bone.region === "upper limb" ? [/clavicle|scapula/, /humerus/, /radius|ulna/] : [/femur|patella/, /tibia|fibula/];
  const rank = names.findIndex((r) => r.test(name));
  return { limb: side + bone.region, rank: rank < 0 ? names.length : rank };
}

/** The vertices of a mesh in metres. */
export function placesOf(mesh: Mesh) {
  const { position } = mesh.geometry.attributes, p = new Float32Array(position.count * 3), v = new Vector3();
  for (let i = 0; i < position.count; i++) v.fromBufferAttribute(position, i).applyMatrix4(mesh.matrixWorld).toArray(p, i * 3);
  return p;
}

type Bone = Hold & { mesh: Mesh; structure: AnatomicalStructure; box: Box3; limb: string; rank: number };
function boneOf(mesh: Mesh, structure: AnatomicalStructure, joints: Joint[]): Bone {
  const box = new Box3().setFromObject(mesh), inverse = new Matrix4().copy(mesh.matrixWorld).invert(), scale = mesh.matrixWorld.getMaxScaleOnAxis(), local = new Vector3();
  const corners = [0, 1, 2].map(() => new Vector3()), ways = [0, 1, 2].map(() => new Vector3()), { position, normal } = mesh.geometry.attributes;
  return {
    mesh, structure, box, ...segmentOf(structure), along: joints.map((joint) => carries(joint, structure)), sheath: SHEATHED.test(structure.name.toLowerCase()),
    nearest(p, limit, at, out) {
      if (box.distanceToPoint(p) >= limit) return Infinity;
      const hit = mesh.geometry.boundsTree!.closestPointToPoint(local.copy(p).applyMatrix4(inverse), undefined, 0, limit / scale);
      if (!hit) return Infinity;
      if (out) {
        // The mean of the normals around the point: on a sharp edge, that of one face could point the wrong way.
        const index = mesh.geometry.index!;
        for (let k = 0; k < 3; k++) { const v = index.getX(hit.faceIndex * 3 + k); corners[k].fromBufferAttribute(position, v); ways[k].fromBufferAttribute(normal, v); }
        Triangle.getInterpolation(hit.point, corners[0], corners[1], corners[2], ways[0], ways[1], ways[2], out)?.transformDirection(mesh.matrixWorld);
      }
      at.copy(hit.point).applyMatrix4(mesh.matrixWorld);
      return hit.distance * scale;
    },
  };
}

/** The bones that can carry a muscle: those of the trunk or of the limb it touches, and the ones in between. */
function around(p: Float32Array, bones: Bone[]) {
  const box = new Box3().setFromArray(p).expandByScalar(0.006), point = new Vector3(), at = new Vector3(), ranks = new Map<string, number[]>();
  const step = 3 * Math.max(1, Math.floor(p.length / 3 / 300));
  for (const bone of bones) {
    if (ranks.get(bone.limb)?.includes(bone.rank) || !box.intersectsBox(bone.box)) continue;
    for (let i = 0; i < p.length; i += step) if (bone.nearest(point.fromArray(p, i), 0.006, at) < Infinity) {
      ranks.set(bone.limb, [...(ranks.get(bone.limb) ?? []), bone.rank]);
      break;
    }
  }
  const trunk = ranks.has("") || !ranks.size;
  const middle = box.getCenter(new Vector3());
  return bones
    .filter(({ limb, rank }) => (limb ? ranks.has(limb) && rank <= Math.max(...ranks.get(limb)!) && (trunk || rank >= Math.min(...ranks.get(limb)!)) : trunk))
    .sort((a, b) => a.box.distanceToPoint(middle) - b.box.distanceToPoint(middle));
}

const materialOf = (mesh: Mesh) => mesh.material as MeshStandardMaterial;
function start(mesh: Mesh, way: "RIGID" | "FLESH") {
  const material = materialOf(mesh);
  material.defines = { ...material.defines, [way]: "" };
  material.needsUpdate = true;
  mesh.frustumCulled = false; // three only knows the resting place, which can be out of the picture
}
const SLOTS = ["fleshA", "fleshB", "fleshC", "fleshD", "wayB", "wayC"];
/** Puts the meshes back in their resting place. */
export function release(meshes: Mesh[]) {
  for (const mesh of meshes) {
    const material = materialOf(mesh), { defines } = material;
    if (!defines || !("RIGID" in defines || "FLESH" in defines)) continue;
    delete defines.RIGID;
    delete defines.FLESH;
    mesh.frustumCulled = true;
    material.needsUpdate = true;
    for (const slot of SLOTS) mesh.geometry.deleteAttribute(slot);
  }
}

/** The space that a movement takes, seen from `angle` around the vertical: in `box`, x goes to the right of the screen and z towards the eye. */
export interface Space { box: Box3; angle: number }
/** A movement ready to be shown at any moment from 0 to 1. */
export interface Move { space: Space; show: (t: number) => void; shapes: Map<Mesh, Flesh> }

/** Prepares the meshes for a movement, bit by bit so that the page stays alive. Gives the share already done. */
export function* prepare(meshes: Mesh[], playing: Playing, sex: Sex): Generator<number, Move> {
  const joints = jointsOf(playing, sex), box = new Box3(), corner = new Vector3();
  const { view, oneSide } = movementOf(playing.id), angle = MathUtils.degToRad(oneSide && playing.side === "RIGHT" ? -view : view);
  const all = meshes.map((mesh) => ({ mesh, structure: getStructure(mesh.name)! }));
  const bones = all.filter(({ structure }) => isBone(structure)).map(({ mesh, structure }) => boneOf(mesh, structure, joints));
  /** Makes room for a tenth of the points of a mesh. */
  const frame = (p: Float32Array, move: (corner: Vector3) => Vector3 = (c) => c) => { for (let i = 0; i < p.length; i += 30) box.expandByPoint(move(corner.fromArray(p, i)).applyAxisAngle(UP, -angle)); };

  const rigid = new Map<string, { along: number[]; meshes: Mesh[] }>(), shapes = new Map<Mesh, Flesh>();
  const begin: [Mesh, "RIGID" | "FLESH"][] = []; // all at once at the end: nothing may move while the rest is being prepared
  const carry = (mesh: Mesh, along: number[]) => {
    if (!along.some(Boolean)) return;
    rigid.set(along.join(), { along, meshes: [...(rigid.get(along.join())?.meshes ?? []), mesh] });
    begin.push([mesh, "RIGID"]);
    const p = placesOf(mesh);
    for (const t of [0, 0.5, 1]) { const { turn, shift } = rigidAt(joints, along, t); frame(p, (c) => c.applyQuaternion(turn).add(shift)); }
  };
  for (const { mesh, along } of bones) carry(mesh, along);

  const units = new Map<string, Mesh[]>();
  for (const { mesh, structure } of all) if (roleIn(playing, structure)) {
    const key = JOINED.test(structure.name) ? `calf ${sideOf(structure.name)}` : BELLY.test(structure.name) ? "belly" : mesh.name;
    units.set(key, [...(units.get(key) ?? []), mesh]);
  }
  let done = 0;
  for (const [key, unit] of units) {
    const parts = unit.map((mesh) => ({ mesh, p: placesOf(mesh), first: 0 })), size = parts.reduce((sum, part) => { part.first = sum; return sum + part.p.length / 3; }, 0);
    const p = new Float32Array(size * 3), normals = new Float32Array(size * 3), tendon = new Float32Array(size), index: number[] = [], v = new Vector3();
    for (const { mesh, first, p: own } of parts) {
      const { normal, _fibre } = mesh.geometry.attributes, fibrous = lookOf(getStructure(mesh.name)!)[0] === "fibrous";
      p.set(own, first * 3);
      for (let i = 0; i < own.length / 3; i++) {
        v.fromBufferAttribute(normal, i).transformDirection(mesh.matrixWorld).toArray(normals, (first + i) * 3);
        tendon[first + i] = key === "belly" ? 0 : fibrous ? 1 : _fibre?.getW(i) ?? 0;
      }
      for (const i of mesh.geometry.index!.array) index.push(first + i);
    }
    const name = withoutSide(getStructure(unit[0].name)!.name), fan = FANS.find(([muscle]) => muscle.test(name)), pulls = TENDONS.find(([muscle]) => muscle.test(name))?.[1];
    const holds = around(p, bones).map((bone) => {
      const own = withoutSide(bone.structure.name);
      return { ...bone, end: fan?.[1].test(own) ? (1 as const) : (fan?.[2] ?? pulls)?.test(own) ? (2 as const) : undefined };
    });
    if (new Set(holds.map(({ along }) => along.join())).size === 1) for (const mesh of unit) carry(mesh, holds[0].along);
    else {
      const work = fleshOf({ p, normals, tendon, index }, joints, holds, { fan: !!fan, joined: unit.length > 1 });
      let step = work.next();
      for (let k = 1; !step.done; step = work.next()) yield (done + k++ / (MOMENTS + 4)) / units.size;
      const { places, normals: ways } = step.value;
      places.slice(1, -1).forEach((place) => frame(place));
      for (const { mesh, first, p: own } of parts) {
        const [from, to] = [first * 3, first * 3 + own.length];
        shapes.set(mesh, { places: places.map((place) => place.slice(from, to)), normals: ways.map((way) => way.slice(from, to)) });
        begin.push([mesh, "FLESH"]);
      }
    }
    yield ++done / units.size;
  }

  const drawn = [...shapes].map(([mesh, { places, normals }]) => ({ mesh, places: places.map((place) => new BufferAttribute(place, 3)), ways: normals.map((way) => new BufferAttribute(way, 3, true)) }));
  let last = -1;
  const show = (t: number) => {
    for (const { along, meshes } of rigid.values()) {
      const { turn, shift } = rigidAt(joints, along, t);
      for (const mesh of meshes) { const { userData } = materialOf(mesh); userData.turn.value.copy(turn); userData.shift.value.copy(shift); }
    }
    const k = Math.min(MOMENTS - 2, Math.floor(t * (MOMENTS - 1)));
    between.value = t * (MOMENTS - 1) - k;
    if (k !== last) for (const { mesh, places, ways } of drawn) [places[k], places[k + 1], places[k + 2], places[k + 3], ways[k], ways[k + 1]].forEach((attribute, i) => mesh.geometry.setAttribute(SLOTS[i], attribute));
    last = k;
  };
  show(0);
  for (const [mesh, way] of begin) start(mesh, way);
  return { space: { box, angle }, show, shapes };
}
