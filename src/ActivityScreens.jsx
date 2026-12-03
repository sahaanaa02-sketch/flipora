import React, { useState } from 'react'
import { Screen, StatGrid } from './ExperienceScreens.jsx'
import { activityModes, configKey, configLabel, filterActivity, leaderboardMetrics, rankRecords, summarizeActivity } from './activity.js'
import { localDate } from './daily.js'
import { formatTime } from './game.js'
import { difficulties } from './modes.js'

const outcomes = { won: 'Victory', lost: 'Defeat', ended: 'Session ended' }

function Filters({ values, set, children }) {
  const options = [
    ['mode','Mode',activityModes], ['difficulty','Difficulty',Object.fromEntries(Object.entries(difficulties).map(([id, difficulty]) => [id, difficulty.label]))],
    ['outcome','Outcome',{ won: 'Victory', lost: 'Defeat or ended' }],
    ['assistance','Assistance',{ unassisted: 'Unassisted', assisted: 'Assisted' }],
  ]
  return <div className="activity-filters">{options.filter(([id]) => Object.hasOwn(values,id)).map(([id,label,list]) =>
    <label key={id}>{label}<select value={values[id]} onChange={(e) => set({ ...values, [id]: e.target.value })}>
      <option value="">All</option>{Object.entries(list).map(([key,value]) => <option key={key} value={key}>{value}</option>)}
    </select></label>)}{children}</div>
}

export function HistoryScreen({ data, onHome }) {
  const [filters, set] = useState({ mode: '', difficulty: '', outcome: '', assistance: '' })
  const [order, sort] = useState('new')
  const rows = filterActivity(data.history, filters).sort((a,b) => order === 'new' ? b.at.localeCompare(a.at) : a.at.localeCompare(b.at))
  return <Screen title="Game History" onHome={onHome}>
    <p className="section-note">Up to 200 recent sessions, recorded since Phase 3.</p>
    <Filters values={filters} set={set}><label>Date order<select value={order} onChange={(e) => sort(e.target.value)}>
      <option value="new">Newest first</option><option value="old">Oldest first</option></select></label></Filters>
    {rows.length === 0 && <p className="panel experience-panel">{data.history.length ? 'No sessions match these filters.' : 'Play a game to start your history.'}</p>}
    <div className="history-list">{rows.map((row) => <details className="panel experience-panel" key={row.id}>
      <summary><div><strong>{activityModes[row.mode]} · {outcomes[row.outcome]}</strong><span>{configLabel(row)}</span></div>
        <time dateTime={row.at}>{new Date(row.at).toLocaleString()}</time></summary>
      <StatGrid stats={[
        ['Duration',formatTime(row.duration)],['Moves',row.moves],['Matches',row.pairs],['Misses',row.misses],
        ['Accuracy',Math.round(row.accuracy * 100) + '%'],['Score',row.score],['Combo',row.combo],['Stars',row.stars],
        ['XP earned',row.xp],['Coins earned',row.coins],['Power-ups',row.powers],
        ...(row.round !== null ? [['Endless round',row.round]] : []),
      ]} />
    </details>)}</div>
  </Screen>
}

function GroupPicker({ groups, group, select }) {
  return <label className="group-picker">Comparable configuration<select value={group} onChange={(e) => select(e.target.value)}>
    {groups.map(([id, rows]) => <option key={id} value={id}>{configLabel(rows[0])}</option>)}</select></label>
}

export function LeaderboardScreen({ data, onHome }) {
  const [filters, set] = useState({ mode: '', difficulty: '', assistance: '' })
  const [selected, select] = useState('')
  const [metric, setMetric] = useState('performance')
  const groups = Object.entries(data.leaders).filter(([, rows]) => filterActivity(rows, filters).length)
    .sort(([,a],[,b]) => configLabel(a[0]).localeCompare(configLabel(b[0])))
  const group = groups.find(([id]) => id === selected) ?? groups[0]
  const rows = group ? rankRecords(group[1], metric) : []
  return <Screen title="Personal Leaderboard" onHome={onHome}>
    <p className="section-note">Your top 10 performances per configuration. Assisted runs have their own rankings.</p>
    <Filters values={filters} set={set}><label>Rank by<select value={metric} onChange={(e) => setMetric(e.target.value)}>
      {Object.entries(leaderboardMetrics).map(([id,label]) => <option key={id} value={id}>{label}</option>)}</select></label></Filters>
    {group && <GroupPicker groups={groups} group={group[0]} select={select} />}
    {rows.length ? <ol className="leader-rows">{rows.map((row, index) => <li className="panel experience-panel" key={row.id}>
      <strong>#{index + 1}</strong><span>{formatTime(row.duration)} · {row.moves} moves · {row.score.toLocaleString()} pts</span>
      <span>{[row.round !== null && 'Round ' + row.round, row.level !== null && row.stars + ' stars',
        row.timeLeft !== null && formatTime(row.timeLeft) + ' left', row.lives !== null && row.lives + ' lives'].filter(Boolean).join(' · ')}</span>
      <time dateTime={row.at}>{new Date(row.at).toLocaleDateString()}</time>
    </li>)}</ol> : <p className="panel experience-panel">No ranked performances for this selection yet.</p>}
  </Screen>
}

function Chart({ title, values, format = (value) => value, ceiling }) {
  const max = Math.max(1, ceiling ?? 0, ...values.map(({ value }) => value))
  return <section className="panel experience-panel chart"><h2>{title}</h2>
    {values.length ? <><div className="chart-bars" aria-hidden="true">{values.map(({ label, value }, index) =>
      <i key={index} style={{ '--height': value / max * 100 + '%' }} title={label + ' · ' + format(value)} />)}</div>
      <details><summary>View data</summary><ul>{values.map(({ label,value }, index) => <li key={index}><span>{label}</span> <strong>{format(value)}</strong></li>)}</ul></details></> : <p>No recorded data.</p>}
  </section>
}

export function AnalyticsScreen({ data, onHome }) {
  const [range, setRange] = useState(7)
  const [selected, select] = useState('')
  const summary = summarizeActivity(data.history, range, localDate())
  const byGroup = {}
  for (const row of summary.wins) (byGroup[configKey(row)] ??= []).push(row)
  const groups = Object.entries(byGroup)
  const group = groups.find(([id]) => id === selected) ?? groups[0]
  const trend = group ? [...group[1]].reverse().map(({ at,duration }) => ({ label: new Date(at).toLocaleString(), value: duration })) : []
  const percent = (number) => number === null ? '—' : Math.round(number * 100) + '%'
  return <Screen title="Performance Analytics" onHome={onHome}>
    <h2 className="analytics-heading">Lifetime totals</h2>
    <StatGrid stats={[
      ['Games played',data.played],['Win rate',percent(data.played ? data.wins / data.played : null)],['Highest recorded score',data.highestScore],
      ['Highest combo',data.highestCombo],['Adventure completion',percent(Object.keys(data.adventure).length / 20)],
      ['Achievement completion',percent(Object.keys(data.badges).length / 16)],
    ]} />
    <h2 className="analytics-heading">Recorded sessions</h2>
    <p className="section-note">Recent history contains up to 200 sessions. Lifetime totals include earlier play.</p>
    <label className="group-picker">Date range<select value={range} onChange={(e) => setRange(Number(e.target.value))}>
      <option value="7">Last 7 days</option><option value="30">Last 30 days</option><option value="0">All recorded history</option></select></label>
    <StatGrid stats={[
      ['Recorded games',summary.rows.length],['Average accuracy',percent(summary.accuracy)],
      ['Average winning time',summary.duration === null ? '—' : formatTime(summary.duration)],
      ['Average moves',summary.moves === null ? '—' : summary.moves.toFixed(1)],['Favourite recorded mode',summary.favorite ?? '—'],
    ]} />
    {summary.rows.length === 0 && <p className="panel experience-panel">No games recorded in this date range.</p>}
    <div className="chart-grid">
      <Chart title="Games over the last seven days" values={summary.activity} />
      <Chart title="Wins and losses" values={summary.rows.length ? [{label:'Wins',value:summary.wins.length},{label:'Losses or ended',value:summary.losses}] : []} />
      <Chart title="Matching accuracy" values={summary.accuracyTrend.map((row) => ({ ...row, label: new Date(row.label).toLocaleString() }))} format={(value) => value + '%'} ceiling={100} />
      <Chart title="Game mode distribution" values={summary.distribution} />
      <Chart title="XP earned" values={summary.xp} /><Chart title="Coins earned" values={summary.coins} />
    </div>
    {group && <GroupPicker groups={groups} group={group[0]} select={select} />}
    <Chart title="Completion time trend" values={trend} format={formatTime} />
  </Screen>
}

export default function ActivityScreens({ screen, ...props }) {
  const Screen = { history: HistoryScreen, leaderboard: LeaderboardScreen, analytics: AnalyticsScreen }[screen]
  return <Screen {...props} />
}
