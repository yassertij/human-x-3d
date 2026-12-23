import { MOVEMENTS } from "@/data/movements";
import { COVERS_BONE, sideOf, withoutSide, type BodySide } from "./registry";
import type { AnatomicalStructure } from "./types";

/** The movement on screen, and the side of the body that makes it when only one does. */
export interface Playing { id: string; side: BodySide }
export type Role = "works" | "stretches";
export const ROLE_COLORS: Record<Role, string> = { works: "#c9382a", stretches: "#5f93cf" };

export const movementOf = (id: string) => MOVEMENTS.find((m) => m.id === id)!;
export const isBone = (s: AnatomicalStructure) => s.system === "skeletal" && !COVERS_BONE.test(s.name);
/** What a muscle does during a movement. */
export function roleIn({ id, side }: Playing, structure: AnatomicalStructure): Role | undefined {
  if (structure.system !== "muscular") return;
  const movement = movementOf(id), name = withoutSide(structure.name), own = sideOf(structure.name);
  if (movement.oneSide && own && own !== side) return movement.across?.test(name) ? "works" : undefined;
  return movement.works.test(name) ? "works" : movement.stretches?.test(name) ? "stretches" : undefined;
}
/** The movements a muscle takes part in, those it makes first. */
export function movementsOf(structure: AnatomicalStructure) {
  const side = sideOf(structure.name) ?? "LEFT";
  const found = MOVEMENTS.flatMap((movement) => {
    const role = roleIn({ id: movement.id, side }, structure);
    return role ? [{ movement, role, side }] : movement.across?.test(withoutSide(structure.name)) ? [{ movement, role: "works" as const, side: side === "LEFT" ? ("RIGHT" as const) : ("LEFT" as const) }] : [];
  });
  return found.sort((a, b) => Number(a.role === "stretches") - Number(b.role === "stretches"));
}
