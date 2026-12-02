import { adventureLevels, canPlayLevel } from './adventure.js'
import { isFinished } from './game.js'

const key = 'flipora.progression'
const version = 1
const baseRewards = { easy: [50, 20], medium: [100, 40], hard: [150, 60] }
export const starThresholds = { gold: 0.8, silver: 0.5 }

export const ranks = [
  ['Beginner', 0, 'seed', '#bdb4d6'],
  ['Memory Explorer', 500, 'compass', '#83e4b8'],
  ['Quick Thinker', 1000, 'bolt', '#79dcef'],
  ['Memory Specialist', 2500, 'target', '#a6b8ff'],
  ['Memory Expert', 5000, 'brain', '#bd9cff'],
  ['Memory Master', 10000, 'crown', '#ffd183'],
  ['Memory Legend', 20000, 'gem', '#f1a8ef'],
].map(([title, xp, icon, color]) => ({ title, xp, icon, color }))

export function playerRank(xp) {
  return ranks.findLast((rank) => xp >= rank.xp) ?? ranks[0]
}

export function playerLevel(xp) {
  return Math.floor(xp / 250) + 1
}

export function accuracy(game) {
  return game.moves ? game.totalMatched / game.moves : 0
}

export function starsForGame(game) {
  if (!game.won) return 0
  const ratio = accuracy(game)
  if (ratio >= starThresholds.gold && game.powerUses === 0) return 3
  return ratio >= starThresholds.silver ? 2 : 1
}

const badge = (id, title, description, category, icon, target, progress) =>
  ({ id, title, description, category, icon, target, progress, xp: 25, coins: 20 })

export const achievements = [
  ...[
    ['first-victory', 'First Victory', 1, 'flag'],
    ['getting-started', 'Getting Started', 5, 'bolt'],
    ['memory-enthusiast', 'Memory Enthusiast', 10, 'brain'],
    ['memory-champion', 'Memory Champion', 25, 'trophy'],
    ['memory-legend', 'Memory Legend', 50, 'crown'],
  ].map(([id, title, count, icon]) => badge(id, title, `Win ${count} ${count === 1 ? 'game' : 'games'}.`,
    'Gameplay', icon, count, (data) => data.wins)),
  badge('perfect-mind', 'Perfect Mind', 'Win without a mismatch or power-up.', 'Skill', 'sparkles', 1, (data) => data.perfectWins),
  badge('speed-master', 'Speed Master', 'Win Classic Easy in 30 seconds without power-ups.', 'Skill', 'clock', 1, (data) => data.fastClassicWins),
  ...[
    ['combo-starter', 'Combo Starter', 3, 'flame'],
    ['combo-king', 'Combo King', 5, 'medal'],
    ['unstoppable', 'Unstoppable', 10, 'bolt'],
  ].map(([id, title, count, icon]) => badge(id, title, `Reach a combo of ${count}.`, 'Skill', icon, count, (data) => data.highestCombo)),
  ...[
    ['adventurer', 'Adventurer', 1, 'compass'],
    ['explorer', 'Explorer', 5, 'flag'],
    ['challenge-master', 'Challenge Master', 10, 'shield'],
    ['ultimate-memory', 'Ultimate Memory', 20, 'gem'],
  ].map(([id, title, level, icon]) => badge(id, title, `Complete Adventure Level ${level}.`, 'Adventure', icon, level,
    (data) => Object.keys(data.adventure).length)),
  badge('coin-collector', 'Coin Collector', 'Earn 500 lifetime coins.', 'Rewards', 'coins', 500, (data) => data.coinsEarned),
  badge('xp-master', 'XP Master', 'Earn 5,000 XP.', 'Rewards', 'star', 5000, (data) => data.xp),
]

const counters = ['xp', 'coins', 'coinsEarned', 'coinsSpent', 'played', 'wins', 'losses', 'matches',
  'highestCombo', 'perfectWins', 'fastClassicWins']
const count = (value) => Number.isSafeInteger(value) && value >= 0 ? value : 0
const date = (value) => typeof value === 'string' && Number.isFinite(Date.parse(value))

export function normalizeProgression(saved) {
  const data = { version, ...Object.fromEntries(counters.map((name) => [name, count(saved?.[name])])),
    adventure: {}, badges: {}, settlements: {} }
  for (const { id } of adventureLevels) {
    const record = saved?.adventure?.[id]
    if (!Number.isInteger(record?.stars) || record.stars < 1 || record.stars > 3) break
    data.adventure[id] = { stars: record.stars, completedAt: date(record.completedAt) ? record.completedAt : null }
  }
  for (const { id } of achievements) {
    if (date(saved?.badges?.[id])) data.badges[id] = saved.badges[id]
  }
  for (const [id, receipt] of Object.entries(saved?.settlements ?? {})) {
    if (!/^[\w-]+:(?:final|round-[1-9]\d*)$/.test(id) || !receipt || typeof receipt !== 'object') continue
    data.settlements[id] = {
      xp: count(receipt.xp), coins: count(receipt.coins),
      badges: achievements.filter(({ id }) => Array.isArray(receipt.badges) && receipt.badges.includes(id)).map(({ id }) => id),
      rank: ranks.some(({ title }) => title === receipt.rank) ? receipt.rank : null,
    }
  }
  return data
}

export function loadProgression(storage) {
  try {
    return normalizeProgression(JSON.parse((storage ?? globalThis.localStorage).getItem(key)))
  } catch {
    return normalizeProgression(null)
  }
}

export function saveProgression(data, storage) {
  try {
    const previous = JSON.parse((storage ?? globalThis.localStorage).getItem(key))
    if (previous?.version > version) return false
  } catch {
    // A corrupt previous save can be replaced by a valid one.
  }
  try {
    const target = storage ?? globalThis.localStorage
    target.setItem(key, JSON.stringify(data))
    return true
  } catch {
    return false
  }
}

export function spendCoins(data, cost) {
  if (!Number.isSafeInteger(cost) || cost <= 0 || data.coins < cost) return data
  return { ...data, coins: data.coins - cost, coinsSpent: data.coinsSpent + cost }
}

function credit(data, xp, coins) {
  data.xp += xp
  data.coins += coins
  data.coinsEarned += coins
}

export function settleGame(data, game, now = new Date().toISOString()) {
  const round = game.mode === 'endless' && game.phase === 'round-complete'
  const id = `${game.sessionId}:${round ? `round-${game.round}` : 'final'}`
  if (!game.sessionId || Object.hasOwn(data.settlements, id) || (!round && !isFinished(game))) return data

  const level = game.mode === 'adventure' ? game.settings.level : null
  if (level !== null && !canPlayLevel(data.adventure, level)) return data

  const next = { ...data, adventure: { ...data.adventure }, badges: { ...data.badges } }
  const perfect = game.won && game.totalMatched === game.moves && game.powerUses === 0
  next.highestCombo = Math.max(data.highestCombo, game.highestCombo)
  if (!round) {
    next.played += 1
    next.wins += Number(game.won)
    next.losses += Number(!game.won)
    next.matches += game.totalMatched
    next.perfectWins += Number(perfect)
    next.fastClassicWins += Number(game.won && game.mode === 'classic' && game.rules.difficulty === 'easy' &&
      game.elapsed <= 30000 && game.powerUses === 0)
  }
  if (game.won || round) credit(next, ...baseRewards[game.rules.difficulty])
  if (perfect) credit(next, 50, 25)
  if (game.won && level !== null) {
    const prior = data.adventure[level]
    if (!prior) credit(next, 100, 50)
    next.adventure[level] = { stars: Math.max(prior?.stars ?? 0, starsForGame(game)), completedAt: prior?.completedAt ?? now }
  }

  const unlocked = []
  // Only two badges depend on rewards. A bounded pass allows earlier badges to reach either threshold.
  for (const category of [false, true, true]) {
    for (const badge of achievements) {
      if ((badge.category === 'Rewards') !== category || next.badges[badge.id] || badge.progress(next) < badge.target) continue
      next.badges[badge.id] = now
      unlocked.push(badge.id)
      credit(next, badge.xp, badge.coins)
    }
  }
  const rank = playerRank(next.xp)
  return { ...next, settlements: { ...data.settlements, [id]: {
    xp: next.xp - data.xp, coins: next.coinsEarned - data.coinsEarned, badges: unlocked,
    rank: rank !== playerRank(data.xp) ? rank.title : null,
  } } }
}

export function sessionRewards(data, game) {
  const receipts = Array.from({ length: game.mode === 'endless' ? game.round : 0 }, (_, index) =>
    data.settlements[`${game.sessionId}:round-${index + 1}`])
  receipts.push(data.settlements[`${game.sessionId}:final`])
  return receipts.filter(Boolean).reduce((total, receipt) => ({
    xp: total.xp + receipt.xp, coins: total.coins + receipt.coins,
    badges: [...total.badges, ...receipt.badges], rank: receipt.rank ?? total.rank,
  }), { xp: 0, coins: 0, badges: [], rank: null })
}
