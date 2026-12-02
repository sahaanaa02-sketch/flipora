import { useEffect, useRef } from 'react'
import { musicStyles } from './themes.js'

const patterns = [
  { beat: .34, wave: 'sine', notes: [57,64,67,64,55,62,65,62,53,60,64,60,55,62,67,62] },
  { beat: .54, wave: 'sine', notes: [45,57,64,69,48,60,67,72,43,55,62,67,46,58,65,70] },
  { beat: .19, wave: 'triangle', notes: [60,67,72,67,63,70,75,70,65,72,77,72,58,65,70,65] },
]

export function useMusic(settings) {
  const audio = useRef(null)
  const interacted = useRef(false)
  const active = useRef(null)
  const volume = useRef(settings.musicVolume)
  const playingGain = useRef(null)

  useEffect(() => {
    volume.current = settings.musicVolume
    if (playingGain.current && audio.current) {
      playingGain.current.gain.setTargetAtTime(settings.musicVolume * .19, audio.current.currentTime, .04)
    }
  }, [settings.musicVolume])

  useEffect(() => {
    const nodes = new Map()
    let timer
    let master
    let generation = 0
    const pattern = patterns[musicStyles.indexOf(settings.style)] ?? patterns[0]

    function stop() {
      generation += 1
      clearInterval(timer)
      timer = undefined
      for (const [oscillator, envelope] of nodes) {
        oscillator.onended = null
        try { oscillator.stop() } catch { /* It may have ended between ticks. */ }
        oscillator.disconnect()
        envelope.disconnect()
      }
      nodes.clear()
      master?.disconnect()
      master = undefined
      playingGain.current = null
    }

    async function start() {
      if (!settings.music || !interacted.current || document.hidden || timer !== undefined || !window.AudioContext) return
      const attempt = ++generation
      try {
        audio.current ??= new AudioContext()
        const context = audio.current
        if (context.state !== 'running') await context.resume()
        if (attempt !== generation || document.hidden || context.state !== 'running') return
        master = context.createGain()
        master.gain.value = volume.current * .19
        playingGain.current = master
        master.connect(context.destination)
        let position = 0
        let time = context.currentTime + .04
        function schedule() {
          time = Math.max(time, context.currentTime + .015)
          while (time < context.currentTime + .12) {
            const note = pattern.notes[position % pattern.notes.length]
            const oscillator = context.createOscillator()
            const envelope = context.createGain()
            oscillator.type = pattern.wave
            oscillator.frequency.value = 440 * 2 ** ((note - 69) / 12)
            envelope.gain.setValueAtTime(.001, time)
            envelope.gain.exponentialRampToValueAtTime(.24, time + .027)
            envelope.gain.exponentialRampToValueAtTime(.001, time + pattern.beat * 1.35)
            oscillator.connect(envelope).connect(master)
            nodes.set(oscillator, envelope)
            oscillator.onended = () => { nodes.delete(oscillator); oscillator.disconnect(); envelope.disconnect() }
            oscillator.start(time)
            oscillator.stop(time + pattern.beat * 1.4)
            position += 1
            time += pattern.beat
          }
        }
        schedule()
        timer = window.setInterval(schedule, 55)
      } catch {
        stop()
      }
    }

    function onGesture() {
      interacted.current = true
      start()
    }
    function onVisibility() {
      if (document.hidden) stop()
      else start()
    }
    active.current = () => {
      interacted.current = true
      if (!window.AudioContext) return
      try {
        audio.current ??= new AudioContext()
        audio.current.resume().catch(() => {})
      } catch { /* The browser can restrict audio. */ }
    }
    document.addEventListener('pointerdown', onGesture)
    document.addEventListener('keydown', onGesture)
    document.addEventListener('visibilitychange', onVisibility)
    start()
    return () => {
      document.removeEventListener('pointerdown', onGesture)
      document.removeEventListener('keydown', onGesture)
      document.removeEventListener('visibilitychange', onVisibility)
      active.current = null
      stop()
    }
  }, [settings.music, settings.style])

  useEffect(() => () => { audio.current?.close().catch(() => {}); audio.current = null }, [])
  return () => active.current?.()
}
