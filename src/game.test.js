import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  activatePower, advanceGame, createDeck, createGame, difficulties, elapsedTime, endSession, hasActiveSession, nextDeadline, pauseGame,
  remainingTime, resolveMismatch, resumeGame, scheduleGame, selectCard, shuffle,
} from './game.js'
import { initialCustom, modes, validateCustom } from './modes.js'
import { loadPreferences, recordCompletion, savePreferences } from './preferences.js'

describe('deck generation', () => {
  it.each(Object.entries(difficulties))('creates the required pairs for %s', (difficulty, { pairs }) => {
    const deck = createDeck(difficulty)
    expect(deck).toHaveLength(pairs * 2)
    expect(new Set(deck.map(({ id }) => id)).size).toBe(pairs * 2)
    for (let symbol = 0; symbol < pairs; symbol += 1) {
      expect(deck.filter((card) => card.symbol === symbol)).toHaveLength(2)
    }
  })

  it('uses a Fisher–Yates permutation without modifying the input', () => {
    const input = [0, 1, 2, 3]
    expect(shuffle(input, () => 0)).toEqual([1, 2, 3, 0])
    expect(input).toEqual([0, 1, 2, 3])
  })
})

describe('gameplay', () => {
  it('ignores repeat flips, counts once per attempt and reveals matching cards permanently', () => {
    let game = createGame('easy')
    expect(elapsedTime(game, 90)).toBe(0)
    game = selectCard(game, 0, 100)
    expect(game.moves).toBe(0)
    expect(elapsedTime(game, 150)).toBe(50)
    expect(selectCard(game, 0, 200)).toBe(game)
    game = selectCard(game, 1, 300)
    expect(game.moves).toBe(1)
    expect(game.matched).toEqual([0, 1])
    expect(game.open).toEqual([])
    expect(selectCard(game, 0, 400)).toBe(game)
  })

  it('blocks a third flip and closes a mismatch after 800 ms', () => {
    const game = selectCard(selectCard(createGame('easy'), 0, 100), 2, 200)
    expect(game.open).toEqual([0, 2])
    expect(game.moves).toBe(1)
    expect(selectCard(game, 3, 250)).toBe(game)
    expect(resolveMismatch(game, 999)).toBe(game)
    const resolved = resolveMismatch(game, 1000)
    expect(resolved.open).toEqual([])
    expect(resolved.moves).toBe(1)
  })

  it('freezes the clock and mismatch countdown during pause', () => {
    const game = selectCard(selectCard(createGame('medium'), 0, 100), 2, 200)
    const paused = pauseGame(game, 500)
    expect(elapsedTime(paused, 5000)).toBe(400)
    expect(selectCard(paused, 5, 5000)).toBe(paused)
    expect(resolveMismatch(paused, 5000)).toBe(paused)
    const resumed = resumeGame(paused, 5100)
    expect(resolveMismatch(resumed, 5599)).toBe(resumed)
    expect(resolveMismatch(resumed, 5600).open).toEqual([])
    expect(elapsedTime(resumed, 5600)).toBe(900)
  })

  it('keeps the timer idle when pausing before a flip and resets state on restart', () => {
    const initial = createGame('hard')
    expect(elapsedTime(resumeGame(pauseGame(initial, 100), 200), 500)).toBe(0)
    const pending = selectCard(selectCard(initial, 0, 100), 2, 300)
    expect(pending.mismatchAt).toBe(1100)
    const restarted = createGame('hard')
    expect(resolveMismatch(restarted, 1200)).toBe(restarted)
    expect(restarted).toMatchObject({ moves: 0, elapsed: 0, open: [], matched: [], paused: false })
  })

  it.each(Object.entries(difficulties))('detects victory and stops the clock on %s', (difficulty, { pairs }) => {
    let game = createGame(difficulty)
    for (let id = 0; id < pairs * 2; id += 1) {
      expect(game.won).toBe(false)
      game = selectCard(game, id, 1000 + id * 100)
    }
    expect(game.won).toBe(true)
    expect(game.moves).toBe(pairs)
    expect(elapsedTime(game, 20000)).toBe((pairs * 2 - 1) * 100)
  })
})

describe('preferences', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('persists settings and keeps time and move records independently', () => {
    let value = null
    vi.stubGlobal('localStorage', {
      setItem: (_key, next) => { value = next },
      getItem: () => value,
    })
    expect(loadPreferences()).toEqual({ difficulty: 'easy', sound: true, records: {} })
    const first = recordCompletion({}, 'easy', 15000, 8)
    const next = recordCompletion(first.records, 'easy', 20000, 7)
    expect(next.best).toBe(true)
    const slower = recordCompletion(next.records, 'easy', 25000, 9)
    expect(slower.best).toBe(false)
    const preferences = { difficulty: 'hard', sound: false, records: slower.records }
    savePreferences(preferences)
    expect(loadPreferences()).toEqual({
      difficulty: 'hard', sound: false, records: { easy: { time: 15000, moves: 7 } },
    })
  })

  it('handles invalid data and restricted storage', () => {
    const getItem = vi.fn()
      .mockReturnValueOnce('broken')
      .mockReturnValueOnce('{"difficulty":"other","sound":"off","records":{"easy":{"time":-1,"moves":2}}}')
      .mockImplementation(() => { throw new Error('Restricted') })
    vi.stubGlobal('localStorage', { getItem, setItem: () => { throw new Error('Restricted') } })
    for (let attempt = 0; attempt < 3; attempt += 1) {
      expect(loadPreferences()).toEqual({ difficulty: 'easy', sound: true, records: {} })
    }
    expect(() => savePreferences({})).not.toThrow()
  })
})

describe('Phase 1 modes', () => {
  function start(mode, settings, difficulty = 'easy') {
    return createGame(difficulty, () => 0, { mode, settings, now: 1000 })
  }

  function pair(game, first, second, now) {
    return selectCard(selectCard(game, first, now), second, now + 1)
  }

  it('starts Time Attack at 60 seconds, awards a bonus and rejects a flip at expiration', () => {
    const initial = start('time')
    expect(remainingTime(initial, 1000)).toBe(60000)
    expect(remainingTime(initial, 2000)).toBe(59000)
    const match = pair(initial, 0, 1, 2000)
    expect(remainingTime(match, 2001)).toBe(61999)
    const lost = selectCard(match, 2, 64000)
    expect(lost).toMatchObject({ phase: 'lost', reason: 'time', totalMatched: 1, moves: 1, elapsed: 63000 })
    expect(remainingTime(lost, 70000)).toBe(0)
  })

  it('deducts one life per miss and loses on the fifth miss', () => {
    let game = start('survival')
    for (let attempt = 0; attempt < 5; attempt += 1) {
      const now = 1100 + attempt * 1000
      game = pair(game, 0, 2, now)
      expect(game.lives).toBe(4 - attempt)
      expect(game.moves).toBe(attempt + 1)
      game = advanceGame(game, now + 900)
    }
    expect(game).toMatchObject({ phase: 'lost', reason: 'lives', lives: 0 })
    expect(selectCard(game, 1, 7000)).toBe(game)
  })

  it.each(['time', 'survival', 'flash', 'chaos', 'custom'])('can win %s on the shared board', (mode) => {
    let game = start(mode, initialCustom)
    game = advanceGame(game, 4000)
    for (let id = 0; id < 12; id += 2) {
      game = pair(game, id, id + 1, 4100 + id * 1000)
      game = advanceGame(game, 4900 + id * 1000)
    }
    expect(game).toMatchObject({ phase: 'won', totalMatched: 6, moves: 6 })
  })

  it('moves Endless through bounded rounds and retains cumulative score and moves', () => {
    let game = start('endless')
    let now = 1100
    for (const [round, pairs] of [[1, 6], [2, 8], [3, 12], [4, 12]]) {
      expect(game.round).toBe(round)
      expect(game.cards).toHaveLength(pairs * 2)
      for (let id = 0; id < pairs * 2; id += 2) {
        game = pair(game, id, id + 1, now)
        now += 10
      }
      expect(game.phase).toBe('round-complete')
      expect(selectCard(game, 0, now)).toBe(game)
      now += 1400
      game = advanceGame(game, now, () => 0)
      now += 10
    }
    expect(game).toMatchObject({ round: 5, moves: 38, totalMatched: 38, score: 5550, lives: 5 })
    expect(game.budget).toBe(70000)
    expect(endSession(game, now)).toMatchObject({ phase: 'lost', reason: 'ended', round: 5, score: 5550 })
  })

  it('blocks Flash Memory input, freezes the preview on pause and starts timing at concealment', () => {
    const game = start('flash', null, 'hard')
    expect(game.cards).toHaveLength(24)
    expect(selectCard(game, 0, 3999)).toBe(game)
    const paused = pauseGame(game, 2000)
    expect(advanceGame(paused, 9000)).toBe(paused)
    const resumed = resumeGame(paused, 9000)
    expect(nextDeadline(resumed)).toBe(11000)
    const playing = advanceGame(resumed, 11000)
    expect(playing).toMatchObject({ phase: 'playing', startedAt: 11000 })
    expect(elapsedTime(playing, 11500)).toBe(500)
    expect(selectCard(playing, 0, 11500).open).toEqual([0])
  })

  it('shuffles only after the fifth mismatch resolves and preserves matched positions', () => {
    let game = pair(start('chaos'), 0, 1, 1100)
    for (let move = 2; move <= 5; move += 1) {
      const now = move * 1000
      game = pair(game, 2, 4, now)
      if (move < 5) game = advanceGame(game, now + 801)
    }
    expect(game.phase).toBe('playing')
    expect(advanceGame(game, 5800)).toBe(game)
    const shuffling = advanceGame(game, 5801)
    expect(shuffling).toMatchObject({ phase: 'shuffling', open: [], moves: 5 })
    expect(selectCard(shuffling, 5, 6000)).toBe(shuffling)
    const shuffled = advanceGame(shuffling, 6321, () => 0)
    expect(shuffled.cards).not.toEqual(game.cards)
    game.cards.forEach((card, index) => {
      if (card.id < 2) expect(shuffled.cards[index]).toBe(card)
    })
    expect(shuffled).toMatchObject({ phase: 'playing', matched: [0, 1], moves: 5, startedAt: 1100 })
    expect(shuffled.cards.map(({ id }) => id).sort()).toEqual(game.cards.map(({ id }) => id).sort())
  })

  it('shuffles immediately after a fifth attempt that matches without clearing the board', () => {
    let game = start('chaos')
    for (let id = 0; id < 10; id += 2) game = pair(game, id, id + 1, 1100 + id * 100)
    expect(game).toMatchObject({ phase: 'shuffling', totalMatched: 5, moves: 5 })
  })

  it('validates and combines custom settings before creating a game', () => {
    const custom = {
      pairs: 8, countdown: { enabled: true, value: 30 }, lives: { enabled: true, value: 2 },
      preview: { enabled: true, value: 4 }, shuffle: { enabled: true, value: 1 },
    }
    expect(validateCustom(custom)).toBe(true)
    for (const invalid of [{ ...custom, pairs: 7 }, { ...custom, countdown: { enabled: true, value: 0 } },
      { ...custom, lives: { enabled: true, value: 2.5 } }, { ...custom, preview: null },
      { ...custom, shuffle: { enabled: 'yes', value: 3 } }]) {
      expect(validateCustom(invalid)).toBe(false)
      expect(() => start('custom', invalid)).toThrow(RangeError)
    }
    const game = start('custom', custom)
    expect(game).toMatchObject({ phase: 'preview', lives: 2, budget: 30000 })
    expect(game.cards).toHaveLength(16)
    const playing = advanceGame(game, 5000)
    const shuffling = pair(playing, 0, 1, 5100)
    expect(shuffling.phase).toBe('shuffling')
    expect(remainingTime(shuffling, 5200)).toBe(29800)
  })

  it.each(Object.keys(modes))('pauses, resumes and resets %s without carrying an old attempt', (mode) => {
    const initial = start(mode, initialCustom)
    const playing = advanceGame(initial, 4000)
    const game = pair(playing, 0, 2, 4100)
    const paused = pauseGame(game, 4200)
    expect(nextDeadline(paused)).toBe(Infinity)
    expect(elapsedTime(paused, 7000)).toBe(elapsedTime(game, 4200))
    expect(remainingTime(paused, 7000)).toBe(remainingTime(game, 4200))
    const resumed = resumeGame(paused, 8000)
    expect(nextDeadline(resumed)).toBe(8701)
    expect(advanceGame(resumed, 8701).open).toEqual([])
    expect(start(mode, initialCustom)).toEqual(initial)
  })

  it('cancels scheduled work on pause, restart or navigation', () => {
    vi.useFakeTimers()
    try {
      const callback = vi.fn()
      const clock = { now: () => Date.now() }
      const initial = createGame('easy', undefined, { mode: 'time', now: clock.now() })
      for (const action of ['pause', 'restart', 'leave']) {
        const cancel = scheduleGame(initial, callback, clock)
        cancel()
        expect(vi.getTimerCount(), action).toBe(0)
      }
      vi.advanceTimersByTime(60000)
      expect(callback).not.toHaveBeenCalled()
      scheduleGame(initial, callback, clock)
      vi.runAllTimers()
      expect(callback).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ phase: 'lost', reason: 'time' }))
    } finally {
      vi.useRealTimers()
    }
  })
})

describe('release gameplay safeguards', () => {
  it('preserves a timed defeat when the browser wakes after both the mismatch and the countdown', () => {
    let game = createGame('easy', undefined, { mode: 'time', now: 0 })
    game = selectCard(game, 0, 59000)
    game = selectCard(game, 2, 59010)
    const ended = endSession(game, 62000)
    expect(ended).toMatchObject({ reason: 'time', elapsed: 60000, moves: 1 })
    expect(remainingTime(ended, 62000)).toBe(0)
  })

  it('protects unfinished games during previews, board resolution, and ordinary play', () => {
    expect(hasActiveSession(null)).toBe(false)
    const preview = createGame('easy', undefined, { mode: 'flash', now: 1000 })
    const ready = createGame('easy')
    const playing = selectCard(ready, 0, 1000)
    const mismatch = selectCard(playing, 2, 1100)
    const power = activatePower(ready, 'hint', 20, 1000)
    for (const current of [preview, ready, playing, mismatch, power]) {
      expect(hasActiveSession(current)).toBe(true)
      expect(hasActiveSession(pauseGame(current, 1150))).toBe(true)
      expect(hasActiveSession(endSession(current, 1200))).toBe(false)
    }
  })

  it.each(['preview', 'mismatch', 'power'])('cancels a pending %s callback before restarting', (phase) => {
    vi.useFakeTimers()
    try {
      const now = Date.now()
      const ready = createGame('easy', undefined, { sessionId: 'old', now })
      const pending = phase === 'preview' ? createGame('easy', undefined, { mode: 'flash', now }) :
        phase === 'power' ? activatePower(ready, 'reveal', 50, now) :
          selectCard(selectCard(ready, 0, now), 2, now)
      const advance = vi.fn()
      const cancel = scheduleGame(pending, advance, { now: () => Date.now() })
      expect(vi.getTimerCount()).toBe(1)
      cancel()
      const next = createGame('easy', undefined, { sessionId: 'new', now })
      vi.runAllTimers()
      expect(advance).not.toHaveBeenCalled()
      expect(next).toMatchObject({ sessionId: 'new', phase: 'ready', moves: 0, revealed: [], open: [] })
    } finally {
      vi.useRealTimers()
    }
  })
})
