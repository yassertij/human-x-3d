import { MathUtils, Quaternion, Vector3 } from "three";
import jointRows from "@/data/joints.json";
import type { JointName, Turn } from "@/data/movements";
import { movementOf, type Playing } from "./movement";
import { sideOf, type BodySide, type Sex } from "./registry";
import type { AnatomicalStructure } from "./types";

/** A joint that turns during a movement. `at` lists its centres, from the fixed end outwards. */
export interface Joint { name: string; side: BodySide | null; at: number[][]; turn: (t: number) => { axis: Vector3; angles: number[] } }
/** Where a bone goes: a turn, then a shift. */
export interface Rigid { turn: Quaternion; shift: Vector3 }

const DIGITS: Partial<Record<JointName, string[]>> = {
  FINGERS: ["INDEX_FINGER", "MIDDLE_FINGER", "RING_FINGER", "LITTLE_FINGER"], THUMB: ["THUMB"],
  TOES: ["BIG_TOE", "SECOND_TOE", "THIRD_TOE", "FOURTH_TOE", "LITTLE_TOE"],
};
const MIDDLE: JointName[] = ["JAW", "NECK", "TRUNK"];
/** From the tips of the limbs to the trunk: a point is turned by the joint nearest to the tip first. */
const ORDER: JointName[] = ["FINGERS", "THUMB", "THUMB_BASE", "WRIST", "FOREARM", "ELBOW", "SHOULDER", "BLADE", "COLLAR", "TOES", "ANKLE", "KNEE", "HIP", "JAW", "NECK", "TRUNK"];

/** The line to turn around, so that a positive angle goes the way its name says. The body faces +z and its left is +x. */
function lineOf(name: JointName, side: BodySide | null, way: Turn[0], own: number[] | undefined) {
  const left = side === "RIGHT" ? -1 : 1, upright = name === "NECK" || name === "TRUNK";
  if (way === "bend") return new Vector3().fromArray(own!);
  if (way === "forward") return new Vector3(upright ? 1 : -1, 0, 0); // what stands up and what hangs down turn opposite ways
  return way === "aside" ? new Vector3(0, 0, upright ? -left : left) : new Vector3(0, left, 0);
}

/** How the links of a joint share its angle. */
function split(name: JointName, way: Turn[0], angle: number, links: number) {
  if (name === "NECK" && way === "out") return Array.from({ length: links }, (_, i) => angle * (i === links - 2 ? 0.5 : 0.5 / (links - 1))); // half of it between atlas and axis
  if (DIGITS[name] && angle < 0) return Array.from({ length: links }, (_, i) => (i ? 0 : angle)); // a finger only bends back at its base
  if (DIGITS[name] && links === 3) return [0.36, 0.4, 0.24].map((share) => share * angle);
  return Array(links).fill(angle / links) as number[];
}

export function jointsOf({ id, side }: Playing, sex: Sex): Joint[] {
  const movement = movementOf(id), rows = jointRows[sex === "male" ? "body" : "femaleBody"] as Record<string, { at: number[][]; axis?: number[]; share?: number }>;
  return ORDER.flatMap((name) => {
    const from = movement.from?.[name] ?? [], to = movement.to[name] ?? [];
    if (!from.length && !to.length) return [];
    const sides = movement.oneSide ? [side] : (["LEFT", "RIGHT"] as const);
    return (MIDDLE.includes(name) ? [null] : sides).flatMap((s) =>
      [...(name === "KNEE" ? ["PATELLA"] : []), ...(DIGITS[name] ?? [name])].map((key): Joint => {
        const { at, axis, share = 1 } = rows[s ? `${s}_${key}` : key];
        const line = (way: Turn[0]) => lineOf(name, s ?? side, way, axis);
        if (at.length > 1) {
          const way = (to[0] ?? from[0])[0], around = line(way);
          const [a, b] = [from, to].map((turns) => turns[0]?.[1] ?? 0);
          return { name: key, side: s, at, turn: (t) => ({ axis: around, angles: split(name, way, MathUtils.degToRad(a + (b - a) * t), at.length) }) };
        }
        const [a, b] = [from, to].map((turns) =>
          turns.reduce((q, [way, degrees]) => new Quaternion().setFromAxisAngle(line(way), MathUtils.degToRad(degrees * share)).multiply(q), new Quaternion()));
        return { name: key, side: s, at, turn: (t) => {
          const q = a.clone().slerp(b, t), sine = Math.hypot(q.x, q.y, q.z);
          return { axis: sine > 1e-6 ? new Vector3(q.x, q.y, q.z).divideScalar(sine) : new Vector3(0, 1, 0), angles: [2 * Math.atan2(sine, q.w)] };
        } };
      }));
  });
}

/** Where a bone is at the moment `t`. `along` says how many links of each joint carry it: 1.5 is the first one and half of the second. */
export function rigidAt(joints: Joint[], along: number[], t: number): Rigid {
  const turn = new Quaternion(), shift = new Vector3(), step = new Quaternion(), centre = new Vector3();
  joints.forEach((joint, j) => {
    if (!along[j]) return;
    const { axis, angles } = joint.turn(t);
    for (let link = joint.at.length - 1; link >= 0; link--) {
      const share = MathUtils.clamp(along[j] - link, 0, 1);
      if (!share || !angles[link]) continue;
      step.setFromAxisAngle(axis, share * angles[link]);
      turn.premultiply(step);
      shift.sub(centre.fromArray(joint.at[link])).applyQuaternion(step).add(centre);
    }
  });
  return { turn, shift };
}

const HAND = "capitate|hamate|lunate|pisiform|scaphoid|trapezium|trapezoid|triquetral|metacarpal|finger|thumb", FOOT = "calcaneus|cuboid|cuneiform|navicular|sesamoid|talus|metatarsal|toe$";
/** Bones along which tendons run in sheaths. */
export const SHEATHED = new RegExp(`radius|ulna|tibia|fibula|${HAND}|${FOOT}`);
const CARRIED: Record<string, RegExp> = {
  COLLAR: new RegExp(`clavicle|scapula|humerus|radius|ulna|${HAND}`), BLADE: new RegExp(`scapula|humerus|radius|ulna|${HAND}`), SHOULDER: new RegExp(`humerus|radius|ulna|${HAND}`),
  ELBOW: new RegExp(`radius|ulna|${HAND}`), FOREARM: new RegExp(`radius|${HAND}`), WRIST: new RegExp(HAND), THUMB_BASE: /first metacarpal|thumb/,
  HIP: new RegExp(`femur|menisci|patella|tibia|fibula|${FOOT}`), KNEE: new RegExp(`menisci|tibia|fibula|${FOOT}`), PATELLA: /patella/, ANKLE: new RegExp(FOOT), JAW: /mandible|lower .*tooth/,
};
const CERVICAL = ["seventh cervical", "sixth cervical", "fifth cervical", "fourth cervical", "third cervical|hyoid", "axis", "atlas"];
const LUMBAR = ["fifth lumbar", "fourth lumbar", "third lumbar", "second lumbar", "first lumbar", "twelfth thoracic"];

/** How many links of a joint carry a bone. A disk lies half-way between two vertebrae. */
export function carries({ name: joint, side, at }: Joint, bone: AnatomicalStructure) {
  const name = bone.name.toLowerCase(), level = (names: string[]) => names.findIndex((n) => new RegExp(n).test(name)) + 1;
  if (side && sideOf(bone.name) !== side) return 0;
  if (joint === "NECK") return bone.region === "head" ? at.length : Math.max(0, level(CERVICAL) - (/disk/.test(name) ? 0.5 : 0));
  if (joint === "TRUNK") {
    const lumbar = level(LUMBAR) - (/disk/.test(name) ? 0.5 : 0);
    return lumbar > 0 ? Math.min(lumbar, at.length) : /pelvis|lower limb|abdomen/.test(bone.region) ? 0 : at.length;
  }
  if (joint === "JAW" && name === "hyoid bone") return 1 / 3; // it goes down and back with the chin, only less
  if (CARRIED[joint]) return Number(CARRIED[joint].test(name));
  const digit = joint.toLowerCase().replace("_", " ");
  return !name.endsWith(digit) ? 0 : /^proximal/.test(name) ? 1 : /^middle/.test(name) ? 2 : at.length;
}
