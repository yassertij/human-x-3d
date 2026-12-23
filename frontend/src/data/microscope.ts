import type { Text } from "./training";

/**
 * Microscope drawings of small working units of organs: HuBMAP 2D FTU illustrations, CC BY 4.0.
 * `scripts/build-microscope.mjs` prepares the pictures and the outlines of the cells, in public/micro.
 * Texts were drafted with AI and have not been reviewed by a clinician; see docs/scientific-content.md.
 */
export interface Drawing {
  id: string;
  /** Subject of the organ profile that shows this drawing. */
  profile: string;
  label: Text;
  text: Text;
}

export const DRAWINGS: Drawing[] = [
  {
    id: "kidney-nephron", profile: "Kidneys", label: ["Le néphron", "The nephron"],
    text: [
      "Chaque rein contient environ un million de néphrons. Le sang est filtré dans le corpuscule, puis le tube reprend presque toute l'eau et les sels utiles. Le dessin raccourcit les longueurs ; les ronds sont des coupes de chaque partie du tube.",
      "Each kidney holds about a million nephrons. Blood is filtered in the corpuscle, then the tube takes back almost all the water and useful salts. Lengths are shortened in the drawing; the circles are cross-sections of each part of the tube.",
    ],
  },
  {
    id: "kidney-renal-corpuscle", profile: "Kidneys", label: ["Le filtre : corpuscule rénal", "The filter: renal corpuscle"],
    text: [
      "Le sang arrive par une petite artère, traverse un peloton de capillaires, le glomérule, et repart par une autre. L'eau et les petites molécules passent dans la capsule autour : c'est le début de l'urine.",
      "Blood arrives through one small artery, crosses a ball of capillaries, the glomerulus, and leaves through another. Water and small molecules pass into the capsule around it: this is where urine begins.",
    ],
  },
  {
    id: "kidney-descending-thin-loop-of-henle", profile: "Kidneys", label: ["Anse de Henle, branche descendante", "Loop of Henle, descending limb"],
    text: ["Coupe du tube qui descend dans la médulla, avec un vaisseau droit à côté. L'eau en sort et l'urine se concentre.", "Cross-section of the tube going down into the medulla, with a straight vessel beside it. Water leaves and the urine gets more concentrated."],
  },
  {
    id: "kidney-ascending-thin-loop-of-henle", profile: "Kidneys", label: ["Anse de Henle, branche ascendante fine", "Loop of Henle, thin ascending limb"],
    text: ["Coupe du début de la remontée. Le sel sort, l'eau reste : l'urine se dilue.", "Cross-section of the start of the way up. Salt leaves, water stays: the urine gets more dilute."],
  },
  {
    id: "kidney-thick-ascending-loop-of-henle", profile: "Kidneys", label: ["Anse de Henle, branche ascendante large", "Loop of Henle, thick ascending limb"],
    text: ["Coupe de la partie qui pompe activement le sel. C'est ici qu'agissent les diurétiques de l'anse.", "Cross-section of the part that actively pumps salt out. Loop diuretics act here."],
  },
  {
    id: "kidney-cortical-collecting-duct", profile: "Kidneys", label: ["Canal collecteur, dans le cortex", "Collecting duct, in the cortex"],
    text: ["Deux sortes de cellules se partagent le travail : les principales règlent l'eau et le sel, les intercalaires règlent l'acidité.", "Two kinds of cells share the work: principal cells set water and salt, intercalated cells set acidity."],
  },
  {
    id: "kidney-outer-medullary-collecting-duct", profile: "Kidneys", label: ["Canal collecteur, médulla externe", "Collecting duct, outer medulla"],
    text: ["Le même canal, plus profond dans le rein.", "The same duct, deeper in the kidney."],
  },
  {
    id: "kidney-inner-medullary-collecting-duct", profile: "Kidneys", label: ["Canal collecteur, médulla interne", "Collecting duct, inner medulla"],
    text: ["La fin du trajet. Presque toutes les cellules y sont du même type.", "The end of the way. Almost all of its cells are of the same type."],
  },
  {
    id: "lung-pulmonary-alveolus", profile: "Lungs", label: ["Une alvéole", "An alveolus"],
    text: [
      "Un des centaines de millions de petits sacs d'air du poumon. L'oxygène traverse sa paroi très fine pour rejoindre les capillaires, et le dioxyde de carbone fait le chemin inverse.",
      "One of the hundreds of millions of tiny air sacs of the lung. Oxygen crosses its very thin wall to reach the capillaries, and carbon dioxide goes the other way.",
    ],
  },
  {
    id: "lung-bronchial-submucosal-gland", profile: "Lungs", label: ["Une glande des bronches", "A gland of the bronchi"],
    text: ["Elle fabrique le mucus qui piège les poussières. Les cils du canal le poussent vers la surface.", "It makes the mucus that traps dust. The cilia of the duct push it to the surface."],
  },
  {
    id: "liver-liver-lobule", profile: "Liver", label: ["Le lobule du foie", "The liver lobule"],
    text: [
      "Deux agrandissements d'un même lobule. En haut, un espace porte, avec une artère, une veine et un canal biliaire. En bas, des rangées d'hépatocytes le long des capillaires du foie, les sinusoïdes.",
      "Two close-ups of the same lobule. Top: a portal space, with an artery, a vein and a bile duct. Bottom: rows of hepatocytes along the liver's capillaries, the sinusoids.",
    ],
  },
  {
    id: "small-intestine-villus", profile: "Small intestine", label: ["Une villosité", "A villus"],
    text: [
      "Des millions de replis comme celui-ci tapissent l'intestin grêle et agrandissent sa surface. Les nutriments traversent la couche de cellules du bord ; l'intérieur est rempli de cellules immunitaires.",
      "Millions of folds like this one line the small intestine and enlarge its surface. Nutrients cross the layer of cells on the edge; the inside is full of immune cells.",
    ],
  },
  {
    id: "large-intestine-crypt-lieberkuhn", profile: "Large intestine", label: ["Une crypte du côlon", "A crypt of the colon"],
    text: ["Un petit puits dans la paroi. Les cellules naissent au fond, montent et sont remplacées en quelques jours.", "A small pit in the wall. Cells are born at the bottom, move up and are replaced within days."],
  },
  {
    id: "pancreas-endocrine-pancreas", profile: "Pancreas", label: ["Un îlot de Langerhans", "An islet of Langerhans"],
    text: ["Un amas de cellules qui libèrent leurs hormones directement dans le sang, pour régler la glycémie.", "A cluster of cells that release their hormones straight into the blood, to control blood sugar."],
  },
  {
    id: "pancreas-exocrine-pancreas", profile: "Pancreas", label: ["Un acinus et ses canaux", "An acinus and its ducts"],
    text: ["Les enzymes digestives sont fabriquées en bas, dans l'acinus, puis suivent les canaux jusqu'au duodénum.", "Digestive enzymes are made at the bottom, in the acinus, then follow the ducts to the duodenum."],
  },
  {
    id: "mouth-parotid-gland", profile: "Salivary glands", label: ["Glande parotide", "Parotid gland"],
    text: ["Ses acinus font une salive très liquide, riche en enzymes.", "Its acini make very watery saliva, rich in enzymes."],
  },
  {
    id: "mouth-submandibular-gland", profile: "Salivary glands", label: ["Glande submandibulaire", "Submandibular gland"],
    text: ["Elle fait une salive mixte, à la fois liquide et un peu épaisse.", "It makes mixed saliva, watery and slightly thick."],
  },
  {
    id: "mouth-sublingual-gland", profile: "Salivary glands", label: ["Glande sublinguale", "Sublingual gland"],
    text: ["Sa salive contient surtout du mucus, qui lubrifie la bouche.", "Its saliva is mostly mucus, which lubricates the mouth."],
  },
  {
    id: "spleen-red-pulp", profile: "Spleen", label: ["La pulpe rouge", "The red pulp"],
    text: ["En haut, le filtre du sang, où sont recyclés les vieux globules rouges. En bas, la limite avec la pulpe blanche.", "Top: the blood filter, where old red blood cells are recycled. Bottom: the border with the white pulp."],
  },
  {
    id: "spleen-white-pulp", profile: "Spleen", label: ["La pulpe blanche", "The white pulp"],
    text: ["En haut, une petite artère entourée de lymphocytes T. En bas, un follicule, où les lymphocytes B apprennent à faire de meilleurs anticorps.", "Top: a small artery surrounded by T cells. Bottom: a follicle, where B cells learn to make better antibodies."],
  },
  {
    id: "thymus-thymus-lobule", profile: "Thymus", label: ["Le lobule du thymus", "The thymus lobule"],
    text: ["En haut, le cortex, où les jeunes lymphocytes T sont triés. En bas, la médulla, où ils finissent de mûrir.", "Top: the cortex, where young T cells are sorted. Bottom: the medulla, where they finish maturing."],
  },
  {
    id: "prostate-prostate-glandular-acinus", profile: "Prostate and seminal vesicles", label: ["Un acinus de la prostate", "An acinus of the prostate"],
    text: ["Coupe d'une des glandes de la prostate. Le liquide s'accumule au centre ; le muscle autour l'expulse.", "Cross-section of one of the prostate's glands. Fluid collects in the centre; the muscle around it squeezes it out."],
  },
  {
    id: "placenta-chorionic-terminal-villus", profile: "Uterus", label: ["Pendant la grossesse : une villosité du placenta", "During pregnancy: a villus of the placenta"],
    text: ["Le sang du fœtus circule à l'intérieur, celui de la mère à l'extérieur. Ils ne se mélangent pas : oxygène et nutriments traversent la paroi.", "The fetus's blood flows inside, the mother's outside. They do not mix: oxygen and nutrients cross the wall."],
  },
  {
    id: "skin-epidermal-ridge", profile: "Skin", label: ["L'épiderme", "The epidermis"],
    text: ["La couche de surface. Ses cellules naissent en bas, au contact de la membrane, puis montent et durcissent.", "The surface layer. Its cells are born at the bottom, on the membrane, then rise and harden."],
  },
  {
    id: "skin-dermal-papilla", profile: "Skin", label: ["Une papille du derme", "A papilla of the dermis"],
    text: ["Le derme pousse des doigts vers l'épiderme. Leurs capillaires le nourrissent, car il n'a pas de vaisseaux.", "The dermis pushes fingers up into the epidermis. Their capillaries feed it, because it has no vessels of its own."],
  },
  {
    id: "skin-hair-follicle", profile: "Skin", label: ["Un poil et sa racine", "A hair and its root"],
    text: ["Le poil pousse depuis le bulbe, en bas. À côté : la glande qui le graisse et le petit muscle qui le redresse.", "The hair grows from the bulb, at the bottom. Beside it: the gland that oils it and the small muscle that raises it."],
  },
];

/** Each type of cell in the drawings, by its name in the source: French and English name, then what it does. */
export const CELLS: Record<string, [name: Text, role: Text]> = {
  // Kidney
  "renal corpuscle": [["Corpuscule rénal", "Renal corpuscle"], ["Filtre le sang : c'est ici que l'urine commence.", "Filters the blood: urine begins here."]],
  "kidney afferent arteriole endothelial cell": [["Artériole afférente", "Afferent arteriole cell"], ["Tapisse la petite artère qui amène le sang au glomérule.", "Lines the small artery that brings blood to the glomerulus."]],
  "kidney efferent arteriole endothelial cell": [["Artériole efférente", "Efferent arteriole cell"], ["Tapisse la petite artère qui fait sortir le sang du glomérule.", "Lines the small artery that takes blood away from the glomerulus."]],
  "glomerular capillary endothelial cell": [["Cellule des capillaires du glomérule", "Glomerular capillary cell"], ["Ses nombreux pores laissent passer l'eau et les petites molécules, mais retiennent les cellules du sang.", "Its many pores let water and small molecules through, but hold back blood cells."]],
  podocyte: [["Podocyte", "Podocyte"], ["Entoure les capillaires avec ses prolongements. Les fentes entre eux retiennent les protéines.", "Wraps the capillaries with its foot processes. The slits between them hold back proteins."]],
  "glomerular mesangial cell": [["Cellule mésangiale", "Mesangial cell"], ["Soutient les capillaires, nettoie les débris et peut se contracter pour changer la surface de filtration.", "Supports the capillaries, clears debris and can contract to change the filtering surface."]],
  "parietal epithelial cell": [["Cellule pariétale", "Parietal cell"], ["Forme la paroi externe de la capsule, où l'urine primitive est recueillie.", "Forms the outer wall of the capsule, where the filtrate collects."]],
  "macula densa epithelial cell": [["Cellule de la macula densa", "Macula densa cell"], ["Mesure le sel dans le tube, puis règle la filtration et la libération de rénine.", "Senses the salt in the tube, then adjusts filtration and the release of renin."]],
  "juxtaglomerular granular cell; kidney granular cell": [["Cellule à rénine", "Renin cell (granular cell)"], ["Libère la rénine quand la pression ou le sel du sang baisse.", "Releases renin when blood pressure or salt falls."]],
  "epithelial cell of proximal tubule": [["Cellule du tube proximal", "Proximal tubule cell"], ["Reprend la plus grande partie de l'eau, du sodium, du glucose et des acides aminés filtrés.", "Takes back most of the filtered water, sodium, glucose and amino acids."]],
  "proximal convoluted tubule segment 1": [["Tube proximal, début (S1)", "Proximal tubule, first part (S1)"], ["Reprend presque tout le glucose et les acides aminés, et beaucoup d'eau et de sodium.", "Takes back almost all the glucose and amino acids, and much of the water and sodium."]],
  "epithelial cell of proximal tubule segment 1": [["Cellule du tube proximal (S1)", "Proximal tubule cell (S1)"], ["Reprend presque tout le glucose et les acides aminés, et beaucoup d'eau et de sodium.", "Takes back almost all the glucose and amino acids, and much of the water and sodium."]],
  "proximal convoluted tubule segment 2": [["Tube proximal, milieu (S2)", "Proximal tubule, middle part (S2)"], ["Continue la réabsorption et rejette dans l'urine des acides organiques et des médicaments.", "Goes on reabsorbing, and passes organic acids and drugs into the urine."]],
  "proximal straight tubule": [["Tube proximal droit (S3)", "Straight proximal tubule (S3)"], ["Reprend le reste du glucose, puis descend vers l'anse de Henle.", "Takes back the remaining glucose, then leads down to the loop of Henle."]],
  "descending thin limb": [["Branche descendante fine", "Thin descending limb"], ["Laisse sortir l'eau vers la médulla salée : l'urine se concentre.", "Lets water out into the salty medulla: the urine gets more concentrated."]],
  "kidney loop of Henle thin descending limb epithelial cell": [["Cellule de la branche descendante fine", "Thin descending limb cell"], ["Laisse sortir l'eau vers la médulla salée : l'urine se concentre.", "Lets water out into the salty medulla: the urine gets more concentrated."]],
  "loop of Henle ascending limb thin segment": [["Branche ascendante fine", "Thin ascending limb"], ["Laisse sortir le sel, mais pas l'eau : l'urine se dilue.", "Lets salt out, but not water: the urine gets more dilute."]],
  "kidney loop of Henle thin ascending limb epithelial cell": [["Cellule de la branche ascendante fine", "Thin ascending limb cell"], ["Laisse sortir le sel, mais pas l'eau : l'urine se dilue.", "Lets salt out, but not water: the urine gets more dilute."]],
  "thick ascending limb of loop of Henle": [["Branche ascendante large", "Thick ascending limb"], ["Pompe le sel vers l'extérieur sans laisser passer l'eau, ce qui rend la médulla salée.", "Pumps salt out without letting water through, which makes the medulla salty."]],
  "kidney loop of Henle thick ascending limb epithelial cell": [["Cellule de la branche ascendante large", "Thick ascending limb cell"], ["Pompe le sel vers l'extérieur sans laisser passer l'eau, ce qui rend la médulla salée.", "Pumps salt out without letting water through, which makes the medulla salty."]],
  "distal convoluted tubule": [["Tube contourné distal", "Distal convoluted tubule"], ["Reprend du sel, et du calcium sous l'effet de l'hormone parathyroïdienne.", "Takes back salt, and calcium under parathyroid hormone."]],
  "kidney distal convoluted tubule epithelial cell": [["Cellule du tube distal", "Distal tubule cell"], ["Reprend du sel, et du calcium sous l'effet de l'hormone parathyroïdienne.", "Takes back salt, and calcium under parathyroid hormone."]],
  "renal connecting tubule": [["Tubule connecteur", "Connecting tubule"], ["Relie le tube distal au canal collecteur et ajuste le sodium, le potassium et le calcium.", "Joins the distal tubule to the collecting duct and fine-tunes sodium, potassium and calcium."]],
  "kidney connecting tubule epithelial cell": [["Cellule du tubule connecteur", "Connecting tubule cell"], ["Ajuste le sodium, le potassium et le calcium avant le canal collecteur.", "Fine-tunes sodium, potassium and calcium before the collecting duct."]],
  "cortical collecting duct": [["Canal collecteur cortical", "Cortical collecting duct"], ["Réunit l'urine de plusieurs néphrons et ajuste son eau et son sel.", "Gathers the urine of several nephrons and adjusts its water and salt."]],
  "outer medullary collecting duct": [["Canal collecteur, médulla externe", "Outer medullary collecting duct"], ["Reprend de l'eau et rejette de l'acide.", "Takes back water and secretes acid."]],
  "inner medullary collecting duct": [["Canal collecteur, médulla interne", "Inner medullary collecting duct"], ["Reprend l'eau et l'urée : c'est le dernier réglage de l'urine.", "Takes back water and urea: the last adjustment of the urine."]],
  "kidney cortex collecting duct principal cell": [["Cellule principale (cortex)", "Principal cell (cortex)"], ["Reprend le sodium sous l'effet de l'aldostérone, et l'eau quand l'hormone antidiurétique est présente.", "Takes back sodium under aldosterone, and water when antidiuretic hormone is present."]],
  "kidney outer medulla collecting duct principal cell": [["Cellule principale (médulla externe)", "Principal cell (outer medulla)"], ["Reprend l'eau quand l'hormone antidiurétique est présente.", "Takes back water when antidiuretic hormone is present."]],
  "kidney inner medulla collecting duct principal cell": [["Cellule principale (médulla interne)", "Principal cell (inner medulla)"], ["Reprend l'eau et l'urée sous l'effet de l'hormone antidiurétique : c'est le dernier réglage de l'urine.", "Takes back water and urea under antidiuretic hormone: the last adjustment of the urine."]],
  "kidney cortex collecting duct intercalated cell": [["Cellule intercalaire (cortex)", "Intercalated cell (cortex)"], ["Règle l'acidité du sang en rejetant de l'acide ou du bicarbonate dans l'urine.", "Sets the acidity of the blood by passing acid or bicarbonate into the urine."]],
  "kidney outer medulla collecting duct intercalated cell": [["Cellule intercalaire (médulla externe)", "Intercalated cell (outer medulla)"], ["Rejette de l'acide dans l'urine.", "Passes acid into the urine."]],
  "peritubular capillary endothelial cell": [["Capillaire péritubulaire", "Peritubular capillary cell"], ["Tapisse le capillaire qui récupère l'eau et les sels repris par le tube.", "Lines the capillary that takes up the water and salts reabsorbed by the tube."]],
  "vasa recta descending limb cell": [["Vaisseau droit descendant", "Descending vasa recta cell"], ["Tapisse un vaisseau qui descend le sang dans la médulla, le long de l'anse.", "Lines a vessel that takes blood down into the medulla, along the loop."]],
  "vasa recta ascending limb cell": [["Vaisseau droit ascendant", "Ascending vasa recta cell"], ["Tapisse un vaisseau qui remonte et emporte l'eau reprise à l'urine.", "Lines a vessel that goes back up and carries away the water taken back from the urine."]],

  // Lung
  "pulmonary alveolar type 1 cell": [["Pneumocyte de type I", "Type I pneumocyte"], ["Très plat et très mince : les gaz le traversent entre l'air et le sang. Il couvre presque toute la surface.", "Very flat and thin: gases cross it between air and blood. It covers almost the whole surface."]],
  "pulmonary alveolar type 2 cell": [["Pneumocyte de type II", "Type II pneumocyte"], ["Fabrique le surfactant, qui empêche l'alvéole de se refermer, et peut remplacer les cellules de type I.", "Makes surfactant, which keeps the alveolus from collapsing, and can replace type I cells."]],
  "alveolar capillary type 1 endothelial cell": [["Cellule du capillaire", "Capillary cell"], ["Tapisse le capillaire. L'oxygène et le dioxyde de carbone la traversent.", "Lines the capillary. Oxygen and carbon dioxide pass through it."]],
  "alveolar type 1 fibroblast cell": [["Fibroblaste", "Fibroblast"], ["Fabrique les fibres qui soutiennent la paroi et aide les pneumocytes de type II.", "Makes the fibres that support the wall and helps type II pneumocytes."]],
  "secondary crest myofibroblast": [["Myofibroblaste", "Myofibroblast"], ["Fabrique de l'élastine et aide à diviser les sacs d'air pendant la croissance du poumon.", "Makes elastin and helps divide the air sacs while the lung grows."]],
  "lung pericyte": [["Péricyte", "Pericyte"], ["Entoure le capillaire et le stabilise.", "Wraps the capillary and keeps it stable."]],
  "airway submucosal gland duct basal cell": [["Cellule basale du canal", "Duct basal cell"], ["Une cellule de réserve, qui remplace les autres.", "A reserve cell that replaces the others."]],
  "airway submucosal gland duct multiciliated cell": [["Cellule ciliée", "Ciliated cell"], ["Bat des cils pour pousser le mucus vers la surface.", "Beats its cilia to push mucus to the surface."]],
  "airway submucosal gland collecting duct epithelial cell": [["Cellule du canal", "Duct cell"], ["Tapisse le canal et ajuste l'eau et le sel de la sécrétion.", "Lines the duct and adjusts the water and salt of the secretion."]],
  "mucus secreting cell of bronchus submucosal gland": [["Cellule à mucus", "Mucous cell"], ["Fabrique le mucus épais qui piège poussières et microbes.", "Makes the thick mucus that traps dust and microbes."]],
  "serous secreting cell of bronchus submucosal gland": [["Cellule séreuse", "Serous cell"], ["Fabrique un liquide fluide, avec des protéines antibactériennes comme le lysozyme.", "Makes a thin fluid with antibacterial proteins such as lysozyme."]],
  "myoepithelial cell of bronchus submucosal gland": [["Cellule myoépithéliale", "Myoepithelial cell"], ["Se contracte autour de la glande pour la vider.", "Contracts around the gland to empty it."]],

  // Liver
  hepatocyte: [["Hépatocyte", "Hepatocyte"], ["Fait l'essentiel du travail du foie : bile, protéines du sang, réserve de sucre, élimination de l'alcool et des médicaments.", "Does most of the liver's work: bile, blood proteins, sugar storage, breakdown of alcohol and drugs."]],
  "endothelial cell of hepatic sinusoid": [["Cellule du sinusoïde", "Sinusoid cell"], ["Ses pores laissent le plasma toucher directement les hépatocytes.", "Its pores let plasma touch the hepatocytes directly."]],
  "Kupffer cell": [["Cellule de Kupffer", "Kupffer cell"], ["Un macrophage du foie : il avale les bactéries et les vieux globules rouges.", "A macrophage of the liver: it swallows bacteria and old red blood cells."]],
  "hepatic stellate cell": [["Cellule étoilée", "Stellate cell"], ["Met en réserve la vitamine A. Si le foie est blessé, elle fabrique le tissu cicatriciel de la fibrose.", "Stores vitamin A. When the liver is injured, it makes the scar tissue of fibrosis."]],
  "hepatic oval stem cell": [["Cellule progénitrice", "Progenitor cell"], ["Peut devenir un hépatocyte ou une cellule biliaire quand le foie est très abîmé.", "Can become a hepatocyte or a bile duct cell when the liver is badly damaged."]],
  "hepatic portal fibroblast": [["Fibroblaste de l'espace porte", "Portal fibroblast"], ["Fabrique le tissu de soutien autour des vaisseaux et des canaux.", "Makes the supporting tissue around the vessels and ducts."]],
  "columnar/cuboidal epithelial cell": [["Cellule épithéliale cylindrique ou cubique", "Columnar or cuboidal epithelial cell"], ["Tapisse un canal biliaire et ajoute de l'eau et du bicarbonate à la bile.", "Lines a bile duct and adds water and bicarbonate to the bile."]],
  "stratified cuboidal epithelial cell": [["Cellule épithéliale cubique", "Stratified cuboidal epithelial cell"], ["Tapisse un canal biliaire, qui emporte la bile hors du foie.", "Lines a bile duct, which carries bile out of the liver."]],
  "endothelial cell of artery": [["Cellule de l'artère", "Artery cell"], ["Tapisse la branche de l'artère hépatique, qui apporte l'oxygène.", "Lines the branch of the hepatic artery, which brings oxygen."]],
  "vein endothelial cell": [["Cellule de la veine", "Vein cell"], ["Tapisse la branche de la veine porte, qui amène le sang de l'intestin.", "Lines the branch of the portal vein, which brings blood from the gut."]],
  "blood vessel smooth muscle cell": [["Cellule musculaire lisse du vaisseau", "Smooth muscle cell of the vessel"], ["Resserre ou élargit le vaisseau.", "Narrows or widens the vessel."]],

  // Gut
  "enterocyte; mature enterocyte": [["Entérocyte", "Enterocyte"], ["Absorbe les nutriments par sa brosse de microvillosités.", "Absorbs nutrients through its brush of microvilli."]],
  "enterocyte of epithelium of large intestine": [["Cellule absorbante du côlon", "Absorptive cell of the colon"], ["Reprend l'eau et les sels, et se nourrit des acides gras fabriqués par les bactéries.", "Takes back water and salts, and feeds on the fatty acids made by bacteria."]],
  "duodenal goblet cell": [["Cellule caliciforme", "Goblet cell"], ["Sécrète le mucus qui protège et lubrifie la paroi.", "Secretes the mucus that protects and lubricates the wall."]],
  "large intestine crypt goblet cell": [["Cellule caliciforme", "Goblet cell"], ["Sécrète le mucus qui lubrifie les selles et tient les bactéries à distance.", "Secretes the mucus that lubricates stools and keeps bacteria at a distance."]],
  "intestinal crypt stem cell of large intestine": [["Cellule souche", "Stem cell"], ["Se divise pour renouveler toute la paroi de la crypte.", "Divides to renew the whole lining of the crypt."]],
  "endocrine cell": [["Cellule endocrine", "Endocrine cell"], ["Libère des hormones qui règlent la digestion et l'appétit, comme la cholécystokinine.", "Releases hormones that control digestion and appetite, such as cholecystokinin."]],
  "neuroendocrine cell": [["Cellule neuroendocrine", "Neuroendocrine cell"], ["Libère des messagers comme la sérotonine, qui agissent sur les mouvements de l'intestin.", "Releases messengers such as serotonin, which act on the movements of the gut."]],
  "tuft cell of small intestine": [["Cellule à touffe", "Tuft cell"], ["Détecte certains parasites et donne l'alerte au système immunitaire.", "Detects certain parasites and alerts the immune system."]],
  "intestinal tuft cell; mature intestinal tuft cell": [["Cellule à touffe", "Tuft cell"], ["Détecte certains parasites et donne l'alerte au système immunitaire.", "Detects certain parasites and alerts the immune system."]],
  "myofibroblast cell": [["Myofibroblaste", "Myofibroblast"], ["Soutient la villosité et l'aide à se contracter.", "Supports the villus and helps it contract."]],
  fibroblast: [["Fibroblaste", "Fibroblast"], ["Fabrique le tissu de soutien.", "Makes the supporting tissue."]],

  // Immune cells found in several organs
  "B cell": [["Lymphocyte B", "B cell"], ["Reconnaît un microbe précis, puis devient une cellule qui fabrique des anticorps.", "Recognises one precise microbe, then becomes a cell that makes antibodies."]],
  "naive B cell": [["Lymphocyte B naïf", "Naive B cell"], ["Un lymphocyte B qui n'a pas encore rencontré son microbe.", "A B cell that has not met its microbe yet."]],
  "T cell": [["Lymphocyte T", "T cell"], ["Mûrit dans le thymus, puis part surveiller le reste du corps.", "Matures in the thymus, then leaves to watch over the rest of the body."]],
  "helper T cell": [["Lymphocyte T auxiliaire", "Helper T cell"], ["Dirige les autres cellules immunitaires.", "Directs the other immune cells."]],
  "IgA plasma cell": [["Plasmocyte à IgA", "IgA plasma cell"], ["Fabrique les anticorps IgA présents dans la salive.", "Makes the IgA antibodies found in saliva."]],
  "plasma cell": [["Plasmocyte", "Plasma cell"], ["Fabrique des anticorps, surtout des IgA dans l'intestin.", "Makes antibodies, mostly IgA in the gut."]],
  plasmablast: [["Plasmablaste", "Plasmablast"], ["Un lymphocyte B en train de devenir une usine à anticorps.", "A B cell on its way to becoming an antibody factory."]],
  "natural killer cell": [["Cellule tueuse naturelle (NK)", "Natural killer cell"], ["Détruit les cellules infectées ou anormales.", "Kills infected or abnormal cells."]],
  "innate lymphoid cell": [["Cellule lymphoïde innée", "Innate lymphoid cell"], ["Réagit vite aux microbes, sans les avoir déjà rencontrés.", "Reacts quickly to microbes, without having met them before."]],
  macrophage: [["Macrophage", "Macrophage"], ["Avale les microbes et les cellules mortes.", "Swallows microbes and dead cells."]],
  "dendritic cell": [["Cellule dendritique", "Dendritic cell"], ["Capture des fragments étrangers et les montre aux lymphocytes T.", "Captures foreign fragments and shows them to T cells."]],
  "dendritic cell, human": [["Cellule dendritique", "Dendritic cell"], ["Capture des fragments étrangers et les montre aux lymphocytes T.", "Captures foreign fragments and shows them to T cells."]],
  "mast cell": [["Mastocyte", "Mast cell"], ["Libère de l'histamine pendant l'inflammation et l'allergie.", "Releases histamine during inflammation and allergy."]],
  neutrophil: [["Neutrophile", "Neutrophil"], ["Arrive le premier sur une infection et avale les bactéries.", "First to arrive at an infection; it swallows bacteria."]],
  eosinophil: [["Éosinophile", "Eosinophil"], ["Lutte contre les parasites et participe à l'allergie.", "Fights parasites and takes part in allergy."]],
  leukocyte: [["Globule blanc", "White blood cell"], ["Une cellule de défense venue du sang.", "A defence cell that came from the blood."]],

  // Vessels and support, in several organs
  "endothelial cell": [["Cellule endothéliale", "Endothelial cell"], ["Tapisse le vaisseau et contrôle ce qui traverse sa paroi.", "Lines the vessel and controls what crosses its wall."]],
  "capillary endothelial cell": [["Cellule du capillaire", "Capillary cell"], ["Tapisse le capillaire. C'est ici que les hormones entrent dans le sang.", "Lines the capillary. Hormones enter the blood here."]],
  "blood vessel endothelial cell": [["Cellule du vaisseau", "Blood vessel cell"], ["Tapisse le vaisseau et contrôle ce qui traverse sa paroi.", "Lines the vessel and controls what crosses its wall."]],
  "vascular associated smooth muscle cell": [["Cellule musculaire lisse du vaisseau", "Smooth muscle cell of the vessel"], ["Resserre ou élargit le vaisseau.", "Narrows or widens the vessel."]],
  "smooth muscle cell": [["Cellule musculaire lisse", "Smooth muscle cell"], ["Se contracte pour resserrer le vaisseau.", "Contracts to narrow the vessel."]],
  pericyte: [["Péricyte", "Pericyte"], ["Entoure les petits vaisseaux et les stabilise.", "Wraps small vessels and keeps them stable."]],
  "myoepithelial cell": [["Cellule myoépithéliale", "Myoepithelial cell"], ["Se contracte autour de la glande pour la vider.", "Contracts around the gland to empty it."]],
  adipocyte: [["Adipocyte", "Fat cell"], ["Met des graisses en réserve.", "Stores fat."]],

  // Salivary glands
  "serous acinar cell of salivary gland": [["Cellule séreuse", "Serous cell"], ["Fabrique une salive fluide, avec de l'amylase qui commence à digérer l'amidon.", "Makes watery saliva with amylase, which starts to digest starch."]],
  "seromucous acinar cell of salivary gland": [["Cellule séromuqueuse", "Seromucous cell"], ["Fabrique un mélange de salive fluide et de mucus.", "Makes a mix of watery saliva and mucus."]],
  "intercalated cell of salivary gland": [["Cellule du canal intercalaire", "Intercalated duct cell"], ["Tapisse le premier petit canal, qui recueille la salive.", "Lines the first small duct, which collects saliva."]],
  "striated cell of salivary gland": [["Cellule du canal strié", "Striated duct cell"], ["Reprend le sodium et ajoute du potassium : la salive devient moins salée.", "Takes back sodium and adds potassium: saliva becomes less salty."]],
  ionocyte: [["Ionocyte", "Ionocyte"], ["Une cellule rare, spécialisée dans le passage du sel.", "A rare cell, specialised in moving salt."]],
  "tuft cell": [["Cellule à touffe", "Tuft cell"], ["Détecte ce qui passe dans le canal et alerte ses voisines.", "Senses what passes in the duct and alerts its neighbours."]],

  // Pancreas
  "type B pancreatic cell": [["Cellule bêta", "Beta cell"], ["Libère l'insuline, qui fait baisser le sucre du sang. Le diabète de type 1 la détruit.", "Releases insulin, which lowers blood sugar. Type 1 diabetes destroys it."]],
  "pancreatic A cell": [["Cellule alpha", "Alpha cell"], ["Libère le glucagon, qui fait monter le sucre du sang.", "Releases glucagon, which raises blood sugar."]],
  "pancreatic D cell": [["Cellule delta", "Delta cell"], ["Libère la somatostatine, qui freine l'insuline et le glucagon.", "Releases somatostatin, which slows insulin and glucagon."]],
  "pancreatic PP cell": [["Cellule PP", "PP cell"], ["Libère le polypeptide pancréatique, qui freine les sécrétions digestives du pancréas.", "Releases pancreatic polypeptide, which slows the pancreas's digestive secretions."]],
  "pancreatic acinar cell": [["Cellule acineuse", "Acinar cell"], ["Fabrique les enzymes qui digèrent les sucres, les graisses et les protéines.", "Makes the enzymes that digest sugars, fats and proteins."]],
  "pancreatic centro-acinar cell": [["Cellule centro-acineuse", "Centroacinar cell"], ["Commence le canal à l'intérieur de l'acinus et sécrète de l'eau et du bicarbonate.", "Starts the duct inside the acinus and secretes water and bicarbonate."]],
  "intercalated duct of pancreas": [["Canal intercalaire", "Intercalated duct"], ["Le premier petit canal à la sortie de l'acinus.", "The first small duct out of the acinus."]],
  "epithelial cell of exocrine pancreas": [["Cellule des canaux", "Duct cell"], ["Ajoute du bicarbonate, qui neutralise l'acide de l'estomac dans le duodénum.", "Adds bicarbonate, which neutralises stomach acid in the duodenum."]],
  "pancreatic goblet cell": [["Cellule caliciforme", "Goblet cell"], ["Fabrique le mucus qui protège le canal.", "Makes the mucus that protects the duct."]],

  // Placenta
  "syncytiotrophoblast cell": [["Syncytiotrophoblaste", "Syncytiotrophoblast"], ["La couche externe, baignée par le sang de la mère. Elle assure les échanges et fabrique l'hormone hCG.", "The outer layer, bathed in the mother's blood. It carries out the exchanges and makes the hormone hCG."]],
  "mononuclear cytotrophoblast cell": [["Cytotrophoblaste", "Cytotrophoblast"], ["Une cellule de réserve, qui fusionne pour renouveler la couche externe.", "A reserve cell that fuses to renew the outer layer."]],
  "placental villus capillary endothelial cell": [["Cellule du capillaire fœtal", "Fetal capillary cell"], ["Tapisse le capillaire du fœtus, où arrivent l'oxygène et les nutriments.", "Lines the fetus's capillary, where oxygen and nutrients arrive."]],
  "Hofbauer cell": [["Cellule de Hofbauer", "Hofbauer cell"], ["Un macrophage du fœtus, à l'intérieur de la villosité.", "A macrophage of the fetus, inside the villus."]],
  "fibroblast of villous mesenchyme": [["Fibroblaste", "Fibroblast"], ["Fabrique le tissu de soutien de la villosité.", "Makes the supporting tissue of the villus."]],

  // Prostate
  "luminal cell of prostate epithelium": [["Cellule luminale", "Luminal cell"], ["Sécrète le liquide de la prostate, dont le PSA mesuré dans le sang.", "Secretes the prostate's fluid, including the PSA measured in blood tests."]],
  "basal cell of prostate epithelium": [["Cellule basale", "Basal cell"], ["Repose sur la membrane et renouvelle les autres cellules.", "Rests on the membrane and renews the other cells."]],
  "prostate neuroendocrine cell": [["Cellule neuroendocrine", "Neuroendocrine cell"], ["Une cellule rare, qui envoie des signaux à ses voisines.", "A rare cell that sends signals to its neighbours."]],
  "smooth muscle cell of prostate": [["Cellule musculaire lisse", "Smooth muscle cell"], ["Se contracte pour expulser le liquide au moment de l'éjaculation.", "Contracts to expel the fluid at ejaculation."]],
  "fibroblast of connective tissue of prostate": [["Fibroblaste entre les glandes", "Fibroblast between the glands"], ["Fabrique le tissu de soutien entre les glandes.", "Makes the supporting tissue between the glands."]],
  "fibroblast of subepithelial connective tissue of prostatic gland": [["Fibroblaste sous l'épithélium", "Fibroblast under the epithelium"], ["Soutient la couche de cellules qui sécrètent.", "Supports the layer of secreting cells."]],
  "prostate gland microvascular endothelial cell": [["Cellule du capillaire", "Capillary cell"], ["Tapisse le vaisseau qui nourrit la glande.", "Lines the vessel that feeds the gland."]],

  // Skin
  "basal cell": [["Cellule basale", "Basal cell"], ["Se divise pour renouveler tout l'épiderme.", "Divides to renew the whole epidermis."]],
  "spinous cell of epidermis": [["Cellule épineuse", "Spinous cell"], ["Fabrique la kératine. Ses nombreuses attaches tiennent l'épiderme ensemble.", "Makes keratin. Its many junctions hold the epidermis together."]],
  "epidermal Langerhans cell": [["Cellule de Langerhans", "Langerhans cell"], ["Une sentinelle : elle capture les microbes et les montre aux lymphocytes T.", "A sentinel: it captures microbes and shows them to T cells."]],
  "melanocyte of skin": [["Mélanocyte", "Melanocyte"], ["Fabrique la mélanine, le pigment qui protège des ultraviolets.", "Makes melanin, the pigment that protects from ultraviolet light."]],
  "Merkel cell": [["Cellule de Merkel", "Merkel cell"], ["Perçoit le toucher léger, avec une terminaison nerveuse.", "Senses light touch, together with a nerve ending."]],
  "skin fibroblast": [["Fibroblaste", "Fibroblast"], ["Fabrique le collagène et l'élastine, qui rendent la peau solide et souple.", "Makes collagen and elastin, which make skin strong and supple."]],
  "arrector muscle of hair": [["Muscle du poil", "Hair muscle"], ["Redresse le poil : c'est la chair de poule.", "Raises the hair: goose bumps."]],
  sebocyte: [["Cellule sébacée", "Sebaceous cell"], ["Se remplit de sébum, le gras qui assouplit la peau et le poil.", "Fills with sebum, the oil that keeps skin and hair supple."]],
  "hair medulla": [["Moelle du poil", "Hair medulla"], ["Le centre des poils épais.", "The core of thick hairs."]],
  "cortex of hair": [["Cortex du poil", "Hair cortex"], ["La couche principale, avec la kératine et les pigments.", "The main layer, with the keratin and the pigment."]],
  "cuticle of hair": [["Cuticule du poil", "Hair cuticle"], ["Des écailles qui se recouvrent et protègent le poil.", "Overlapping scales that protect the hair."]],
  "hair germinal matrix cell": [["Matrice du poil", "Hair matrix cell"], ["Se divise très vite et fait pousser le poil.", "Divides very fast and makes the hair grow."]],
  "hair follicle melanocyte": [["Mélanocyte du poil", "Hair melanocyte"], ["Donne sa couleur au poil.", "Gives the hair its colour."]],
  "hair inner root sheath": [["Gaine interne", "Inner root sheath"], ["Guide et façonne le poil qui pousse.", "Guides and shapes the growing hair."]],
  "hair outer root sheath": [["Gaine externe", "Outer root sheath"], ["Prolonge l'épiderme autour de la racine.", "Continues the epidermis around the root."]],
  "keratinocyte stem cell": [["Cellule souche", "Stem cell"], ["Reste au repos dans le follicule, puis relance la pousse d'un nouveau poil.", "Rests in the follicle, then starts the growth of a new hair."]],
  "myoepithelial cell of sweat gland": [["Cellule myoépithéliale", "Myoepithelial cell"], ["Se contracte pour faire sortir la sueur.", "Contracts to push out sweat."]],

  // Spleen
  "spleen germinal center": [["Centre germinatif", "Germinal centre"], ["Les lymphocytes B s'y multiplient et améliorent leurs anticorps après une infection.", "B cells multiply here and improve their antibodies after an infection."]],
  "spleen B cell corona": [["Couronne de lymphocytes B", "Mantle of B cells"], ["Un anneau de lymphocytes B au repos autour du centre germinatif.", "A ring of resting B cells around the germinal centre."]],
  "follicular dendritic cell": [["Cellule dendritique folliculaire", "Follicular dendritic cell"], ["Garde des fragments de microbes à sa surface pour choisir les meilleurs lymphocytes B.", "Holds fragments of microbes on its surface to select the best B cells."]],
  "splenic red pulp macrophage": [["Macrophage de la pulpe rouge", "Red pulp macrophage"], ["Avale les vieux globules rouges et recycle leur fer.", "Swallows old red blood cells and recycles their iron."]],
  "splenic white pulp macrophage": [["Macrophage de la pulpe blanche", "White pulp macrophage"], ["Avale les microbes et les débris de la pulpe blanche.", "Swallows microbes and debris in the white pulp."]],
  "splenic marginal zone macrophage": [["Macrophage de la zone marginale", "Marginal zone macrophage"], ["Arrête les microbes qui arrivent avec le sang.", "Stops microbes that arrive with the blood."]],
  "splenic tingible body macrophage": [["Macrophage nettoyeur", "Tingible body macrophage"], ["Élimine les lymphocytes B qui meurent dans le centre germinatif.", "Clears the B cells that die in the germinal centre."]],
  "CD14-positive, CD16-low monocyte": [["Monocyte", "Monocyte"], ["Circule dans le sang, puis devient un macrophage dans les tissus.", "Travels in the blood, then becomes a macrophage in the tissues."]],
  "hematopoietic stem cell": [["Cellule souche du sang", "Blood stem cell"], ["Peut donner toutes les cellules du sang. Elle est rare dans la rate de l'adulte.", "Can give rise to every blood cell. It is rare in the adult spleen."]],
  "reticular cell of splenic cord": [["Cellule réticulaire", "Reticular cell"], ["Construit le filet de fibres qui filtre le sang.", "Builds the mesh of fibres that filters the blood."]],
  "splenic endothelial cell": [["Cellule endothéliale de la rate", "Endothelial cell of the spleen"], ["Tapisse les vaisseaux de la rate.", "Lines the vessels of the spleen."]],
  "stromal cell": [["Cellule de soutien", "Stromal cell"], ["Forme la charpente qui guide les lymphocytes.", "Forms the framework that guides lymphocytes."]],

  // Thymus
  "double-positive, alpha-beta thymocyte": [["Jeune lymphocyte T (thymocyte)", "Young T cell (thymocyte)"], ["Porte à la fois les marqueurs CD4 et CD8, et passe des tests avant de mûrir.", "Carries both the CD4 and CD8 markers, and is tested before it matures."]],
  "cortical thymic epithelial cell": [["Cellule épithéliale du cortex", "Cortical epithelial cell"], ["Teste les jeunes lymphocytes T : seuls survivent ceux qui savent reconnaître les marqueurs du corps.", "Tests young T cells: only those able to recognise the body's own markers survive."]],
  "subcapsular thymic epithelial cell": [["Cellule épithéliale sous la capsule", "Subcapsular epithelial cell"], ["Borde le lobule et accueille les cellules les plus jeunes.", "Lines the edge of the lobule and supports the youngest cells."]],
  "corticomedullary thymic epithelial cell": [["Cellule épithéliale de la jonction", "Epithelial cell of the junction"], ["Se trouve à la limite du cortex et de la médulla.", "Sits at the border between cortex and medulla."]],
  "medullary thymic epithelial cell type 1": [["Cellule épithéliale de la médulla, type 1", "Medullary epithelial cell, type 1"], ["Accompagne les lymphocytes T dans la médulla, où ceux qui attaqueraient le corps sont éliminés.", "Supports T cells in the medulla, where those that would attack the body are removed."]],
  "medullary thymic epithelial cell type 3": [["Cellule épithéliale de la médulla, type 3", "Medullary epithelial cell, type 3"], ["Une cellule de la médulla en fin de maturation.", "A medullary cell at a late stage of maturation."]],
  "Hassall's corpuscle": [["Corpuscule de Hassall", "Hassall's corpuscle"], ["Un enroulement de cellules aplaties, propre à la médulla du thymus.", "A whorl of flattened cells, found only in the medulla of the thymus."]],
  "thymic cortical macrophage": [["Macrophage du cortex", "Cortical macrophage"], ["Avale les nombreux thymocytes qui échouent aux tests.", "Swallows the many thymocytes that fail the tests."]],
  "thymic plasmacytoid dendritic cell": [["Cellule dendritique plasmacytoïde", "Plasmacytoid dendritic cell"], ["Fabrique de l'interféron contre les virus.", "Makes interferon against viruses."]],
  "beige adipocyte": [["Adipocyte beige", "Beige fat cell"], ["Une cellule graisseuse. Avec l'âge, la graisse remplace peu à peu le thymus.", "A fat cell. With age, fat gradually replaces the thymus."]],
};
