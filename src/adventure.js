export const adventureStages = [
  { title: 'The Beginning', color: '#bd9cff', levels: [
    [6], [6, 90], [8], [8, 90], [8, null, 6],
  ] },
  { title: 'The Time Trial', color: '#79dcef', levels: [
    [6, 45], [8, 60], [8, 50], [12, 100], [12, 80],
  ] },
  { title: 'The Survivor', color: '#83e4b8', levels: [
    [6, null, 4], [8, null, 5], [8, null, 4], [12, null, 6], [12, null, 5],
  ] },
  { title: 'Memory Master', color: '#ffd183', levels: [
    [8, 60, null, 3], [8, null, null, 0, 5], [12, null, 6, 3], [12, 100, null, 0, 6], [12, 120, 7, 3],
  ] },
].map(({ levels, ...stage }, index) => ({
  ...stage,
  levels: levels.map(([pairs, seconds = null, lives = null, preview = 0, shuffle = 0], position) => ({
    id: index * 5 + position + 1, pairs, seconds, lives, preview, shuffle,
  })),
}))

export const adventureLevels = adventureStages.flatMap(({ levels }) => levels)

export function unlockedLevel(records) {
  const incomplete = adventureLevels.find(({ id }) => !records[id])
  return incomplete?.id ?? adventureLevels.length
}

export function canPlayLevel(records, level) {
  return Number.isInteger(level) && level >= 1 && level <= unlockedLevel(records)
}
