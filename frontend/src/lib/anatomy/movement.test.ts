import { readFileSync } from "node:fs";
import type { Mesh } from "three";
import { MeshBVH } from "three-mesh-bvh";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { beforeAll, describe, expect, test } from "vitest";
import { MOVEMENTS } from "@/data/movements";
import { lookOf } from "@/data/tissues";
import { placesOf, prepare, release } from "./move-model";
import { isBone, movementsOf } from "./movement";
import { carries, jointsOf } from "./pose";
import { ALL_STRUCTURES, BODY, getStructure, sideOf, STRUCTURES, withoutSide } from "./registry";
import { tissueMaterial } from "./tissue-material";

const muscles = ALL_STRUCTURES.filter((s) => s.system === "muscular");

test.each(MOVEMENTS)("$id: has muscles that work, and none that also stretch", (movement) => {
  const names = [...new Set(muscles.map((s) => withoutSide(s.name)))];
  const works = names.filter((name) => movement.works.test(name));
  expect(works.length).toBeGreaterThan(0);
  expect(works.filter((name) => movement.stretches?.test(name))).toEqual([]);
});

test("a muscle knows its movements, those it makes first", () => {
  const found = movementsOf(getStructure("MUS_LONG_HEAD_OF_LEFT_BICEPS_BRACHII")!);
  expect(found[0]).toMatchObject({ role: "works", side: "LEFT" });
  expect(found.map(({ movement }) => movement.id)).toContain("elbowBend");
});

test.each([["kneeLift", "HIP", "lower limb", /hip bone/], ["armsForward", "SHOULDER", "upper limb", /clavicle|scapula/]] as const)("%s: takes the whole limb along", (id, joint, region, stays) => {
  for (const sex of ["male", "female"] as const) {
    const turned = jointsOf({ id, side: "RIGHT" }, sex).find((j) => j.name === joint && j.side === "RIGHT")!;
    const limb = STRUCTURES[BODY[sex]].filter((s) => isBone(s) && s.region === region && sideOf(s.name) === "RIGHT" && !stays.test(s.name.toLowerCase()));
    expect(limb.length).toBeGreaterThan(20);
    expect(limb.filter((s) => !carries(turned, s)).map((s) => s.name)).toEqual([]);
  }
});

describe("shapes of the muscles", () => {
  const meshes: Mesh[] = [];
  beforeAll(async () => {
    const { scene } = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(new Uint8Array(readFileSync("public/models/body.glb")).buffer, "");
    scene.updateWorldMatrix(true, true);
    scene.traverse((o) => {
      const mesh = o as Mesh;
      if (!mesh.isMesh) return;
      mesh.geometry.boundsTree = new MeshBVH(mesh.geometry) as never;
      mesh.material = tissueMaterial(lookOf(getStructure(mesh.name)!)[0], mesh.geometry);
      meshes.push(mesh);
    });
  });

  // Three movements are enough here: all 33 take most of a minute.
  test.each(["elbowBend", "trunkBend", "kneeBend"])("%s: no muscle tears, swells or melts away", { timeout: 60000 }, (id) => {
    const steps = prepare(meshes, { id, side: "LEFT" }, "male");
    let step = steps.next();
    while (!step.done) step = steps.next();
    const { shapes } = step.value;
    expect(shapes.size).toBeGreaterThan(5);
    for (const [mesh, { places }] of shapes) {
      const rest = placesOf(mesh), index = mesh.geometry.index!.array;
      const volume = (p: ArrayLike<number>) => {
        let sum = 0;
        for (let i = 0; i < index.length; i += 3) {
          const [a, b, c] = [index[i] * 3, index[i + 1] * 3, index[i + 2] * 3];
          sum += p[a] * (p[b + 1] * p[c + 2] - p[b + 2] * p[c + 1]) + p[a + 1] * (p[b + 2] * p[c] - p[b] * p[c + 2]) + p[a + 2] * (p[b] * p[c + 1] - p[b + 1] * p[c]);
        }
        return sum;
      };
      const length = (p: ArrayLike<number>, i: number) => { const [a, b] = [index[i] * 3, index[i + 1] * 3]; return Math.hypot(p[a] - p[b], p[a + 1] - p[b + 1], p[a + 2] - p[b + 2]); };
      for (const place of places.slice(1, -1)) {
        const share = volume(place) / volume(rest);
        expect(share, mesh.name).toBeGreaterThan(0.75);
        expect(share, mesh.name).toBeLessThan(1.3);
        let worst = 0;
        for (let i = 0; i < index.length; i += 3) worst = Math.max(worst, length(place, i) - 2 * length(rest, i));
        expect(worst, mesh.name).toBeLessThan(0.008); // metres beyond twice its own length
      }
    }
    release(meshes);
    for (const mesh of shapes.keys()) expect(mesh.geometry.attributes.fleshA).toBeUndefined();
  });
});
