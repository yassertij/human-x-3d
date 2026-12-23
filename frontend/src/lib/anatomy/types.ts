export const SYSTEMS = [
  "skeletal", "muscular", "cardiovascular", "respiratory", "nervous",
  "digestive", "urinary", "endocrine", "lymphatic", "reproductive", "integumentary",
] as const;
export type SystemId = (typeof SYSTEMS)[number];

export const REGIONS = ["head", "neck", "thorax", "abdomen", "pelvis", "upper limb", "lower limb"] as const;
/** The skin is one mesh around everything, so it belongs to no single region. */
export type Region = (typeof REGIONS)[number] | "whole body";

/** One independently selectable mesh. `id` is also the node name inside the GLB. */
export interface AnatomicalStructure {
  id: string;
  name: string;
  nameFr: string;
  system: SystemId;
  region: Region;
  modelPath: string;
  /** Who made this mesh, and where. */
  credit: string;
  creditUrl: string;
  /** Ontology id in the source dataset (FMA or UBERON); empty when the source gives none. */
  sourceId: string;
  /** Same number for a left/right pair, so both sides get the same shade. */
  shade: number;
  /** Blood carried by a vessel or heart chamber. */
  blood?: "oxygenated" | "deoxygenated";
  /** Something the reader must know about this mesh, such as a corrected source label. */
  note?: string;
  /** Female body only: this is the male mesh, reshaped, because no female one exists. */
  adapted?: boolean;
  /** Training group of a muscle that sport can develop. */
  group?: string;
}

export type ExplanationLevel = "beginner" | "intermediate" | "advanced";

/** The part of a profile that is written in each language. */
export interface ProfileText {
  subject: string;
  classification: string;
  location: string;
  morphology: string;
  functions: string[];
  explanation: Record<ExplanationLevel, string>;
  vascularization: string;
  innervation: string;
  clinicalRelevance: string;
  pathologies: string[];
}

export interface OrganProfile extends ProfileText {
  scientificName: string;
  references: ReferenceId[];
  /** Matches the ids of the structures this profile describes. The first profile that matches wins. */
  covers: RegExp;
  /** Structures worth looking at next. */
  relatedIds: string[];
}

export interface Reference {
  title: string;
  source: string;
  url: string;
}
export type ReferenceId = keyof typeof import("@/data/references").REFERENCES;
