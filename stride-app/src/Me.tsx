import { useRef, useState } from 'react'
import { DAY_NAMES, addDays, toDate, uid, weekStart, type Profile, type Shift } from './plan.ts'
import { insights } from './insights.ts'
import { VERSION, accountEmail, cloudReady, latest, leave, signIn, sync } from './cloud.ts'
import { canLock, dnd, native } from './native.ts'
import { shareWeek } from './share.ts'
import { propose } from './Plan.tsx'
import {
  ACCENTS, REPAIR_COST, activeDays, backupJson, currentStreak, exportFile, level, money, recap, resetAll, restore, today, update, useStore,
} from './store.ts'
import { useEffect } from 'react'
import { Field, Ico, Num, Seg, Sheet, Time, lookSrc } from './ui.tsx'

export function ProfileForm({ p, set, brief }: { p: Profile; set: (patch: Partial<Profile>) => void; brief?: boolean }) {
  return (
    <>
      <Seg label="Week type" value={p.weekType} options={[['9-5', '9 to 5'], ['shifts', 'Shifts'], ['student', 'Student']]} onChange={weekType => set({ weekType })} />
      {p.weekType === 'shifts' ? (
        <div className="shifts">
          {DAY_NAMES.map((d, i) => (
            <Field key={d} label={d}>
              <select value={p.shifts[i]} onChange={e => set({ shifts: p.shifts.map((x, j) => (j === i ? (e.target.value as Shift) : x)) })}>
                <option value="off">Off</option><option value="early">Early 7–3</option><option value="late">Late 2–10</option><option value="night">Night 10–6</option>
              </select>
            </Field>
          ))}
        </div>
      ) : (
        <div className="row">
          <Time label={p.weekType === 'student' ? 'Classes start' : 'Work starts'} value={p.workStart} onChange={workStart => set({ workStart })} />
          <Time label={p.weekType === 'student' ? 'Classes end' : 'Work ends'} value={p.workEnd} onChange={workEnd => set({ workEnd })} />
        </div>
      )}
      {!brief && <div className="row">
        <Time label="Wake up" value={p.wake} onChange={wake => set({ wake })} />
        <Time label="Wind down" value={p.sleep} onChange={sleep => set({ sleep })} />
        <Num label="Travel buffer min" value={p.buffer} step={5} onChange={buffer => set({ buffer })} />
      </div>}
    </>
  )
}

export function SignIn({ mustExist = false, onDone }: { mustExist?: boolean; onDone?: () => void }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  return (
    <form className="signin" onSubmit={e => {
      e.preventDefault()
      setBusy(true); setErr('')
      signIn(email, password, mustExist).then(onDone, e => setErr((e as Error).message)).finally(() => setBusy(false))
    }}>
      <Field label="Email"><input type="email" autoComplete="username" value={email} onChange={e => setEmail(e.target.value)} /></Field>
      <Field label="Password"><input type="password" autoComplete="current-password" value={password} onChange={e => setPassword(e.target.value)} /></Field>
      <button disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
      {err && <p role="alert">{err}</p>}
    </form>
  )
}

export default function Me({ back, go }: { back: () => void; go: (tab: string) => void }) {
  const s = useStore()
  const day = today()
  const file = useRef<HTMLInputElement>(null)
  const [sheet, setSheet] = useState<'letter' | 'week' | null>(null)
  const [read, setRead] = useState<string | null>(null)
  const [letter, setLetter] = useState({ text: '', openOn: addDays(day, 90) })
  const [range, setRange] = useState<'Week' | 'Month' | 'Year'>('Week')
  const [msg, setMsg] = useState('')
  const [confirmReset, setConfirmReset] = useState(false)
  const [thisWeek, setThisWeek] = useState(false)
  const [cloud, setCloud] = useState('')
  const [bio, setBio] = useState(false)
  useEffect(() => { canLock().then(setBio) }, [])
  const run = (p: Promise<unknown>, ok: string) => p.then(r => setCloud(typeof r === 'string' && r !== 'off' ? { pulled: 'Newer copy downloaded.', pushed: 'Backed up just now.', same: 'Already up to date.' }[r] ?? ok : ok)).catch(e => setCloud((e as Error).message))
  const ws = weekStart(today())
  const seen = insights(s, today())

  const from = range === 'Week' ? weekStart(day) : range === 'Month' ? `${day.slice(0, 7)}-01` : `${day.slice(0, 4)}-01-01`
  const r = recap(s, from, day)
  const yesterday = addDays(day, -1)
  const canRepair = !activeDays(s).has(yesterday) && activeDays(s).has(addDays(day, -2))
  const opened = s.letters.find(l => l.id === read)

  return (
    <main>
      <header className="top"><button className="ghost" onClick={back} aria-label="Back">‹ Back</button></header>
      <section className="me">
        <img src={lookSrc(s.outfit)} alt="Your avatar" />
        <Field label="Name"><input value={s.profile.name} onChange={e => update(st => { st.profile.name = e.target.value })} placeholder="Your name" /></Field>
        <p className="muted">Level {level(s)} · {s.points} points · {currentStreak(s)} day streak</p>
        {canRepair && (
          <button disabled={s.points < REPAIR_COST} onClick={() => update(st => { st.points -= REPAIR_COST; st.repaired.push(yesterday) })}>
            Repair yesterday’s streak for {REPAIR_COST} points
          </button>
        )}
      </section>

      <h2>Recap</h2>
      <Seg label="Recap range" value={range} options={['Week', 'Month', 'Year']} onChange={setRange} />
      <section className="recap">
        <div className="card stat"><b>{Math.floor(r.focusMin / 60)}h {r.focusMin % 60}m</b><span>Focused</span></div>
        <div className="card stat"><b>{r.done}/{r.planned}</b><span>Plan done</span></div>
        <div className="card stat"><b>{r.score}</b><span>Avg day score</span></div>
        <div className="card stat"><b>{r.activeDays}/{r.days}</b><span>Active days</span></div>
        <div className="card stat"><b>{money(r.spent, s.currency)}</b><span>Spent</span></div>
        <div className="card stat"><b>{money(r.saved, s.currency)}</b><span>Put aside</span></div>
        <div className="card stat"><b>{r.kcal || '–'}</b><span>Avg kcal</span></div>
        <div className="card stat"><b>{r.weightChange === null ? '–' : `${r.weightChange > 0 ? '+' : ''}${r.weightChange} kg`}</b><span>Weight</span></div>
      </section>

      {seen.length > 0 && <ul className="plain">{seen.map(x => <li key={x}>{x}</li>)}</ul>}
      <button onClick={() => shareWeek(s)}>Share my week as a picture</button>

      <h2>Bucket list</h2>
      <button onClick={() => go('bucket')}>{s.bucket.filter(w => !w.done).length} open · to buy, do, meet and visit</button>

      <h2 className="with-ico"><Ico name="letter" />Letters to your future self</h2>
      <ul className="plain">
        {s.letters.map(l => (
          <li key={l.id} className="row between">
            <span><b>{l.openOn <= day ? (l.opened ? 'Opened' : 'Ready to open') : `Sealed until ${toDate(l.openOn).toLocaleDateString()}`}</b><br /><span className="muted">Written {toDate(l.written).toLocaleDateString()}</span></span>
            {l.openOn <= day && <button onClick={() => { update(st => { const x = st.letters.find(x => x.id === l.id); if (x) x.opened = true }); setRead(l.id) }}>{l.opened ? 'Read' : 'Open'}</button>}
          </li>
        ))}
        {s.letters.length === 0 && <li className="muted">Write to yourself now and read it when the date comes.</li>}
      </ul>
      <button onClick={() => setSheet('letter')}>Write a letter</button>

      <h2>Your week</h2>
      <button onClick={() => setSheet('week')}>Week type and hours</button>
      <h2>Look</h2>
      <Seg label="Theme" value={s.theme} options={[['dark', 'Night'], ['light', 'Day'], ['auto', 'Follow phone']]} onChange={theme => update(st => { st.theme = theme })} />
      <div className="swatches" role="group" aria-label="Accent colour">
        {ACCENTS.map(c => <button key={c} aria-label={`Accent ${c}`} aria-pressed={s.accent === c} style={{ background: c }} onClick={() => update(st => { st.accent = c })} />)}
      </div>
      <Field label="Currency symbol"><input value={s.currency} maxLength={3} onChange={e => update(st => { st.currency = e.target.value })} /></Field>

      {native && (
        <>
          <h2>Phone</h2>
          {bio && <label className="check"><input type="checkbox" checked={!!s.lock} onChange={e => update(st => { st.lock = e.target.checked })} /> Unlock with fingerprint</label>}
          <label className="check"><input type="checkbox" checked={!!s.calendar} onChange={e => update(st => { st.calendar = e.target.checked; if (!e.target.checked) st.blocks = st.blocks.filter(b => !b.id.startsWith('cal-')) })} /> Plan around my phone calendar</label>
          <label className="check"><input type="checkbox" checked={!!s.dnd} onChange={async e => {
            const on = e.target.checked
            // Android grants this on its own settings screen; the box stays off until access is given.
            if (on && !(await dnd(false, true)).granted) { setMsg('Allow Stride in the screen that opened, then tick this again.'); return }
            update(st => { st.dnd = on })
          }} /> Do Not Disturb during focus</label>
          <label className="check"><input type="checkbox" checked={!!s.health} onChange={e => update(st => { st.health = e.target.checked })} /> Read workouts and weight from Health Connect (JEFIT, Strava, a watch)</label>
        </>
      )}

      {cloudReady && (
        <>
          <h2>Account</h2>
          {s.syncCode ? (
            <>
              <p className="muted">Signed in{accountEmail() ? ` as ${accountEmail()}` : ' with a sync code'}. Your data is encrypted on this device before it is sent, and follows you to any device you sign in on.</p>
              <div className="row wrap">
                <button onClick={() => run(sync(), 'Done.')}>Sync now</button>
                <button className="danger" onClick={() => { leave(); setCloud('Signed out. Your data stays on this device and online.') }}>Sign out</button>
              </div>
            </>
          ) : (
            <>
              <p className="muted">Sign in to keep an encrypted copy online and use Stride on your other devices. There is no password reset: if you forget it, sign in again from a device that still has your data.</p>
              <SignIn onDone={() => setCloud('Signed in.')} />
            </>
          )}
          {cloud && <p role="status">{cloud}</p>}
        </>
      )}

      <h2>Backup file</h2>
      <p className="muted">Export a backup file from time to time, even with online backup on.</p>
      <div className="row wrap">
        <button onClick={() => exportFile(`stride-backup-${day}.json`, backupJson(), 'application/json')}>Export backup</button>
        <button onClick={() => file.current?.click()}>Restore from backup</button>
        <button className="danger" onClick={() => setConfirmReset(true)}>Erase everything</button>
      </div>
      <input ref={file} type="file" accept="application/json,.json" hidden aria-hidden="true" tabIndex={-1} onChange={async e => {
        const f = e.target.files?.[0]
        e.target.value = ''
        if (!f) return
        try { restore(await f.text()); setMsg('Backup restored.') } catch (err) { setMsg(err instanceof SyntaxError ? 'That file is not a Stride backup.' : (err as Error).message) }
      }} />
      {msg && <p role="status">{msg}</p>}
      <p className="muted">Stride {VERSION} <button className="ghost" onClick={() => latest().then(r => setMsg(r ? `Version ${r.version} is ready on the Today screen.` : 'You have the latest version.')).catch(() => setMsg('Could not check for updates.'))}>Check for updates</button></p>

      {sheet === 'letter' && (
        <Sheet title="Letter to your future self" onClose={() => setSheet(null)}>
          <Field label="Dear future me"><textarea rows={7} autoFocus value={letter.text} onChange={e => setLetter({ ...letter, text: e.target.value })} /></Field>
          <Field label="Open on"><input type="date" min={addDays(day, 1)} value={letter.openOn} onChange={e => e.target.value && setLetter({ ...letter, openOn: e.target.value })} /></Field>
          <button className="primary" disabled={!letter.text.trim()} onClick={() => { update(st => { st.letters.push({ id: uid(), written: day, openOn: letter.openOn, text: letter.text.trim() }) }); setLetter({ text: '', openOn: addDays(day, 90) }); setSheet(null) }}>Seal it</button>
        </Sheet>
      )}
      {opened && <Sheet title={`From ${toDate(opened.written).toLocaleDateString()}`} onClose={() => setRead(null)}><p className="letter">{opened.text}</p></Sheet>}
      {sheet === 'week' && (
        <Sheet title="Your week" onClose={() => setSheet(null)}>
          {s.profile.weekType === 'shifts' && <Seg label="Applies to" value={thisWeek ? 'week' : 'all'} options={[['all', 'Every week'], ['week', 'This week only']]} onChange={v => setThisWeek(v === 'week')} />}
          <ProfileForm
            p={thisWeek ? { ...s.profile, shifts: s.profile.shiftWeeks?.[ws] ?? s.profile.shifts } : s.profile}
            set={patch => update(st => {
              if (thisWeek && patch.shifts) st.profile.shiftWeeks = { ...st.profile.shiftWeeks, [ws]: patch.shifts }
              else Object.assign(st.profile, patch)
            })} />
          <button className="primary" onClick={() => { update(st => { st.blocks = propose(st, today()).blocks }); setSheet(null) }}>Save and re-plan this week</button>
        </Sheet>
      )}
      {confirmReset && (
        <Sheet title="Erase everything?" onClose={() => setConfirmReset(false)}>
          <p>This deletes all goals, plans, money, food and letters from this phone. It cannot be undone.</p>
          <div className="row">
            <button onClick={() => setConfirmReset(false)}>Cancel</button>
            <button className="danger" onClick={() => { resetAll(); back() }}>Erase</button>
          </div>
        </Sheet>
      )}
    </main>
  )
}
