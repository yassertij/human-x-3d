"use client";

import { useEffect, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { Raycaster, Vector2, Vector3 } from "three";
import { create } from "zustand";
import { limitToSection, sectionPlane, seenOrder } from "@/lib/anatomy/apply-state";
import { getStructure, landmarksOf } from "@/lib/anatomy/registry";
import { useSelection } from "@/lib/anatomy/selection-store";
import { useT } from "@/lib/i18n";
import { placeLabels, type Label, type Point } from "./place-labels";
import { idOf } from "./structure-model";

/** Names are French, then English. A landmark has its place in the list of its bone as id. */
const useLabels = create<{ labels: (Label & { names: readonly [string, string] })[] }>()(() => ({ labels: [] }));

/** Distance between the points of the screen that are looked through, in pixels. Smaller parts can be missed. */
const STEP = 16;
/** The view must be still this long, in milliseconds, before labels appear. */
const SETTLE = 160;
/** A landmark this far behind the first surface seen, in metres, still counts as visible: it lies on the surface itself. */
const SKIN = 0.003;

/**
 * Names what is really visible, by looking through a grid of points. With a bone selected, names its landmarks instead.
 * Goes inside the canvas; `LabelOverlay` draws.
 */
export function LabelFinder() {
  const enabled = useSelection((s) => !s.movement && !s.heart && (s.labels || s.landmark !== null));
  const get = useThree((s) => s.get);
  const invalidate = useThree((s) => s.invalidate);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const find = () => {
    const { camera, scene, size } = get();
    const raycaster = Object.assign(new Raycaster(), { firstHitOnly: true });
    const seen = new Map<string, Point[]>();
    const { section, selectedId, landmark, labels } = useSelection.getState();
    const marks = landmarksOf(selectedId), bone = marks.length && scene.getObjectByName(selectedId!);
    if (bone) marks.forEach(([, , ...place], i) => {
      if (!labels && i !== landmark) return;
      const at = new Vector3(...place).add(bone.position).sub(bone.userData.home); // the bone may be moved away
      if (section.axis && sectionPlane.distanceToPoint(at) < 0) return;
      const { x, y } = at.clone().project(camera);
      raycaster.setFromCamera(new Vector2(x, y), camera);
      limitToSection(raycaster, section);
      const first = seenOrder(raycaster.intersectObject(scene), raycaster, section)[0];
      if (first && first.point.distanceTo(camera.position) < at.distanceTo(camera.position) - SKIN) return;
      if (Math.abs(x) < 1 && Math.abs(y) < 1) seen.set(String(i), [{ x: ((x + 1) / 2) * size.width, y: ((1 - y) / 2) * size.height }]);
    });
    else for (let y = STEP / 2; y < size.height; y += STEP)
      for (let x = STEP / 2; x < size.width; x += STEP) {
        raycaster.setFromCamera(new Vector2((x / size.width) * 2 - 1, 1 - (y / size.height) * 2), camera);
        limitToSection(raycaster, section);
        const hit = seenOrder(raycaster.intersectObject(scene), raycaster, section)[0]?.object;
        const id = hit && idOf(hit);
        if (!id || !getStructure(id)) continue;
        if (!seen.has(id)) seen.set(id, []);
        seen.get(id)!.push({ x, y });
      }
    useLabels.setState({
      labels: placeLabels(seen, size.width, size.height).map((label) => {
        const [en, fr] = bone ? marks[Number(label.id)] : [getStructure(label.id)!.name, getStructure(label.id)!.nameFr];
        return { ...label, names: [fr, en] as const };
      }),
    });
  };

  useFrame(() => {
    if (!enabled) return;
    if (useLabels.getState().labels.length) useLabels.setState({ labels: [] });
    clearTimeout(timer.current);
    timer.current = setTimeout(find, SETTLE);
  });
  useEffect(() => {
    invalidate();
    return () => {
      clearTimeout(timer.current);
      useLabels.setState({ labels: [] });
    };
  }, [enabled, invalidate]);
  return null;
}

export function LabelOverlay() {
  const labels = useLabels((s) => s.labels);
  const landmark = useSelection((s) => s.landmark);
  const t = useT();
  if (!labels.length) return null;
  const { select, showLandmark } = useSelection.getState();
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      <svg aria-hidden className="absolute inset-0 size-full stroke-current opacity-70">
        {labels.map(({ id, x, y, side, labelY }) => (
          <g key={id}>
            <line x1={side === "left" ? "24%" : "76%"} y1={labelY} x2={x} y2={y} />
            <circle cx={x} cy={y} r={2.5} className="fill-white stroke-foreground" />
          </g>
        ))}
      </svg>
      <ul aria-label={t("Parties visibles", "Visible structures")} className="text-[11px] leading-none">
        {labels.map(({ id, side, labelY, names }) => (
          <li
            key={id}
            className={`absolute w-[23%] -translate-y-1/2 truncate rounded px-1 py-0.5 ${id === String(landmark) ? "bg-primary text-primary-foreground" : "bg-card/90 text-foreground"} ${side === "left" ? "left-1 text-right" : "right-1"}`}
            style={{ top: labelY }}
          >
            <button type="button" title={t(...names)} className="pointer-events-auto max-w-full cursor-pointer truncate hover:underline" onClick={() => (getStructure(id) ? select(id) : showLandmark(Number(id)))}>
              {t(...names)}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
