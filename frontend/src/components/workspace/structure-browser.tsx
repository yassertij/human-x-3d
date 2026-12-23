"use client";

import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { useShallow } from "zustand/react/shallow";
import { Choice } from "@/components/choice";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { REGION_FR, SYSTEM_INFO } from "@/data/systems";
import { TRAINING_GROUPS } from "@/data/training";
import { colorOf } from "@/lib/anatomy/color";
import { BODY, getStructure, MODELS, modelsFor, musclesOf, searchStructures, STRUCTURES, type ModelId } from "@/lib/anatomy/registry";
import { useSelection } from "@/lib/anatomy/selection-store";
import { REGIONS, SYSTEMS, type AnatomicalStructure, type Region, type SystemId } from "@/lib/anatomy/types";
import { useName, useT } from "@/lib/i18n";
import { useMine } from "@/lib/mine-store";
import { MovementList } from "./movements";
import { QuizSettings } from "./quiz";
import { SessionButton } from "./session";

const FIELD = "h-9 w-full rounded-lg border border-input bg-card px-2 text-sm";
const ROW = "flex w-full items-baseline gap-2 rounded-md px-2 py-1 text-left text-sm hover:bg-accent aria-pressed:bg-primary aria-pressed:text-primary-foreground";

/** On a phone the list is below the model. */
const showViewer = () => document.getElementById("viewer")?.scrollIntoView?.({ block: "nearest" });

function SystemGroup({ system, items, startOpen }: { system: SystemId; items: AnatomicalStructure[]; startOpen: boolean }) {
  // Rows are only rendered while the group is open: the body has thousands.
  const [open, setOpen] = useState(startOpen);
  const { selectedId, removedIds, colorMode, hidden } = useSelection(
    useShallow((s) => ({
      selectedId: s.selectedId, removedIds: s.removedIds, colorMode: s.colorMode, hidden: s.hiddenSystems.includes(system),
    })),
  );
  const t = useT();
  const nameOf = useName();
  const { find, toggleSystem, onlySystem } = useSelection.getState();
  const pick = (id: string) => {
    find(id);
    showViewer();
  };
  const label = t(SYSTEM_INFO[system].labelFr, SYSTEM_INFO[system].label);
  return (
    <div className="flex items-start border-b border-border py-0.5">
      <details open={open} onToggle={(e) => setOpen(e.currentTarget.open)} className="min-w-0 flex-1">
        <summary className="flex cursor-pointer items-center gap-2 rounded-md px-1 py-1.5 text-sm font-medium hover:bg-accent">
          <span className="size-3 shrink-0 rounded-full border border-foreground/20" style={{ background: SYSTEM_INFO[system].color }} />
          <span className="truncate">{label}</span>
          <span className="ml-auto text-xs tabular-nums text-muted-foreground">{items.length}</span>
        </summary>
        {open && (
          <ul className="pb-1">
            {items.map((s) => (
              <li key={s.id}>
                <button type="button" onClick={() => pick(s.id)} aria-pressed={s.id === selectedId} className={ROW}>
                  <span aria-hidden className="size-2 shrink-0 rounded-sm" style={{ background: colorOf(s, colorMode) }} />
                  <span>{nameOf(s)}{removedIds.includes(s.id) && <span className="ml-1 text-xs">({t("retiré", "removed")})</span>}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </details>
      <Button size="sm" variant="ghost" className="h-8 shrink-0 px-1.5 text-xs" aria-label={t(`Voir seulement : ${label}`, `Show only: ${label}`)} onClick={() => onlySystem(system)}>
        {t("Seul", "Only")}
      </Button>
      <Button
        size="icon" variant="ghost" className="size-8 shrink-0"
        aria-label={hidden ? t(`Afficher : ${label}`, `Show: ${label}`) : t(`Masquer : ${label}`, `Hide: ${label}`)}
        onClick={() => toggleSystem(system)}
      >
        {hidden ? <EyeOff /> : <Eye />}
      </Button>
    </div>
  );
}

function MuscleGroups() {
  const t = useT();
  const { sex, current } = useSelection(useShallow((s) => ({ sex: s.sex, current: getStructure(s.selectedId)?.group })));
  return (
    <ul className="min-h-0 flex-1 overflow-y-auto">
      {TRAINING_GROUPS.map((g) => (
        <li key={g.id}>
          <button type="button" aria-pressed={g.id === current} className={`${ROW} py-1.5`} onClick={() => { useSelection.getState().openGroup(g); showViewer(); }}>
            <span className="min-w-0 flex-1">{t(...g.label)}</span>
            <span className="text-xs tabular-nums opacity-70" title={t("Nombre de parties dans le modèle", "Number of parts in the model")}>{musclesOf(g.id, sex).length}</span>
          </button>
        </li>
      ))}
    </ul>
  );
}

function Favourites() {
  const t = useT();
  const nameOf = useName();
  const { sex, selectedId } = useSelection(useShallow((s) => ({ sex: s.sex, selectedId: s.selectedId })));
  const favourites = useMine((s) => s.favourites);
  const parts = favourites.map((id) => getStructure(sex === "female" ? `F_${id}` : id) ?? getStructure(id)).filter((s) => s !== undefined);
  if (!parts.length) return null;
  return (
    <section className="border-b border-border pb-1">
      <h3 className="px-1 py-1.5 text-sm font-medium">{t("Mes favoris", "My favourites")}</h3>
      <ul>
        {parts.map((s) => <li key={s.id}><button type="button" aria-pressed={s.id === selectedId} className={ROW} onClick={() => { useSelection.getState().find(s.id); showViewer(); }}>{nameOf(s)}</button></li>)}
      </ul>
    </section>
  );
}

function AllStructures() {
  const t = useT();
  const [query, setQuery] = useState("");
  const { sex, model, region } = useSelection(useShallow((s) => ({ sex: s.sex, model: s.model, region: s.region })));
  const { openModel, setRegion } = useSelection.getState();
  const found = searchStructures(STRUCTURES[model], query).filter((s) => !region || s.region === region);
  const whole = model === BODY[sex];
  return (
    <>
      <select aria-label={t("Modèle", "Model")} className={FIELD} value={model} onChange={(e) => openModel(e.target.value as ModelId)}>
        {modelsFor(sex).map((id) => <option key={id} value={id}>{t(MODELS[id].labelFr, MODELS[id].label)} ({STRUCTURES[id].length})</option>)}
      </select>
      {whole && (
        <select aria-label={t("Région", "Region")} className={FIELD} value={region ?? ""} onChange={(e) => setRegion((e.target.value || null) as Region | null)}>
          <option value="">{t("Toutes les régions", "All regions")}</option>
          {REGIONS.map((r) => <option key={r} value={r}>{t(REGION_FR[r], r)}</option>)}
        </select>
      )}
      <Input type="search" className="h-9 bg-card" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t("Chercher : biceps, cœur…", "Search: biceps, heart…")} aria-label={t("Chercher une partie du corps", "Search for a body part")} />
      <div className="min-h-0 flex-1 overflow-y-auto pr-1">
        {!query && <Favourites />}
        {found.length === 0 && (
          <p className="p-2 text-sm text-muted-foreground">
            {t(`Rien ne correspond à « ${query} » dans ce modèle. L'accueil liste ce qui manque encore.`, `Nothing matches “${query}” in this model. The home page lists what is still missing.`)}
          </p>
        )}
        {SYSTEMS.map((system) => {
          const items = found.filter((s) => s.system === system);
          if (!items.length) return null;
          // Remounting on search opens the groups that contain matches.
          return <SystemGroup key={`${model}-${system}-${query !== ""}`} system={system} items={items} startOpen={query !== "" || !whole} />;
        })}
      </div>
    </>
  );
}

export function StructureBrowser() {
  const t = useT();
  const [list, setList] = useState<"muscles" | "movements" | "all" | "quiz">("muscles");
  return (
    <div className="flex h-full min-h-0 flex-col gap-2 pt-1">
      <Choice label={t("Liste", "List")} value={list} onChange={setList} options={[["muscles", "Muscles"], ["movements", t("Gestes", "Movements")], ["all", t("Tout", "All"), t("Tout le corps", "Whole body")], ["quiz", "Quiz"]]} />
      {list === "muscles" ? <><SessionButton /><MuscleGroups /></> : list === "movements" ? <MovementList /> : list === "quiz" ? <QuizSettings /> : <AllStructures />}
    </div>
  );
}
