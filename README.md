# Flipora 2.0

**Flip. Match. Master.**

A modern, responsive memory matching game built with React, featuring multiple difficulty levels, animated cards and performance tracking.

## Game modes

| Mode | Rules |
| --- | --- |
| Classic | Match all pairs at your own pace. The clock starts on your first flip. Successful runs can improve your saved best time and lowest move count independently. |
| Time Attack | Start with 60 seconds. Each match adds 3 seconds. Match every pair before time runs out. |
| Survival | Start with five lives and lose one per incorrect pair. Clear the board before losing the last life. |
| Endless | Clear successive boards of 6, 8, and then 12 pairs. Lives start in round two and timed rounds begin in round three. Score 100 points per match multiplied by the round number. Play until you lose or end the session. |
| Flash Memory | Memorize face-up cards for three seconds. The game clock starts when the preview ends. |
| Chaos | After every five attempts, unmatched cards shuffle once the current pair has resolved. Matched cards stay in place. |
| Custom Game | Choose 6, 8, or 12 pairs. Add any combination of a 10–180 second countdown, 1–10 lives, a 1–10 second preview, and shuffling every 1–15 attempts. |

Choose **Game modes** to open the mode picker or **Play Classic** to start from home. Each pair attempt costs one move. Matching cards stay visible and ordinary mismatches close after 800 milliseconds of active play. Pause conceals the board and freezes the active game timers. Restart starts a fresh board with the same rules.

The app supports keyboard navigation and reduced motion, includes synthesized sound effects, and preserves Classic personal bests, sound preference, and last selected difficulty in LocalStorage.

## Stack

React, Vite, JavaScript, Tailwind CSS, Framer Motion, Lucide React, LocalStorage, Web Audio API, and Vitest. Outfit and Inter are bundled locally.

## Get started

Use Node.js 22.12+ or 24+ with npm.

```sh
npm ci
npm run dev
npm run test
```

On Windows PowerShell with script execution disabled, substitute `npm.cmd` for `npm`.

## Production build

```sh
npm run build
npm run preview
```

Deploy the generated `dist/` directory to a static host. The preview command serves the build locally.

## Project structure

| Path | Purpose |
| --- | --- |
| `index.html` | Application entry point and page metadata |
| `public/flipora.svg` | Logo and favicon |
| `src/main.jsx` | Welcome, board, and results screens and the game session lifecycle |
| `src/ModeScreens.jsx` | Mode picker, difficulty controls, and Custom Game setup |
| `src/modes.js` | Mode metadata, rule presets, round scaling, and Custom Game validation |
| `src/game.js` | Shared state transitions, deck generation, and deadline scheduling |
| `src/preferences.js` | Local settings, records, and synthesized audio |
| `src/styles.css` | Tailwind import, visual styles, and responsive layouts |
| `src/game.test.js` | Classic regression and Phase 1 rule and timer tests |
| `vite.config.js` | Vite, React, and Tailwind setup |
| `PRD.md` | Product requirements and acceptance criteria |

Released under the [MIT license](LICENSE).
