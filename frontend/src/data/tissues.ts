import type { AnatomicalStructure, SystemId } from "@/lib/anatomy/types";

export type Tissue = "muscle" | "fibrous" | "bone" | "cartilage" | "vessel" | "nerve" | "organ" | "skin" | "clear";
type Look = readonly [Tissue, string];

const BILE: Look = ["organ", "#5f8a45"];
const BRAIN: Look = ["organ", "#d9b1a2"];
const BOWEL: Look = ["organ", "#cf9480"];
/** Close to the colours of fresh tissue, except for oxygen-poor blood, drawn blue by convention. The first match wins. */
const LOOKS: [RegExp, Look][] = [
  [/spinal cord/i, ["nerve", "#ebe1d0"]],
  [/renal column/i, ["organ", "#8f4636"]],
  [/conjunctiva|(aqueous|vitreous) humor/i, ["clear", "#ffffff"]],
  [/^pupil$/i, ["organ", "#17110f"]],
  [/macula lutea/i, ["organ", "#c08a3c"]],
  [/fovea$/i, ["organ", "#8a4a26"]],
  [/optic disc/i, ["nerve", "#efd6a6"]],
  [/ciliary (body|muscle|processes)|trabecular/i, ["muscle", "#6b4634"]],
  [/schlemm/i, ["vessel", "#8c9dc4"]],
  [/corneo scleral/i, ["cartilage", "#dcd6c8"]],
  [/renal papilla/i, ["organ", "#c68b78"]],
  [/renal pyramid/i, ["organ", "#6a2b28"]],
  [/kidney capsule/i, ["organ", "#96503f"]],
  [/hilum of kidney/i, ["organ", "#dcb98c"]],
  [/bronchopulmonary segment/i, ["organ", "#dba19b"]],
  [/hilum/i, ["organ", "#c99086"]],
  [/diaphragmatic surface|impression of liver|porta hepatis/i, ["organ", "#7d3428"]],
  [/enthesis/i, ["fibrous", "#d5c5a4"]],
  [/areola|areolar|nipple/i, ["skin", "#b06f5e"]],
  [/lactiferous/i, ["organ", "#ecd3b4"]],
  [/mammary lobes/i, ["organ", "#d99a8b"]],
  [/^fat$/i, ["organ", "#e8c878"]],
  [/fimbriae|infundibulum$/i, ["organ", "#d98579"]],
  [/lymphatic vessel/i, ["vessel", "#c5cc96"]],
  [/capsule of lymph/i, ["fibrous", "#cfc08f"]],
  [/follicles/i, ["organ", "#d9b9a4"]],
  [/paracortex/i, ["organ", "#c79a72"]],
  [/medulla of lymph/i, ["organ", "#a86a58"]],
  [/blood vessels/i, ["vessel", "#c4372d"]],
  [/optic (tract|chiasm)|white matter|corpus callosum|internal capsule|fornix|commissure|peduncle|brachium|stria|fascicul|column$/i, ["nerve", "#ebe1d0"]],
  [/tooth$/i, ["cartilage", "#f3ebd8"]],
  [/ligament|membrane|labrum|retinaculum|aponeurosis|iliotibial|fascia lata|raphe|linea alba|tendon$|tendinous|calcaneal tendon|conus elasticus|falx|tentorium|oblique cord|zona orbicularis/i, ["fibrous", "#ddd2bd"]],
  [/cartilage|pulposus|\bdis[ck]\b|menisc|epiglottis|tarsal plate/i, ["cartilage", "#cddad9"]],
  [/fat pad|breast, fat/i, ["organ", "#e8c878"]],
  [/bursa|sheath/i, ["cartilage", "#a5c9d3"]],
  [/liver|hepatovenous|(antero|postero|infero|supero)\w+ segment$/i, ["organ", "#7d3428"]],
  [/biliary|gallbladder|(hepatic|cystic|bile) duct|duct of caudate/i, BILE],
  [/pancrea/i, ["organ", "#dfb47c"]],
  [/tongue/i, ["organ", "#c4635a"]],
  [/gingiva|palate|uvula|lips/i, ["organ", "#d17f78"]],
  [/parotid|sublingual|submandibular|lacrimal gland/i, ["organ", "#dcab88"]],
  [/mesentery|mesoappendix|mesocolon|omentum/i, ["organ", "#e6c488"]],
  [/taenia/i, ["fibrous", "#dcbfa8"]],
  [/stomach|esophagus/i, ["organ", "#cb8573"]],
  [/colon|c(a)?ecum|rectum|appendix|colic flexure/i, ["organ", "#bd8a72"]],
  [/nasopharynx|oropharynx|laryngopharynx|sinus$|ethmoidal cells/i, ["cartilage", "#aed2e2"]],
  [/mucosa/i, ["organ", "#cc7a75"]],
  [/\blung$/i, ["organ", "#dba19b"]],
  [/bronch|trachea/i, ["cartilage", "#e2cdc0"]],
  [/kidney|renal (cortex|column)/i, ["organ", "#833c30"]],
  [/ureter|renal pelvis|urethra/i, ["organ", "#dcb7a0"]],
  [/bladder/i, ["organ", "#d5a08e"]],
  [/spleen/i, ["organ", "#6c2d3b"]],
  [/tonsil|thymus/i, ["organ", "#d79c92"]],
  [/\bnodes?\b/i, ["organ", "#a9b06a"]],
  [/parathyroid|adrenal/i, ["organ", "#dda94e"]],
  [/thyroid gland/i, ["organ", "#a8493d"]],
  [/pituitary|pineal/i, ["organ", "#d6907e"]],
  [/ovary|testis|epididymis|deferent|seminal|ejaculatory/i, ["organ", "#e3cbb6"]],
  [/uter(us|ine)|cervix|cervical os|cervicovaginal|cornua|fallopian|prostate/i, ["organ", "#c97f78"]],
  [/penis/i, ["organ", "#cf9786"]],
  [/breast/i, ["organ", "#dfae9c"]],
  [/^hair|^eyebrow/i, ["skin", "#4a3728"]],
  [/cornea|vitreous|\blens$|chamber/i, ["clear", "#ffffff"]],
  [/sclera/i, ["cartilage", "#efede6"]],
  [/\biris$/i, ["organ", "#6d5138"]],
  [/retina|choroid|ciliaris/i, ["organ", "#b0503c"]],
  [/ventricle|aqueduct|interventricular foramen|central canal|lacrimal/i, ["cartilage", "#a9cbdb"]],
  [/nerve|plexus|ganglion|ganglia|chorda|cauda equina|trunk/i, ["nerve", "#e9d48a"]],
];
const SYSTEM: Record<SystemId, Look> = {
  skeletal: ["bone", "#e6dabd"], muscular: ["muscle", "#a03a2f"], cardiovascular: ["organ", "#a83f33"], respiratory: ["cartilage", "#dfd6c4"],
  nervous: BRAIN, digestive: BOWEL, urinary: BOWEL, endocrine: BOWEL, lymphatic: BOWEL, reproductive: BOWEL, integumentary: ["skin", "#dcae93"],
};

/** The tissue a structure is made of, and its natural colour. */
export function lookOf({ name, system, blood }: AnatomicalStructure): Look {
  if (blood) return ["vessel", blood === "oxygenated" ? "#c4372d" : "#4c68ac"];
  if (system === "cardiovascular") return /valve/i.test(name) ? ["fibrous", "#e2cab2"] : SYSTEM.cardiovascular;
  const found = LOOKS.find(([pattern]) => pattern.test(name))?.[1];
  // A muscle named after a tendon or an organ stays a muscle.
  return found && (system !== "muscular" || ["fibrous", "cartilage"].includes(found[0])) ? found : SYSTEM[system];
}
