import { BufferAttribute, DoubleSide, Matrix4, Ray, Vector3, type Mesh, type MeshStandardMaterial, type Plane } from "three";
import { HEART_PARTS } from "@/data/heart";
import { placesOf } from "@/lib/anatomy/move-model";
import { beating, valves } from "@/lib/anatomy/tissue-material";
import { beatOf, CHAMBERS, REST, VALVES, type HeartSettings, type Moment } from "./heart-model";

/** The share of its volume that each chamber has left in the shape sent to the graphics card. Other volumes are drawn in proportion. */
const LEFT_OVER = [0.6, 0.35, 0.6, 0.35];
const smooth = (x: number) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };

/** The middle of the vertices of the meshes whose name matches. */
function middleOf(meshes: Mesh[], name: RegExp) {
  const sum = new Vector3(), v = new Vector3();
  let count = 0;
  for (const mesh of meshes) if (name.test(mesh.name)) {
    const p = placesOf(mesh);
    for (let i = 0; i < p.length; i += 3) { sum.add(v.fromArray(p, i)); count++; }
  }
  return sum.divideScalar(count);
}

/** How far the wall is from the middle of a chamber, in any direction: rays, evened out because the walls have holes and folds. */
function cavity(wall: Mesh, middle: Vector3) {
  const inverse = new Matrix4().copy(wall.matrixWorld).invert(), scale = wall.matrixWorld.getMaxScaleOnAxis(), ray = new Ray();
  const count = 500, ways = Array.from({ length: count }, (_, i) => new Vector3().setFromSphericalCoords(1, Math.acos(1 - (2 * i + 1) / count), i * Math.PI * (3 - Math.sqrt(5))));
  const reach = ways.map((way) => {
    ray.origin.copy(middle); ray.direction.copy(way);
    ray.applyMatrix4(inverse);
    return (wall.geometry.boundsTree!.raycastFirst(ray, DoubleSide)?.distance ?? Infinity) * scale;
  });
  const usual = [...reach].sort((a, b) => a - b)[count / 2];
  return (way: Vector3) => {
    let sum = 0, weight = 0;
    ways.forEach((w, i) => { const g = Math.exp(40 * (w.dot(way) - 1)); sum += g * Math.min(reach[i], 1.7 * usual); weight += g; });
    return sum / weight;
  };
}

/** The leaflets of each valve, in the order of `VALVES`, and what lies behind them on the way of the blood. */
const LEAVES = [
  [/TRICUSPID_VALVE/, /PAPILLARY_MUSCLE_OF_RIGHT/], [/PULMONARY_VALVE/, /PULMONARY_TRUNK/],
  [/MITRAL_VALVE/, /PAPILLARY_MUSCLE_OF_LEFT/], [/AORTIC_VALVE/, /ASCENDING_AORTA/],
];
/** Parts that hold blood: a cut shows them empty. The others are flesh through and through. */
const HOLLOW = /ATRIUM|AORTA|PULMONARY_(TRUNK|ARTERY|VEIN)|VENA_CAVA|VALVE/;
/** The flow, in ml/s, from which a valve is wide open. */
const WIDE = 80;

/**
 * How the leaflets of a valve open. The model shows them closed, meeting on the axis of the valve; open, they lie against its ring.
 * The cords between them and the ventricle follow less and less. shortcut: one path for every leaflet, a computed one would need its stiffness.
 */
function prepareLeaves(meshes: Mesh[], valve: number) {
  const [name, beyond] = LEAVES[valve], leaves = meshes.filter((m) => name.test(m.name)), middle = middleOf(meshes, name);
  const axis = middleOf(meshes, beyond).sub(middle).normalize(), v = new Vector3(), cords = valve % 2 === 0;
  const apart = (p: Float32Array, i: number) => { const along = v.fromArray(p, i).sub(middle).dot(axis); v.addScaledVector(axis, -along); return along; };
  let ring = 0;
  for (const mesh of leaves) { const p = placesOf(mesh); for (let i = 0; i < p.length; i += 3) { const along = apart(p, i); if (!cords || along < 0) ring = Math.max(ring, v.length()); } }
  for (const mesh of leaves) {
    const p = placesOf(mesh), swing = new Float32Array(p.length), outwards = middleOf([mesh], /./).sub(middle);
    outwards.addScaledVector(axis, -outwards.dot(axis)).normalize();
    for (let i = 0; i < p.length; i += 3) {
      const along = apart(p, i), far = Math.max(0, 0.8 * ring - v.length()) * (cords ? 1 - smooth((along - 0.002) / 0.022) : 1);
      v.divideScalar(ring).addScaledVector(outwards, 0.6).normalize().addScaledVector(axis, 0.35).multiplyScalar(far).toArray(swing, i);
    }
    mesh.geometry.setAttribute("swing", new BufferAttribute(swing, 3));
    (mesh.material as MeshStandardMaterial).defines = { ...(mesh.material as MeshStandardMaterial).defines, LEAF: valve };
  }
}

const SLOTS = ["pullA", "pullB", "pullC", "pullD"];
export interface Beating { show: (moment: Moment, settings: HeartSettings) => void; cut: (plane: Plane) => void; stop: () => void }

/**
 * Gives every part of the heart the way it goes when each chamber empties.
 * Around a chamber, every point comes closer so that the flesh keeps its volume: r'³ = r³ − (lost share) × (radius of the cavity)³.
 * While the ventricles empty, the tip stays where it is and the ring of the valves comes down to it.
 */
export function prepareHeart(all: Mesh[]): Beating {
  const meshes = all.filter((m) => HEART_PARTS.test(m.name));
  const wall = (name: string) => meshes.find((m) => m.name.endsWith(name))!;
  const mitral = middleOf(meshes, /MITRAL/), tricuspid = middleOf(meshes, /TRICUSPID/);
  const middles = [
    middleOf(meshes, /WALL_OF_RIGHT_ATRIUM/), middleOf(meshes, /TRICUSPID|PAPILLARY_MUSCLE_OF_RIGHT/),
    middleOf(meshes, /WALL_OF_LEFT_ATRIUM/), middleOf(meshes, /MITRAL|PAPILLARY_MUSCLE_OF_LEFT/),
  ];
  const ventricles = wall("WALL_OF_VENTRICLES"), rooms = [wall("WALL_OF_RIGHT_ATRIUM"), ventricles, wall("WALL_OF_LEFT_ATRIUM"), ventricles].map((mesh, c) => cavity(mesh, middles[c]));
  const base = mitral.clone().add(tricuspid).divideScalar(2), v = new Vector3(), way = new Vector3();
  /** Where a point goes when a chamber empties to `LEFT_OVER`. */
  const pulled = (c: number, p: Vector3, out: Vector3) => {
    const r = way.copy(p).sub(middles[c]).length(), room = rooms[c](way.divideScalar(r || 1));
    const now = r <= room ? r * Math.cbrt(LEFT_OVER[c]) : Math.cbrt(r ** 3 - (1 - LEFT_OVER[c]) * room ** 3);
    return out.copy(way).multiplyScalar(now - r);
  };
  const shell = placesOf(ventricles), tip = new Vector3().copy(base);
  for (let i = 0; i < shell.length; i += 3) if (v.fromArray(shell, i).distanceTo(base) > tip.distanceTo(base)) tip.copy(v);
  const axis = base.clone().sub(tip).normalize(), pull = new Vector3(), lifts = [1, 3].map((c) => pulled(c, tip, new Vector3()).negate());

  const swell = beatOf().moments.reduce((most, { volume }) => CHAMBERS.map((c, i) => Math.max(most[i], volume[c])), [0, 0, 0, 0]);
  VALVES.forEach((_, i) => prepareLeaves(meshes, i));
  for (const mesh of meshes) {
    const p = placesOf(mesh);
    const moves = SLOTS.map(() => new Float32Array(p.length));
    for (let i = 0; i < p.length; i += 3) {
      v.fromArray(p, i);
      const above = pull.copy(v).sub(base).dot(axis), follow = 1 - smooth(above / 0.045); // the roof of the atria is held by the great vessels
      moves.forEach((move, c) => {
        pulled(c, v, pull);
        if (c % 2) pull.addScaledVector(lifts[(c - 1) / 2], 1).multiplyScalar(follow);
        pull.toArray(move, i);
      });
    }
    moves.forEach((move, c) => mesh.geometry.setAttribute(SLOTS[c], new BufferAttribute(move, 3)));
    const material = mesh.material as MeshStandardMaterial;
    material.defines = { ...material.defines, BEAT: "", ...(HOLLOW.test(mesh.name) && { HOLLOW: "" }) };
    material.needsUpdate = true;
  }
  // The cut goes through the tip and between the valves, and faces the front as much as it can: it opens both ventricles.
  const across = new Vector3(0, 0, -1).addScaledVector(axis, axis.z).normalize();
  return {
    cut: (plane) => plane.setFromNormalAndCoplanarPoint(across, base).translate(across.clone().multiplyScalar(-0.004)), // the right ventricle lies in front
    show: ({ volume, flow }, { open, leak }) => {
      beating.value.fromArray(CHAMBERS.map((c, i) => (1 - Math.cbrt(volume[c] / swell[i])) / (1 - Math.cbrt(LEFT_OVER[i]))));
      // A narrow valve opens less, and a leaking one never closes: the width of the way goes with the root of its area.
      const least = Math.sqrt(leak / REST.open), most = Math.sqrt(open / REST.open);
      valves.value.fromArray(VALVES.map((v) => (v === "aortic" ? least + (most - least) * smooth(flow[v] / WIDE) : smooth(flow[v] / WIDE))));
    },
    stop: () => {
      for (const mesh of meshes) {
        const material = mesh.material as MeshStandardMaterial;
        for (const name of ["BEAT", "LEAF", "HOLLOW"]) delete material.defines![name];
        material.needsUpdate = true;
        for (const slot of [...SLOTS, "swing"]) mesh.geometry.deleteAttribute(slot);
      }
    },
  };
}
