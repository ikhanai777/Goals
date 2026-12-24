# Knowledge Universe

A 3D universe for learning by doing. Eight worlds hold 72 concepts. Each has an interactive scene, a working experiment, three levels of explanation, a challenge and links to other fields. Twelve of them open into full laboratories.

![The universe](docs/screenshots/universe.jpg)

## Run it

Needs Node 20 or newer.

```bash
npm install
npm run dev        # development, http://localhost:5173
npm start          # production build plus server, http://localhost:8787
```

The build in `dist/` uses relative paths and hash routes, so it also runs from any static host or subfolder.

## Test it

```bash
npm run typecheck
npm test                                  # unit, simulation, content, server and component tests
npm run build && npm run test:e2e         # browser tests on the production build
npm run screenshots                       # regenerates docs/screenshots (after a build)
```

If Playwright has no browser yet, run `npx playwright install chromium` once.

## What is inside

| Part | What it does |
| --- | --- |
| Universe | Travel between eight worlds, with search (`/`), breadcrumbs, a first-visit opening and tour |
| Concept pages | See, Experiment, Understand, Challenge, Connect |
| Laboratories | Gravity, cell, gears, neural network, business, fluids, circuits, brain, evolution, structures, probability, decisions. Each has three missions |
| Knowledge graph | 72 ideas and 221 explained connections |
| Journeys | Understand the Universe, Become a Better Thinker, Understand Business, Master Mechanical Engineering |
| Progress | Five mastery levels, streak, weak areas, achievements and recommendations, all from recorded activity |
| Tutor | A rule-based guide that works offline, or Claude through your own server |

Mastery only rises through activity: **Discovered** (opened), **Explored** (half the parts inspected and two levels read), **Understood** (60% on a challenge), **Applied** (experiment completed), **Mastered** (85% on two challenges).

## Connect the AI tutor (optional)

Without credentials the app uses the built-in guide and says so. It searches the written content and is not an AI model.

```bash
ant auth login   # or set ANTHROPIC_API_KEY, ant CLI: https://platform.claude.com/docs/en/cli-sdks-libraries/cli/quickstart
KU_TUTOR=on npm start
```

With a key, copy `.env.example` to `.env`, fill it in, then run `npm run build` and `node --env-file=.env server/index.mjs`.

- The key stays on the server. The page only learns that `/api/tutor` exists.
- The default model is Claude Opus 5.6, which needs 30-day data retention. Set `KU_TUTOR_MODEL` to change it.
- Requests that the model declines are retried on another model through the API's `fallbacks` option.
- The server listens on `127.0.0.1` and allows 20 questions a minute per address. It has no login. Add one before you set `HOST` to make it public, because every question costs money.

## Architecture

```
src/content/      Worlds, concepts, journeys, sources. Plain data, no rendering
src/experiments/  60 small models as data: parameters, equation, outputs, mission
src/sim/          Laboratory models: pure functions with no React or three.js
src/engine/       Mastery, challenges, search, recommendations, tutor providers
src/store/        Zustand stores and the ProgressRepository interface
src/three/        Shared 3D kit and stage
src/visuals/      One scene per concept
src/labs/         The twelve laboratories and their shared frame
src/universe/     Planets, sky, camera flights, layout
src/pages, app, ui   Pages, app shell, controls
server/           Fastify server for the build and the tutor
tests/, e2e/      Vitest and Playwright
```

- **Add a concept:** add an entry in `src/content`, an experiment in `src/experiments` and a scene in `src/visuals`. The content tests report anything missing.
- **Use a backend:** implement `ProgressRepository` (`load`, `save`, `clear`) and pass it to `connectRepository`.
- **Use another tutor:** implement `TutorProvider`.

## Accuracy

Every concept lists its sources and says what is simplified, uncertain or debated. Each laboratory says what its model leaves out. The cell, memory, business and evolution models are illustrative: they show how factors interact, but their numbers are not measurements.

## Known limits

- The live connection to Claude has not been tested, because no credentials were available. The server is tested with a stand-in client.
- Frame rate has not been measured on real graphics hardware. If frames stay slow, the app switches to light graphics by itself. You can also choose this in Settings.
- Tested in Chromium only, at desktop size and with phone emulation. Not tested in Safari, in Firefox or on real devices.
- Progress is stored in one browser. There are no accounts and no sync.
- Scenes are procedural and schematic. They are not anatomical or engineering-grade models.
- Content was written for this app and checked for consistency by tests, but no subject expert has reviewed it.
- English only, and no sound.
