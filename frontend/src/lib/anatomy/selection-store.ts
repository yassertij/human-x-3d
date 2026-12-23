import { create } from "zustand";
import { HEART_PARTS } from "@/data/heart";
import type { TrainingGroup } from "@/data/training";
import { counterpart, BODY, COVERS_BONE, getStructure, landmarksOf, modelOf, musclesOf, sexOf, type ModelId, type Sex } from "./registry";
import type { Space } from "./move-model";
import { isBone, roleIn, type Playing } from "./movement";
import { SYSTEMS, type AnatomicalStructure, type Region, type SystemId } from "./types";

export type ViewDirection = "front" | "back" | "left" | "right" | "top";
/** `target: null` frames the whole model. `point` turns to one place on the target. `space` is the room a movement takes. A new object means "move the camera now". */
export type CameraRequest = { target: string | null; group?: string; direction?: ViewDirection; point?: readonly number[]; clearest?: boolean; space?: Space };
/** The three sides of the information panel. */
export type Side = "medical" | "sport" | "health";

/** "natural": close to real tissue. "system": every part has a shade of its system's colour. "parts": every part has its own colour. "xray": see-through, denser at the edges and in the bones. */
export type ColorMode = "natural" | "system" | "parts" | "xray";
export type Backdrop = "light" | "white" | "dark";
/**
 * Cut through the model. `depth` is the fraction removed: from the left (x), the top (y) or the front (z).
 * `hollow` shows the inside of surfaces instead of filling the parts that are cut.
 */
export type Section = { axis: "x" | "y" | "z" | null; depth: number; hollow: boolean };

interface State {
  /** Which body is on screen. It is kept while a model shared by both, such as the brain, is open. */
  sex: Sex;
  model: ModelId;
  selectedId: string | null;
  hoveredId: string | null;
  isolated: boolean;
  hiddenSystems: SystemId[];
  /** Structures removed one at a time ("dissection"), in order, so they can be put back. */
  removedIds: string[];
  /** Opacity of everything except the selection. */
  contextOpacity: number;
  region: Region | null;
  colorMode: ColorMode;
  labels: boolean;
  /** Muscle attachments drawn on the bones, with only the skeleton and the selected part around them. */
  attachments: boolean;
  /** The landmark of the selected bone that is shown, by its place in `landmarksOf`. */
  landmark: number | null;
  /** How far parts are moved away from the centre: 0 is their real position. */
  explode: number;
  section: Section;
  /** The movement on screen: only the bones and the muscles that take part are shown. Choosing a part ends it. */
  movement: Playing | null;
  /** The beating heart, cut open or whole. Only the heart is shown, and choosing a part ends it. */
  heart: "open" | "whole" | null;
  /** The microscope drawing shown over the 3D view. Whatever moves the camera closes it. */
  micro: string | null;
  camera: CameraRequest;
  /** Kept from one structure to the next, like the background and the slow turn. */
  side: Side;
  backdrop: Backdrop;
  turning: boolean;
}

interface Actions {
  openModel: (model: ModelId) => void;
  setSex: (sex: Sex) => void;
  select: (id: string | null) => void;
  /** Selects a part chosen by its name, and fades what may cover it. */
  find: (id: string) => void;
  /** Shows a whole muscle group through the rest of the body, on the sport side. */
  openGroup: (group: TrainingGroup) => void;
  setSide: (side: Side) => void;
  hover: (id: string | null) => void;
  setIsolated: (isolated: boolean) => void;
  toggleSystem: (system: SystemId) => void;
  onlySystem: (system: SystemId) => void;
  setRegion: (region: Region | null) => void;
  setColorMode: (colorMode: ColorMode) => void;
  setLabels: (labels: boolean) => void;
  setAttachments: (attachments: boolean) => void;
  showLandmark: (landmark: number) => void;
  setExplode: (explode: number) => void;
  setSection: (section: Section) => void;
  setBackdrop: (backdrop: Backdrop) => void;
  setTurning: (turning: boolean) => void;
  hideSystems: (systems: SystemId[]) => void;
  openMicro: (micro: string | null) => void;
  setMovement: (movement: Playing | null) => void;
  setHeart: (heart: State["heart"]) => void;
  frame: (space: Space) => void;
  removeSelected: () => void;
  undoRemove: () => void;
  setContextOpacity: (opacity: number) => void;
  view: (direction: ViewDirection) => void;
  reset: () => void;
}

const initial: Omit<State, "sex" | "model" | "camera" | "side" | "backdrop" | "turning"> = {
  selectedId: null,
  hoveredId: null,
  isolated: false,
  hiddenSystems: ["integumentary"], // the skin would cover everything else
  removedIds: [],
  contextOpacity: 1,
  region: null,
  colorMode: "natural",
  labels: false,
  attachments: false,
  landmark: null,
  explode: 0,
  section: { axis: null, depth: 0.5, hollow: false },
  movement: null,
  heart: null,
  micro: null,
};
/** Organs whose cavities matter more than the thickness of their walls. */
const isHollow = (model: ModelId) => /^(heart|lungs|lymphNode)/.test(model);

export const useSelection = create<State & Actions>()((set, get) => ({
  ...initial,
  sex: "male",
  model: "body",
  camera: { target: null, direction: "front" },
  side: "medical",
  backdrop: "light",
  turning: false,

  openModel: (model) =>
    set({ ...initial, model, sex: sexOf(model) ?? get().sex, section: { ...initial.section, hollow: isHollow(model) }, camera: { target: null, direction: "front" } }),
  setSex: (sex) => {
    if (sex === get().sex) return;
    const { selectedId, model, openModel, select } = get();
    openModel(counterpart(model, sex));
    set({ sex });
    // Stay on the same structure when the other body has it.
    const same = selectedId && getStructure(sex === "female" ? `F_${selectedId}` : selectedId.replace(/^F_/, ""));
    if (same) select(same.id);
  },
  select: (id) => {
    if (id === null) return set({ selectedId: null, isolated: false, landmark: null });
    const structure = getStructure(id);
    if (!structure) return;
    const model = modelOf(structure);
    if (model !== get().model) get().openModel(model);
    // Selecting from search or a related link must reveal the structure if it was hidden.
    set((s) => ({
      selectedId: id,
      landmark: null,
      micro: null,
      movement: null,
      heart: null,
      hiddenSystems: s.attachments ? s.hiddenSystems : s.hiddenSystems.filter((x) => x !== structure.system),
      region: s.region === structure.region ? s.region : null,
      removedIds: s.removedIds.filter((x) => x !== id),
      camera: { target: id },
    }));
  },
  find: (id) => {
    get().select(id);
    set((s) => ({ camera: { target: id, clearest: true }, ...(s.contextOpacity === 1 && !s.attachments && { contextOpacity: 0.15 }) }));
  },
  openGroup: ({ id: group, view: direction, lead }) => {
    const model = BODY[get().sex];
    const first = musclesOf(group, get().sex).find((s) => s.name.toLowerCase().includes(lead.toLowerCase()));
    if (!first) return;
    if (model !== get().model) get().openModel(model);
    set({
      ...initial, selectedId: first.id, side: "sport", contextOpacity: 0.15,
      hiddenSystems: SYSTEMS.filter((x) => x !== "muscular" && x !== "skeletal"),
      camera: { target: first.id, group, direction },
    });
  },
  setSide: (side) => set({ side }),
  hover: (hoveredId) => set({ hoveredId }),
  setIsolated: (isolated) => set((s) => ({ isolated: isolated && s.selectedId !== null })),
  toggleSystem: (system) =>
    set((s) => {
      const hiding = !s.hiddenSystems.includes(system);
      const deselect = hiding && getStructure(s.selectedId)?.system === system;
      return {
        hiddenSystems: hiding ? [...s.hiddenSystems, system] : s.hiddenSystems.filter((x) => x !== system),
        ...(deselect && { selectedId: null, isolated: false }),
      };
    }),
  onlySystem: (system) =>
    set((s) => ({
      hiddenSystems: SYSTEMS.filter((x) => x !== system),
      micro: null,
      camera: { target: null },
      ...(getStructure(s.selectedId)?.system !== system && { selectedId: null, isolated: false }),
    })),
  setRegion: (region) =>
    set((s) => ({
      region,
      micro: null,
      camera: { target: null },
      ...(region && getStructure(s.selectedId)?.region !== region && { selectedId: null, isolated: false }),
    })),
  setColorMode: (colorMode) => set({ colorMode }),
  setLabels: (labels) => set({ labels }),
  setAttachments: (attachments) =>
    set({ attachments, isolated: false, explode: 0, contextOpacity: 1, hiddenSystems: attachments ? SYSTEMS.filter((x) => x !== "skeletal") : initial.hiddenSystems }),
  showLandmark: (landmark) =>
    set((s) => {
      const point = landmarksOf(s.selectedId)[landmark]?.slice(2) as number[] | undefined;
      return point ? { landmark, isolated: true, camera: { target: s.selectedId, point } } : s;
    }),
  setExplode: (explode) => set({ explode }),
  // A new cut is looked at from the front.
  setSection: (section) => set((s) => ({ section, ...(section.axis && section.axis !== s.section.axis && { camera: { target: s.selectedId, direction: ({ x: "left", y: "top", z: "front" } as const)[section.axis] } }) })),
  setBackdrop: (backdrop) => set({ backdrop }),
  setTurning: (turning) => set({ turning }),
  hideSystems: (hiddenSystems) => set((s) => ({ hiddenSystems, ...(hiddenSystems.includes(getStructure(s.selectedId)?.system as SystemId) && { selectedId: null, isolated: false }) })),
  openMicro: (micro) => set({ micro }),
  setMovement: (movement) => set((s) => ({ movement, heart: null, hoveredId: null, micro: null, ...(!movement && { camera: { target: s.selectedId } }) })),
  setHeart: (heart) => {
    const { sex, model, openModel } = get();
    if (heart && model !== BODY[sex]) openModel(BODY[sex]);
    set((s) => ({ heart, movement: null, hoveredId: null, micro: null, ...(!heart && { camera: { target: s.selectedId } }) }));
  },
  frame: (space) => set({ camera: { target: null, space } }),
  removeSelected: () =>
    set((s) => (s.selectedId ? { removedIds: [...s.removedIds, s.selectedId], selectedId: null, isolated: false } : s)),
  undoRemove: () => set((s) => ({ removedIds: s.removedIds.slice(0, -1) })),
  setContextOpacity: (contextOpacity) => set({ contextOpacity }),
  view: (direction) => set((s) => ({ camera: { target: s.selectedId, direction } })),
  reset: () => set({ ...initial, section: { ...initial.section, hollow: isHollow(get().model) }, camera: { target: null, direction: "front" } }),
}));

export function isVisible(state: State, structure: AnatomicalStructure) {
  if (state.heart) return HEART_PARTS.test(structure.id);
  if (state.movement) return isBone(structure) || roleIn(state.movement, structure) !== undefined;
  if (state.isolated) return structure.id === state.selectedId;
  if ((state.region && structure.region !== state.region) || state.removedIds.includes(structure.id)) return false;
  if (state.attachments) {
    // The two cartilages of the larynx that carry muscles count as bones here.
    if (structure.id === state.selectedId || /^(thyroid|cricoid) cartilage$/i.test(structure.name)) return true;
    if (COVERS_BONE.test(structure.name)) return false;
  }
  return !state.hiddenSystems.includes(structure.system);
}
