# Flipora 2.0

**Flip. Match. Master.**

A single-player memory game with nine modes, twenty Adventure levels, a daily puzzle, unlockable decks, and a local player profile. Match cards for a quick round or follow your performance across longer sessions.

## Game modes

| Mode | Rules |
| --- | --- |
| Classic | Match all pairs at your own pace. The clock starts on your first flip. Successful runs can improve your saved best time and lowest move count independently. |
| Time Attack | Start with 60 seconds. Each match adds 3 seconds. Match every pair before time runs out. |
| Survival | Start with five lives and lose one per incorrect pair. Clear the board before losing the last life. |
| Endless | Clear successive boards of 6, 8, and then 12 pairs. Lives start in round two and timed rounds begin in round three. Build a cumulative score with match combos. Play until you lose or end the session. |
| Flash Memory | Memorize face-up cards for three seconds. The game clock starts when the preview ends. |
| Chaos | After every five attempts, unmatched cards shuffle once the current pair has resolved. Matched cards stay in place. |
| Custom Game | Choose 6, 8, or 12 pairs. Add any combination of a 10–180 second countdown, 1–10 lives, a 1–10 second preview, and shuffling every 1–15 attempts. |
| Adventure | Clear twenty sequential levels across four stages with fixed rules. Start or replay from the Adventure map. |

Choose **Game modes** to open the mode picker or **Play Classic** to start from home. Each pair attempt costs one move. Matching cards stay visible and ordinary mismatches close after 800 milliseconds of active play. Pause conceals the board and freezes the active game timers. Restart starts a fresh board with the same rules.

The app supports keyboard navigation and reduced motion, includes synthesized sound effects, and preserves Classic personal bests, sound preference, and last selected difficulty in LocalStorage.

## Adventure levels

Only Level 1 starts unlocked. Each clear opens the next level. Replay a cleared level to improve its best stars. The map shows 20 level clears and up to 60 stars. A dash means the level has no time or life limit.

| Stage | Level | Pairs | Seconds | Lives | Preview | Shuffle |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| The Beginning | 1 | 6 | ? | ? | ? | ? |
| The Beginning | 2 | 6 | 90 | ? | ? | ? |
| The Beginning | 3 | 8 | ? | ? | ? | ? |
| The Beginning | 4 | 8 | 90 | ? | ? | ? |
| The Beginning | 5 | 8 | ? | 6 | ? | ? |
| The Time Trial | 6 | 6 | 45 | ? | ? | ? |
| The Time Trial | 7 | 8 | 60 | ? | ? | ? |
| The Time Trial | 8 | 8 | 50 | ? | ? | ? |
| The Time Trial | 9 | 12 | 100 | ? | ? | ? |
| The Time Trial | 10 | 12 | 80 | ? | ? | ? |
| The Survivor | 11 | 6 | ? | 4 | ? | ? |
| The Survivor | 12 | 8 | ? | 5 | ? | ? |
| The Survivor | 13 | 8 | ? | 4 | ? | ? |
| The Survivor | 14 | 12 | ? | 6 | ? | ? |
| The Survivor | 15 | 12 | ? | 5 | ? | ? |
| Memory Master | 16 | 8 | 60 | ? | 3 s | ? |
| Memory Master | 17 | 8 | ? | ? | ? | 5 moves |
| Memory Master | 18 | 12 | ? | 6 | 3 s | ? |
| Memory Master | 19 | 12 | 100 | ? | ? | 6 moves |
| Memory Master | 20 | 12 | 120 | 7 | 3 s | ? |

## Progression and rewards

| Event | XP | Coins |
| --- | ---: | ---: |
| Easy victory or completed 6-pair Endless round | 50 | 20 |
| Medium victory or completed 8-pair Endless round | 100 | 40 |
| Hard victory or completed 12-pair Endless round | 150 | 60 |
| First clear of an Adventure level | +100 | +50 |
| Perfect victory with zero misses and zero power-ups | +50 | +25 |
| Achievement unlock | +25 | +20 |

A player starts at Level 1 and gains one level per 250 XP. Rank thresholds are Beginner (0), Memory Explorer (500), Quick Thinker (1,000), Memory Specialist (2,500), Memory Expert (5,000), Memory Master (10,000), and Memory Legend (20,000).

A match earns 100 points plus 10 for each immediately preceding match in the streak. A miss resets the combo. Endless starts each round with a fresh combo and retains cumulative score and earned round rewards. A successful unassisted game earns three stars at 80% accuracy or higher. At least 50% accuracy earns two, and other successful games earn one. Failed and abandoned games earn zero stars. Accuracy is successful pairs divided by completed attempts.

The 16 badges cover victories (1, 5, 10, 25, and 50), a perfect victory, a Classic Easy win in 30 seconds without power-ups, combos of 3, 5, and 10, Adventure clears of levels 1, 5, 10, and 20, 500 lifetime coins, and 5,000 XP.

## Power-ups

| Power-up | Coins | Effect |
| --- | ---: | --- |
| Hint | 20 | Reveal one unmatched pair for 1.5 seconds. |
| Extra Time | 30 | Add 10 seconds to an active countdown. |
| Reveal All | 50 | Reveal every unmatched card for 2 seconds. |
| Extra Life | 40 | Restore one lost life, up to the starting limit. |

Each session allows three uses, including all Endless rounds combined. Powers activate between pair attempts. Active countdowns keep running during temporary reveals, and pausing freezes them. An assisted result remains eligible for ordinary victory rewards and up to two stars. Classic personal bests require unassisted play.

## Dashboard, navigation, and Theme Store

Quick Play starts Classic at the selected difficulty. The dashboard highlights Adventure, Daily Challenge, the player wallet, recent achievements, and personal statistics. The navigation menu links to the profile, achievements, Theme Store, history, personal leaderboard, analytics, and settings. Restarting or leaving an active game asks for confirmation. Cancel to return to the same board and timer. The Player Profile supports a 1?24 character name, eight illustrated avatars, and lifetime totals.

| Theme | Price in virtual coins |
| --- | ---: |
| Space | Free |
| Animals | 100 |
| Food | 150 |
| Ocean | 200 |
| Fantasy | 300 |
| Technology | 400 |
| Nature | 450 |
| Sports | 500 |
| Gems | 750 |

Preview any deck before buying. Purchases require confirmation. Owned themes equip for free and work in every mode.

## Daily Challenge and streaks

The browser's local calendar selects a challenge each day. Its date seeds difficulty, card placement, and Chaos shuffles. Modes cycle through Classic, Time Attack, Survival, Flash Memory, and Chaos. A session keeps its starting date and rules if play crosses midnight. Its first successful clear grants 150 XP and 100 coins in addition to the usual victory rewards. Replays can still earn standard rewards.

Consecutive completed calendar dates increase the streak. Replays keep the same streak, and missing a date breaks it. The current streak remains available through the next calendar day. Milestones are awarded once per local profile.

| Consecutive days | XP | Coins |
| ---: | ---: | ---: |
| 3 | 50 | 25 |
| 7 | 100 | 50 |
| 14 | 200 | 100 |
| 30 | 500 | 250 |

## History, leaderboard, and analytics

- Game History stores the most recent 200 sessions, including defeats and sessions ended early. Filters and expandable details show the rules and outcome for each record.
- The Personal Leaderboard keeps top-ten rankings by compatible configuration and metric independently of recent history. Assisted runs, Adventure levels, custom rules, and distinct daily puzzles have separate lists.
- Performance Analytics distinguishes lifetime counters from the recorded sample. Use 7-day, 30-day, or all-recorded ranges for summary cards and charts. Completion-time trends use comparable winning runs.

## Audio and settings

Sound effects and background music have separate toggles and volume sliders. Music is off by default. Chill Focus, Cosmic Ambient, and Arcade Energy are generated with Web Audio after a user gesture. Music pauses while the tab is hidden. Settings also includes reduced motion, default difficulty, current theme, game instructions, and a confirmed local progress reset.

## Browser storage and offline use

The app needs no network APIs after the static assets load. It does not include an offline reload cache. The browser clock and LocalStorage drive the daily challenges and virtual wallet, so neither is tamper-proof. Saves are local to this browser and origin. The Personal Leaderboard ranks your own comparable runs locally. Simultaneous tabs can overwrite each other because browser storage has no atomic multi-tab transaction in this app.

The existing `flipora.preferences` key retains Classic bests, difficulty, and the effects toggle. The `flipora.progression` save migrates to schema 2 and preserves earlier lifetime progression and supported reward receipts. New sections store profile, themes, streaks, activity, and settings. History starts with Phase 3, so no historical sessions are inferred. Malformed fields fall back to validated defaults, and newer schema versions are protected against overwrites.

To bound storage, the app keeps 200 history records, 400 completed challenge dates, 1,500 recent settlement receipts on reload, and the 48 most recent Daily or Custom leaderboard configurations combined. Standard and Adventure rankings are retained independently of that pool. Lifetime totals and claimed milestones remain separate.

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

The build generates static files in `dist/`. Preview the result locally before uploading that directory to a static host.

## Deploy to Vercel

1. Import the repository into Vercel. Set the root directory to the repository root and select the **Vite** framework preset.
2. Use `npm ci` for installation, `npm run build` for the build command, and `dist` as the output directory. Use a Node.js version supported by `package.json`. This app has no environment variables to configure.
3. Open the resulting preview deployment and verify the favicon, dashboard, Quick Play, and an activity screen. Player data on the deployment belongs to that deployment's browser origin.

The app switches views inside one HTML entry point, so the current architecture needs no route rewrites or `vercel.json`. [Vercel Vite deployment documentation](https://vercel.com/docs/frameworks/frontend/vite)

## Release checks

Run `npm run test`, `npm run build`, and `npm run preview`. In the preview, check the dashboard, open the compact menu, play a round, cancel and confirm a restart, and inspect the results and the stored history. Check the 24-card board and secondary screens at 320, 375, 390, 768, 1024, 1440, and 1920 pixels, plus mobile landscape. Verify keyboard focus, reduced motion, audio after a user gesture, and social cards on the public deployment.

## Project structure

| Path | Purpose |
| --- | --- |
| `index.html` | Application entry point and page metadata |
| `public/flipora.svg` | Logo and favicon |
| `src/main.jsx` | App shell, dashboard hero, board, dialogs, results, and session lifecycle |
| `src/ModeScreens.jsx` | Mode picker, difficulty controls, and Custom Game setup |
| `src/modes.js` | Mode metadata, rule presets, round scaling, and Custom Game validation |
| `src/game.js` | Shared state transitions, deck generation, and deadline scheduling |
| `src/preferences.js` | Local settings, records, and synthesized audio |
| `src/adventure.js` | Adventure levels, stages, and unlock rules |
| `src/progression.js` | Save validation, XP, coins, ranks, stars, badges, and reward settlement |
| `src/ProgressionScreens.jsx` | Adventure map, achievements, wallet, rank, power-ups, and rewards UI |
| `src/progression.test.js` | Adventure, reward, power-up, and persistence tests |
| `src/themes.js` | Theme catalogue and profile input validation |
| `src/daily.js` | Seeded challenges, local calendar helpers, and streaks |
| `src/activity.js` | History records, comparable rankings, and analytics |
| `src/ExperienceScreens.jsx` | Dashboard, daily, profile, store, and settings |
| `src/ActivityScreens.jsx` | On-demand history, leaderboard, and analytics screens |
| `src/music.js` | Original background music and playback lifecycle |
| `src/experience.test.js` | Phase 3 storage, challenge, theme, and activity tests |
| `src/styles.css` | Tailwind import, visual styles, and responsive layouts |
| `src/game.test.js` | Classic regression and Phase 1 rule and timer tests |
| `vite.config.js` | Vite, React, and Tailwind setup |
| `PRD.md` | Product requirements and acceptance criteria |

Released under the [MIT license](LICENSE).
