import { describe, expect, it } from 'vitest'
import { adventureLevels, canPlayLevel, unlockedLevel } from './adventure.js'
import {
  activatePower, advanceGame, canSelect, canUsePower, createGame, endSession, nextDeadline,
  pauseGame, remainingTime, resumeGame, selectCard,
} from './game.js'
import { eligibleForClassicBest } from './preferences.js'
import {
  achievements, loadProgression, normalizeProgression, playerLevel, playerRank, ranks,
  saveProgression, sessionRewards, settleGame, spendCoins, starsForGame,
} from './progression.js'

const stamp = '2026-12-02T00:00:00.000Z'
const fresh = () => normalizeProgression(null)

function game(mode = 'classic', difficulty = 'easy', level, sessionId = 'session') {
  return createGame(difficulty, () => 0, { mode, settings: { level }, sessionId, now: 1000 })
}

function attempt(current, first, second, now) {
  return selectCard(selectCard(current, first, now), second, now + 1)
}

function clear(current, start = 1100) {
  if (current.phase === 'preview') {
    start = current.phaseAt + 1
    current = advanceGame(current, start)
  }
  for (let id = 0; id < current.cards.length; id += 2) {
    const now = start + id * 400
    current = attempt(current, id, id + 1, now)
    if (current.phase === 'shuffling') current = advanceGame(current, current.phaseAt)
  }
  return current
}

describe('Adventure configurations and progression', () => {
  const expected = [
    [6, null, null, 0, 0], [6, 90, null, 0, 0], [8, null, null, 0, 0], [8, 90, null, 0, 0], [8, null, 6, 0, 0],
    [6, 45, null, 0, 0], [8, 60, null, 0, 0], [8, 50, null, 0, 0], [12, 100, null, 0, 0], [12, 80, null, 0, 0],
    [6, null, 4, 0, 0], [8, null, 5, 0, 0], [8, null, 4, 0, 0], [12, null, 6, 0, 0], [12, null, 5, 0, 0],
    [8, 60, null, 3, 0], [8, null, null, 0, 5], [12, null, 6, 3, 0], [12, 100, null, 0, 6], [12, 120, 7, 3, 0],
  ]

  it.each(adventureLevels)('configures and can clear level $id', ({ id }) => {
    const [pairs, seconds, lives, preview, shuffle] = expected[id - 1]
    const initial = game('adventure', 'hard', id)
    expect(initial.cards).toHaveLength(pairs * 2)
    expect(initial.rules).toMatchObject({ countdown: seconds === null ? null : seconds * 1000,
      lives, preview: preview * 1000, shuffle, bonus: 0 })
    expect(clear(initial)).toMatchObject({ phase: 'won', totalMatched: pairs })
  })

  it('unlocks sequentially and applies the Adventure bonus only once', () => {
    let data = fresh()
    expect(canPlayLevel(data.adventure, 1)).toBe(true)
    expect(canPlayLevel(data.adventure, 2)).toBe(false)
    expect(canPlayLevel(data.adventure, 0)).toBe(false)
    expect(canPlayLevel(data.adventure, 21)).toBe(false)
    expect(settleGame(data, clear(game('adventure', 'easy', 2)), stamp)).toBe(data)
    data = { ...data, wins: 51, highestCombo: 12,
      badges: Object.fromEntries(achievements.map(({ id }) => [id, stamp])) }
    const first = clear(game('adventure', 'easy', 1, 'first'))
    const earned = settleGame(data, first, stamp)
    expect(sessionRewards(earned, first)).toMatchObject({ xp: 200, coins: 95 })
    expect(unlockedLevel(earned.adventure)).toBe(2)
    expect(canPlayLevel(earned.adventure, 3)).toBe(false)
    const replay = { ...first, sessionId: 'replay', moves: 15 }
    const replayed = settleGame(earned, replay, '2026-12-03T00:00:00.000Z')
    expect(replayed.adventure[1]).toEqual({ stars: 3, completedAt: stamp })
    expect(sessionRewards(replayed, replay)).toMatchObject({ xp: 50, coins: 20 })
    const low = settleGame(data, { ...first, moves: 15 }, stamp)
    expect(low.adventure[1].stars).toBe(1)
    expect(settleGame(low, { ...first, sessionId: 'improved' }, stamp).adventure[1].stars).toBe(3)
  })

  it('keeps all Adventure levels replayable and persists 60 stars after completion', () => {
    let data = fresh()
    for (const { id } of adventureLevels) {
      expect(canPlayLevel(data.adventure, id)).toBe(true)
      data = settleGame(data, clear(game('adventure', 'easy', id, `level-${id}`)), stamp)
    }
    expect(Object.keys(data.adventure)).toHaveLength(20)
    expect(Object.values(normalizeProgression(data).adventure).reduce((sum, record) => sum + record.stars, 0)).toBe(60)
    expect(data.badges['ultimate-memory']).toBe(stamp)
    expect(canPlayLevel(data.adventure, 1)).toBe(true)
  })
})

describe('XP and coin settlement', () => {
  const blankBadges = Object.fromEntries(achievements.map(({ id }) => [id, stamp]))

  it.each([['easy', 50, 20], ['medium', 100, 40], ['hard', 150, 60]])('settles %s rewards and perfect bonuses', (difficulty, xp, coins) => {
    const won = clear(game('classic', difficulty))
    const data = settleGame({ ...fresh(), badges: blankBadges }, won, stamp)
    expect(data).toMatchObject({ xp: xp + 50, coins: coins + 25, coinsEarned: coins + 25, played: 1, wins: 1 })
    const assisted = settleGame({ ...fresh(), badges: blankBadges }, { ...won, powerUses: 1 }, stamp)
    expect(assisted).toMatchObject({ xp, coins })
  })

  it('settles each Endless round once, retaining rewards after the run ends', () => {
    const first = clear(game('endless'))
    const one = settleGame({ ...fresh(), badges: blankBadges }, first, stamp)
    expect(settleGame(one, first, stamp)).toBe(one)
    const second = clear(advanceGame(first, first.phaseAt), first.phaseAt + 10)
    const two = settleGame(one, second, stamp)
    const final = endSession(second, second.phaseAt - 1)
    const done = settleGame(two, final, stamp)
    expect(sessionRewards(done, final)).toEqual({ xp: 150, coins: 60, badges: [], rank: null })
    expect(done).toMatchObject({ played: 1, wins: 0, losses: 1, matches: 14 })
  })

  it('rejects active games and credits no standard reward for losses or abandonment', () => {
    const initial = game('time')
    const data = fresh()
    expect(settleGame(data, initial, stamp)).toBe(data)
    for (const result of [advanceGame(initial, 61000), endSession(initial, 1100)]) {
      expect(settleGame(data, result, stamp)).toMatchObject({ xp: 0, coins: 0, wins: 0, losses: 1 })
    }
  })

  it('pays each achievement once and shows rank changes', () => {
    const won = clear(game())
    const initial = { ...fresh(), xp: 450 }
    const data = settleGame(initial, won, stamp)
    const unlocked = ['first-victory', 'perfect-mind', 'speed-master', 'combo-starter', 'combo-king']
    expect(sessionRewards(data, won)).toEqual({ xp: 225, coins: 145, badges: unlocked, rank: 'Memory Explorer' })
    expect(Object.values(data.badges)).toEqual(Array(5).fill(stamp))
    expect(settleGame(data, won, stamp)).toBe(data)
    const repeat = { ...won, sessionId: 'repeat' }
    expect(sessionRewards(settleGame(data, repeat, stamp), repeat)).toMatchObject({ xp: 100, coins: 45, badges: [] })
  })

  it('implements each badge condition at its threshold', () => {
    expect(achievements).toHaveLength(16)
    const data = { ...fresh(), wins: 50, perfectWins: 1, fastClassicWins: 1, highestCombo: 10, coinsEarned: 500, xp: 5000,
      adventure: Object.fromEntries(adventureLevels.map(({ id }) => [id, { stars: 1 }])) }
    for (const badge of achievements) expect(badge.progress(data)).toBeGreaterThanOrEqual(badge.target)
    expect(achievements.every((badge) => badge.progress(fresh()) < badge.target)).toBe(true)
    expect(Object.keys(settleGame(data, endSession(game(), 2000), stamp).badges)).toHaveLength(16)
  })

  it('calculates exact rank thresholds separately from the player level', () => {
    for (const [index, rank] of ranks.entries()) {
      expect(playerRank(rank.xp)).toBe(rank)
      if (index) expect(playerRank(rank.xp - 1)).toBe(ranks[index - 1])
    }
    expect([0, 249, 250, 499, 500, 20000].map(playerLevel)).toEqual([1, 1, 2, 2, 3, 81])
  })
})

describe('Scoring and assisted records', () => {
  it('increments combo score by 100, 110, 120 and resumes at 100 after a mismatch', () => {
    let current = game()
    for (let id = 0; id < 6; id += 2) current = attempt(current, id, id + 1, 1100 + id * 100)
    expect(current).toMatchObject({ score: 330, combo: 3, highestCombo: 3 })
    current = attempt(current, 6, 8, 2000)
    expect(current).toMatchObject({ score: 330, combo: 0, highestCombo: 3 })
    current = attempt(advanceGame(current, 2801), 6, 7, 3000)
    expect(current).toMatchObject({ score: 430, combo: 1, highestCombo: 3 })
  })

  it('uses exact accuracy boundaries and caps assisted runs at two stars', () => {
    const run = { won: true, totalMatched: 8, powerUses: 0 }
    expect([10, 11, 16, 17].map((moves) => starsForGame({ ...run, moves }))).toEqual([3, 2, 2, 1])
    expect(starsForGame({ ...run, moves: 8, powerUses: 1 })).toBe(2)
    expect(starsForGame({ ...run, moves: 8, won: false })).toBe(0)
    const classic = clear(game())
    expect(eligibleForClassicBest(classic)).toBe(true)
    expect(eligibleForClassicBest({ ...classic, powerUses: 1 })).toBe(false)
    expect(eligibleForClassicBest({ ...classic, mode: 'adventure' })).toBe(false)
  })
})

describe('Power-up rules', () => {
  it('enforces valid spends and balances', () => {
    const data = { ...fresh(), coins: 20 }
    for (const amount of [0, -1, Infinity, 21, 1.5]) expect(spendCoins(data, amount)).toBe(data)
    expect(spendCoins(data, 20)).toMatchObject({ coins: 0, coinsSpent: 20 })
    expect(canUsePower(game(), 'hint', 19)).toBe(false)
    expect(canUsePower(game(), 'hint', 20)).toBe(true)
  })

  it('adds time once per activation, rejects rapid repeats and caps usage across rounds', () => {
    const timed = game('time')
    const first = activatePower(timed, 'time', 200, 2000)
    expect(remainingTime(first, 2000)).toBe(69000)
    expect(activatePower(first, 'time', 200, 2100)).toBe(first)
    const second = activatePower(first, 'time', 200, 2400)
    const third = activatePower(second, 'time', 200, 2800)
    expect(activatePower(third, 'time', 200, 3400)).toBe(third)
    expect(activatePower(timed, 'time', 200, nextDeadline(timed))).toBe(timed)
    expect(activatePower(game(), 'time', 200, 2000).powerUses).toBe(0)
    const endless = game('endless')
    const afterRound = advanceGame({ ...clear(endless), powerUses: 3 }, 10000)
    expect(canUsePower(afterRound, 'hint', 200)).toBe(false)
    expect(game('endless').powerUses).toBe(0)
  })

  it('restores only missing life and rejects pending pairs', () => {
    const survival = game('survival')
    expect(activatePower(survival, 'life', 60, 1100)).toBe(survival)
    const miss = attempt(survival, 0, 2, 1200)
    expect(activatePower(miss, 'life', 60, 1300)).toBe(miss)
    const playing = advanceGame(miss, 2001)
    const restored = activatePower(playing, 'life', 60, 2002)
    expect(restored).toMatchObject({ lives: 5, powerUses: 1 })
    expect(activatePower(restored, 'life', 60, 2500)).toBe(restored)
  })

  it('reveals a matching pair and then remaining cards without disturbing matches', () => {
    const matched = attempt(game('time'), 0, 1, 1100)
    const hint = activatePower(matched, 'hint', 100, 1300, () => 0)
    expect(hint.revealed).toHaveLength(2)
    expect(new Set(hint.cards.filter(({ id }) => hint.revealed.includes(id)).map(({ symbol }) => symbol)).size).toBe(1)
    expect(hint.revealed.some((id) => matched.matched.includes(id))).toBe(false)
    expect(selectCard(hint, 2, 1400)).toBe(hint)
    expect(advanceGame(hint, 2799)).toBe(hint)
    const resumed = advanceGame(hint, 2800)
    expect(remainingTime(resumed, 2800)).toBe(61200)
    const all = activatePower(resumed, 'reveal', 100, 2900, () => 0)
    expect(all.revealed).toHaveLength(10)
    expect(advanceGame(all, 4900)).toMatchObject({ phase: 'playing', revealed: [], matched: [0, 1], moves: 1 })
  })

  it('blocks power-ups in invalid phases and pauses a pending reveal', () => {
    const initial = game()
    for (const phase of ['preview', 'paused', 'shuffling', 'round-complete', 'won', 'lost']) {
      expect(canUsePower({ ...initial, phase }, 'hint', 100)).toBe(false)
    }
    const reveal = activatePower(initial, 'hint', 100, 1100)
    const paused = pauseGame(reveal, 1300)
    expect(advanceGame(paused, 5000)).toBe(paused)
    const resumed = resumeGame(paused, 5000)
    expect(advanceGame(resumed, 6299)).toBe(resumed)
    expect(canSelect(advanceGame(resumed, 6300))).toBe(true)
    expect(endSession(reveal, 1500).revealed).toEqual([])
  })
})

describe('Persistence and migration', () => {
  function storage() {
    const entries = new Map()
    return { getItem: (key) => entries.get(key) ?? null, setItem: (key, value) => entries.set(key, value) }
  }

  it('migrates unversioned data and leaves Phase 1 preferences intact', () => {
    const local = storage()
    local.setItem('flipora.preferences', '{"sound":false,"records":{"easy":{"moves":6,"time":20000}}}')
    const preferences = local.getItem('flipora.preferences')
    local.setItem('flipora.progression', '{"xp":510,"coins":50,"coinsEarned":100,"coinsSpent":50}')
    const data = loadProgression(local)
    expect(data).toMatchObject({ version: 2, xp: 510, coins: 50, coinsEarned: 100, coinsSpent: 50 })
    const won = clear(game())
    const settled = settleGame(data, won, stamp)
    expect(saveProgression(settled, local)).toBe(true)
    const reloaded = loadProgression(local)
    expect(reloaded).toEqual(settled)
    expect(settleGame(reloaded, won, stamp)).toBe(reloaded)
    expect(local.getItem('flipora.preferences')).toBe(preferences)
  })

  it('recovers from corrupted fields and preserves later-version saves on disk', () => {
    const local = storage()
    local.setItem('flipora.progression', '{invalid')
    expect(loadProgression(local)).toEqual(fresh())
    local.setItem('flipora.progression', '{"version":1,"coins":-7,"xp":"100","adventure":{"2":{"stars":3}}}')
    expect(loadProgression(local)).toEqual(fresh())
    const future = '{"version":3,"future":true,"xp":999}'
    local.setItem('flipora.progression', future)
    expect(saveProgression(fresh(), local)).toBe(false)
    expect(local.getItem('flipora.progression')).toBe(future)
    expect(loadProgression({ getItem() { throw Error('blocked') } })).toEqual(fresh())
  })
})
