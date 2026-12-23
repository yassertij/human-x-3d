import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { Box3, BoxGeometry, DoubleSide, Mesh, MeshBasicMaterial, MeshStandardMaterial, Raycaster, Vector3, type Group } from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { CELLS, DRAWINGS } from "@/data/microscope";
import { PROFILES } from "@/data/profiles";
import { PROFILES_FR } from "@/data/profiles-fr";
import { REFERENCES } from "@/data/references";
import { baseColorOf } from "@/data/systems";
import { TRAINING_GROUPS } from "@/data/training";
import { applyState, limitToSection, placeSection, prepareModel, seenOrder } from "./apply-state";
import { colorOf } from "./color";
import { ALL_STRUCTURES, detailedModelOf, getProfile, getStructure, MODEL_IDS, MODELS, musclesOf, relatedStructures, searchStructures, STRUCTURES } from "./registry";
import { isVisible, useSelection } from "./selection-store";

const store = useSelection;
beforeEach(() => store.setState(store.getInitialState(), true));

it("clicks what is seen on a cut: its filling, or the inside when it is hollow", () => {
  const box = (name: string, size: number) => Object.assign(new Mesh(new BoxGeometry(size, size, size), new MeshBasicMaterial({ side: DoubleSide })), { name });
  const [outside, inside] = [box("outside", 2), box("inside", 0.5)];
  inside.position.z = -0.5; // behind the cut, which goes through the middle
  inside.updateMatrixWorld();
  for (const [hollow, seen] of [[false, "outside"], [true, "inside"]] as const) {
    const section = { axis: "z", depth: 0.5, hollow } as const;
    placeSection(new Box3().setFromObject(outside), section, 0);
    const ray = new Raycaster(new Vector3(0.1, 0.1, 5), new Vector3(0, 0, -1));
    limitToSection(ray, section);
    const hits = [outside, inside].flatMap((mesh) => ray.intersectObject(mesh).slice(0, 1));
    expect(seenOrder(hits.sort((a, b) => a.distance - b.distance), ray, section)[0].object.name).toBe(seen);
  }
});

describe("registry", () => {
  it("has unique ids", () => {
    expect(new Set(ALL_STRUCTURES.map((s) => s.id)).size).toBe(ALL_STRUCTURES.length);
  });
  it("only links profiles to structures that exist", () => {
    for (const p of PROFILES) {
      expect(ALL_STRUCTURES.some((s) => getProfile(s.id) === p), p.subject).toBe(true);
      // Parts that only a woman has carry the prefix of her body.
      for (const id of p.relatedIds) expect(getStructure(id) ?? getStructure(`F_${id}`), `${p.subject}: ${id}`).toBeDefined();
      for (const id of p.references) expect(REFERENCES[id], id).toBeDefined();
    }
  });
  it("gives each part its own profile, before a more general one", () => {
    const subject = (id: string) => getProfile(id)?.subject;
    expect(subject("CVS_LEFT_VENTRICLE")).toBe("Heart");
    expect(subject("CVS_ASCENDING_AORTA")).toBe("Aorta");
    expect(subject("CVS_LEFT_PULMONARY_ARTERY")).toBe("Arteries");
    expect(subject("F_SKE_LEFT_FEMUR")).toBe("Femur");
    expect(subject("NER_LEFT_SCIATIC_NERVE")).toBe("Nerves");
    expect(subject("BRAIN_LEFT_VENTRAL_POSTERIOR_LATERAL_NUCLEUS")).toBe("Thalamus");
  });
  it("keeps the links of a profile on the side that is being looked at", () => {
    const right = relatedStructures(getStructure("SKE_RIGHT_PATELLA")!).items.map((s) => s.name);
    expect(right).toContain("Right femur");
    expect(right.join()).not.toMatch(/left/i);
  });
  it("searches every word", () => {
    expect(searchStructures(STRUCTURES.body, "left CLAVICLE").map((s) => s.id)).toEqual(["SKE_LEFT_CLAVICLE"]);
    expect(searchStructures(STRUCTURES.body, "zzz")).toEqual([]);
  });
  it("falls back to neighbours when there is no curated link", () => {
    const related = relatedStructures(getStructure("MUS_LEFT_BUCCINATOR")!);
    expect(related.curated).toBe(false);
    expect(related.items.every((s) => s.system === "muscular" && s.region === "head" && s.id !== "MUS_LEFT_BUCCINATOR")).toBe(true);
    const biceps = STRUCTURES.body.find((s) => s.name === "Long head of left biceps brachii")!;
    expect(relatedStructures(biceps).items.every((s) => s.group === "biceps")).toBe(true);
  });
});

describe("microscope", () => {
  it.each(DRAWINGS)("$id has its picture, a text for each cell and an organ that opens it", ({ id, profile }) => {
    expect(existsSync(`public/micro/${id}.webp`)).toBe(true);
    const { cells } = JSON.parse(readFileSync(`public/micro/${id}.json`, "utf8"));
    expect(Object.keys(cells).filter((label) => !CELLS[label])).toEqual([]);
    expect(ALL_STRUCTURES.some((s) => getProfile(s.id)?.subject === profile), profile).toBe(true);
  });
});

describe("French", () => {
  it("names every structure, on the right side", () => {
    for (const s of ALL_STRUCTURES) {
      expect(s.nameFr, s.id).toBeTruthy();
      expect(s.nameFr, s.id).not.toContain("@");
      const side = /\b(left|right)\b/i.exec(s.name)?.[1].toLowerCase();
      if (side) expect(s.nameFr, s.id).toMatch(side === "left" ? /gauche/i : /droite?s?\b/i);
    }
  });
  it("has every profile", () => {
    expect(Object.keys(PROFILES_FR).sort()).toEqual(PROFILES.map((p) => p.subject).sort());
  });
});

describe("training", () => {
  it.each(TRAINING_GROUPS)("$id has muscles in both bodies, exercises, a video and references", (g) => {
    expect(musclesOf(g.id, "male").length).toBeGreaterThan(0);
    expect(musclesOf(g.id, "female").length).toBeGreaterThan(0);
    expect(g.home.length).toBeGreaterThan(1);
    expect(g.videos.length).toBeGreaterThan(0);
    for (const id of g.references) expect(REFERENCES[id], id).toBeDefined();
  });
  it("leaves out muscles that sport does not train", () => {
    expect(getStructure("NER_LEFT_IRIS")!.group).toBeUndefined();
    expect(STRUCTURES.body.find((s) => /superior rectus/i.test(s.name))!.group).toBeUndefined();
  });
  it("opens a group with only muscles and bones around it", () => {
    for (const sex of ["male", "female"] as const)
      for (const g of TRAINING_GROUPS) {
        store.getState().setSex(sex);
        store.getState().select(null);
        store.getState().openGroup(g);
        expect(getStructure(store.getState().selectedId)?.group, `${sex} ${g.id}`).toBe(g.id);
      }
    const { side, hiddenSystems } = store.getState();
    expect(side).toBe("sport");
    expect(hiddenSystems).not.toContain("muscular");
    expect(hiddenSystems).toContain("cardiovascular");
  });
});

describe("detailed models", () => {
  it("are reachable from the matching body structure only", () => {
    const detail = (id: string) => detailedModelOf(getStructure(id)!);
    expect(detail("URI_LEFT_KIDNEY")).toBe("kidney");
    expect(detail("CVS_WALL_OF_VENTRICLES")).toBe("heart");
    expect(detail("RES_UPPER_LOBE_OF_LEFT_LUNG")).toBe("lungs");
    expect(detail("NER_LEFT_IRIS")).toBe("eye");
    expect(detail("SKE_SACRUM")).toBeUndefined();
    expect(detail("CVS_MITRAL_VALVE")).toBeUndefined(); // already in the detailed heart
  });
  it("have at least one entry point each, when they declare one", () => {
    const reached = new Set([...STRUCTURES.body, ...STRUCTURES.femaleBody].map(detailedModelOf));
    for (const id of MODEL_IDS) if ("detailOf" in MODELS[id]) expect(reached.has(id), id).toBe(true);
  });
});

describe("colours", () => {
  it("gives every part of a model its own colour, shared by left and right", () => {
    for (const model of MODEL_IDS) {
      const byColor = new Map<string, Set<number>>();
      for (const s of STRUCTURES[model].slice(0, 200)) {
        const color = colorOf(s, "parts");
        byColor.set(color, (byColor.get(color) ?? new Set()).add(s.shade));
      }
      expect([...byColor.values()].filter((shades) => shades.size > 1), model).toEqual([]);
    }
    expect(colorOf(getStructure("SKE_LEFT_FEMUR")!, "parts")).toBe(colorOf(getStructure("SKE_RIGHT_FEMUR")!, "parts"));
  });
  it("follows blood oxygenation, not vessel type, in the pulmonary circuit", () => {
    const color = (id: string) => baseColorOf(getStructure(id)!);
    expect(color("CVS_PULMONARY_TRUNK")).toBe(color("CVS_LEFT_RENAL_VEIN"));
    expect(color("CVS_LEFT_SUPERIOR_PULMONARY_VEIN")).toBe(color("CVS_ASCENDING_AORTA"));
  });
});

describe("selection store", () => {
  it("ignores unknown ids", () => {
    store.getState().select("NOPE");
    expect(store.getState().selectedId).toBeNull();
  });
  it("switches model when the structure lives in another one", () => {
    store.getState().select("CVS_MITRAL_VALVE");
    expect(store.getState()).toMatchObject({ model: "heart", selectedId: "CVS_MITRAL_VALVE", camera: { target: "CVS_MITRAL_VALVE" } });
  });
  it("keeps the same structure when the sex changes, if both bodies have it", () => {
    store.getState().select("SKE_LEFT_FEMUR");
    store.getState().setSex("female");
    expect(store.getState()).toMatchObject({ sex: "female", model: "femaleBody", selectedId: "F_SKE_LEFT_FEMUR" });
    store.getState().select("F_SKE_LEFT_FEMUR");
    store.getState().setSex("male");
    expect(store.getState()).toMatchObject({ model: "body", selectedId: "SKE_LEFT_FEMUR" });
    store.getState().openModel("heart");
    store.getState().setSex("female");
    expect(store.getState().model).toBe("heartF");
  });
  it("reveals a hidden structure when it is selected", () => {
    store.getState().toggleSystem("skeletal");
    store.getState().select("SKE_SACRUM");
    expect(store.getState().hiddenSystems).not.toContain("skeletal");
  });
  it("shows one region or one system, and reveals what is picked outside it", () => {
    store.getState().setRegion("head");
    expect(isVisible(store.getState(), getStructure("SKE_MANDIBLE")!)).toBe(true);
    expect(isVisible(store.getState(), getStructure("SKE_SACRUM")!)).toBe(false);
    store.getState().select("SKE_SACRUM");
    expect(store.getState().region).toBeNull();
    store.getState().onlySystem("muscular");
    expect(store.getState().selectedId).toBeNull();
    expect(isVisible(store.getState(), getStructure("MUS_DIAPHRAGM")!)).toBe(true);
    expect(isVisible(store.getState(), getStructure("SKE_MANDIBLE")!)).toBe(false);
  });
  it("drops the selection when its system is hidden", () => {
    store.getState().select("SKE_SACRUM");
    store.getState().setIsolated(true);
    store.getState().toggleSystem("skeletal");
    expect(store.getState()).toMatchObject({ selectedId: null, isolated: false });
  });
  it("removes structures and puts them back in order", () => {
    for (const id of ["SKE_SACRUM", "DIG_STOMACH"]) {
      store.getState().select(id);
      store.getState().removeSelected();
    }
    store.getState().undoRemove();
    expect(store.getState().removedIds).toEqual(["SKE_SACRUM"]);
  });
  it("cannot isolate without a selection", () => {
    store.getState().setIsolated(true);
    expect(store.getState().isolated).toBe(false);
  });
});

describe.each(MODEL_IDS)("%s model file", (model) => {
  let scene: Group;
  const meshes = () => STRUCTURES[model].map((s) => scene.getObjectByName(s.id) as Mesh);

  beforeAll(async () => {
    const file = readFileSync(path.join(process.cwd(), "public", MODELS[model].path));
    const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
    scene = (await loader.parseAsync(new Uint8Array(file).buffer, "")).scene;
    scene.traverse((o) => { if (o instanceof Mesh) o.material = new MeshStandardMaterial(); });
    scene.updateMatrixWorld(true);
  });

  it("has exactly one mesh per registry entry", () => {
    const names: string[] = [];
    scene.traverse((o) => { if (o instanceof Mesh) names.push(o.name); });
    expect(names.sort()).toEqual(STRUCTURES[model].map((s) => s.id).sort());
  });

  it("lets a ray hit every structure on its own", () => {
    const unhittable = meshes().filter((mesh) => {
      // Aim at a real triangle, along its normal, so the ray must meet this mesh.
      const p = mesh.geometry.getAttribute("position");
      const index = mesh.geometry.index!;
      const corner = (i: number) => new Vector3().fromBufferAttribute(p, index.getX(i)).applyMatrix4(mesh.matrixWorld);
      for (let t = 0; t < Math.min(index.count, 300); t += 3) {
        const [a, b, c] = [corner(t), corner(t + 1), corner(t + 2)];
        const normal = b.clone().sub(a).cross(c.clone().sub(a));
        if (normal.length() < 1e-12) continue;
        normal.normalize();
        const centre = a.clone().add(b).add(c).divideScalar(3);
        const ray = new Raycaster(centre.addScaledVector(normal, 0.001), normal.negate());
        if (ray.intersectObject(mesh)[0]?.object.name === mesh.name) return false;
      }
      return true;
    });
    expect(unhittable.map((m) => m.name)).toEqual([]);
  });

  it("does not let hidden structures take clicks", () => {
    let mesh: Mesh;
    const origins = [[1, 0, 0], [0, 1, 0], [0, 0, 1], [0, 0, -1]].map((d) => new Vector3(...d));
    const hits = () => {
      const centre = new Box3().setFromObject(mesh).getCenter(new Vector3());
      return origins.some((d) => new Raycaster(centre.clone().addScaledVector(d, 5), d.clone().negate()).intersectObject(mesh).length > 0);
    };
    // Rings and thin sheets can have nothing at their centre, so take the first part that has.
    mesh = meshes().find((m) => ((mesh = m), applyState(m, store.getState()), hits()))!;
    expect(mesh).toBeDefined();
    store.getState().toggleSystem(getStructure(mesh.name)!.system);
    applyState(mesh, store.getState());
    expect(hits()).toBe(false);
  });

  it("spreads parts apart and puts them back exactly", () => {
    prepareModel(scene);
    const all = meshes();
    const before = all.map((m) => m.position.clone());
    store.getState().setExplode(1);
    for (const m of all) applyState(m, store.getState());
    expect(all.some((m, i) => m.position.distanceTo(before[i]) > 0.001)).toBe(true);
    store.getState().setExplode(0);
    for (const m of all) applyState(m, store.getState());
    expect(all.every((m, i) => m.position.equals(before[i]))).toBe(true);
  });

  it("does not let clicks reach what a cut has removed", () => {
    const bounds = new Box3().setFromObject(scene);
    const size = bounds.getSize(new Vector3()).z;
    const [centre, z] = [bounds.getCenter(new Vector3()), bounds.max.z - 0.5 * size];
    for (const from of [1, -1]) {
      placeSection(bounds, { axis: "z", depth: 0.5, hollow: false }, 0);
      const ray = new Raycaster(centre.clone().setZ(centre.z + from * 5), new Vector3(0, 0, -from));
      ray.layers.enableAll();
      limitToSection(ray, { axis: "z", depth: 0.5, hollow: false });
      expect(ray.intersectObject(scene).every((hit) => hit.point.z <= z + 1e-6)).toBe(true);
      limitToSection(ray, { axis: null, depth: 0.5, hollow: false });
      expect([ray.near, ray.far]).toEqual([0, Infinity]);
    }
  });

  it("highlights only the selection and fades the rest", () => {
    const [first, second] = STRUCTURES[model];
    store.getState().select(first.id);
    store.getState().setContextOpacity(0.2);
    const [a, b] = [first, second].map((s) => scene.getObjectByName(s.id) as Mesh<never, MeshStandardMaterial>);
    applyState(a, store.getState());
    applyState(b, store.getState());
    expect(a.material.opacity).toBe(1);
    expect(a.material.emissiveIntensity).toBeGreaterThan(0);
    expect(b.material.opacity).toBe(0.2);
    expect(b.material.emissiveIntensity).toBe(0);
  });

  it.runIf(model === "femaleBody")("keeps the bowel behind the abdominal wall", () => {
    const wall = STRUCTURES[model].filter((s) => /rectus abdominis|linea alba|(ex|in)ternal oblique|transversus abdominis/i.test(s.name));
    const layers = [...wall, getStructure("F_DIG_TRANSVERSE_COLON")!].map((s) => scene.getObjectByName(s.id)!);
    for (const x of [-0.05, -0.02, 0, 0.02, 0.05])
      for (const y of [0.18, 0.2, 0.22]) {
        const [front] = new Raycaster(new Vector3(x, y, 1), new Vector3(0, 0, -1)).intersectObjects(layers);
        expect(front.object.name, `${x}, ${y}`).toMatch(/^F_MUS/);
      }
  });

  it("matches anatomical orientation", () => {
    const centre = (id: string) => new Box3().setFromObject(scene.getObjectByName(id)!).getCenter(new Vector3());
    if (model === "body" || model === "femaleBody") {
      const f = model === "body" ? "" : "F_";
      expect(centre(`${f}SKE_LEFT_FEMUR`).x).toBeGreaterThan(centre(`${f}SKE_RIGHT_FEMUR`).x);
      expect(centre(`${f}SKE_FRONTAL_BONE`).y).toBeGreaterThan(centre(`${f}SKE_SACRUM`).y);
      expect(centre(`${f}SKE_BODY_OF_STERNUM`).z).toBeGreaterThan(centre(`${f}SKE_SIXTH_THORACIC_VERTEBRA`).z);
    } else if (model === "brain") {
      expect(centre("BRAIN_LEFT_THALAMUS").x).toBeGreaterThan(centre("BRAIN_RIGHT_THALAMUS").x);
      expect(centre("BRAIN_LEFT_FRONTAL_POLE").z).toBeGreaterThan(centre("BRAIN_LEFT_OCCIPITAL_POLE").z);
      expect(centre("BRAIN_LEFT_ATRIUM_OF_LATERAL_VENTRICLE").z).toBeLessThan(centre("BRAIN_LEFT_ANTERIOR_HORN_OF_LATERAL_VENTRICLE").z);
    } else if (model === "femalePelvis") {
      expect(centre("FPELVIS_LEFT_OVARY").x).toBeGreaterThan(centre("FPELVIS_RIGHT_OVARY").x);
    } else if (model === "lungs") {
      expect(centre("LUNG_LEFT_HILUM").x).toBeGreaterThan(centre("LUNG_RIGHT_HILUM").x);
    } else if (model === "heart") {
      expect(centre("CVS_LEFT_ATRIUM").x).toBeGreaterThan(centre("CVS_RIGHT_ATRIUM").x);
      expect(centre("CVS_LEFT_ATRIUM").y).toBeGreaterThan(centre("CVS_LEFT_VENTRICLE").y);
      expect(centre("CVS_RIGHT_VENTRICLE").z).toBeGreaterThan(centre("CVS_LEFT_ATRIUM").z);
    }
  });
});
