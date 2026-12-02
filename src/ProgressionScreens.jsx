import React, { useEffect, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import {
  ArrowLeft, ArrowRight, Brain, Clock3, Coins, Compass, Crown, Eye, Flag, Flame, Gem,
  Heart, Lightbulb, LockKeyhole, Map, Medal, Play, Shield, Sparkles, Sprout, Star, Target,
  Trophy, Zap,
} from 'lucide-react'
import { adventureStages, canPlayLevel, unlockedLevel } from './adventure.js'
import { difficulties, difficultyForPairs } from './modes.js'
import { achievements, playerLevel, playerRank, ranks } from './progression.js'
import { applicablePower, canUsePower, maxPowerUses, powerUps } from './game.js'

const icons = {
  seed: Sprout, compass: Compass, bolt: Zap, target: Target, brain: Brain, crown: Crown,
  gem: Gem, flag: Flag, trophy: Trophy, sparkles: Sparkles, clock: Clock3, flame: Flame,
  medal: Medal, shield: Shield, coins: Coins, star: Star,
}
const powerIcons = { hint: Lightbulb, time: Clock3, reveal: Eye, life: Heart }
const filters = ['All', ...new Set(achievements.map(({ category }) => category))]

export function Stars({ value, animated = false }) {
  return <span className="stars" role="img" aria-label={`${value} out of 3 stars`}>
    {[1, 2, 3].map((star) => <motion.span key={star} aria-hidden="true"
      initial={animated ? { opacity: 0 } : false} animate={{ opacity: 1 }} transition={{ delay: animated ? star * 0.12 : 0 }}>
      <Star className={star <= value ? 'earned-star' : ''} />
    </motion.span>)}
  </span>
}

export function Wallet({ coins }) {
  return <span className="wallet" aria-label={`${coins} coins`}><Coins size={17} aria-hidden="true" /> {coins.toLocaleString()}</span>
}

export function PlayerProgress({ data, onAdventure, onAchievements }) {
  const rank = playerRank(data.xp)
  const next = ranks[ranks.indexOf(rank) + 1]
  const RankIcon = icons[rank.icon]
  return <section className="panel player-progress" aria-label="Player progression">
    <div className="rank-identity" style={{ '--accent': rank.color }}>
      <span className="mode-icon"><RankIcon size={23} /></span>
      <div><strong>{rank.title}</strong><p>Player level {playerLevel(data.xp)} · {data.xp.toLocaleString()} XP</p></div>
    </div>
    <div>
      <progress aria-label={next ? `Progress toward ${next.title}` : 'Maximum rank reached'}
        value={next ? data.xp - rank.xp : 1} max={next ? next.xp - rank.xp : 1} />
      <p>{next ? `${(next.xp - data.xp).toLocaleString()} XP to ${next.title}` : 'Maximum rank reached'}</p>
    </div>
    {onAdventure && onAchievements && <div className="progress-nav">
      <button className="secondary" onClick={onAdventure}><Map size={17} /> Adventure</button>
      <button className="secondary" onClick={onAchievements}><Trophy size={17} /> Achievements</button>
    </div>}
  </section>
}

function levelDetails(level) {
  return [
    `${difficulties[difficultyForPairs(level.pairs)].label} ? ${level.pairs} pairs`,
    level.seconds === null ? 'Unlimited time' : `${level.seconds} seconds`,
    level.lives && `${level.lives} lives`,
    level.preview > 0 && `${level.preview}-second preview`,
    level.shuffle > 0 && `Shuffle every ${level.shuffle} moves`,
  ].filter(Boolean).join(' · ')
}

export function AdventureMap({ records, onStart, onHome }) {
  const current = unlockedLevel(records)
  const [level, setLevel] = useState(null)
  const title = useRef(null)
  const detail = useRef(null)
  useEffect(() => title.current.focus(), [])
  useEffect(() => { if (level) detail.current.focus() }, [level])
  const completed = Object.values(records)
  return <section aria-labelledby="adventure-title">
    <button className="text-button" onClick={onHome}><ArrowLeft size={17} /> Home</button>
    <div className="mode-intro">
      <h1 id="adventure-title" ref={title} tabIndex={-1}>Adventure</h1>
      <div className="progress-totals"><span><Flag size={18} /> {completed.length} / 20 levels</span>
        <span><Star size={18} /> {completed.reduce((total, record) => total + record.stars, 0)} / 60 stars</span></div>
      <progress value={completed.length} max={20} aria-label="Adventure completion" />
    </div>
    {level && <div className="panel level-details">
      <div><h2 tabIndex={-1} ref={detail}>Level {level.id}</h2><p>{levelDetails(level)}</p></div>
      <button className="primary" onClick={() => onStart(level.id)}><Play size={16} /> {records[level.id] ? 'Replay level' : 'Start level'}</button>
    </div>}
    <div className="stage-grid">
      {adventureStages.map((stage, index) => {
        const cleared = stage.levels.filter(({ id }) => records[id]).length
        return <motion.section className="panel stage-panel" key={stage.title} style={{ '--accent': stage.color }}
          initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.05 }}>
          <div className="stage-heading"><h2>{stage.title}</h2><span>{cleared} / 5 cleared</span></div>
          <progress aria-label={`${stage.title} completion`} value={cleared} max={5} />
          <div className="stage-levels">{stage.levels.map((entry) => {
            const { id, pairs } = entry
            const record = records[id]
            const locked = !canPlayLevel(records, id)
            return <button key={id} className="adventure-level" disabled={locked}
              aria-pressed={id === level?.id} aria-current={id === current && !record ? 'step' : undefined}
              aria-label={`Level ${id}, ${levelDetails(entry)}, ${locked ? 'locked' : record ? `completed, ${record.stars} stars` : 'unlocked'}`}
              onClick={() => setLevel(entry)}>
              <span>{id} {locked && <LockKeyhole size={12} />}</span><small>{pairs} pairs</small>
              <Stars value={record?.stars ?? 0} />
            </button>
          })}</div>
        </motion.section>
      })}
    </div>
  </section>
}

export function AchievementsScreen({ data, onHome }) {
  const [filter, setFilter] = useState('All')
  const title = useRef(null)
  useEffect(() => title.current.focus(), [])
  const total = Object.keys(data.badges).length
  return <section aria-labelledby="achievements-title">
    <button className="text-button" onClick={onHome}><ArrowLeft size={17} /> Home</button>
    <div className="mode-intro"><h1 id="achievements-title" ref={title} tabIndex={-1}>Achievements</h1>
      <p>{total} / {achievements.length} unlocked · {Math.round(total / achievements.length * 100)}% complete</p>
      <progress value={total} max={achievements.length} aria-label="Achievement completion" />
    </div>
    <div className="achievement-filters" aria-label="Achievement categories">
      {filters.map((category) => <button className="secondary" key={category} aria-pressed={filter === category}
        onClick={() => setFilter(category)}>{category}</button>)}
    </div>
    <div className="mode-grid">{achievements.filter(({ category }) => filter === 'All' || filter === category).map((badge) => {
      const unlocked = data.badges[badge.id]
      const progress = Math.min(badge.progress(data), badge.target)
      const Icon = icons[badge.icon]
      return <article key={badge.id} className={`panel mode-card achievement-card${unlocked ? ' unlocked' : ''}`}>
        <div className="achievement-heading"><span className="mode-icon"><Icon size={22} /></span>
          <span>{unlocked ? 'Unlocked' : <><LockKeyhole size={12} /> Locked</>}</span></div>
        <h2>{badge.title}</h2><p>{badge.description}</p>
        <div className="achievement-meta">{unlocked ? <time dateTime={unlocked}>{new Date(unlocked).toLocaleDateString()}</time> :
          <span>{progress.toLocaleString()} / {badge.target.toLocaleString()}</span>}<span>+{badge.xp} XP · +{badge.coins} coins</span></div>
        <progress value={unlocked ? badge.target : progress} max={badge.target} aria-label={`${badge.title} progress`} />
      </article>
    })}</div>
  </section>
}

export function PowerControls({ game, coins, onPower }) {
  return <section className="power-controls" aria-label="Power-ups">
    <div className="power-heading"><h2>Power-ups</h2><span>{maxPowerUses - game.powerUses} uses left</span></div>
    <div className="power-grid">{Object.entries(powerUps).filter(([key]) => applicablePower(game, key)).map(([key, power]) => {
      const Icon = powerIcons[key]
      return <button key={key} className="power-button" disabled={!canUsePower(game, key, coins)}
        onClick={() => onPower(key)}>
        <span><Icon size={16} /> <strong>{power.label}</strong> <small>{power.cost} coins</small></span>
        <span>{power.description}</span>
      </button>
    })}</div>
  </section>
}

export function RewardDetails({ game, rewards, stars }) {
  return <div className="reward-detail">
    <Stars value={stars} animated />
    <div className="reward-values"><span><Zap size={17} /> +{rewards.xp} XP</span><span><Coins size={17} /> +{rewards.coins} coins</span></div>
    {rewards.rank && <p><Crown size={17} /> Rank reached: {rewards.rank}</p>}
    {rewards.badges.length > 0 && <p><Medal size={17} /> {rewards.badges.map((id) => achievements.find((badge) => badge.id === id).title).join(', ')}</p>}
    <p>{game.powerUses > 0 ? `Assisted · ${game.powerUses} power-up${game.powerUses === 1 ? '' : 's'} used` : '0 power-ups used'}</p>
  </div>
}

export function RewardNotice({ notice, onDismiss }) {
  if (!notice?.rank && !notice?.badges.length) return null
  return <motion.div className="panel reward-notice" initial={{ opacity: 0, scale: .93 }} animate={{ opacity: 1, scale: 1 }}>
    <div role="status">{notice.rank && <strong>Rank up · {notice.rank}</strong>}
      {notice.badges.map((id) => <span key={id}>Achievement unlocked · {achievements.find((badge) => badge.id === id).title}</span>)}</div>
    <button className="secondary" onClick={onDismiss}>Dismiss</button>
  </motion.div>
}
