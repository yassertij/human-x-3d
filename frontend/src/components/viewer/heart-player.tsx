"use client";

import { useEffect, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import { Box3, type Mesh } from "three";
import { sectionPlane } from "@/lib/anatomy/apply-state";
import { MODELS, type ModelId } from "@/lib/anatomy/registry";
import { useSelection } from "@/lib/anatomy/selection-store";
import { cutFill } from "@/lib/anatomy/tissue-material";
import { prepareHeart, type Beating } from "@/lib/heart/heart-shape";
import { momentOf, useHeart } from "@/lib/heart/heart-store";

/** Makes the heart of the body on screen beat, one computed beat after the other. */
export function HeartPlayer({ model }: { model: ModelId }) {
  const { scene } = useGLTF(MODELS[model].path, false);
  const invalidate = useThree((s) => s.invalidate);
  const on = useSelection((s) => s.heart !== null);
  const open = useSelection((s) => s.heart === "open");
  const beating = useRef<Beating | null>(null);

  useEffect(() => {
    if (!on) return;
    scene.updateWorldMatrix(true, true);
    const meshes: Mesh[] = [];
    scene.traverse((o) => { if ((o as Mesh).isMesh) meshes.push(o as Mesh); });
    beating.current = prepareHeart(meshes);
    const box = new Box3();
    for (const mesh of meshes) if (/WALL_OF_(LEFT_ATRIUM|RIGHT_ATRIUM|VENTRICLES)$/.test(mesh.name)) box.expandByObject(mesh);
    useSelection.getState().frame({ box, angle: 0 });
    useHeart.getState().change({});
    useHeart.setState({ progress: 0, playing: !window.matchMedia("(prefers-reduced-motion: reduce)").matches });
    return () => {
      beating.current?.stop();
      beating.current = null;
      invalidate();
    };
  }, [on, scene, invalidate]);

  useEffect(() => {
    if (!open) return;
    beating.current?.cut(sectionPlane);
    cutFill.value = true;
    invalidate();
  }, [open, invalidate]);

  useEffect(() => useHeart.subscribe(() => invalidate()), [invalidate]);
  useFrame((_, delta) => {
    const { beat, settings, playing, progress, speed } = useHeart.getState();
    if (!beating.current || !beat) return;
    beating.current.show(momentOf(beat, progress), settings);
    if (playing) useHeart.setState({ progress: (progress + (Math.min(delta, 0.1) * speed) / beat.period) % 1 });
  });
  return null;
}
