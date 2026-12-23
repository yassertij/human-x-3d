"use client";

import { useEffect, useMemo } from "react";
import { useThree } from "@react-three/fiber";
import { Bvh, useGLTF } from "@react-three/drei";
import { DoubleSide, MeshStandardMaterial, type Mesh } from "three";
import { CUT } from "@/lib/anatomy/apply-state";
import { getStructure } from "@/lib/anatomy/registry";
import { isVisible, useSelection } from "@/lib/anatomy/selection-store";
import { picking } from "./structure-model";

/** Plain, then under the pointer. Anatomy books use red where a muscle starts and blue where it ends. */
const paint = (color: string) =>
  [0, 0.6].map((emissiveIntensity) => new MeshStandardMaterial({
    color, emissive: color, emissiveIntensity, roughness: 0.6, side: DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -12,
  }));
const PAINT: Record<string, MeshStandardMaterial[]> = { origin: paint("#c8372b"), insertion: paint("#2465b8") };

/** Where muscles hold on to the bones: those of the selected muscle, or all of them. */
export function Attachments({ path }: { path: string }) {
  const { scene } = useGLTF(path, false);
  const invalidate = useThree((s) => s.invalidate);
  const patches = useMemo(() => scene.children.map((o) => {
    const [muscle, end, bone] = o.name.split("__");
    return { mesh: o as Mesh, muscle, end, bone: getStructure(bone)! };
  }), [scene]);

  useEffect(() => {
    const sync = (state = useSelection.getState()) => {
      const one = patches.some((p) => p.muscle === state.selectedId);
      for (const materials of Object.values(PAINT)) for (const m of materials) m.clippingPlanes = state.section.axis ? CUT : null;
      for (const { mesh, muscle, end, bone } of patches) {
        mesh.material = PAINT[end][muscle === state.hoveredId ? 1 : 0];
        // They do not follow bones that are spread apart. Layers, not `visible`, for the same reason as in `applyState`.
        if (!state.explode && isVisible(state, bone) && (!one || muscle === state.selectedId)) mesh.layers.enable(0);
        else mesh.layers.disable(0);
      }
      invalidate();
    };
    sync();
    return useSelection.subscribe(sync);
  }, [patches, invalidate]);

  return <Bvh firstHitOnly><primitive object={scene} {...picking} /></Bvh>;
}
