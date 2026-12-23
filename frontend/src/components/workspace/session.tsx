"use client";

import { useEffect, useState } from "react";
import { Dumbbell, Trash2, X } from "lucide-react";
import { create } from "zustand";
import { Choice } from "@/components/choice";
import { Button } from "@/components/ui/button";
import { useSelection } from "@/lib/anatomy/selection-store";
import { useT } from "@/lib/i18n";
import { exercisesOf, useMine } from "@/lib/mine-store";

/** `step` is null while the session is being prepared, then the exercise and the set that are on. */
export const useSession = create<{ open: boolean; step: { exercise: number; set: number } | null }>()(() => ({ open: false, step: null }));

export function SessionButton() {
  const t = useT();
  const count = useMine((s) => s.session.length);
  if (!count) return null;
  return <Button className="w-full" onClick={() => useSession.setState({ open: true })}><Dumbbell /> {t(`Ma séance (${count})`, `My session (${count})`)}</Button>;
}

function Rest({ seconds, onEnd }: { seconds: number; onEnd: () => void }) {
  const t = useT();
  const [left, setLeft] = useState(seconds);
  useEffect(() => {
    const end = Date.now() + seconds * 1000;
    const timer = setInterval(() => {
      const now = Math.ceil((end - Date.now()) / 1000);
      if (now > 0) setLeft(now);
      else onEnd();
    }, 200);
    return () => clearInterval(timer);
  }, [seconds, onEnd]);
  return (
    <div className="space-y-3 rounded-2xl bg-side-soft p-5 text-center">
      <p className="text-lg">{t("Repos", "Rest")}</p>
      <p role="timer" className="font-heading text-6xl font-semibold tabular-nums">{left}</p>
      <Button variant="outline" onClick={onEnd}>{t("Passer le repos", "Skip the rest")}</Button>
    </div>
  );
}

/** The user's own session: first the list, then one set after the other with the muscles lit in the model. */
export function SessionSheet() {
  const t = useT();
  const { session, togglePlanned } = useMine();
  const step = useSession((s) => s.step);
  const [pause, setPause] = useState("60");
  const [resting, setResting] = useState(false);
  const exercises = exercisesOf(session);
  const now = step && exercises[step.exercise];
  // Before the session starts, choosing a part opens its sheet instead.
  useEffect(() => useSelection.subscribe((s, before) => {
    if (s.selectedId && s.selectedId !== before.selectedId && !useSession.getState().step) useSession.setState({ open: false });
  }), []);
  const go = (exercise: number, set: number) => {
    useSession.setState({ step: { exercise, set } });
    const next = exercises[exercise];
    if (next && set === 1) useSelection.getState().openGroup(next.group);
  };
  const [endRest] = useState(() => () => setResting(false));
  const done = () => {
    const last = step!.set >= now!.sets;
    if (!last || step!.exercise + 1 < exercises.length) setResting(true);
    if (last) go(step!.exercise + 1, 1);
    else go(step!.exercise, step!.set + 1);
  };
  return (
    <div className="side-sport flex h-full min-h-0 flex-col overflow-hidden rounded-3xl border-t-4 border-(--side) bg-card">
      <div className="flex items-start justify-between gap-2 px-5 pt-4 pb-3">
        <h2 className="text-2xl leading-tight font-semibold">{t("Ma séance", "My session")}</h2>
        <Button size="icon" variant="ghost" aria-label={t("Fermer la séance", "Close the session")} onClick={() => useSession.setState({ open: false, step: null })}><X /></Button>
      </div>
      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-5 pb-5">
        {now ? (
          <>
            <p className="text-sm text-muted-foreground">{t(`Exercice ${step.exercise + 1} sur ${exercises.length}`, `Exercise ${step.exercise + 1} of ${exercises.length}`)}, {t(...now.group.label)}</p>
            {resting && <Rest seconds={Number(pause)} onEnd={endRest} />}
            <div>
              <p className="text-side">{resting ? t("Ensuite", "Next") : t("À vous", "Your turn")}</p>
              <h3 className="text-xl font-semibold">{t(...now.name)}</h3>
              <p className="font-heading text-lg font-semibold">{t(`Série ${step.set} sur ${now.sets} : ${now.one}`, `Set ${step.set} of ${now.sets}: ${now.one}`)}{now.perSide && t(", de chaque côté", ", each side")}</p>
            </div>
            <p className="leading-relaxed">{t(...now.how)}</p>
            {!resting && <Button size="lg" onClick={done}>{t("Série faite", "Set done")}</Button>}
          </>
        ) : step ? (
          <div role="status" className="space-y-3">
            <h3 className="text-xl font-semibold">{t("Séance terminée", "Session complete")}</h3>
            <p>{t("Buvez, étirez-vous doucement et laissez un jour de repos à ces muscles.", "Drink, stretch gently and give these muscles a day of rest.")}</p>
            <Button onClick={() => useSession.setState({ step: null })}>{t("Revenir à la liste", "Back to the list")}</Button>
          </div>
        ) : exercises.length === 0 ? (
          <p>{t("Votre séance est vide. Ouvrez un muscle, côté Sport, et ajoutez des exercices.", "Your session is empty. Open a muscle, on its Sport side, and add exercises.")}</p>
        ) : (
          <>
            <ul className="divide-y divide-border">
              {exercises.map((e) => (
                <li key={`${e.group.id}-${e.name[1]}`} className="flex items-center gap-2 py-2">
                  <span className="min-w-0 flex-1"><span className="block font-medium">{t(...e.name)}</span><span className="text-sm text-muted-foreground">{t(...e.group.label)}</span></span>
                  <span className="shrink-0 font-heading font-semibold whitespace-nowrap text-side tabular-nums">{e.dose}</span>
                  <Button size="icon" variant="ghost" aria-label={t(`Retirer : ${e.name[0]}`, `Remove: ${e.name[1]}`)} onClick={() => togglePlanned({ group: e.group.id, exercise: e.name[1] })}><Trash2 /></Button>
                </li>
              ))}
            </ul>
            <div className="flex flex-wrap items-center gap-2 text-sm">
              {t("Repos entre les séries", "Rest between sets")}
              <Choice label={t("Repos entre les séries", "Rest between sets")} value={pause} onChange={setPause} options={["30", "60", "90", "120"].map((s) => [s, `${s} s`] as const)} />
            </div>
            <Button size="lg" onClick={() => { setResting(false); go(0, 1); }}>{t("Lancer la séance", "Start the session")}</Button>
            <p className="rounded-lg bg-side-soft p-3 text-sm">{t("Échauffez-vous 5 à 10 minutes avant. Arrêtez un exercice qui fait mal.", "Warm up for 5 to 10 minutes first. Stop any exercise that hurts.")}</p>
          </>
        )}
      </div>
    </div>
  );
}
