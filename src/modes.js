import { adventureLevels } from './adventure.js'

export const difficulties = {
  easy: { label: 'Easy', pairs: 6 },
  medium: { label: 'Medium', pairs: 8 },
  hard: { label: 'Hard', pairs: 12 },
}

export const adventureMode = { label: 'Adventure', color: '#ffd183' }

export const modes = {
  classic: { label: 'Classic', description: 'Find every pair at your own pace.', challenge: 'Three difficulties', color: '#bd9cff' },
  time: { label: 'Time Attack', description: 'Beat the clock and earn time with every match.', challenge: '60 seconds · +3 per match', color: '#79dcef' },
  survival: { label: 'Survival', description: 'Make every flip count with a limited number of mistakes.', challenge: '5 lives', color: '#ff9da9' },
  endless: { label: 'Endless', description: 'Clear board after board as the challenge grows.', challenge: 'Escalating rounds', color: '#83e4b8' },
  flash: { label: 'Flash Memory', description: 'Memorize the board before the cards turn over.', challenge: '3-second preview', color: '#ffd183' },
  chaos: { label: 'Chaos', description: 'Keep track of cards as the board changes around you.', challenge: 'Shuffle every 5 moves', color: '#f1a8ef' },
  custom: { label: 'Custom Game', description: 'Set your own rules and build a memory challenge.', challenge: 'Four optional rules', color: '#a6b8ff' },
}

export const customOptions = [
  { key: 'countdown', label: 'Countdown', unit: 'seconds', min: 10, max: 180, value: 60 },
  { key: 'lives', label: 'Limited lives', unit: 'lives', min: 1, max: 10, value: 5 },
  { key: 'preview', label: 'Card preview', unit: 'seconds', min: 1, max: 10, value: 3 },
  { key: 'shuffle', label: 'Periodic shuffle', unit: 'moves', min: 1, max: 15, value: 5 },
]

export const initialCustom = {
  pairs: 6,
  ...Object.fromEntries(customOptions.map(({ key, value }) => [key, { enabled: false, value }])),
}

export function validateCustom(settings) {
  return [6, 8, 12].includes(settings?.pairs) && customOptions.every(({ key, min, max }) => {
    const option = settings[key]
    return typeof option?.enabled === 'boolean' &&
      (!option.enabled || (Number.isInteger(option.value) && option.value >= min && option.value <= max))
  })
}

export function difficultyForPairs(pairs) {
  return Object.keys(difficulties).find((key) => difficulties[key].pairs === pairs)
}

export function gameRules(mode, difficulty, settings, round = 1) {
  const rules = { difficulty, countdown: null, lives: null, preview: 0, shuffle: 0, bonus: 0 }
  switch (mode) {
    case 'classic': return rules
    case 'time': return { ...rules, countdown: 60000, bonus: 3000 }
    case 'survival': return { ...rules, lives: 5 }
    case 'flash': return { ...rules, preview: 3000 }
    case 'chaos': return { ...rules, shuffle: 5 }
    case 'endless': return {
      ...rules,
      difficulty: round === 1 ? 'easy' : round === 2 ? 'medium' : 'hard',
      lives: round < 2 ? null : round < 4 ? 7 : round < 6 ? 5 : 3,
      countdown: round < 3 ? null : Math.max(30000, 95000 - round * 5000),
    }
    case 'adventure': {
      const level = adventureLevels[settings?.level - 1]
      if (!level || settings.level !== level.id) throw new RangeError('Unknown Adventure level')
      return { ...rules, difficulty: difficultyForPairs(level.pairs), lives: level.lives,
        countdown: level.seconds === null ? null : level.seconds * 1000,
        preview: level.preview * 1000, shuffle: level.shuffle }
    }
    case 'custom': {
      if (!validateCustom(settings)) throw new RangeError('Invalid custom game settings')
      const value = (key, fallback) => settings[key].enabled ? settings[key].value : fallback
      return {
        ...rules,
        difficulty: difficultyForPairs(settings.pairs),
        countdown: settings.countdown.enabled ? settings.countdown.value * 1000 : null,
        lives: value('lives', null),
        preview: value('preview', 0) * 1000,
        shuffle: value('shuffle', 0),
      }
    }
    default: throw new RangeError('Unknown game mode')
  }
}
