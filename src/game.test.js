import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  createDeck, createGame, difficulties, elapsedTime, pauseGame, resolveMismatch,
  resumeGame, selectCard, shuffle,
} from './game.js'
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
