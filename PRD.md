# Flipora product requirements

## Objective

Create a fast, approachable browser memory game that players can replay to improve their time or move count.

## Player flow

1. On the welcome screen, review the rules and personal bests, choose a difficulty, and start a game.
2. Flip two cards per attempt. Track completion time, moves, and matched pairs. Pause to hide the board or restart with a fresh shuffle.
3. After matching every pair, review the result and any personal best. Replay, change difficulty, or return home.

## Difficulty

| Level | Cards | Pairs | Desktop board |
| --- | --- | --- | --- |
| Easy | 12 | 6 | 4 columns by 3 rows |
| Medium | 16 | 8 | 4 columns by 4 rows |
| Hard | 24 | 12 | 6 columns by 4 rows |

## Acceptance criteria

- Each shuffled deck contains exactly two copies of each symbol with unique card IDs.
- The first flip starts the clock. The second flip counts as one move. Invalid selections leave the state unchanged.
- Matches stay visible. A mismatch stays visible for 800 milliseconds of active play and blocks additional flips until it closes.
- Pausing freezes the clock and pending mismatch countdown. Resuming restores the board and continues both. Restarting or leaving clears pending work.
- Victory freezes the clock and updates best time and lowest moves independently for the selected difficulty.
- The browser stores preferences and records locally. Gameplay continues if storage is unavailable.
- The UI supports keyboard navigation, hides face-down identities from assistive technology, respects reduced motion, and fits mobile layouts.
- The application is served as static assets with no server, account, or database.
