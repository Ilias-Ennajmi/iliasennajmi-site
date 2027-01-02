import { useEffect, useState } from 'react'
import { Capacitor } from '@capacitor/core'
import { LocalNotifications } from '@capacitor/local-notifications'
import { defaultStages, toDate, uid, type Block, type Profile } from './plan.ts'
import Bucket from './Bucket.tsx'
import { getState, postBills, today, update, useStore } from './store.ts'
import Today from './Today.tsx'
import Plan, { propose } from './Plan.tsx'
import Focus, { finish } from './Focus.tsx'
import Money from './Money.tsx'
import Food from './Food.tsx'
import Me, { ProfileForm } from './Me.tsx'
import { Field, Num, lookSrc } from './ui.tsx'

function Welcome() {
  const s = useStore()
  const [p, setP] = useState<Profile>(s.profile)
  const [goal, setGoal] = useState({ name: '', perWeek: 3, minutes: 30 })
  const start = () => update(st => {
    st.profile = { ...p, name: p.name.trim() }
    if (goal.name.trim())
      st.goals.push({ id: uid(), name: goal.name.trim(), category: 'Other', why: '', perWeek: goal.perWeek, minutes: goal.minutes, weeks: 12, priority: 1, created: today(), stages: defaultStages(12) })
    st.blocks = propose(st, today()).blocks
    st.onboarded = true
  })
  return (
    <main className="welcome">
      <img src={lookSrc('base')} alt="" />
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
    </main>
  )
}

const TABS = [['today', 'Today'], ['plan', 'Plan'], ['focus', 'Focus'], ['money', 'Money'], ['food', 'Food']] as const

export default function App() {
  const s = useStore()
  const [tab, setTab] = useState('today')
  const [preset, setPreset] = useState<Block | undefined>()
  const [done, setDone] = useState<number | null>(null)

  // Once a second: end a finished focus session (on any tab) and post recurring money when the date changes.
  useEffect(() => {
    let lastDay = ''
    const tick = () => {
      const st = getState()
      if (st.timer && Date.now() >= st.timer.end) {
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

  if (!s.onboarded) return <Welcome />
  const focus = (b?: Block) => { setPreset(b); setTab('focus') }
  return (
    <>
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
            {id === 'focus' && s.timer ? '● ' : ''}{label}
          </button>
        ))}
      </nav>
    </>
  )
}
