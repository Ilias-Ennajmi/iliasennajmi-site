import { useEffect, useState } from 'react'
import { Capacitor } from '@capacitor/core'
import { LocalNotifications } from '@capacitor/local-notifications'
import { uid, type Block } from './plan.ts'
import { dnd } from './native.ts'
import { EARN, ITEMS, POINTS_PER_MIN, ROOMS, getState, level, mood, nowMin, today, update, useStore, type Outfit, type Timer } from './store.ts'
import { Bar, Field, Ico, Ring, Seg, Sheet, lookSrc } from './ui.tsx'

const PRESETS = [25, 30, 50, 90]
const NOTE_ID = 1, LIVE_ID = 2
const SLOTS: [keyof Outfit, string][] = [['top', 'Top'], ['head', 'Headwear'], ['eyes', 'Eyewear']]

/** One notification for the end of the session, and one that stays up meanwhile with Pause and Stop. */
async function notifyAt(end: number) {
  try {
    if (Capacitor.isNativePlatform()) {
      if ((await LocalNotifications.requestPermissions()).display !== 'granted') return
      await LocalNotifications.registerActionTypes({ types: [{ id: 'FOCUS', actions: [{ id: 'pause', title: 'Pause' }, { id: 'stop', title: 'Stop' }] }] })
      await LocalNotifications.schedule({ notifications: [
        { id: NOTE_ID, title: 'Focus session done', body: 'Open Stride to collect your points.', schedule: { at: new Date(end), allowWhileIdle: true } },
        { id: LIVE_ID, title: `Focus until ${new Date(end).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`, body: 'Session running', ongoing: true, autoCancel: false, actionTypeId: 'FOCUS' },
      ] })
    } else if ('Notification' in window && Notification.permission === 'default') await Notification.requestPermission()
  } catch { /* the timer still works without a notification */ }
}
const cancelNotify = () => { if (Capacitor.isNativePlatform()) LocalNotifications.cancel({ notifications: [{ id: NOTE_ID }, { id: LIVE_ID }] }).catch(() => {}) }

export function startTimer(minutes: number, goalId?: string, blockId?: string) {
  const end = Date.now() + minutes * 60_000
  update(s => { s.timer = { end, minutes, goalId, blockId } })
  notifyAt(end)
  if (getState().dnd) dnd(true)
}
export function pauseTimer() {
  const t = getState().timer
  if (!t || t.paused !== undefined) return
  update(s => { s.timer!.paused = Math.max(0, t.end - Date.now()) })
  cancelNotify()
}
export function resumeTimer() {
  const t = getState().timer
  if (t?.paused === undefined) return
  const end = Date.now() + t.paused
  update(s => { s.timer = { ...t, end, paused: undefined } })
  notifyAt(end)
}
/** Stops early and returns the whole minutes done. */
export function stopTimer(): number {
  const t = getState().timer
  if (!t) return 0
  const mins = Math.floor((t.minutes * 60_000 - (t.paused ?? t.end - Date.now())) / 60_000)
  finish(t, mins)
  return mins
}

/** Ends the running timer and pays out the minutes actually done. */
export function finish(t: Timer, minutes: number) {
  cancelNotify()
  if (getState().dnd) dnd(false)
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

function CountUp({ to }: { to: number }) {
  const [n, setN] = useState(0)
  useEffect(() => {
    const t0 = performance.now()
    let raf = requestAnimationFrame(function tick(now) {
      const k = Math.min(1, (now - t0) / 900)
      setN(Math.round(to * k))
      if (k < 1) raf = requestAnimationFrame(tick)
    })
    return () => cancelAnimationFrame(raf)
  }, [to])
  return <b>+{n}</b>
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
    setNow(Date.now())
    const id = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(id)
  }, [t])

  const start = () => { startTimer(minutes, goalId || undefined, preset?.id); clearPreset() }
  const stopEarly = () => { const mins = stopTimer(); if (mins >= 1) setDone(mins) }
  const feel = mood(s)

  const left = t ? t.paused ?? Math.max(0, t.end - now) : minutes * 60_000
  const mm = String(Math.floor(left / 60_000)).padStart(2, '0')
  const ss = String(Math.floor(left / 1000) % 60).padStart(2, '0')
  const total = s.sessions.reduce((n, x) => n + x.minutes, 0)

  return (
    <main className="focus">
      <header className="top"><h1>Focus</h1><span className="muted">Level {level(s)} · {s.points} pts</span></header>
      <div className="room" style={{ backgroundImage: `url(./rooms/${s.room}.webp)` }}>
        <Ring size={264} value={t ? t.minutes * 60_000 - left : 0} max={t ? t.minutes * 60_000 : 1}>
          <img className={`hero ${feel}`} src={lookSrc(s.outfit)} alt="Your avatar" />
        </Ring>
      </div>
      {feel && !t && <p className="muted">{feel === 'tired' ? 'Three quiet days. One short session brings him back.' : 'On a streak and looking sharp.'}</p>}
      <p className="clock" aria-live="off">{mm}:{ss}</p>

      {t ? (
        <>
          <p className="muted">{s.goals.find(g => g.id === t.goalId)?.name ?? 'Free focus'} · +{t.minutes * POINTS_PER_MIN} points at the end. Stopping early keeps the minutes done.</p>
          <div className="row">
            <button onClick={t.paused === undefined ? pauseTimer : resumeTimer}>{t.paused === undefined ? 'Pause' : 'Resume'}</button>
            <button onClick={stopEarly}>Stop early</button>
          </div>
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

      <h2 className="with-ico"><Ico name="trophy" />Level {level(s)}</h2>
      <Bar value={total % 120} max={120} />
      <p className="muted">{120 - (total % 120)} focus minutes to level {level(s) + 1}</p>

      <h2>Wardrobe</h2>
      {SLOTS.map(([slot, title]) => (
        <div key={slot}>
          <h3>{title}</h3>
          <div className="looks">
            {slot !== 'top' && (
              <button className="look" aria-pressed={!s.outfit[slot]} onClick={() => update(st => { st.outfit[slot] = '' })}>
                <img src={lookSrc({ ...s.outfit, [slot]: '' })} alt="" /><b>None</b><span className="muted">{s.outfit[slot] ? 'Free' : 'Wearing'}</span>
              </button>
            )}
            {ITEMS.filter(i => i.slot === slot).map(i => {
              const owned = s.looks.includes(i.id), earn = EARN[i.id]
              return (
                <button key={i.id} className="look" aria-pressed={s.outfit[slot] === i.id} disabled={!owned && (!!earn || s.points < (i.cost ?? 0))}
                  onClick={() => update(st => { if (!owned) { st.points -= i.cost ?? 0; st.looks.push(i.id) } st.outfit[slot] = i.id })}>
                  <img src={lookSrc({ ...s.outfit, [slot]: i.id })} alt="" className={owned ? '' : 'locked'} />
                  <b>{i.name}</b>
                  <span className="muted">{owned ? (s.outfit[slot] === i.id ? 'Wearing' : 'Owned') : earn ? earn.how : `${i.cost} pts`}</span>
                </button>
              )
            })}
          </div>
        </div>
      ))}

      <h2>Room</h2>
      <div className="rooms">
        {ROOMS.map(r => (
          <button key={r.id} className="look" aria-pressed={s.room === r.id} disabled={level(s) < r.level} onClick={() => update(st => { st.room = r.id })}>
            <img src={`./rooms/${r.id}.webp`} alt="" className={level(s) < r.level ? 'locked' : ''} />
            <b>{r.name}</b>
            <span className="muted">{level(s) < r.level ? `Level ${r.level}` : s.room === r.id ? 'Here now' : 'Unlocked'}</span>
          </button>
        ))}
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
        <Sheet title="Session done" onClose={() => setDone(null)}>
          {/* the clip starts and ends on the still, so the poster hides loading and a missing file */}
          <video className="cheer" src={`./cheer/${lookSrc(s.outfit).split('/').pop()!.replace('.webp', '.mp4')}`} poster={lookSrc(s.outfit)} autoPlay muted playsInline />
          <p className="won"><Ico name="points" /><CountUp to={done * POINTS_PER_MIN} /> points · {done} minutes</p>
          <Field label="What did you get done? (optional)"><textarea rows={3} autoFocus value={text} onChange={e => setText(e.target.value)} /></Field>
          <button className="primary" onClick={() => { const note = text.trim(); if (note) update(st => { const last = st.sessions[st.sessions.length - 1]; if (last) last.note = note }); setText(''); setDone(null) }}>Done</button>
        </Sheet>
      )}
    </main>
  )
}
