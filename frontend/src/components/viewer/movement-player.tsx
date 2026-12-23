"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import type { Mesh, Object3D } from "three";
import { prepare, release, type Move } from "@/lib/anatomy/move-model";
import { CYCLE, momentAt, usePlayer } from "@/lib/anatomy/player-store";
import { MODELS, sexOf, type ModelId } from "@/lib/anatomy/registry";
import { useSelection } from "@/lib/anatomy/selection-store";

/** Plays the movement that is chosen in the store. */
export function MovementPlayer({ model }: { model: ModelId }) {
  const { scene } = useGLTF(MODELS[model].path, false);
  const invalidate = useThree((s) => s.invalidate);
  const movement = useSelection((s) => s.movement);
  const meshes = useMemo(() => {
    const list: Mesh[] = [];
    scene.traverse((o: Object3D) => { if ((o as Mesh).isMesh) list.push(o as Mesh); });
    return list;
  }, [scene]);
  const move = useRef<Move | null>(null);

  useEffect(() => {
    if (!movement) return;
    let stopped = false;
    usePlayer.setState({ ready: 0, playing: false, progress: 0 });
    scene.updateWorldMatrix(true, true); // the parts may just have come back from being spread apart
    const steps = prepare(meshes, movement, sexOf(model)!);
    const work = () => {
      if (stopped) return;
      // Short stretches of work, so that the page still answers in between.
      for (const end = performance.now() + 30; performance.now() < end; ) {
        const step = steps.next();
        if (!step.done) { usePlayer.setState({ ready: step.value }); continue; }
        move.current = step.value;
        useSelection.getState().frame(step.value.space);
        usePlayer.setState({ ready: 1, playing: !window.matchMedia("(prefers-reduced-motion: reduce)").matches });
        return;
      }
      setTimeout(work);
    };
    setTimeout(work);
    return () => {
      stopped = true;
      move.current = null;
      release(meshes);
      invalidate();
    };
  }, [movement, meshes, scene, model, invalidate]);

  useEffect(() => usePlayer.subscribe(() => invalidate()), [invalidate]);
  useFrame((_, delta) => {
    if (!move.current) return;
    const { playing, progress, speed } = usePlayer.getState();
    move.current.show(momentAt(progress));
    // A hidden page comes back after a long pause: the movement goes on from where it was.
    if (playing) usePlayer.setState({ progress: (progress + (Math.min(delta, 0.1) * speed) / CYCLE) % 1 });
  });
  return null;
}
