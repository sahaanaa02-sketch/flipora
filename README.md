# Flipora

**Flip. Match. Master.**

A modern, responsive memory matching game built with React, featuring multiple difficulty levels, animated cards and performance tracking.

## Features

- Easy (12 cards, 6 pairs), Medium (16 cards, 8 pairs), and Hard (24 cards, 12 pairs)
- 3D card flips, a progress bar, and live time and move counters
- Pause and resume with a concealed board, plus instant restart
- Independent best time and fewest moves for each difficulty
- Synthesized sound effects with a saved toggle
- Keyboard controls, visible focus indicators, and reduced-motion support

## Game rules

Choose a difficulty and start the game. The timer starts when you flip your first card. Select two cards to make one move. Matching cards stay visible. Other cards flip back after 800 milliseconds. Find every pair to finish the game and save any personal bests.

## Stack

React, Vite, JavaScript, Tailwind CSS, Framer Motion, Lucide React, LocalStorage, Web Audio API, and Vitest. Outfit and Inter are bundled locally.

## Get started

Use Node.js 22.12+ or 24+ with npm.

```sh
npm ci
npm run dev
```

Use `npm run test` to run the Vitest suite. On Windows PowerShell with script execution disabled, substitute `npm.cmd` for `npm`.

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
| `src/main.jsx` | Screen components and game lifecycle |
| `src/game.js` | Deck generation, game rules, and clock |
| `src/preferences.js` | Local settings, records, and synthesized audio |
| `src/styles.css` | Tailwind import, visual styles, and responsive layouts |
| `src/game.test.js` | Unit tests |
| `vite.config.js` | Vite, React, and Tailwind setup |
| `PRD.md` | Product requirements and acceptance criteria |

Released under the [MIT license](LICENSE).
