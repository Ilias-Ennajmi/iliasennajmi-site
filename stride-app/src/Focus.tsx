import { useEffect, useState } from 'react'
import { Capacitor } from '@capacitor/core'
import { LocalNotifications } from '@capacitor/local-notifications'
import { uid, type Block } from './plan.ts'
import { LOOKS, POINTS_PER_MIN, level, nowMin, today, update, useStore, type Timer } from './store.ts'
import { Bar, Field, Ring, Seg, Sheet, lookSrc } from './ui.tsx'

const PRESETS = [25, 30, 50, 90]
const NOTE_ID = 1

async function notifyAt(end: number) {
  try {
    if (Capacitor.isNativePlatform()) {
      if ((await LocalNotifications.requestPermissions()).display !== 'granted') return
      await LocalNotifications.schedule({ notifications: [{ id: NOTE_ID, title: 'Focus session done', body: 'Open Stride to collect your points.', schedule: { at: new Date(end), allowWhileIdle: true } }] })
    } else if ('Notification' in window && Notification.permission === 'default') await Notification.requestPermission()
  } catch { /* the timer still works without a notification */ }
}
const cancelNotify = () => { if (Capacitor.isNativePlatform()) LocalNotifications.cancel({ notifications: [{ id: NOTE_ID }] }).catch(() => {}) }

/** Ends the running timer and pays out the minutes actually done. */
export function finish(t: Timer, minutes: number) {
  update(s => {
    s.timer = undefined
    if (minutes < 1) return
    s.sessions.push({ id: uid(), day: today(), minutes, goalId: t.goalId })
    s.points += minutes * POINTS_PER_MIN
    // A full session ticks off its planned block, else that goal's next open one, which is pulled forward to today.
    if (minutes >= t.minutes) {
      const open = s.blocks.filter(b => !b.done && b.goalId && b.goalId === t.goalId && b.day >= today()).sort((x, y) => x.day.localeCompare(y.day) || x.start - y.start)
      const b = s.blocks.find(b => b.id === t.blockId && !b.done) ?? open[0]
      if (b) {
        if (b.day !== today()) Object.assign(b, { day: today(), start: Math.max(0, nowMin() - minutes) })
        b.done = true
      }
    }
  })
}

export default function Focus({ preset, clearPreset, done, setDone }: { preset?: Block; clearPreset: () => void; done: number | null; setDone: (m: number | null) => void }) {
  const s = useStore()
  const [minutes, setMinutes] = useState(preset?.len ?? 25)
  const [goalId, setGoalId] = useState(preset?.goalId ?? s.goals[0]?.id ?? '')
  const [now, setNow] = useState(Date.now())
  const [text, setText] = useState('')
  const t = s.timer

  useEffect(() => {
    if (!t) return
    // Display only: App ends the session, so it also ends while another tab is open.
    const id = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(id)
  }, [t])

  const start = () => {
    const end = Date.now() + minutes * 60_000
    update(st => { st.timer = { end, minutes, goalId: goalId || undefined, blockId: preset?.id } })
    clearPreset()
    notifyAt(end)
  }
  const stopEarly = () => {
    if (!t) return
    const mins = Math.floor((t.minutes * 60_000 - (t.end - Date.now())) / 60_000)
    cancelNotify()
    finish(t, mins)
    if (mins >= 1) setDone(mins)
  }

  const left = t ? Math.max(0, t.end - now) : minutes * 60_000
  const mm = String(Math.floor(left / 60_000)).padStart(2, '0')
  const ss = String(Math.floor(left / 1000) % 60).padStart(2, '0')
  const total = s.sessions.reduce((n, x) => n + x.minutes, 0)

  return (
    <main className="focus">
      <header className="top"><h1>Focus</h1><span className="muted">Level {level(s)} · {s.points} pts</span></header>
      <Ring size={264} value={t ? t.minutes * 60_000 - left : 0} max={t ? t.minutes * 60_000 : 1}>
        <img className="hero" src={lookSrc(s.look)} alt="Your avatar" />
      </Ring>
      <p className="clock" aria-live="off">{mm}:{ss}</p>

      {t ? (
        <>
          <p className="muted">{s.goals.find(g => g.id === t.goalId)?.name ?? 'Free focus'} · +{t.minutes * POINTS_PER_MIN} points at the end</p>
          <button onClick={stopEarly}>Stop and keep the minutes done</button>
        </>
      ) : (
        <>
          <Seg label="Length" value={String(minutes)} options={PRESETS.map(p => [String(p), `${p} min`] as [string, string])} onChange={v => setMinutes(Number(v))} />
          <div className="row">
            <Field label="Custom minutes"><input type="number" inputMode="numeric" min={1} max={240} value={minutes} onChange={e => setMinutes(Math.min(240, Math.max(1, Number(e.target.value) || 1)))} /></Field>
            <Field label="Working on">
              <select value={goalId} onChange={e => setGoalId(e.target.value)}>
                <option value="">Free focus</option>
                {s.goals.map(g => <option key={g.id} value={g.id}>{g.name}</option>)}
              </select>
            </Field>
          </div>
          <button className="primary wide" onClick={start}>Start {minutes} min · +{minutes * POINTS_PER_MIN} points</button>
        </>
      )}

      <h2>Level {level(s)}</h2>
      <Bar value={total % 120} max={120} />
      <p className="muted">{120 - (total % 120)} focus minutes to level {level(s) + 1}</p>

      <h2>Wardrobe</h2>
      <div className="looks">
        {LOOKS.map(l => {
          const owned = s.looks.includes(l.id)
          return (
            <button key={l.id} className="look" aria-pressed={s.look === l.id} disabled={!owned && s.points < l.cost}
              onClick={() => update(st => { if (!owned) { st.points -= l.cost; st.looks.push(l.id) } st.look = l.id })}>
              <img src={lookSrc(l.id)} alt="" className={owned ? '' : 'locked'} />
              <b>{l.name}</b>
              <span className="muted">{owned ? (s.look === l.id ? 'Wearing' : 'Owned') : `${l.cost} pts`}</span>
            </button>
          )
        })}
      </div>

      <h2>Sessions</h2>
      <p className="muted">{Math.floor(total / 60)} h {total % 60} min focused in total</p>
      <ul className="plain">
        {s.sessions.slice(-8).reverse().map(x => (
          <li key={x.id}><b>{x.minutes} min</b> · {s.goals.find(g => g.id === x.goalId)?.name ?? 'Free focus'} · {x.day}{x.note ? ` — ${x.note}` : ''}</li>
        ))}
        {s.sessions.length === 0 && <li className="muted">No sessions yet.</li>}
      </ul>

      {done !== null && (
        <Sheet title={`+${done * POINTS_PER_MIN} points`} onClose={() => setDone(null)}>
          <p>{done} minutes done.</p>
          <Field label="What did you get done? (optional)"><textarea rows={3} autoFocus value={text} onChange={e => setText(e.target.value)} /></Field>
          <button className="primary" onClick={() => { const note = text.trim(); if (note) update(st => { const last = st.sessions[st.sessions.length - 1]; if (last) last.note = note }); setText(''); setDone(null) }}>Done</button>
        </Sheet>
      )}
    </main>
  )
}
