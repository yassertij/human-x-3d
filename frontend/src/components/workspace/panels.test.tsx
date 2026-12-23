// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { readFileSync } from "node:fs";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { useSelection } from "@/lib/anatomy/selection-store";
import { useLang } from "@/lib/i18n";
import { useHeart } from "@/lib/heart/heart-store";
import { useQuiz } from "@/lib/quiz/quiz-store";
import { useMine } from "@/lib/mine-store";
import { HeartButton, HeartSheet } from "./heart";
import { InfoPanel } from "./info-panel";
import { QuizSheet } from "./quiz";
import { SessionSheet, useSession } from "./session";
import { StructureBrowser } from "./structure-browser";
import { Microscope } from "./microscope";
import { ViewControls } from "./view-controls";

beforeEach(() => {
  useSelection.setState(useSelection.getInitialState(), true);
  useLang.setState({ lang: "fr" });
});
afterEach(cleanup);
const click = (name: string | RegExp, role = "button") => fireEvent.click(screen.getByRole(role, { name }));

it("opens the profile of a structure found by search", () => {
  render(<><StructureBrowser /><InfoPanel /></>);
  click("Tout le corps");
  fireEvent.change(screen.getByRole("searchbox"), { target: { value: "lobe caude foie" } });
  click("Lobe caudé du foie");
  expect(screen.getByRole("heading", { name: "Lobe caudé du foie" })).toBeTruthy();
  expect(useSelection.getState().contextOpacity).toBeLessThan(1);
  expect(screen.getByText("Hepar")).toBeTruthy();
  expect(screen.getByRole("link", { name: /Pelvis: Liver/ }).getAttribute("href")).toContain("29763190");
});

it("speaks English on request", () => {
  useLang.setState({ lang: "en" });
  useSelection.getState().select("SKE_LEFT_LUNATE");
  render(<InfoPanel />);
  expect(screen.getByRole("heading", { name: "Left lunate" })).toBeTruthy();
  expect(screen.getByText("Text of the “Hand and wrist” profile.")).toBeTruthy();
  cleanup();
  useSelection.getState().select("DIG_LESSER_OMENTUM");
  render(<InfoPanel />);
  expect(screen.getByText(/No educational profile has been written/)).toBeTruthy();
});

it("opens a microscope drawing from an organ, and names its cells", async () => {
  vi.stubGlobal("fetch", async (url: string) => new Response(readFileSync(`public${url}`)));
  useSelection.getState().select("URI_LEFT_KIDNEY");
  render(<InfoPanel />);
  click("Le filtre : corpuscule rénal");
  expect(useSelection.getState().micro).toBe("kidney-renal-corpuscle");
  render(<Microscope id="kidney-renal-corpuscle" />);
  fireEvent.click(await screen.findByRole("button", { name: "Podocyte" }));
  expect(screen.getByRole("button", { name: "Podocyte" }).getAttribute("aria-pressed")).toBe("true");
  click("Revenir en 3D");
  expect(useSelection.getState().micro).toBeNull();
});

it("leads from a muscle to its attachments and its nerve", () => {
  useSelection.getState().select("MUS_LEFT_BRACHIORADIALIS");
  render(<InfoPanel />);
  click("Voir ses attaches sur les os");
  expect(useSelection.getState().attachments).toBe(true);
  click("Nerf radial gauche");
  expect(useSelection.getState().selectedId).toBe("NER_LEFT_RADIAL_NERVE");
});

it("shows a landmark of a bone", () => {
  useSelection.getState().select("SKE_LEFT_TIBIA");
  render(<InfoPanel />);
  click("Malléole médiale");
  expect(useSelection.getState()).toMatchObject({ isolated: true, camera: { target: "SKE_LEFT_TIBIA" } });
  expect(screen.getByRole("button", { name: "Malléole médiale" }).getAttribute("aria-pressed")).toBe("true");
});

it("moves from the body's heart to the detailed heart, for each sex", () => {
  for (const [sex, id, model] of [["male", "CVS_WALL_OF_VENTRICLES", "heart"], ["female", "F_CVS_WALL_OF_VENTRICLES", "heartF"]] as const) {
    useSelection.getState().setSex(sex);
    useSelection.getState().select(id);
    render(<InfoPanel />);
    click("Ouvrir le modèle détaillé : Cœur");
    expect(useSelection.getState().model).toBe(model);
    cleanup();
  }
});

it("lists home and gym exercises, and loads YouTube only when a video is played", () => {
  const { container } = render(<><StructureBrowser /><InfoPanel /></>);
  click(/^Quadriceps/);
  expect(screen.getByRole("heading", { name: "Squat" })).toBeTruthy();
  click("À la salle");
  expect(screen.getByRole("heading", { name: "Presse à cuisses" })).toBeTruthy();
  expect(container.querySelector("iframe")).toBeNull();
  fireEvent.click(screen.getAllByRole("button", { name: /^Lire la vidéo/ })[0]);
  expect(container.querySelector("iframe")!.src).toContain("https://www.youtube-nocookie.com/embed/KySeEJfm6qA");
});

it("does not invent exercises for a bone", () => {
  useSelection.getState().select("SKE_LEFT_TIBIA");
  useSelection.getState().setSide("sport");
  render(<InfoPanel />);
  expect(screen.getByText(/ne se travaille pas directement/)).toBeTruthy();
});

it("only enables dissection when something is selected", () => {
  render(<ViewControls />);
  expect((screen.getByRole("button", { name: "Isoler" }) as HTMLButtonElement).disabled).toBe(true);
  click("Dos");
  expect(useSelection.getState().camera).toEqual({ target: null, direction: "back" });
});

it("filters the list by region", () => {
  render(<StructureBrowser />);
  click("Tout le corps");
  fireEvent.change(screen.getByRole("combobox", { name: "Région" }), { target: { value: "neck" } });
  fireEvent.change(screen.getByRole("searchbox"), { target: { value: "vertebra" } });
  expect(screen.getByRole("button", { name: "Troisième vertèbre cervicale (C3)" })).toBeTruthy();
  expect(screen.queryByRole("button", { name: /Troisième vertèbre lombaire/ })).toBeNull();
});

it("warns when a source label was corrected", () => {
  useSelection.getState().select("BRAIN_LEFT_FRONTAL_POLE");
  render(<InfoPanel />);
  expect(screen.getByText(/nommée ici d'après sa position/)).toBeTruthy();
});

it("runs a quiz: a wrong click removes what covers the answer, and only a first right answer counts", () => {
  render(<><StructureBrowser /><QuizSheet /></>);
  click("Quiz");
  click(/^Trouver/, "radio");
  click("Commencer");
  const { round, click: clickPart } = useQuiz.getState();
  const [first, second] = round!.map((q) => q.target.id);
  const other = second;
  act(() => clickPart(other));
  expect(screen.getByRole("status").textContent).toMatch(/^Non, c'était/);
  expect(useSelection.getState().removedIds).toEqual([other]);
  act(() => clickPart(first));
  expect(useQuiz.getState().points).toEqual([false]);
  expect(useSelection.getState().selectedId).toBe(first);
  click("Question suivante");
  act(() => clickPart(second));
  expect(useQuiz.getState().points).toEqual([false, true]);
  click("Arrêter le quiz");
  expect(useQuiz.getState().round).toBeNull();
});

it("shows the figures of the heart for each situation", () => {
  render(<><HeartButton /><HeartSheet /></>);
  click("Voir le cœur battre");
  expect(useSelection.getState().heart).toBe("open");
  act(() => useHeart.getState().change({}));
  const pressure = () => screen.getByText("Pression dans l'aorte").nextSibling!.textContent;
  const before = pressure();
  click("Valve aortique rétrécie");
  expect(pressure()).not.toBe(before);
  expect(screen.getByRole("link", { name: "Voir l'article" }).getAttribute("href")).toContain("1475-925X-12-69");
});

it("plans a session, runs its sets with rests, and gives way to the sheet of a clicked part", () => {
  act(() => { useMine.getState().togglePlanned({ group: "neck", exercise: "Chin tuck" }); useSession.setState({ open: true }); });
  render(<SessionSheet />);
  click("Lancer la séance");
  screen.getByText("Série 1 sur 2 : 10");
  click("Série faite");
  screen.getByRole("timer");
  click("Passer le repos");
  screen.getByText("Série 2 sur 2 : 10");
  click("Série faite");
  screen.getByText("Séance terminée");
  click("Revenir à la liste");
  act(() => useSelection.getState().select("SKE_LEFT_FEMUR"));
  expect(useSession.getState().open).toBe(false);
});
