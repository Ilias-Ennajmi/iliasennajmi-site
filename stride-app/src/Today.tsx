import { useState } from 'react'
import { applyEnergy, dayScore, fmtTime, goalProgress, toDate, type Block, type Energy } from './plan.ts'
import { currentStreak, dayFood, money, monthMoney, today, update, useStore } from './store.ts'
import { BlockRow, BlockSheet } from './Plan.tsx'
import { Bar, Ring, Seg, Sheet, lookSrc } from './ui.tsx'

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

  const pick = (e: Energy) => {
    const res = applyEnergy(s.profile, s.blocks, day, e)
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
        <button className="avatar" onClick={() => go('me')} aria-label="Profile"><img src={lookSrc(s.look)} alt="" /></button>
      </header>

      <section className="stats">
        <div className="card stat"><Ring value={dayScore(s.blocks, day)} max={100}><b>{dayScore(s.blocks, day)}</b></Ring><span>Day score</span></div>
        <div className="card stat"><b className="big">{currentStreak(s)}</b><span>Day streak</span></div>
        <div className="card stat"><b className="big">{s.points}</b><span>Points</span></div>
      </section>

      <section className="card">
        <div className="row between"><b>How is your energy?</b>{energy && <span className="muted">Plan adjusted</span>}</div>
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
      <button onClick={() => setOpen('new')}>+ Task</button>

      <section className="two">
        <button className="card" onClick={() => go('money')}>
          <span className="muted">Left to spend today</span>
          <b className={`big${m.perDay < 0 ? ' warn' : ''}`}>{money(Math.round(m.perDay), s.currency)}</b>
          <span className="muted">{m.save ? `${money(m.save, s.currency)} put aside this month` : 'Nothing put aside yet this month'}</span>
        </button>
        <button className="card" onClick={() => go('food')}>
          <span className="muted">Eaten today</span>
          <b className="big">{food.kcal}</b>
          <span className="muted">of {s.kcalTarget} kcal</span>
        </button>
      </section>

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
