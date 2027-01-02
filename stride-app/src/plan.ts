// Pure scheduling logic: no React, no storage, so it can be tested with node --test.

export type Energy = 'low' | 'ok' | 'great'
export type Shift = 'off' | 'early' | 'late' | 'night'
export type Block = {
  id: string
  day: string // YYYY-MM-DD, local
  start: number // minutes from midnight
  len: number
  title: string
  kind: 'goal' | 'task' | 'busy'
  goalId?: string
  done?: boolean
  orig?: number // length before a low-energy cut
  deferredFrom?: string // day a low-energy day pushed this task from
  bonus?: boolean // added by a great-energy day
  floor?: boolean // done as the goal's minimum version
  origTitle?: string // title before a low-energy swap to the easier activity
}
export type Stage = { title: string; weeks: number; done?: boolean }
export type Goal = {
  id: string
  name: string
  category: string
  why: string
  perWeek: number
  minutes: number
  weeks: number
  priority: number // 1 = first to be scheduled
  workouts?: boolean // sessions are ticked by workouts recorded in other apps
  created: string
  stages: Stage[]
  archived?: boolean
  color?: string
  floor?: string // the two-minute version that still counts on a bad day
  easy?: string // easier activity to swap in on a low-energy day
}
export type Profile = {
  name: string
  weekType: '9-5' | 'shifts' | 'student'
  workStart: number
  workEnd: number
  shifts: Shift[] // Mon..Sun, used when weekType is 'shifts'
  shiftWeeks?: Record<string, Shift[]> // a different pattern for one week, keyed by its Monday
  wake: number
  sleep: number
  buffer: number // travel or wind-down minutes around work
}

export const SHIFT_HOURS: Record<Exclude<Shift, 'off'>, [number, number]> = {
  early: [420, 900],
  late: [840, 1320],
  night: [1320, 1440],
}

const pad = (n: number) => String(n).padStart(2, '0')
export const ymd = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
export const toDate = (day: string) => new Date(`${day}T12:00:00`)
export const addDays = (day: string, n: number) => {
  const d = toDate(day)
  d.setDate(d.getDate() + n)
  return ymd(d)
}
export const weekday = (day: string) => (toDate(day).getDay() + 6) % 7 // Mon = 0
export const weekStart = (day: string) => addDays(day, -weekday(day))
export const weekDays = (day: string) => Array.from({ length: 7 }, (_, i) => addDays(weekStart(day), i))
export const fmtTime = (m: number) => `${pad(Math.floor(m / 60) % 24)}:${pad(m % 60)}`
export const DAY_NAMES = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
export const dayName = (day: string) => DAY_NAMES[weekday(day)]

/** Work, classes or shift hours for a day, as [start, end] pairs. */
export function busyFor(p: Profile, day: string): [number, number][] {
  const wd = weekday(day)
  if (p.weekType !== 'shifts') return wd < 5 ? [[p.workStart, p.workEnd]] : []
  const out: [number, number][] = []
  const shiftOn = (d: string) => (p.shiftWeeks?.[weekStart(d)] ?? p.shifts)[weekday(d)]
  const today = shiftOn(day)
  if (today !== 'off') out.push(SHIFT_HOURS[today])
  // A night shift runs into the next morning; keep that morning clear for sleep.
  if (shiftOn(addDays(day, -1)) === 'night') out.push([0, 840])
  return out
}

/** Free [start, end] windows on a day, given the profile and the blocks already there. */
export function freeWindows(p: Profile, day: string, blocks: Block[], notBefore = 0): [number, number][] {
  const taken: [number, number][] = [
    ...busyFor(p, day).map(([s, e]): [number, number] => [s - p.buffer, e + p.buffer]),
    ...blocks.filter(b => b.day === day).map((b): [number, number] => [b.start, b.start + b.len]),
  ].sort((a, b) => a[0] - b[0])
  const out: [number, number][] = []
  let cursor = Math.max(p.wake, notBefore)
  for (const [s, e] of taken) {
    if (s > cursor) out.push([cursor, Math.min(s, p.sleep)])
    cursor = Math.max(cursor, e)
  }
  if (cursor < p.sleep) out.push([cursor, p.sleep])
  return out.filter(([s, e]) => e > s)
}

function findSlot(p: Profile, day: string, blocks: Block[], len: number, notBefore: number, learned?: number): number | null {
  const wins = freeWindows(p, day, blocks, notBefore)
  const busy = busyFor(p, day)
  // After work on a working day, mid-morning on a free one.
  const prefer = busy.length ? Math.max(...busy.map(b => b[1])) + p.buffer : 600
  const round = (m: number) => Math.ceil(m / 15) * 15
  for (const from of [...(learned === undefined ? [] : [learned]), prefer, 0])
    for (const [s, e] of wins) {
      const start = round(Math.max(s, from))
      if (start + len <= e) return start
    }
  return null
}

let seq = 0
export const uid = () => `${Date.now().toString(36)}${(seq++).toString(36)}${Math.random().toString(36).slice(2, 6)}`

export type Rebuilt = { blocks: Block[]; changes: string[]; unplaced: string[] }

/**
 * Plans the goal sessions for the week containing `day`.
 * Done blocks, tasks and busy blocks are never touched. Sessions still to do are kept where they are
 * unless they were missed, now clash with something, or `fresh` asks for a clean rebuild.
 */
export function buildWeek(
  p: Profile, goals: Goal[], all: Block[], day: string, today: string, nowMin: number, fresh = false,
): Rebuilt {
  const days = weekDays(day).filter(d => d >= today)
  const inWeek = (b: Block) => b.day >= weekStart(day) && b.day <= addDays(weekStart(day), 6)
  const isOpenSession = (b: Block) => inWeek(b) && b.kind === 'goal' && !b.done
  const fixed = all.filter(b => !isOpenSession(b))
  const open = all.filter(isOpenSession)
  const kept: Block[] = []
  const dropped: Block[] = []
  for (const b of open) {
    const missed = b.day < today || (b.day === today && b.start + b.len <= nowMin)
    const clashes = [...fixed, ...kept].some(o => o.day === b.day && o.start < b.start + b.len && b.start < o.start + o.len)
      || busyFor(p, b.day).some(([s, e]) => s < b.start + b.len && b.start < e)
    if (fresh || missed || clashes || !goals.some(g => g.id === b.goalId && !g.archived)) dropped.push(b)
    else kept.push(b)
  }

  const blocks = [...fixed, ...kept]
  const added: Block[] = []
  const unplaced: string[] = []
  for (const g of [...goals].filter(g => !g.archived).sort((a, b) => a.priority - b.priority)) {
    const have = blocks.filter(b => inWeek(b) && b.goalId === g.id).length
    // Once three sessions are done, aim for the time of day they actually happen.
    const doneAt = all.filter(b => b.goalId === g.id && b.done && !b.floor).map(b => b.start).sort((a, b) => a - b)
    const learned = doneAt.length >= 3 ? doneAt[Math.floor(doneAt.length / 2)] : undefined
    for (let n = have; n < g.perWeek; n++) {
      const load = (d: string) => blocks.filter(b => b.day === d).reduce((s, b) => s + b.len, 0)
      const hasGoal = (d: string) => blocks.some(b => b.day === d && b.goalId === g.id)
      // Spread sessions out: a day without this goal first, then the lightest day.
      const order = [...days].sort((a, b) => Number(hasGoal(a)) - Number(hasGoal(b)) || load(a) - load(b) || a.localeCompare(b))
      let placed = false
      for (const d of order) {
        if (hasGoal(d)) break
        const start = findSlot(p, d, blocks, g.minutes, d === today ? nowMin + 15 : 0, learned)
        if (start === null) continue
        const b: Block = { id: uid(), day: d, start, len: g.minutes, title: g.name, kind: 'goal', goalId: g.id }
        blocks.push(b)
        added.push(b)
        placed = true
        break
      }
      if (!placed) unplaced.push(g.name)
    }
  }

  // Describe what moved, pairing each dropped session with a new one for the same goal.
  const changes: string[] = []
  const pool = [...added]
  const at = (b: Block) => `${dayName(b.day)} ${fmtTime(b.start)}`
  for (const old of dropped) {
    const i = pool.findIndex(n => n.goalId === old.goalId)
    if (i < 0) changes.push(`${old.title}: ${at(old)} removed`)
    else {
      const [n] = pool.splice(i, 1)
      if (n.day !== old.day || n.start !== old.start) changes.push(`${old.title}: ${at(old)} → ${at(n)}`)
    }
  }
  for (const n of pool) changes.push(`${n.title}: new on ${at(n)}`)
  return { blocks, changes, unplaced: [...new Set(unplaced)] }
}

/** Undo any earlier energy change on a day, then apply the new one. Returns the new blocks and what changed. */
export function applyEnergy(p: Profile, all: Block[], day: string, energy: Energy, goals: Goal[] = []): { blocks: Block[]; notes: string[] } {
  const next = addDays(day, 1)
  let blocks = all
    .filter(b => !(b.day === day && b.bonus && !b.done))
    .map(b => {
      if (b.day === day && b.orig) return { ...b, len: b.orig, orig: undefined, title: b.origTitle ?? b.title, origTitle: undefined }
      if (b.deferredFrom === day && !b.done) return { ...b, day, deferredFrom: undefined }
      return b
    })
  const notes: string[] = []
  if (energy === 'low')
    blocks = blocks.map(b => {
      if (b.day !== day || b.done) return b
      if (b.kind === 'goal' && b.len > 10) {
        const easy = goals.find(g => g.id === b.goalId)?.easy?.trim()
        notes.push(easy ? `${b.title} ${b.len} min → ${easy} 10 min` : `${b.title}: ${b.len} min → 10 min light version`)
        return { ...b, orig: b.len, len: 10, ...(easy ? { origTitle: b.title, title: easy } : {}) }
      }
      if (b.kind === 'task') {
        notes.push(`${b.title}: moved to ${dayName(next)}`)
        return { ...b, day: next, deferredFrom: day }
      }
      return b
    })
  if (energy === 'great') {
    const start = findSlot(p, day, blocks, 20, 0)
    if (start !== null) {
      blocks = [...blocks, { id: uid(), day, start, len: 20, title: 'Bonus: read 20 min', kind: 'task', bonus: true }]
      notes.push(`Added an optional 20 min read at ${fmtTime(start)}`)
    }
  }
  return { blocks, notes }
}

/** Share of the day's planned minutes that are done, 0 to 100. Busy blocks do not count. */
export function dayScore(all: Block[], day: string): number {
  const mine = all.filter(b => b.day === day && b.kind !== 'busy' && !b.bonus)
  const total = mine.reduce((s, b) => s + b.len, 0)
  return total ? Math.round((100 * mine.filter(b => b.done).reduce((s, b) => s + b.len, 0)) / total) : 0
}

/** Days in a row, ending today or yesterday, on which something was done. `repaired` days count as done. */
export function streak(activeDays: Set<string>, today: string): number {
  let d = activeDays.has(today) ? today : addDays(today, -1)
  let n = 0
  while (activeDays.has(d)) {
    n++
    d = addDays(d, -1)
  }
  return n
}

/** Default road map for a goal: four stages over its length, editable afterwards. */
export function defaultStages(weeks: number): Stage[] {
  const titles = ['Set up and start small', 'Build the routine', 'Push the difficulty', 'Consolidate and review']
  const base = Math.max(1, Math.floor(weeks / 4))
  return titles.map((title, i) => ({ title, weeks: i === 3 ? Math.max(1, weeks - base * 3) : base }))
}

/** Sessions done against sessions expected by now, for a goal with an end date. */
export function goalProgress(g: Goal, all: Block[], today: string) {
  const done = all.filter(b => b.goalId === g.id && b.done).length
  const total = g.perWeek * g.weeks
  const elapsedWeeks = Math.min(g.weeks, Math.max(0, (toDate(today).getTime() - toDate(g.created).getTime()) / 6048e5))
  const expected = Math.floor(elapsedWeeks * g.perWeek)
  // After a full week, project the finish from the real pace instead of the planned one.
  const pace = elapsedWeeks >= 1 ? done / elapsedWeeks : g.perWeek
  const lateWeeks = done >= total ? 0 : pace > 0 ? Math.max(0, Math.ceil((total - done) / pace - (g.weeks - elapsedWeeks))) : null
  return { done, total, expected, behind: Math.max(0, expected - done), week: Math.min(g.weeks, Math.floor(elapsedWeeks) + 1), lateWeeks }
}

/** Free minutes left this week against the minutes of sessions still to do. */
export function capacity(p: Profile, goals: Goal[], all: Block[], day: string, today: string, nowMin: number) {
  const days = weekDays(day).filter(d => d >= today)
  const fixed = all.filter(b => !(b.kind === 'goal' && !b.done))
  const free = days.reduce((n, d) => n + freeWindows(p, d, fixed, d === today ? nowMin : 0).reduce((m, [s, e]) => m + e - s, 0), 0)
  const ws = weekStart(day)
  const needed = goals.filter(g => !g.archived).reduce((n, g) =>
    n + Math.max(0, g.perWeek - all.filter(b => b.goalId === g.id && b.done && b.day >= ws && b.day <= addDays(ws, 6)).length) * g.minutes, 0)
  return { free, needed, over: needed > free }
}

/** Mifflin-St Jeor daily calories, adjusted for activity and the aim. */
export function calorieTarget(sex: 'm' | 'f', age: number, cm: number, kg: number, activity: number, aim: -1 | 0 | 1): number {
  const bmr = 10 * kg + 6.25 * cm - 5 * age + (sex === 'm' ? 5 : -161)
  return Math.round((bmr * activity + aim * 400) / 10) * 10
}

/** The planned session a workout recorded in another app counts for: the same day first, else the next open one. */
export function matchWorkout(blocks: Block[], goals: Goal[], day: string): Block | undefined {
  const ids = new Set(goals.filter(g => g.workouts && !g.archived).map(g => g.id))
  const open = blocks.filter(b => !b.done && b.goalId && ids.has(b.goalId)).sort((a, b) => a.day.localeCompare(b.day) || a.start - b.start)
  return open.find(b => b.day === day) ?? open.find(b => b.day > day) ?? open[open.length - 1]
}
