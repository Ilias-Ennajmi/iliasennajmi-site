import { useEffect, useState } from 'react'
import { Capacitor } from '@capacitor/core'
import { LocalNotifications } from '@capacitor/local-notifications'
import { buildWeek, defaultStages, fmtTime, matchWorkout, toDate, uid, type Block, type Profile } from './plan.ts'
import Bucket from './Bucket.tsx'
import { EARN, POINTS_PER_MIN, getState, nowMin, postBills, today, update, useStore } from './store.ts'
import Today from './Today.tsx'
import Plan, { propose } from './Plan.tsx'
import Focus, { finish, pauseTimer, stopTimer } from './Focus.tsx'
import { cloudReady, join, latest, sync } from './cloud.ts'
import { calendarBlocks, healthData, native, unlock, widget } from './native.ts'
import Money from './Money.tsx'
import Food from './Food.tsx'
import Me, { ProfileForm } from './Me.tsx'
import { Field, Ico, Num, lookSrc } from './ui.tsx'

function Welcome() {
  const s = useStore()
  const [p, setP] = useState<Profile>(s.profile)
  const [goal, setGoal] = useState({ name: '', perWeek: 3, minutes: 30 })
  const [code, setCode] = useState('')
  const [err, setErr] = useState('')
  const start = () => update(st => {
    st.profile = { ...p, name: p.name.trim() }
    if (goal.name.trim())
      st.goals.push({ id: uid(), name: goal.name.trim(), category: 'Other', why: '', perWeek: goal.perWeek, minutes: goal.minutes, weeks: 12, priority: 1, created: today(), stages: defaultStages(12) })
    st.blocks = propose(st, today()).blocks
    st.onboarded = true
  })
  return (
    <main className="welcome">
      <img src={lookSrc()} alt="" />
      <h1>Stride</h1>
      <p className="muted">Tell it your week and one goal. It plans the sessions around your life.</p>
      <Field label="Your name"><input value={p.name} onChange={e => setP({ ...p, name: e.target.value })} /></Field>
      <ProfileForm p={p} set={patch => setP({ ...p, ...patch })} />
      <Field label="First goal (you can add more later)"><input value={goal.name} onChange={e => setGoal({ ...goal, name: e.target.value })} placeholder="Run 10 km" /></Field>
      <div className="row">
        <Num label="Sessions a week" value={goal.perWeek} min={1} onChange={perWeek => setGoal({ ...goal, perWeek: Math.min(14, perWeek) })} />
        <Num label="Minutes each" value={goal.minutes} min={5} step={5} onChange={minutes => setGoal({ ...goal, minutes })} />
      </div>
      <button className="primary wide" onClick={start}>Plan my week</button>
      {cloudReady && (
        <>
          <p className="muted">Already use Stride on another phone?</p>
          <div className="row">
            <input aria-label="Sync code" value={code} onChange={e => setCode(e.target.value)} placeholder="Sync code" />
            <button disabled={code.trim().length < 20} onClick={() => join(code).catch(e => setErr((e as Error).message))}>Restore</button>
          </div>
          {err && <p role="alert">{err}</p>}
        </>
      )}
    </main>
  )
}

const TABS = [['today', 'Today'], ['plan', 'Plan'], ['focus', 'Focus'], ['money', 'Money'], ['food', 'Food']] as const

export default function App() {
  const s = useStore()
  const [tab, setTab] = useState('today')
  const [preset, setPreset] = useState<Block | undefined>()
  const [done, setDone] = useState<number | null>(null)
  const [locked, setLocked] = useState(native && !!s.lock)
  const [fresh, setFresh] = useState<{ version: string; url: string } | null>(null)

  // Fingerprint lock: on launch, and again after a minute in the background.
  useEffect(() => {
    if (!native || !s.lock) return
    let away = 0
    const onVis = () => {
      if (document.hidden) away = Date.now()
      else if (away && Date.now() - away > 60_000) setLocked(true)
    }
    document.addEventListener('visibilitychange', onVis)
    return () => document.removeEventListener('visibilitychange', onVis)
  }, [s.lock])
  useEffect(() => { if (locked) unlock().then(ok => ok && setLocked(false)) }, [locked])

  // Online backup: once on launch, then shortly after each change.
  useEffect(() => {
    const id = setTimeout(() => sync().catch(() => {}), s.rev ? 8000 : 0)
    return () => clearTimeout(id)
  }, [s.rev, s.syncCode])
  useEffect(() => { latest().then(setFresh).catch(() => {}) }, [])

  // Buttons on the running-session notification.
  useEffect(() => {
    if (!native) return
    const l = LocalNotifications.addListener('localNotificationActionPerformed', e => {
      if (e.actionId === 'pause') pauseTimer()
      if (e.actionId === 'stop') { const m = stopTimer(); if (m >= 1) setDone(m); setTab('focus') }
    })
    return () => { l.then(h => h.remove()) }
  }, [])

  // Phone calendar events become busy time; the week is re-planned only when they changed.
  useEffect(() => {
    if (!s.calendar) return
    calendarBlocks().then(events => {
      if (!events) return
      const mine = (bs: Block[]) => JSON.stringify(bs.filter(b => b.id.startsWith('cal-') && b.day >= today()).map(b => [b.id, b.start, b.len, b.title]).sort())
      if (mine(getState().blocks) === mine(events)) return
      update(st => {
        st.blocks = [...st.blocks.filter(b => !(b.id.startsWith('cal-') && b.day >= today())), ...events]
        st.blocks = buildWeek(st.profile, st.goals, st.blocks, today(), today(), nowMin()).blocks
      })
    })
  }, [s.calendar])

  // Workouts and weigh-ins recorded by other apps count here once each.
  useEffect(() => {
    if (!s.health) return
    healthData().then(h => {
      if (!h) return
      const st0 = getState()
      const fresh = h.workouts.filter(w => w.minutes >= 5 && !st0.hcSeen.includes(w.id))
      const weights = h.weights.filter(w => !st0.weight.some(x => x.day === w.day))
      if (!fresh.length && !weights.length) return
      update(st => {
        for (const w of fresh) {
          const b = matchWorkout(st.blocks, st.goals, w.day)
          if (b) Object.assign(b, { day: w.day, done: true })
          st.sessions.push({ id: uid(), day: w.day, minutes: w.minutes, goalId: b?.goalId, note: w.what })
          st.points += w.minutes * POINTS_PER_MIN
          st.hcSeen = [...st.hcSeen, w.id].slice(-200)
        }
        for (const w of weights) if (!st.weight.some(x => x.day === w.day)) st.weight.push(w)
      })
    })
  }, [s.health])

  // Home-screen widget text, and wardrobe items that are earned rather than bought.
  useEffect(() => {
    const mine = s.blocks.filter(b => b.day === today() && b.kind !== 'busy').sort((a, b) => a.start - b.start)
    const next = mine.find(b => !b.done)
    const timer = s.timer ? (s.timer.paused !== undefined ? 'Focus paused' : `Focus until ${fmtTime(new Date(s.timer.end).getHours() * 60 + new Date(s.timer.end).getMinutes())}`) : ''
    widget(`${toDate(today()).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' })} · ${mine.filter(b => b.done).length}/${mine.length} done`,
      timer || (next ? `Next: ${next.title} at ${fmtTime(next.start)}` : mine.length ? 'All done for today' : 'Nothing planned today'))
    const won = Object.keys(EARN).filter(id => !s.looks.includes(id) && EARN[id].ok(s))
    if (won.length) update(st => { st.looks.push(...won) })
  }, [s.blocks, s.timer, s.looks])

  // Once a second: end a finished focus session (on any tab) and post recurring money when the date changes.
  useEffect(() => {
    let lastDay = ''
    const tick = () => {
      const st = getState()
      if (st.timer && st.timer.paused === undefined && Date.now() >= st.timer.end) {
        const t = st.timer
        finish(t, t.minutes)
        setDone(t.minutes)
        setTab('focus')
      }
      if (lastDay !== today()) {
        lastDay = today()
        update(x => postBills(x, lastDay))
      }
    }
    tick()
    const id = setInterval(tick, 1000)
    return () => clearInterval(id)
  }, [])

  // Day or night theme and the chosen accent colour.
  useEffect(() => {
    const dark = matchMedia('(prefers-color-scheme: dark)')
    const apply = () => {
      document.documentElement.dataset.theme = s.theme === 'auto' ? (dark.matches ? 'dark' : 'light') : s.theme
      document.documentElement.style.setProperty('--accent', s.accent)
    }
    apply()
    dark.addEventListener('change', apply)
    return () => dark.removeEventListener('change', apply)
  }, [s.theme, s.accent])

  // A reminder ten minutes before each planned session, rebuilt whenever the plan changes (Android app only).
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return
    const ids = Array.from({ length: 30 }, (_, i) => ({ id: 100 + i }))
    const soon = s.blocks
      .filter(b => b.kind === 'goal' && !b.done)
      .map(b => ({ b, at: new Date(toDate(b.day).setHours(0, b.start - 10, 0, 0)) }))
      .filter(x => x.at.getTime() > Date.now())
      .sort((x, y) => x.at.getTime() - y.at.getTime())
      .slice(0, ids.length)
    LocalNotifications.cancel({ notifications: ids })
      .then(() => soon.length ? LocalNotifications.schedule({ notifications: soon.map((x, i) => ({ id: 100 + i, title: `${x.b.title} in 10 minutes`, body: `${x.b.len} min planned. Open Stride to start.`, schedule: { at: x.at, allowWhileIdle: true } })) }) : undefined)
      .catch(() => {}) // no permission yet: the focus timer asks for it
  }, [s.blocks])

  if (locked) return (
    <main className="welcome">
      <img src={lookSrc(s.outfit)} alt="" />
      <h1>Stride is locked</h1>
      <button className="primary wide" onClick={() => unlock().then(ok => ok && setLocked(false))}>Unlock</button>
    </main>
  )
  if (!s.onboarded) return <Welcome />
  const focus = (b?: Block) => { setPreset(b); setTab('focus') }
  return (
    <>
      {tab === 'today' && fresh && <a className="card notice update" href={fresh.url} target="_blank" rel="noreferrer">Version {fresh.version} is ready. Tap to download, then open the file to install.</a>}
      {tab === 'today' && <Today go={setTab} onFocus={focus} />}
      {tab === 'plan' && <Plan onFocus={focus} />}
      {tab === 'focus' && <Focus key={preset?.id} preset={preset} clearPreset={() => setPreset(undefined)} done={done} setDone={setDone} />}
      {tab === 'money' && <Money />}
      {tab === 'food' && <Food />}
      {tab === 'me' && <Me back={() => setTab('today')} go={setTab} />}
      {tab === 'bucket' && <Bucket back={() => setTab('today')} />}
      <nav className="tabs" aria-label="Sections">
        {TABS.map(([id, label]) => (
          <button key={id} aria-current={tab === id ? 'page' : undefined} onClick={() => setTab(id)}>
            <Ico name={id} size={26} />
            <span>{id === 'focus' && s.timer ? '● ' : ''}{label}</span>
          </button>
        ))}
      </nav>
    </>
  )
}
