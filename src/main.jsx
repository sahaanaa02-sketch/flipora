import React, { lazy, Suspense, useEffect, useEffectEvent, useId, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { domAnimation, LazyMotion, m, MotionConfig, useReducedMotion } from 'framer-motion'
import {
  ArrowLeft, ArrowRight, AudioLines, Check, CircleHelp, Clock3, Clover, Command, Crown,
  Diamond, Flame, Gamepad2, Gem, Heart, House, Layers3, Magnet, Moon, Orbit, Pause,
  Play, RotateCcw, Shuffle, Sparkles, Star, Target, Trophy, Volume2, VolumeX, X, Zap,
} from 'lucide-react'
import '@fontsource-variable/outfit/wght.css'
import '@fontsource-variable/inter/wght.css'
import {
  activatePower, canSelect, createGame, difficulties, elapsedTime, endSession, formatCountdown, formatTime,
  hasActiveSession, isFinished, pauseGame, powerUps, remainingTime, resumeGame, scheduleGame, selectCard,
} from './game.js'
import { eligibleForClassicBest, loadPreferences, playSound, recordCompletion, savePreferences } from './preferences.js'
import { DifficultyOptions, ModeSetup, ModesScreen } from './ModeScreens.jsx'
import { adventureMode, initialCustom, modes } from './modes.js'
import { adventureLevels, canPlayLevel } from './adventure.js'
import { accuracy, buyTheme, equipTheme, loadProgression, normalizeProgression, normalizeSettings, resetPlayerStorage,
  saveProgression, sessionRewards, settleGame, spendCoins, starsForGame, updateProfile } from './progression.js'
import { AchievementsScreen, AdventureMap, PowerControls, RewardDetails, RewardNotice, Wallet } from './ProgressionScreens.jsx'

import { Dashboard, DailyScreen, Profile, SettingsScreen, SiteNavigation, ThemeStore } from './ExperienceScreens.jsx'
import './styles.css'

const ActivityScreens = lazy(() => import('./ActivityScreens.jsx'))
import { themes } from './themes.js'
import { useMusic } from './music.js'

const comboMilestones = [2, 3, 5, 8, 10]

const levels = [
  { id: 'easy', Icon: Zap },
  { id: 'medium', Icon: Layers3 },
  { id: 'hard', Icon: Flame },
]
const symbols = [
  ['Lightning', Zap, '#c4a6ff'], ['Star', Star, '#f8ce78'], ['Diamond', Gem, '#71ddf6'],
  ['Moon', Moon, '#aeabff'], ['Flame', Flame, '#ff9e97'], ['Clover', Clover, '#79e3b6'],
  ['Crown', Crown, '#f8ce78'], ['Orbit', Orbit, '#f3a4f6'], ['Magnet', Magnet, '#ff9e97'],
  ['Target', Target, '#71ddf6'], ['Command', Command, '#aeabff'], ['Wave', AudioLines, '#79e3b6'],
]

function Modal({ title, children, onClose }) {
  const dialog = useRef(null)
  const titleId = useId()
  useEffect(() => {
    const element = dialog.current
    const previouslyFocused = document.activeElement
    element.showModal()
    element.querySelector('[data-dialog-focus]')?.focus()
    return () => {
      element.close()
      if (previouslyFocused instanceof HTMLElement && previouslyFocused.isConnected) {
        previouslyFocused.focus({ preventScroll: true })
      }
    }
  }, [])
  return (
    <dialog ref={dialog} aria-labelledby={titleId} onCancel={(event) => {
      event.preventDefault()
      onClose()
    }}>
      <div className="modal-header">
        <h2 id={titleId}>{title}</h2>
        <button type="button" className="icon-button" aria-label="Close dialog" onClick={onClose}><X /></button>
      </div>
      {children}
    </dialog>
  )
}

function Illustration({ victory = false, finale = false }) {
  const reduced = useReducedMotion()
  return (
    <div className={`illustration ${victory ? 'victory-art' : ''} ${finale ? 'finale-art' : ''}`} aria-hidden="true">
      <div className="art-grid" />
      <div className="orbit orbit-outer" />
      <div className="orbit orbit-inner" />
      <Sparkles className="art-spark art-spark-top" />
      <Sparkles className="art-spark art-spark-bottom" />
      <i className="art-dot dot-one" /><i className="art-dot dot-two" /><i className="art-dot dot-three" />
      <m.div className="art-stack" animate={reduced ? undefined : { y: [0, -8, 0] }}
        transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}>
        <div className="art-card art-card-back"><Diamond /></div>
        <div className="art-card art-card-front">
          <Diamond className="card-corner corner-top" />
          {victory ? <Trophy className="art-symbol" /> : <Zap className="art-symbol" />}
          <Diamond className="card-corner corner-bottom" />
        </div>
      </m.div>
      {victory && !reduced && Array.from({ length: finale ? 16 : 10 }, (_, index) => {
        const angle = index * 2 * Math.PI / (finale ? 16 : 10)
        return <m.i key={index} className="confetti" initial={{ scale: 0, opacity: 1 }}
          animate={{ x: Math.cos(angle) * 145, y: Math.sin(angle) * 105, scale: [0, 1, 0], opacity: [1, 1, 0] }}
          transition={{ duration: 1.05, delay: index * 0.025 }} />
      })}
    </div>
  )
}

function Welcome({ preferences, onDifficulty, onStart, onHelp, onModes, children }) {
  return (
    <>
      <section className="hero panel" aria-labelledby="welcome-title">
        <div className="hero-copy">

          <h1 id="welcome-title">Flip. Match.<br /><span>Master.</span></h1>
          <p>Match pairs, earn rewards, and see how far your memory can take you.</p>
          <div className="hero-actions">
            <button className="primary" onClick={onStart}><Play size={17} fill="currentColor" /> Quick Play</button>
            <button className="secondary" onClick={onModes}><Gamepad2 size={16} /> Game Modes</button>
          </div>
          <div className="hero-context">
            <span>Classic / {difficulties[preferences.difficulty].label}</span>
            <button className="text-button" onClick={onHelp}><CircleHelp size={16} /> How to play</button>
          </div>
        </div>
        <Illustration />
      </section>

      {children}
      <div className="welcome-panels">
        <section className="panel selection" aria-labelledby="difficulty-title">
          <div className="section-heading"><span className="section-icon"><Gamepad2 /></span><div>
            <h2 id="difficulty-title">Choose difficulty</h2><p>Pick your challenge to get started.</p>
          </div></div>
          <DifficultyOptions difficulty={preferences.difficulty} onChange={onDifficulty} />
          <button className="primary start" onClick={onStart}><Play size={17} fill="currentColor" /> Start Classic <ArrowRight size={17} /></button>
        </section>

        <section className="panel records" aria-labelledby="records-title">
          <div className="section-heading"><span className="section-icon trophy-icon"><Trophy /></span><div>
            <h2 id="records-title">Personal bests</h2><p>Your records for each difficulty.</p>
          </div></div>
          <table>
            <thead><tr><th scope="col">Difficulty</th><th scope="col"><Clock3 /> Time</th><th scope="col"><Target /> Moves</th></tr></thead>
            <tbody>{levels.map(({ id, Icon }) => {
              const record = preferences.records[id]
              return <tr key={id}><th scope="row" className={`level-${id}`}><Icon /> {difficulties[id].label}</th>
                <td>{record?.time == null ? '—' : formatTime(record.time)}</td>
                <td>{record?.moves ?? '—'}</td></tr>
            })}</tbody>
          </table>
          {Object.keys(preferences.records).length === 0 && <p className="records-note"><Sparkles size={16} /> Finish a game to set your first record.</p>}
        </section>
      </div>
    </>
  )
}

function useGameClock(running, since) {
  const [now, setNow] = useState(() => performance.now())
  useEffect(() => {
    if (!running) return
    const tick = () => setNow(performance.now())
    tick()
    const timer = window.setInterval(tick, 125)
    return () => window.clearInterval(timer)
  }, [running, since])
  return now
}

function GameClock({ game }) {
  const now = useGameClock(game.startedAt !== null, game.startedAt)
  const countdown = remainingTime(game, now)
  const urgent = countdown !== null && countdown < 10000
  return <div className={urgent ? 'time-warning' : undefined}><Clock3 aria-hidden="true" />
    <span>{urgent ? 'Low time' : countdown === null ? 'Time' : 'Time left'}<strong>{
      countdown === null ? formatTime(elapsedTime(game, now)) : formatCountdown(countdown)
    }</strong></span>
  </div>
}

function PreviewCountdown({ deadline }) {
  const now = useGameClock(true, deadline)
  return <>Memorize the cards <strong>{Math.max(1, Math.ceil((deadline - now) / 1000))}</strong></>
}

function GameBoard({ game, theme, coins, rewards, confirming, onPower, onSelect, onPause, onResume, onRestart, onHome, onEnd }) {
  const heading = useRef(null)
  useEffect(() => heading.current.focus(), [])

  const difficulty = game.rules.difficulty
  const { pairs, label } = difficulties[difficulty]
  const mode = game.mode === 'adventure' ? adventureMode : modes[game.mode]
  const preview = game.phase === 'preview'
  const powerReveal = game.phase === 'power-reveal'
  const roundComplete = game.phase === 'round-complete'
  const shuffling = game.phase === 'shuffling'
  const matched = game.matched.length / 2
  const mismatch = game.mismatchAt !== null && !game.paused
  return (
    <section className="game-shell" aria-labelledby="game-title">
      <div className="game-heading">
        <button className="text-button" onClick={onHome}><ArrowLeft size={17} /> Home</button>
        <div className="game-tags"><span className="mode-tag" style={{ color: mode.color }}>{game.daily && 'Daily · '}{mode.label}{game.mode === 'adventure' && ` · Level ${game.settings.level}`}</span>
        <span className={`level-pill level-${difficulty}`}>{label}</span></div>
      </div>
      <div className="panel game-panel">
        <h1 id="game-title" ref={heading} tabIndex={-1}>Find the pairs</h1>
        <div className="game-stats">
          <GameClock game={game} />
          <div><RotateCcw /><span>Moves<strong>{game.moves}</strong></span></div>
          <div><Layers3 /><span>Matched<strong>{matched} / {pairs}</strong></span></div>
        </div>
        <div className="mode-hud">
          <span>{game.mode === 'endless' && <>Round <strong>{game.round}</strong> </>}
            Score <strong>{game.score.toLocaleString()}</strong> · Combo <strong>×{game.combo}</strong></span>
          {game.lives !== null && <span className="life-meter" aria-label={`${game.lives} lives remaining`}>
            {Array.from({ length: game.rules.lives }, (_, index) => <Heart key={index} size={17} aria-hidden="true"
              className={index < game.lives ? 'full-heart' : 'empty-heart'} />)}
            <span className="sr-only" role="status">{game.lives} lives remaining</span>
          </span>}
        </div>
        <progress aria-label="Matched pairs" value={matched} max={pairs} />
        <div className="board-shell">
        <div className={shuffling ? 'board-status is-shuffling' : 'board-status'}>
          {preview ? <PreviewCountdown deadline={game.phaseAt} /> : powerReveal ? <><Sparkles size={16} /> Power-up reveal</> :
            shuffling ? <><Shuffle size={16} /> Shuffling unmatched cards</> : mismatch ? <><X size={16} /> No match</> : null}
        </div>
        <div className={`board board-${difficulty}${shuffling ? ' board-shuffling' : ''}${theme.id !== 'space' ? ' themed-board' : ''}`}
          style={{ '--theme-accent': theme.accent, '--theme-surface': theme.surface }} inert={game.paused ? true : undefined}>
          {game.cards.map(({ id, symbol }, index) => {
            const matchedCard = game.matched.includes(id)
            const revealed = preview || matchedCard || game.open.includes(id) || game.revealed.includes(id)
            const [, Icon, color] = symbols[symbol]
            const name = theme.names[symbol]
            const disabled = !canSelect(game) || revealed
            const incorrect = mismatch && game.open.includes(id)
            return (
              <button key={id} className={`memory-card${revealed ? ' revealed' : ''}${matchedCard ? ' matched' : ''}${incorrect ? ' incorrect' : ''}`}
                aria-label={`Card ${index + 1}${revealed ? `, ${name}${matchedCard ? ', matched' : ''}` : ', face down'}`}
                aria-disabled={disabled}
                onClick={() => { if (!disabled) onSelect(id) }}>
                <span className="card-flipper" aria-hidden="true">
                  <span className="card-back">{theme.id === 'space' ? <Sparkles /> : <span>{theme.back}</span>}</span>
                  <span className="card-face" style={{ '--symbol': color }}>
                    {(matchedCard || incorrect) && <span className="card-marker">{matchedCard ? <Check size={11} /> : <X size={11} />}</span>}{theme.id === 'space' ? <Icon /> : <span>{theme.symbols[symbol]}</span>}</span>
                </span>
              </button>
            )
          })}
        </div>
        {comboMilestones.includes(game.combo) && game.combo > 0 && (game.outcome === 'match' || game.outcome === 'win') && !roundComplete &&
          <div key={game.moves} className="combo-callout" role="status"><Sparkles size={16} /> Combo ×{game.combo}</div>}
        {roundComplete && <m.div className="round-overlay" role="status"
          initial={{ opacity: 0, scale: .94 }} animate={{ opacity: 1, scale: 1 }}>
          <Trophy size={28} /><strong>Round {game.round} complete</strong><span>Next up · Round {game.round + 1}</span>
          <span>Session rewards · {rewards.xp} XP · {rewards.coins} coins</span>
        </m.div>}
        </div>
        <div className="game-actions">
          <button className="secondary" onClick={onPause}><Pause size={17} /> Pause</button>
          <button className="secondary" onClick={onRestart}><RotateCcw size={17} /> Restart</button>
          {game.mode === 'endless' && <button className="secondary" onClick={onEnd}>End session</button>}
        </div>
        <PowerControls game={game} coins={coins} onPower={onPower} />
        <p role="status" className="sr-only">{game.paused ? 'Game paused.' : mismatch ? 'No match.' :
          shuffling ? 'Shuffling unmatched cards.' : preview ? 'Card preview started.' :
          powerReveal ? 'Power-up reveal started.' : `${matched} of ${pairs} pairs matched.`}</p>
      </div>
      {game.paused && !confirming && <Modal title="Game paused" onClose={onResume}>
        <p>The board and timer are paused. Resume to continue the same run.</p>
        <button className="primary modal-action" data-dialog-focus onClick={onResume}><Play size={17} /> Resume game</button>
      </Modal>}
    </section>
  )
}

function Result({ game, best, rewards, dailyCleared, onReplay, onChange, onHome, onMap, onNext, onDaily }) {
  const heading = useRef(null)
  useEffect(() => heading.current.focus(), [])
  const ended = game.reason === 'ended'
  const adventure = game.mode === 'adventure'
  const finale = adventure && game.won && game.settings.level === adventureLevels.length
  const mode = game.mode === 'adventure' ? adventureMode : modes[game.mode]
  const difficulty = game.rules.difficulty
  const countdown = remainingTime(game, 0)
  const stats = [
    [Clock3, game.won ? 'Completion time' : 'Time played', formatTime(game.elapsed)],
    [Target, 'Total moves', game.moves],
    [Target, 'Accuracy', `${Math.round(accuracy(game) * 100)}%`],
    [Trophy, 'Score', game.score.toLocaleString()],
    [Flame, 'Highest combo', `×${game.highestCombo}`],
    [Layers3, 'Matched pairs', game.mode === 'endless' ? game.totalMatched : `${game.totalMatched} / ${difficulties[difficulty].pairs}`],
  ]
  if (game.lives !== null) stats.push([Heart, 'Lives remaining', game.lives])
  if (countdown !== null) stats.push([Clock3, 'Time remaining', formatCountdown(countdown)])
  if (game.mode === 'endless') stats.push([Layers3, 'Round reached', game.round])
  return (
    <section className="panel result-panel" aria-labelledby="result-title">
      {game.won ? <Illustration victory finale={finale} /> : <div className="defeat-art" aria-hidden="true">
        <m.div initial={{ opacity: 0, scale: .82 }} animate={{ opacity: 1, scale: 1 }}>
          {ended ? <Layers3 size={54} /> : game.reason === 'time' ? <Clock3 size={54} /> : <Heart size={54} />}
        </m.div>
      </div>}
      <div className="game-tags result-tags"><span className="mode-tag" style={{ color: mode.color }}>{game.daily && 'Daily · '}{mode.label}{game.mode === 'adventure' && ` · Level ${game.settings.level}`}</span>
        <span className={`level-pill level-${difficulty}`}>{difficulties[difficulty].label}</span></div>
      <h1 id="result-title" tabIndex={-1} ref={heading}>{finale ? 'Adventure complete!' : game.won ? 'Congratulations!' : ended ? 'Session complete' : 'Game Over'}</h1>
      <p>{finale ? 'You cleared all 20 levels across four stages.' : game.won ? 'You matched every pair.' : ended ? 'Your Endless run has ended.' :
        game.reason === 'time' ? 'Time ran out.' : 'You ran out of lives.'}</p>
      {game.mode === 'classic' && !game.daily && game.won && <div className="best-badge"><Trophy size={16} />
        {game.powerUses ? 'Assisted result · Classic record preserved' : best ? 'New personal best' : 'Personal best still stands'}</div>}
      <div className="result-stats">
        {stats.map(([Icon, label, value]) => <div key={label}><Icon size={19} /><span>{label}<strong>{value}</strong></span></div>)}
      </div>
      {game.daily && <p>{game.won ? 'Daily Challenge cleared' : dailyCleared ? 'Previously cleared' : 'Daily Challenge incomplete'} for{' '}
        <time dateTime={game.daily.day}>{game.daily.day}</time></p>}
      <RewardDetails game={game} rewards={rewards} stars={starsForGame(game)} />
      <div className="result-actions">
        {adventure && game.won && !finale && <button className="primary" onClick={() => onNext(game.settings.level + 1)}>
          <Play size={17} /> Next level</button>}
        <button className={adventure && game.won && !finale ? 'secondary' : 'primary'} onClick={onReplay}><RotateCcw size={17} /> {adventure ? 'Replay level' : 'Play again'}</button>
        {adventure && <button className="secondary" onClick={onMap}>Adventure map</button>}
        {game.daily && <button className="secondary" onClick={onDaily}>Daily Challenge</button>}
        <button className="secondary" onClick={onChange}><Layers3 size={17} /> Change mode</button>
      </div>
      <button className="text-button" onClick={onHome}><House size={16} /> Return to home</button>
    </section>
  )
}

function App() {
  const [preferences, setPreferences] = useState(loadPreferences)
  const [progression, setProgression] = useState(loadProgression)
  const progressionRef = useRef(progression)
  const unlockMusic = useMusic(progression.settings)
  const [notice, setNotice] = useState(null)
  const [screen, setScreen] = useState('welcome')
  const [mode, setMode] = useState('classic')
  const [settings, setSettings] = useState(initialCustom)
  const [game, setGame] = useState(null)
  const [best, setBest] = useState(false)
  const [helpOpen, setHelpOpen] = useState(false)
  const [confirmation, setConfirmation] = useState(null)
  const pendingConfirmation = useRef(null)
  const gameRef = useRef(null)
  const audio = useRef(null)
  const main = useRef(null)
  const { difficulty, sound, records } = preferences

  useEffect(() => savePreferences(preferences), [preferences])
  useEffect(() => () => {
    audio.current?.close().catch(() => {})
    audio.current = null
  }, [])

  useEffect(() => {
    function saveAbandoned(event) {
      const current = gameRef.current
      if (event.persisted || !current || isFinished(current)) return
      saveProgression(settleGame(progressionRef.current, endSession(current, performance.now())))
    }
    window.addEventListener('pagehide', saveAbandoned)
    return () => window.removeEventListener('pagehide', saveAbandoned)
  }, [])

  function updateGame(next) {
    gameRef.current = next
    setGame(next)
  }

  function updateProgression(next) {
    progressionRef.current = next
    saveProgression(next)
    setProgression(next)
  }

  function settle(next) {
    const previous = progressionRef.current
    const updated = settleGame(previous, next)
    if (updated === previous) return
    updateProgression(updated)
    const receipt = updated.settlements[`${next.sessionId}:${next.phase === 'round-complete' ? `round-${next.round}` : 'final'}`]
    if (receipt.rank || receipt.badges.length) setNotice(receipt)
  }

  const clockCommit = useEffectEvent((next) => commit(next))

  function commit(next) {
    if (gameRef.current === next) return
    updateGame(next)
    if (sound && next.outcome) playSound(audio, next.outcome, progressionRef.current.settings.effectsVolume)
    if (next.phase === 'round-complete' || isFinished(next)) settle(next)
    if (!isFinished(next)) return
    if (eligibleForClassicBest(next)) {
      const completion = recordCompletion(records, next.rules.difficulty, next.elapsed, next.moves)
      setPreferences((previous) => ({ ...previous, records: completion.records }))
      setBest(completion.best)
    }
    setScreen('result')
    window.scrollTo(0, 0)
  }

  useEffect(() => {
    if (screen !== 'game') return
    return scheduleGame(game, (next) => {
      if (gameRef.current === game) clockCommit(next)
    })
  }, [game, screen])

  useEffect(() => {
    if (screen !== 'game') return
    function confirmUnload(event) {
      if (!hasActiveSession(gameRef.current)) return
      event.preventDefault()
      event.returnValue = ''
    }
    window.addEventListener('beforeunload', confirmUnload)
    return () => window.removeEventListener('beforeunload', confirmUnload)
  }, [screen])

  function requestGameAction(title, description, action) {
    if (pendingConfirmation.current) return
    const current = gameRef.current
    if (!hasActiveSession(current)) {
      action()
      return
    }
    const paused = pauseGame(current, performance.now())
    if (isFinished(paused)) {
      commit(paused)
      return
    }
    const pending = { title, description, action, resume: !current.paused, sessionId: current.sessionId }
    pendingConfirmation.current = pending
    setConfirmation(pending)
    updateGame(paused)
  }

  function closeConfirmation(confirmed) {
    const current = gameRef.current
    const pending = pendingConfirmation.current
    pendingConfirmation.current = null
    setConfirmation(null)
    if (!pending || current?.sessionId !== pending.sessionId) return
    if (confirmed) pending.action()
    else if (pending.resume) updateGame(resumeGame(current, performance.now()))
  }

  function leaveGame() {
    const current = gameRef.current
    if (current && !isFinished(current)) settle(endSession(current, performance.now()))
  }

  function start(selectedMode = mode, level = gameRef.current?.settings?.level, daily = null) {
    if (selectedMode === 'adventure' && !canPlayLevel(progressionRef.current.adventure, level)) return
    leaveGame()
    const sessionId = Array.from(crypto.getRandomValues(new Uint32Array(4)), (part) => part.toString(16).padStart(8, '0')).join('')
    setMode(selectedMode)
    updateGame(createGame(daily?.difficulty ?? difficulty, undefined, {
      mode: selectedMode, settings: selectedMode === 'adventure' ? { level } : settings,
      now: performance.now(), sessionId, daily,
    }))
    setBest(false)
    setScreen('game')
    window.scrollTo(0, 0)
  }

  function usePower(key) {
    const now = performance.now()
    const current = gameRef.current
    if (!current) return
    const data = progressionRef.current
    const next = activatePower(current, key, data.coins, now)
    if (next === current) return
    const updated = spendCoins(data, powerUps[key].cost)
    if (updated === data) return
    updateProgression(updated)
    updateGame(next)
  }

  function navigate(nextScreen) {
    requestGameAction('Leave this game?', 'Current board progress will be lost. Rewards you have earned will be kept.', () => show(nextScreen))
  }

  function show(nextScreen) {
    leaveGame()
    updateGame(null)
    setScreen(nextScreen)
    window.scrollTo(0, 0)
    if (nextScreen === 'welcome') main.current.focus()
  }

  function chooseMode(selectedMode) {
    if (selectedMode === 'adventure' || selectedMode === 'daily') {
      navigate(selectedMode)
      return
    }
    if (selectedMode === 'endless') {
      start(selectedMode)
      return
    }
    setMode(selectedMode)
    navigate('setup')
  }

  function chooseDifficulty(id) {
    setPreferences((previous) => ({ ...previous, difficulty: id }))
  }

  function changeProgress(transform) {
    const previous = progressionRef.current
    const next = transform(previous)
    if (previous === next) return false
    updateProgression(next)
    return true
  }

  function changeSettings(patch) {
    if (patch.music === true) unlockMusic()
    changeProgress((data) => ({ ...data, settings: normalizeSettings({ ...data.settings, ...patch }) }))
  }

  function reset() {
    try {
      resetPlayerStorage()
      updateProgression(normalizeProgression(null))
      setPreferences(loadPreferences())
      setNotice(null)
      setScreen('welcome')
      window.scrollTo(0, 0)
      return true
    } catch {
      return false
    }
  }

  return (
    <LazyMotion features={domAnimation}>
    <MotionConfig reducedMotion={progression.settings.reducedMotion ? 'always' : 'user'}>
    <div className={progression.settings.reducedMotion ? 'reduce-motion' : undefined}>
      <a className="skip-link" href="#main-content">Skip to content</a>
      <header className="site-header">
        <div className="site-width flex items-center justify-between">
          <button className="brand" aria-label="Flipora home" onClick={() => navigate('welcome')}>
            <img src={`${import.meta.env.BASE_URL}flipora.svg`} alt="" width="37" height="37" /> Flipora<span>.</span>
          </button>
          <SiteNavigation screen={screen} game={game} navigate={navigate} />
          <div className="header-actions"><Wallet coins={progression.coins} />
          <button className="sound-button" aria-label="Sound effects" aria-pressed={sound}
            onClick={() => setPreferences((previous) => ({ ...previous, sound: !previous.sound }))}>
            {sound ? <Volume2 size={18} /> : <VolumeX size={18} />} <span>Sound {sound ? 'on' : 'off'}</span>
          </button></div>
        </div>
      </header>
      <main id="main-content" className="site-width" tabIndex={-1} ref={main}>
        {screen === 'daily' && <DailyScreen data={progression} onHome={() => navigate('welcome')}
          onStart={(challenge) => start(challenge.mode, null, challenge)} />}
        {screen === 'store' && <ThemeStore data={progression} Modal={Modal} onHome={() => navigate('welcome')}
          buy={(id) => changeProgress((data) => buyTheme(data, id))}
          equip={(id) => changeProgress((data) => equipTheme(data, id))} />}
        {screen === 'profile' && <Profile data={progression} onHome={() => navigate('welcome')}
          save={(name, avatar) => changeProgress((data) => updateProfile(data, name, avatar))} />}
        {['history', 'leaderboard', 'analytics'].includes(screen) &&
          <Suspense fallback={<p className="section-note" role="status">Loading activity view...</p>}>
            <ActivityScreens screen={screen} data={progression} onHome={() => navigate('welcome')} />
          </Suspense>}
        {screen === 'settings' && <SettingsScreen data={progression} preferences={preferences} save={changeSettings}
          setSound={(sound) => setPreferences((old) => ({ ...old, sound }))} setDifficulty={chooseDifficulty}
          onHelp={() => setHelpOpen(true)} reset={reset} Modal={Modal} onHome={() => navigate('welcome')} />}
        {screen === 'adventure' && <AdventureMap records={progression.adventure}
          onStart={(level) => start('adventure', level)} onHome={() => navigate('welcome')} />}
        {screen === 'achievements' && <AchievementsScreen data={progression} onHome={() => navigate('welcome')} />}
        {screen === 'welcome' && <Welcome preferences={preferences} onStart={() => start('classic')}
          onHelp={() => setHelpOpen(true)} onModes={() => navigate('modes')} onDifficulty={chooseDifficulty}>
          <Dashboard data={progression} navigate={navigate} />
        </Welcome>}
        {screen === 'modes' && <ModesScreen onHome={() => navigate('welcome')} onPlay={chooseMode} />}
        {screen === 'setup' && <ModeSetup mode={mode} settings={settings} setSettings={setSettings} difficulty={difficulty}
          onDifficulty={chooseDifficulty} onBack={() => navigate('modes')} onStart={() => start()} />}
        {screen === 'game' && <GameBoard key={game.sessionId} game={game} theme={themes[progression.equippedTheme]} coins={progression.coins} onPower={usePower} confirming={confirmation !== null}
          rewards={sessionRewards(progression, game)}
          onSelect={(id) => commit(selectCard(gameRef.current, id, performance.now()))}
          onPause={() => commit(pauseGame(gameRef.current, performance.now()))}
          onResume={() => updateGame(resumeGame(gameRef.current, performance.now()))}
          onRestart={() => requestGameAction('Restart this game?', 'A fresh board will replace this run. Coins already spent stay spent.',
            () => start(game.mode, game.settings?.level, game.daily))} onHome={() => navigate('welcome')}
          onEnd={() => requestGameAction('End this Endless run?', 'You will keep rewards from completed rounds.',
            () => commit(endSession(gameRef.current, performance.now())))} />}
        {screen === 'result' && <Result game={game} best={best} dailyCleared={progression.daily.days.includes(game.daily?.day)} rewards={sessionRewards(progression, game)} onReplay={() => start(game.mode, game.settings?.level, game.daily)}
          onDaily={() => navigate('daily')}
          onMap={() => navigate('adventure')} onNext={(level) => start('adventure', level)}
          onChange={() => navigate('modes')} onHome={() => navigate('welcome')} />}
      </main>
      <footer className="site-width site-footer"><span>Flipora</span><span>Flip. Match. Master.</span></footer>
      <RewardNotice notice={notice} onDismiss={() => setNotice(null)} />
      {confirmation && <Modal title={confirmation.title} onClose={() => closeConfirmation(false)}>
        <p>{confirmation.description}</p>
        <div className="dashboard-links modal-action">
          <button className="secondary" data-dialog-focus onClick={() => closeConfirmation(false)}>Keep playing</button>
          <button className="primary danger" onClick={() => closeConfirmation(true)}>Confirm</button>
        </div>
      </Modal>}
      {helpOpen && <Modal title="How to play" onClose={() => setHelpOpen(false)}>
        <ol className="rules">
          <li>Choose a difficulty and start a game.</li>
          <li>Flip two cards to look for matching symbols. Each pair attempt counts as one move.</li>
          <li>Matches stay face up. Other cards flip back after a short delay.</li>
          <li>Match every pair to clear the board. Some modes add a clock, lives, or a card preview.</li>
          <li>Victories and Adventure clears earn rewards. You can spend coins on themes and optional power-ups.</li>
        </ol>
        <button className="primary modal-action" onClick={() => setHelpOpen(false)}>Got it <ArrowRight size={17} /></button>
      </Modal>}
    </div>
    </MotionConfig>
    </LazyMotion>
  )
}

createRoot(document.getElementById('root')).render(<App />)
