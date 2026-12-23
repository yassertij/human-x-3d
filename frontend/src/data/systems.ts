import type { AnatomicalStructure, Region, SystemId } from "@/lib/anatomy/types";

/** Display settings, plus what the integrated models do not contain yet. */
export const SYSTEM_INFO: Record<SystemId, { label: string; labelFr: string; color: string; missing: string[]; missingFr: string[] }> = {
  skeletal: {
    label: "Bones and joints", labelFr: "Os et articulations", color: "#e6dcc3",
    missing: ["Joint capsules", "Wisdom teeth"], missingFr: ["Capsules articulaires", "Dents de sagesse"],
  },
  muscular: {
    label: "Muscles", labelFr: "Muscles", color: "#b5483f",
    missing: ["Muscles of the ears", "Most fasciae", "Most tendons as separate parts"],
    missingFr: ["Muscles des oreilles", "La plupart des fascias", "La plupart des tendons en pièces séparées"],
  },
  cardiovascular: { label: "Heart and vessels", labelFr: "Cœur et vaisseaux", color: "#d8343f", missing: ["Capillaries", "Layers of the vessel walls"], missingFr: ["Capillaires", "Couches de la paroi des vaisseaux"] },
  respiratory: { label: "Breathing", labelFr: "Respiration", color: "#e39a9f", missing: ["Pleura", "Alveoli in 3D (see the microscope)"], missingFr: ["Plèvre", "Alvéoles en 3D (voir le microscope)"] },
  nervous: {
    label: "Nerves and senses", labelFr: "Nerfs et sens", color: "#e8c66a",
    missing: ["Phrenic and inferior gluteal nerves", "Inner and middle ear", "Neurons"],
    missingFr: ["Nerfs phrénique et glutéal inférieur", "Oreille interne et moyenne", "Neurones"],
  },
  digestive: { label: "Digestion", labelFr: "Digestion", color: "#c98a5b", missing: ["Greater omentum and peritoneum", "Layers of the gut wall in 3D (see the microscope)"], missingFr: ["Grand omentum et péritoine", "Couches de la paroi du tube digestif en 3D (voir le microscope)"] },
  urinary: { label: "Kidneys and urine", labelFr: "Reins et urine", color: "#a8553a", missing: ["Nephrons in 3D (see the microscope)", "Urethra (woman)"], missingFr: ["Néphrons en 3D (voir le microscope)", "Urètre (femme)"] },
  endocrine: { label: "Hormones", labelFr: "Hormones", color: "#7fb8d6", missing: ["Inside of the glands"], missingFr: ["Intérieur des glandes"] },
  lymphatic: { label: "Lymph and immunity", labelFr: "Lymphe et immunité", color: "#8a6bb8", missing: ["Lymphatic vessels of the whole body", "Bone marrow"], missingFr: ["Vaisseaux lymphatiques du corps entier", "Moelle osseuse"] },
  reproductive: { label: "Reproduction", labelFr: "Reproduction", color: "#d79ab8", missing: ["Vagina and vulva"], missingFr: ["Vagin et vulve"] },
  integumentary: { label: "Skin", labelFr: "Peau", color: "#d9a98a", missing: ["Skin layers", "Nails", "Hair (woman)"], missingFr: ["Couches de la peau", "Ongles", "Cheveux (femme)"] },
};

export const REGION_FR: Record<Region, string> = {
  head: "tête", neck: "cou", thorax: "thorax", abdomen: "abdomen", pelvis: "bassin",
  "upper limb": "membre supérieur", "lower limb": "membre inférieur", "whole body": "corps entier",
};

const VENOUS = "#4f74c4";
const BILE = "#6d9445";
const VALVE = "#f0dfb0";
const PAPILLARY = "#e59a7c";
/** Structures that need to stand out from their system. Oxygen-poor blood is blue by convention. */
const COLORS: Record<string, string> = {
  CVS_RIGHT_ATRIUM: "#6f8fd6",
  CVS_RIGHT_VENTRICLE: VENOUS,
  CVS_LEFT_ATRIUM: "#ea6a6f",
  CVS_INTERVENTRICULAR_SEPTUM: "#a65c94",
  CVS_MITRAL_VALVE: VALVE,
  CVS_TRICUSPID_VALVE: VALVE,
  CVS_AORTIC_VALVE: VALVE,
  CVS_PULMONARY_VALVE: VALVE,
  CVS_LV_ANTERIOR_PAPILLARY_MUSCLE: PAPILLARY,
  CVS_LV_ANTEROLATERAL_PAPILLARY_HEAD: PAPILLARY,
  CVS_LV_POSTEROMEDIAL_PAPILLARY_HEAD: PAPILLARY,
  CVS_RV_SEPTAL_PAPILLARY_MUSCLE: PAPILLARY,
  CVS_RV_POSTERIOR_PAPILLARY_MUSCLE: PAPILLARY,
  DIG_GALLBLADDER: BILE,
};
/** The same for groups of structures, matched by name. */
const GROUPS: [RegExp, string][] = [
  [/biliary tree|(hepatic|cystic) duct|duct of caudate/i, BILE],
  [/^hepatovenous|lobe of liver$|^(left|right) (antero|postero|infero|supero)\w+ segment$/i, "#8f4030"],
  [/pancreas$/i, "#dcb574"],
  [/^hair|^eyebrow/i, "#4a3728"],
  [/sclera$|cornea$|vitreous/i, "#e9e6df"],
];

export const baseColorOf = ({ id, name, system, blood }: AnatomicalStructure) =>
  COLORS[id.replace(/^F_/, "")] ??
  (blood === "deoxygenated" ? VENOUS : (GROUPS.find(([pattern]) => pattern.test(name))?.[1] ?? SYSTEM_INFO[system].color));
