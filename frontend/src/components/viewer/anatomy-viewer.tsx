"use client";

import { Component, Suspense, type ReactNode } from "react";
import { Canvas } from "@react-three/fiber";
import { Environment, Lightformer, useGLTF, useProgress } from "@react-three/drei";
import { NeutralToneMapping } from "three";
import { Button } from "@/components/ui/button";
import { ROLE_COLORS } from "@/lib/anatomy/movement";
import { ATTACHMENTS, getStructure, MODELS } from "@/lib/anatomy/registry";
import { useLang, useName, useT } from "@/lib/i18n";
import { useSelection } from "@/lib/anatomy/selection-store";
import { useQuiz } from "@/lib/quiz/quiz-store";
import { Attachments } from "./attachments";
import { CameraRig } from "./camera-rig";
import { HeartPlayer } from "./heart-player";
import { LabelFinder, LabelOverlay } from "./labels";
import { MovementPlayer } from "./movement-player";
import { SoftShadows } from "./soft-shadows";
import { StructureModel } from "./structure-model";
import { BACKDROPS, backdropOf, Photographer, ViewerTools } from "./tools";

class ModelErrorBoundary extends Component<{ path: string; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(error: unknown) {
    console.error(`Could not show ${this.props.path}`, error);
  }
  render() {
    if (!this.state.failed) return this.props.children;
    // A class cannot use hooks, so the language is read once, when the error is shown.
    const t = (fr: string, en: string) => (useLang.getState().lang === "fr" ? fr : en);
    return (
      <div role="alert" className="absolute inset-0 grid place-content-center justify-items-center gap-3 p-6 text-center">
        <p className="text-lg font-medium">{t("Le modèle 3D ne peut pas s'afficher", "The 3D model could not be shown")}</p>
        <p className="max-w-sm text-sm text-muted-foreground">
          {t(
            `${this.props.path} n'a pas pu être chargé, ou ce navigateur n'a pas WebGL. La liste et les fiches fonctionnent toujours.`,
            `${this.props.path} failed to load, or this browser has no WebGL. The list and descriptions still work.`,
          )}
        </p>
        <Button
          onClick={() => {
            useGLTF.clear(this.props.path);
            this.setState({ failed: false });
          }}
        >
          {t("Réessayer", "Try again")}
        </Button>
      </div>
    );
  }
}

function Loading() {
  const t = useT();
  const active = useProgress((s) => s.active);
  if (!active) return null;
  return (
    <p role="status" className="pointer-events-none absolute inset-0 grid place-content-center text-sm text-muted-foreground">
      {t("Chargement du modèle…", "Loading model…")}
    </p>
  );
}

export function AnatomyViewer() {
  const model = useSelection((s) => s.model);
  const quiz = useQuiz((s) => s.round !== null);
  const hovered = useSelection((s) => getStructure(s.hoveredId));
  const movement = useSelection((s) => s.movement);
  const attachments = useSelection((s) => s.attachments && !s.movement && !s.heart) && ATTACHMENTS[model];
  const backdrop = useSelection(backdropOf), [middle, edge] = BACKDROPS[backdrop];
  const t = useT();
  const nameOf = useName();
  const legend = attachments ? [["#c8372b", t("Origine", "Origin")], ["#2465b8", t("Terminaison", "Insertion")]]
    : movement && [[ROLE_COLORS.works, t("Se contracte", "Contracts")], [ROLE_COLORS.stretches, t("S'étire", "Is stretched")]];
  return (
    <div
      className={`relative size-full ${backdrop === "dark" ? "text-white" : ""}`}
      style={{ cursor: hovered ? "pointer" : "grab", ...(backdrop !== "light" && { background: `radial-gradient(circle at 50% 38%, ${middle}, ${edge} 85%)` }) }}
    >
      <ModelErrorBoundary key={model} path={MODELS[model].path}>
        <Canvas
          frameloop="demand" dpr={[1, 2]} camera={{ fov: 35, near: 0.005, far: 50 }} gl={{ localClippingEnabled: true, antialias: false, toneMapping: NeutralToneMapping }}
          aria-label={t(`Modèle 3D : ${MODELS[model].labelFr}`, `3D model: ${MODELS[model].label}`)}
        >
          <directionalLight position={[2, 3, 4]} intensity={1.9} />
          <directionalLight position={[-3, 1, -4]} intensity={1.5} />
          {/* A photo studio, drawn once: large soft lights that shine on moist tissue. */}
          <Environment resolution={128} frames={1} environmentIntensity={0.9}>
            <color attach="background" args={["#8fa5a0"]} />
            <Lightformer form="rect" intensity={3} position={[0, 6, 2]} rotation-x={Math.PI / 2} scale={[8, 6, 1]} />
            <Lightformer form="rect" intensity={2.2} position={[4, 1, 4]} scale={[2, 7, 1]} target={[0, 0, 0]} />
            <Lightformer form="rect" intensity={1.6} position={[-5, 1, 2]} scale={[2, 7, 1]} target={[0, 0, 0]} />
            <Lightformer form="rect" intensity={2} position={[0, 1, -6]} scale={[6, 5, 1]} target={[0, 0, 0]} />
          </Environment>
          <SoftShadows />
          <Photographer />
          <Suspense fallback={null}>
            <StructureModel model={model} />
            <CameraRig model={model} />
            <MovementPlayer model={model} />
            <HeartPlayer model={model} />
            <LabelFinder />
          </Suspense>
          <Suspense fallback={null}>{attachments && <Attachments path={attachments} />}</Suspense>
        </Canvas>
        <LabelOverlay />
        <ViewerTools />
        <Loading />
      </ModelErrorBoundary>
      {legend && (
        <ul className="pointer-events-none absolute top-3 right-3 flex gap-3 rounded-lg bg-card/90 px-3 py-1.5 text-sm text-foreground">
          {legend.map(([color, text]) => <li key={color}><span className="mr-1.5 inline-block size-3 rounded-full" style={{ background: color }} />{text}</li>)}
        </ul>
      )}
      {hovered && !quiz && (
        <p className="pointer-events-none absolute bottom-3 left-1/2 w-max max-w-[90%] -translate-x-1/2 rounded-md bg-primary px-3 py-1 text-center text-sm text-primary-foreground">{nameOf(hovered)}</p>
      )}
    </div>
  );
}
