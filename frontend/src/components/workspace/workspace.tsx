"use client";

import dynamic from "next/dynamic";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect } from "react";
import { Choice } from "@/components/choice";
import { TRAINING_GROUPS } from "@/data/training";
import { useSelection } from "@/lib/anatomy/selection-store";
import { useT } from "@/lib/i18n";
import { useMine } from "@/lib/mine-store";
import { useQuiz } from "@/lib/quiz/quiz-store";
import { HeartBar, HeartSheet } from "./heart";
import { InfoPanel } from "./info-panel";
import { Microscope } from "./microscope";
import { MovementBar, MovementSheet } from "./movements";
import { QuizSheet } from "./quiz";
import { SessionSheet, useSession } from "./session";
import { StructureBrowser } from "./structure-browser";
import { ViewControls, Views } from "./view-controls";

// WebGL needs the browser, so the viewer is never rendered on the server.
const AnatomyViewer = dynamic(() => import("@/components/viewer/anatomy-viewer").then((m) => m.AnatomyViewer), { ssr: false });

/** Opens what the address asks for: `?corps=femme` or `?corps=homme`, `?groupe=` with a training group id, or `?partie=` with a structure id. */
function OpenFromUrl() {
  const params = useSearchParams();
  useEffect(() => {
    const { setSex, openGroup, find } = useSelection.getState();
    const corps = params.get("corps");
    if (corps === "femme" || corps === "homme") setSex(corps === "femme" ? "female" : "male");
    const group = TRAINING_GROUPS.find((g) => g.id === params.get("groupe"));
    if (group) openGroup(group);
    const part = params.get("partie");
    if (part) find(part);
  }, [params]);
  return null;
}

export function Workspace() {
  const t = useT();
  const sex = useSelection((s) => s.sex);
  const micro = useSelection((s) => s.micro);
  const movement = useSelection((s) => s.movement);
  const heart = useSelection((s) => s.heart);
  const quiz = useQuiz((s) => s.round !== null);
  const session = useSession((s) => s.open);
  useEffect(() => void useMine.persist.rehydrate(), []);
  return (
    <main className="grid gap-3 px-3 pb-3 lg:h-[calc(100dvh-3.5rem)] lg:grid-cols-[17rem_minmax(0,1fr)_25rem] lg:grid-rows-[minmax(0,1fr)]">
      <Suspense fallback={null}><OpenFromUrl /></Suspense>
      <h1 className="sr-only">{t("Corps en 3D", "3D body")}</h1>
      <section id="viewer" aria-label={t("Modèle 3D et outils", "3D model and tools")} className="viewer group relative flex min-w-0 flex-col overflow-hidden rounded-3xl lg:col-start-2 lg:row-start-1">
        {/* The 3D view stays loaded under the microscope, unseen and out of reach. */}
        <div className={micro ? "invisible contents" : "contents"} inert={micro !== null}>
          <div className="relative h-[58dvh] group-[:fullscreen]:h-auto group-[:fullscreen]:min-h-0 group-[:fullscreen]:flex-1 lg:h-auto lg:min-h-0 lg:flex-1">
            <AnatomyViewer />
            {!quiz && <Choice
              className="absolute top-3 left-3"
              label={t("Corps affiché", "Body shown")} value={sex} onChange={useSelection.getState().setSex}
              options={[["female", t("Femme", "Woman")], ["male", t("Homme", "Man")]]}
            />}
          </div>
          {quiz ? <div className="border-t border-foreground/10 px-3 py-2"><Views /></div> : heart ? <HeartBar view={heart} /> : movement ? <MovementBar movement={movement} /> : <ViewControls />}
        </div>
        {micro && <Microscope key={micro} id={micro} />}
      </section>
      <aside aria-label={t("Fiche", "Details")} className="min-h-0 lg:col-start-3 lg:row-start-1">{quiz ? <QuizSheet /> : heart ? <HeartSheet /> : movement ? <MovementSheet movement={movement} /> : session ? <SessionSheet /> : <InfoPanel />}</aside>
      <aside aria-label={t("Liste", "List")} className="h-[70dvh] min-h-0 lg:col-start-1 lg:row-start-1 lg:h-auto"><StructureBrowser /></aside>
    </main>
  );
}
