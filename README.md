# HUMAN-X 3D

Interactive 3D anatomy for medical education, sport and health, in the browser. A woman's body (2,483 parts) and a man's body (2,467 parts), every part selectable, in French and English.

[![Watch the demo: the 3D heart beating, with a play button](docs/images/demo.webp)](https://cdn.jsdelivr.net/gh/yassertij/human-x-3d@main/docs/demo.mp4)

**[Watch the demo](https://cdn.jsdelivr.net/gh/yassertij/human-x-3d@main/docs/demo.mp4)** (1 min 21, in French, with voice and captions). The voice is synthetic: Piper, trained on the SIWIS data, CC BY 4.0.

![Home page: "Your body, muscle by muscle", with a woman's and a man's body side by side](docs/images/home.webp)

> For education only. This is not a medical device, and **no health professional has reviewed the content**.

## What it does

| | |
| --- | --- |
| ![The biceps lit in a see-through body, with videos and exercises](docs/images/muscle.webp) **Muscles and training.** Each muscle has its role, nerve and attachments. 22 muscle groups have videos and exercises for home and the gym, which you can gather in a session with a rest timer. | ![A skeleton raising its arms, working muscles in red and stretched ones in blue](docs/images/movement.webp) **33 movements.** Bones turn around their joints, muscles shorten (red) or stretch (blue). An illustration: no force is computed. |
| ![An open 3D heart next to its pressure and volume curves](docs/images/heart.webp) **A beating heart.** Its volumes, valves and curves come from a simplified version of a published model of the circulation, with seven situations to compare. | ![Organs, vessels and skeleton without the muscles](docs/images/organs.webp) **Layers and organs.** From the skin to the skeleton, with cuts, spread-apart view and detailed models of the main organs. |
| ![The nephron drawn with its cell types](docs/images/micro.webp) **Under the microscope.** 26 drawings of tissue with 159 cell types explained. | ![A quiz question about a lit muscle](docs/images/quiz.webp) **Quiz.** Name the part, find it on the body, or give the nerve of a muscle. |
| ![The body drawn as an X-ray](docs/images/xray.webp) **Display.** Natural colours, one colour per part or X-ray, on a light, white or dark background. | **Built with** Next.js, React, TypeScript, Three.js with React Three Fiber, Tailwind CSS, Zustand and GSAP. Tested with Vitest. |

There is no server, account, AI assistant or clinical case yet.

## Run it

Needs Node.js 22 or later.

```
cd frontend
npm install
npm run dev
```

Open http://localhost:3000. Other commands: `npm test`, `npm run typecheck`, `npm run lint`, `npm run build`.

## Folders

```
docs/
  adding-structures.md     add an organ, a model, a profile, a movement or a microscope drawing
  scientific-content.md    sources, licences, limits, review status
frontend/
  public/models/           body.glb, femaleBody.glb, their muscle attachments, and one file per detailed organ (built files)
  public/micro/            microscope drawings (built files)
  scripts/                 build the files above from the source datasets
  src/app/                 pages: home, 3D body
  src/components/viewer/   3D scene, picking, camera, players of the movements and of the heart
  src/components/workspace/ lists, information panel, heart, movements, quiz, session, microscope
  src/data/                structure lists, French names, profiles, muscles, movements, exercises, quiz themes, references
  src/lib/anatomy/         registry, selection store, movement of bones and muscles, materials
  src/lib/heart/           model of the circulation, and how it moves the 3D heart
  src/lib/quiz/            questions and score
  src/lib/mine-store.ts    favourites, notes and session of the user, kept in the browser
```

## How selection works

1. A click on the model returns the nearest visible mesh. Its node name is the structure id.
2. `useSelection` (`src/lib/anatomy/selection-store.ts`) stores that id. The list and the related links call the same functions.
3. `applyState` colours, fades or hides each mesh. The camera moves to the structure. The information panel looks the id up in the registry.

Hidden meshes are moved off the camera's layer, so they cannot take clicks. If a model fails to load, the viewer shows an error with a retry button, and the list and descriptions keep working.

During a quiz a click answers the question instead. While a movement or the heart plays, clicks do nothing: rays only know where the parts rest.

## What the 3D view can do

- **Layer**: from the skin to the skeleton.
- **Colours**: natural, by system, one per part, or X-ray. **Background**: light, white or dark.
- **Names**: names what is visible. When there is no room, the largest parts are named.
- **Bones and attachments**: where each muscle starts (red) and ends (blue), and the named points of the bones.
- **Cut**: slices the model from the front, side or top, filled or hollow.
- **Spread apart**: moves parts away from the centre. The distances are not anatomical.
- **Isolate**, **Remove**, **Surroundings**: study one part, take parts away, or fade the rest.
- **Open detailed model** and **Under the microscope**: appear on parts that have them.
- **Turn**, **Save a picture** (with the credits of the models) and **Full screen**: at the bottom right.

An address can open a body, a muscle group or a part: `/anatomy?corps=femme&partie=<id>` or `?groupe=<id>`. The link button of a part copies one.

## Not built

- Server, accounts and database (`backend/`, `database/`). They need hosting and an owner for the users' data.
- AI assistant and clinical cases. The cases need a clinician to write or review them.
- Arabic. Breathing, digestion, kidney and nerve animations.

## Sources and licences

The 3D bodies combine BodyParts3D (The Database Center for Life Science), Z-Anatomy (with cranial nerves by the University of Dundee, CAHID) and the HuBMAP 3D Reference Organs. The two whole bodies, their attachments and landmarks, and the pictures of them on this page are shared under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). The detailed organs and the microscope drawings are from HuBMAP, CC BY 4.0. Every source, author and change is listed in [docs/scientific-content.md](docs/scientific-content.md).

No licence has been chosen for the code yet.
