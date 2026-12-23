"use client";

import { useState, type PointerEvent } from "react";
import { Heart, Pause, Play, X } from "lucide-react";
import { Choice } from "@/components/choice";
import { Button } from "@/components/ui/button";
import { SITUATIONS } from "@/data/heart";
import { REFERENCES } from "@/data/references";
import type { Text } from "@/data/training";
import { useSelection } from "@/lib/anatomy/selection-store";
import { beatOf, RANGE, REST, type Beat, type Moment } from "@/lib/heart/heart-model";
import { momentOf, useHeart } from "@/lib/heart/heart-store";
import { useT } from "@/lib/i18n";

/** On a phone the list and the sheet are below the model. */
const start = () => {
  useSelection.getState().setHeart("open");
  document.getElementById("viewer")?.scrollIntoView?.({ block: "nearest" });
};
export function HeartButton({ className }: { className?: string }) {
  const t = useT();
  return <Button className={className} onClick={start}><Heart /> {t("Voir le cœur battre", "See the heart beat")}</Button>;
}

/** What the left side of the heart is doing, read from the computed flows and pressures. */
export function phaseOf({ moments }: Beat, progress: number): Text {
  const i = Math.min(moments.length - 1, Math.floor(progress * moments.length)), now = moments[i], next = moments[(i + 3) % moments.length];
  if (now.flow.aortic > 1) return ["Les ventricules se vident. Les valves aortique et pulmonaire sont ouvertes : le sang part vers le corps et les poumons.", "The ventricles empty. The aortic and pulmonary valves are open: blood leaves for the body and the lungs."];
  if (now.flow.mitral > 1) {
    return next.volume.leftAtrium < now.volume.leftAtrium && now.t < 0.35
      ? ["Les oreillettes se contractent et finissent de remplir les ventricules.", "The atria contract and finish filling the ventricles."]
      : ["Les ventricules se remplissent. Le sang descend des oreillettes par les valves mitrale et tricuspide.", "The ventricles fill. Blood comes down from the atria through the mitral and tricuspid valves."];
  }
  return next.pressure.leftVentricle > now.pressure.leftVentricle
    ? ["Les ventricules se serrent. Toutes les valves sont fermées : la pression monte, le volume ne change pas.", "The ventricles tighten. Every valve is closed: the pressure rises, the volume does not change."]
    : ["Les ventricules se relâchent. Toutes les valves sont fermées et la pression retombe.", "The ventricles relax. Every valve is closed and the pressure falls."];
}

export function HeartBar({ view }: { view: "open" | "whole" }) {
  const t = useT();
  const { beat, playing, progress, speed } = useHeart();
  const { setHeart } = useSelection.getState();
  return (
    <section aria-label={t("Battement", "Heartbeat")} className="space-y-2 border-t border-foreground/10 px-3 py-2">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <Button size="icon-lg" aria-label={playing ? t("Mettre en pause", "Pause") : t("Lire", "Play")} onClick={() => useHeart.setState({ playing: !playing })}>{playing ? <Pause /> : <Play />}</Button>
        <input
          type="range" min={0} max={0.999} step={0.001} value={progress} aria-label={t("Avancement du battement", "Progress of the beat")}
          onChange={(e) => useHeart.setState({ progress: e.target.valueAsNumber, playing: false })} className="min-w-32 flex-1 accent-primary"
        />
        <Choice label={t("Vitesse", "Speed")} value={String(speed)} onChange={(v) => useHeart.setState({ speed: Number(v) })} options={[["0.1", t("Lent", "Slow")], ["0.25", "×¼"], ["1", t("Réelle", "Real")]]} />
        <Choice label={t("Vue du cœur", "View of the heart")} value={view} onChange={setHeart} options={[["open", t("Ouvert", "Open")], ["whole", t("Entier", "Whole")]]} />
        <Button size="sm" variant="outline" onClick={() => setHeart(null)}><X /> {t("Arrêter", "Stop")}</Button>
      </div>
      <p className="min-h-18 text-[0.95rem] leading-snug sm:min-h-12" aria-live={playing ? "off" : "polite"}>{beat && t(...phaseOf(beat, progress))}</p>
    </section>
  );
}

const WIDTH = 340, HEIGHT = 150, LEFT = 30, BOTTOM = 20;
type Line = { name: Text; color: string; of: (moment: Moment) => number };
const PRESSURES: Line[] = [
  { name: ["Ventricule gauche", "Left ventricle"], color: "#c9382a", of: (m) => m.pressure.leftVentricle },
  { name: ["Aorte", "Aorta"], color: "#2465b8", of: (m) => m.pressure.aorta },
  { name: ["Oreillette gauche", "Left atrium"], color: "#d08a00", of: (m) => m.pressure.leftAtrium },
];
const VOLUMES: Line[] = [{ name: ["Ventricule gauche", "Left ventricle"], color: "#c9382a", of: (m) => m.volume.leftVentricle }];
const healthy = beatOf();
const topOf = (lines: Line[], beat: Beat, step: number) => Math.ceil(Math.max(...[...beat.moments, ...healthy.moments].flatMap((m) => lines.map((l) => l.of(m)))) / step) * step;
const ticks = (top: number, step: number) => Array.from({ length: top / step + 1 }, (_, i) => i * step);
const path = (points: [number, number][]) => points.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`).join("");

function Grid({ top, step }: { top: number; step: number }) {
  return ticks(top, step).map((v) => {
    const y = HEIGHT - (v / top) * (HEIGHT - 8);
    return <g key={v}><line x1={LEFT} x2={WIDTH} y1={y} y2={y} className="stroke-foreground/12" /><text x={LEFT - 5} y={y + 4} textAnchor="end" className="fill-muted-foreground text-[11px] tabular-nums">{v}</text></g>;
  });
}

/** Curves along one beat. The line follows the heart, or the pointer; a press takes the heart to that moment. */
function Curves({ title, unit, lines, beat, step }: { title: string; unit: string; lines: Line[]; beat: Beat; step: number }) {
  const t = useT();
  const progress = useHeart((s) => s.progress);
  const [hover, setHover] = useState<number | null>(null);
  const top = topOf(lines, beat, step), at = hover ?? progress, now = momentOf(beat, at), same = beat.period === healthy.period;
  const place = (m: Moment, line: Line): [number, number] => [LEFT + (m.t / beat.period) * (WIDTH - LEFT), HEIGHT - (line.of(m) / top) * (HEIGHT - 8)];
  const read = (e: PointerEvent<SVGSVGElement>) => {
    const { left, width } = e.currentTarget.getBoundingClientRect();
    return Math.min(0.999, Math.max(0, (((e.clientX - left) / width) * WIDTH - LEFT) / (WIDTH - LEFT)));
  };
  const go = (e: PointerEvent<SVGSVGElement>) => useHeart.setState({ progress: read(e), playing: false });
  const x = LEFT + at * (WIDTH - LEFT);
  return (
    <figure>
      <figcaption className="pb-1"><h3 className="text-lg font-semibold text-side">{title}</h3></figcaption>
      <ul className="flex flex-wrap gap-x-4 gap-y-0.5 pb-1 text-sm">
        {lines.map((l) => (
          <li key={l.name[1]} className="flex items-center gap-1.5">
            <span aria-hidden className="h-0.5 w-4 rounded-full" style={{ background: l.color }} />{t(...l.name)}
            <strong className="tabular-nums">{Math.round(l.of(now))} {unit}</strong>
          </li>
        ))}
        {beat.moments !== healthy.moments && same && lines.length === 1 && <li className="flex items-center gap-1.5 text-muted-foreground"><span aria-hidden className="h-0.5 w-4 rounded-full bg-foreground/30" />{t("Cœur sain au repos", "Healthy heart at rest")}</li>}
      </ul>
      <svg
        viewBox={`0 0 ${WIDTH + 2} ${HEIGHT + BOTTOM}`} role="img" aria-label={`${title}, ${unit}`} className="w-full cursor-crosshair touch-pan-y"
        onPointerMove={(e) => { setHover(read(e)); if (e.buttons) go(e); }} onPointerLeave={() => setHover(null)} onPointerDown={go}
      >
        <Grid top={top} step={step} />
        {[0, 0.5, 1].map((s) => <text key={s} x={LEFT + s * (WIDTH - LEFT)} y={HEIGHT + 15} textAnchor={s === 1 ? "end" : s ? "middle" : "start"} className="fill-muted-foreground text-[11px]">{`${(s * beat.period).toFixed(1).replace(".", t(",", "."))} s`}</text>)}
        {same && lines.length === 1 && <path d={path(healthy.moments.map((m) => place(m, lines[0])))} fill="none" strokeWidth={2} className="stroke-foreground/30" />}
        {lines.map((l) => <path key={l.name[1]} d={path(beat.moments.map((m) => place(m, l)))} fill="none" stroke={l.color} strokeWidth={2} strokeLinejoin="round" />)}
        <line x1={x} x2={x} y1={4} y2={HEIGHT} className="stroke-foreground/50" />
        {lines.map((l) => <circle key={l.name[1]} cx={x} cy={place(now, l)[1]} r={4} fill={l.color} stroke="white" strokeWidth={2} />)}
      </svg>
    </figure>
  );
}

/** Pressure against volume: one beat draws a loop, and its area is the work of the ventricle. */
function Loop({ beat }: { beat: Beat }) {
  const t = useT();
  const now = momentOf(beat, useHeart((s) => s.progress));
  const wide = Math.max(150, topOf(VOLUMES, beat, 50)), high = topOf([PRESSURES[0]], beat, 40);
  const place = (m: Moment): [number, number] => [LEFT + (m.volume.leftVentricle / wide) * (WIDTH - LEFT), HEIGHT - (m.pressure.leftVentricle / high) * (HEIGHT - 8)];
  const [x, y] = place(now), changed = beat.stroke !== healthy.stroke;
  return (
    <figure>
      <figcaption className="pb-1">
        <h3 className="text-lg font-semibold text-side">{t("Pression selon le volume", "Pressure against volume")}</h3>
        <p className="text-sm">{t("À chaque battement, le ventricule gauche parcourt cette boucle. Plus elle est grande, plus il travaille.", "With each beat, the left ventricle goes around this loop. The larger it is, the more work it does.")}{changed && t(" En gris, un cœur sain au repos.", " In grey, a healthy heart at rest.")}</p>
      </figcaption>
      <svg viewBox={`0 0 ${WIDTH + 2} ${HEIGHT + BOTTOM}`} role="img" aria-label={t("Pression du ventricule gauche en mmHg selon son volume en ml", "Pressure of the left ventricle in mmHg against its volume in ml")} className="w-full">
        <Grid top={high} step={40} />
        {ticks(wide, 50).map((v) => <text key={v} x={LEFT + (v / wide) * (WIDTH - LEFT)} y={HEIGHT + 15} textAnchor={v === wide ? "end" : v ? "middle" : "start"} className="fill-muted-foreground text-[11px] tabular-nums">{v === wide ? `${v} ml` : v}</text>)}
        {changed && <path d={`${path(healthy.moments.map(place))}Z`} fill="none" strokeWidth={2} className="stroke-foreground/30" />}
        <path d={`${path(beat.moments.map(place))}Z`} fill="#c9382a" fillOpacity={0.1} stroke="#c9382a" strokeWidth={2} strokeLinejoin="round" />
        <circle cx={x} cy={y} r={5} fill="#c9382a" stroke="white" strokeWidth={2} />
      </svg>
    </figure>
  );
}

export function HeartSheet() {
  const t = useT();
  const { settings, beat, change } = useHeart();
  if (!beat) return null;
  const situation = SITUATIONS.find((s) => Object.entries({ ...REST, ...s.settings }).every(([key, value]) => settings[key as keyof typeof REST] === value));
  const number = (value: number, digits = 0) => value.toFixed(digits).replace(".", t(",", "."));
  const figures: [string, string, string][] = [
    [t("Pression dans l'aorte", "Pressure in the aorta"), `${number(beat.systolic)}/${number(beat.diastolic)}`, "mmHg"],
    [t("Débit", "Output"), number(beat.output, 1), "l/min"],
    [t("Sang éjecté par battement", "Blood pumped per beat"), number(beat.stroke), "ml"],
    [t("Part du ventricule vidée", "Share of the ventricle emptied"), number(beat.ejected), "%"],
  ];
  const sliders: [keyof typeof RANGE, string, (value: number) => string, step: number][] = [
    ["rate", t("Rythme", "Rate"), (v) => `${v} /min`, 1],
    ["force", t("Force du cœur", "Strength of the heart"), (v) => `${Math.round((v / REST.force) * 100)} %`, 0.1],
    ["open", t("Ouverture de la valve aortique", "Opening of the aortic valve"), (v) => `${number(v, 1)} cm²`, 0.1],
    ["wall", t("Raideur des artères", "Stiffness of the arteries"), (v) => `${Math.round((v / REST.wall) * 100)} %`, 100],
    ["width", t("Diamètre des petites artères", "Diameter of the small arteries"), (v) => `${Math.round(v * 100)} %`, 0.01],
  ];
  return (
    <div className="side-health flex h-full min-h-0 flex-col overflow-hidden rounded-3xl border-t-4 border-(--side) bg-card">
      <h2 className="px-5 pt-4 pb-3 text-2xl leading-tight font-semibold">{t("Le cœur qui bat", "The beating heart")}</h2>
      <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-5 pb-5">
        <section>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label={t("Situation", "Situation")}>
            {SITUATIONS.map((s) => <Button key={s.id} size="sm" variant={s === situation ? "default" : "outline"} aria-pressed={s === situation} onClick={() => change({ ...REST, ...s.settings })}>{t(...s.name)}</Button>)}
          </div>
          <p className="pt-2 text-[0.95rem] leading-relaxed" aria-live="polite">{t(...(situation?.text ?? (["Vos propres réglages.", "Your own settings."] as Text)))}</p>
        </section>
        <dl className="grid grid-cols-2 gap-x-4 gap-y-3">
          {figures.map(([name, value, unit]) => (
            <div key={name} className="flex flex-col-reverse justify-end"><dt className="text-sm leading-snug">{name}</dt><dd className="font-heading text-2xl font-semibold tabular-nums">{value} <span className="text-base font-medium">{unit}</span></dd></div>
          ))}
        </dl>
        <details>
          <summary className="w-fit cursor-pointer font-heading font-semibold text-side">{t("Régler le cœur soi-même", "Set the heart yourself")}</summary>
          <div className="space-y-2 pt-2">
            {sliders.map(([key, label, show, step]) => (
              <label key={key} className="block text-sm">
                <span className="flex justify-between">{label}<strong className="tabular-nums">{show(settings[key])}</strong></span>
                <input type="range" className="w-full accent-primary" min={RANGE[key][0]} max={RANGE[key][1]} step={step} value={settings[key]} aria-valuetext={show(settings[key])} onChange={(e) => change({ [key]: e.target.valueAsNumber })} />
              </label>
            ))}
          </div>
        </details>
        <Curves title={t("Pressions du côté gauche", "Pressures on the left side")} unit="mmHg" lines={PRESSURES} beat={beat} step={40} />
        <Curves title={t("Volume de sang", "Volume of blood")} unit="ml" lines={VOLUMES} beat={beat} step={50} />
        <Loop beat={beat} />
        <details className="text-sm">
          <summary className="w-fit cursor-pointer">{t("Voir les chiffres", "See the numbers")}</summary>
          <table className="mt-2 w-full text-right tabular-nums">
            <thead><tr>{[t("Temps (s)", "Time (s)"), t("Ventricule (mmHg)", "Ventricle (mmHg)"), t("Aorte (mmHg)", "Aorta (mmHg)"), t("Oreillette (mmHg)", "Atrium (mmHg)"), t("Volume (ml)", "Volume (ml)")].map((h) => <th key={h} scope="col" className="align-bottom font-medium">{h}</th>)}</tr></thead>
            <tbody>
              {beat.moments.filter((_, i) => i % 20 === 0).map((m) => (
                <tr key={m.t} className="border-t"><td>{number(m.t, 2)}</td>{PRESSURES.map((l) => <td key={l.name[1]}>{Math.round(l.of(m))}</td>)}<td>{Math.round(m.volume.leftVentricle)}</td></tr>
              ))}
            </tbody>
          </table>
        </details>
        <p className="rounded-lg bg-side-soft p-3 text-sm">
          {t(
            "Ces nombres sont calculés, pas mesurés sur une personne. Le calcul est une version courte d'un modèle publié : pour les cas ci-dessus, il en retrouve les volumes et les pressions moyennes à 25 % près, l'effort excepté. Le dessin suit les volumes calculés. Outil pour apprendre, jamais pour se soigner. ",
            "These numbers are computed, not measured on a person. The calculation is a short version of a published model: for the cases above it finds its volumes and mean pressures within 25%, except during exercise. The drawing follows the computed volumes. A tool for learning, never for care. ",
          )}
          <a className="underline underline-offset-2" href={REFERENCES.heartModel.url} target="_blank" rel="noreferrer">{t("Voir l'article", "See the article")}</a>
        </p>
      </div>
    </div>
  );
}
