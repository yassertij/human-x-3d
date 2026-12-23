import { Color } from "three";
import { baseColorOf } from "@/data/systems";
import { lookOf } from "@/data/tissues";
import type { ColorMode } from "./selection-store";
import type { AnatomicalStructure } from "./types";

const cache = new Map<string, string>();

/** CSS colour of a structure. Neighbours in the registry never share a shade. */
export function colorOf(structure: AnatomicalStructure, mode: ColorMode) {
  const key = `${mode}:${structure.id}`;
  let color = cache.get(key);
  if (!color) {
    const { shade } = structure;
    const c = new Color();
    // Turning by the golden angle keeps consecutive hues as far apart as possible.
    if (mode === "xray") c.set(structure.system === "skeletal" ? "#e2f1ff" : "#5fa8c9");
    else if (mode === "parts") c.setHSL((shade * 0.381966) % 1, 0.6, [0.6, 0.45, 0.72][shade % 3]);
    else if (mode === "natural") c.set(lookOf(structure)[1]).offsetHSL(((shade % 5) - 2) * 0.004, 0, ((shade % 7) - 3) * 0.011);
    else c.set(baseColorOf(structure)).offsetHSL(((shade % 5) - 2) * 0.008, 0, ((shade % 7) - 3) * 0.028);
    cache.set(key, (color = `#${c.getHexString()}`));
  }
  return color;
}
