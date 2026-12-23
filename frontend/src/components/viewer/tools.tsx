"use client";

import { Camera, Maximize, RotateCw } from "lucide-react";
import { invalidate, useFrame } from "@react-three/fiber";
import { Button } from "@/components/ui/button";
import { getStructure } from "@/lib/anatomy/registry";
import { useSelection, type Backdrop } from "@/lib/anatomy/selection-store";
import { useName, useT } from "@/lib/i18n";

/** Colours of the background, in the middle then at the edge. */
export const BACKDROPS: Record<Backdrop, [string, string]> = { light: ["#f7fbfa", "#c4d9d4"], white: ["#ffffff", "#ffffff"], dark: ["#1d3a40", "#0a171b"] };
/** X-rays need a dark background to be seen. */
export const backdropOf = (state: { backdrop: Backdrop; colorMode: string }): Backdrop => (state.colorMode === "xray" ? "dark" : state.backdrop);

let title: string | null = null;
/** The licence of the models asks that every picture names their authors. */
const CREDIT = "HUMAN-X 3D. Models: BodyParts3D, Z-Anatomy, HuBMAP. CC BY-SA 4.0";

/** Saves the next frame as a picture. It must be read right after it is drawn: the canvas is empty later. */
export function Photographer() {
  useFrame(({ gl }) => {
    if (title === null) return;
    const name = title, source = gl.domElement, { width, height } = source;
    title = null;
    const picture = Object.assign(document.createElement("canvas"), { width, height }), pen = picture.getContext("2d")!;
    const [middle, edge] = BACKDROPS[backdropOf(useSelection.getState())], fill = pen.createRadialGradient(width / 2, height * 0.38, 0, width / 2, height * 0.38, Math.hypot(width, height) * 0.55);
    fill.addColorStop(0, middle);
    fill.addColorStop(1, edge);
    pen.fillStyle = fill;
    pen.fillRect(0, 0, width, height);
    pen.drawImage(source, 0, 0);
    const size = Math.max(14, Math.round(width / 60)), family = getComputedStyle(document.body).fontFamily;
    pen.fillStyle = backdropOf(useSelection.getState()) === "dark" ? "#ffffff" : "#15302d";
    pen.font = `600 ${Math.round(size * 1.6)}px ${family}`;
    pen.fillText(name, size, height - size * 2.4, width - 2 * size);
    pen.font = `${size}px ${family}`;
    pen.fillText(CREDIT, size, height - size, width - 2 * size);
    picture.toBlob((blob) => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      Object.assign(document.createElement("a"), { href: url, download: `human-x${name ? `-${name.toLowerCase().replace(/[^\p{L}\d]+/gu, "-")}` : ""}.png` }).click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    });
  }, 2); // after SoftShadows has drawn
  return null;
}

export function ViewerTools() {
  const t = useT();
  const nameOf = useName();
  const turning = useSelection((s) => s.turning);
  const selected = useSelection((s) => getStructure(s.selectedId));
  const { setTurning } = useSelection.getState();
  const tools: [string, typeof Camera, () => void, boolean?][] = [
    [t("Faire tourner le corps", "Turn the body"), RotateCw, () => setTurning(!turning), turning],
    [t("Enregistrer une image", "Save a picture"), Camera, () => { title = selected ? nameOf(selected) : ""; invalidate(); }],
    [t("Plein écran", "Full screen"), Maximize, () => (document.fullscreenElement ? document.exitFullscreen() : document.getElementById("viewer")?.requestFullscreen?.())],
  ];
  return (
    <div className="absolute right-3 bottom-3 flex flex-col gap-1.5">
      {tools.map(([label, Icon, act, on]) => (
        <Button key={label} size="icon" variant={on ? "default" : "outline"} className={on ? "" : "text-foreground"} aria-label={label} aria-pressed={on} title={label} onClick={act}><Icon /></Button>
      ))}
    </div>
  );
}
