import { difficulties, gameRules } from './modes.js'

export { difficulties } from './modes.js'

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

export function createGame(difficulty, random, { mode = 'classic', settings, now = 0 } = {}) {
  return startRound({
    mode, difficulty, settings, round: 1, score: 0, moves: 0, elapsed: 0, totalMatched: 0,
  }, now, random)
}

function startRound(game, now, random) {
  const rules = gameRules(game.mode, game.difficulty, game.settings, game.round)
  const phase = rules.preview ? 'preview' : rules.countdown !== null ? 'playing' : 'ready'
  return {
    ...game, rules, phase, cards: createDeck(rules.difficulty, random), open: [], matched: [],
    lives: rules.lives, budget: rules.countdown, roundStarted: game.elapsed,
    startedAt: phase === 'playing' ? now : null, phaseAt: rules.preview ? now + rules.preview : null,
    mismatchAt: null, paused: false, outcome: null, won: false,
  }
}

export function elapsedTime(game, now) {
  return game.elapsed + (game.startedAt === null ? 0 : Math.max(0, now - game.startedAt))
}

export function remainingTime(game, now) {
  return game.budget === null ? null : Math.max(0, game.budget - (elapsedTime(game, now) - game.roundStarted))
}

export function canSelect(game) {
  return (game.phase === 'ready' || game.phase === 'playing') && game.open.length < 2
}

export function isFinished(game) {
  return game.phase === 'won' || game.phase === 'lost'
}

function finish(game, now, reason) {
  const won = reason === 'clear'
  return {
    ...game, phase: won ? 'won' : 'lost', won, reason, elapsed: elapsedTime(game, now),
    startedAt: null, phaseAt: null, mismatchAt: null, paused: false,
    outcome: won ? 'win' : reason === 'ended' ? null : 'loss',
  }
}

function maybeShuffle(game, now) {
  if (!game.rules.shuffle || game.moves % game.rules.shuffle !== 0) return game
  return { ...game, phase: 'shuffling', phaseAt: now + 520 }
}

export function selectCard(game, id, now) {
  if (nextDeadline(game) <= now) return advanceGame(game, now)
  if (!canSelect(game) || game.open.includes(id) || game.matched.includes(id)) return game
  const card = game.cards.find((entry) => entry.id === id)
  if (!card) return game

  const startedAt = game.startedAt ?? now
  const open = [...game.open, id]
  const current = { ...game, open, startedAt, phase: 'playing' }
  if (open.length === 1) return { ...current, outcome: 'flip' }

  current.moves += 1
  const first = game.cards.find((entry) => entry.id === open[0])
  if (first.symbol !== card.symbol) {
    const lives = game.lives === null ? null : game.lives - 1
    const miss = { ...current, lives, outcome: 'miss', mismatchAt: now + 800 }
    return lives === 0 ? finish(miss, now, 'lives') : miss
  }

  const matched = [...game.matched, ...open]
  const next = {
    ...current, matched, open: [], outcome: 'match', totalMatched: game.totalMatched + 1,
    budget: game.budget === null ? null : game.budget + game.rules.bonus,
    score: game.mode === 'endless' ? game.score + 100 * game.round : game.score,
  }
  if (matched.length < game.cards.length) return maybeShuffle(next, now)
  if (game.mode !== 'endless') return finish(next, now, 'clear')
  return {
    ...next, phase: 'round-complete', phaseAt: now + 1300, outcome: 'win',
    elapsed: elapsedTime(next, now), startedAt: null,
  }
}

export function resolveMismatch(game, now) {
  if (game.paused || game.mismatchAt === null || now < game.mismatchAt) return game
  return maybeShuffle({ ...game, open: [], mismatchAt: null, outcome: null }, now)
}

function countdownDeadline(game) {
  return game.startedAt === null || game.budget === null ? Infinity :
    game.startedAt + remainingTime(game, game.startedAt)
}

export function nextDeadline(game) {
  if (game.paused || isFinished(game)) return Infinity
  return Math.min(countdownDeadline(game), game.phaseAt ?? Infinity, game.mismatchAt ?? Infinity)
}

export function advanceGame(game, now, random) {
  const deadline = nextDeadline(game)
  if (!Number.isFinite(deadline) || deadline > now) return game
  if (countdownDeadline(game) === deadline) {
    return finish({ ...game, budget: elapsedTime(game, deadline) - game.roundStarted }, deadline, 'time')
  }
  if (game.mismatchAt === deadline) return resolveMismatch(game, now)
  if (game.phase === 'preview') {
    return { ...game, phase: 'playing', phaseAt: null, startedAt: deadline }
  }
  if (game.phase === 'round-complete') return startRound({ ...game, round: game.round + 1 }, now, random)

  const movable = shuffle(game.cards.filter(({ id }) => !game.matched.includes(id)), random)
  const cards = game.cards.map((card) => game.matched.includes(card.id) ? card : movable.shift())
  return { ...game, phase: 'playing', phaseAt: null, cards, outcome: null }
}

export function pauseGame(game, now) {
  let current = game
  while (nextDeadline(current) <= now) current = advanceGame(current, now)
  if (current.paused || isFinished(current)) return current
  return {
    ...current, outcome: null, phase: 'paused', paused: true, resumePhase: current.phase, pausedAt: now,
    clockWasRunning: current.startedAt !== null, elapsed: elapsedTime(current, now), startedAt: null,
  }
}

export function resumeGame(game, now) {
  if (!game.paused) return game
  const delay = now - game.pausedAt
  return {
    ...game, phase: game.resumePhase, paused: false, startedAt: game.clockWasRunning ? now : null,
    phaseAt: game.phaseAt === null ? null : game.phaseAt + delay,
    mismatchAt: game.mismatchAt === null ? null : game.mismatchAt + delay,
  }
}

export function endSession(game, now) {
  return game.mode === 'endless' && !isFinished(game) ? finish(game, now, 'ended') : game
}

export function scheduleGame(game, onAdvance, clock = performance, timers = globalThis) {
  const deadline = nextDeadline(game)
  if (!Number.isFinite(deadline)) return undefined
  let timer
  function wake() {
    const now = clock.now()
    const next = advanceGame(game, now)
    if (next === game) {
      timer = timers.setTimeout(wake, Math.max(0, Math.ceil(deadline - now)))
    } else {
      onAdvance(next)
    }
  }
  timer = timers.setTimeout(wake, Math.max(0, Math.ceil(deadline - clock.now())))
  return () => timers.clearTimeout(timer)
}

export function formatTime(milliseconds) {
  const seconds = Math.floor(milliseconds / 1000)
  return [Math.floor(seconds / 60), seconds % 60]
    .map((part) => String(part).padStart(2, '0')).join(':')
}

export function formatCountdown(milliseconds) {
  return formatTime(Math.ceil(milliseconds / 1000) * 1000)
}
