"use client";

import Image from "next/image";
import Link from "next/link";
import { useT } from "@/lib/i18n";
import type { Text } from "@/data/training";

export interface Coverage { id: string; color: string; label: Text; male: number; female: number; missing: readonly [string[], string[]] }
interface Props { male: number; female: number; coverage: Coverage[]; groups: { id: string; label: Text }[]; credits: { label: Text; credit: string; url: string }[] }

export function Home({ male, female, coverage, groups, credits }: Props) {
  const t = useT();
  const number = (n: number) => n.toLocaleString(t("fr-FR", "en-GB"));
  const bodies = [
    ["femme", t("La femme", "Woman"), female, "/home/woman.webp", 686],
    ["homme", t("L'homme", "Man"), male, "/home/man.webp", 456],
  ] as const;
  const sides = [
    ["side-medical", t("Médical", "Medical"), t("Le rôle de chaque muscle et de chaque organe, les nerfs, les vaisseaux, des fiches à trois niveaux de lecture, les cellules au microscope, le cœur qui bat et un quiz.", "What each muscle and organ does, the nerves, the vessels, profiles at three reading levels, cells under the microscope, the beating heart and a quiz.")],
    ["side-sport", "Sport", t("Pour chaque groupe de muscles, des vidéos explicatives, des gestes en 3D et des exercices à la maison ou à la salle, à réunir dans votre séance.", "For each muscle group, explanatory videos, movements in 3D, and exercises for home or the gym to gather in your own session.")],
    ["side-health", t("Santé", "Health"), t("Les blessures fréquentes, la prévention et les signes qui doivent faire consulter.", "Common injuries, prevention, and the signs that call for a professional.")],
  ];
  return (
    <main className="mx-auto w-full max-w-6xl space-y-16 px-4 pb-10">
      <section className="viewer grid overflow-hidden rounded-3xl lg:grid-cols-[1.2fr_1fr]">
        <div className="space-y-5 self-center p-6 sm:p-10">
          <h1 className="text-4xl leading-[1.05] font-semibold text-balance sm:text-6xl">{t("Votre corps, muscle par muscle", "Your body, muscle by muscle")}</h1>
          <p className="max-w-md text-lg">
            {t("Tournez le modèle, touchez un muscle : vous voyez à quoi il sert, comment le renforcer et comment le protéger.", "Turn the model and touch a muscle: see what it does, how to strengthen it and how to protect it.")}
          </p>
        </div>
        {/* The columns have the proportions of the two pictures, so both bodies are shown at the same height. */}
        <div className="grid grid-cols-[3fr_2fr] self-end">
          {bodies.map(([id, label, count, image, width]) => (
            <Link key={id} href={`/anatomy?corps=${id}`} className="group flex flex-col justify-end pt-4 outline-none focus-visible:ring-3 focus-visible:ring-ring">
              <Image src={image} alt="" width={width} height={1200} preload className="h-auto w-full px-1" />
              <span className="w-full bg-primary px-2 py-3 text-center text-primary-foreground group-hover:bg-primary/85">
                <span className="block font-heading text-xl font-semibold">{label}</span>
                <span className="text-sm">{t(`${number(count)} parties`, `${number(count)} parts`)}</span>
              </span>
            </Link>
          ))}
        </div>
      </section>

      <section className="grid gap-8 md:grid-cols-3">
        {sides.map(([color, title, text]) => (
          <div key={color} className={`${color} border-t-4 border-(--side) pt-3`}>
            <h2 className="text-2xl font-semibold text-side">{title}</h2>
            <p className="mt-1">{text}</p>
          </div>
        ))}
      </section>

      <section className="space-y-4">
        <h2 className="text-3xl font-semibold">{t("Que voulez-vous travailler ?", "What do you want to train?")}</h2>
        <ul className="grid gap-x-8 sm:grid-cols-2 lg:grid-cols-3">
          {groups.map((g) => (
            <li key={g.id} className="border-b border-foreground/15">
              <Link href={`/anatomy?groupe=${g.id}`} className="block py-2.5 font-heading text-xl font-medium hover:text-sport hover:underline">{t(...g.label)}</Link>
            </li>
          ))}
        </ul>
      </section>

      <details>
        <summary className="cursor-pointer font-heading text-xl font-medium">{t("Ce que contiennent les modèles, et ce qui manque encore", "What the models contain, and what is still missing")}</summary>
        <div className="mt-3 overflow-x-auto rounded-xl bg-card">
          <table className="w-full min-w-xl text-left text-sm">
            <thead className="text-muted-foreground">
              <tr className="border-b border-border">
                <th scope="col" className="px-4 py-3 font-medium">{t("Système", "System")}</th>
                <th scope="col" className="px-4 py-3 text-right font-medium">{t("Femme", "Woman")}</th>
                <th scope="col" className="px-4 py-3 text-right font-medium">{t("Homme", "Man")}</th>
                <th scope="col" className="px-4 py-3 font-medium">{t("Pas encore modélisé", "Not modelled yet")}</th>
              </tr>
            </thead>
            <tbody>
              {coverage.map((c) => (
                <tr key={c.id} className="border-b border-border last:border-0">
                  <th scope="row" className="px-4 py-3 font-medium">
                    <span className="mr-2 inline-block size-3 rounded-full border border-foreground/20" style={{ background: c.color }} />{t(...c.label)}
                  </th>
                  <td className="px-4 py-3 text-right tabular-nums">{c.female}</td>
                  <td className="px-4 py-3 text-right tabular-nums">{c.male}</td>
                  <td className="px-4 py-3 text-muted-foreground">{(t("fr", "en") === "fr" ? c.missing[0] : c.missing[1]).join(", ")}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-sm">
          {t(
            "Les gestes sont une illustration et le cœur un modèle simplifié pour apprendre. La respiration, la digestion et les cas cliniques ne sont pas encore construits. Chez la femme, la peau, le bassin, les os des jambes et la plupart des organes sont de vrais modèles féminins. Les muscles, les bras, les pieds, les côtes, les vertèbres et le crâne sont ceux de l'homme, déformés pour s'y adapter.",
            "The movements are an illustration and the heart is a simplified model for learning. Breathing, digestion and clinical cases are not built yet. In the woman, the skin, pelvis, leg bones and most organs are real female models. The muscles, arms, feet, ribs, vertebrae and skull are the man's, reshaped to fit them.",
          )}
        </p>
      </details>

      <footer className="space-y-2 border-t border-foreground/15 pt-4 text-sm text-muted-foreground">
        <p>{t("Site éducatif. Ce n'est pas un dispositif médical : il ne sert ni à diagnostiquer ni à traiter. Les fiches, les gestes, les exercices et les traductions n'ont pas été relus par un professionnel de santé.", "For education only. Not a medical device, and not for diagnosis or treatment. No health professional has reviewed the profiles, movements, exercises or translations.")}</p>
        <details>
          <summary className="cursor-pointer">{t("Sources des modèles 3D", "3D model sources")}</summary>
          <ul className="space-y-1 pt-2 text-xs">
            {credits.map((c) => <li key={c.url + c.label[1]}>{t(...c.label)} : <a className="underline underline-offset-2" href={c.url}>{c.credit}</a></li>)}
          </ul>
          <p className="pt-1 text-xs">{t("Formes simplifiées et renommées.", "Meshes simplified and renamed.")}</p>
        </details>
      </footer>
    </main>
  );
}
