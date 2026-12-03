import React, { useEffect, useRef, useState } from 'react'
import { m } from 'framer-motion'
import { ArrowLeft, CalendarDays, ChartNoAxesCombined, Coins, Flame, Gamepad2, History, Layers3, Lock, Menu, Play, Settings, Trophy, UserRound } from 'lucide-react'
import { formatCountdown } from './game.js'
import { difficulties, gameRules, modes } from './modes.js'
import { achievements } from './progression.js'
import { PlayerProgress, Wallet } from './ProgressionScreens.jsx'
import { dailyBonus, dailyChallenge, localDate, shiftDay, streakMilestones, streakToday, untilMidnight } from './daily.js'
import { avatars, musicStyles, themes, validName } from './themes.js'

export function Screen({ title, children, onHome }) {
  const heading = useRef(null)
  useEffect(() => heading.current.focus(), [])
  return <section className="experience-screen">
    <button className="text-button" onClick={onHome}><ArrowLeft size={17} /> Home</button>
    <div className="mode-intro"><h1 ref={heading} tabIndex={-1}>{title}</h1></div>
    {children}
  </section>
}

function useCalendar(second = false) {
  const [now, update] = useState(() => new Date())
  useEffect(() => {
    const refresh = () => update(new Date())
    const timer = setInterval(refresh, second ? 1000 : 15000)
    window.addEventListener('focus', refresh)
    return () => {
      clearInterval(timer)
      window.removeEventListener('focus', refresh)
    }
  }, [second])
  return now
}

function RecentBadges({ data }) {
  const recent = [...achievements].filter(({ id }) => data.badges[id])
    .sort((a,b) => data.badges[b.id].localeCompare(data.badges[a.id])).slice(0, 3)
  return <div className="recent-badges">
    <h2>Recent achievements</h2>
    {recent.length ? <ul>{recent.map(({ id, title }) => <li key={id}><Trophy size={15} /> {title}</li>)}</ul> :
      <p>Your unlocked badges will appear here.</p>}
  </div>
}

const primaryNav = [['welcome','Home'], ['modes','Game Modes'], ['adventure','Adventure'], ['daily','Daily Challenge']]
const extraNav = [
  ['store','Theme Store',Layers3], ['achievements','Achievements',Trophy], ['leaderboard','Personal Leaderboard',Trophy],
  ['history','Game History',History], ['analytics','Performance Analytics',ChartNoAxesCombined],
  ['profile','Player Profile',UserRound], ['settings','Settings',Settings],
]

export function SiteNavigation({ screen, game, navigate }) {
  const [open, setOpen] = useState(false)
  const container = useRef(null)
  const toggle = useRef(null)
  const current = screen === 'setup' || screen === 'game' || screen === 'result' ?
    game?.daily ? 'daily' : game?.mode === 'adventure' ? 'adventure' : 'modes' : screen
  useEffect(() => {
    if (!open) return
    function dismiss(event) {
      if (!container.current?.contains(event.target)) setOpen(false)
    }
    document.addEventListener('pointerdown', dismiss)
    document.addEventListener('focusin', dismiss)
    return () => {
      document.removeEventListener('pointerdown', dismiss)
      document.removeEventListener('focusin', dismiss)
    }
  }, [open])
  function visit(id) {
    if (open) toggle.current.focus({ preventScroll: true })
    setOpen(false)
    navigate(id)
  }
  const button = ([id, label, Icon]) => <button key={id} aria-current={current === id ? 'page' : undefined}
    onClick={() => visit(id)}>{Icon && <Icon size={16} aria-hidden="true" />}{label}</button>
  return <nav className="site-navigation" aria-label="Flipora" ref={container} onKeyDown={(event) => {
    if (open && event.key === 'Escape') { setOpen(false); toggle.current.focus(); event.stopPropagation() }
  }}>
    <div className="nav-primary">{primaryNav.map(button)}</div>
    <button className="nav-toggle" ref={toggle} aria-expanded={open} aria-controls="site-menu"
      aria-label="Navigation menu" onClick={() => setOpen(!open)}>
      <Menu size={19} aria-hidden="true" /><span>Menu</span>
    </button>
    <div id="site-menu" className="panel nav-menu" hidden={!open}>
      <div className="nav-mobile-links">{primaryNav.map(button)}</div>
      {extraNav.map(button)}
    </div>
  </nav>
}

const avatarNames = ['Cat','Fox','Frog','Panda','Owl','Octopus','Robot','Dragon']
const avatarColors = ['#c29cff','#ffb181','#8fdbaf','#d5c9ee','#ffd68e','#f3a3da','#8bd5ff','#c9e793']
const avatarShapes = [
  'M6 15V5l8 5h4l8-5v10', 'M4 11 7 3l8 8h2l8-8 3 8-4 13-8 5-8-5z',
  'M6 15a6 6 0 1 1 10-4 6 6 0 1 1 10 4', 'M7 13a5 5 0 1 1 8-4m2 0a5 5 0 1 1 8 4',
  'M6 16 5 5l8 6h6l8-6-1 11v7l-10 5L6 23z', 'M5 22v5m5-3v5m6-5v5m6-5v5m5-7v5',
  'M5 10h22v16H5zM16 10V5m-2-1h4', 'M6 15 2 6l10 4 4-7 4 7 10-4-4 9',
]

function Avatar({ index }) {
  const color = avatarColors[index]
  return <svg viewBox="0 0 32 32" width="24" height="24" aria-hidden="true">
    <path d={avatarShapes[index]} fill="#281e46" stroke={color} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
    <rect x="6" y={index === 6 ? 11 : 10} width="20" height="15" rx={index === 6 ? 3 : 8} fill={color} />
    <circle cx="12" cy="17" r="1.5" fill="#211931" /><circle cx="20" cy="17" r="1.5" fill="#211931" />
    <path d={index === 4 ? 'm14 20 2 3 2-3z' : 'M14 21q2 2 4 0'} fill="none" stroke="#211931" strokeWidth="1.2" strokeLinecap="round" />
  </svg>
}

export function Dashboard({ data, navigate }) {
  const today = localDate(useCalendar())
  const complete = data.daily.days.includes(today)
  return <>
    <div className="dashboard-intro">
      <button className="profile-link" onClick={() => navigate('profile')}><span aria-hidden="true"><Avatar index={data.profile.avatar} /></span>
        <strong>{data.profile.name}</strong><UserRound size={16} /></button>
      <span className="dashboard-streak"><Flame size={17} /> {streakToday(data.daily, today)}-day streak</span>
    </div>
    <PlayerProgress data={data} onAdventure={() => navigate('adventure')} onAchievements={() => navigate('achievements')} />
    <div className="dashboard-grid">
      <button className="panel dashboard-card" onClick={() => navigate('daily')}><CalendarDays size={23} />
        <span><strong>Daily Challenge</strong><small>{complete ? 'Completed today' : modes[dailyChallenge(today).mode].label + ' awaits'}</small></span></button>
      <button className="panel dashboard-card" onClick={() => navigate('adventure')}><Gamepad2 size={23} />
        <span><strong>Adventure</strong><small>{Object.keys(data.adventure).length} of 20 levels cleared</small></span></button>
    </div>
    <div className="dashboard-support panel">
      <RecentBadges data={data} />
      <div className="dashboard-metrics"><h2>Player statistics</h2><dl>
        <div><dt>Games played</dt><dd>{data.played}</dd></div>
        <div><dt>Wins</dt><dd>{data.wins}</dd></div>
        <div><dt>Highest combo</dt><dd>{data.highestCombo}</dd></div>
      </dl></div>
      <button className="secondary" onClick={() => navigate('store')}><Layers3 size={17} /> Theme Store</button>
    </div>
  </>
}

export function DailyScreen({ data, onStart, onHome }) {
  const now = useCalendar(true)
  const today = localDate(now)
  const challenge = dailyChallenge(today)
  const mode = modes[challenge.mode]
  const rules = gameRules(challenge.mode, challenge.difficulty)
  const complete = data.daily.days.includes(today)
  const conditions = [
    difficulties[challenge.difficulty].pairs + ' pairs',
    rules.countdown !== null && rules.countdown / 1000 + ' seconds',
    rules.bonus > 0 && '+' + rules.bonus / 1000 + ' seconds per match',
    rules.lives !== null && rules.lives + ' lives',
    rules.preview > 0 && rules.preview / 1000 + '-second preview',
    rules.shuffle > 0 && 'Shuffle every ' + rules.shuffle + ' moves',
  ].filter(Boolean)
  return <Screen title="Daily Challenge" onHome={onHome}>
    <div className="panel experience-panel daily-feature">
      <p>{now.toLocaleDateString(undefined, { dateStyle: 'full' })}</p>
      <h2>{mode.label} · {difficulties[challenge.difficulty].label}</h2><p>{mode.description}</p>
      <div className="detail-chips">{conditions.map((condition) => <span key={condition}>{condition}</span>)}</div>
      <p>{complete ? 'Completed today. Replays still earn standard victory rewards.' : `First clear bonus · ${dailyBonus.xp} XP · ${dailyBonus.coins} coins`}</p>
      <p>Next challenge in <strong>{formatCountdown(untilMidnight(now))}</strong></p>
      <button className="primary" onClick={() => onStart(challenge)}><Play size={17} /> {complete ? 'Replay challenge' : 'Play challenge'}</button>
    </div>
    <div className="panel experience-panel streak-panel">
      <h2><Flame size={21} /> Daily streak</h2>
      <p>{streakToday(data.daily, today)} current · {data.daily.longest} longest</p>
      <ul className="streak-days">{Array.from({ length: 7 }, (_, index) => {
        const day = shiftDay(today, index - 6)
        const done = data.daily.days.includes(day)
        return <li key={day} className={done ? 'complete-day' : ''} aria-current={day === today ? 'date' : undefined}>
          <time dateTime={day}>{day.slice(5)}</time><span>{done ? 'Cleared' : day === today ? 'Today' : '—'}</span></li>
      })}</ul>
      <div className="detail-chips">{streakMilestones.map(([days,xp,coins]) => <span key={days}>{days} days · {data.daily.claimed.includes(days) ? 'Claimed' : `+${xp} XP / ${coins} coins`}</span>)}</div>
    </div>
  </Screen>
}

const previewSpace = ['⚡','★','◇','☾','♧','✦','♛','◎','⌘','◆','◉','≋']
function ThemePreview({ theme, full = false }) {
  return <div className="theme-art" style={{ '--theme-accent': theme.accent, '--theme-surface': theme.surface }}>
    <span className="theme-preview-back" aria-label="Card back">{theme.back}</span>
    <div>{(theme.id === 'space' ? previewSpace : theme.symbols).slice(0, full ? 12 : 3).map((symbol, index) =>
      <span key={symbol} aria-label={theme.names[index]}>{symbol}</span>)}</div>
  </div>
}

export function ThemeStore({ data, buy, equip, Modal, onHome }) {
  const [ownedOnly, setOwnedOnly] = useState(false)
  const [preview, setPreview] = useState(null)
  const [confirm, setConfirm] = useState(false)
  const [message, setMessage] = useState('')
  const [purchased, setPurchased] = useState(null)
  const theme = preview ? themes[preview] : null
  function close() { setConfirm(false); setPreview(null) }
  return <Screen title="Theme Store" onHome={onHome}>
    <div className="store-toolbar"><Wallet coins={data.coins} />
      <div className="dashboard-links"><button className="secondary" aria-pressed={!ownedOnly} onClick={() => setOwnedOnly(false)}>All themes</button>
        <button className="secondary" aria-pressed={ownedOnly} onClick={() => setOwnedOnly(true)}>Owned themes</button></div></div>
    <p role="status" className="experience-status">{message}</p>
    <div className="mode-grid">{Object.values(themes).filter(({ id }) => !ownedOnly || data.ownedThemes.includes(id)).map((entry) => {
      const owned = data.ownedThemes.includes(entry.id)
      const equipped = data.equippedTheme === entry.id
      return <m.article className="panel mode-card theme-card" key={entry.id} style={{ '--accent': entry.accent }}
        animate={purchased === entry.id ? { scale: [1,1.035,1] } : { scale: 1 }}>
        <ThemePreview theme={entry} /><h2>{entry.name}</h2><p>{entry.description}</p>
        <span className="mode-challenge">{equipped ? 'Equipped' : owned ? 'Owned' : <><Lock size={14} /> {entry.price} coins</>}</span>
        <div className="dashboard-links">
          <button className="secondary" aria-label={'Preview ' + entry.name} onClick={() => setPreview(entry.id)}>Preview</button>
          {owned ? <button className="secondary" disabled={equipped} onClick={() => equip(entry.id)}>Equip</button> :
            <button className="primary" aria-label={'Unlock ' + entry.name} onClick={() => { setPreview(entry.id); setConfirm(true) }}>Unlock</button>}
        </div>
      </m.article>
    })}</div>
    {theme && <Modal title={confirm ? 'Unlock ' + theme.name : theme.name + ' preview'} onClose={close}>
      <ThemePreview theme={theme} full /><p>{theme.description}</p>
      {confirm && <><p>{data.coins < theme.price ? `You need ${theme.price - data.coins} more coins to unlock this theme.` :
        `Spend ${theme.price} coins to permanently unlock this theme?`}</p>
        <div className="dashboard-links modal-action"><button className="secondary" onClick={close}>Cancel</button>
          <button className="primary" disabled={data.coins < theme.price} onClick={() => {
            if (buy(theme.id)) { setMessage(theme.name + ' unlocked'); setPurchased(theme.id); close() }
            else setMessage('This theme could not be unlocked.')
          }}><Coins size={16} /> Confirm unlock</button></div></>}
    </Modal>}
  </Screen>
}

export function Profile({ data, save, onHome }) {
  const [name, setName] = useState(data.profile.name)
  const [avatar, setAvatar] = useState(data.profile.avatar)
  const [message, setMessage] = useState('')
  const completed = Object.values(data.adventure)
  const stats = [
    ['Coins', data.coins], ['Games played', data.played], ['Wins', data.wins], ['Losses', data.losses],
    ['Win rate', data.played ? Math.round(data.wins / data.played * 100) + '%' : '—'],
    ['Matched pairs', data.matches], ['Highest combo', data.highestCombo], ['Highest score', data.highestScore],
    ['Adventure levels', completed.length + '/20'], ['Adventure stars', completed.reduce((sum, entry) => sum + entry.stars, 0) + '/60'],
    ['Achievements', Object.keys(data.badges).length + '/16'], ['Current streak', streakToday(data.daily, localDate())], ['Longest streak', data.daily.longest],
    ['Equipped theme', themes[data.equippedTheme].name],
  ]
  return <Screen title="Player Profile" onHome={onHome}>
    <PlayerProgress data={data} />
    <form className="panel experience-panel profile-form" onSubmit={(event) => {
      event.preventDefault()
      setMessage(save(name, avatar) ? 'Profile saved.' : 'Enter a name of up to 24 characters using letters, numbers, spaces or simple punctuation.')
    }}>
      <label htmlFor="display-name">Display name</label><input id="display-name" value={name} onChange={(event) => {setName(event.target.value); setMessage('')}} maxLength={72} />
      <fieldset><legend>Avatar</legend><div className="avatar-options">{avatars.map((icon, index) => <label className="avatar-option" key={icon}>
        <input type="radio" name="avatar" aria-label={avatarNames[index]}
          checked={avatar === index} onChange={() => setAvatar(index)} /><span aria-hidden="true"><Avatar index={index} /></span></label>)}</div></fieldset>
      <button className="primary" type="submit" disabled={!validName(name)}>Save profile</button>
      <p role="status">{message}</p>
    </form>
    <StatGrid stats={stats} /><RecentBadges data={data} />
  </Screen>
}

export function StatGrid({ stats }) {
  return <dl className="experience-stats">{stats.map(([label,value]) => <div className="panel" key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
}

export function SettingsScreen({ data, preferences, save, setSound, setDifficulty, onHelp, reset, Modal, onHome }) {
  const [confirm, setConfirm] = useState(false)
  const [error, setError] = useState('')
  const { settings } = data
  return <Screen title="Settings" onHome={onHome}>
    <div className="panel experience-panel settings-form">
      <h2><Settings size={20} /> Audio and display</h2>
      <label className="toggle-label">Sound effects<input role="switch" type="checkbox" checked={preferences.sound} onChange={(e) => setSound(e.target.checked)} /></label>
      <label>Effects volume <output>{Math.round(settings.effectsVolume * 100)}%</output><input type="range" min="0" max="1" step=".05" value={settings.effectsVolume}
        onChange={(e) => save({ effectsVolume: e.target.valueAsNumber })} /></label>
      <label className="toggle-label">Background music<input role="switch" type="checkbox" checked={settings.music} onChange={(e) => save({ music: e.target.checked })} /></label>
      <label>Music style<select value={settings.style} onChange={(e) => save({ style: e.target.value })}>{musicStyles.map((style) => <option key={style}>{style}</option>)}</select></label>
      <label>Music volume <output>{Math.round(settings.musicVolume * 100)}%</output><input type="range" min="0" max="1" step=".05" value={settings.musicVolume}
        onChange={(e) => save({ musicVolume: e.target.valueAsNumber })} /></label>
      <label className="toggle-label">Always reduce motion<input role="switch" type="checkbox" checked={settings.reducedMotion} onChange={(e) => save({ reducedMotion: e.target.checked })} /></label>
      <label>Default difficulty<select value={preferences.difficulty} onChange={(e) => setDifficulty(e.target.value)}>
        {Object.entries(difficulties).map(([id, {label}]) => <option key={id} value={id}>{label}</option>)}</select></label>
      <p>Equipped theme · {themes[data.equippedTheme].name}</p><p>Flipora 2.0</p>
      <button className="secondary" onClick={onHelp}>How to play</button>
    </div>
    <div className="panel experience-panel reset-panel"><h2>Local save</h2>
      <button className="secondary" onClick={() => {setError(''); setConfirm(true)}}>Reset all progress</button></div>
    {confirm && <Modal title="Reset all progress?" onClose={() => setConfirm(false)}>
      <p>This will delete Flipora’s local profile, rewards, Adventure and Daily progress, themes, Classic records, history, leaderboard, and settings.</p>
      <p role="status">{error}</p>
      <div className="dashboard-links modal-action"><button className="secondary" onClick={() => setConfirm(false)}>Cancel</button>
        <button className="primary danger" onClick={() => {if (reset()) setConfirm(false); else setError('Browser storage could not be reset.')}}>Confirm reset</button></div>
    </Modal>}
  </Screen>
}
