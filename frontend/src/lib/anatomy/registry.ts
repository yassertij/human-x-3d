import bodyRows from "@/data/body-structures.json";
import femaleRows from "@/data/female-structures.json";
import landmarks from "@/data/landmarks.json";
import namesFr from "@/data/names-fr.json";
import organRows from "@/data/organ-structures.json";
import { PROFILES } from "@/data/profiles";
import { REGION_FR, SYSTEM_INFO } from "@/data/systems";
import { trainingGroupOf } from "@/data/training";
import type { AnatomicalStructure, OrganProfile } from "./types";

const hra = (organ: string, doi: string, authors = "Browne & Schlehlein") => ({
  credit: `${authors}, 3D Reference Organ for ${organ}, HuBMAP, CC BY 4.0`,
  creditUrl: `https://doi.org/10.48539/${doi}`,
});

const BP3D = "BodyParts3D, © The Database Center for Life Science licensed under CC Attribution 4.0 International";
/** Parts read from Z-Anatomy. Its licence passes on to every model that contains one. */
const Z_ANATOMY = { credit: "Z-Anatomy, the open source atlas of anatomy, CC BY-SA 4.0, with cranial nerves by the University of Dundee, CAHID, CC BY 4.0", creditUrl: "https://www.z-anatomy.com" };

/** `detailOf` matches the names of the whole-body structures that lead to a detailed model. */
export type Sex = "male" | "female";
/** `sex` is absent on models used for both bodies. */
type Model = { label: string; labelFr: string; path: string; credit: string; creditUrl: string; sex?: Sex; detailOf?: RegExp };

export const MODELS = {
  body: { sex: "male",
    label: "Whole body", labelFr: "Corps entier",
    path: "/models/body.glb",
    credit: `${BP3D}. Ligaments, nerves, lymph nodes and some muscles: ${Z_ANATOMY.credit}. This model is shared under CC BY-SA 4.0`,
    creditUrl: "https://dbarchive.biosciencedbc.jp/en/bodyparts3d/lic.html",
  },
  brain: {
    label: "Brain", labelFr: "Cerveau", path: "/models/brain.glb", ...hra("Brain, Male", "HBM538.NKCT.649"),
    detailOf: /gyrus|gyri|cerebell|^pons|medulla ob|midbrain|thalamus|hippocamp|amygdala|caudate nucleus|putamen|pallidus|insula|corpus callosum|fornix|cerebral hemisphere|occipital lobe|parietal lobule/i,
  },
  heart: { sex: "male",
    label: "Heart", labelFr: "Cœur", path: "/models/heart.glb", ...hra("Heart, Male", "HBM564.WKNG.249", "Browne"),
    detailOf: /wall of (left atrium|right atrium|ventricles)|(mitral|tricuspid|aortic|pulmonary) valve|papillary/i,
  },
  eye: {
    label: "Eye (left)", labelFr: "Œil (gauche)", path: "/models/eye.glb", ...hra("Eye, Male, Left", "HBM769.RWTZ.963"),
    detailOf: /cornea|\biris|\blens|retina|sclera|(left|right) choroid$|vitreous|corona ciliaris|eyeball/i,
  },
  lungs: { sex: "male",
    label: "Lungs and bronchi", labelFr: "Poumons et bronches", path: "/models/lungs.glb", ...hra("Lung, Male", "HBM532.KLZD.394"),
    detailOf: /\blung$|bronchial tree|main bronchus/i,
  },
  liver: { sex: "male",
    label: "Liver", labelFr: "Foie", path: "/models/liver.glb", ...hra("Liver, Male", "HBM896.WMSL.867"),
    detailOf: /^hepatovenous|lobe of liver$|(antero|postero|infero|supero)\w+ segment$/i,
  },
  kidney: { sex: "male",
    label: "Kidney (left)", labelFr: "Rein (gauche)", path: "/models/kidney.glb", ...hra("Kidney, Male, Left", "HBM759.JKKF.434"),
    detailOf: /kidney$/i,
  },
  spinalCord: {
    label: "Spinal cord", labelFr: "Moelle épinière", path: "/models/spinalCord.glb", ...hra("Spinal Cord, Male", "HBM575.VDJW.494"),
    detailOf: /spinal cord$/i,
  },
  knee: { sex: "male",
    label: "Knee (left)", labelFr: "Genou (gauche)", path: "/models/knee.glb", ...hra("Knee, Male, Left", "HBM839.JJQF.873"),
    detailOf: /patella$|femur$|tibia$/i,
  },
  lymphNode: { label: "Lymph node", labelFr: "Ganglion lymphatique", path: "/models/lymphNode.glb", ...hra("Lymph Node, Male", "HBM532.TNXR.875", "Yao & Browne") },
  femalePelvis: { sex: "female", label: "Pelvis and reproductive organs", labelFr: "Bassin et organes reproducteurs", path: "/models/femalePelvis.glb", ...hra("Uterus, Female (with pelvis, ovaries, uterine tubes and bladder)", "HBM627.VTKD.892"),
    detailOf: /uterus|uterine (tube|segment)|ovary|^cervix|cervicovaginal|cervical os|cornua|fallopian/i,
  },
  breast: { sex: "female", label: "Breast (left)", labelFr: "Sein (gauche)", path: "/models/breast.glb", ...hra("Breast, Female, Left", "HBM533.BNJL.834", "Schlehlein"), detailOf: /breast/i },
  femaleBody: {
    sex: "female", label: "Whole body", labelFr: "Corps entier", path: "/models/femaleBody.glb",
    credit: `Female organs, pelvis, leg bones, spinal disks and skin: HuBMAP 3D Reference Organs (Browne, Schlehlein), CC BY 4.0. Other parts, reshaped to fit them: ${BP3D}, and ${Z_ANATOMY.credit}. This model is shared under CC BY-SA 4.0`,
    creditUrl: "https://humanatlas.io/3d-reference-library",
  },
  heartF: { sex: "female", label: "Heart", labelFr: "Cœur", path: "/models/heartF.glb", ...hra("Heart, Female", "HBM449.SHRV.225") },
  lungsF: { sex: "female", label: "Lungs and bronchi", labelFr: "Poumons et bronches", path: "/models/lungsF.glb", ...hra("Lung, Female", "HBM994.HXJP.575") },
  liverF: { sex: "female", label: "Liver", labelFr: "Foie", path: "/models/liverF.glb", ...hra("Liver, Female", "HBM599.GZLD.639") },
  kidneyF: { sex: "female", label: "Kidney (left)", labelFr: "Rein (gauche)", path: "/models/kidneyF.glb", ...hra("Kidney, Female, Left", "HBM449.JPXL.964") },
  kneeF: { sex: "female", label: "Knee (left)", labelFr: "Genou (gauche)", path: "/models/kneeF.glb", ...hra("Knee, Female, Left", "HBM892.RGKB.238") },
} satisfies Record<string, Model>;
export type ModelId = keyof typeof MODELS;
export const MODEL_IDS = Object.keys(MODELS) as ModelId[];

const modelInfo = (id: ModelId): Model => MODELS[id];
export const BODY: Record<Sex, ModelId> = { male: "body", female: "femaleBody" };
/** Muscle attachments, drawn on the bones of a body. Each mesh is named muscle__end__bone. */
export const ATTACHMENTS: Partial<Record<ModelId, string>> = { body: "/models/attachments.glb", femaleBody: "/models/femaleAttachments.glb" };
export const sexOf = (id: ModelId) => modelInfo(id).sex;
/** The models that belong with one body, whole body first. */
export const modelsFor = (sex: Sex) =>
  MODEL_IDS.filter((id) => (sexOf(id) ?? sex) === sex).sort((a, b) => Number(b === BODY[sex]) - Number(a === BODY[sex]));
/** The same organ in the other body; the whole body when there is none. */
export const counterpart = (id: ModelId, sex: Sex): ModelId =>
  modelsFor(sex).find((x) => modelInfo(x).label === modelInfo(id).label) ?? BODY[sex];

type Row = { id: string; name: string; system: string; region: string; sourceId: string; blood?: string; note?: string; adapted?: boolean; z?: string };

/** The male body's rows, except those that only exist in a man or that a real female mesh replaces. */
const femaleBodyRows = (): Row[] => {
  const real = new Set(femaleRows.structures.map((r) => r.id));
  const maleOnly = new Set(femaleRows.maleOnly);
  const adapted = bodyRows.filter((r) => !maleOnly.has(r.id) && !real.has(`F_${r.id}`)).map((r) => ({ ...r, id: `F_${r.id}`, adapted: true }));
  return [...adapted, ...femaleRows.structures];
};

/** `names-fr.json` is keyed by the name without its side. "@m" and "@f" mark where the side goes, and its gender. */
export function frenchName(name: string) {
  const names = namesFr as Record<string, string>;
  const plain = name.replace(/\b(left|right) /gi, "");
  const french = names[name] ?? names[plain[0].toUpperCase() + plain.slice(1)];
  const side = /\b(left|right)\b/i.exec(name)?.[1].toLowerCase();
  if (!french) return name;
  if (!side) return french.replace(/(, côté)? @[mf]/g, "");
  if (!french.includes("@")) return `${french}, côté ${side === "left" ? "gauche" : "droit"}`;
  return french.replace(/@([mf])/g, (_, gender) => (side === "left" ? "gauche" : gender === "f" ? "droite" : "droit"));
}

const toStructures = (rows: Row[], model: ModelId) => {
  const shades = new Map<string, number>();
  const { path, credit, creditUrl } = MODELS[model];
  return rows.map(({ id, name, system, region, sourceId, blood, note, adapted, z }) => {
    const pair = name.toLowerCase().replace(/\b(left|right) /, "");
    if (!shades.has(pair)) shades.set(pair, shades.size);
    return {
      id, name, nameFr: frenchName(name), system, region, sourceId, blood, note, adapted,
      group: system === "muscular" ? trainingGroupOf(name)?.id : undefined,
      shade: shades.get(pair)!,
      modelPath: path,
      ...(z ? Z_ANATOMY : { credit, creditUrl }),
    } as unknown as AnatomicalStructure;
  });
};
const rowsOf = (model: ModelId): Row[] =>
  model === "body" ? bodyRows : model === "femaleBody" ? femaleBodyRows() : organRows.filter((r) => r.model === model);

export const STRUCTURES = Object.fromEntries(
  MODEL_IDS.map((model) => [model, toStructures(rowsOf(model), model)]),
) as Record<ModelId, AnatomicalStructure[]>;
export const ALL_STRUCTURES = Object.values(STRUCTURES).flat();

const byId = new Map(ALL_STRUCTURES.map((s) => [s.id, s]));

/** The muscles of a training group in one body. */
export const musclesOf = (group: string, sex: Sex) => STRUCTURES[BODY[sex]].filter((s) => s.group === group);
export const getStructure = (id: string | null) => (id ? byId.get(id) : undefined);
export type BodySide = "LEFT" | "RIGHT";
export const sideOf = (name: string) => /\b(left|right)\b/i.exec(name)?.[1].toUpperCase() as BodySide | undefined;
export const withoutSide = (name: string) => name.toLowerCase().replace(/\b(left|right) /g, "");
/** Parts of the skeletal system that hide the surface of the bones. */
export const COVERS_BONE = /ligament|membrane|labrum|retinaculum|bursa|fat pad|zona|oblique cord|articular disk|nucleus pulposus/i;
/** The nerve or vessel with this name, without its side, that serves a structure: same body, same side. */
export const partNamed = (name: string, near: AnatomicalStructure) => {
  const matches = STRUCTURES[modelOf(near)].filter((s) => withoutSide(s.name) === name.toLowerCase());
  const side = /\b(left|right)\b/i.exec(near.name)?.[1].toLowerCase();
  return matches.find((s) => side && s.name.toLowerCase().includes(side)) ?? matches[0];
};
/** The named points of a bone: English, French, then where it is in the model. */
export type Landmark = [string, string, number, number, number];
export const landmarksOf = (id: string | null) => (id && (landmarks as unknown as Record<string, Landmark[]>)[id]) || [];
/** Profiles name the male ids. The female ones only add a prefix. */
export const getProfile = (id: string): OrganProfile | undefined => PROFILES.find((p) => p.covers.test(id.replace(/^F_/, "")));
export const modelOf = (structure: AnatomicalStructure) =>
  MODEL_IDS.find((id) => MODELS[id].path === structure.modelPath)!;
/** The detailed model that shows the inside of a whole-body structure, if there is one. */
export const detailedModelOf = (structure: AnatomicalStructure) => {
  const sex = sexOf(modelOf(structure));
  if (!sex || BODY[sex] !== modelOf(structure)) return undefined;
  const id = MODEL_IDS.find((id) => modelInfo(id).detailOf?.test(structure.name) && (sexOf(id) !== "female" || sex === "female"));
  return id && (sexOf(id) ?? sex) !== sex ? counterpart(id, sex) : id;
};

const fold = (text: string) => text.normalize("NFD").replace(/\p{M}/gu, "").replace(/œ/gi, "oe").replace(/æ/gi, "ae").toLowerCase();
const searchText = new Map(
  ALL_STRUCTURES.map((s) => [s.id, fold(`${s.name} ${s.nameFr} ${SYSTEM_INFO[s.system].label} ${SYSTEM_INFO[s.system].labelFr} ${s.region} ${REGION_FR[s.region]} ${s.sourceId}`)]),
);
/** Every word of the query must appear in the French or English name, the system, the region or the source id. */
export function searchStructures(structures: AnatomicalStructure[], query: string) {
  const words = fold(query).split(/\s+/).filter(Boolean);
  return structures.filter((s) => words.every((word) => searchText.get(s.id)!.includes(word)));
}

/** Curated links when a profile exists, otherwise neighbours in the same system and region. */
export function relatedStructures(structure: AnatomicalStructure) {
  const profile = getProfile(structure.id);
  if (profile) {
    const prefix = sexOf(modelOf(structure)) === "female" ? "F_" : "";
    // Links stay on the side of the body that is being looked at. A part this body does not have is left out.
    const side = /\b(left|right)\b/i.exec(structure.name)?.[1].toUpperCase();
    const items = profile.relatedIds.flatMap((id) => (side && byId.get(prefix + id.replace(/LEFT|RIGHT/, side))) || byId.get(prefix + id) || []);
    return { curated: true, items: [...new Set(items)].filter((s) => s !== structure) };
  }
  const items = STRUCTURES[modelOf(structure)]
    .filter((s) => s.id !== structure.id && s.system === structure.system && (structure.group ? s.group === structure.group : s.region === structure.region))
    .slice(0, 8);
  return { curated: false, items };
}

