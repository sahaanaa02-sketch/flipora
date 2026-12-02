import React, { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { motion, MotionConfig, useReducedMotion } from 'framer-motion'
import {
  ArrowLeft, ArrowRight, AudioLines, CircleHelp, Clock3, Clover, Command, Crown,
  Diamond, Flame, Gamepad2, Gem, House, Layers3, Magnet, Moon, Orbit, Pause,
  Play, RotateCcw, Sparkles, Star, Target, Trophy, Volume2, VolumeX, X, Zap,
} from 'lucide-react'
import '@fontsource-variable/outfit/wght.css'
import '@fontsource-variable/inter/wght.css'
import {
  createGame, difficulties, elapsedTime, formatTime, pauseGame, resolveMismatch,
  resumeGame, selectCard,
} from './game.js'
import { loadPreferences, playSound, recordCompletion, savePreferences } from './preferences.js'
import './styles.css'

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
  useEffect(() => {
    const element = dialog.current
    element.showModal()
    return () => element.close()
  }, [])
  return (
    <dialog ref={dialog} aria-labelledby="dialog-title" onCancel={(event) => {
      event.preventDefault()
      onClose()
    }}>
      <div className="modal-header">
        <h2 id="dialog-title">{title}</h2>
        <button type="button" className="icon-button" aria-label="Close dialog" onClick={onClose}><X /></button>
      </div>
      {children}
    </dialog>
  )
}

function Illustration({ victory = false }) {
  const reduced = useReducedMotion()
  return (
    <div className={`illustration ${victory ? 'victory-art' : ''}`} aria-hidden="true">
      <div className="art-grid" />
      <div className="orbit orbit-outer" />
      <div className="orbit orbit-inner" />
      <Sparkles className="art-spark art-spark-top" />
      <Sparkles className="art-spark art-spark-bottom" />
      <i className="art-dot dot-one" /><i className="art-dot dot-two" /><i className="art-dot dot-three" />
      <motion.div className="art-stack" animate={reduced ? undefined : { y: [0, -8, 0] }}
        transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}>
        <div className="art-card art-card-back"><Diamond /></div>
        <div className="art-card art-card-front">
          <Diamond className="card-corner corner-top" />
          {victory ? <Trophy className="art-symbol" /> : <Zap className="art-symbol" />}
          <Diamond className="card-corner corner-bottom" />
        </div>
      </motion.div>
      {victory && !reduced && Array.from({ length: 10 }, (_, index) => {
        const angle = index * Math.PI / 5
        return <motion.i key={index} className="confetti" initial={{ scale: 0, opacity: 1 }}
          animate={{ x: Math.cos(angle) * 145, y: Math.sin(angle) * 105, scale: [0, 1, 0], opacity: [1, 1, 0] }}
          transition={{ duration: 1.05, delay: index * 0.025 }} />
      })}
    </div>
  )
}

function Welcome({ preferences, onDifficulty, onStart, onHelp }) {
  return (
    <>
      <section className="hero panel" aria-labelledby="welcome-title">
        <div className="hero-copy">
          <div className="hero-label"><Gamepad2 size={15} /> MEMORY MATCH GAME</div>
          <h1 id="welcome-title">Flip. Match.<br /><span>Master.</span></h1>
          <p>Flip cards, find matching pairs, and see how fast you can clear the board. Think you can beat your best?</p>
          <button className="text-button" onClick={onHelp}><CircleHelp size={17} /> How to play <ArrowRight size={15} /></button>
        </div>
        <Illustration />
      </section>

      <div className="welcome-panels">
        <section className="panel selection" aria-labelledby="difficulty-title">
          <div className="section-heading"><span className="section-icon"><Gamepad2 /></span><div>
            <h2 id="difficulty-title">Choose difficulty</h2><p>Pick your challenge to get started.</p>
          </div></div>
          <fieldset className="level-list">
            <legend className="sr-only">Difficulty</legend>
            {levels.map(({ id, Icon }) => {
              const level = difficulties[id]
              return (
                <label className={`level level-${id}`} key={id}>
                  <input type="radio" name="difficulty" value={id}
                    checked={preferences.difficulty === id} onChange={() => onDifficulty(id)} />
                  <span className="level-icon"><Icon /></span>
                  <span className="level-name"><strong>{level.label}</strong><small>{level.pairs * 2} cards · {level.pairs} pairs</small></span>
                  <span className="radio-dot" aria-hidden="true" />
                </label>
              )
            })}
          </fieldset>
          <button className="primary start" onClick={onStart}><Play size={17} fill="currentColor" /> Start game <ArrowRight size={17} /></button>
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

function GameBoard({ game, difficulty, onSelect, onPause, onResume, onRestart, onHome }) {
  const [now, setNow] = useState(() => performance.now())
  const heading = useRef(null)
  const pauseButton = useRef(null)
  const restorePauseFocus = useRef(false)
  useEffect(() => heading.current.focus(), [])
  useEffect(() => {
    if (!game.paused && restorePauseFocus.current) {
      pauseButton.current.focus()
      restorePauseFocus.current = false
    }
  }, [game.paused])
  useEffect(() => {
    if (game.startedAt === null) return
    const tick = () => setNow(performance.now())
    tick()
    const timer = window.setInterval(tick, 125)
    return () => window.clearInterval(timer)
  }, [game.startedAt])

  const { pairs, label } = difficulties[difficulty]
  const matched = game.matched.length / 2
  const time = elapsedTime(game, Math.max(now, game.startedAt ?? 0))
  return (
    <section className="game-shell" aria-labelledby="game-title">
      <div className="game-heading">
        <button className="text-button" onClick={onHome}><ArrowLeft size={17} /> Home</button>
        <span className={`level-pill level-${difficulty}`}>{label}</span>
      </div>
      <div className="panel game-panel">
        <h1 id="game-title" ref={heading} tabIndex={-1}>Find the pairs</h1>
        <div className="game-stats">
          <div><Clock3 /><span>Time<strong>{formatTime(time)}</strong></span></div>
          <div><RotateCcw /><span>Moves<strong>{game.moves}</strong></span></div>
          <div><Layers3 /><span>Matched<strong>{matched} / {pairs}</strong></span></div>
        </div>
        <progress aria-label="Matched pairs" value={matched} max={pairs} />
        <div className={`board board-${difficulty}`} inert={game.paused ? true : undefined}>
          {game.cards.map(({ id, symbol }, index) => {
            const matchedCard = game.matched.includes(id)
            const revealed = matchedCard || game.open.includes(id)
            const [name, Icon, color] = symbols[symbol]
            const disabled = game.paused || revealed || game.open.length === 2
            return (
              <button key={id} className={`memory-card${revealed ? ' revealed' : ''}${matchedCard ? ' matched' : ''}`}
                aria-label={`Card ${index + 1}${revealed ? `, ${name}${matchedCard ? ', matched' : ''}` : ', face down'}`}
                aria-disabled={disabled}
                onClick={() => onSelect(id)}>
                <span className="card-flipper" aria-hidden="true">
                  <span className="card-back"><Sparkles /></span>
                  <span className="card-face" style={{ '--symbol': color }}><Icon /></span>
                </span>
              </button>
            )
          })}
        </div>
        <div className="game-actions">
          <button className="secondary" ref={pauseButton} onClick={() => {
            restorePauseFocus.current = true
            onPause()
          }}><Pause size={17} /> Pause</button>
          <button className="secondary" onClick={onRestart}><RotateCcw size={17} /> Restart</button>
        </div>
        <p role="status" className="sr-only">{matched} of {pairs} pairs matched</p>
      </div>
      {game.paused && <Modal title="Game paused" onClose={onResume}>
        <p>Your timer will continue when you resume.</p>
        <button className="primary modal-action" autoFocus onClick={onResume}><Play size={17} /> Resume game</button>
      </Modal>}
    </section>
  )
}

function Result({ result, difficulty, onReplay, onChange, onHome }) {
  const heading = useRef(null)
  useEffect(() => heading.current.focus(), [])
  return (
    <section className="panel result-panel" aria-labelledby="result-title">
      <Illustration victory />
      <span className={`level-pill level-${difficulty}`}>{difficulties[difficulty].label}</span>
      <h1 id="result-title" tabIndex={-1} ref={heading}>Congratulations!</h1>
      <p>You matched every pair.</p>
      {result.best && <div className="best-badge"><Trophy size={16} /> New personal best</div>}
      <div className="result-stats">
        <div><Clock3 size={19} /><span>Completion time<strong>{formatTime(result.time)}</strong></span></div>
        <div><Target size={19} /><span>Total moves<strong>{result.moves}</strong></span></div>
      </div>
      <div className="result-actions">
        <button className="primary" onClick={onReplay}><RotateCcw size={17} /> Play again</button>
        <button className="secondary" onClick={onChange}><Layers3 size={17} /> Change difficulty</button>
      </div>
      <button className="text-button" onClick={onHome}><House size={16} /> Return to home</button>
    </section>
  )
}

function App() {
  const [preferences, setPreferences] = useState(loadPreferences)
  const [screen, setScreen] = useState('welcome')
  const [game, setGame] = useState(null)
  const [session, setSession] = useState(0)
  const [result, setResult] = useState(null)
  const [helpOpen, setHelpOpen] = useState(false)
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
    if (screen !== 'game' || game.mismatchAt === null) return
    const pending = game
    let timer
    function resolve() {
      if (gameRef.current !== pending) return
      const now = performance.now()
      const next = resolveMismatch(pending, now)
      if (next === pending) {
        timer = window.setTimeout(resolve, Math.ceil(pending.mismatchAt - now))
        return
      }
      updateGame(next)
    }
    timer = window.setTimeout(resolve, Math.max(0, Math.ceil(pending.mismatchAt - performance.now())))
    return () => window.clearTimeout(timer)
  }, [game, screen])

  function updateGame(next) {
    gameRef.current = next
    setGame(next)
  }

  function start() {
    updateGame(createGame(difficulty))
    setSession((previous) => previous + 1)
    setScreen('game')
    window.scrollTo(0, 0)
  }

  function home(changeDifficulty = false) {
    updateGame(null)
    setScreen('welcome')
    requestAnimationFrame(() => {
      const target = changeDifficulty ? main.current.querySelector('input:checked') : main.current
      target?.focus()
    })
  }

  function flip(id) {
    const current = gameRef.current
    if (!current) return
    const next = selectCard(current, id, performance.now())
    if (next === current) return
    updateGame(next)
    if (sound) playSound(audio, next.outcome)
    if (next.won) {
      const completion = recordCompletion(records, difficulty, next.elapsed, next.moves)
      setPreferences((previous) => ({ ...previous, records: completion.records }))
      setResult({ best: completion.best, time: next.elapsed, moves: next.moves })
      setScreen('result')
      window.scrollTo(0, 0)
    }
  }

  return (
    <MotionConfig reducedMotion="user">
      <header className="site-header">
        <div className="site-width flex items-center justify-between">
          <button className="brand" aria-label="Flipora home" onClick={() => home()}>
            <img src={`${import.meta.env.BASE_URL}flipora.svg`} alt="" width="37" height="37" /> Flipora<span>.</span>
          </button>
          <button className="sound-button" aria-label="Sound" aria-pressed={sound}
            onClick={() => setPreferences((previous) => ({ ...previous, sound: !previous.sound }))}>
            {sound ? <Volume2 size={18} /> : <VolumeX size={18} />} <span>Sound {sound ? 'on' : 'off'}</span>
          </button>
        </div>
      </header>
      <main className="site-width" tabIndex={-1} ref={main}>
        {screen === 'welcome' && <Welcome preferences={preferences} onStart={start} onHelp={() => setHelpOpen(true)}
          onDifficulty={(id) => setPreferences((previous) => ({ ...previous, difficulty: id }))} />}
        {screen === 'game' && <GameBoard key={session} game={game} difficulty={difficulty} onSelect={flip}
          onPause={() => updateGame(pauseGame(gameRef.current, performance.now()))}
          onResume={() => updateGame(resumeGame(gameRef.current, performance.now()))}
          onRestart={start} onHome={() => home()} />}
        {screen === 'result' && <Result result={result} difficulty={difficulty} onReplay={start}
          onChange={() => home(true)} onHome={() => home()} />}
      </main>
      <footer className="site-width site-footer"><span>Flipora</span><span>Flip. Match. Master.</span></footer>
      {helpOpen && <Modal title="How to play" onClose={() => setHelpOpen(false)}>
        <ol className="rules">
          <li>Choose a difficulty and start a game.</li>
          <li>Flip two cards to look for matching symbols. Each pair attempt counts as one move.</li>
          <li>Matches stay face up. Other cards flip back after a short delay.</li>
          <li>Match every pair and beat your best time or fewest moves.</li>
        </ol>
        <button className="primary modal-action" onClick={() => setHelpOpen(false)}>Got it <ArrowRight size={17} /></button>
      </Modal>}
    </MotionConfig>
  )
}

createRoot(document.getElementById('root')).render(<App />)
