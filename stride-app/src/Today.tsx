import { useState } from 'react'
import { addDays, applyEnergy, buildWeek, dayScore, fmtTime, goalProgress, toDate, weekStart, weekday, type Block, type Energy } from './plan.ts'
import { insights } from './insights.ts'
import { TxSheet } from './Money.tsx'
import { propose } from './Plan.tsx'
import { currentStreak, dayFood, money, monthMoney, mood, recap, today, update, useStore } from './store.ts'
import { shareWeek } from './share.ts'
import { BlockRow, BlockSheet } from './Plan.tsx'
import { Bar, Field, Ico, Ring, Seg, Sheet, lookSrc } from './ui.tsx'

export default function Today({ go, onFocus }: { go: (tab: string) => void; onFocus: (b?: Block) => void }) {
  const s = useStore()
  const day = today()
  const [open, setOpen] = useState<string | null>(null)
  const [pending, setPending] = useState<{ energy: Energy; blocks: Block[]; notes: string[] } | null>(null)
  const blocks = s.blocks.filter(b => b.day === day).sort((a, b) => a.start - b.start)
  const goal = s.goals[0]
  const next = goal && s.blocks.filter(b => b.goalId === goal.id && !b.done && b.day >= day).sort((a, b) => a.day.localeCompare(b.day) || a.start - b.start)[0]
  const pr = goal && goalProgress(goal, s.blocks, day)
  const m = monthMoney(s, day)
  const food = dayFood(s, day)
  const due = s.letters.filter(l => !l.opened && l.openOn <= day)
  const energy = s.energy[day]
  const [sheet, setSheet] = useState<'save' | 'close' | 'review' | null>(null)
  const [note, setNote] = useState(s.shutdown[day] ?? '')
  const seen = insights(s, day)
  const openTasks = blocks.filter(b => b.kind === 'task' && !b.done && !b.bonus)
  const openSessions = blocks.filter(b => b.kind === 'goal' && !b.done)
  const reviewDay = weekday(day) === 6 || weekday(day) === 0
  const last = weekday(day) === 0 ? addDays(day, -7) : weekStart(day) // on Monday, look back at the week just ended
  const r = recap(s, last, addDays(last, 6))

  const pick = (e: Energy) => {
    const res = applyEnergy(s.profile, s.blocks, day, e, s.goals)
    if (res.notes.length) setPending({ energy: e, ...res })
    else update(st => { st.energy[day] = e; st.blocks = res.blocks })
  }

  return (
    <main>
      <header className="top">
        <div>
          <p className="muted">{toDate(day).toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })}</p>
          <h1>{s.profile.name ? `Hi ${s.profile.name}` : 'Today'}</h1>
        </div>
        <button className="avatar" onClick={() => go('me')} aria-label="Profile"><img className={mood(s)} src={lookSrc(s.outfit)} alt="" /></button>
      </header>

      <section className="stats">
        <div className="card stat"><Ring value={dayScore(s.blocks, day)} max={100}><b>{dayScore(s.blocks, day)}</b></Ring><span>Day score</span></div>
        <div className="card stat"><b className="big"><Ico name="streak" />{currentStreak(s)}</b><span>Day streak</span></div>
        <div className="card stat"><b className="big"><Ico name="points" />{s.points}</b><span>Points</span></div>
      </section>

      <section className="card">
        <div className="row between"><b className="with-ico"><Ico name="energy" size={22} />How is your energy?</b>{energy && <span className="muted">Plan adjusted</span>}</div>
        <Seg label="Energy" value={energy ?? ('' as Energy)} options={[['low', 'Low'], ['ok', 'OK'], ['great', 'Great']]} onChange={pick} />
      </section>

      {due.length > 0 && <button className="card notice" onClick={() => go('me')}>A letter from your past self is ready to open.</button>}

      {goal && pr ? (
        <section className="card">
          <div className="row between"><span className="muted">Main goal · week {pr.week} of {goal.weeks}</span><span className={pr.behind ? 'warn' : 'muted'}>{pr.behind ? `${pr.behind} behind` : 'On track'}</span></div>
          <h2>{goal.name}</h2>
          {goal.why && <p className="muted">“{goal.why}”</p>}
          <Bar value={pr.done} max={pr.total} />
          <div className="row between">
            <span className="muted">{next ? `Next: ${next.day === day ? 'today' : toDate(next.day).toLocaleDateString(undefined, { weekday: 'short' })} ${fmtTime(next.start)}` : 'No session left this week'}</span>
            <button className="primary" onClick={() => onFocus(next?.day === day ? next : undefined)}>Start focus</button>
          </div>
        </section>
      ) : (
        <button className="card notice" onClick={() => go('plan')}>Add your first goal to get a planned week.</button>
      )}

      <h2>Today’s plan</h2>
      <ul className="blocks">
        {blocks.map(b => <BlockRow key={b.id} b={b} onOpen={() => setOpen(b.id)} />)}
        {blocks.length === 0 && <li className="muted empty">Nothing planned. Add a task or rebuild the week in Plan.</li>}
      </ul>
      <div className="row">
        <button onClick={() => setOpen('new')}>+ Task</button>
        <button onClick={() => setSheet('close')}>{s.shutdown[day] !== undefined ? 'Reopen the day' : 'Close the day'}</button>
      </div>

      {reviewDay && <button className="card notice" onClick={() => setSheet('review')}>Weekly review: look back, then plan {weekday(day) === 6 ? 'next' : 'this'} week.</button>}
      {seen.length > 0 && (
        <section className="card">
          <b>What I noticed</b>
          <ul className="plain">{seen.map(x => <li key={x}>{x}</li>)}</ul>
        </section>
      )}

      <section className="two">
        <button className="card" onClick={() => go('money')}>
          <span className="muted with-ico"><Ico name="money" size={22} />Left to spend today</span>
          <b className={`big${m.perDay < 0 ? ' warn' : ''}`}>{money(Math.round(m.perDay), s.currency)}</b>
          <span className="muted">{m.save ? `${money(m.save, s.currency)} put aside this month` : 'Nothing put aside yet this month'}</span>
        </button>
        <button className="card" onClick={() => go('food')}>
          <span className="muted">Eaten today</span>
          <b className="big">{food.kcal}</b>
          <span className="muted">of {s.kcalTarget} kcal</span>
        </button>
      </section>
      <div className="row">
        <button onClick={() => setSheet('save')}>Put money aside</button>
        <button onClick={() => go('bucket')}>Bucket list</button>
      </div>

      {sheet === 'save' && <TxSheet start={{ type: 'save', potId: s.pots[0]?.id }} onClose={() => setSheet(null)} />}
      {sheet === 'close' && (
        <Sheet title="Close the day" onClose={() => setSheet(null)}>
          <p><b>{blocks.filter(b => b.done).length}</b> done · day score <b>{dayScore(s.blocks, day)}</b></p>
          {openTasks.length > 0 && <p className="muted">{openTasks.length} open task{openTasks.length > 1 ? 's' : ''} will move to tomorrow: {openTasks.map(b => b.title).join(', ')}.</p>}
          {openSessions.length > 0 && <p className="muted">{openSessions.length} session{openSessions.length > 1 ? 's' : ''} not done will be re-planned later this week: {openSessions.map(b => b.title).join(', ')}.</p>}
          <Field label="One line about today (optional)"><textarea rows={2} value={note} onChange={e => setNote(e.target.value)} /></Field>
          <button className="primary" onClick={() => {
            update(st => {
              st.shutdown[day] = note.trim()
              for (const b of st.blocks) if (b.day === day && b.kind === 'task' && !b.done && !b.bonus) b.day = addDays(day, 1)
              // Plan as if it were already tomorrow, so unfinished sessions are caught up on later days.
              st.blocks = buildWeek(st.profile, st.goals, st.blocks, day, addDays(day, 1), 0).blocks
            })
            setSheet(null)
          }}>Close the day</button>
        </Sheet>
      )}
      {sheet === 'review' && (
        <Sheet title="Weekly review" onClose={() => setSheet(null)}>
          <section className="recap">
            <div className="card stat"><b>{Math.floor(r.focusMin / 60)}h {r.focusMin % 60}m</b><span>Focused</span></div>
            <div className="card stat"><b>{r.done}/{r.planned}</b><span>Plan done</span></div>
            <div className="card stat"><b>{r.score}</b><span>Avg day score</span></div>
            <div className="card stat"><b>{money(r.saved, s.currency)}</b><span>Put aside</span></div>
          </section>
          {seen.length > 0 && <ul className="plain">{seen.map(x => <li key={x}>{x}</li>)}</ul>}
          {s.goals.map(g => { const p = goalProgress(g, s.blocks, day); return <p key={g.id} className={p.lateWeeks ? 'warn' : 'muted'}>{g.name}: {p.done}/{p.total} sessions{p.lateWeeks ? `, ${p.lateWeeks > 26 ? 'more than six months' : `${p.lateWeeks} week${p.lateWeeks > 1 ? 's' : ''}`} late at this pace` : ', on pace'}</p> })}
          <button onClick={() => shareWeek(s)}>Share my week</button>
          <button className="primary" onClick={() => { update(st => { st.blocks = propose(st, weekday(day) === 6 ? addDays(day, 1) : day).blocks }); setSheet(null); go('plan') }}>Plan {weekday(day) === 6 ? 'next' : 'this'} week</button>
        </Sheet>
      )}

      {open && <BlockSheet id={open} onClose={() => setOpen(null)} onFocus={b => { setOpen(null); onFocus(b) }} />}
      {pending && (
        <Sheet title={pending.energy === 'low' ? 'A lighter day' : 'Room for more'} onClose={() => setPending(null)}>
          <ul className="plain">{pending.notes.map(n => <li key={n}>{n}</li>)}</ul>
          <div className="row">
            <button onClick={() => setPending(null)}>Keep my plan</button>
            <button className="primary" onClick={() => { update(st => { st.energy[day] = pending.energy; st.blocks = pending.blocks }); setPending(null) }}>Apply</button>
          </div>
        </Sheet>
      )}
    </main>
  )
}
