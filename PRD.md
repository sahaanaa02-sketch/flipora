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
