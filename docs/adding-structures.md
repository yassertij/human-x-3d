# Adding organs and models

A structure is selectable only if it is its own mesh, and that mesh's node name equals its registry id. The tests fail if either is not true.

## Ids

`<SYSTEM>_<NAME>` in capitals, for example `SKE_LEFT_FEMUR`. Prefixes: SKE, MUS, CVS, RES, NER, DIG, URI, END, LYM, REP, INT. Detailed organs use the model name instead, for example `KIDNEY_RENAL_COLUMN`. Never reuse or rename an id once it is published.

## Add a structure from BodyParts3D

1. Find its concept id and its element files (`FJ…`) in the 4.0 tables at https://dbarchive.biosciencedbc.jp/en/bodyparts3d/download.html.
2. Add a line to `frontend/src/data/body-structures.json`. `files` lists the OBJ files that make up the structure:

   ```json
   {"id": "SKE_LEFT_FEMUR", "name": "Left femur", "system": "skeletal", "region": "lower limb", "sourceId": "FMA24475", "files": ["FJ3259"]}
   ```

   Vessels also need `"blood": "oxygenated"` or `"deoxygenated"`. `"note"` is shown to the reader. `"fit"` (`head`, `thorax` or `trunk`) marks a part taken from version 3.0: `scripts/v3-to-v4.json` holds the transform that moves it into the 4.0 body.
3. Rebuild the models, then run `npm test`.
   A part from Z-Anatomy has `"z"` (the FBX file without its extension) and `"nodes"` (its node names) instead of `files`, and an empty `sourceId`. Read the licence notes in `scientific-content.md` first.
4. Update the `missing` list in `frontend/src/data/systems.ts`.

## The woman's body

`femaleBody` has no list of its own: every male structure appears in it as `F_<male id>`, except those in `maleOnly` and those replaced by a real mesh, both in `frontend/src/data/female-structures.json`. A new male structure therefore appears in the woman after a rebuild. Add it to `maleOnly` if it should not.

## Names, languages and training groups

- Every new English name needs a French one in `src/data/names-fr.json`, without left or right. `@m` or `@f` marks where "gauche" or "droit(e)" goes. A test fails if one is missing.
- Interface text is written in place as `t("français", "English")`.
- A muscle joins a training group when its English name matches `muscles` in `src/data/training.ts`. The first matching group wins.

## Rebuild the models

You need four folders:

- the OBJ files of BodyParts3D 4.0 (`isa_BP3D_4.0_obj_99.zip`)
- the OBJ files of BodyParts3D 3.0 (`BodyParts3D_3.0_obj_99.zip`), for the rows with `fit`
- the FBX files of Z-Anatomy (`SkeletalSystem100.fbx`, `MuscularSystem100.fbx`, …)
- one folder with all the HuBMAP GLB files listed in `docs/scientific-content.md`, each named after its dataset, such as `brain-male.glb`

From `frontend/`:

```
npm run models:build -- <4.0 obj folder> <3.0 obj folder> <HuBMAP folder> <Z-Anatomy folder>
```

Add model names at the end, such as `body femaleBody`, to build only those. `attachments` builds the muscle attachments and the landmarks of both bodies, from `src/data/muscle-attachments.json` and `scripts/landmark-names.json`.

Then run `npm run joints:build`: it measures the joints on the new bones and writes `src/data/joints.json`.

## Add another model

1. Get a GLB with one mesh per structure and a licence that allows reuse.
2. Add one line per mesh to `frontend/src/data/organ-structures.json`: `model` is the new model's id, `source` the file name without `.glb`, `sourceNode` the mesh's node name.
3. Register it in `MODELS` in `src/lib/anatomy/registry.ts`, with its credit line. `detailOf` matches the names of the body structures that should offer it.
4. Rebuild and run `npm test`. The model file tests cover every entry in `MODELS`. Add an orientation check for the new model to `selection.test.ts`: source labels can be wrong, as they were for the brain.

Models must be in metres or any single unit, y up, facing +z, with the patient's left on +x.

## Add a profile

Add an entry to `src/data/profiles.ts`. `covers` is a pattern tested on the ids of the man's body, without `F_`. The first profile that matches wins, so put the precise ones first. Add its French text to `src/data/profiles-fr.ts`. Add references to `src/data/references.ts` only after opening the page and checking the title.

## Add a muscle's notes

`src/data/muscles.ts` holds origin, insertion, action and nerves by pattern on the English name. A test fails if a muscle has none. A nerve that exists in 3D must have the same English name as its structure: the quiz and the links use it.

## Add a movement

Add an entry to `src/data/movements.ts`: the angle of each joint at the start and at the end, the muscles that work and those that stretch, and the two steps of the text. If a muscle takes hold of the wrong bone, correct it in `src/data/muscle-ends.ts`. Look at it on both bodies and both sides: the tests only find torn or melted muscles in three movements.

## Add a microscope drawing

Put its SVG and `ftu.json` in a folder, add the drawing to `scripts/microscope-drawings.json`, and run `node scripts/build-microscope.mjs <folder> <drawing>`. Then add its names and texts to `src/data/microscope.ts`.

## Add parts to the quiz

`src/data/quiz.ts` lists the well-known parts of each theme by their English names. The expert level uses every part of the theme.
