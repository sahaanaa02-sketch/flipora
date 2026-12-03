import React, { useEffect, useRef } from 'react'
import { m } from 'framer-motion'
import {
  ArrowLeft, ArrowRight, Brain, Clock3, Flame, Gamepad2, Heart, Infinity as InfinityIcon, Map, CalendarDays,
  Layers3, Play, Shuffle, SlidersHorizontal, Zap,
} from 'lucide-react'
import { adventureMode, customOptions, difficulties, modes, validateCustom } from './modes.js'

const icons = {
  classic: Gamepad2, time: Clock3, survival: Heart, endless: InfinityIcon,
  flash: Brain, chaos: Shuffle, custom: SlidersHorizontal, adventure: Map, daily: CalendarDays,
}

export function DifficultyOptions({ difficulty, onChange }) {
  const difficultyIcons = { easy: Zap, medium: Layers3, hard: Flame }
  return <fieldset className="level-list">
    <legend className="sr-only">Difficulty</legend>
    {Object.entries(difficulties).map(([id, level]) => {
      const Icon = difficultyIcons[id]
      return <label className={`level level-${id}`} key={id}>
        <input type="radio" name="difficulty" value={id} checked={difficulty === id} onChange={() => onChange(id)} />
        <span className="level-icon"><Icon /></span>
        <span className="level-name"><strong>{level.label}</strong><small>{level.pairs * 2} cards · {level.pairs} pairs</small></span>
        <span className="radio-dot" aria-hidden="true" />
      </label>
    })}
  </fieldset>
}

const allModes = {
  ...modes,
  adventure: { ...adventureMode, description: 'Clear levels and unlock the next board across four stages.', challenge: '20 levels · Up to 60 stars' },
  daily: { label: 'Daily Challenge', description: 'Play the same seeded puzzle throughout the local day.', challenge: 'A new puzzle at midnight', color: '#79dcef' },
}

export function ModesScreen({ onHome, onPlay }) {
  const title = useRef(null)
  useEffect(() => title.current.focus(), [])
  return <section className="modes-screen" aria-labelledby="modes-title">
    <button className="text-button" onClick={onHome}><ArrowLeft size={17} /> Home</button>
    <div className="mode-intro">
      <h1 id="modes-title" ref={title} tabIndex={-1}>Game Modes</h1>
      <p>Choose how you want to play.</p>
    </div>
    <div className="mode-grid catalog-grid">
      {Object.entries(allModes).map(([id, mode], index) => {
        const Icon = icons[id]
        return <m.div key={id} className="panel mode-card" style={{ '--accent': mode.color }}
          initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.035 }}>
          <div className="mode-icon"><Icon size={26} /></div><Icon className="catalog-art" aria-hidden="true" />
          <h2>{mode.label}</h2>
          <p>{mode.description}</p>
          <div className="catalog-meta"><span className="mode-challenge">{mode.challenge}</span>
          <small>{id === 'daily' ? '+150 XP and 100 coins on first clear' : id === 'adventure' ? '+100 XP and 50 coins per first level clear' :
            id === 'endless' ? 'XP and coins for cleared rounds' : 'XP and coins on victory'}</small></div>
          <button className="secondary mode-play" aria-label={`Play ${mode.label}`} onClick={() => onPlay(id)}>Play <ArrowRight size={16} /></button>
        </m.div>
      })}
    </div>
  </section>
}

export function ModeSetup({ mode, settings, setSettings, difficulty, onDifficulty, onBack, onStart }) {
  const title = useRef(null)
  useEffect(() => title.current.focus(), [])
  const config = modes[mode]
  const Icon = icons[mode]
  const custom = mode === 'custom'
  function setOption(key, patch) {
    setSettings((previous) => ({ ...previous, [key]: { ...previous[key], ...patch } }))
  }
  return <section className="setup-screen" aria-labelledby="setup-title" style={{ '--accent': config.color }}>
    <button className="text-button" onClick={onBack}><ArrowLeft size={17} /> Game modes</button>
    <div className="panel setup-panel">
      <div className="section-heading"><span className="mode-icon"><Icon size={22} /></span><div>
        <h1 id="setup-title" ref={title} tabIndex={-1}>{config.label}</h1><p>{config.description}</p>
      </div></div>
      {custom ? <>
        <fieldset className="pair-options">
          <legend>Number of pairs</legend>
          <div>{[6, 8, 12].map((pairs) => <label className="pair-option" key={pairs}>
            <input type="radio" name="pairs" checked={settings.pairs === pairs}
              onChange={() => setSettings((previous) => ({ ...previous, pairs }))} />
            <strong>{pairs}</strong> pairs
          </label>)}</div>
        </fieldset>
        <div className="custom-options">
          {customOptions.map(({ key, label, unit, min, max }) => {
            const option = settings[key]
            return <div className="custom-option" key={key}>
              <label className="toggle-label"><span>{label}</span><input type="checkbox" role="switch" checked={option.enabled}
                onChange={(event) => setOption(key, { enabled: event.target.checked })} /></label>
              {option.enabled && <div className="range-row">
                <input type="range" aria-label={`${label} amount in ${unit}`} min={min} max={max} value={option.value}
                  onChange={(event) => setOption(key, { value: event.target.valueAsNumber })} />
                <output>{option.value} {unit}</output>
              </div>}
            </div>
          })}
        </div>
      </> : <DifficultyOptions difficulty={difficulty} onChange={onDifficulty} />}
      <button className="primary start" disabled={custom && !validateCustom(settings)} onClick={onStart}>
        <Play size={17} fill="currentColor" /> Start game <ArrowRight size={17} />
      </button>
    </div>
  </section>
}
