# Block Playground

A responsive, Scratch-inspired visual coding studio built with React, TypeScript, Vite, and TailwindCSS. It includes a draggable block editor, sprite stage, per-sprite scripts, and a live collision-driven script swap demonstration. Block Playground is an independent project and is not affiliated with or endorsed by MIT or Scratch.

## Setup

```bash
npm install
npm start
```

The development server is available at [http://localhost:3000](http://localhost:3000). Run `npm run typecheck` to check TypeScript, `npm test` for the unit tests, `npm run lint` for ESLint, and `npm run build` for a production build.

## Architecture

- `src/types/` defines the typed block, sprite, point, and speech-bubble models.
- `src/components/BlockPalette.tsx` provides Motion, Looks, and Control blocks. `ScriptWorkspace.tsx` renders editable blocks, supports palette drops, reordering, and nesting in Repeat containers.
- `src/components/Stage.tsx` draws the coordinate stage, SVG characters, speech/thought bubbles, sprite controls, and drag positioning.
- `src/engine/scriptRunner.ts` executes scripts sequentially. Repeat blocks recursively execute their children; motion is animated in short frames; all waits observe an `AbortSignal`.
- `src/hooks/useScriptExecution.ts` owns concurrent sprite runners, cancellation, reset snapshots, collision polling, script swapping, and collision cooldowns, keeping execution concerns separate from the UI.
- `src/utils/collision.ts` contains distance-based pair detection and separation nudges. While scripts run, the app polls sprite positions, swaps the two colliding scripts, aborts their previous runners, and starts the swapped scripts immediately. A per-pair cooldown remains active until the sprites separate, preventing repeated swaps while overlapping.
- Unit tests cover immutable nested block updates, collision detection/separation (including coincident sprites), movement/clamping, Repeat execution, and cancellation of timed blocks.

## Collision demo

Choose **Load Collision Demo** to set Cat at `(-100, 0)` with a repeated `Move 10 steps` and Buddy at `(100, 0)` with a repeated `Move -10 steps`. Press **Play** to run both scripts concurrently. When they meet, the scripts swap, the sprites receive a small separation nudge, and the stage highlights the collision. **Reset** aborts active runners and restores the positions and directions captured when Play began.
