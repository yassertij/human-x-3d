import type { HeartSettings } from "@/lib/heart/heart-model";
import type { Text } from "./training";

/** The parts of the whole body shown while the heart beats: the heart and the vessels that reach it. */
export const HEART_PARTS = /^(F_)?CVS_(WALL_OF_|.*(VALVE|PAPILLARY|CORONARY|INTERVENTRICULAR|CARDIAC_VEIN|OF_LEFT_VENTRICLE)|(LEFT|RIGHT)_MARGINAL_VEIN|ASCENDING_AORTA|ARCH_OF_AORTA|PULMONARY_TRUNK|(LEFT|RIGHT)_PULMONARY_ARTERY|(LEFT|RIGHT)_(INFERIOR|SUPERIOR)_PULMONARY_VEIN|(SUPERIOR|INFERIOR)_VENA_CAVA)/;

/** Situations tried in the article behind the model (src/lib/heart/heart-model.ts), with its own values. */
export const SITUATIONS: { id: string; name: Text; text: Text; settings: Partial<HeartSettings> }[] = [
  {
    id: "rest", name: ["Au repos", "At rest"], settings: {},
    text: ["Un adulte en bonne santé, assis au calme.", "A healthy adult, sitting quietly."],
  },
  {
    id: "effort", name: ["Pendant un effort", "During exercise"], settings: { rate: 144, force: 4.2, right: 0.9, width: 1.5 },
    text: ["Le cœur bat deux fois plus vite et plus fort, et les petites artères s'ouvrent. Le débit double environ.", "The heart beats twice as fast and harder, and the small arteries open. The output about doubles."],
  },
  {
    id: "weak", name: ["Cœur affaibli", "Weakened heart"], settings: { force: 1 },
    text: ["Le ventricule gauche se contracte mal. Il se vide moins, reste plus gros, et la pression baisse. C'est l'insuffisance cardiaque systolique.", "The left ventricle contracts poorly. It empties less, stays larger, and the pressure falls. This is systolic heart failure."],
  },
  {
    id: "stiff", name: ["Cœur raide", "Stiff heart"], settings: { stiffness: 0.12 },
    text: ["Le ventricule gauche se relâche mal et se remplit moins. La pression monte en amont, dans l'oreillette. C'est l'insuffisance cardiaque diastolique.", "The left ventricle relaxes poorly and fills less. The pressure rises upstream, in the atrium. This is diastolic heart failure."],
  },
  {
    id: "narrow", name: ["Valve aortique rétrécie", "Narrowed aortic valve"], settings: { open: 0.7 },
    text: ["La sortie du cœur est étroite. Le ventricule pousse beaucoup plus fort que la pression qui arrive dans l'aorte : l'écart entre les deux courbes le montre.", "The way out of the heart is narrow. The ventricle pushes much harder than the pressure that reaches the aorta: the gap between the two curves shows it."],
  },
  {
    id: "leak", name: ["Valve aortique qui fuit", "Leaking aortic valve"], settings: { leak: 0.2 },
    text: ["Une partie du sang revient dans le ventricule après chaque battement. Il se remplit trop, et la pression basse chute.", "Part of the blood flows back into the ventricle after each beat. It overfills, and the lower pressure drops."],
  },
  {
    id: "arteries", name: ["Artères raides", "Stiff arteries"], settings: { wall: 6000 },
    text: ["Les artères amortissent moins chaque coup. La pression haute monte et la basse descend. Cela arrive avec l'âge.", "The arteries cushion each beat less. The upper pressure rises and the lower one falls. This comes with age."],
  },
];
