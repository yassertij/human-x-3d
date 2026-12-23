"use client";

import { useEffect, useMemo } from "react";
import { useThree, type ThreeEvent } from "@react-three/fiber";
import { Bvh, useGLTF } from "@react-three/drei";
import type { Mesh, Object3D } from "three";
import { lookOf } from "@/data/tissues";
import { applyState, limitToSection, placeSection, prepareModel, seenOrder, shown } from "@/lib/anatomy/apply-state";
import { getStructure, MODELS, type ModelId } from "@/lib/anatomy/registry";
import { useSelection } from "@/lib/anatomy/selection-store";
import { tissueMaterial } from "@/lib/anatomy/tissue-material";
import { useQuiz } from "@/lib/quiz/quiz-store";

const isMesh = (o: Object3D): o is Mesh => (o as Mesh).isMesh;
/** Pointer travel in pixels above which a click was really a camera drag. */
const DRAG_TOLERANCE = 5;

/** The structure that a mesh stands for. An attachment is named after its muscle, then its end and its bone. */
export const idOf = (mesh: Object3D) => mesh.name.split("__")[0];
export const picking = {
  onClick: (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    if (e.delta > DRAG_TOLERANCE) return;
    if (useQuiz.getState().round) useQuiz.getState().click(idOf(e.object));
    else useSelection.getState().select(idOf(e.object));
  },
  onPointerOver: (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    useSelection.getState().hover(idOf(e.object));
  },
  onPointerOut: () => useSelection.getState().hover(null),
};

export function StructureModel({ model }: { model: ModelId }) {
  const { scene } = useGLTF(MODELS[model].path, false);
  const invalidate = useThree((s) => s.invalidate);
  const setEvents = useThree((s) => s.setEvents);

  const { meshes, bounds } = useMemo(() => {
    const meshes: Mesh[] = [];
    scene.traverse((o) => isMesh(o) && meshes.push(o));
    // The loaded scene is cached: put parts back before measuring where they belong.
    for (const mesh of meshes) {
      if (mesh.userData.home) mesh.position.copy(mesh.userData.home);
      mesh.material = tissueMaterial(lookOf(getStructure(mesh.name)!)[0], mesh.geometry);
    }
    return { meshes, bounds: prepareModel(scene) };
  }, [scene]);

  useEffect(() => {
    const sync = (current = useSelection.getState()) => {
      const state = shown(current);
      if (!state.heart) placeSection(bounds, state.section, state.explode); // the beating heart places its own cut
      for (const mesh of meshes) applyState(mesh, state);
      invalidate();
    };
    sync();
    return useSelection.subscribe(sync);
  }, [meshes, bounds, invalidate]);

  useEffect(() => {
    setEvents({
      compute: (event, state) => {
        state.pointer.set((event.offsetX / state.size.width) * 2 - 1, 1 - (event.offsetY / state.size.height) * 2);
        state.raycaster.setFromCamera(state.pointer, state.camera);
        limitToSection(state.raycaster, useSelection.getState().section);
      },
      filter: (hits, state) => {
        const { movement, heart, section } = useSelection.getState();
        return movement || heart ? [] : seenOrder(hits, state.raycaster, section); // rays only know the resting place of the parts
      },
    });
  }, [setEvents]);

  return <Bvh firstHitOnly><primitive object={scene} {...picking} /></Bvh>;
}
