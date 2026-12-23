import { readFileSync } from "node:fs";
import { Vector3, type Mesh } from "three";
import { MeshBVH } from "three-mesh-bvh";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { expect, test } from "vitest";
import { HEART_PARTS } from "@/data/heart";
import { lookOf } from "@/data/tissues";
import { getStructure } from "@/lib/anatomy/registry";
import { placesOf } from "@/lib/anatomy/move-model";
import { beating, tissueMaterial } from "@/lib/anatomy/tissue-material";
import { beatOf, REST } from "./heart-model";
import { prepareHeart } from "./heart-shape";

test.each(["body", "femaleBody"])("%s: the wall of the ventricles closes in on its cavity, then everything is given back", { timeout: 60000 }, async (model) => {
  const { scene } = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(new Uint8Array(readFileSync(`public/models/${model}.glb`)).buffer, "");
  scene.updateWorldMatrix(true, true);
  const meshes: Mesh[] = [];
  scene.traverse((o) => {
    const mesh = o as Mesh;
    if (!mesh.isMesh || !HEART_PARTS.test(mesh.name)) return;
    mesh.geometry.boundsTree = new MeshBVH(mesh.geometry) as never;
    mesh.material = tissueMaterial(lookOf(getStructure(mesh.name)!)[0], mesh.geometry);
    meshes.push(mesh);
  });
  const before = meshes.map((m) => Object.keys(m.geometry.attributes).sort());
  const heart = prepareHeart(meshes);

  const wall = meshes.find((m) => m.name.endsWith("WALL_OF_VENTRICLES"))!, places = placesOf(wall), pull = wall.geometry.attributes.pullD.array;
  // Seen along the axis of the left ventricle, the walls come closer to its middle.
  const valve = placesOf(meshes.find((m) => /MITRAL_VALVE/.test(m.name))!), base = new Vector3();
  for (let i = 0; i < valve.length; i += 3) base.add(new Vector3().fromArray(valve, i));
  base.divideScalar(valve.length / 3);
  let near = 0, closer = 0;
  for (let i = 0; i < places.length; i += 3) {
    const from = new Vector3().fromArray(places, i).sub(base), by = new Vector3().fromArray(pull, i);
    expect(by.length()).toBeLessThan(0.04);
    if (from.length() < 0.05) { near++; closer += Number(from.dot(by) < 0 || by.length() < 0.003); }
  }
  expect(near).toBeGreaterThan(100);
  expect(closer / near).toBeGreaterThan(0.5);

  // Full, the left ventricle is drawn at rest; emptied, it is drawn smaller.
  const { moments } = beatOf(), by = [...moments].sort((a, b) => a.volume.leftVentricle - b.volume.leftVentricle);
  heart.show(by.at(-1)!, REST);
  expect(beating.value.w).toBeCloseTo(0, 3);
  heart.show(by[0], REST);
  expect(beating.value.w).toBeGreaterThan(0.3);

  heart.stop();
  expect(meshes.map((m) => Object.keys(m.geometry.attributes).sort())).toEqual(before);
});
