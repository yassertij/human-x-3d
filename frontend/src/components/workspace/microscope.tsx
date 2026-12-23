"use client";

import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CELLS, DRAWINGS } from "@/data/microscope";
import { useSelection } from "@/lib/anatomy/selection-store";
import { useT } from "@/lib/i18n";
import { Slider } from "./view-controls";

/** `scale`: a length in micrometres, then in units of the drawing. `cells`: an outline for each cell type. */
type Outlines = { view: [x: number, y: number, width: number, height: number]; scale?: [number, number]; cells: Record<string, string> };

/** One microscope drawing over the 3D view, where each type of cell can be found, named and read about. */
export function Microscope({ id }: { id: string }) {
  const t = useT();
  const drawing = DRAWINGS.find((d) => d.id === id)!;
  const [outlines, setOutlines] = useState<Outlines | "failed">();
  const [picked, setPicked] = useState<string | null>(null);
  const [pointed, setPointed] = useState<string | null>(null);
  const [zoom, setZoom] = useState(1);
  const box = useRef<HTMLDivElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const dragged = useRef(0);
  const active = pointed ?? picked;
  const close = () => useSelection.getState().openMicro(null);

  useEffect(() => {
    const request = new AbortController();
    fetch(`/micro/${id}.json`, { signal: request.signal })
      .then((r) => (r.ok ? r.json() : Promise.reject(r)))
      .then(setOutlines, () => request.signal.aborted || setOutlines("failed"));
    return () => request.abort();
  }, [id]);

  // The keyboard goes to the drawing, then back to the button that opened it.
  useEffect(() => {
    const opener = document.activeElement;
    closeButton.current?.focus();
    return () => { if (opener instanceof HTMLElement) opener.focus(); };
  }, []);

  /** Zooms on what is in the middle of the window. */
  const zoomTo = (next: number) => {
    const el = box.current!;
    const middle = [(el.scrollLeft + el.clientWidth / 2) / el.scrollWidth, (el.scrollTop + el.clientHeight / 2) / el.scrollHeight];
    flushSync(() => setZoom(next));
    el.scrollTo(middle[0] * el.scrollWidth - el.clientWidth / 2, middle[1] * el.scrollHeight - el.clientHeight / 2);
  };
  const follow = (label: string) => ({
    onPointerEnter: () => setPointed(label),
    onPointerLeave: () => setPointed(null),
    onClick: () => setPicked(picked === label ? null : label),
  });

  const ready = outlines && outlines !== "failed" ? outlines : undefined;
  const [x, y, width, height] = ready?.view ?? [0, 0, 1, 1];
  const fit = `min(100cqw, 100cqh * ${width / height})`; // the whole drawing fits in the window at 100%
  const picture = { href: `/micro/${id}.webp`, x, y, width, height };
  const part = zoom > 2 ? 5 : 1; // a shorter scale bar when it would get too long
  return (
    <section
      aria-label={t(...drawing.label)}
      className="fixed inset-0 z-50 flex flex-col gap-2 overflow-y-auto overscroll-contain bg-card p-4 lg:absolute lg:z-10"
      onKeyDown={(e) => e.key === "Escape" && close()}
    >
      <header className="flex items-start justify-between gap-3">
        <h2 className="text-2xl leading-tight font-semibold">{t(...drawing.label)}</h2>
        <Button ref={closeButton} size="sm" variant="outline" onClick={close}><X /> {t("Revenir en 3D", "Back to 3D")}</Button>
      </header>
      <p className="max-w-[75ch] text-sm leading-relaxed">{t(...drawing.text)}</p>

      <div className="relative min-h-64 flex-1 [container-type:size] lg:min-h-40">
        {outlines === "failed" && <p role="alert">{t("Le dessin n'a pas pu être chargé. Vérifiez la connexion, puis ouvrez-le de nouveau.", "The drawing could not be loaded. Check the connection, then open it again.")}</p>}
        {ready && (
          <>
            <div
              ref={box}
              className={`absolute inset-0 flex overflow-auto ${zoom > 1 ? "cursor-grab active:cursor-grabbing" : ""}`}
              onPointerDown={() => { dragged.current = 0; }}
              onPointerMove={(e) => {
                if (e.buttons !== 1 || e.pointerType !== "mouse") return; // a finger already scrolls
                dragged.current += Math.abs(e.movementX) + Math.abs(e.movementY);
                e.currentTarget.scrollBy(-e.movementX, -e.movementY);
              }}
              onClickCapture={(e) => { if (dragged.current > 4) e.stopPropagation(); }}
            >
              <svg viewBox={ready.view.join(" ")} className="m-auto block shrink-0 select-none" style={{ width: `calc(${fit} * ${zoom})` }} role="img" aria-label={t("Dessin au microscope", "Microscope drawing")}>
                <image {...picture} opacity={active ? 0.35 : 1} />
                {active && (
                  <>
                    <clipPath id="cell"><path d={ready.cells[active]} /></clipPath>
                    <image {...picture} clipPath="url(#cell)" />
                    <path d={ready.cells[active]} fill="none" stroke="#00a99d" strokeWidth={2} vectorEffect="non-scaling-stroke" />
                  </>
                )}
                {Object.entries(ready.cells).map(([label, d]) => <path key={label} d={d} fill="transparent" className="cursor-pointer" {...follow(label)} />)}
              </svg>
            </div>
            {ready.scale && (
              <p className="pointer-events-none absolute right-2 bottom-2 rounded bg-card/85 p-1 text-center text-xs tabular-nums">
                <span className="mb-0.5 block h-1.5 border-x-2 border-b-2 border-foreground" style={{ width: `calc(${fit} * ${(zoom * ready.scale[1]) / width / part})` }} />
                {ready.scale[0] / part} µm
              </p>
            )}
          </>
        )}
      </div>

      <Slider label={t("Agrandir", "Zoom")} min={1} max={width / height < 0.5 ? 8 : 4} value={zoom} onChange={zoomTo} />
      {/* A fixed height, so that the list does not move under the pointer. */}
      <p className="min-h-18 text-[0.95rem] leading-snug" aria-live="polite">
        {active
          ? <><strong className="block font-heading text-lg">{t(...CELLS[active][0])}</strong>{t(...CELLS[active][1])}</>
          : t("Montrez une cellule sur le dessin, ou choisissez son nom.", "Point at a cell in the drawing, or choose its name.")}
      </p>
      {ready && (
        <div role="group" aria-label={t("Types de cellules", "Cell types")} className="flex max-h-32 shrink-0 flex-wrap gap-1.5 overflow-y-auto">
          {Object.keys(ready.cells).map((label) => (
            <Button
              key={label} size="sm" variant={picked === label ? "default" : "outline"} aria-pressed={picked === label}
              className="h-auto max-w-full shrink py-1 text-left whitespace-normal" onFocus={() => setPointed(label)} onBlur={() => setPointed(null)} {...follow(label)}
            >
              {t(...CELLS[label][0])}
            </Button>
          ))}
        </div>
      )}
      <p className="text-xs text-muted-foreground">
        <a className="underline underline-offset-2" href="https://humanatlas.io/2d-ftu-illustrations" target="_blank" rel="noreferrer">{t("Dessin : Human Reference Atlas, HuBMAP, CC BY 4.0", "Drawing: Human Reference Atlas, HuBMAP, CC BY 4.0")}</a>
        {t(". Étiquettes retirées et image recadrée. Textes rédigés avec une IA, non relus.", ". Labels removed and picture cropped. Texts written with AI, not reviewed.")}
      </p>
    </section>
  );
}
