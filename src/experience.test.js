import { describe, expect, it } from 'vitest'
import { configKey, filterActivity, rankRecords, summarizeActivity } from './activity.js'
import { completeDaily, dailyChallenge, localDate, shiftDay, streakToday, untilMidnight, validDay } from './daily.js'
import { advanceGame, createGame, endSession, selectCard } from './game.js'
import {
  buyTheme, equipTheme, loadProgression, normalizeProgression, normalizeSettings, resetPlayerStorage, saveProgression, settleGame, updateProfile,
} from './progression.js'
import { eligibleForClassicBest } from './preferences.js'
import { themes, validName } from './themes.js'

const fresh = () => normalizeProgression(null)
const stamp = '2026-12-03T14:00:00.000Z'
const storage = () => {
  const entries = new Map()
  return {
    getItem: (key) => entries.get(key) ?? null,
    setItem: (key, value) => entries.set(key, value),
    removeItem: (key) => entries.delete(key),
  }
}

function win(id, { difficulty = 'easy', mode = 'classic', daily = null, settings } = {}) {
  const game = createGame(difficulty, undefined, { mode, now: 0, sessionId: id, daily, settings })
  return { ...game, phase: 'won', won: true, totalMatched: game.cards.length / 2, moves: game.cards.length / 2,
    highestCombo: 3, score: 1000, elapsed: 22000, startedAt: null }
}

describe('themes and profile', () => {
  it('supports every board size and the requested prices', () => {
    expect(Object.values(themes).map(({ price }) => price)).toEqual([0,100,150,200,300,400,450,500,750])
    for (const theme of Object.values(themes)) {
      expect(new Set(theme.symbols).size).toBe(12)
      expect(new Set(theme.names).size).toBe(12)
      expect(theme.back).toBeTruthy()
    }
  })

  it('spends coins once, prevents unaffordable or duplicate unlocks, and persists the equipped theme', () => {
    const initial = { ...fresh(), coins: 100, xp: 20 }
    expect(buyTheme(initial, 'gems')).toBe(initial)
    expect(equipTheme(initial, 'animals')).toBe(initial)
    const paid = buyTheme(initial, 'animals')
    expect(paid).toMatchObject({ xp: 20, coins: 0, coinsSpent: 100, ownedThemes: ['space','animals'] })
    expect(buyTheme(paid, 'animals')).toBe(paid)
    const equipped = equipTheme(paid, 'animals')
    const local = storage()
    saveProgression(equipped, local)
    expect(loadProgression(local).equippedTheme).toBe('animals')
  })

  it('validates and normalizes the profile and limits avatars', () => {
    expect(validName("  Player  1  ")).toBe(true)
    expect(validName('தமிழ்')).toBe(true)
    for (const invalid of ['', 'abc'.repeat(10), '<script>', '🙂', null]) expect(validName(invalid)).toBe(false)
    const data = fresh()
    expect(updateProfile(data, 'Sam', 8)).toBe(data)
    expect(normalizeProgression(updateProfile(data, '  Sam  Lee ', 7)).profile).toEqual({ name: 'Sam Lee', avatar: 7 })
  })
})

describe('daily calendar', () => {
  it('changes at local midnight and rotates through all five rule presets', () => {
    const before = new Date(2026, 11, 31, 23, 59, 59)
    expect(localDate(before)).toBe('2026-12-31')
    expect(untilMidnight(before)).toBe(1000)
    expect(localDate(new Date(before.getTime() + 1000))).toBe('2027-01-01')
    expect(dailyChallenge('2026-12-31')).not.toEqual(dailyChallenge('2027-01-01'))
    expect(new Set(Array.from({ length: 5 }, (_, i) => dailyChallenge(shiftDay('2026-12-31', i)).mode)).size).toBe(5)
  })

  it('seeds the deck and Chaos reorder independently of random inputs', () => {
    const day = Array.from({ length: 5 }, (_, i) => shiftDay('2026-12-03', i))
      .map(dailyChallenge).find(({ mode }) => mode === 'chaos')
    const options = { mode: day.mode, daily: day }
    const a = createGame(day.difficulty, () => 0, options)
    const b = createGame(day.difficulty, () => .9, options)
    expect(a.cards).toEqual(b.cards)
    const shuffling = { ...a, phase: 'shuffling', phaseAt: 500, moves: 5 }
    expect(advanceGame(shuffling, 500, () => 0).cards).toEqual(advanceGame(shuffling, 500, () => .9).cards)
    expect(dailyChallenge(day.day)).toEqual(day)
  })

  it('settles the bonus for the pinned start date after midnight exactly once', () => {
    const challenge = dailyChallenge('2026-12-02')
    const first = win('first', { mode: challenge.mode, difficulty: challenge.difficulty, daily: challenge })
    const plain = { ...first, daily: null, sessionId: 'plain' }
    const badges = Object.fromEntries(['first-victory','perfect-mind','combo-starter','speed-master'].map((id) => [id, stamp]))
    const initial = { ...fresh(), badges }
    const base = settleGame(initial, plain, stamp)
    const settled = settleGame(initial, first, stamp)
    expect(settled.xp - base.xp).toBe(150)
    expect(settled.coins - base.coins).toBe(100)
    expect(settled.daily.days).toEqual(['2026-12-02'])
    expect(settled.history[0]).toMatchObject({ mode:'daily', challenge:challenge.id })
    expect(settleGame(settled, first, stamp)).toBe(settled)
    const replay = settleGame(settled, { ...first, sessionId: 'replay' }, stamp)
    expect(replay.xp - settled.xp).toBe(base.xp)
    expect(replay.daily.current).toBe(1)
    expect(eligibleForClassicBest({ ...first, mode:'classic' })).toBe(false)
  })

  it('tracks calendar streaks over leap days, missed days and year changes', () => {
    expect(validDay('2025-02-29')).toBe(false)
    expect(shiftDay('2024-02-28',1)).toBe('2024-02-29')
    expect(shiftDay('2024-02-29',1)).toBe('2024-03-01')
    expect(shiftDay('2024-12-31',1)).toBe('2025-01-01')
    let daily = fresh().daily
    for (const day of ['2024-02-28','2024-02-29','2024-03-01']) daily = completeDaily(daily,day).daily
    expect(streakToday(daily,'2024-03-02')).toBe(3)
    expect(streakToday(daily,'2024-03-03')).toBe(0)
    expect(completeDaily(daily,'2024-03-01')).toBeNull()
    expect(completeDaily(daily,'2024-03-03').daily).toMatchObject({ current:1,longest:3 })
  })

  it('issues each milestone once even when streaks are repeated', () => {
    let daily = fresh().daily
    const rewards = []
    for (const start of ['2026-01-01','2026-03-01']) {
      for (let i = 0; i < 30; i += 1) {
        const result = completeDaily(daily, shiftDay(start,i))
        rewards.push(...result.milestones)
        daily = result.daily
      }
    }
    expect(rewards).toEqual([[3,50,25],[7,100,50],[14,200,100],[30,500,250]])
    expect(daily).toMatchObject({ current:30,longest:30,claimed:[3,7,14,30] })
  })

  it('bridges a previous-day session completed out of order', () => {
    let daily = fresh().daily
    for (const date of ['2026-12-01','2026-12-03','2026-12-02']) daily = completeDaily(daily, date).daily
    expect(daily).toMatchObject({ current:3, longest:3, last:'2026-12-03', claimed:[3] })
  })
})

describe('recorded activity', () => {
  it('records terminal games once, bounds history and keeps older bests independently', () => {
    const best = { ...win('best'), score: 5000, elapsed: 1000 }
    let data = settleGame(fresh(), best, stamp)
    for (let i = 0; i < 205; i += 1) {
      const lost = endSession(createGame('easy', undefined, { sessionId: 'ended-' + i }), 1000)
      data = settleGame(data, lost, stamp)
    }
    expect(data.history).toHaveLength(200)
    expect(data.history.some(({ id }) => id === 'best')).toBe(false)
    expect(data.played).toBe(206)
    expect(data.leaders['classic|easy|standard|unassisted'][0].id).toBe('best')
    expect(settleGame(data, best, stamp)).toBe(data)
    expect(data.history[0]).toMatchObject({ outcome:'ended', misses:0, xp:0 })
  })

  it('separates assisted, mode, difficulty and rule configurations', () => {
    let data = settleGame(fresh(), win('standard'), stamp)
    data = settleGame(data, { ...win('assist'), powerUses: 1, score: 2000 }, stamp)
    data = settleGame(data, win('medium', { difficulty:'medium' }), stamp)
    expect(Object.keys(data.leaders)).toHaveLength(3)
    expect(filterActivity(data.history, { mode:'classic', difficulty:'easy', assistance:'assisted' }).map(({ id }) => id)).toEqual(['assist'])
    expect(configKey(data.history[0])).not.toBe(configKey(data.history[1]))
  })

  it('ranks time, lives, rounds and individual metrics', () => {
    const common = { outcome:'won', duration:12000, score:1000, moves:8, at:stamp, round:null }
    for (const [mode, a, b] of [['time',{timeLeft:500},{timeLeft:1000}],['survival',{lives:2},{lives:3}],['endless',{round:3},{round:4}]]) {
      const rows = [{ ...common, ...a, mode, id:'a' }, { ...common, ...b, mode, id:'b' }]
      expect(rankRecords(rows)[0].id).toBe('b')
    }
    const scores = [{ ...common, score:5 },{ ...common, score:7 }]
    expect(rankRecords(scores,'score')[0].score).toBe(7)
    expect(rankRecords(Array.from({length:20},(_,i) => ({...common, moves:20-i})),'moves')).toHaveLength(10)
  })

  it('aggregates filtered history and handles empty or zero-win views', () => {
    const recent = { mode:'classic', outcome:'won', accuracy:.75, duration:10000, day:'2026-12-03', at:stamp, moves:12, xp:50, coins:20 }
    const old = { ...recent, outcome:'lost', accuracy:0.25, day:'2026-11-01', at:'2026-11-01T00:00:00.000Z' }
    expect(summarizeActivity([recent,old],7,'2026-12-03')).toMatchObject({ accuracy:.75, duration:10000, moves:12, losses:0, favorite:'Classic' })
    expect(summarizeActivity([recent,old],0,'2026-12-03')).toMatchObject({ accuracy:.5, losses:1 })
    expect(summarizeActivity([],7,'2026-12-03')).toMatchObject({ accuracy:null, duration:null, moves:null, losses:0, favorite:null })
    expect(summarizeActivity([old],0,'2026-12-03').duration).toBeNull()
  })
})

describe('versioned storage and settings', () => {
  it('preserves Phase 2 progression and creates no historical records', () => {
    const local = storage()
    local.setItem('flipora.progression', JSON.stringify({ version:1, xp:600, coins:25, played:9, wins:5, adventure:{ 1:{stars:3} } }))
    local.setItem('flipora.preferences','{"sound":false}')
    const migrated = loadProgression(local)
    expect(migrated).toMatchObject({ version:2, xp:600, coins:25, played:9, wins:5, history:[], leaders:{}, ownedThemes:['space'] })
    expect(migrated.adventure[1].stars).toBe(3)
    expect(local.getItem('flipora.preferences')).toBe('{"sound":false}')
  })

  it('persists music separately and rejects malformed data', () => {
    const local = storage()
    local.setItem('flipora.progression','{bad data')
    expect(loadProgression(local)).toEqual(fresh())
    expect(normalizeSettings({ music:'true', musicVolume:2, effectsVolume:-1, style:'bad' })).toMatchObject({ music:false, musicVolume:.45, effectsVolume:1, style:'Chill Focus' })
    const data = { ...fresh(), settings:normalizeSettings({ music:true, musicVolume:.25, effectsVolume:.8, style:'Arcade Energy', reducedMotion:true }) }
    expect(saveProgression(data,local)).toBe(true)
    expect(loadProgression(local)).toEqual(data)
  })

  it('resets only Flipora keys and keeps unrelated browser storage', () => {
    const local = storage()
    for (const key of ['flipora.progression','flipora.preferences','other']) local.setItem(key,'value')
    resetPlayerStorage(local)
    expect(local.getItem('flipora.progression')).toBeNull()
    expect(local.getItem('flipora.preferences')).toBeNull()
    expect(local.getItem('other')).toBe('value')
  })
})
