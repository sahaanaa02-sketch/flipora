export const difficulties = {
  easy: { label: 'Easy', pairs: 6, description: 'A quick warm-up' },
  medium: { label: 'Medium', pairs: 8, description: 'A balanced challenge' },
  hard: { label: 'Hard', pairs: 12, description: 'The ultimate memory test' },
}

export function shuffle(cards, random = Math.random) {
  const result = [...cards]
  for (let index = result.length - 1; index > 0; index -= 1) {
    const other = Math.floor(random() * (index + 1))
    ;[result[index], result[other]] = [result[other], result[index]]
  }
  return result
}

export function createDeck(difficulty, random) {
  const { pairs } = difficulties[difficulty]
  const cards = Array.from({ length: pairs * 2 }, (_, id) => ({
    id,
    symbol: Math.floor(id / 2),
  }))
  return shuffle(cards, random)
}

export function createGame(difficulty, random) {
  return {
    cards: createDeck(difficulty, random),
    open: [],
    matched: [],
    moves: 0,
    elapsed: 0,
    startedAt: null,
    paused: false,
    mismatchAt: null,
    mismatchRemaining: null,
    outcome: null,
    won: false,
  }
}

export function elapsedTime(game, now) {
  return game.elapsed + (game.startedAt === null ? 0 : now - game.startedAt)
}

export function selectCard(game, id, now) {
  if (game.paused || game.won || game.open.length === 2 ||
      game.open.includes(id) || game.matched.includes(id)) return game
  const card = game.cards.find((entry) => entry.id === id)
  if (!card) return game

  const startedAt = game.startedAt ?? now
  const open = [...game.open, id]
  if (open.length === 1) return { ...game, open, startedAt, outcome: 'flip' }

  const moves = game.moves + 1
  const first = game.cards.find((entry) => entry.id === open[0])
  if (first.symbol !== card.symbol) {
    return { ...game, open, moves, startedAt, mismatchAt: now + 800, outcome: 'miss' }
  }

  const matched = [...game.matched, ...open]
  const won = matched.length === game.cards.length
  return {
    ...game, open: [], matched, moves, won,
    startedAt: won ? null : startedAt,
    elapsed: won ? elapsedTime(game, now) : game.elapsed,
    outcome: won ? 'win' : 'match',
  }
}

export function resolveMismatch(game, now) {
  if (game.paused || game.mismatchAt === null || now < game.mismatchAt) return game
  return { ...game, open: [], mismatchAt: null }
}

export function pauseGame(game, now) {
  if (game.paused || game.won) return game
  const current = resolveMismatch(game, now)
  return {
    ...current, paused: true, elapsed: elapsedTime(current, now),
    startedAt: null, mismatchAt: null,
    mismatchRemaining: current.mismatchAt === null ? null : current.mismatchAt - now,
  }
}

export function resumeGame(game, now) {
  if (!game.paused) return game
  return {
    ...game, paused: false, startedAt: game.moves || game.open.length ? now : null,
    mismatchAt: game.mismatchRemaining === null ? null : now + game.mismatchRemaining,
    mismatchRemaining: null,
  }
}

export function formatTime(milliseconds) {
  const seconds = Math.floor(milliseconds / 1000)
  return [Math.floor(seconds / 60), seconds % 60]
    .map((part) => String(part).padStart(2, '0')).join(':')
}
