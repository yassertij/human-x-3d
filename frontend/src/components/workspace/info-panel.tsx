"use client";

import { useState, type ReactNode } from "react";
import { ExternalLink, Link2, Microscope, Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { HEART_PARTS } from "@/data/heart";
import { DRAWINGS } from "@/data/microscope";
import attachmentData from "@/data/muscle-attachments.json";
import { ELSEWHERE, muscleNotes, type MuscleNotes } from "@/data/muscles";
import { PROFILES_FR } from "@/data/profiles-fr";
import { REFERENCES } from "@/data/references";
import { REGION_FR, SYSTEM_INFO } from "@/data/systems";
import { TRAINING_GROUPS, type TrainingGroup } from "@/data/training";
import { ATTACHMENTS, detailedModelOf, getProfile, getStructure, landmarksOf, MODELS, modelOf, partNamed, relatedStructures } from "@/lib/anatomy/registry";
import { useSelection, type Side } from "@/lib/anatomy/selection-store";
import type { AnatomicalStructure, ExplanationLevel, OrganProfile, Reference, ReferenceId } from "@/lib/anatomy/types";
import { useLang, useName, useT } from "@/lib/i18n";
import { plainId, useMine } from "@/lib/mine-store";
import { HeartButton } from "./heart";
import { MovementsOf } from "./movements";
import { Training } from "./training";

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-1">
      <h3 className="text-lg font-semibold text-side">{title}</h3>
      <div className="text-[0.95rem] leading-relaxed">{children}</div>
    </section>
  );
}

const Bullets = ({ items }: { items: string[] }) => (
  <ul className="list-disc space-y-0.5 pl-4">{items.map((x) => <li key={x}>{x}</li>)}</ul>
);

function References({ ids }: { ids: ReferenceId[] }) {
  const t = useT();
  return (
    <Section title={t("Pour aller plus loin", "Further reading")}>
      <ul className="space-y-2 text-sm">
        {ids.map((id) => {
          const ref: Reference = REFERENCES[id];
          return (
            <li key={id}>
              <a href={ref.url} target="_blank" rel="noreferrer" className="underline underline-offset-2 hover:text-side">
                {ref.title} <ExternalLink className="inline size-3" aria-hidden />
              </a>
              <span className="block text-xs text-muted-foreground">{ref.source}</span>
            </li>
          );
        })}
      </ul>
    </Section>
  );
}

/** Nerves or vessels, as links to their 3D part when there is one. */
function Parts({ names, near }: { names: string[]; near: AnatomicalStructure }) {
  const t = useT();
  const nameOf = useName();
  return (
    <ul>
      {names.map((name) => {
        const part = partNamed(name, near);
        const capital = (text: string) => text[0].toUpperCase() + text.slice(1);
        return (
          <li key={name}>
            {part
              ? <button type="button" className="text-left underline underline-offset-2 hover:text-side" onClick={() => useSelection.getState().find(part.id)}>{nameOf(part)}</button>
              : t(capital(ELSEWHERE[name] ?? name), capital(name))}
          </li>
        );
      })}
    </ul>
  );
}

function Muscle({ structure, notes }: { structure: AnatomicalStructure; notes: MuscleNotes }) {
  const t = useT();
  const attachments = useSelection((s) => s.attachments);
  const drawn = (attachmentData as Record<string, Partial<Record<"origin" | "insertion", string[]>>>)[structure.name.toLowerCase().replace(/\b(left|right) /, "")];
  const rows: [string, ReactNode, string?][] = [
    [t("Origine", "Origin"), notes.origin && t(...notes.origin), "border-[#c8372b]"],
    [t("Terminaison", "Insertion"), notes.insertion && t(...notes.insertion), "border-[#2465b8]"],
    [t("Action", "Action"), t(...notes.action)],
    [t("Nerfs", "Nerves"), <><Parts names={notes.nerves} near={structure} />{notes.roots && <span className="text-sm text-muted-foreground">{t("Racines", "Roots")} {notes.roots}</span>}</>],
    [t("Artères", "Arteries"), <Parts key="arteries" names={notes.arteries} near={structure} />],
  ];
  return (
    <div className="space-y-3">
      <dl className="space-y-2.5">
        {rows.map(([term, value, border]) => value && (
          <div key={term} className={`border-l-4 pl-3 ${border ?? "border-side-soft"}`}>
            <dt className="font-heading font-semibold text-side">{term}</dt>
            <dd className="text-[0.95rem] leading-relaxed">{value}</dd>
          </div>
        ))}
      </dl>
      {drawn && ATTACHMENTS[modelOf(structure)] && (
        <>
          <Button className="w-full" variant={attachments ? "outline" : "default"} aria-pressed={attachments} onClick={() => useSelection.getState().setAttachments(!attachments)}>
            {attachments ? t("Revenir au corps", "Back to the body") : t("Voir ses attaches sur les os", "See where it is attached")}
          </Button>
          {!(drawn.origin && drawn.insertion) && (
            <p className="text-sm text-muted-foreground">
              {drawn.origin
                ? t("Seule son origine est dessinée sur les os.", "Only its origin is drawn on the bones.")
                : t("Seule sa terminaison est dessinée sur les os.", "Only its insertion is drawn on the bones.")}
            </p>
          )}
        </>
      )}
    </div>
  );
}

function Landmarks({ id }: { id: string }) {
  const t = useT();
  const shown = useSelection((s) => s.landmark);
  const landmarks = landmarksOf(id);
  if (!landmarks.length) return null;
  return (
    <Section title={t("Repères de cet os", "Landmarks of this bone")}>
      <p>{t("Choisissez un nom pour le voir sur l'os, ou « Noms » pour les voir tous.", "Pick a name to see it on the bone, or “Names” to see them all.")}</p>
      <div className="flex flex-wrap gap-1.5 pt-2">
        {landmarks.map(([en, fr], i) => (
          <Button key={en} size="sm" variant={i === shown ? "default" : "outline"} aria-pressed={i === shown} className="h-auto max-w-full shrink py-1 text-left whitespace-normal" onClick={() => useSelection.getState().showLandmark(i)}>{t(fr, en)}</Button>
        ))}
      </div>
    </Section>
  );
}

function Drawings({ subject }: { subject: string }) {
  const t = useT();
  const open = useSelection((s) => s.micro);
  const drawings = DRAWINGS.filter((d) => d.profile === subject);
  if (!drawings.length) return null;
  return (
    <Section title={t("Au microscope", "Under the microscope")}>
      <div className="flex flex-wrap gap-1.5 pt-1">
        {drawings.map((d) => (
          <Button key={d.id} size="sm" variant={d.id === open ? "default" : "outline"} aria-pressed={d.id === open} className="h-auto max-w-full shrink py-1 text-left whitespace-normal" onClick={() => useSelection.getState().openMicro(d.id)}>
            <Microscope /> {t(...d.label)}
          </Button>
        ))}
      </div>
    </Section>
  );
}

function ProfileDetails({ profile, structure }: { profile: OrganProfile; structure: AnatomicalStructure }) {
  const t = useT();
  const nameOf = useName();
  const text = useLang((s) => s.lang) === "fr" ? PROFILES_FR[profile.subject] : profile;
  const levels: [ExplanationLevel, string][] = [
    ["beginner", t("Simple", "Beginner")], ["intermediate", t("Détaillé", "Intermediate")], ["advanced", t("Avancé", "Advanced")],
  ];
  return (
    <>
      {text.subject !== nameOf(structure) && (
        <p className="text-sm text-muted-foreground">
          {t(`Texte de la fiche « ${text.subject} ».`, `Text of the “${text.subject}” profile.`)}
        </p>
      )}
      <Section title={t("Comment ça marche", "How it works")}>
        <Tabs defaultValue="beginner">
          <TabsList className="w-full">{levels.map(([id, label]) => <TabsTrigger key={id} value={id}>{label}</TabsTrigger>)}</TabsList>
          {levels.map(([id]) => <TabsContent key={id} value={id} className="text-[0.95rem]">{text.explanation[id]}</TabsContent>)}
        </Tabs>
      </Section>
      <Section title={t("Fonctions", "Functions")}><Bullets items={text.functions} /></Section>
      <Section title={t("Emplacement", "Location")}>{text.location}</Section>
      <Section title={t("Forme", "Morphology")}>{text.morphology}</Section>
      <Section title={t("Vaisseaux", "Blood supply")}>{text.vascularization}</Section>
      <Section title={t("Nerfs", "Innervation")}>{text.innervation}</Section>
      <Section title={t("Nom scientifique", "Scientific name")}><em lang="la">{profile.scientificName}</em>. {text.classification}</Section>
    </>
  );
}

function Medical({ structure, profile, group }: { structure: AnatomicalStructure; profile?: OrganProfile; group?: TrainingGroup }) {
  const t = useT();
  const nameOf = useName();
  const { find, openModel } = useSelection.getState();
  const related = relatedStructures(structure);
  const detailed = detailedModelOf(structure);
  const notes = structure.system === "muscular" ? muscleNotes(structure.name) : undefined;
  const landmarks = landmarksOf(structure.id);
  const references = [...new Set([...(notes?.references ?? []), ...(group?.references ?? []), ...(profile?.references ?? [])])];
  return (
    <>
      {(HEART_PARTS.test(structure.id) || /^heartF?$/.test(modelOf(structure))) && <HeartButton className="w-full" />}
      {detailed && (
        <Button className="h-auto w-full py-2 whitespace-normal" onClick={() => openModel(detailed)}>
          {t(`Ouvrir le modèle détaillé : ${MODELS[detailed].labelFr}`, `Open detailed model: ${MODELS[detailed].label}`)}
        </Button>
      )}
      {structure.note && (
        <p className="rounded-lg bg-side-soft p-3 text-sm">
          {t(
            structure.note.startsWith("The source file")
              ? "L'étiquette du fichier d'origine ne correspond pas à l'endroit où se trouve cette partie. Elle est nommée ici d'après sa position."
              : "Cette partie manque dans BodyParts3D 4.0. Elle vient de la version 3.0 et a été déplacée pour suivre les os voisins : sa position est approximative.",
            structure.note,
          )}
        </p>
      )}
      {notes && <Muscle structure={structure} notes={notes} />}
      {structure.system === "muscular" && <Section title={t("Ses gestes", "Its movements")}><MovementsOf structure={structure} /></Section>}
      {group && <Section title={t(`Rôle du groupe : ${group.label[0]}`, `What the group does: ${group.label[1]}`)}>{t(...group.role)}</Section>}
      <Landmarks id={structure.id} />
      {profile && <><Drawings subject={profile.subject} /><ProfileDetails profile={profile} structure={structure} /></>}
      {!profile && !notes && !landmarks.length && (
        <p className="text-sm text-muted-foreground">
          {t("Aucune fiche n'a encore été écrite pour cette partie. Son nom et son repère viennent du jeu de données d'origine.", "No educational profile has been written for this part yet. Its name and identifier come from the source dataset.")}
        </p>
      )}
      {related.items.length > 0 && (
        <Section title={related.curated || group ? t("À voir aussi", "Related structures") : t("Dans la même région", "In the same region")}>
          <div className="flex flex-wrap gap-1.5 pt-1">
            {related.items.map((s) => (
              <Button key={s.id} size="sm" variant="outline" className="h-auto max-w-full shrink py-1 text-left whitespace-normal" onClick={() => find(s.id)}>{nameOf(s)}</Button>
            ))}
          </div>
        </Section>
      )}
      {references.length > 0 && (
        <>
          <References ids={references} />
          <p className="text-sm text-muted-foreground">{t("Fiche rédigée avec une IA à partir de ces sources, non relue par un professionnel de santé.", "Written with AI from these sources, not reviewed by a health professional.")}</p>
        </>
      )}
      <details className="text-sm text-muted-foreground">
        <summary className="cursor-pointer">{t("Source du modèle", "Model source")}</summary>
        <div className="space-y-1 pt-1">
          {structure.adapted && (
            <p>{t("Aucun modèle féminin libre n'existe pour cette partie. C'est celle de l'homme, déformée pour suivre le squelette, les organes et la peau d'une femme.", "No free female model exists for this part. It is the man's, reshaped to follow a woman's skeleton, organs and skin.")}</p>
          )}
          <p>{structure.name}{structure.sourceId && `, ${structure.sourceId}`}</p>
          <p><a className="underline underline-offset-2" href={structure.creditUrl} target="_blank" rel="noreferrer">{structure.credit}</a></p>
        </div>
      </details>
    </>
  );
}

function Sport({ structure, group }: { structure: AnatomicalStructure; group?: TrainingGroup }) {
  const t = useT();
  if (group)
    return (
      <>
        <Section title={t("Voir ses gestes en 3D", "See its movements in 3D")}><MovementsOf structure={structure} /></Section>
        <Training key={group.id} group={group} />
      </>
    );
  return (
    <>
      <p>{t("Cette partie ne se travaille pas directement avec des exercices. Choisissez un groupe de muscles :", "This part is not trained directly with exercises. Pick a muscle group:")}</p>
      <div className="flex flex-wrap gap-1.5">
        {TRAINING_GROUPS.map((g) => (
          <Button key={g.id} size="sm" variant="outline" onClick={() => useSelection.getState().openGroup(g)}>{t(...g.label)}</Button>
        ))}
      </div>
    </>
  );
}

function Health({ profile, group }: { profile?: OrganProfile; group?: TrainingGroup }) {
  const t = useT();
  const text = useLang((s) => s.lang) === "fr" && profile ? PROFILES_FR[profile.subject] : profile;
  return (
    <>
      {group && (
        <>
          <Section title={t("Blessures et douleurs fréquentes", "Common injuries and pain")}>{t(...group.injuries)}</Section>
          <Section title={t("En prendre soin", "Taking care of it")}>{t(...group.care)}</Section>
        </>
      )}
      {text && (
        <>
          <Section title={t("À savoir", "Clinical relevance")}>{text.clinicalRelevance}</Section>
          <Section title={t("Maladies fréquentes", "Common pathologies")}><Bullets items={text.pathologies} /></Section>
        </>
      )}
      {!group && !text && <p className="text-sm text-muted-foreground">{t("Aucune fiche santé n'a encore été écrite pour cette partie.", "No health notes have been written for this part yet.")}</p>}
      <Section title={t("Bouger pour sa santé", "Moving for your health")}>
        <p>{t("Pour un adulte, l'Organisation mondiale de la santé recommande chaque semaine :", "For an adult, the World Health Organization recommends each week:")}</p>
        <Bullets
          items={[
            t("150 à 300 minutes d'activité modérée, ou 75 à 150 minutes d'activité intense", "150 to 300 minutes of moderate activity, or 75 to 150 minutes of vigorous activity"),
            t("du renforcement de tous les grands groupes musculaires, au moins 2 jours", "strengthening of all major muscle groups, on at least 2 days"),
            t("à partir de 65 ans, des exercices d'équilibre et de force au moins 3 jours", "from age 65, balance and strength exercises on at least 3 days"),
          ]}
        />
      </Section>
      <References ids={[...(group?.references ?? profile?.references ?? []), "whoActivity"]} />
      <p className="rounded-lg bg-side-soft p-3 text-sm">
        {t("Contenu éducatif, non relu par un professionnel de santé. Il ne remplace pas un avis médical. Arrêtez un exercice qui fait mal.", "Educational content, not reviewed by a health professional. It does not replace medical advice. Stop any exercise that hurts.")}
      </p>
    </>
  );
}

/** Keep a part, or send it to someone. */
function KeepButtons({ structure }: { structure: AnatomicalStructure }) {
  const t = useT();
  const kept = useMine((s) => s.favourites.includes(plainId(structure.id)));
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    const sex = useSelection.getState().sex === "female" ? "femme" : "homme";
    await navigator.clipboard.writeText(`${location.origin}/anatomy?corps=${sex}&partie=${structure.id}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };
  return (
    <div className="flex shrink-0">
      {copied && <span role="status" className="self-center text-sm">{t("Lien copié", "Link copied")}</span>}
      <Button size="icon" variant="ghost" aria-label={t("Copier le lien vers cette partie", "Copy the link to this part")} onClick={copy}><Link2 /></Button>
      <Button size="icon" variant="ghost" aria-pressed={kept} aria-label={t("Garder dans mes favoris", "Keep in my favourites")} onClick={() => useMine.getState().toggleFavourite(structure.id)}><Star className={kept ? "fill-current text-side" : ""} /></Button>
    </div>
  );
}

function Note({ id }: { id: string }) {
  const t = useT();
  const note = useMine((s) => s.notes[plainId(id)] ?? "");
  return (
    <label className="mt-6 block space-y-1">
      <span className="font-heading font-semibold">{t("Ma note", "My note")}</span>
      <textarea rows={3} maxLength={2000} className="w-full rounded-lg border border-input bg-card p-2 text-sm" value={note} onChange={(e) => useMine.getState().setNote(id, e.target.value)} />
      <span className="block text-xs text-muted-foreground">{t("Gardée dans ce navigateur, envoyée nulle part.", "Kept in this browser, sent nowhere.")}</span>
    </label>
  );
}

export function InfoPanel() {
  const t = useT();
  const nameOf = useName();
  const structure = useSelection((s) => getStructure(s.selectedId));
  const side = useSelection((s) => s.side);
  const setSide = useSelection.getState().setSide;

  if (!structure)
    return (
      <div className="space-y-3 rounded-3xl bg-card p-5">
        <h2 className="text-2xl font-semibold">{t("Touchez une partie du corps", "Pick a body part")}</h2>
        <p>{t("Cliquez sur le modèle, ou choisissez un muscle dans la liste. Sa fiche s'ouvre ici, avec trois côtés :", "Click the model, or choose a muscle in the list. Its details open here, on three sides:")}</p>
        <ul className="space-y-2">
          <li className="side-medical"><strong className="text-side">{t("Médical", "Medical")}</strong> {t("à quoi elle sert et comment elle fonctionne", "what it does and how it works")}</li>
          <li className="side-sport"><strong className="text-side">Sport</strong> {t("vidéos et exercices, à la maison ou à la salle", "videos and exercises, at home or at the gym")}</li>
          <li className="side-health"><strong className="text-side">{t("Santé", "Health")}</strong> {t("blessures, prévention et signes d'alerte", "injuries, prevention and warning signs")}</li>
        </ul>
      </div>
    );

  const profile = getProfile(structure.id);
  const group = TRAINING_GROUPS.find((g) => g.id === structure.group);
  const { labelFr, label } = SYSTEM_INFO[structure.system];
  const sides: [Side, string, string][] = [["medical", t("Médical", "Medical"), "side-medical"], ["sport", "Sport", "side-sport"], ["health", t("Santé", "Health"), "side-health"]];
  return (
    <Tabs value={side} onValueChange={(v) => setSide(v as Side)} className={`flex h-full min-h-0 flex-col gap-0 side-${side}`}>
      <TabsList className="h-auto! w-full items-end gap-1 rounded-none bg-transparent p-0">
        {sides.map(([id, text, color]) => (
          <TabsTrigger
            key={id} value={id}
            className={`${color} h-10 rounded-t-xl rounded-b-none border-0 bg-side-soft font-heading text-lg text-side hover:text-side hover:underline data-active:h-12 data-active:bg-side data-active:text-white data-active:no-underline`}
          >
            {text}
          </TabsTrigger>
        ))}
      </TabsList>
      <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-b-3xl border-t-4 border-(--side) bg-card">
        <header className="px-5 pt-4 pb-3">
          <div className="flex items-start justify-between gap-2">
            <h2 className="text-2xl leading-tight font-semibold text-balance" aria-live="polite">{nameOf(structure)}</h2>
            <KeepButtons key={structure.id} structure={structure} />
          </div>
          <p className="text-sm text-muted-foreground">
            {t(labelFr, label)}, {t(REGION_FR[structure.region], structure.region)}
            {structure.blood && `, ${structure.blood === "oxygenated" ? t("sang riche en oxygène", "oxygen-rich blood") : t("sang pauvre en oxygène", "oxygen-poor blood")}`}
          </p>
        </header>
        {/* A new key per structure starts each one at the top. */}
        <div key={structure.id} className="min-h-0 flex-1 overflow-y-auto px-5 pb-5">
          <TabsContent value="medical" className="space-y-5 text-base"><Medical structure={structure} profile={profile} group={group} /></TabsContent>
          <TabsContent value="sport" className="space-y-5 text-base"><Sport structure={structure} group={group} /></TabsContent>
          <TabsContent value="health" className="space-y-5 text-base"><Health profile={profile} group={group} /></TabsContent>
          <Note id={structure.id} />
        </div>
      </div>
    </Tabs>
  );
}
