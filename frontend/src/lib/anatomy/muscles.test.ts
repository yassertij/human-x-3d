import { readFileSync } from "node:fs";
import path from "node:path";
import { beforeEach, describe, expect, it } from "vitest";
import { Box3, Vector3 } from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import attachments from "@/data/muscle-attachments.json";
import landmarks from "@/data/landmarks.json";
import { ELSEWHERE, muscleNotes } from "@/data/muscles";
import { REFERENCES } from "@/data/references";
import { ATTACHMENTS, getStructure, landmarksOf, MODELS, partNamed, STRUCTURES } from "./registry";
import { isVisible, useSelection } from "./selection-store";

const store = useSelection;
beforeEach(() => store.setState(store.getInitialState(), true));
const muscles = (model: "body" | "femaleBody") => STRUCTURES[model].filter((s) => s.system === "muscular");

it("describes every muscle, with nerves, vessels and references that exist", () => {
  for (const muscle of [...muscles("body"), ...muscles("femaleBody")]) {
    const notes = muscleNotes(muscle.name);
    expect(notes, muscle.name).toBeDefined();
    for (const name of [...notes!.nerves, ...notes!.arteries]) expect(partNamed(name, muscle) ?? ELSEWHERE[name], `${muscle.name}: ${name}`).toBeDefined();
    for (const id of notes!.references) expect(REFERENCES[id], id).toBeDefined();
  }
});

it("leads to the nerve of the same side and the same body", () => {
  expect(partNamed("radial nerve", getStructure("MUS_RIGHT_BRACHIORADIALIS")!)!.id).toBe("NER_RIGHT_RADIAL_NERVE");
  expect(partNamed("radial nerve", getStructure("F_MUS_LEFT_BRACHIORADIALIS")!)!.id).toBe("F_NER_LEFT_RADIAL_NERVE");
});

it("only draws attachments for muscles that exist", () => {
  const names = new Set(muscles("body").map((s) => s.name.toLowerCase().replace(/\b(left|right) /, "")));
  expect(Object.keys(attachments).filter((name) => !names.has(name))).toEqual([]);
});

it("shows the bones and the selected muscle alone with the attachments", () => {
  const visible = (id: string) => isVisible(store.getState(), getStructure(id)!);
  store.getState().setAttachments(true);
  store.getState().select("MUS_RIGHT_BRACHIORADIALIS");
  expect(["MUS_RIGHT_BRACHIORADIALIS", "SKE_RIGHT_HUMERUS", "RES_THYROID_CARTILAGE"].map(visible)).toEqual([true, true, true]);
  expect(["MUS_LEFT_BRACHIORADIALIS", "SKE_NUCHAL_LIGAMENT", "DIG_STOMACH"].map(visible)).toEqual([false, false, false]);
  store.getState().setAttachments(false);
  expect(visible("MUS_LEFT_BRACHIORADIALIS")).toBe(true);
});

it("turns to a landmark of the selected bone, and forgets it with the bone", () => {
  store.getState().showLandmark(0);
  expect(store.getState().landmark).toBeNull();
  store.getState().select("SKE_LEFT_FEMUR");
  store.getState().showLandmark(3);
  expect(store.getState()).toMatchObject({ landmark: 3, isolated: true, camera: { target: "SKE_LEFT_FEMUR", point: landmarksOf("SKE_LEFT_FEMUR")[3].slice(2) } });
  store.getState().select("SKE_LEFT_TIBIA");
  expect(store.getState().landmark).toBeNull();
});

describe.each(["body", "femaleBody"] as const)("%s", (model) => {
  it("has its attachments and landmarks on the bones they name", async () => {
    const load = async (file: string) =>
      (await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(new Uint8Array(readFileSync(path.join(process.cwd(), "public", file))).buffer, "")).scene;
    const [body, patches] = [await load(MODELS[model].path), await load(ATTACHMENTS[model]!)];
    const boxOf = (id: string) => new Box3().setFromObject(body.getObjectByName(id)!).expandByScalar(0.002);
    const sideOf = (id: string) => /_(LEFT|RIGHT)_/.exec(id)?.[1];
    expect(patches.children.length).toBeGreaterThan(750);
    for (const { name } of patches.children) {
      const [muscle, end, bone] = name.split("__");
      expect(getStructure(muscle)?.system, name).toBe("muscular");
      expect(["origin", "insertion"], name).toContain(end);
      if (sideOf(muscle) && sideOf(bone)) expect(sideOf(bone), name).toBe(sideOf(muscle));
      expect(boxOf(bone).containsBox(new Box3().setFromObject(patches.getObjectByName(name)!)), name).toBe(true);
    }
    const bones = Object.keys(landmarks).filter((id) => id.startsWith("F_") === (model === "femaleBody"));
    expect(bones.length).toBeGreaterThan(50);
    for (const id of bones) for (const [name, , ...at] of landmarksOf(id)) expect(boxOf(id).containsPoint(new Vector3(...at)), `${id} ${name}`).toBe(true);
  }, 60_000);
});
