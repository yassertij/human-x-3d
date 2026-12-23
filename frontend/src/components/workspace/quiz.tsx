"use client";

import { useEffect } from "react";
import { Check, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { muscleNotes } from "@/data/muscles";
import { PROFILES_FR } from "@/data/profiles-fr";
import { MODES, THEMES } from "@/data/quiz";
import type { Text } from "@/data/training";
import { getProfile, getStructure } from "@/lib/anatomy/registry";
import { useSelection } from "@/lib/anatomy/selection-store";
import type { AnatomicalStructure } from "@/lib/anatomy/types";
import { useName, useT } from "@/lib/i18n";
import { bothSides, LENGTH } from "@/lib/quiz/quiz";
import { bestOf, useQuiz } from "@/lib/quiz/quiz-store";

const toViewer = () => document.getElementById("viewer")?.scrollIntoView?.({ block: "nearest" });

/** The choice of a quiz, in the place of the list: the list would give the answers away. */
export function QuizSettings() {
  const t = useT();
  const { theme, mode, round, at, set, start, stop } = useQuiz();
  useEffect(() => () => useQuiz.getState().stop(), []);
  const best = bestOf(theme, mode);
  if (round && at < LENGTH)
    return <Button variant="outline" className="w-full" onClick={stop}><X /> {t("Arrêter le quiz", "Stop the quiz")}</Button>;
  return (
    <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-1">
      <fieldset className="space-y-1.5">
        <legend className="pb-1 font-semibold">{t("Exercice", "Exercise")}</legend>
        {MODES.map((m) => (
          <label key={m.id} className="block cursor-pointer rounded-lg bg-card p-2.5 text-sm has-checked:bg-primary has-checked:text-primary-foreground has-focus-visible:ring-3 has-focus-visible:ring-ring/50">
            <input type="radio" name="mode" className="sr-only" checked={m.id === mode} onChange={() => set({ mode: m.id })} />
            <strong className="block font-heading text-base font-semibold">{t(...m.name)}</strong>{t(...m.how)}
          </label>
        ))}
      </fieldset>
      {mode !== "nerve" && (
        <label className="block space-y-1.5">
          <span className="font-semibold">{t("Thème", "Theme")}</span>
          <select className="h-9 w-full rounded-lg border border-input bg-card px-2 text-sm" value={theme} onChange={(e) => set({ theme: e.target.value as typeof theme })}>
            {THEMES.map((x) => <option key={x.id} value={x.id}>{t(...x.name)}</option>)}
          </select>
        </label>
      )}
      <Button className="w-full" onClick={() => { start(); toViewer(); }}>{t("Commencer", "Start")}</Button>
      {best > 0 && <p className="text-sm">{t(`Votre meilleur résultat : ${best} sur ${LENGTH}.`, `Your best result: ${best} out of ${LENGTH}.`)}</p>}
    </div>
  );
}

/** One thing to remember about a part, from its sheet. */
function Fact({ part }: { part: AnatomicalStructure }) {
  const t = useT();
  const action = part.system === "muscular" && muscleNotes(part.name)?.action, profile = getProfile(part.id);
  const text: Text | false | undefined = action || (profile && [PROFILES_FR[profile.subject].functions[0], profile.functions[0]]);
  return text ? <p className="text-[0.95rem] leading-relaxed">{t(...text)}</p> : null;
}

export function QuizSheet() {
  const t = useT();
  const nameOf = useName();
  const { round, at, mode, wrong, solved, points, answer, reveal, next, start, stop } = useQuiz();
  if (!round) return null;
  const done = at === LENGTH, score = points.filter(Boolean).length;
  const { target, answer: right, options } = round[Math.min(at, LENGTH - 1)];
  const missed = round.filter((_, i) => points[i] === false);
  const good = points[at];
  return (
    <div className="side-medical flex h-full min-h-0 flex-col overflow-hidden rounded-3xl border-t-4 border-(--side) bg-card">
      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-5">
        {done ? (
          <>
            <h2 className="text-2xl font-semibold">{t(`${score} bonnes réponses sur ${LENGTH}`, `${score} right answers out of ${LENGTH}`)}</h2>
            {missed.length > 0 && (
              <section>
                <h3 className="text-lg font-semibold text-side">{t("À revoir", "To learn again")}</h3>
                <p className="pb-2 text-sm">{t("Choisissez une partie pour ouvrir sa fiche.", "Pick a part to open its sheet.")}</p>
                <div className="flex flex-wrap gap-1.5">
                  {missed.map((q) => (
                    <Button key={q.target.id} size="sm" variant="outline" className="h-auto max-w-full shrink py-1 text-left whitespace-normal" onClick={() => { stop(); useSelection.getState().find(q.target.id); }}>{t(...bothSides(q.target))}</Button>
                  ))}
                </div>
              </section>
            )}
            <div className="flex flex-wrap gap-2">
              <Button onClick={() => { start(); toViewer(); }}>{t("Recommencer", "Play again")}</Button>
              <Button variant="outline" onClick={stop}>{t("Terminer", "Finish")}</Button>
            </div>
          </>
        ) : (
          <>
            <div>
              <p className="flex justify-between text-sm text-muted-foreground"><span>{t(`Question ${at + 1} sur ${LENGTH}`, `Question ${at + 1} of ${LENGTH}`)}</span><span>{t(`Bonnes réponses : ${score}`, `Right answers: ${score}`)}</span></p>
              <progress className="h-1.5 w-full appearance-none overflow-hidden rounded-full [&::-moz-progress-bar]:bg-primary [&::-webkit-progress-bar]:bg-secondary [&::-webkit-progress-value]:bg-primary" value={at + Number(solved)} max={LENGTH} aria-label={t("Avancement du quiz", "Progress of the quiz")} />
            </div>
            <h2 className="text-2xl leading-tight font-semibold text-balance">
              {mode === "find" ? t(`Cliquez sur : ${right[0]}`, `Click: ${right[1]}`)
                : mode === "nerve" ? t(`Quel nerf commande ce muscle : ${bothSides(target)[0]} ?`, `Which nerve controls this muscle: ${bothSides(target)[1]}?`)
                : t("Quelle est la partie allumée en vert ?", "Which part is lit in green?")}
            </h2>
            {options.length > 0 && (
              <ul className="space-y-2">
                {options.map((option) => {
                  const isRight = solved && option[1] === right[1], isWrong = wrong.includes(option[1]);
                  return (
                    <li key={option[1]}>
                      <Button
                        variant="outline" disabled={solved} onClick={() => answer(option[1])}
                        className={`h-auto w-full justify-between py-2 text-left text-base whitespace-normal disabled:opacity-100 ${isRight ? "border-[#1b7848] bg-[#1b7848]/10" : isWrong ? "border-destructive bg-destructive/10" : ""}`}
                      >
                        {t(...option)}
                        {isRight && <Check aria-label={t("bonne réponse", "right answer")} />}{isWrong && <X aria-label={t("mauvaise réponse", "wrong answer")} />}
                      </Button>
                    </li>
                  );
                })}
              </ul>
            )}
            {mode === "find" && !solved && (
              <>
                <p>{t("Tournez le corps et approchez-vous si besoin.", "Turn the body and move closer if needed.")}</p>
                {wrong.length > 0 && (
                  <p role="status" className="rounded-lg bg-side-soft p-3">
                    {t(`Non, c'était : ${nameOf(getStructure(wrong.at(-1)!)!)}. Elle est retirée, vous voyez maintenant ce qu'elle couvrait.`, `No, that was: ${nameOf(getStructure(wrong.at(-1)!)!)}. It has been removed, so you now see what it covered.`)}
                  </p>
                )}
                <Button variant="outline" onClick={reveal}>{t("Montrer la réponse", "Show the answer")}</Button>
              </>
            )}
            {solved && (
              <div className="space-y-2" role="status">
                <p className="font-heading text-lg font-semibold">{good ? t("Bonne réponse", "Right") : t(`C'était : ${right[0]}`, `It was: ${right[1]}`)}</p>
                <Fact part={target} />
                <Button onClick={() => { next(); if (at + 1 < LENGTH) toViewer(); }}>{at + 1 < LENGTH ? t("Question suivante", "Next question") : t("Voir le résultat", "See the result")}</Button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
