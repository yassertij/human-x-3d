"use client";

import { Pause, Play, X } from "lucide-react";
import { Choice } from "@/components/choice";
import { Button } from "@/components/ui/button";
import { MOVEMENTS } from "@/data/movements";
import { REFERENCES } from "@/data/references";
import type { Text } from "@/data/training";
import { movementOf, movementsOf, ROLE_COLORS, roleIn, type Playing, type Role } from "@/lib/anatomy/movement";
import { momentAt, usePlayer } from "@/lib/anatomy/player-store";
import { sideOf, STRUCTURES } from "@/lib/anatomy/registry";
import { useSelection } from "@/lib/anatomy/selection-store";
import type { AnatomicalStructure } from "@/lib/anatomy/types";
import { useName, useT } from "@/lib/i18n";
import { HeartButton } from "./heart";

const Dot = ({ role }: { role: Role }) => <span aria-hidden className="size-2.5 shrink-0 rounded-full" style={{ background: ROLE_COLORS[role] }} />;
/** On a phone the sheet is below the model. */
const play = (movement: Playing) => {
  useSelection.getState().setMovement(movement);
  document.getElementById("viewer")?.scrollIntoView?.({ block: "nearest" });
};

/** The movements that a muscle takes part in. */
export function MovementsOf({ structure }: { structure: AnatomicalStructure }) {
  const t = useT();
  const found = movementsOf(structure);
  if (!found.length) return <p className="text-sm text-muted-foreground">{t("Aucun geste n'est encore animé pour ce muscle.", "No movement of this muscle is animated yet.")}</p>;
  return (
    <>
      <p>
        {t("Choisissez un geste pour le voir travailler. En rouge, il se contracte.", "Pick a movement to see it work. In red, it contracts.")}
        {found.some((m) => m.role === "stretches") && t(" En bleu, il s'étire.", " In blue, it is stretched.")}
      </p>
      <div className="flex flex-wrap gap-1.5 pt-2">
        {found.map(({ movement, role, side }) => (
          <Button key={movement.id} size="sm" variant="outline" className="h-auto max-w-full shrink py-1 text-left whitespace-normal" onClick={() => play({ id: movement.id, side })}>
            <Dot role={role} /><span className="sr-only">{role === "works" ? t("Se contracte :", "Contracts:") : t("S'étire :", "Is stretched:")}</span> {t(...movement.name)}
          </Button>
        ))}
      </div>
    </>
  );
}

/** Zones by the joints that move, the legs first: some of their movements also take the arms out of the way. */
const ZONES: [Text, RegExp][] = [[["Jambes et pieds", "Legs and feet"], /HIP|KNEE|ANKLE|TOES/], [["Tête et buste", "Head and trunk"], /TRUNK|NECK|JAW/], [["Bras et mains", "Arms and hands"], /./]];
const zoneOf = (id: string) => ZONES.find(([, joints]) => joints.test(Object.keys(movementOf(id).to).join()))!;

export function MovementList() {
  const t = useT();
  const playing = useSelection((s) => s.movement);
  return (
    <div className="min-h-0 flex-1 overflow-y-auto">
      <HeartButton className="mt-1 w-full" />
      {[...ZONES].reverse().map((zone) => (
        <section key={zone[0][1]}>
          <h3 className="px-2 pt-2 pb-1 font-semibold">{t(...zone[0])}</h3>
          <ul>
            {MOVEMENTS.filter((m) => zoneOf(m.id) === zone).map((m) => (
              <li key={m.id}>
                <button
                  type="button" aria-pressed={m.id === playing?.id} onClick={() => play({ id: m.id, side: playing?.side ?? "LEFT" })}
                  className="w-full rounded-md px-2 py-1.5 text-left text-sm hover:bg-accent aria-pressed:bg-primary aria-pressed:text-primary-foreground"
                >
                  {t(...m.name)}
                </button>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

/** The controls of a movement. They take the place of the tools of the still model. */
export function MovementBar({ movement: { id, side } }: { movement: Playing }) {
  const t = useT();
  const { ready, playing, progress, speed } = usePlayer();
  const { name, steps, degrees: [from, to], oneSide } = movementOf(id);
  const { setMovement } = useSelection.getState();
  const second = progress >= 0.5;
  return (
    <section aria-label={t("Geste", "Movement")} className="space-y-2 border-t border-foreground/10 px-3 py-2">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <Button size="icon-lg" disabled={ready < 1} aria-label={playing ? t("Mettre en pause", "Pause") : t("Lire", "Play")} onClick={() => usePlayer.setState({ playing: !playing })}>
          {playing ? <Pause /> : <Play />}
        </Button>
        <input
          type="range" min={0} max={1} step={0.001} value={progress} disabled={ready < 1} aria-label={t("Avancement du geste", "Progress of the movement")}
          aria-valuetext={second ? t("retour", "way back") : t("aller", "way there")} onChange={(e) => usePlayer.setState({ progress: e.target.valueAsNumber, playing: false })}
          className="min-w-32 flex-1 accent-primary"
        />
        <span className="w-12 text-right font-heading text-xl font-semibold tabular-nums">{Math.round(from + (to - from) * momentAt(progress))}°</span>
        <Choice label={t("Vitesse", "Speed")} value={String(speed)} onChange={(v) => usePlayer.setState({ speed: Number(v) })} options={[["0.5", "×½"], ["1", "×1"], ["2", "×2"]]} />
        {oneSide && <Choice label={t("Côté du corps", "Side of the body")} value={side} onChange={(s) => setMovement({ id, side: s })} options={[["LEFT", t("Gauche", "Left")], ["RIGHT", t("Droite", "Right")]]} />}
        <Button size="sm" variant="outline" onClick={() => setMovement(null)}><X /> {t("Arrêter le geste", "Stop the movement")}</Button>
      </div>
      {/* A fixed height, so that the model does not move when the sentence changes. */}
      <p className="min-h-18 text-[0.95rem] leading-snug sm:min-h-12" aria-live={playing ? "off" : "polite"}>
        <strong>{t(...name)}.</strong> {ready < 1 ? t(`Préparation des muscles, ${Math.round(ready * 100)} %`, `Preparing the muscles, ${Math.round(ready * 100)}%`) : t(...steps[second ? 1 : 0])}
      </p>
    </section>
  );
}

/** What takes part in the movement on screen. It takes the place of the sheet of the selected part. */
export function MovementSheet({ movement }: { movement: Playing }) {
  const t = useT();
  const nameOf = useName();
  const model = useSelection((s) => s.model);
  const { name, oneSide, normal } = movementOf(movement.id);
  // When both sides move, each muscle is named once.
  const taking = STRUCTURES[model].filter((s) => oneSide || sideOf(s.name) !== "RIGHT").map((structure) => ({ structure, role: roleIn(movement, structure) }));
  const lists: [Role, string][] = [["works", t("Se contractent", "Contract")], ["stretches", t("S'étirent", "Are stretched")]];
  return (
    <div className="side-sport flex h-full min-h-0 flex-col overflow-hidden rounded-3xl border-t-4 border-(--side) bg-card">
      <h2 className="px-5 pt-4 pb-3 text-2xl leading-tight font-semibold text-balance">{t(...name)}</h2>
      <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-5 pb-5">
        {lists.map(([role, title]) => {
          const muscles = taking.filter((m) => m.role === role);
          return muscles.length > 0 && (
            <section key={role}>
              <h3 className="flex items-center gap-2 text-lg font-semibold"><Dot role={role} />{title}</h3>
              <ul className="flex flex-wrap gap-1.5 pt-2">
                {muscles.map(({ structure }) => (
                  <li key={structure.id}>
                    <Button size="sm" variant="outline" className="h-auto max-w-full shrink py-1 text-left whitespace-normal" onClick={() => useSelection.getState().find(structure.id)}>
                      {oneSide ? nameOf(structure) : nameOf(structure).replace(/ gauches?\b|\bleft /i, "")}
                    </Button>
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
        {normal && (
          <section>
            <h3 className="text-lg font-semibold">{t("Amplitude normale", "Normal range")}</h3>
            <p className="text-[0.95rem] leading-relaxed">
              {t(...normal[0])}{t(` : ${normal[1]}° chez les femmes et ${normal[2]}° chez les hommes, en moyenne, de 20 à 44 ans. `, `: ${normal[1]}° in women and ${normal[2]}° in men, on average, from 20 to 44 years. `)}
              <a className="underline underline-offset-2" href={REFERENCES.jointRanges.url} target="_blank" rel="noreferrer">{t("Source de ces mesures", "Source of these measurements")}</a>
            </p>
          </section>
        )}
        <p className="rounded-lg bg-side-soft p-3 text-sm">
          {t(
            "Les os tournent autour d'axes mesurés sur leurs surfaces. Chaque muscle s'allonge ou se raccourcit avec eux, en gardant son volume. C'est une illustration : aucune force n'est calculée, et personne n'a relu ce geste.",
            "The bones turn around axes measured on their surfaces. Each muscle lengthens or shortens with them and keeps its volume. This is an illustration: no force is computed, and nobody has reviewed this movement.",
          )}
        </p>
      </div>
    </div>
  );
}
