# Flipora 2.0 product requirements

## Phase 1 objective

Extend the original memory game into seven single-player modes with one board and rule engine. Keep the existing dark theme, brand assets, keyboard support, and Classic records.

## Player flow

1. Start Classic from home or choose a mode from the game mode picker.
2. Select a difficulty or configure Custom Game options where applicable. Endless starts with its first board.
3. Use the board HUD to track moves, matches, time, lives, and round information. Pause, resume, or restart as needed.
4. Review the outcome, then replay the same settings, change mode, or return home.

## Modes and completion

| Mode | Phase 1 acceptance criteria |
| --- | --- |
| Classic | Easy, Medium, and Hard support 6, 8, and 12 pairs. Completed runs can update the original personal-best records. |
| Time Attack | Start at 60 seconds and add 3 seconds per match. Warn below 10 seconds and lose at zero. |
| Survival | Start with five lives, lose one per mismatch, and end immediately at zero. Show remaining lives in results. |
| Endless | Start with six pairs, increase to eight in round two and cap at twelve from round three. Add lives in round two and a countdown from round three. Carry forward score, matched pairs, moves, and elapsed play time. Report the highest round reached and score on loss or voluntary completion. |
| Flash Memory | Reveal the board for three active seconds, block flips during that time, then hide cards and start play timing. |
| Chaos | Shuffle unmatched cards every five completed attempts after pair resolution. During the transition, block card input and keep matched cards fixed. |
| Custom Game | Validate board sizes and all enabled countdown, lives, preview, and shuffle values before creating a session. |

## Shared behavior

- The engine supports ready, preview, playing, paused, shuffling, round complete, won, and lost phases.
- The first eligible deadline drives each scheduled transition. A pause freezes active timers and hides the board. Restart and navigation discard pending work.
- Only a valid second flip counts as a move. Matches stay visible, and ordinary mismatches close after 800 milliseconds of active play.
- Results show the mode, difficulty, time played, moves, matched pairs, and any applicable lives, countdown, round, score, or Classic best.
- Layouts support desktop, laptop, tablet, and mobile. Controls remain keyboard accessible, and reduced-motion preferences control game animations.
- The application remains a static, single-player game and preserves its LocalStorage format.

## Verification

Run `npm ci`, `npm run test`, and `npm run build`. Use `npm run dev` for browser checks of the mode picker, active boards, results, and responsive layouts.

## Phase 2 progression and rewards

- Adventure has 20 levels split across The Beginning, The Time Trial, The Survivor, and Memory Master. The [README](README.md#adventure-levels) lists the rule presets. Only the first uncleared level and all cleared levels are playable. Each completed level retains its best 1?3 stars and first clear date. Level 20 has its own celebration.
- Successful clears award XP and coins by board size. The first Adventure clear, perfect unassisted victories, and newly unlocked achievements add bonuses. Endless settles each completed round independently. Failed or abandoned sessions earn no base victory reward.
- The player level starts at 1 and advances every 250 XP. Seven separate ranks use fixed XP thresholds. The home screen displays rank progress, and rank changes surface in notifications and results.
- Each match adds 100 score plus 10 per preceding match in the current streak. A miss or new round resets the combo. Session score and highest combo survive Endless round changes.
- Stars use accuracy thresholds of 80% and 50%. Assisted success is capped at two stars. The original Classic bests are eligible for updates only from unassisted wins.
- The 16 achievement badges have data-driven thresholds, progress indicators, dates, and one-time rewards. The [README](README.md#progression-and-rewards) lists the conditions and economy values.
- Hint, Extra Time, Reveal All, and Extra Life follow the [power-up rules](README.md#power-ups). A session allows up to three successfully activated purchases. Pending reveals block gameplay and clean up on restart, exit, or expiration.
- The separate versioned save records wallet, XP, game totals, Adventure progress, badge dates, and one receipt per terminal session or completed Endless round. Settlement is idempotent, and existing Classic preferences retain their storage key.

## Phase 3 player experience and engagement

- The dashboard provides live navigation into the profile, Quick Play, game modes, Adventure, Daily Challenge, achievements, Theme Store, history, personal leaderboard, analytics, and settings.
- The [Theme Store catalogue](README.md#player-dashboard-and-theme-store) includes nine complete decks. Space is free. Purchase confirmation and the existing wallet govern unlocks, and an owned deck can equip for free.
- Daily challenges rotate between five existing modes. The starting local date pins the rules and deck placement. The first clear pays 150 XP and 100 coins. Streak milestones at 3, 7, 14, and 30 consecutive dates each settle once.
- Local profiles support eight avatars, display-name validation, rank and wallet access, lifetime statistics, and recently unlocked achievements.
- History records up to 200 sessions. Personal top-ten rankings persist independently and compare matching modes, difficulty, rules, and assistance. Analytics identifies the recorded date range and separates chart samples from lifetime totals.
- Settings exposes three original music styles, independent music and effects controls, default difficulty, reduced motion, and confirmed reset. Audio starts after a gesture and background playback stops while the tab is hidden.
- Version 2 progression storage validates and preserves earlier data and keeps history and ranking retention bounded. Features run from loaded static assets and depend on the browser clock and storage. See [storage and offline behavior](README.md#browser-storage-and-offline-use).
- Run `npm run test` and `npm run build` before release. Browser acceptance covers deck preview and equipping, local midnight rollover, profile editing, assisted ranking filters, audio activation and volume, responsive navigation, and reset cancellation.

## Phase 4 release criteria

- The dashboard prioritizes Quick Play, Adventure, and Daily Challenge, with persisted player rank, wallet, achievements, and personal statistics.
- Desktop navigation shows the main destinations. A keyboard-operable menu exposes all secondary screens and contains primary navigation on narrow viewports. The catalogue links to all nine modes through their existing entry points.
- Active games request confirmation before leaving, restarting, or ending an Endless run. The in-app prompt pauses progression and leaves the same board in place when dismissed. Browser reload and tab exit use the browser's native warning where supported.
- The board retains its layout while preview, mismatch, shuffle, and power-up messages change. Successful and incorrect pairs include non-colour feedback. Results prioritize the next Adventure level when one is available.
- The build loads activity screens on demand and uses the animation feature bundle needed by the app. A countdown refresh updates the timer display without re-rendering every card.
- Release verification includes the full Vitest suite, a clean static Vite build, and representative browser checks of gameplay, active-session safeguards, controls, responsive layouts, and data after refresh.
- Deploy as a Vite static build to Vercel using the repository root, `npm run build`, and `dist`. See the [README deployment instructions](README.md#deploy-to-vercel).
