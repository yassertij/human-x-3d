import type { Text } from "./training";

/** A joint of joints.json without its side. FINGERS and TOES stand for all those of one hand or foot. */
export type JointName =
  | "TRUNK" | "NECK" | "JAW" | "COLLAR" | "BLADE" | "SHOULDER" | "ELBOW" | "FOREARM" | "WRIST" | "THUMB_BASE" | "THUMB" | "FINGERS" | "HIP" | "KNEE" | "ANKLE" | "TOES";
/** Degrees, applied in this order. "bend" turns a joint around its own axis; the others move a limb towards the front, away from the middle, or turn it outwards. */
export type Turn = readonly [way: "bend" | "forward" | "aside" | "out", degrees: number];
export type Pose = Partial<Record<JointName, readonly Turn[]>>;
export interface Movement {
  id: string;
  name: Text;
  /** The muscles that shorten, then those that are stretched, by their English names in lower case without a side. */
  works: RegExp;
  stretches?: RegExp;
  /** Only the side of the chosen muscle moves. `across` are the muscles of the other side that work. */
  oneSide?: true;
  across?: RegExp;
  from?: Pose;
  to: Pose;
  /** The angle shown at each end, from the anatomical position. */
  degrees: readonly [number, number];
  /** Where it is seen from: degrees from the front towards the patient's left. */
  view: number;
  /** What happens while the muscles shorten, then on the way back. */
  steps: readonly [Text, Text];
  /** Normal passive range at 20 to 44 years, women then men (Soucie et al. 2011, table published by the CDC). */
  normal?: readonly [Text, number, number];
}

const ELBOW_BENDERS = /biceps brachii|^brachialis|brachioradialis/, ELBOW_STRETCHERS = /triceps brachii|anconeus/;
const WRIST_BENDERS = /flexor (carpi|digitorum (profundus|superficialis))|palmaris longus/, WRIST_LIFTERS = /extensor (carpi|digitorum$|digiti minimi|indicis)/;
const FINGER_OPENERS = /extensor (digitorum$|digiti minimi|indicis|pollicis)/;
const THIGH_FRONT = /rectus femoris|vastus/, THIGH_BACK = /biceps femoris|semitendinosus|semimembranosus/, THIGH_INSIDE = /adductor (brevis|longus|magnus|minimus)|pectineus|gracilis/;
const CALF = /gastrocnemius|soleus|calcaneal tendon|^plantaris|tibialis posterior|fibularis (longus|brevis)|flexor (digitorum|hallucis) longus/;
const SHIN = /tibialis anterior|extensor (digitorum|hallucis) longus|fibularis tertius/;
const BELLY = /rectus abdominis|linea alba|(ex|in)ternal oblique|transversus abdominis|pyramidalis/;
const BACK = /longissimus thoracis|iliocostalis (lumborum|thoracis)|^spinalis$|spinalis thoracis|multifidus (lumborum|thoracis)|quadratus lumborum|(thoracic|lumbar) rotator|interspinales lumborum/;
const NECK_FRONT = /sternocleidomastoid|longus (colli|capitis)|scalenus|rectus capitis (anterior|lateralis)/;
const NECK_BACK = /splenius|spinalis (capitis|cervicis)|longissimus (capitis|cervicis)|iliocostalis cervicis|multifidus cervicis|interspinales cervicis|rectus capitis posterior|obliquus capitis superior/;
const JAW_CLOSERS = /masseter|temporalis|medial pterygoid/, JAW_OPENERS = /lateral pterygoid|digastric|mylohyoid|geniohyoid/;

const ARMS_RAISED: Turn = ["aside", 53], ELBOW_SQUARE: Pose = { ELBOW: [["bend", 90]] };

/**
 * Drafted with AI for education, and not reviewed by a clinician; see docs/scientific-content.md.
 * The bones turn around axes measured on them. The angles stay within the normal range, and the shape of the muscles is an approximation: no force is computed.
 */
export const MOVEMENTS: Movement[] = [
  {
    id: "elbowBend", name: ["Plier le coude", "Bend the elbow"], oneSide: true, works: ELBOW_BENDERS, stretches: ELBOW_STRETCHERS,
    to: { ELBOW: [["bend", 125]] }, degrees: [0, 125], view: 50, normal: [["Flexion du coude", "Elbow flexion"], 150, 145],
    steps: [
      ["Le biceps et le brachial se raccourcissent et tirent l'avant-bras vers l'épaule. Le triceps se laisse étirer.", "The biceps and brachialis shorten and pull the forearm towards the shoulder. The triceps lets itself be stretched."],
      ["L'avant-bras redescend. Les mêmes muscles s'allongent en freinant.", "The forearm comes back down. The same muscles lengthen while they slow it."],
    ],
  },
  {
    id: "elbowStretch", name: ["Tendre le coude", "Straighten the elbow"], oneSide: true, works: ELBOW_STRETCHERS, stretches: ELBOW_BENDERS,
    from: { ELBOW: [["bend", 120]] }, to: { ELBOW: [["bend", 0]] }, degrees: [120, 0], view: 130,
    steps: [
      ["Le triceps tire sur la pointe du coude, l'olécrane : l'avant-bras se déplie.", "The triceps pulls on the point of the elbow, the olecranon: the forearm unfolds."],
      ["Le coude se replie. Le triceps s'allonge en retenant le mouvement.", "The elbow folds again. The triceps lengthens while it holds back the movement."],
    ],
  },
  {
    id: "armsAside", name: ["Lever les bras sur les côtés", "Raise the arms to the sides"],
    works: /acromial part of deltoid|supraspinatus|(descending|ascending) part of trapezius|serratus anterior/, stretches: /latissimus|teres major|(sternocostal|abdominal) part of pectoralis/,
    to: { COLLAR: [["aside", 12]], BLADE: [["aside", 14]], SHOULDER: [["aside", 50]] }, degrees: [14, 90], view: 160,
    steps: [
      ["Le supra-épineux lance le mouvement et le deltoïde lève le bras. Trapèze et dentelé font pivoter l'omoplate, qui fait environ un tiers du chemin.", "Supraspinatus starts the movement and the deltoid lifts the arm. Trapezius and serratus turn the shoulder blade, which does about a third of the way."],
      ["Les bras redescendent, retenus par le deltoïde.", "The arms come back down, held back by the deltoid."],
    ],
  },
  {
    id: "armsForward", name: ["Lever les bras devant soi", "Raise the arms in front"],
    works: /clavicular part of (deltoid|pectoralis)|coracobrachialis|serratus anterior/, stretches: /latissimus|teres major|spinal part of deltoid/,
    to: { COLLAR: [["aside", 6]], BLADE: [["aside", 12]], SHOULDER: [["aside", -28], ["forward", 88]] }, degrees: [0, 90], view: 60, normal: [["Flexion de l'épaule", "Shoulder flexion"], 172, 169],
    steps: [
      ["L'avant du deltoïde et le haut du grand pectoral lèvent le bras. L'omoplate suit en pivotant.", "The front of the deltoid and the top of pectoralis major lift the arm. The shoulder blade follows by turning."],
      ["Les bras redescendent en douceur, freinés par les mêmes muscles.", "The arms come down gently, slowed by the same muscles."],
    ],
  },
  {
    id: "armsTogether", name: ["Rapprocher les bras devant soi", "Bring the arms together in front"],
    works: /pectoralis (major|minor)|clavicular part of deltoid|coracobrachialis|serratus anterior/, stretches: /spinal part of deltoid|transverse part of trapezius|rhomboid|infraspinatus|teres minor/,
    from: { COLLAR: [["aside", 10], ["out", 8]], BLADE: [["aside", 13]], SHOULDER: [ARMS_RAISED, ["out", 12]] },
    to: { COLLAR: [["aside", 10], ["out", -14]], BLADE: [["aside", 13]], SHOULDER: [ARMS_RAISED, ["out", -86]] }, degrees: [-20, 100], view: 20,
    steps: [
      ["Le grand pectoral ramène les bras devant la poitrine. Le dentelé antérieur fait glisser l'omoplate vers l'avant.", "Pectoralis major brings the arms in front of the chest. Serratus anterior slides the shoulder blade forwards."],
      ["Les bras s'ouvrent : la poitrine s'étire et le dos se resserre.", "The arms open: the chest is stretched and the back tightens."],
    ],
  },
  {
    id: "row", name: ["Tirer les coudes vers l'arrière", "Pull the elbows back"],
    works: /latissimus|teres major|spinal part of deltoid|rhomboid|transverse part of trapezius/, stretches: /pectoralis major|clavicular part of deltoid|serratus anterior/,
    from: { COLLAR: [["out", -12]], SHOULDER: [["aside", -10], ["forward", 75]], ELBOW: [["bend", 10]] },
    to: { COLLAR: [["out", 10]], SHOULDER: [["aside", -2], ["forward", -30]], ELBOW: [["bend", 105]] }, degrees: [75, -30], view: 145,
    steps: [
      ["Le grand dorsal ramène le bras vers l'arrière. Rhomboïdes et trapèze rapprochent les omoplates.", "Latissimus dorsi brings the arm back. Rhomboids and trapezius pull the shoulder blades together."],
      ["Les bras repartent vers l'avant et le dos s'étire.", "The arms go forward again and the back is stretched."],
    ],
  },
  {
    id: "shrug", name: ["Hausser les épaules", "Shrug the shoulders"], works: /descending part of trapezius|levator scapulae/, stretches: /ascending part of trapezius|pectoralis minor/,
    to: { COLLAR: [["aside", 17]], BLADE: [["aside", -17]] }, degrees: [0, 17], view: 180,
    steps: [
      ["Le haut du trapèze et l'élévateur de la scapula tirent les épaules vers les oreilles.", "The upper trapezius and levator scapulae pull the shoulders towards the ears."],
      ["Les épaules redescendent. Le bas du trapèze les aide à rester basses.", "The shoulders go back down. The lower trapezius helps keep them low."],
    ],
  },
  {
    id: "armsTurnOut", name: ["Tourner le bras vers l'extérieur", "Turn the arm outwards"], oneSide: true, works: /infraspinatus|teres minor|spinal part of deltoid/, stretches: /subscapularis|teres major/,
    from: { SHOULDER: [["out", -45]], ...ELBOW_SQUARE }, to: { SHOULDER: [["out", 45]], ...ELBOW_SQUARE }, degrees: [-45, 45], view: 150,
    steps: [
      ["L'infra-épineux et le petit rond tirent l'arrière de l'humérus : l'avant-bras s'ouvre vers l'extérieur.", "Infraspinatus and teres minor pull the back of the humerus: the forearm opens outwards."],
      ["L'avant-bras revient devant le ventre, retenu par les mêmes muscles.", "The forearm comes back in front of the belly, held back by the same muscles."],
    ],
  },
  {
    id: "armsTurnIn", name: ["Tourner le bras vers l'intérieur", "Turn the arm inwards"], oneSide: true, works: /subscapularis|teres major|sternocostal part of pectoralis/, stretches: /infraspinatus|teres minor/,
    from: { SHOULDER: [["out", 45]], ...ELBOW_SQUARE }, to: { SHOULDER: [["out", -45]], ...ELBOW_SQUARE }, degrees: [45, -45], view: 25,
    steps: [
      ["Le subscapulaire, caché entre l'omoplate et les côtes, tire l'avant de l'humérus vers l'intérieur.", "Subscapularis, hidden between the shoulder blade and the ribs, pulls the front of the humerus inwards."],
      ["Le bras se rouvre et le subscapulaire s'étire.", "The arm opens again and subscapularis is stretched."],
    ],
  },
  {
    id: "palmDown", name: ["Tourner la paume vers le bas", "Turn the palm down"], oneSide: true, works: /pronator/, stretches: /supinator|biceps brachii/,
    from: ELBOW_SQUARE, to: { ...ELBOW_SQUARE, FOREARM: [["bend", 150]] }, degrees: [-85, 65], view: 35, normal: [["Pronation", "Pronation"], 82, 77],
    steps: [
      ["Les deux pronateurs font passer le radius par-dessus l'ulna, qui ne tourne pas.", "The two pronators carry the radius over the ulna, which does not turn."],
      ["Le supinateur et le biceps décroisent les deux os.", "Supinator and biceps uncross the two bones."],
    ],
  },
  {
    id: "palmUp", name: ["Tourner la paume vers le haut", "Turn the palm up"], oneSide: true, works: /supinator|biceps brachii/, stretches: /pronator/,
    from: { ...ELBOW_SQUARE, FOREARM: [["bend", 150]] }, to: ELBOW_SQUARE, degrees: [-65, 85], view: 35, normal: [["Supination", "Supination"], 91, 85],
    steps: [
      ["Le supinateur enroulé autour du radius se tend et le biceps tire : les deux os se décroisent.", "Supinator, wrapped around the radius, tightens and the biceps pulls: the two bones uncross."],
      ["La paume se retourne vers le bas, tirée par les pronateurs.", "The palm turns down again, pulled by the pronators."],
    ],
  },
  {
    id: "wristBend", name: ["Plier le poignet", "Bend the wrist"], oneSide: true, works: WRIST_BENDERS, stretches: WRIST_LIFTERS,
    from: { ...ELBOW_SQUARE, WRIST: [["bend", -40]] }, to: { ...ELBOW_SQUARE, WRIST: [["bend", 55]] }, degrees: [-40, 55], view: 60,
    steps: [
      ["Les fléchisseurs, nés du côté interne du coude, tirent la paume vers l'avant-bras.", "The flexors, which start on the inner side of the elbow, pull the palm towards the forearm."],
      ["La main se rouvre et les extenseurs prennent le relais.", "The hand opens again and the extensors take over."],
    ],
  },
  {
    id: "wristLift", name: ["Relever le poignet", "Lift the wrist"], oneSide: true, works: WRIST_LIFTERS, stretches: WRIST_BENDERS,
    from: { ...ELBOW_SQUARE, WRIST: [["bend", 45]] }, to: { ...ELBOW_SQUARE, WRIST: [["bend", -45]] }, degrees: [45, -45], view: 120,
    steps: [
      ["Les extenseurs, nés du côté externe du coude, tirent le dos de la main vers l'avant-bras.", "The extensors, which start on the outer side of the elbow, pull the back of the hand towards the forearm."],
      ["Le poignet se replie, retenu par les extenseurs.", "The wrist bends again, held back by the extensors."],
    ],
  },
  {
    id: "handClose", name: ["Fermer la main", "Close the hand"], oneSide: true, stretches: FINGER_OPENERS,
    works: /flexor (digitorum (profundus|superficialis)|pollicis|digiti minimi brevis of hand)|flexor pollicis|lumbricals of hand|palmar interossei of hand|opponens (pollicis|digiti minimi of hand)|adductor pollicis/,
    from: ELBOW_SQUARE, to: { ...ELBOW_SQUARE, FINGERS: [["bend", 190]], THUMB_BASE: [["forward", 20], ["out", -15]], THUMB: [["bend", 60]] }, degrees: [0, 190], view: 40,
    steps: [
      ["Les muscles de l'avant-bras tirent sur de longs tendons qui plient les doigts. Ceux de la main guident le pouce.", "The forearm muscles pull on long tendons that bend the fingers. Those of the hand guide the thumb."],
      ["Les doigts s'ouvrent, tirés par les tendons du dos de la main.", "The fingers open, pulled by the tendons of the back of the hand."],
    ],
  },
  {
    id: "handOpen", name: ["Ouvrir la main", "Open the hand"], oneSide: true, works: /extensor (digitorum$|digiti minimi|indicis|pollicis)|dorsal interossei of hand|abductor (pollicis|digiti minimi of hand)/, stretches: /flexor digitorum (profundus|superficialis)|flexor pollicis longus/,
    from: { ...ELBOW_SQUARE, FINGERS: [["bend", 170]], THUMB: [["bend", 45]] }, to: { ...ELBOW_SQUARE, FINGERS: [["bend", -20]], THUMB: [["bend", -10]] }, degrees: [170, -20], view: 120,
    steps: [
      ["Les extenseurs tirent sur les tendons du dos de la main et redressent les doigts.", "The extensors pull on the tendons of the back of the hand and straighten the fingers."],
      ["Les doigts se referment sous la traction des fléchisseurs.", "The fingers close again, pulled by the flexors."],
    ],
  },
  {
    id: "kneeLift", name: ["Monter le genou", "Lift the knee"], oneSide: true, works: /psoas|iliacus|rectus femoris|sartorius|tensor fasciae/, stretches: /gluteus maximus/,
    to: { HIP: [["forward", 85]], KNEE: [["bend", 80]] }, degrees: [0, 85], view: 60, normal: [["Flexion de la hanche", "Hip flexion"], 134, 130],
    steps: [
      ["Le psoas et l'iliaque, attachés à la colonne et au bassin, tirent le haut du fémur vers l'avant.", "Psoas and iliacus, attached to the spine and pelvis, pull the top of the femur forwards."],
      ["La cuisse redescend sous son propre poids, freinée par les mêmes muscles.", "The thigh goes down under its own weight, slowed by the same muscles."],
    ],
  },
  {
    id: "legBack", name: ["Pousser la cuisse vers l'arrière", "Push the thigh back"], oneSide: true, works: /gluteus maximus|long head of biceps femoris|semitendinosus|semimembranosus/, stretches: /psoas|iliacus|rectus femoris/,
    from: { HIP: [["forward", 60]], KNEE: [["bend", 60]] }, to: { HIP: [["forward", -14]], KNEE: [["bend", 8]] }, degrees: [60, -14], view: 125, normal: [["Extension de la hanche", "Hip extension"], 18, 17],
    steps: [
      ["Le grand fessier et les ischio-jambiers ramènent la cuisse vers l'arrière : se lever, monter une marche, courir.", "Gluteus maximus and the hamstrings bring the thigh back: standing up, climbing a step, running."],
      ["La cuisse repart vers l'avant et le fessier s'étire.", "The thigh goes forward again and the buttock is stretched."],
    ],
  },
  {
    id: "legAside", name: ["Écarter la jambe", "Move the leg to the side"], oneSide: true, works: /gluteus (medius|minimus)|tensor fasciae|iliotibial/, stretches: THIGH_INSIDE,
    from: { SHOULDER: [["aside", 30]] }, to: { SHOULDER: [["aside", 30]], HIP: [["aside", 32]] }, degrees: [0, 32], view: 155,
    steps: [
      ["Le moyen et le petit fessier tirent sur le haut du fémur. À chaque pas, ils empêchent aussi le bassin de tomber.", "Gluteus medius and minimus pull on the top of the femur. At each step they also stop the pelvis from dropping."],
      ["La jambe revient sous le corps, retenue par les fessiers.", "The leg comes back under the body, held back by the buttock muscles."],
    ],
  },
  {
    id: "legIn", name: ["Ramener la jambe", "Bring the leg back in"], oneSide: true, works: THIGH_INSIDE, stretches: /gluteus (medius|minimus)/,
    from: { SHOULDER: [["aside", 30]], HIP: [["aside", 32]] }, to: { SHOULDER: [["aside", 30]], HIP: [["aside", 0]] }, degrees: [32, 0], view: 10,
    steps: [
      ["Les adducteurs, tendus du pubis au fémur, ramènent la cuisse vers l'autre.", "The adductors, stretched from the pubis to the femur, bring the thigh back to the other one."],
      ["La jambe s'écarte et l'intérieur de la cuisse s'étire.", "The leg moves out and the inside of the thigh is stretched."],
    ],
  },
  {
    id: "legTurnOut", name: ["Tourner la cuisse vers l'extérieur", "Turn the thigh outwards"], oneSide: true, works: /piriformis|gemellus|obturator|quadratus femoris/, stretches: /gluteus minimus|tensor fasciae/,
    from: { HIP: [["out", -25]] }, to: { HIP: [["out", 30]] }, degrees: [-25, 30], view: 170,
    steps: [
      ["Six petits muscles profonds tirent le grand trochanter vers l'arrière : le genou et le pied s'ouvrent.", "Six small deep muscles pull the greater trochanter backwards: the knee and foot open outwards."],
      ["La cuisse revient vers l'intérieur et ces muscles s'étirent.", "The thigh turns back in and these muscles are stretched."],
    ],
  },
  {
    id: "kneeStretch", name: ["Tendre le genou", "Straighten the knee"], oneSide: true, works: THIGH_FRONT, stretches: THIGH_BACK,
    from: { KNEE: [["bend", 90]] }, to: { KNEE: [["bend", 0]] }, degrees: [90, 0], view: 50,
    steps: [
      ["Le quadriceps tire sur la patella, qui glisse sur le fémur et relève la jambe.", "The quadriceps pulls on the kneecap, which slides over the femur and lifts the leg."],
      ["Le genou se plie, freiné par le quadriceps : c'est ce qu'il fait quand on s'assoit.", "The knee bends, slowed by the quadriceps: this is what it does when one sits down."],
    ],
  },
  {
    id: "kneeBend", name: ["Plier le genou", "Bend the knee"], oneSide: true, works: /biceps femoris|semitendinosus|semimembranosus|popliteus/, stretches: THIGH_FRONT,
    to: { KNEE: [["bend", 105]] }, degrees: [0, 105], view: 125, normal: [["Flexion du genou", "Knee flexion"], 142, 138],
    steps: [
      ["Le poplité déverrouille le genou, puis les ischio-jambiers tirent la jambe vers la fesse.", "Popliteus unlocks the knee, then the hamstrings pull the leg towards the buttock."],
      ["La jambe redescend, retenue par les ischio-jambiers.", "The leg goes back down, held back by the hamstrings."],
    ],
  },
  {
    id: "footPoint", name: ["Pointer le pied", "Point the foot"], oneSide: true, works: CALF, stretches: SHIN,
    to: { ANKLE: [["bend", 38]] }, degrees: [0, 38], view: 120, normal: [["Flexion plantaire", "Plantar flexion"], 62, 55],
    steps: [
      ["Les muscles du mollet tirent sur le tendon d'Achille : le talon remonte et la pointe descend. Debout, le même geste soulève tout le corps sur la pointe des pieds.", "The calf muscles pull on the Achilles tendon: the heel goes up and the toes go down. When one stands, the same action lifts the whole body onto the toes."],
      ["Le pied revient à angle droit. Le mollet s'allonge en freinant.", "The foot comes back to a right angle. The calf lengthens while it slows the movement."],
    ],
  },
  {
    id: "footLift", name: ["Relever le pied", "Lift the foot"], oneSide: true, works: SHIN, stretches: CALF,
    from: { ANKLE: [["bend", 25]] }, to: { ANKLE: [["bend", -12]] }, degrees: [-25, 12], view: 50, normal: [["Flexion dorsale", "Dorsiflexion"], 14, 13],
    steps: [
      ["Le tibial antérieur tire sur l'intérieur du pied et relève sa pointe : sans lui, on accrocherait le sol en marchant.", "Tibialis anterior pulls on the inner side of the foot and lifts its tip: without it, one would catch the ground when walking."],
      ["La pointe du pied redescend sans claquer, retenue par les mêmes muscles.", "The tip of the foot comes down without slapping, held back by the same muscles."],
    ],
  },
  {
    id: "toesBend", name: ["Plier les orteils", "Curl the toes"], oneSide: true, works: /flexor (digitorum (longus|brevis)|hallucis|digiti minimi brevis of foot|accessorius)|lumbrical of foot|interosse(ous|i) of foot|(abductor|opponens) digiti minimi of foot|abductor hallucis|adductor hallucis/, stretches: /extensor (digitorum|hallucis) brevis/,
    to: { TOES: [["bend", 50]] }, degrees: [0, 50], view: 70,
    steps: [
      ["Les muscles de la plante raccourcissent le pied, soulèvent sa voûte et agrippent le sol.", "The muscles of the sole shorten the foot, lift its arch and grip the ground."],
      ["Les orteils se rallongent.", "The toes lengthen again."],
    ],
  },
  {
    id: "toesLift", name: ["Relever les orteils", "Lift the toes"], oneSide: true, works: /extensor (digitorum|hallucis) (longus|brevis)/, stretches: /flexor (digitorum|hallucis) brevis|flexor (digitorum|hallucis) longus|plantar aponeurosis/,
    to: { TOES: [["bend", -45]] }, degrees: [0, 45], view: 50,
    steps: [
      ["Les extenseurs relèvent les orteils. La bande de la plante se tend et la voûte monte.", "The extensors lift the toes. The band of the sole tightens and the arch rises."],
      ["Les orteils reviennent à plat.", "The toes go flat again."],
    ],
  },
  {
    id: "trunkBend", name: ["Enrouler le buste", "Curl the trunk"], works: BELLY, stretches: BACK,
    to: { TRUNK: [["forward", 42]] }, degrees: [0, 42], view: 60,
    steps: [
      ["Les abdominaux rapprochent les côtes du bassin. Les vertèbres lombaires se partagent le mouvement.", "The abdominal muscles bring the ribs closer to the pelvis. The lumbar vertebrae share the movement."],
      ["Le buste se redresse et les abdominaux se relâchent.", "The trunk straightens and the abdominal muscles relax."],
    ],
  },
  {
    id: "trunkStretch", name: ["Redresser le buste", "Straighten the trunk"], works: BACK, stretches: BELLY,
    from: { TRUNK: [["forward", 40]] }, to: { TRUNK: [["forward", -12]] }, degrees: [40, -12], view: 140,
    steps: [
      ["Les érecteurs du rachis, de chaque côté de la colonne, tirent le dos vers l'arrière.", "The erector muscles on each side of the spine pull the back upright."],
      ["Le buste se penche. Les mêmes muscles s'allongent et empêchent de tomber en avant.", "The trunk leans forward. The same muscles lengthen and stop it from falling."],
    ],
  },
  {
    id: "headBow", name: ["Baisser la tête", "Bow the head"], works: NECK_FRONT, stretches: NECK_BACK,
    to: { NECK: [["forward", 40]] }, degrees: [0, 40], view: 60,
    steps: [
      ["Les muscles de l'avant du cou rapprochent le menton de la poitrine.", "The muscles at the front of the neck bring the chin towards the chest."],
      ["La tête se relève, tirée par la nuque.", "The head rises again, pulled by the nape."],
    ],
  },
  {
    id: "headUp", name: ["Relever la tête", "Lift the head"], works: new RegExp(`${NECK_BACK.source}|descending part of trapezius`), stretches: NECK_FRONT,
    from: { NECK: [["forward", 35]] }, to: { NECK: [["forward", -28]] }, degrees: [35, -28], view: 130,
    steps: [
      ["Les muscles de la nuque tirent l'arrière du crâne vers le bas : le visage se lève.", "The muscles of the nape pull the back of the skull down: the face turns up."],
      ["La tête redescend, retenue par la nuque. Ils font ce travail toute la journée devant un écran.", "The head goes down, held back by the nape. These muscles do this all day long in front of a screen."],
    ],
  },
  {
    id: "headTurn", name: ["Tourner la tête", "Turn the head"], oneSide: true, works: /splenius|obliquus capitis inferior|rectus capitis posterior major/, across: /sternocleidomastoid/,
    to: { NECK: [["out", 55]] }, degrees: [0, 55], view: -20,
    steps: [
      ["Le sterno-cléido-mastoïdien d'un côté et le splénius de l'autre tournent la tête ensemble.", "Sternocleidomastoid on one side and splenius on the other turn the head together."],
      ["La tête revient de face.", "The head turns back to the front."],
    ],
  },
  {
    id: "jawClose", name: ["Serrer les dents", "Close the jaw"], works: JAW_CLOSERS, stretches: JAW_OPENERS,
    from: { JAW: [["bend", 22]] }, to: { JAW: [["bend", 0]] }, degrees: [22, 0], view: 55,
    steps: [
      ["Le masséter, le temporal et le ptérygoïdien médial remontent la mandibule : c'est la force de la mastication.", "Masseter, temporalis and medial pterygoid lift the mandible: this is the force of chewing."],
      ["La bouche s'ouvre et ces muscles s'étirent.", "The mouth opens and these muscles are stretched."],
    ],
  },
  {
    id: "jawOpen", name: ["Ouvrir la bouche", "Open the mouth"], works: JAW_OPENERS, stretches: JAW_CLOSERS,
    to: { JAW: [["bend", 24]] }, degrees: [0, 24], view: 55,
    steps: [
      ["Les muscles sous le menton abaissent la mandibule. Le ptérygoïdien latéral fait glisser sa tête vers l'avant.", "The muscles under the chin lower the mandible. Lateral pterygoid slides its head forwards."],
      ["La bouche se referme, tirée par les muscles de la mastication.", "The mouth closes, pulled by the chewing muscles."],
    ],
  },
];
