/** The bones that hold the two ends of the muscles that fan out, by English names in lower case. Ribs and other bones that they only slide over are left out. */
export const FANS: [muscle: RegExp, first: RegExp, other: RegExp][] = [
  [/clavicular part of/, /clavicle/, /humerus/],
  [/(sternocostal|abdominal) part of/, /sternum|manubrium|costal cartilage/, /humerus/],
  [/part of deltoid|subscapularis|spinatus|teres (major|minor)|coracobrachialis/, /scapula/, /humerus/],
  [/pectoralis minor|serratus anterior/, /rib$/, /scapula/],
  [/descending part of trapezius/, /occipital|cervical vertebra|axis|atlas/, /clavicle|scapula/],
  [/part of trapezius|rhomboid|levator scapulae/, /vertebra|axis|atlas/, /scapula/],
  [/latissimus/, /vertebra|hip bone|sacrum/, /humerus/],
  [/gluteus|piriformis|gemellus|obturator|quadratus femoris|adductor (brevis|longus|magnus|minimus)|pectineus|iliacus/, /hip bone|sacrum|coccyx/, /femur/],
  [/masseter|temporalis|pterygoid/, /temporal|parietal|frontal|zygomatic|sphenoid|maxilla|palatine/, /mandible/],
  [/rectus abdominis|linea alba|oblique$|transversus abdominis|quadratus lumborum/, /hip bone|pubic/, /rib$|costal cartilage|xiphoid/],
];
/** Muscles that end in several tendons, or that share one: the bones they pull on. */
export const TENDONS: [muscle: RegExp, bones: RegExp][] = [
  [/flexor digitorum profundus/, /distal phalanx .*finger/],
  [/flexor digitorum superficialis/, /middle phalanx .*finger/],
  [/extensor digitorum$/, /(middle|distal) phalanx .*finger/],
  [/flexor digitorum brevis/, /middle phalanx .*toe/],
  [/(flexor|extensor) digitorum longus/, /distal phalanx .*toe/],
  [/extensor digitorum brevis/, /(proximal|middle) phalanx .*toe/],
  [/gastrocnemius|soleus|calcaneal tendon/, /calcaneus/],
];
