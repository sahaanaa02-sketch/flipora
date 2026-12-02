import { localDate, shiftDay, validDay } from './daily.js'
import { difficulties, modes } from './modes.js'
import { remainingTime } from './game.js'

export const historyLimit = 200
export const activityModes = { ...Object.fromEntries(Object.entries(modes).map(([id, mode]) => [id, mode.label])),
  adventure: 'Adventure', daily: 'Daily Challenge' }
export const leaderboardMetrics = { performance: 'Mode ranking', score: 'Highest score', time: 'Fastest time', moves: 'Fewest moves', round: 'Highest round' }
const number = (value) => Number.isFinite(value) && value >= 0 ? value : 0

export function recordGame(game, rewards, stars, stamp) {
  const mode = game.daily ? 'daily' : game.mode
  const difficulty = game.mode === 'endless' ? 'easy' : game.rules.difficulty
  const { countdown, lives, preview, shuffle } = game.rules
  const config = mode === 'daily' ? game.daily.id : mode === 'adventure' ? String(game.settings.level) :
    mode === 'custom' ? [countdown, lives, preview, shuffle].join(':') : 'standard'
  return {
    id: game.sessionId, at: stamp, day: localDate(new Date(stamp)), mode, difficulty, config,
    level: mode === 'adventure' ? game.settings.level : null, challenge: game.daily?.id ?? null,
    challengeMode: game.daily ? game.mode : null,
    outcome: game.won ? 'won' : game.reason === 'ended' ? 'ended' : 'lost',
    duration: game.elapsed, moves: game.moves, pairs: game.totalMatched, misses: game.moves - game.totalMatched,
    accuracy: game.moves ? game.totalMatched / game.moves : 0, score: game.score, combo: game.highestCombo,
    stars, xp: rewards.xp, coins: rewards.coins, powers: game.powerUses,
    round: game.mode === 'endless' ? game.round : null, lives: game.lives, timeLeft: remainingTime(game, 0),
  }
}

export function normalizeRecord(value) {
  if (typeof value?.id !== 'string' || !/^[\w-]{1,80}$/.test(value.id) ||
      typeof value.at !== 'string' || !Number.isFinite(Date.parse(value.at)) ||
      !Object.hasOwn(activityModes, value.mode) || !Object.hasOwn(difficulties, value.difficulty) ||
      !['won', 'lost', 'ended'].includes(value.outcome)) return null
  const fields = ['duration','moves','pairs','misses','score','combo','stars','xp','coins','powers']
  return {
    id: value.id, at: new Date(value.at).toISOString(), day: validDay(value.day) ? value.day : localDate(new Date(value.at)),
    mode: value.mode, difficulty: value.difficulty, outcome: value.outcome,
    config: typeof value.config === 'string' && /^[\w:-]{1,80}$/.test(value.config) ? value.config : 'standard',
    level: Number.isInteger(value.level) && value.level >= 1 && value.level <= 20 ? value.level : null,
    challenge: typeof value.challenge === 'string' && /^daily-v1-\d{4}-\d{2}-\d{2}$/.test(value.challenge) ? value.challenge : null,
    challengeMode: Object.hasOwn(modes, value.challengeMode) ? value.challengeMode : null,
    ...Object.fromEntries(fields.map((field) => [field, number(value[field])])),
    accuracy: Math.min(1, number(value.accuracy)),
    round: value.round == null ? null : number(value.round),
    lives: value.lives == null ? null : number(value.lives),
    timeLeft: value.timeLeft == null ? null : number(value.timeLeft),
  }
}

export function filterActivity(records, { mode = '', difficulty = '', outcome = '', assistance = '' } = {}) {
  return records.filter((record) => (!mode || mode === record.mode) && (!difficulty || difficulty === record.difficulty) &&
    (!outcome || (outcome === 'lost' ? record.outcome !== 'won' : outcome === record.outcome)) &&
    (!assistance || (assistance === 'assisted') === (record.powers > 0)))
}

export function configKey(record) {
  return [record.mode, record.difficulty, record.config, record.powers > 0 ? 'assisted' : 'unassisted'].join('|')
}

export function configLabel(record) {
  const detail = record.level !== null ? 'Level ' + record.level : record.challenge ?? (
    record.mode === 'custom' && record.config !== 'standard' ? 'Custom rules ' + record.config.split(':')
      .map((value, index) => value && Number(value) ? [Number(value) / 1000 + 's clock', value + ' lives', Number(value) / 1000 + 's preview', 'shuffle / ' + value][index] : '')
      .filter(Boolean).join(', ') : '')
  return [activityModes[record.mode], record.mode === 'endless' ? 'Starts Easy' : difficulties[record.difficulty].label, detail, record.powers ? 'Assisted' : 'Unassisted']
    .filter(Boolean).join(' · ')
}

function comparePerformance(a, b) {
  const mode = a.challengeMode ?? a.mode
  if (mode === 'endless') return b.round - a.round || b.score - a.score
  if (mode === 'time') return b.timeLeft - a.timeLeft || b.score - a.score
  if (mode === 'survival') return b.lives - a.lives || b.score - a.score
  if (mode === 'adventure') return b.stars - a.stars || a.duration - b.duration || a.moves - b.moves
  return a.duration - b.duration || a.moves - b.moves || b.score - a.score
}

export function rankRecords(records, metric = 'performance') {
  const eligible = records.filter((record) => metric === 'round' ? record.round !== null :
    record.outcome === 'won' || (record.mode === 'endless' && ['performance','score'].includes(metric)))
  const comparisons = {
    score: (a,b) => b.score - a.score, moves: (a,b) => a.moves - b.moves,
    time: (a,b) => a.duration - b.duration, round: (a,b) => b.round - a.round,
  }
  const compare = comparisons[metric] ?? comparePerformance
  return [...eligible].sort((a,b) => compare(a,b) || comparePerformance(a,b) || b.at.localeCompare(a.at)).slice(0,10)
}

export function keepLeaders(groups, record) {
  if (record.outcome !== 'won' && record.mode !== 'endless') return groups
  const key = configKey(record)
  const candidates = [...(groups[key] ?? []).filter(({ id }) => id !== record.id), record]
  const byId = new Map(Object.keys(leaderboardMetrics).flatMap((metric) => rankRecords(candidates, metric)).map((entry) => [entry.id, entry]))
  const updated = { ...groups, [key]: [...byId.values()] }
  const variable = Object.entries(updated).filter(([id]) => id.startsWith('daily|') || id.startsWith('custom|'))
  const newest = (rows) => rows.reduce((latest, row) => row.at > latest ? row.at : latest, '')
  variable.sort(([,a],[,b]) => newest(b).localeCompare(newest(a)))
  for (const [id] of variable.slice(48)) delete updated[id]
  return updated
}

export function normalizeActivity(saved) {
  const parse = (input, limit) => {
    const rows = new Map()
    for (const value of (Array.isArray(input) ? input.slice(0,limit) : [])) {
      const record = normalizeRecord(value)
      if (record && !rows.has(record.id)) rows.set(record.id, record)
    }
    return [...rows.values()]
  }
  const history = parse(saved?.history, historyLimit).sort((a,b) => b.at.localeCompare(a.at))
  let leaders = {}
  for (const rows of Object.values(saved?.leaders ?? {}).slice(0,200)) {
    for (const record of parse(rows, 50)) leaders = keepLeaders(leaders, record)
  }
  return { history, leaders }
}

export function summarizeActivity(records, range, today) {
  const from = range ? shiftDay(today, 1 - range) : null
  const rows = records.filter(({ day }) => !from || (day >= from && day <= today))
  const chronological = [...rows].sort((a,b) => a.at.localeCompare(b.at))
  const wins = rows.filter(({ outcome }) => outcome === 'won')
  const average = (list, key) => list.length ? list.reduce((sum, row) => sum + row[key], 0) / list.length : null
  const distribution = Object.entries(activityModes).map(([id, label]) => ({ label, value: rows.filter(({ mode }) => mode === id).length }))
    .filter(({ value }) => value > 0).sort((a,b) => b.value - a.value)
  const activeDays = [...new Set(chronological.map(({ day }) => day))]
  const byDay = (day, key) => rows.filter((row) => row.day === day).reduce((sum, row) => sum + (key ? row[key] : 1), 0)
  const series = (days, key) => days.map((label) => ({ label, value: byDay(label, key) }))
  return {
    rows, wins, losses: rows.length - wins.length, accuracy: average(rows, 'accuracy'),
    duration: average(wins, 'duration'), moves: average(rows, 'moves'),
    distribution, favorite: distribution[0]?.label ?? null,
    activity: series(Array.from({ length: 7 }, (_, i) => shiftDay(today, i - 6))),
    xp: series(activeDays, 'xp'), coins: series(activeDays, 'coins'),
    accuracyTrend: chronological.map(({ at, accuracy }) => ({ label: at, value: Math.round(accuracy * 100) })),
  }
}
