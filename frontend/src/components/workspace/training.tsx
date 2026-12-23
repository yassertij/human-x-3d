"use client";

import { useState } from "react";
import { Check, ExternalLink, Play, Plus } from "lucide-react";
import { Choice } from "@/components/choice";
import type { TrainingGroup, Video } from "@/data/training";
import { Button } from "@/components/ui/button";
import { useT } from "@/lib/i18n";
import { isPlanned, useMine } from "@/lib/mine-store";
import { SessionButton } from "./session";

function VideoPlayer({ video }: { video: Video }) {
  const t = useT();
  const [playing, setPlaying] = useState(false);
  return (
    <div className="space-y-1">
      {playing ? (
        <iframe
          className="aspect-video w-full rounded-lg bg-foreground" src={`https://www.youtube-nocookie.com/embed/${video.id}?autoplay=1`} title={video.title}
          allow="autoplay; encrypted-media; fullscreen; picture-in-picture" allowFullScreen referrerPolicy="strict-origin-when-cross-origin"
        />
      ) : (
        <button type="button" onClick={() => setPlaying(true)} className="flex w-full items-center gap-3 rounded-lg bg-side-soft p-3 text-left hover:brightness-95">
          <span className="grid size-11 shrink-0 place-content-center rounded-full bg-side text-white"><Play className="size-5" aria-hidden /></span>
          <span>
            <span className="sr-only">{t("Lire la vidéo : ", "Play the video: ")}</span>
            <span className="block leading-snug font-medium">{video.title}</span>
            <span className="block text-sm text-muted-foreground">{video.channel}{video.language === "en" && t(", en anglais", ", in English")}</span>
          </span>
        </button>
      )}
      <a href={`https://www.youtube.com/watch?v=${video.id}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:underline">
        {t("Ouvrir sur YouTube", "Open on YouTube")} <ExternalLink className="size-3" aria-hidden />
      </a>
    </div>
  );
}

function PlanButton({ planned, name, onClick }: { planned: boolean; name: string; onClick: () => void }) {
  const t = useT();
  return (
    <Button size="sm" variant={planned ? "default" : "outline"} aria-pressed={planned} aria-label={t(`Dans ma séance : ${name}`, `In my session: ${name}`)} className="mt-2" onClick={onClick}>
      {planned ? <><Check /> {t("Dans ma séance", "In my session")}</> : <><Plus /> {t("Ajouter à ma séance", "Add to my session")}</>}
    </Button>
  );
}

export function Training({ group }: { group: TrainingGroup }) {
  const t = useT();
  const [place, setPlace] = useState<"home" | "gym">("home");
  const exercises = group[place];
  const { session, togglePlanned } = useMine();
  return (
    <>
      <section className="space-y-2">
        <h3 className="text-lg font-semibold text-side">{t("Vidéos explicatives", "Explanatory videos")}</h3>
        {group.videos.map((v) => <VideoPlayer key={v.id} video={v} />)}
        <p className="text-xs text-muted-foreground">
          {t("Vidéos de tiers, en français sauf mention contraire. La lecture charge YouTube. Leur contenu n'a pas été vérifié par un professionnel pour cette application.", "Third-party videos, mostly in French. Playing one loads YouTube. No professional has reviewed them for this app.")}
        </p>
      </section>
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-lg font-semibold text-side">{t("Exercices", "Exercises")}</h3>
          <Choice label={t("Lieu", "Place")} value={place} onChange={setPlace} options={[["home", t("À la maison", "At home")], ["gym", t("À la salle", "At the gym")]]} />
        </div>
        {exercises.length === 0 && (
          <p className="text-sm">{t("Pas de machine utile pour ce groupe : les exercices à la maison suffisent.", "No machine is useful for this group: the home exercises are enough.")}</p>
        )}
        <ul className="divide-y divide-border">
          {exercises.map((e) => (
            <li key={e.name[1]} className="py-3 first:pt-0">
              <div className="flex items-baseline justify-between gap-3">
                <h4 className="font-heading text-base font-semibold">{t(...e.name)}</h4>
                <span className="shrink-0 font-heading text-base font-semibold whitespace-nowrap text-side tabular-nums">{e.dose}</span>
              </div>
              <p className="text-sm leading-relaxed">{t(...e.how)}{e.perSide && ` ${t("À faire de chaque côté.", "Do both sides.")}`}</p>
              <PlanButton planned={isPlanned(session, { group: group.id, exercise: e.name[1] })} name={t(...e.name)} onClick={() => togglePlanned({ group: group.id, exercise: e.name[1] })} />
            </li>
          ))}
        </ul>
        <SessionButton />
        <p className="rounded-lg bg-side-soft p-3 text-sm">
          {t(
            "Lecture : séries × répétitions, ou durée. Choisissez une charge qui laisse 2 ou 3 répétitions en réserve et gardez un jour de repos entre deux séances du même muscle. Ce sont des repères de départ, pas un programme personnel.",
            "Read as sets × repetitions, or time. Pick a load that leaves 2 or 3 repetitions in reserve, and rest a day between sessions for the same muscle. These are starting points, not a personal programme.",
          )}
        </p>
      </section>
    </>
  );
}
