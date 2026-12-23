import { AdditiveBlending, Box3, Color, DoubleSide, FrontSide, NormalBlending, Plane, Vector3, type Intersection, type Mesh, type MeshStandardMaterial, type Object3D, type Raycaster } from "three";
import { lookOf } from "@/data/tissues";
import { useQuiz } from "@/lib/quiz/quiz-store";
import { colorOf } from "./color";
import { ROLE_COLORS, roleIn } from "./movement";
import { getStructure } from "./registry";
import { isVisible, useSelection, type Section } from "./selection-store";
import { CAP_DEPTH, cutFill, xray } from "./tissue-material";

type State = ReturnType<typeof useSelection.getState>;
const HIGHLIGHT = new Color("#00a99d");
const GROUP = new Color("#7fd6cd");
const WHITE = new Color("#ffffff");
const TENDON = new Color("#ddd2bd");

/** The cut. Everything on its negative side is removed. One viewer is on screen at a time, so one plane is enough. */
export const sectionPlane = new Plane();
export const CUT = [sectionPlane];

/** Remembers where every part belongs, so the exploded view can move parts out and back. */
export function prepareModel(scene: Object3D) {
  scene.updateWorldMatrix(true, true);
  const bounds = new Box3().setFromObject(scene);
  const middle = bounds.getCenter(new Vector3());
  scene.traverse((o) => {
    if (!(o as Mesh).isMesh) return;
    o.userData.home = o.position.clone();
    o.userData.out = new Box3().setFromObject(o).getCenter(new Vector3()).sub(middle);
  });
  return bounds;
}

/** Places the cut inside `bounds`, the box around the model with every part in its real position. */
export function placeSection(bounds: Box3, { axis, depth, hollow }: Section, explode: number) {
  cutFill.value = !hollow;
  if (!axis) return;
  const middle = bounds.getCenter(new Vector3())[axis];
  const half = ((bounds.max[axis] - bounds.min[axis]) / 2) * (1 + explode);
  sectionPlane.normal.set(0, 0, 0)[axis] = -1;
  sectionPlane.constant = middle + half - depth * 2 * half;
}

/** Stops a ray from hitting what the cut has removed: clipping only happens on the graphics card. */
export function limitToSection(raycaster: Raycaster, { axis }: Section) {
  raycaster.near = 0;
  raycaster.far = Infinity;
  if (!axis) return;
  const { origin, direction } = raycaster.ray;
  const distance = sectionPlane.distanceToPoint(origin);
  const approach = sectionPlane.normal.dot(direction);
  const crossing = -distance / approach;
  if (distance < 0) raycaster.near = approach > 0 ? crossing : Infinity;
  else if (approach < 0) raycaster.far = crossing;
}

/** A cut is drawn filled, in front of what is behind it. This puts each part's first hit in the order they are seen. */
export function seenOrder(hits: Intersection[], { ray }: Raycaster, { axis, hollow }: Section) {
  const cut = axis && !hollow && ray.distanceToPlane(sectionPlane);
  if (!cut) return hits;
  const seen = ({ distance, face }: Intersection) =>
    distance > cut && face && ray.direction.dot(face.normal) > 0 ? cut + CAP_DEPTH * (distance - cut) : distance;
  return hits.sort((a, b) => seen(a) - seen(b));
}

/** During a movement or a heartbeat, nothing is selected, spread or see-through, and only the heart can be cut. */
export const shown = (state: State): State =>
  state.movement || state.heart
    ? { ...state, selectedId: null, hoveredId: null, contextOpacity: 1, explode: 0, section: { axis: state.heart === "open" ? "z" : null, depth: 0, hollow: false } }
    : state;

/** Pushes the selection state onto one mesh. The mesh must own its material. */
export function applyState(mesh: Mesh, state: State) {
  const structure = getStructure(mesh.name);
  if (!structure) return;
  const material = mesh.material as MeshStandardMaterial;
  const selected = state.selectedId === structure.id;
  const hovered = state.hoveredId === structure.id;
  // The other muscles trained with the selected one. In a quiz they would confuse.
  const mate = !selected && !useQuiz.getState().round && structure.group !== undefined && getStructure(state.selectedId)?.group === structure.group;

  // Layers, not `visible`: the raycaster ignores `visible`, so a hidden mesh would still take clicks.
  if (isVisible(state, structure)) mesh.layers.enable(0);
  else mesh.layers.disable(0);
  if (mesh.userData.home) mesh.position.copy(mesh.userData.home).addScaledVector(mesh.userData.out, state.explode);

  const role = state.movement && roleIn(state.movement, structure);
  const clear = state.colorMode === "natural" && lookOf(structure)[0] === "clear"; // one sees the iris through the cornea
  // A muscle lets one see where it is attached.
  const ghost = selected && state.attachments && !state.isolated && structure.system === "muscular";
  const rays = state.colorMode === "xray";
  const opacity = rays ? (selected || mate ? 0.9 : state.contextOpacity * (structure.system === "skeletal" ? 0.4 : 0.05)) : ghost ? 0.35 : selected || mate ? 1 : state.contextOpacity * (clear ? 0.15 : 1);
  const transparent = opacity < 1;
  xray.value = Number(rays);
  material.blending = rays ? AdditiveBlending : NormalBlending;
  const side = state.section.axis ? DoubleSide : FrontSide; // a cut shows the inside of surfaces
  if (material.transparent !== transparent || material.side !== side) material.needsUpdate = true;
  material.transparent = transparent;
  material.side = side;
  material.clippingPlanes = state.section.axis ? CUT : null;
  material.opacity = opacity;
  material.depthWrite = !transparent;
  material.color.set(role ? ROLE_COLORS[role] : selected ? HIGHLIGHT : mate ? GROUP : colorOf(structure, state.colorMode));
  // Tendons are pale in the natural colours, and a lighter shade of the muscle's colour otherwise.
  if (selected || mate || (!role && state.colorMode !== "natural")) material.userData.pale?.copy(material.color).lerp(WHITE, 0.45);
  else material.userData.pale?.copy(TENDON);
  material.emissive.copy(HIGHLIGHT);
  material.emissiveIntensity = selected ? 0.35 : hovered ? 0.25 : 0;
}
