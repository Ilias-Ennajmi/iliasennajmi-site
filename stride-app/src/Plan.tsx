import { useState } from 'react'
import {
  addDays, buildWeek, busyFor, capacity, dayName, defaultStages, fmtTime, goalProgress, uid, weekDays, weekStart,
  type Block, type Goal, type Rebuilt,
} from './plan.ts'
import { GOAL_COLORS, money, nowMin, potSaved, today, update, useStore, type State } from './store.ts'
import { Bar, Field, Mic, Num, Seg, Sheet, Time } from './ui.tsx'

export const GOAL_CATS = ['Learning', 'Fitness', 'Career', 'Money', 'Health', 'Creative', 'Other']

/** Re-plans the week and returns the proposal without saving it, so the screen can show it first. */
export const propose = (s: State, day: string, fresh = false, blocks = s.blocks): Rebuilt =>
  buildWeek(s.profile, s.goals, blocks, day, today(), day <= addDays(weekStart(today()), 6) ? nowMin() : 0, fresh)

export function Preview({ plan, title, onClose }: { plan: Rebuilt; title: string; onClose: () => void }) {
  return (
    <Sheet title={title} onClose={onClose}>
      {plan.changes.length === 0 && <p className="muted">Nothing needs to move.</p>}
      <ul className="plain">{plan.changes.map(c => <li key={c}>{c}</li>)}</ul>
      {plan.unplaced.length > 0 && <p className="warn">No free time left this week for: {plan.unplaced.join(', ')}.</p>}
      <div className="row">
        <button onClick={onClose}>Cancel</button>
        <button className="primary" onClick={() => { update(s => { s.blocks = plan.blocks }); onClose() }}>Apply</button>
      </div>
    </Sheet>
  )
}

export function BlockRow({ b, onOpen, onDrop }: { b: Block; onOpen: () => void; onDrop?: (day: string) => void }) {
  const color = useStore().goals.find(g => g.id === b.goalId)?.color
  const [drag, setDrag] = useState<{ x: number; y: number; dx: number; dy: number } | null>(null)
  return (
    <li className={`block ${b.kind}${b.done ? ' done' : ''}${drag ? ' dragging' : ''}`} style={{ ...(color ? { borderLeftColor: color } : {}), ...(drag ? { transform: `translate(${drag.dx}px, ${drag.dy}px)` } : {}) }}>
      {onDrop && !b.done && (
        // Drag the handle onto a day of the week strip to move the block there.
        <span className="grip" role="img" aria-label={`Drag ${b.title} to another day`}
          onPointerDown={e => { e.currentTarget.setPointerCapture(e.pointerId); setDrag({ x: e.clientX, y: e.clientY, dx: 0, dy: 0 }) }}
          onPointerMove={e => drag && setDrag({ ...drag, dx: e.clientX - drag.x, dy: e.clientY - drag.y })}
          onPointerCancel={() => setDrag(null)}
          onPointerUp={e => {
            setDrag(null)
            const day = document.elementsFromPoint(e.clientX, e.clientY).map(el => (el as HTMLElement).dataset?.day).find(Boolean)
            if (day && day !== b.day) onDrop(day)
          }}>⠿</span>
      )}
      {b.kind !== 'busy' && (
        <input type="checkbox" checked={!!b.done} aria-label={`${b.title} done`}
          onChange={() => update(s => { const x = s.blocks.find(x => x.id === b.id); if (x) x.done = !x.done })} />
      )}
      <button className="block-main" onClick={onOpen}>
        <b>{b.title}</b>
        <span>{fmtTime(b.start)} · {b.len} min{b.floor ? ' · minimum done' : b.orig ? ' · light version' : ''}{b.bonus ? ' · optional' : ''}</span>
      </button>
    </li>
  )
}

export function BlockSheet({ id, day = today(), onClose, onFocus }: { id: string | 'new' | 'busy'; day?: string; onClose: () => void; onFocus?: (b: Block) => void }) {
  const s = useStore()
  const existing = s.blocks.find(b => b.id === id)
  const [b, setB] = useState<Block>(existing ?? { id: uid(), day: day < today() ? today() : day, start: Math.ceil((nowMin() + 30) / 15) * 15 % 1440, len: id === 'busy' ? 120 : 30, title: '', kind: id === 'busy' ? 'busy' : 'task' })
  const [plan, setPlan] = useState<Rebuilt | null>(null)
  const [skipping, setSkipping] = useState(false)
  const g = s.goals.find(x => x.id === b.goalId)
  const remove = () => { update(st => { st.blocks = st.blocks.filter(x => x.id !== b.id) }); onClose() }
  const minimum = () => { update(st => { const x = st.blocks.find(x => x.id === b.id); if (x) Object.assign(x, { done: true, floor: true }) }); onClose() }
  const days = weekDays(b.day).filter(d => d >= today() || d === b.day)
  const set = (patch: Partial<Block>) => setB({ ...b, ...patch })
  const save = () => {
    const blocks = [...s.blocks.filter(x => x.id !== b.id), { ...b, title: b.title.trim() || (b.kind === 'busy' ? 'Busy' : 'Task') }]
    const next = propose(s, b.day, false, blocks)
    // Anything that is not a plain session can push sessions around: show that before saving.
    if (next.changes.length || next.unplaced.length) setPlan(next)
    else { update(st => { st.blocks = next.blocks }); onClose() }
  }
  if (plan) return <Preview plan={plan} title="This moves your week" onClose={() => { setPlan(null); onClose() }} />
  // Skipping a session: show why the goal matters and offer the minimum version first.
  if (skipping && g) return (
    <Sheet title="Skip this one?" onClose={() => setSkipping(false)}>
      {g.why && <p>You wrote: “{g.why}”</p>}
      <p className="muted">The minimum still counts and keeps your streak: {g.floor?.trim() || `2 minutes of ${g.name}`}.</p>
      <div className="row">
        <button className="danger" onClick={remove}>Skip it</button>
        <button className="primary" onClick={minimum}>I did the minimum</button>
      </div>
    </Sheet>
  )
  return (
    <Sheet title={existing ? 'Edit' : b.kind === 'busy' ? 'Something came up' : 'New task'} onClose={onClose}>
      {b.kind !== 'goal' && <Field label={b.kind === 'busy' ? 'What is it?' : 'Task'}><input autoFocus value={b.title} onChange={e => set({ title: e.target.value })} placeholder={b.kind === 'busy' ? 'Dentist, overtime…' : 'Call the bank'} /></Field>}
      {b.kind !== 'goal' && <Mic onText={title => set({ title })} />}
      <Field label="Day">
        <select value={b.day} onChange={e => set({ day: e.target.value })}>
          {days.map(d => <option key={d} value={d}>{dayName(d)} {d.slice(8)}</option>)}
          <option value={addDays(weekStart(b.day), 7)}>Next Monday</option>
        </select>
      </Field>
      <div className="row">
        <Time label="Start" value={b.start} onChange={start => set({ start })} />
        <Num label="Minutes" value={b.len} min={5} step={5} onChange={len => set({ len })} />
      </div>
      <div className="row">
        {existing && <button className="danger" onClick={existing.kind === 'goal' && !existing.done ? () => setSkipping(true) : remove}>{existing.kind === 'goal' && !existing.done ? 'Skip' : 'Delete'}</button>}
        {existing?.kind === 'goal' && onFocus && !existing.done && <button onClick={() => onFocus(existing)}>Start focus</button>}
        <button className="primary" onClick={save}>Save</button>
      </div>
    </Sheet>
  )
}

export function GoalSheet({ id, onClose }: { id: string | 'new'; onClose: () => void }) {
  const s = useStore()
  const existing = s.goals.find(g => g.id === id)
  const [g, setG] = useState<Goal>(existing ?? { id: uid(), name: '', category: 'Learning', why: '', perWeek: 3, minutes: 30, weeks: 12, priority: s.goals.length + 1, created: today(), stages: defaultStages(12) })
  const set = (patch: Partial<Goal>) => setG({ ...g, ...patch })
  const save = () => {
    if (!g.name.trim()) return
    update(st => {
      st.goals = [...st.goals.filter(x => x.id !== g.id), { ...g, name: g.name.trim() }].sort((a, b) => a.priority - b.priority)
      st.blocks.forEach(b => { if (b.goalId === g.id && !b.done) { b.title = g.name.trim(); if (!b.orig) b.len = g.minutes } })
      st.blocks = propose(st, today()).blocks
    })
    onClose()
  }
  let wk = 1
  return (
    <Sheet title={existing ? 'Goal' : 'New goal'} onClose={onClose}>
      <Field label="Goal"><input autoFocus value={g.name} onChange={e => set({ name: e.target.value })} placeholder="Conversational Spanish" /></Field>
      <Field label="Category"><select value={g.category} onChange={e => set({ category: e.target.value })}>{GOAL_CATS.map(c => <option key={c}>{c}</option>)}</select></Field>
      <label className="check"><input type="checkbox" checked={!!g.workouts} onChange={e => set({ workouts: e.target.checked })} /> Ticked by workouts from other apps (Health Connect)</label>
      <Field label="Why it matters"><textarea rows={2} value={g.why} onChange={e => set({ why: e.target.value })} placeholder="Shown back to you on hard days" /></Field>
      <div className="row">
        <Num label="Sessions a week" value={g.perWeek} min={1} onChange={perWeek => set({ perWeek: Math.min(14, perWeek) })} />
        <Num label="Minutes each" value={g.minutes} min={5} step={5} onChange={minutes => set({ minutes })} />
      </div>
      <div className="row">
        <Num label="Length in weeks" value={g.weeks} min={1} onChange={weeks => set({ weeks, stages: defaultStages(weeks) })} />
        <Num label="Priority (1 is first)" value={g.priority} min={1} onChange={priority => set({ priority })} />
      </div>
      <Field label="Minimum version for a bad day"><input value={g.floor ?? ''} onChange={e => set({ floor: e.target.value })} placeholder="One page, one set, two minutes" /></Field>
      <Field label="Easier swap on low-energy days"><input value={g.easy ?? ''} onChange={e => set({ easy: e.target.value })} placeholder="Spanish podcast" /></Field>
      <div className="swatches" role="group" aria-label="Colour">
        {GOAL_COLORS.map(c => <button key={c} aria-label={`Colour ${c}`} aria-pressed={(g.color ?? GOAL_COLORS[0]) === c} style={{ background: c }} onClick={() => set({ color: c })} />)}
      </div>
      <h3>Road map</h3>
      <ol className="stages">
        {g.stages.map((st, i) => {
          const from = wk
          wk += st.weeks
          const patch = (p: Partial<typeof st>) => set({ stages: g.stages.map((x, j) => (j === i ? { ...x, ...p } : x)) })
          return (
            <li key={i} className={st.done ? 'done' : ''}>
              <input type="checkbox" checked={!!st.done} aria-label={`Stage ${i + 1} done`} onChange={() => patch({ done: !st.done })} />
              <input aria-label={`Stage ${i + 1} title`} value={st.title} onChange={e => patch({ title: e.target.value })} />
              <span className="muted">wk {from}{st.weeks > 1 ? `–${wk - 1}` : ''}</span>
            </li>
          )
        })}
      </ol>
      <div className="row">
        {existing && <button className="danger" onClick={() => { update(st => { st.goals = st.goals.filter(x => x.id !== g.id); st.blocks = st.blocks.filter(b => b.goalId !== g.id || b.done) }); onClose() }}>Delete</button>}
        <button className="primary" onClick={save} disabled={!g.name.trim()}>Save and plan</button>
      </div>
    </Sheet>
  )
}

export function GoalCard({ g, onOpen }: { g: Goal; onOpen: () => void }) {
  const s = useStore()
  const pr = goalProgress(g, s.blocks, today())
  const stage = g.stages.find(x => !x.done)
  const pot = s.pots.find(p => p.goalId === g.id)
  return (
    <button className="card goal" onClick={onOpen}>
      <div className="row between"><b>{g.name}</b><span className="muted">week {pr.week} of {g.weeks}</span></div>
      <Bar value={pr.done} max={pr.total} />
      <div className="row between muted">
        <span>{stage ? `Stage ${g.stages.indexOf(stage) + 1}: ${stage.title}` : 'All stages done'}</span>
        <span className={pr.behind ? 'warn' : ''}>{pr.behind ? `${pr.behind} behind` : `${pr.done}/${pr.total}`}</span>
      </div>
      {!!pr.lateWeeks && <span className="warn">At this pace you finish {pr.lateWeeks > 26 ? 'more than six months' : `${pr.lateWeeks} week${pr.lateWeeks > 1 ? 's' : ''}`} late. Add a session or extend the goal.</span>}
      {pr.lateWeeks === null && <span className="warn">No session done yet, so there is no finish date.</span>}
      {pot && <span className="muted">{pot.name}: {money(potSaved(s, pot.id), s.currency)} of {money(pot.target, s.currency)} funded</span>}
    </button>
  )
}

export default function Plan({ onFocus }: { onFocus: (b: Block) => void }) {
  const s = useStore()
  const [view, setView] = useState<'Schedule' | 'Meals'>('Schedule')
  const [day, setDay] = useState(today())
  const [open, setOpen] = useState<string | null>(null)
  const [goal, setGoal] = useState<string | null>(null)
  const [plan, setPlan] = useState<Rebuilt | null>(null)
  const [item, setItem] = useState('')
  const days = weekDays(day)
  const blocks = s.blocks.filter(b => b.day === day).sort((a, b) => a.start - b.start)
  const meals = s.meals[day] ?? ['', '', '']
  const cap = capacity(s.profile, s.goals, s.blocks, day, today(), nowMin())
  const hrs = (m: number) => `${Math.round(m / 6) / 10} h`

  return (
    <main>
      <header className="top"><h1>Plan</h1><Seg label="View" value={view} options={['Schedule', 'Meals']} onChange={setView} /></header>
      <div className="week">
        <button className="ghost" aria-label="Previous week" onClick={() => setDay(addDays(day, -7))}>‹</button>
        {days.map(d => (
          <button key={d} data-day={d} className="daychip" aria-pressed={d === day} aria-current={d === today() ? 'date' : undefined} onClick={() => setDay(d)}>
            <span>{dayName(d)}</span><b>{d.slice(8)}</b>
            <i style={{ opacity: Math.min(1, s.blocks.filter(b => b.day === d && b.kind !== 'busy').length / 4) }} />
          </button>
        ))}
        <button className="ghost" aria-label="Next week" onClick={() => setDay(addDays(day, 7))}>›</button>
      </div>

      {view === 'Schedule' ? (
        <>
          <ul className="blocks">
            {busyFor(s.profile, day).map(([a, b]) => <li key={a} className="block busy"><div className="block-main"><b>{s.profile.weekType === 'student' ? 'Classes' : s.profile.weekType === 'shifts' && a === 0 ? 'Sleep after night shift' : 'Work'}</b><span>{fmtTime(a)} – {fmtTime(b)}</span></div></li>)}
            {blocks.map(b => <BlockRow key={b.id} b={b} onOpen={() => setOpen(b.id)} onDrop={d => setPlan(propose(s, d, false, s.blocks.map(x => (x.id === b.id ? { ...x, day: d } : x))))} />)}
            {blocks.length === 0 && <li className="muted empty">Nothing planned for this day.</li>}
          </ul>
          {cap.over && day >= today() && <p className="card warn">This week has {hrs(cap.free)} free and {hrs(cap.needed)} of sessions left to do. Lower a goal’s sessions or something will not fit.</p>}
          <div className="row wrap">
            <button onClick={() => setOpen('new')}>+ Task</button>
            <button onClick={() => setOpen('busy')}>Something came up</button>
            <button onClick={() => setPlan(propose(s, day, true))}>Rebuild week</button>
          </div>
          <h2>Goals</h2>
          {s.goals.map(g => <GoalCard key={g.id} g={g} onOpen={() => setGoal(g.id)} />)}
          <button onClick={() => setGoal('new')}>+ Goal</button>
        </>
      ) : (
        <>
          {['Breakfast', 'Lunch', 'Dinner'].map((m, i) => (
            <Field key={m} label={m}>
              <input value={meals[i]} placeholder="Not planned" onChange={e => update(st => { const row = [...(st.meals[day] ?? ['', '', ''])]; row[i] = e.target.value; st.meals[day] = row })} />
            </Field>
          ))}
          <h2>Shopping list</h2>
          <ul className="blocks">
            {s.shopping.map(x => (
              <li key={x.id} className={`block task${x.done ? ' done' : ''}`}>
                <input type="checkbox" checked={!!x.done} aria-label={`${x.text} bought`} onChange={() => update(st => { const y = st.shopping.find(y => y.id === x.id); if (y) y.done = !y.done })} />
                <div className="block-main"><b>{x.text}</b></div>
                <button className="ghost" aria-label={`Remove ${x.text}`} onClick={() => update(st => { st.shopping = st.shopping.filter(y => y.id !== x.id) })}>✕</button>
              </li>
            ))}
          </ul>
          <form className="row" onSubmit={e => { e.preventDefault(); if (item.trim()) { update(st => { st.shopping.push({ id: uid(), text: item.trim() }) }); setItem('') } }}>
            <input aria-label="Shopping item" value={item} onChange={e => setItem(e.target.value)} placeholder="Add an item" />
            <button>Add</button>
          </form>
          <div className="row wrap">
            <button disabled={!s.shopping.some(x => !x.done)} onClick={() => {
              const left = s.shopping.filter(x => !x.done).length
              setPlan(propose(s, day, false, [...s.blocks, { id: uid(), day, start: 1080, len: 45, title: `Food shop (${left} items)`, kind: 'task' }]))
            }}>Add a shopping trip to this day</button>
            <button disabled={!s.shopping.some(x => x.done)} onClick={() => update(st => { st.shopping = st.shopping.filter(x => !x.done) })}>Clear bought</button>
          </div>
        </>
      )}

      {open && <BlockSheet id={open} day={day} onClose={() => setOpen(null)} onFocus={b => { setOpen(null); onFocus(b) }} />}
      {goal && <GoalSheet id={goal} onClose={() => setGoal(null)} />}
      {plan && <Preview plan={plan} title="Proposed week" onClose={() => setPlan(null)} />}
    </main>
  )
}
