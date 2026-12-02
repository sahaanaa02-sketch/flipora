const modes = ['classic', 'time', 'survival', 'flash', 'chaos']
const difficulties = ['easy', 'medium', 'hard']
export const streakMilestones = [[3,50,25],[7,100,50],[14,200,100],[30,500,250]]
export const dailyBonus = { xp: 150, coins: 100 }

export function localDate(date = new Date()) {
  return [date.getFullYear(), date.getMonth() + 1, date.getDate()]
    .map((part, index) => String(part).padStart(index ? 2 : 4, '0')).join('-')
}

export function validDay(day) {
  if (typeof day !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(day)) return false
  const time = Date.parse(day)
  return Number.isFinite(time) && new Date(time).toISOString().slice(0, 10) === day
}

export function shiftDay(day, offset) {
  const date = new Date(day + 'T00:00:00Z')
  date.setUTCDate(date.getUTCDate() + offset)
  return date.toISOString().slice(0, 10)
}

export function untilMidnight(date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + 1) - date
}

function hash(value) {
  let seed = 2166136261
  for (const character of value) seed = Math.imul(seed ^ character.charCodeAt(0), 16777619)
  return seed >>> 0
}

export function seededRandom(seed) {
  let state = hash(seed)
  return () => {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0
    return state / 4294967296
  }
}

export function dailyChallenge(day) {
  if (!validDay(day)) return null
  const ordinal = Math.floor(Date.parse(day) / 86400000)
  const random = seededRandom('flipora-v1:' + day)
  return { day, id: 'daily-v1-' + day,
    mode: modes[((ordinal % modes.length) + modes.length) % modes.length],
    difficulty: difficulties[Math.floor(random() * difficulties.length)] }
}

export function streakToday(daily, today) {
  return daily.last === today || daily.last === shiftDay(today, -1) ? daily.current : 0
}

export function completeDaily(daily, day) {
  if (!validDay(day) || daily.days.includes(day) || (daily.days.length >= 400 && day < daily.days[0])) return null
  const days = [...daily.days, day].sort()
  const last = days.at(-1)
  let run = 0
  let longest = daily.longest
  let previous
  for (const date of days) {
    run = previous && shiftDay(previous, 1) === date ? run + 1 : 1
    if (date === daily.last) run = Math.max(run, daily.current)
    longest = Math.max(longest, run)
    previous = date
  }
  const milestones = streakMilestones.filter(([days]) => longest >= days && !daily.claimed.includes(days))
  return {
    daily: { days: days.slice(-400), last, current: run, longest, claimed: [...daily.claimed, ...milestones.map(([days]) => days)] },
    milestones,
  }
}
