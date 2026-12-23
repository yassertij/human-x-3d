import type { SystemId } from "@/lib/anatomy/types";
import type { Text } from "./training";

export type ThemeId = "muscles" | "bones" | "organs" | "nerves";
export interface Theme {
  id: ThemeId;
  name: Text;
  systems: SystemId[];
  /** The well-known parts, by their English names in lower case without a side. They can also be found from the outside, or nearly. */
  known: RegExp;
}

export const THEMES: Theme[] = [
  {
    id: "muscles", name: ["Muscles", "Muscles"], systems: ["muscular"],
    known: /^(sternocleidomastoid|temporalis|superficial part of masseter|(descending|transverse) part of trapezius|(clavicular|acromial|spinal) part of deltoid|sternocostal part of pectoralis major|latissimus dorsi|serratus anterior|external oblique|rectus abdominis|(long|short) head of biceps brachii|brachioradialis|brachialis|(long|lateral) head of triceps brachii|extensor digitorum|flexor carpi radialis|infraspinatus muscle|teres major|gluteus (maximus|medius)|tensor fasciae latae|sartorius|rectus femoris|vastus (lateralis|medialis)|gracilis|adductor longus|semitendinosus|long head of biceps femoris|(lateral|medial) head of gastrocnemius|soleus|tibialis anterior|calcaneal tendon)$/,
  },
  {
    id: "bones", name: ["Os", "Bones"], systems: ["skeletal"],
    known: /^((frontal|parietal|temporal|occipital|zygomatic|nasal|hyoid|hip) bone|mandible|maxilla|atlas|axis|seventh cervical vertebra|fifth lumbar vertebra|manubrium|body of sternum|xiphoid process|(first|twelfth) rib|clavicle|scapula|humerus|radius|ulna|scaphoid|first (metacarpal|metatarsal) bone|sacrum|coccyx|femur|patella|tibia|fibula|calcaneus|talus)$/,
  },
  {
    id: "organs", name: ["Organes", "Organs"], systems: ["respiratory", "digestive", "urinary", "endocrine", "lymphatic", "reproductive"],
    known: /^(tongue|esophagus|trachea|main bronchus|thyroid cartilage|epiglottis|stomach|duodenum|pancreas|gallbladder|appendix|spleen|kidney|ureter|urinary bladder|rectum|(ascending|transverse|descending) colon|(thyroid|adrenal|parotid|submandibular|pituitary) gland|prostate|testis|ovary|cervix|(body|fundus) of uterus)$/,
  },
  {
    id: "nerves", name: ["Cerveau, nerfs et vaisseaux", "Brain, nerves and vessels"], systems: ["nervous", "cardiovascular"],
    known: /^((ascending|abdominal) aorta|arch of aorta|(superior|inferior) vena cava|pulmonary trunk|(common carotid|subclavian|axillary|brachial|radial|ulnar|renal|common iliac|femoral|popliteal) artery|(internal jugular|femoral|great saphenous|cephalic) vein|cerebellum|spinal cord|medulla oblongata|pons|corpus callosum|occipital lobe|(median|ulnar|radial|sciatic|femoral|tibial|optic|common fibular) nerve)$/,
  },
];

export type Mode = "name" | "find" | "expert" | "nerve";
export const MODES: { id: Mode; name: Text; how: Text }[] = [
  { id: "name", name: ["Nommer", "Name it"], how: ["Une partie s'allume. Choisissez son nom parmi quatre.", "A part lights up. Choose its name out of four."] },
  { id: "find", name: ["Trouver", "Find it"], how: ["Un nom est donné. Cliquez sur la partie dans le modèle.", "A name is given. Click the part in the model."] },
  { id: "expert", name: ["Expert", "Expert"], how: ["Comme « Nommer », avec toutes les parties du thème.", "Like “Name it”, with every part of the theme."] },
  { id: "nerve", name: ["Quel nerf ?", "Which nerve?"], how: ["Un muscle s'allume. Choisissez le nerf qui le commande.", "A muscle lights up. Choose the nerve that controls it."] },
];
