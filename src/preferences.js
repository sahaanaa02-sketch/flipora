import { difficulties } from './game.js'

const key = 'flipora.preferences'

export function loadPreferences() {
  let saved
  try {
    saved = JSON.parse(localStorage.getItem(key))
  } catch {
    saved = null
  }
  const records = {}
  for (const [difficulty, { pairs }] of Object.entries(difficulties)) {
    const record = saved?.records?.[difficulty]
    const time = Number.isFinite(record?.time) && record.time >= 0 ? record.time : null
    const moves = Number.isSafeInteger(record?.moves) && record.moves >= pairs ? record.moves : null
    if (time !== null || moves !== null) records[difficulty] = { time, moves }
  }
  return {
    difficulty: Object.hasOwn(difficulties, saved?.difficulty) ? saved.difficulty : 'easy',
    sound: typeof saved?.sound === 'boolean' ? saved.sound : true,
    records,
  }
}

export function savePreferences(preferences) {
  try {
    const serialized = JSON.stringify(preferences)
    if (localStorage.getItem(key) !== serialized) localStorage.setItem(key, serialized)
  } catch {
    // Play remains available when browser storage is restricted.
  }
}

export function eligibleForClassicBest(game) {
  return game.mode === 'classic' && !game.daily && game.won && game.powerUses === 0
}

export function recordCompletion(records, difficulty, time, moves) {
  const previous = records[difficulty]
  const faster = previous?.time == null || time < previous.time
  const fewer = previous?.moves == null || moves < previous.moves
  return {
    best: faster || fewer,
    records: { ...records, [difficulty]: {
      time: faster ? time : previous.time,
      moves: fewer ? moves : previous.moves,
    } },
  }
}

const melodies = {
  flip: [440],
  match: [523, 659, 784],
  miss: [330, 220],
  win: [523, 659, 784, 1047],
  loss: [330, 262, 196],
}

export function playSound(audio, effect, level = 1) {
  if (level === 0) return
  if (!window.AudioContext) return
  try {
    audio.current ??= new AudioContext()
    const context = audio.current
    if (context.state === 'suspended') context.resume().catch(() => {})
    melodies[effect].forEach((frequency, index) => {
      const start = context.currentTime + index * 0.085
      const tone = context.createOscillator()
      const volume = context.createGain()
      tone.type = 'sine'
      tone.frequency.value = frequency
      volume.gain.setValueAtTime(0.0001, start)
      volume.gain.exponentialRampToValueAtTime(Math.max(0.0001, 0.075 * level), start + 0.014)
      volume.gain.exponentialRampToValueAtTime(0.0001, start + 0.15)
      tone.connect(volume).connect(context.destination)
      tone.start(start)
      tone.stop(start + 0.16)
    })
  } catch {
    // Audio availability depends on the browser and output device.
  }
}
