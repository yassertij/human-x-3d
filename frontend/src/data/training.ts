import type { ReferenceId } from "@/lib/anatomy/types";

/** [French, English] */
export type Text = readonly [string, string];
/** `dose` is sets × repetitions or seconds. */
export interface Exercise { name: Text; how: Text; dose: string; perSide?: boolean }
/** A YouTube video. Each id was checked to exist and to allow embedding (December 2026); nobody has reviewed what it says. */
export interface Video { id: string; title: string; channel: string; language?: "en" }
export interface TrainingGroup {
  id: string;
  label: Text;
  /** The side of the body where the group is easiest to see. */
  view: "front" | "back";
  /** Part of the English name of the muscle to select when the group is opened. */
  lead: string;
  /** Matches the English names of this group's muscles, without left or right. The first matching group wins. */
  muscles: RegExp;
  role: Text;
  injuries: Text;
  care: Text;
  home: Exercise[];
  gym: Exercise[];
  videos: Video[];
  references: ReferenceId[];
}

/**
 * Drafted with AI for education from general knowledge, with further reading in `references`.
 * Not reviewed by a clinician or a coach; see docs/scientific-content.md.
 */
export const TRAINING_GROUPS: TrainingGroup[] = [
  {
    id: "neck", label: ["Cou et nuque", "Neck"], view: "front", lead: "sternocleidomastoid",
    muscles: /sternocleido|scalenus|longus (colli|capitis)|splenius|capitis|cervicis|cervical/i,
    role: ["Tiennent la tête droite, la tournent, l'inclinent et la stabilisent. Les scalènes aident aussi à inspirer.", "Hold the head up, turn it, tilt it and keep it steady. The scalenes also help breathing in."],
    injuries: ["Torticolis, cervicalgie de posture, entorse cervicale après un choc.", "Wry neck, posture-related neck pain, whiplash."],
    care: ["Écran à hauteur des yeux et pauses régulières. Mouvements lents, sans à-coup et sans charge lourde. Consultez en cas de douleur qui descend dans le bras, de fourmillements ou après un accident.", "Keep screens at eye level and take regular breaks. Move slowly, without jerks or heavy loads. See a professional if pain runs down the arm, if you feel tingling, or after an accident."],
    home: [
      { name: ["Rentrer le menton", "Chin tuck"], how: ["Assis bien droit, reculez la tête comme pour faire un double menton. Le regard reste horizontal. Tenez 5 secondes.", "Sit tall and slide your head straight back, as if making a double chin. Keep looking ahead. Hold 5 seconds."], dose: "2 × 10" },
      { name: ["Résistance avec la main", "Hand resistance"], how: ["Main sur le front, poussez doucement la tête contre la main sans bouger. Refaites derrière la tête, puis sur chaque tempe.", "Put a hand on your forehead and push gently into it without moving. Repeat behind the head, then at each temple."], dose: "3 × 10 s" },
      { name: ["Lever de tête allongé", "Lying head lift"], how: ["Sur le dos, rentrez le menton puis décollez la tête de 2 à 3 cm. Reposez lentement.", "Lie on your back, tuck the chin, then lift your head 2 to 3 cm. Lower it slowly."], dose: "2 × 8" },
    ],
    gym: [
      { name: ["Extension de nuque à l'élastique", "Banded neck extension"], how: ["Élastique léger derrière la tête, tenu devant vous. Reculez la tête sans cambrer le cou, puis revenez lentement.", "Loop a light band behind your head and hold it in front. Slide the head back without arching the neck, then return slowly."], dose: "2 × 12" },
    ],
    videos: [
      { id: "PvBXxAscEdo", title: "3 exercices de renforcement de la nuque pour soulager la douleur cervicale chronique", channel: "PÔMA 👐" },
      { id: "V1t2Qw3BABc", title: "Soulager le cou avec 4 exercices de kiné", channel: "Thierry Lanneau" },
    ],
    references: ["spNeck", "spScm"],
  },
  {
    id: "chest", label: ["Pectoraux et dentelé antérieur", "Chest"], view: "front", lead: "Sternocostal part of left pectoralis major",
    muscles: /pectoralis|subclavius|serratus anterior/i,
    role: ["Ramènent le bras devant le corps et le tournent vers l'intérieur : pousser, serrer, lancer. Le dentelé antérieur plaque l'omoplate contre les côtes.", "Bring the arm across the body and rotate it inwards: pushing, hugging, throwing. Serratus anterior holds the shoulder blade against the ribs."],
    injuries: ["Déchirure du grand pectoral (surtout au développé couché lourd), douleur à l'avant de l'épaule.", "Pectoralis major tear (mostly in heavy bench pressing), pain at the front of the shoulder."],
    care: ["Échauffez les épaules, gardez les coudes à environ 45° du buste et travaillez le dos autant que la poitrine. Une douleur dans la poitrine à l'effort, un essoufflement ou un malaise ne sont pas un problème musculaire à surveiller seul : appelez les urgences.", "Warm up the shoulders, keep elbows about 45° from the trunk, and train the back as much as the chest. Chest pain on effort, breathlessness or faintness is not something to watch on your own: call emergency services."],
    home: [
      { name: ["Pompes", "Push-up"], how: ["Mains un peu plus larges que les épaules, corps gainé. Descendez la poitrine près du sol, puis poussez. Plus facile : sur les genoux ou contre un mur.", "Hands a little wider than the shoulders, body braced. Lower the chest near the floor, then push. Easier: on your knees or against a wall."], dose: "3 × 8–15" },
      { name: ["Pompes pieds surélevés", "Feet-elevated push-up"], how: ["Pieds sur une chaise stable. Même mouvement ; le haut des pectoraux travaille davantage.", "Feet on a stable chair. Same movement, with more work for the upper chest."], dose: "3 × 6–12" },
      { name: ["Pompe scapulaire", "Scapular push-up"], how: ["En position de pompe, bras tendus, laissez les omoplates se rapprocher puis poussez le sol pour les écarter. Cible le dentelé antérieur.", "In push-up position with straight arms, let the shoulder blades come together, then push the floor away. Targets serratus anterior."], dose: "3 × 12" },
    ],
    gym: [
      { name: ["Développé couché", "Bench press"], how: ["Pieds au sol, omoplates serrées. Descendez la barre au milieu de la poitrine, puis poussez. Faites-vous assurer si c'est lourd.", "Feet on the floor, shoulder blades squeezed. Lower the bar to mid-chest, then press. Use a spotter when heavy."], dose: "3 × 8–12" },
      { name: ["Développé incliné aux haltères", "Incline dumbbell press"], how: ["Banc à environ 30°. Montez les haltères au-dessus des épaules, redescendez en contrôlant.", "Bench at about 30°. Press the dumbbells above the shoulders and lower with control."], dose: "3 × 8–12" },
      { name: ["Écarté à la poulie", "Cable fly"], how: ["Une poignée dans chaque main, coudes légèrement pliés. Rapprochez les mains devant vous, puis ouvrez lentement.", "One handle in each hand, elbows slightly bent. Bring the hands together in front, then open slowly."], dose: "3 × 12–15" },
    ],
    videos: [
      { id: "PABL9DUX4yw", title: "Renforcement du grand pectoral", channel: "Clinique Ostéopathie Structurelle" },
      { id: "N7fBGpDT1sQ", title: "25 Exos Pecs à la Maison (poids du corps ou élastique)", channel: "Nico Dalam" },
    ],
    references: ["spPectoralis", "spPectoralisTear"],
  },
  {
    id: "cuff", label: ["Coiffe des rotateurs", "Rotator cuff"], view: "back", lead: "supraspinatus",
    muscles: /supraspinatus|infraspinatus|teres minor|subscapularis/i,
    role: ["Quatre muscles qui centrent la tête de l'humérus dans l'épaule et font tourner le bras.", "Four muscles that keep the head of the humerus centred in the shoulder and rotate the arm."],
    injuries: ["Tendinopathie, conflit sous l'acromion, rupture d'un tendon (plus fréquente avec l'âge).", "Tendinopathy, impingement under the acromion, tendon tear (more common with age)."],
    care: ["Charges légères et mouvement lent. Augmentez progressivement les gestes au-dessus de la tête. Consultez si le bras perd de la force ou si la douleur réveille la nuit.", "Light loads, slow movement. Build up overhead work gradually. See a professional if the arm loses strength or pain wakes you at night."],
    home: [
      { name: ["Rotation externe à l'élastique", "Banded external rotation"], how: ["Coude plié à 90° et collé au corps, tirez l'élastique vers l'extérieur. Revenez en 3 secondes.", "Elbow bent 90° and tucked in, pull the band outwards. Take 3 seconds to return."], dose: "3 × 12–15", perSide: true },
      { name: ["Rotation externe allongé sur le côté", "Side-lying external rotation"], how: ["Sur le côté, une petite bouteille d'eau dans la main du dessus. Coude au corps, levez l'avant-bras.", "Lie on your side with a small water bottle in the top hand. Elbow at your side, lift the forearm."], dose: "3 × 12", perSide: true },
      { name: ["Élévation dans le plan de l'omoplate", "Scaption raise"], how: ["Pouces vers le haut, montez les bras en V devant vous jusqu'à hauteur d'épaule.", "Thumbs up, raise the arms in a V in front of you to shoulder height."], dose: "2 × 12" },
    ],
    gym: [
      { name: ["Rotations à la poulie", "Cable rotations"], how: ["Poulie à hauteur du coude, coude au corps. Tournez l'avant-bras vers l'extérieur, puis changez de côté pour tourner vers l'intérieur.", "Pulley at elbow height, elbow at your side. Rotate the forearm outwards, then turn around to rotate inwards."], dose: "3 × 12–15", perSide: true },
      { name: ["Tirage vers le visage", "Face pull"], how: ["Corde à hauteur du visage. Tirez vers le front, coudes hauts, mains vers l'arrière.", "Rope at face height. Pull towards the forehead with high elbows, hands turning back."], dose: "3 × 12–15" },
    ],
    videos: [
      { id: "HJrrNDtp21M", title: "Douleur d'épaule : renforcer la coiffe des rotateurs", channel: "kinepilates : l'esprit du corps" },
      { id: "_kIYWYO0Qyw", title: "Soulager la TENDINITE de la Coiffe des Rotateurs - 4 EXERCICES [conseil de kiné]", channel: "Vitaliplay" },
    ],
    references: ["spCuff", "spCuffInjury"],
  },
  {
    id: "shoulders", label: ["Épaules (deltoïdes)", "Shoulders"], view: "front", lead: "Acromial part of left deltoid",
    muscles: /deltoid|coracobrachialis/i,
    role: ["Lèvent le bras : vers l'avant (faisceau antérieur), sur le côté (moyen) et vers l'arrière (postérieur).", "Raise the arm: forwards (front part), sideways (middle) and backwards (rear)."],
    injuries: ["Surcharge de l'épaule, élongation, atteinte du nerf axillaire après une luxation.", "Shoulder overload, strain, axillary nerve injury after a dislocation."],
    care: ["Équilibrez avant et arrière de l'épaule. Ne forcez pas dans une amplitude douloureuse et évitez l'élan.", "Balance front and rear shoulder work. Do not push into a painful range, and avoid swinging."],
    home: [
      { name: ["Pompe piquée", "Pike push-up"], how: ["Fesses hautes, corps en V renversé. Descendez le sommet du crâne vers le sol, puis poussez.", "Hips high, body in an upside-down V. Lower the crown of the head towards the floor, then push."], dose: "3 × 6–12" },
      { name: ["Élévation latérale", "Lateral raise"], how: ["Une bouteille ou un sac dans chaque main, coudes souples. Montez les bras sur les côtés jusqu'à l'épaule.", "A bottle or bag in each hand, elbows soft. Raise the arms sideways to shoulder height."], dose: "3 × 12–15" },
      { name: ["Oiseau buste penché", "Bent-over reverse fly"], how: ["Buste penché, dos plat. Ouvrez les bras sur les côtés en serrant les omoplates.", "Lean forward with a flat back. Open the arms sideways and squeeze the shoulder blades."], dose: "3 × 12–15" },
    ],
    gym: [
      { name: ["Développé militaire", "Overhead press"], how: ["Barre ou haltères à hauteur des épaules, abdominaux serrés. Poussez au-dessus de la tête sans cambrer.", "Bar or dumbbells at shoulder height, abs tight. Press overhead without arching your back."], dose: "3 × 8–12" },
      { name: ["Élévation latérale à la poulie", "Cable lateral raise"], how: ["Poulie basse, main opposée. Montez jusqu'à l'épaule, redescendez lentement.", "Low pulley, far hand. Raise to shoulder height and lower slowly."], dose: "3 × 12–15", perSide: true },
      { name: ["Écarté inversé à la machine", "Reverse pec deck"], how: ["Face au dossier, ouvrez les bras en arrière sans hausser les épaules.", "Facing the pad, open the arms backwards without shrugging."], dose: "3 × 12–15" },
    ],
    videos: [
      { id: "ev7GYOqKb4M", title: "Muscle deltoïde┃développer ses épaules rapidement avec la séance musculation optimale [13 études]", channel: "Fitness-Muscu" },
      { id: "7qjCm0-WrhI", title: "10 EXERCICES AVEC HALTÈRE POUR MUSCLER SES ÉPAULES", channel: "ATTRAININGFIT" },
    ],
    references: ["spDeltoid"],
  },
  {
    id: "breathing", label: ["Diaphragme et respiration", "Diaphragm and breathing"], view: "front", lead: "Diaphragm",
    muscles: /diaphragm|intercostal|transversus thoracis|levatores costarum|serratus posterior/i,
    role: ["Le diaphragme descend et les intercostaux écartent les côtes pour faire entrer l'air. Ils stabilisent aussi le tronc.", "The diaphragm moves down and the intercostals widen the ribs to draw air in. They also steady the trunk."],
    injuries: ["Élongation intercostale (douleur entre les côtes en toussant ou en tournant), hernie hiatale.", "Intercostal strain (pain between the ribs when coughing or twisting), hiatal hernia."],
    care: ["L'endurance entraîne aussi la respiration. Arrêtez si la tête tourne. Un essoufflement inhabituel ou une douleur dans la poitrine doit être évalué rapidement par un médecin.", "Endurance exercise also trains your breathing. Stop if you feel dizzy. Unusual breathlessness or chest pain needs prompt medical assessment."],
    home: [
      { name: ["Respiration abdominale", "Belly breathing"], how: ["Allongé, une main sur le ventre. Inspirez par le nez en gonflant le ventre, expirez lentement par la bouche.", "Lie down with a hand on your belly. Breathe in through the nose so the belly rises, then out slowly through the mouth."], dose: "5 min" },
      { name: ["Expiration lèvres pincées", "Pursed-lip breathing"], how: ["Inspirez 2 secondes par le nez, soufflez 4 secondes comme sur une bougie sans l'éteindre.", "Breathe in for 2 seconds through the nose, then out for 4 seconds as if making a candle flicker."], dose: "2 × 10" },
    ],
    gym: [
      { name: ["Vélo ou rameur à allure facile", "Easy bike or rower"], how: ["Restez à une allure où vous pouvez encore parler. Respirez profondément et régulièrement.", "Stay at a pace where you can still talk. Breathe deeply and evenly."], dose: "20–30 min" },
    ],
    videos: [{ id: "eZY3VK5TFzo", title: "Exercice de respiration : la respiration diaphragmatique", channel: "Hôpitaux Universitaires de Genève" }],
    references: ["spDiaphragm", "osBreathing"],
  },
  {
    id: "back", label: ["Dos et trapèzes", "Back and trapezius"], view: "back", lead: "latissimus dorsi",
    muscles: /trapezius|rhomboid|latissimus|teres major|levator scapulae/i,
    role: ["Le grand dorsal tire le bras vers le bas et l'arrière. Trapèze et rhomboïdes placent l'omoplate et redressent le haut du dos.", "Latissimus dorsi pulls the arm down and back. Trapezius and rhomboids position the shoulder blade and straighten the upper back."],
    injuries: ["Contracture du trapèze, élongation du grand dorsal, douleur entre les omoplates.", "Trapezius tightness, latissimus strain, pain between the shoulder blades."],
    care: ["Tirez avec les coudes, sans hausser les épaules. Bougez souvent si vous travaillez assis.", "Pull with the elbows, without shrugging. Move often if you work sitting down."],
    home: [
      { name: ["Rowing avec un sac à dos", "Backpack row"], how: ["Buste penché, dos plat, sac chargé dans la main. Tirez le coude vers la hanche.", "Lean forward with a flat back, a loaded bag in one hand. Pull the elbow towards the hip."], dose: "3 × 10–12", perSide: true },
      { name: ["Superman en Y", "Prone Y raise"], how: ["À plat ventre, bras en Y, pouces vers le haut. Décollez les bras en serrant les omoplates 2 secondes.", "Lie face down, arms in a Y, thumbs up. Lift the arms and squeeze the shoulder blades for 2 seconds."], dose: "3 × 10–12" },
      { name: ["Tirage à l'élastique", "Band pulldown"], how: ["Élastique fixé en haut d'une porte bien fermée. Tirez les coudes vers les côtes.", "Band fixed at the top of a firmly closed door. Pull the elbows towards the ribs."], dose: "3 × 12–15" },
    ],
    gym: [
      { name: ["Traction ou tirage vertical", "Pull-up or lat pulldown"], how: ["Mains plus larges que les épaules. Amenez la poitrine vers la barre (ou la barre vers la poitrine), sans élan.", "Hands wider than the shoulders. Bring the chest to the bar (or the bar to the chest) without swinging."], dose: "3 × 6–12" },
      { name: ["Rowing assis à la poulie", "Seated cable row"], how: ["Dos droit, tirez la poignée vers le nombril et serrez les omoplates.", "Back straight, pull the handle to the navel and squeeze the shoulder blades."], dose: "3 × 8–12" },
      { name: ["Haussement d'épaules", "Dumbbell shrug"], how: ["Haltères le long du corps. Montez les épaules vers les oreilles, tenez 1 seconde.", "Dumbbells at your sides. Lift the shoulders towards the ears and hold 1 second."], dose: "3 × 12–15" },
    ],
    videos: [
      { id: "I5LdBTIe4lE", title: "Anatomie et Entraînement du DOS et des TRAPEZES : Une approche fonctionnelle de la musculation", channel: "Olymp'Fit" },
      { id: "rsCvwa-CmFM", title: "Muscler Le Milieu Du Dos - Trapèze Inférieur et Grands Dorsaux - Port De Charges (PRAP) - Session 7", channel: "Olivier Girard - the Posture Guy" },
    ],
    references: ["spLatissimus", "spTrapezius", "spRhomboid"],
  },
  {
    id: "lowerBack", label: ["Bas du dos et érecteurs du rachis", "Lower back and spine"], view: "back", lead: "longissimus thoracis",
    muscles: /multifidus|iliocostalis|longissimus|spinalis|rotator|interspinal|lumbar intertransvers|quadratus lumborum/i,
    role: ["Redressent la colonne, la tiennent droite et freinent le buste quand on se penche.", "Straighten the spine, hold it upright and control the trunk as you bend forward."],
    injuries: ["Lombalgie commune, lumbago, contracture.", "Common low back pain, acute lumbago, muscle spasm."],
    care: ["Rester actif aide le plus souvent. Pliez les hanches et les genoux pour porter. Consultez en urgence en cas de perte de force dans une jambe, d'engourdissement de l'entrejambe ou de trouble pour uriner.", "Staying active usually helps. Bend hips and knees to lift. Seek urgent care for leg weakness, numbness around the groin or trouble passing urine."],
    home: [
      { name: ["Chien d'arrêt", "Bird dog"], how: ["À quatre pattes, tendez un bras et la jambe opposée sans creuser le dos. Tenez 5 secondes.", "On hands and knees, reach one arm and the opposite leg without arching. Hold 5 seconds."], dose: "3 × 8", perSide: true },
      { name: ["Pont fessier", "Glute bridge"], how: ["Sur le dos, genoux pliés. Montez le bassin jusqu'à aligner épaules, hanches et genoux.", "On your back, knees bent. Lift the hips until shoulders, hips and knees line up."], dose: "3 × 12" },
      { name: ["Planche latérale", "Side plank"], how: ["Sur l'avant-bras, corps aligné, hanches hautes. Plus facile : genoux au sol. Cible le carré des lombes.", "On your forearm, body in line, hips high. Easier: knees down. Targets quadratus lumborum."], dose: "3 × 20–30 s", perSide: true },
    ],
    gym: [
      { name: ["Extension au banc à lombaires", "Back extension"], how: ["Penchez-vous depuis les hanches, puis remontez jusqu'à l'alignement, sans aller plus loin.", "Bend from the hips, then come up until your body is in line, no further."], dose: "3 × 10–15" },
      { name: ["Soulevé de terre", "Deadlift"], how: ["Barre près des tibias, dos plat. Poussez le sol et tendez les hanches. Commencez léger et faites vérifier votre technique.", "Bar close to the shins, back flat. Push the floor and extend the hips. Start light and have your technique checked."], dose: "3 × 5–8" },
    ],
    videos: [
      { id: "qIla6tYHHv8", title: "Lombalgie : 8 exercices Kiné", channel: "Alexandre Auffret - Tout pour ma Santé" },
      { id: "iGO4c5g2GNc", title: "Les 8 exercices pour muscler ses lombaires pour ne plus avoir mal au dos. Stop aux sciatiques", channel: "Santé-vidéo.com" },
    ],
    references: ["spBackMuscles", "spQuadratusLumborum"],
  },
  {
    id: "abs", label: ["Abdominaux et obliques", "Abs and obliques"], view: "front", lead: "rectus abdominis",
    muscles: /rectus abdominis|linea alba|(ex|in)ternal oblique|transversus abdominis|pyramidalis/i,
    role: ["Fléchissent et tournent le buste, protègent les organes et soutiennent la colonne en augmentant la pression abdominale.", "Bend and rotate the trunk, protect the organs and support the spine by raising abdominal pressure."],
    injuries: ["Élongation, hernie de la paroi, écartement des grands droits (diastasis) après une grossesse.", "Strain, abdominal wall hernia, separation of the rectus muscles (diastasis) after pregnancy."],
    care: ["Expirez pendant l'effort, sans bloquer la respiration. Après un accouchement, faites d'abord vérifier le périnée et la paroi abdominale.", "Breathe out on the effort and do not hold your breath. After giving birth, have the pelvic floor and abdominal wall checked first."],
    home: [
      { name: ["Planche", "Plank"], how: ["Sur les avant-bras et les pieds, corps aligné, ventre et fessiers serrés.", "On forearms and toes, body in line, belly and glutes tight."], dose: "3 × 20–45 s" },
      { name: ["Insecte mort", "Dead bug"], how: ["Sur le dos, bras et genoux levés. Descendez un bras et la jambe opposée sans décoller le bas du dos.", "On your back, arms and knees up. Lower one arm and the opposite leg while the lower back stays down."], dose: "3 × 8–10", perSide: true },
      { name: ["Relevé de buste en rotation", "Bicycle crunch"], how: ["Sur le dos, amenez lentement le coude vers le genou opposé. Cible les obliques.", "On your back, slowly bring the elbow towards the opposite knee. Targets the obliques."], dose: "3 × 10–15", perSide: true },
    ],
    gym: [
      { name: ["Crunch à la poulie", "Cable crunch"], how: ["À genoux face à la poulie haute. Enroulez le buste vers le sol, hanches immobiles.", "Kneel facing the high pulley. Curl the trunk down while the hips stay still."], dose: "3 × 10–15" },
      { name: ["Relevé de jambes suspendu", "Hanging leg raise"], how: ["Suspendu à la barre, montez les genoux vers la poitrine sans vous balancer.", "Hang from the bar and lift the knees to the chest without swinging."], dose: "3 × 8–12" },
      { name: ["Anti-rotation à la poulie", "Pallof press"], how: ["De profil par rapport à la poulie, tendez les bras devant vous et résistez à la rotation.", "Side-on to the pulley, press the arms straight out and resist being turned."], dose: "3 × 10", perSide: true },
    ],
    videos: [
      { id: "i4qU8Sgtjmg", title: "7 EXERCICES DE GAINAGE, ( à la maison )", channel: "Emmanuel Lejeune (Emmanuel Lejeune)" },
      { id: "dY2d2ulSxzE", title: "Les Meilleurs Exercices Abdominaux (Obliques)", channel: "Myprotein France" },
    ],
    references: ["spAbdominalWall"],
  },
  {
    id: "biceps", label: ["Biceps et brachial", "Biceps"], view: "front", lead: "Long head of left biceps brachii",
    muscles: /biceps brachii|^brachialis/i,
    role: ["Plient le coude. Le biceps tourne aussi la paume vers le haut.", "Bend the elbow. The biceps also turns the palm up."],
    injuries: ["Tendinopathie du chef long, rupture d'un tendon du biceps (parfois avec une « boule » au bras).", "Long head tendinopathy, biceps tendon rupture (sometimes with a bulge in the arm)."],
    care: ["Pas d'élan avec le dos. Tendez le bras en contrôlant. Un claquement suivi d'un bleu ou d'une déformation demande une consultation rapide.", "Do not swing with your back. Straighten the arm with control. A pop followed by bruising or a changed shape needs a prompt check."],
    home: [
      { name: ["Flexion avec un sac", "Bag curl"], how: ["Coude près du corps, montez le sac vers l'épaule, redescendez en 3 secondes.", "Elbow by your side, curl the bag to the shoulder and take 3 seconds to lower it."], dose: "3 × 10–15", perSide: true },
      { name: ["Flexion à l'élastique", "Band curl"], how: ["Pieds sur l'élastique, paumes vers l'avant. Pliez les coudes sans les avancer.", "Stand on the band, palms forward. Bend the elbows without moving them forward."], dose: "3 × 12–15" },
      { name: ["Flexion isométrique à la serviette", "Towel isometric curl"], how: ["Serviette passée sous une cuisse, tirez vers le haut coudes à 90° et tenez.", "Loop a towel under one thigh, pull up with elbows at 90° and hold."], dose: "3 × 20 s", perSide: true },
    ],
    gym: [
      { name: ["Curl à la barre", "Barbell curl"], how: ["Debout, coudes fixes. Montez la barre sans balancer le buste.", "Stand with elbows still. Curl the bar without swinging the trunk."], dose: "3 × 8–12" },
      { name: ["Curl marteau", "Hammer curl"], how: ["Haltères paumes face à face. Le brachial et le brachio-radial travaillent davantage.", "Dumbbells with palms facing each other. Brachialis and brachioradialis work more."], dose: "3 × 10–12" },
      { name: ["Curl au pupitre", "Preacher curl"], how: ["Bras posés sur le pupitre. Descendez sans tendre brusquement le coude.", "Arms on the pad. Lower without snapping the elbow straight."], dose: "3 × 10–12" },
    ],
    videos: [
      { id: "7i3PyWUQxIk", title: "Des biceps forts en 6 minutes: pour débutant (et non-athlète)", channel: "Denis Fortier" },
      { id: "0WKzm3Jn61k", title: "Les 4 MEILLEURS exercices pour des BICEPS musclés", channel: "Antho Weiss" },
    ],
    references: ["spBiceps", "spBicepsRupture"],
  },
  {
    id: "triceps", label: ["Triceps", "Triceps"], view: "back", lead: "Long head of left triceps brachii",
    muscles: /triceps brachii|anconeus/i,
    role: ["Tendent le coude : pousser, se relever d'une chaise, lancer.", "Straighten the elbow: pushing, getting up from a chair, throwing."],
    injuries: ["Tendinopathie à la pointe du coude, plus rarement rupture du tendon.", "Tendinopathy at the tip of the elbow; more rarely, tendon rupture."],
    care: ["Gardez les coudes stables et évitez les amplitudes qui tirent sur l'épaule dans les dips.", "Keep the elbows steady, and in dips avoid depths that strain the shoulder."],
    home: [
      { name: ["Pompes mains rapprochées", "Close-grip push-up"], how: ["Mains sous la poitrine, coudes le long du corps. Sur les genoux si besoin.", "Hands under the chest, elbows along the body. On the knees if needed."], dose: "3 × 6–12" },
      { name: ["Dips sur une chaise", "Chair dip"], how: ["Mains sur une chaise calée contre un mur. Pliez les coudes à 90° au plus, puis poussez.", "Hands on a chair set against a wall. Bend the elbows to 90° at most, then push."], dose: "3 × 8–12" },
      { name: ["Extension au-dessus de la tête", "Overhead extension"], how: ["Sac ou bouteille tenu à deux mains derrière la tête. Tendez les coudes vers le haut.", "Hold a bag or bottle with both hands behind your head. Straighten the elbows upwards."], dose: "3 × 10–15" },
    ],
    gym: [
      { name: ["Extension à la poulie haute", "Cable pushdown"], how: ["Coudes collés au corps. Tendez les bras vers le bas, remontez lentement.", "Elbows tucked in. Push down until the arms are straight, then return slowly."], dose: "3 × 10–15" },
      { name: ["Barre au front", "Skull crusher"], how: ["Allongé, bras à la verticale. Pliez les coudes vers le front, puis tendez.", "Lying down, upper arms vertical. Bend the elbows towards the forehead, then extend."], dose: "3 × 8–12" },
      { name: ["Développé couché prise serrée", "Close-grip bench press"], how: ["Mains à largeur d'épaules, coudes près du buste.", "Hands shoulder-width apart, elbows close to the trunk."], dose: "3 × 8–12" },
    ],
    videos: [
      { id: "5dRQdzcWGYo", title: "Comment bien travailler les Triceps", channel: "luc DEVAUX" },
      { id: "oSY8fF2njCc", title: "Exercices pour les triceps, pour débutants (11 minutes)", channel: "Denis Fortier" },
    ],
    references: ["spTriceps"],
  },
  {
    id: "forearms", label: ["Avant-bras", "Forearms"], view: "front", lead: "brachioradialis",
    muscles: /carpi|brachioradialis|pronator|supinator|palmaris|extensor (digitorum$|digiti|indicis|pollicis)|flexor digitorum (profundus|superficialis)|pollicis longus/i,
    role: ["Bougent le poignet et les doigts, ferment la main et tournent la paume.", "Move the wrist and fingers, close the hand and turn the palm."],
    injuries: ["Épicondylite (tennis elbow, coude externe), épitrochléite (golf elbow, coude interne), tendinite du poignet.", "Tennis elbow (outer elbow), golfer's elbow (inner elbow), wrist tendinopathy."],
    care: ["Augmentez la charge peu à peu, variez les prises et faites des pauses au clavier.", "Increase the load gradually, vary your grip and take breaks from the keyboard."],
    home: [
      { name: ["Flexion du poignet", "Wrist curl"], how: ["Avant-bras posé sur la table, paume vers le haut, bouteille en main. Montez puis descendez lentement.", "Forearm on the table, palm up, bottle in hand. Lift, then lower slowly."], dose: "3 × 15", perSide: true },
      { name: ["Extension du poignet", "Reverse wrist curl"], how: ["Même position, paume vers le bas. Montez le dos de la main, descendez en 3 secondes.", "Same position, palm down. Lift the back of the hand and lower in 3 seconds."], dose: "3 × 15", perSide: true },
      { name: ["Essorer une serviette", "Towel wring"], how: ["Tordez une serviette le plus fort possible dans un sens, puis dans l'autre.", "Twist a towel as hard as you can one way, then the other."], dose: "3 × 30 s" },
    ],
    gym: [
      { name: ["Marche du fermier", "Farmer's walk"], how: ["Un haltère lourd dans chaque main, marchez droit, épaules basses.", "A heavy dumbbell in each hand, walk tall with the shoulders down."], dose: "3 × 30–40 s" },
      { name: ["Curl prise inversée", "Reverse curl"], how: ["Barre tenue paumes vers le bas. Pliez les coudes, poignets droits.", "Hold the bar palms down. Bend the elbows with straight wrists."], dose: "3 × 10–12" },
    ],
    videos: [
      { id: "8oD-J128WWk", title: "9 exercices pour muscler ses avant-bras chez soi", channel: "Cédric - Musculation Chez Soi" },
      { id: "BJCJTnlWbKc", title: "8 exercices musculation avant-bras avec haltères et barre", channel: "Cédric - Musculation Chez Soi" },
    ],
    references: ["spForearm"],
  },
  {
    id: "hand", label: ["Main et pouce", "Hand and thumb"], view: "front", lead: "opponens pollicis",
    muscles: /of hand|pollicis|palmar aponeurosis/i,
    role: ["Écartent, rapprochent et opposent les doigts : écrire, pincer, tenir un objet.", "Spread, close and oppose the fingers: writing, pinching, holding things."],
    injuries: ["Fatigue par gestes répétés, faiblesse liée au syndrome du canal carpien, arthrose du pouce.", "Repetitive strain, weakness from carpal tunnel syndrome, thumb osteoarthritis."],
    care: ["Faites varier les gestes. Des fourmillements la nuit ou des objets qui tombent des mains méritent une consultation.", "Vary your movements. Tingling at night or dropping things deserves a check."],
    home: [
      { name: ["Écarter les doigts avec un élastique", "Rubber band finger spread"], how: ["Élastique autour des doigts et du pouce. Ouvrez la main, refermez lentement.", "Rubber band around fingers and thumb. Open the hand, then close it slowly."], dose: "3 × 15", perSide: true },
      { name: ["Serrer une balle", "Ball squeeze"], how: ["Balle molle au creux de la main. Serrez 3 secondes, relâchez.", "Soft ball in the palm. Squeeze 3 seconds, release."], dose: "3 × 12", perSide: true },
      { name: ["Opposition du pouce", "Thumb opposition"], how: ["Touchez du pouce le bout de chaque doigt, en appuyant 2 secondes.", "Touch each fingertip with the thumb, pressing for 2 seconds."], dose: "3 × 5", perSide: true },
    ],
    gym: [
      { name: ["Pince sur disque", "Plate pinch"], how: ["Tenez un disque entre le pouce et les doigts, bras le long du corps. Attention aux pieds.", "Hold a plate between thumb and fingers, arm at your side. Mind your feet."], dose: "3 × 20 s", perSide: true },
    ],
    videos: [{ id: "XIoYd9xah9c", title: "RENFORCEZ vos MAINS : exercices guidés en temps réel !", channel: "Denis Fortier" }],
    references: ["spHand"],
  },
  {
    id: "pelvicFloor", label: ["Plancher pelvien (périnée)", "Pelvic floor"], view: "front", lead: "pubococcygeus",
    muscles: /coccygeus|levator ani|puborectalis|anal sphincter/i,
    role: ["Hamac musculaire qui soutient la vessie, le rectum et, chez la femme, l'utérus. Il assure la continence.", "A muscular hammock that supports the bladder, the rectum and, in women, the uterus. It keeps you continent."],
    injuries: ["Fuites urinaires, descente d'organe, douleurs pelviennes ; plus fréquentes après un accouchement ou, chez l'homme, une chirurgie de la prostate.", "Urine leakage, prolapse, pelvic pain; more common after childbirth or, in men, prostate surgery."],
    care: ["Apprenez à relâcher autant qu'à contracter. Les fuites ne sont pas une fatalité : une sage-femme ou un kinésithérapeute spécialisé peut vous guider.", "Learn to relax as much as to contract. Leaks are not something to just live with: a midwife or specialised physiotherapist can guide you."],
    home: [
      { name: ["Contractions lentes (Kegel)", "Slow contractions (Kegel)"], how: ["Contractez comme pour retenir un gaz et l'urine, 5 secondes, puis relâchez 10 secondes. Respirez normalement.", "Squeeze as if holding in gas and urine for 5 seconds, then relax for 10. Breathe normally."], dose: "3 × 10" },
      { name: ["Contractions rapides", "Quick contractions"], how: ["Contractez fort 1 seconde, relâchez complètement 2 secondes.", "Squeeze firmly for 1 second, relax fully for 2 seconds."], dose: "3 × 10" },
      { name: ["Pont avec contraction", "Bridge with squeeze"], how: ["Contractez le périnée, montez le bassin en expirant, redescendez et relâchez.", "Squeeze the pelvic floor, lift the hips as you breathe out, lower and relax."], dose: "3 × 10" },
    ],
    gym: [],
    videos: [
      { id: "O5vRDWxd00E", title: "Exercices de Kegel : Renforcez votre plancher pelvien facilement", channel: "Ottawa Public Health - Santé publique Ottawa" },
      { id: "tK1FJIORdoM", title: "Exercices de KEGEL : Renforcer le périnée avec Julie, kinésithérapeute spécialisée", channel: "FAP ACADÉMIE" },
    ],
    references: ["spPelvicFloor", "spPelvicFloorDysfunction"],
  },
  {
    id: "hipFlexors", label: ["Fléchisseurs de hanche (psoas-iliaque)", "Hip flexors"], view: "front", lead: "psoas major",
    muscles: /psoas|iliacus|sartorius/i,
    role: ["Lèvent la cuisse vers le ventre : marcher, courir, monter un escalier.", "Lift the thigh towards the belly: walking, running, climbing stairs."],
    injuries: ["Raideur liée à la position assise, tendinopathie du psoas, douleur dans l'aine.", "Stiffness from sitting, psoas tendinopathy, groin pain."],
    care: ["Alternez renforcement et étirement doux. Levez-vous régulièrement si vous êtes longtemps assis.", "Mix strengthening with gentle stretching. Stand up regularly if you sit for long periods."],
    home: [
      { name: ["Montée de genou debout", "Standing knee raise"], how: ["Une main au mur, montez le genou à hauteur de hanche. Tenez 3 secondes sans pencher le buste.", "One hand on the wall, raise the knee to hip height. Hold 3 seconds without leaning."], dose: "3 × 10–12", perSide: true },
      { name: ["Montée de jambe tendue", "Straight-leg raise"], how: ["Sur le dos, une jambe pliée. Montez l'autre, tendue, jusqu'à la hauteur du genou.", "On your back with one knee bent. Raise the other leg, straight, to knee height."], dose: "3 × 10", perSide: true },
      { name: ["Étirement en fente", "Half-kneeling stretch"], how: ["Un genou au sol, bassin rétroversé. Avancez doucement jusqu'à sentir l'avant de la hanche.", "One knee down, pelvis tucked. Shift forward gently until you feel the front of the hip."], dose: "2 × 30 s", perSide: true },
    ],
    gym: [
      { name: ["Flexion de hanche à la poulie", "Cable hip flexion"], how: ["Sangle à la cheville, dos à la poulie. Montez le genou, revenez lentement.", "Ankle strap on, back to the pulley. Drive the knee up and return slowly."], dose: "3 × 10–12", perSide: true },
      { name: ["Relevé de genoux à la chaise romaine", "Captain's chair knee raise"], how: ["Avant-bras sur les appuis. Montez les genoux sans élan.", "Forearms on the pads. Lift the knees without swinging."], dose: "3 × 10–12" },
    ],
    videos: [
      { id: "hVQrRljdGvA", title: "Renforcement du muscle à l'avant de la hanche", channel: "CHU de Québec-Université Laval" },
      { id: "gQFaJ09Y3tk", title: "Travail des fléchisseurs de hanche", channel: "Kiné Prado Périer" },
    ],
    references: ["spIliopsoas", "spPsoas"],
  },
  {
    id: "glutes", label: ["Fessiers et rotateurs de hanche", "Glutes"], view: "back", lead: "gluteus maximus",
    muscles: /gluteus|piriformis|gemellus|obturator|quadratus femoris|tensor fasciae|fascia lata|iliotibial/i,
    role: ["Poussent la cuisse vers l'arrière et sur le côté. Le moyen fessier garde le bassin horizontal à chaque pas.", "Drive the thigh back and out to the side. Gluteus medius keeps the pelvis level at every step."],
    injuries: ["Tendinopathie du moyen fessier (douleur sur le côté de la hanche), syndrome du piriforme.", "Gluteus medius tendinopathy (pain at the side of the hip), piriformis syndrome."],
    care: ["Contrôlez l'alignement hanche, genou, pied. Des fessiers solides aident aussi à protéger le genou et le dos.", "Watch your hip, knee and foot alignment. Strong glutes also help protect the knees and back."],
    home: [
      { name: ["Pont sur une jambe", "Single-leg bridge"], how: ["Sur le dos, un pied au sol, l'autre jambe tendue. Montez le bassin sans le laisser basculer.", "On your back, one foot down, the other leg straight. Lift the hips without letting them tip."], dose: "3 × 8–12", perSide: true },
      { name: ["Coquille", "Clamshell"], how: ["Sur le côté, genoux pliés, pieds joints. Ouvrez le genou du dessus sans reculer le bassin.", "On your side, knees bent, feet together. Open the top knee without rolling the pelvis back."], dose: "3 × 15", perSide: true },
      { name: ["Fente arrière", "Reverse lunge"], how: ["Grand pas en arrière, descendez, poussez dans le talon avant pour revenir.", "Take a long step back, lower, then push through the front heel to return."], dose: "3 × 10", perSide: true },
    ],
    gym: [
      { name: ["Poussée de hanche à la barre", "Barbell hip thrust"], how: ["Haut du dos sur le banc, barre sur les hanches avec un coussin. Montez jusqu'à l'horizontale.", "Upper back on the bench, padded bar on the hips. Lift until the trunk is level."], dose: "3 × 8–12" },
      { name: ["Abduction à la machine", "Hip abduction machine"], how: ["Écartez les genoux sans élan, tenez 1 seconde, revenez lentement.", "Push the knees apart without swinging, hold 1 second, return slowly."], dose: "3 × 12–15" },
      { name: ["Soulevé de terre roumain", "Romanian deadlift"], how: ["Genoux souples, reculez les hanches, dos plat, puis redressez-vous.", "Knees soft, push the hips back with a flat back, then stand up."], dose: "3 × 8–10" },
    ],
    videos: [
      { id: "B9fzxq_hYG0", title: "Renforcement musculaire - Moyen fessier (20 min)", channel: "PhysiApa" },
      { id: "rWodLqkqK0k", title: "3 exercices pour muscler les fessiers", channel: "MOVE50PLUS" },
    ],
    references: ["spGluteusMaximus", "spGluteusMedius"],
  },
  {
    id: "quadriceps", label: ["Quadriceps", "Quadriceps"], view: "front", lead: "rectus femoris",
    muscles: /rectus femoris|vastus/i,
    role: ["Tendent le genou : se lever, monter, sauter, freiner en descente.", "Straighten the knee: standing up, climbing, jumping, braking downhill."],
    injuries: ["Contusion (béquille), élongation du droit fémoral, douleur autour de la rotule.", "Thigh bruise (charley horse), rectus femoris strain, pain around the kneecap."],
    care: ["Gardez le genou dans l'axe du pied. Augmentez la profondeur seulement si c'est indolore.", "Keep the knee in line with the foot. Go deeper only if it is pain-free."],
    home: [
      { name: ["Squat", "Squat"], how: ["Pieds à largeur d'épaules. Descendez comme pour vous asseoir, poids sur tout le pied, puis remontez.", "Feet shoulder-width apart. Sit down and back with weight on the whole foot, then stand."], dose: "3 × 12–15" },
      { name: ["Chaise contre le mur", "Wall sit"], how: ["Dos au mur, cuisses proches de l'horizontale. Tenez en respirant.", "Back against the wall, thighs close to level. Hold and keep breathing."], dose: "3 × 30–45 s" },
      { name: ["Montée sur une marche", "Step-up"], how: ["Un pied entier sur une marche solide. Montez sans pousser avec l'autre jambe.", "Whole foot on a solid step. Step up without pushing off the other leg."], dose: "3 × 10–12", perSide: true },
    ],
    gym: [
      { name: ["Squat à la barre", "Barbell squat"], how: ["Barre sur le haut du dos, abdominaux serrés. Descendez en contrôlant, barres de sécurité en place.", "Bar on the upper back, abs braced. Lower with control, with safety bars set."], dose: "3 × 6–10" },
      { name: ["Presse à cuisses", "Leg press"], how: ["Pieds au milieu du plateau. Descendez sans décoller le bassin, ne verrouillez pas les genoux.", "Feet mid-platform. Lower without the pelvis lifting, and do not lock the knees."], dose: "3 × 10–12" },
      { name: ["Extension de jambes", "Leg extension"], how: ["Tendez les genoux, tenez 1 seconde, redescendez en 3 secondes.", "Straighten the knees, hold 1 second, lower in 3 seconds."], dose: "3 × 12–15" },
    ],
    videos: [
      { id: "KySeEJfm6qA", title: "RENFORCEMENT DES QUADRICEPS : 5 EXERCICES AU POIDS DE CORPS", channel: "Nicolas Bouron - Le Coaching Du Coureur" },
      { id: "GSfagcpNvvU", title: "Renforcer les quadriceps en douceur pour mieux se relever (vidéo 2, niveau 1)", channel: "Denis Fortier" },
    ],
    references: ["spQuadriceps"],
  },
  {
    id: "hamstrings", label: ["Ischio-jambiers", "Hamstrings"], view: "back", lead: "Long head of left biceps femoris",
    muscles: /biceps femoris|semitendinosus|semimembranosus|popliteus/i,
    role: ["Plient le genou, tirent la cuisse vers l'arrière et freinent la jambe pendant la course.", "Bend the knee, pull the thigh back and brake the leg when running."],
    injuries: ["Claquage au sprint, avec un risque élevé de récidive ; tendinopathie sous la fesse.", "Sprint strain, with a high risk of recurrence; tendinopathy below the buttock."],
    care: ["Échauffement progressif avant de sprinter. Le travail en freinage (excentrique) aide à prévenir les blessures. Ne reprenez la vitesse que sans douleur.", "Warm up gradually before sprinting. Braking (eccentric) work helps prevent injury. Return to speed only when pain-free."],
    home: [
      { name: ["Flexion nordique assistée", "Assisted Nordic curl"], how: ["À genoux, chevilles bloquées. Penchez-vous en avant le plus lentement possible, rattrapez-vous avec les mains.", "Kneel with the ankles held. Lean forward as slowly as you can and catch yourself with your hands."], dose: "3 × 4–6" },
      { name: ["Glissé de talons", "Heel slide curl"], how: ["Sur le dos, talons sur une serviette, bassin levé. Éloignez puis ramenez les talons.", "On your back, heels on a towel, hips up. Slide the heels away and back."], dose: "3 × 8–10" },
      { name: ["Bonjour sans charge", "Bodyweight good morning"], how: ["Mains sur les hanches, reculez les fesses, dos plat, genoux souples, puis redressez-vous.", "Hands on hips, push the hips back with a flat back and soft knees, then stand."], dose: "3 × 12" },
    ],
    gym: [
      { name: ["Leg curl", "Leg curl"], how: ["Pliez les genoux sans décoller le bassin, revenez en 3 secondes.", "Bend the knees with the hips down and take 3 seconds to return."], dose: "3 × 10–12" },
      { name: ["Soulevé de terre roumain", "Romanian deadlift"], how: ["Barre près des cuisses, reculez les hanches jusqu'à sentir l'étirement, dos plat.", "Bar close to the thighs, push the hips back until you feel a stretch, back flat."], dose: "3 × 8–10" },
    ],
    videos: [
      { id: "RsuyUVO9nqo", title: "Renforcez l’arrière des cuisses : des exercices pour tous !  (vidéo 3, niveau 2)", channel: "Denis Fortier" },
      { id: "-ll79FnwERA", title: "Renforcement musculaire des ischiojambiers poids de corps 1e partie", channel: "Roland Lehmann (Kinésithérapeute)" },
    ],
    references: ["spHamstring", "spHamstringInjury"],
  },
  {
    id: "adductors", label: ["Adducteurs", "Adductors"], view: "front", lead: "adductor longus",
    muscles: /adductor (brevis|longus|magnus|minimus)|pectineus|gracilis/i,
    role: ["Ramènent les cuisses l'une vers l'autre et stabilisent le bassin dans les changements de direction.", "Pull the thighs together and steady the pelvis when changing direction."],
    injuries: ["Élongation, pubalgie, surtout au football et au hockey.", "Strain, groin pain, mostly in football and hockey."],
    care: ["Renforcez-les avant la saison sportive et échauffez les déplacements latéraux.", "Strengthen them before the sports season and warm up your sideways movements."],
    home: [
      { name: ["Serrer un coussin", "Pillow squeeze"], how: ["Sur le dos, genoux pliés, coussin entre les genoux. Serrez 5 secondes.", "On your back, knees bent, pillow between them. Squeeze for 5 seconds."], dose: "3 × 10" },
      { name: ["Levée de la jambe du dessous", "Side-lying leg lift"], how: ["Sur le côté, jambe du dessus croisée devant. Levez la jambe du dessous, tendue.", "On your side with the top leg crossed in front. Lift the bottom leg, straight."], dose: "3 × 12", perSide: true },
      { name: ["Fente latérale", "Side lunge"], how: ["Grand pas sur le côté, pliez ce genou, gardez l'autre jambe tendue, puis revenez.", "Take a wide step to the side, bend that knee, keep the other leg straight, then return."], dose: "3 × 8–10", perSide: true },
    ],
    gym: [
      { name: ["Adduction à la machine", "Hip adduction machine"], how: ["Rapprochez les genoux en contrôlant, ouvrez lentement sans forcer l'amplitude.", "Bring the knees together with control and open slowly without forcing the range."], dose: "3 × 12–15" },
      { name: ["Squat jambes écartées", "Sumo squat"], how: ["Pieds larges, pointes ouvertes, haltère entre les jambes. Descendez genoux dans l'axe des pieds.", "Wide stance, toes out, dumbbell between the legs. Lower with the knees over the feet."], dose: "3 × 10–12" },
    ],
    videos: [
      { id: "kDnHNTuEqeg", title: "Comment renforcer ses adducteurs sans matériel ?", channel: "A VOS MARC" },
      { id: "5WPfNPaKBDA", title: "Muscler ses adducteurs : les exercices", channel: "Minute Forme" },
    ],
    references: ["spAdductorMagnus", "spAdductorStrain"],
  },
  {
    id: "shin", label: ["Avant de la jambe (tibial antérieur)", "Shin"], view: "front", lead: "tibialis anterior",
    muscles: /tibialis anterior|extensor (digitorum|hallucis) longus|fibularis tertius/i,
    role: ["Relèvent le pied et les orteils pour qu'ils n'accrochent pas le sol à la marche.", "Lift the foot and toes so they clear the ground when walking."],
    injuries: ["Périostite tibiale chez le coureur, syndrome de loge ; pied tombant si le nerf est atteint.", "Shin splints in runners, compartment syndrome; foot drop if the nerve is damaged."],
    care: ["Augmentez le volume de course progressivement. Une jambe dure et très douloureuse, ou un pied qui ne se relève plus, est une urgence.", "Increase running volume gradually. A hard, very painful leg, or a foot you can no longer lift, is an emergency."],
    home: [
      { name: ["Relever les pointes, dos au mur", "Wall toe raise"], how: ["Dos au mur, pieds avancés de 30 cm, jambes tendues. Levez les pointes de pieds, redescendez lentement.", "Back to the wall, feet 30 cm forward, legs straight. Lift the toes and lower slowly."], dose: "3 × 15" },
      { name: ["Marche sur les talons", "Heel walk"], how: ["Marchez sur les talons, pointes hautes, buste droit.", "Walk on your heels with the toes up and the trunk tall."], dose: "3 × 30 s" },
    ],
    gym: [
      { name: ["Flexion du pied à l'élastique ou à la poulie", "Banded or cable foot raise"], how: ["Assis, résistance autour de l'avant-pied. Ramenez le pied vers vous, relâchez en 3 secondes.", "Sit with the resistance around the forefoot. Pull the foot towards you and release in 3 seconds."], dose: "3 × 12–15", perSide: true },
    ],
    videos: [
      { id: "tD2NNOfonso", title: "Tibial antérieur", channel: "Kiné Prado Périer" },
      { id: "wpkEzdhe5Z0", title: "iMpuls: renforcer la musculature avant du tibia avec une bande élastique", channel: "iMpuls FR" },
    ],
    references: ["spTibialisAnterior"],
  },
  {
    id: "calves", label: ["Mollets et fibulaires", "Calves"], view: "back", lead: "Medial head of left gastrocnemius",
    muscles: /gastrocnemius|soleus|^plantaris|calcaneal|tibialis posterior|fibularis|flexor (digitorum|hallucis) longus/i,
    role: ["Poussent le pied vers le bas : marcher, courir, sauter. Les fibulaires stabilisent la cheville. En se contractant, le mollet aide le sang à remonter vers le cœur.", "Push the foot down: walking, running, jumping. The fibularis muscles steady the ankle. As it contracts, the calf helps blood return to the heart."],
    injuries: ["Claquage du mollet, tendinopathie ou rupture du tendon d'Achille, crampes, entorse de cheville.", "Calf strain, Achilles tendinopathy or rupture, cramps, ankle sprain."],
    care: ["Descendez lentement : le travail excentrique renforce le tendon. Un mollet gonflé, chaud et douloureux sans choc peut être une phlébite : consultez en urgence.", "Lower slowly: eccentric work strengthens the tendon. A swollen, warm, painful calf without an injury can be a blood clot: get urgent care."],
    home: [
      { name: ["Montée sur la pointe des pieds", "Calf raise"], how: ["Debout, main au mur. Montez le plus haut possible, tenez 1 seconde, descendez en 3 secondes.", "Stand with a hand on the wall. Rise as high as you can, hold 1 second, lower in 3 seconds."], dose: "3 × 15" },
      { name: ["Descente excentrique sur une marche", "Eccentric heel drop"], how: ["Avant-pied au bord d'une marche. Montez à deux pieds, descendez lentement sur un seul.", "Forefoot on the edge of a step. Rise on both feet and lower slowly on one."], dose: "3 × 10–15", perSide: true },
      { name: ["Mollets genoux pliés", "Bent-knee calf raise"], how: ["Même mouvement, genoux légèrement pliés. Cible le soléaire.", "Same movement with the knees slightly bent. Targets the soleus."], dose: "3 × 15" },
    ],
    gym: [
      { name: ["Mollets debout à la machine", "Standing calf raise machine"], how: ["Grande amplitude, pause en haut, descente lente.", "Full range, pause at the top, slow descent."], dose: "3 × 10–15" },
      { name: ["Mollets assis", "Seated calf raise"], how: ["Charge sur les genoux, montez les talons. Cible le soléaire.", "Load on the knees, lift the heels. Targets the soleus."], dose: "3 × 12–15" },
    ],
    videos: [
      { id: "9DSsDjKhqKg", title: "Le mollet : Exercices excentriques #20", channel: "Pierre Orban Kiné Sport" },
      { id: "jevKoGaDpLQ", title: "Extension Mollet : Execution, technique, conseils et progression", channel: "15-Minute Challenge" },
    ],
    references: ["spGastrocnemius", "spCalf", "spFibularis"],
  },
  {
    id: "foot", label: ["Pied et voûte plantaire", "Foot and arch"], view: "front", lead: "abductor hallucis",
    muscles: /of foot|hallucis|digitorum brevis|flexor accessorius|plantar aponeurosis/i,
    role: ["Soutiennent la voûte plantaire, amortissent et donnent l'appui final du pas.", "Support the arch, absorb shock and give the final push of each step."],
    injuries: ["Douleur sous le talon (fasciite plantaire), crampes, affaissement de la voûte.", "Heel pain (plantar fasciitis), cramps, flattened arch."],
    care: ["Changez de chaussures progressivement et variez les surfaces. En cas de diabète, inspectez vos pieds chaque jour et évitez de marcher pieds nus.", "Change footwear gradually and vary surfaces. If you have diabetes, check your feet daily and avoid walking barefoot."],
    home: [
      { name: ["Pied court", "Short foot"], how: ["Pied à plat, rapprochez la base des orteils du talon sans plier les orteils. Tenez 5 secondes.", "Foot flat, draw the ball of the foot towards the heel without curling the toes. Hold 5 seconds."], dose: "3 × 10", perSide: true },
      { name: ["Ramasser une serviette", "Towel scrunch"], how: ["Pied nu sur une serviette, tirez-la vers vous avec les orteils.", "Bare foot on a towel, pull it towards you with the toes."], dose: "3 × 10", perSide: true },
      { name: ["Équilibre sur un pied", "Single-leg balance"], how: ["Pieds nus près d'un mur, tenez sur un pied, voûte active.", "Barefoot near a wall, stand on one foot with the arch active."], dose: "3 × 30 s", perSide: true },
    ],
    gym: [],
    videos: [
      { id: "9z7siXm8Uy4", title: "Sur la pointe des pieds ... pour renforcer les pieds et les jambes.", channel: "Ecologie Globale" },
      { id: "m1lkcg8p-48", title: "Short Foot Exercise", channel: "Singapore General Hospital", language: "en" },
    ],
    references: ["spFoot", "spPlantarFasciitis"],
  },
  {
    id: "jaw", label: ["Mâchoire (mastication)", "Jaw (chewing)"], view: "front", lead: "temporalis",
    muscles: /masseter|temporalis|pterygoid/i,
    role: ["Ferment la mâchoire pour mordre et mâcher.", "Close the jaw to bite and chew."],
    injuries: ["Serrement des dents (bruxisme), douleurs et craquements de l'articulation de la mâchoire.", "Teeth clenching (bruxism), jaw joint pain and clicking."],
    care: ["Ces muscles ont plus souvent besoin de détente que de renforcement. Au repos, les dents ne se touchent pas. Une mâchoire bloquée ou une douleur durable se montre à un dentiste ou à un médecin.", "These muscles more often need relaxing than strengthening. At rest the teeth do not touch. See a dentist or doctor for a locked jaw or lasting pain."],
    home: [
      { name: ["Ouverture guidée", "Guided opening"], how: ["Langue au palais, ouvrez lentement la bouche bien droit, puis refermez.", "Tongue on the roof of the mouth, open slowly in a straight line, then close."], dose: "2 × 10" },
      { name: ["Auto-massage du masséter", "Masseter self-massage"], how: ["Bouche entrouverte, faites de petits cercles doux avec les doigts devant l'oreille et sur la joue.", "Mouth slightly open, make small gentle circles with your fingers in front of the ear and on the cheek."], dose: "2 × 60 s" },
    ],
    gym: [],
    videos: [{ id: "qzsaQ0DXJFs", title: "Mâchoire qui craque et se bloque : Exercices kiné", channel: "Benjamin Brochet" }],
    references: ["spMastication"],
  },
];

/** The training group of a muscle, from its English name. Undefined for muscles that are not trained, such as those of the eye. */
export const trainingGroupOf = (name: string) => {
  const plain = name.replace(/\b(left|right) /gi, "");
  return TRAINING_GROUPS.find((g) => g.muscles.test(plain[0].toUpperCase() + plain.slice(1)));
};
