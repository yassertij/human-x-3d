/**
 * Measures where the joints of both bodies turn, from the shape of the bones, and writes src/data/joints.json.
 *   npm run joints:build        (after models:build, which makes the bones and the landmarks)
 * `at` lists the centres a joint turns around, from the fixed end outwards: one for a knee, three for a finger, one for each
 * disk of the neck. `axis` is the line it turns around, so that a positive angle bends it. A joint without one turns any way.
 * The patella follows the knee: `share` is how far it turns for each degree of the knee.
 */
import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { MeshoptDecoder } from "meshoptimizer";
import { Box3, Matrix3, Matrix4, Triangle, Vector3 } from "three";
import { treeOf } from "./fibres.mjs";

const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.decoder": MeshoptDecoder });
const landmarks = JSON.parse(await readFile(new URL("../src/data/landmarks.json", import.meta.url), "utf8"));
const mean = (points) => points.reduce((sum, p) => sum.addScaledVector(p, 1 / points.length), new Vector3());
const nearest = (points, to, share) => mean([...points].sort((a, b) => a.distanceTo(to) - b.distanceTo(to)).slice(0, Math.ceil(points.length * share)));

/** The centre of the sphere that passes closest to `points`: |p|² = 2 c·p + k is linear in the centre c. */
function sphereThrough(points) {
  const middle = mean(points), at = points.map((p) => p.clone().sub(middle));
  const size = at.reduce((sum, p) => sum + p.lengthSq(), 0) / at.length;
  const m = Array(9).fill(0), right = new Vector3();
  for (const p of at) {
    const a = p.toArray();
    for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) m[r * 3 + c] += 2 * a[r] * a[c];
    right.addScaledVector(p, p.lengthSq() - size);
  }
  return right.applyMatrix3(new Matrix3().set(...m).invert()).add(middle);
}
/** The centre of the round end of a bone around `start`. The points that turn out to be off the sphere are dropped. */
function ball(vertices, start, reach) {
  const near = vertices.filter((p) => p.distanceTo(start) < reach * 1.25);
  let used = near.filter((p) => p.distanceTo(start) < reach), centre;
  for (let i = 0; i < 12; i++) {
    centre = sphereThrough(used);
    const radius = used.map((p) => p.distanceTo(centre)).sort((a, b) => a - b)[used.length >> 1];
    used = near.filter((p) => Math.abs(p.distanceTo(centre) - radius) < 0.0015);
  }
  return centre;
}

const bodies = {};
for (const [model, prefix] of [["body", ""], ["femaleBody", "F_"]]) {
  const document = await io.read(fileURLToPath(new URL(`../public/models/${model}.glb`, import.meta.url)));
  const nodes = new Map(document.getRoot().listNodes().map((node) => [node.getName(), node]));
  const bones = new Map();
  const bone = (id) => {
    if (!bones.has(id)) {
      const node = nodes.get(prefix + id), matrix = new Matrix4().fromArray(node.getWorldMatrix());
      const [primitive] = node.getMesh().listPrimitives(), position = primitive.getAttribute("POSITION");
      const points = Array.from({ length: position.getCount() }, (_, i) => new Vector3().fromArray(position.getElement(i, [])).applyMatrix4(matrix));
      bones.set(id, { points, tree: treeOf({ positions: new Float32Array(points.flatMap((p) => p.toArray())), indices: new Uint32Array(primitive.getIndices().getArray()) }) });
    }
    return bones.get(id);
  };
  const points = (id) => bone(id).points;
  const middle = (id) => new Box3().setFromPoints(points(id)).getCenter(new Vector3());
  const mark = (id, name) => new Vector3(...landmarks[prefix + id].find(([en]) => en === name).slice(2));
  const joints = (bodies[model] = {});
  const short = (x) => (typeof x === "number" ? +x.toFixed(4) : x.isVector3 ? x.toArray().map(short) : x.map(short));
  const add = (id, at, more = {}) => { joints[id] = Object.fromEntries(Object.entries({ at: [at].flat(), ...more }).map(([key, value]) => [key, short(value)])); };
  /** The line through two points, towards the patient's left (1) or right (-1). */
  const line = (a, b, way) => { const axis = b.clone().sub(a).normalize(); return axis.multiplyScalar(Math.sign(axis.x) * way); };

  const face = new Triangle(), normal = new Vector3();
  /** Distance from a point to a bone in metres, negative inside. */
  const gap = ({ tree }, p) => {
    const { point, distance, faceIndex } = tree.closestPointToPoint(p, {});
    face.setFromAttributeAndIndices(tree.geometry.attributes.position, ...[0, 1, 2].map((i) => tree.geometry.index.getX(faceIndex * 3 + i)));
    return distance < 0.005 && face.getNormal(normal).dot(p.clone().sub(point)) < 0 ? -distance : distance; // deeper than 5 mm is a wrong sign at a sharp edge
  };
  const radians = (degrees) => (degrees * Math.PI) / 180;
  /** Moves the centre of a hinge until the bones slide along each other: neither through each other nor apart, whatever the angle. */
  const hinge = (id, start, axis, fixed, moving, angles, size = 0.05) => {
    const up = new Vector3(0, 1, 0).projectOnPlane(axis).normalize(), front = axis.clone().cross(up);
    const ends = moving.flatMap(points).filter((p) => p.distanceTo(start) < size), still = fixed.map(bone);
    const gaps = (centre) => [0, ...angles].map((angle) => Math.min(...ends.map((p) => {
      const turned = p.clone().sub(centre).applyAxisAngle(axis, radians(angle)).add(centre);
      return Math.min(...still.map((b) => gap(b, turned)));
    })));
    let best = { centre: start, cost: Infinity };
    for (const step of [0.12, 0.06, 0.03, 0.014].map((x) => x * size)) {
      const from = best.centre;
      for (let i = -2; i <= 2; i++) for (let k = -2; k <= 2; k++) {
        const centre = from.clone().addScaledVector(up, i * step).addScaledVector(front, k * step), [rest, ...others] = gaps(centre);
        const cost = others.reduce((sum, d) => sum + (d - Math.max(rest, 0.0003)) ** 2, 0);
        if (cost < best.cost) best = { centre, cost, gaps: [rest, ...others] };
      }
    }
    console.log(`${model} ${id}: ${best.gaps.map((d) => (d * 1000).toFixed(1)).join(", ")} mm between the bones at 0, ${angles.join(", ")} degrees`);
    return best.centre;
  };
  /** The patella slides on the femur, and its ligament keeps it at the same distance from the tibia. */
  const patella = (side, knee, axis) => {
    const points_ = points(`SKE_${side}_PATELLA`), femur = bone(`SKE_${side}_FEMUR`), tuberosity = mark(`SKE_${side}_TIBIA`, "Tibial tuberosity");
    const apex = nearest(points_, points_.reduce((a, b) => (b.y < a.y ? b : a)), 0.02), some = points_.filter((_, i) => i % 5 === 0), length = apex.distanceTo(tuberosity);
    const up = new Vector3(0, 1, 0).projectOnPlane(axis).normalize(), front = axis.clone().cross(up);
    const turn = (p, centre, angle) => p.clone().sub(centre).applyAxisAngle(axis, radians(angle)).add(centre);
    const measure = (centre, share) => [0, 30, 60, 90, 110].map((angle) => [
      Math.min(...some.map((p) => gap(femur, turn(p, centre, angle * share)))),
      turn(apex, centre, angle * share).distanceTo(turn(tuberosity, knee, angle)) - length,
    ]);
    let best = { centre: knee, share: 0.7, cost: Infinity };
    for (const step of [0.012, 0.006, 0.003, 0.0015]) {
      const from = best;
      for (let i = -2; i <= 2; i++) for (let k = -2; k <= 2; k++) for (let m = -2; m <= 2; m++) {
        const centre = from.centre.clone().addScaledVector(up, i * step).addScaledVector(front, k * step), share = from.share + m * step * 8;
        const [[rest], ...others] = measure(centre, share);
        const cost = others.reduce((sum, [d, longer]) => sum + (d - Math.max(rest, 0.001)) ** 2 + longer ** 2, 0);
        if (cost < best.cost) best = { centre, share, cost };
      }
    }
    console.log(`${model} ${side}_PATELLA: ${measure(best.centre, best.share).map((x) => x.map((d) => (d * 1000).toFixed(1)).join("/")).join(", ")} mm from the femur / longer ligament at 0, 30, 60, 90, 110 degrees`);
    add(`${side}_PATELLA`, best.centre, { axis, share: best.share });
  };

  for (const side of ["LEFT", "RIGHT"]) {
    const on = (name) => `SKE_${side}_${name}`, sign = side === "LEFT" ? 1 : -1;
    add(`${side}_SHOULDER`, ball(points(on("HUMERUS")), mark(on("HUMERUS"), "Head"), 0.022));
    add(`${side}_COLLAR`, mark(on("CLAVICLE"), "Sternal end")); // where the clavicle meets the sternum
    add(`${side}_BLADE`, mark(on("CLAVICLE"), "Acromial end")); // where the scapula meets the clavicle
    add(`${side}_HIP`, ball(points(on("FEMUR")), mark(on("FEMUR"), "Head"), 0.022));

    const epicondyles = (id) => ["Medial", "Lateral"].map((name) => mark(on(id), `${name} epicondyle`));
    const joint = (id, start, axis, ...rest) => { const centre = hinge(id, start, axis, ...rest); add(id, centre, { axis }); return centre; };
    joint(`${side}_ELBOW`, ball(points(on("HUMERUS")), mark(on("HUMERUS"), "Capitulum"), 0.009), line(...epicondyles("HUMERUS"), -1), [on("HUMERUS")], [on("ULNA"), on("RADIUS")], [30, 60, 90, 120, 135]);
    const kneeAxis = line(...epicondyles("FEMUR"), 1);
    patella(side, joint(`${side}_KNEE`, mean(epicondyles("FEMUR")), kneeAxis, [on("FEMUR")], [on("TIBIA")], [30, 60, 90, 110]), kneeAxis);
    const ankle = [mark(on("TIBIA"), "Medial malleolus"), mark(on("FIBULA"), "Lateral malleolus")];
    joint(`${side}_ANKLE`, mean(ankle), line(...ankle, 1), [on("TIBIA"), on("FIBULA")], [on("TALUS")], [-15, 15, 30, 45]);
    joint(`${side}_WRIST`, nearest(points(on("CAPITATE")), mean([middle(on("LUNATE")), middle(on("SCAPHOID"))]), 0.2),
      line(mark(on("RADIUS"), "Styloid process"), mark(on("ULNA"), "Styloid process"), -1), [on("RADIUS"), on("ULNA")], [on("LUNATE"), on("SCAPHOID"), on("TRIQUETRAL")], [-50, -25, 30, 60]);
    // The radius turns around the line from its own head to the head of the ulna.
    const top = nearest(points(on("RADIUS")), mark(on("RADIUS"), "Head"), 0.12), low = nearest(points(on("ULNA")), mark(on("ULNA"), "Head"), 0.12);
    add(`${side}_FOREARM`, top, { axis: low.sub(top).normalize().multiplyScalar(sign) });

    // Fingers and toes bend from the head of the long bone that carries them: fingers towards the palm, the thumb across it, toes down.
    const across = line(middle(on("SECOND_METACARPAL_BONE")), middle(on("FIFTH_METACARPAL_BONE")), -1);
    const palm = across.clone().cross(middle(on("THIRD_METACARPAL_BONE")).sub(middle(on("CAPITATE")))).normalize();
    add(`${side}_THUMB_BASE`, nearest(points(on("FIRST_METACARPAL_BONE")), middle(on("TRAPEZIUM")), 0.12));
    const numbers = ["FIRST", "SECOND", "THIRD", "FOURTH", "FIFTH"];
    const digit = (name, i, long, angles, axisFor) => {
      const phalanges = ["PROXIMAL", "MIDDLE", "DISTAL"].map((which) => `SKE_${which}_PHALANX_OF_${side}_${name}`).filter((id) => nodes.has(prefix + id));
      const bones = [on(`${numbers[i]}_${long}_BONE`), ...phalanges], heads = phalanges.map((id, k) => nearest(points(bones[k]), middle(id), 0.16));
      const along = points(bones.at(-1)).reduce((a, b) => (b.distanceTo(heads[0]) > a.distanceTo(heads[0]) ? b : a)).clone().sub(heads[0]).normalize();
      const axis = axisFor(along).projectOnPlane(along).normalize();
      add(`${side}_${name}`, heads.map((head, k) => hinge(`${side}_${name} ${k + 1}`, head, axis, [bones[k]], [bones[k + 1]], angles, 0.012)), { axis });
    };
    ["THUMB", "INDEX_FINGER", "MIDDLE_FINGER", "RING_FINGER", "LITTLE_FINGER"].forEach((name, i) => digit(name, i, "METACARPAL", [30, 60, 85], () => (i ? across.clone() : palm.clone().multiplyScalar(-sign))));
    ["BIG_TOE", "SECOND_TOE", "THIRD_TOE", "FOURTH_TOE", "LITTLE_TOE"].forEach((name, i) => digit(name, i, "METATARSAL", [-35, 25], (along) => along.clone().cross(new Vector3(0, -1, 0))));
  }
  const disk = (name) => middle(`SKE_INTERVERTEBRAL_DISK_OF_${name}`);
  // Above the disks of the neck, the atlas turns around the tooth of the axis and the head nods on the atlas.
  const tooth = nearest(points("SKE_AXIS"), points("SKE_AXIS").reduce((a, b) => (b.y > a.y ? b : a)), 0.02), condyle = mark("SKE_OCCIPITAL_BONE", "Occipital condyle");
  add("NECK", [...["SEVENTH", "SIXTH", "FIFTH", "FOURTH", "THIRD"].map((name) => disk(`${name}_CERVICAL_VERTEBRA`)), disk("AXIS"), tooth, condyle.setX(tooth.x)]);
  add("TRUNK", [...["FIFTH", "FOURTH", "THIRD", "SECOND", "FIRST"].map((name) => disk(`${name}_LUMBAR_VERTEBRA`)), disk("TWELFTH_THORACIC_VERTEBRA")]);
  // The two heads of the mandible are the highest points at its back.
  const heads = [1, -1].map((sign) => {
    const half = points("SKE_MANDIBLE").filter((p) => p.x * sign > 0), back = Math.min(...half.map((p) => p.z));
    return half.filter((p) => p.z < back + 0.02).reduce((a, b) => (b.y > a.y ? b : a));
  });
  add("JAW", mean(heads), { axis: line(...heads, 1) });
}
const lines = Object.entries(bodies).map(([model, joints]) => `  ${JSON.stringify(model)}: {\n${Object.entries(joints).map(([id, joint]) => `    ${JSON.stringify(id)}: ${JSON.stringify(joint)}`).join(",\n")}\n  }`);
await writeFile(new URL("../src/data/joints.json", import.meta.url), `{\n${lines.join(",\n")}\n}\n`);
