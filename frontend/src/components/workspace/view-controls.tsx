"use client";

import { Bone, Focus, RotateCcw, Scissors, Tags, Undo2 } from "lucide-react";
import { Choice } from "@/components/choice";
import { Button } from "@/components/ui/button";
import { ATTACHMENTS, BODY, getStructure } from "@/lib/anatomy/registry";
import { useSelection, type Backdrop, type ColorMode, type ViewDirection } from "@/lib/anatomy/selection-store";
import type { SystemId } from "@/lib/anatomy/types";
import type { Text } from "@/data/training";
import { useT } from "@/lib/i18n";

export function Slider({ label, value, min = 0, max = 1, onChange }: { label: string; value: number; min?: number; max?: number; onChange: (value: number) => void }) {
  return (
    <label className="flex items-center gap-2 text-sm">
      {label}
      <input
        type="range" min={min} max={max} step={0.01} value={value}
        onChange={(e) => onChange(e.target.valueAsNumber)}
        className="w-24 accent-primary"
      />
      <span className="w-9 text-xs tabular-nums text-muted-foreground">{Math.round(value * 100)}%</span>
    </label>
  );
}

const ORGANS: SystemId[] = ["digestive", "urinary", "respiratory", "endocrine", "reproductive", "lymphatic"];
/** From the outside in: the name of each layer, and the systems it hides. */
const LAYERS: [Text, SystemId[]][] = [
  [["Peau", "Skin"], []],
  [["Muscles", "Muscles"], ["integumentary"]],
  [["Organes", "Organs"], ["integumentary", "muscular"]],
  [["Vaisseaux et nerfs", "Vessels and nerves"], ["integumentary", "muscular", ...ORGANS]],
  [["Squelette", "Skeleton"], ["integumentary", "muscular", ...ORGANS, "cardiovascular", "nervous"]],
];

function Layers() {
  const t = useT();
  const hidden = useSelection((s) => s.hiddenSystems);
  const at = LAYERS.findIndex(([, systems]) => systems.length === hidden.length && systems.every((x) => hidden.includes(x)));
  const name = at < 0 ? t("Votre choix", "Your choice") : t(...LAYERS[at][0]);
  return (
    <label className="flex items-center gap-2 text-sm">
      {t("Couche", "Layer")}
      <input type="range" min={0} max={LAYERS.length - 1} step={1} value={Math.max(at, 0)} aria-valuetext={name} onChange={(e) => useSelection.getState().hideSystems(LAYERS[e.target.valueAsNumber][1])} className="w-28 accent-primary" />
      <span className="min-w-32 font-medium">{name}</span>
    </label>
  );
}

/** Where the body is seen from. */
export function Views() {
  const t = useT();
  const view = useSelection((s) => s.view);
  const views: [ViewDirection, string][] = [
    ["front", t("Devant", "Front")], ["back", t("Dos", "Back")], ["left", t("Gauche", "Left")], ["right", t("Droite", "Right")], ["top", t("Dessus", "Top")],
  ];
  return (
    <div className="flex gap-1.5" role="group" aria-label={t("Point de vue", "View")}>
      {views.map(([v, label]) => <Button key={v} size="sm" variant="outline" onClick={() => view(v)}>{label}</Button>)}
    </div>
  );
}

export function ViewControls() {
  const s = useSelection();
  const t = useT();
  const selected = Boolean(getStructure(s.selectedId));
  const colors: [ColorMode, string][] = [["natural", t("Naturelles", "Natural")], ["system", t("Par système", "By system")], ["parts", t("Une par partie", "Each part")], ["xray", t("Rayons X", "X-ray")]];
  return (
    <div className="space-y-2 border-t border-foreground/10 px-3 py-2">
      <div className="flex flex-wrap items-center gap-1.5">
        <Views />
        <span aria-hidden className="mx-1 hidden h-5 border-l border-foreground/20 sm:block" />
        <Button size="sm" variant={s.isolated ? "default" : "outline"} aria-pressed={s.isolated} disabled={!selected} onClick={() => s.setIsolated(!s.isolated)}>
          <Focus /> {t("Isoler", "Isolate")}
        </Button>
        <Button size="sm" variant="outline" disabled={!selected} onClick={s.removeSelected}><Scissors /> {t("Retirer", "Remove")}</Button>
        {s.removedIds.length > 0 && <Button size="sm" variant="outline" onClick={s.undoRemove}><Undo2 /> {t("Remettre", "Put back")}</Button>}
        <Button size="sm" variant={s.labels ? "default" : "outline"} aria-pressed={s.labels} onClick={() => s.setLabels(!s.labels)}><Tags /> {t("Noms", "Names")}</Button>
        {ATTACHMENTS[s.model] && (
          <Button size="sm" variant={s.attachments ? "default" : "outline"} aria-pressed={s.attachments} onClick={() => s.setAttachments(!s.attachments)}><Bone /> {t("Os et attaches", "Bones and attachments")}</Button>
        )}
        {s.model === BODY[s.sex] && !s.attachments && <Layers />}
        <Button size="sm" variant="ghost" onClick={s.reset}><RotateCcw /> {t("Tout voir", "Reset")}</Button>
      </div>
      <details>
        <summary className="w-fit cursor-pointer rounded text-sm text-muted-foreground hover:text-foreground">{t("Couper, écarter, colorer", "Cut, spread, colour")}</summary>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-2 pb-1">
          <div className="flex items-center gap-2 text-sm">
            {t("Coupe", "Cut")}
            <Choice
              label={t("Coupe", "Cut")} value={s.section.axis ?? "none"}
              onChange={(axis) => s.setSection({ ...s.section, axis: axis === "none" ? null : axis })}
              options={[["none", t("Aucune", "None")], ["z", t("Avant", "Front")], ["x", t("Côté", "Side")], ["y", t("Haut", "Top")]]}
            />
          </div>
          {s.section.axis && (
            <>
              <Slider label={t("Profondeur", "Depth")} value={s.section.depth} onChange={(depth) => s.setSection({ ...s.section, depth })} />
              <Choice
                label={t("Intérieur de la coupe", "Inside of the cut")} value={s.section.hollow ? "hollow" : "full"}
                onChange={(inside) => s.setSection({ ...s.section, hollow: inside === "hollow" })}
                options={[["full", t("Plein", "Filled")], ["hollow", t("Creux", "Hollow")]]}
              />
            </>
          )}
          <Slider label={t("Écarter les parties", "Spread apart")} value={s.explode} onChange={s.setExplode} />
          <Slider label={t("Opacité autour", "Surroundings")} min={0.05} value={s.contextOpacity} onChange={s.setContextOpacity} />
          <div className="flex items-center gap-2 text-sm">
            {t("Couleurs", "Colours")}
            <Choice label={t("Couleurs", "Colours")} value={s.colorMode} onChange={s.setColorMode} options={colors} />
          </div>
          {s.colorMode !== "xray" && (
            <div className="flex items-center gap-2 text-sm">
              {t("Fond", "Background")}
              <Choice<Backdrop> label={t("Fond", "Background")} value={s.backdrop} onChange={s.setBackdrop} options={[["light", t("Clair", "Light")], ["white", t("Blanc", "White")], ["dark", t("Sombre", "Dark")]]} />
            </div>
          )}
        </div>
      </details>
    </div>
  );
}
