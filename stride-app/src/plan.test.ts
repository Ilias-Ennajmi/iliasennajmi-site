import { test } from 'node:test'
import assert from 'node:assert/strict'
import { applyEnergy, buildWeek, busyFor, calorieTarget, dayScore, streak, type Block, type Goal, type Profile } from './plan.ts'

const p: Profile = { name: '', weekType: '9-5', workStart: 540, workEnd: 1020, shifts: ['early', 'early', 'late', 'off', 'night', 'off', 'off'], wake: 420, sleep: 1380, buffer: 30 }
const goal = (id: string, perWeek: number, minutes: number, priority = 1): Goal =>
  ({ id, name: id, category: 'Other', why: '', perWeek, minutes, weeks: 12, priority, created: '2027-01-04', stages: [] })
const MON = '2027-01-04'
const overlapsWork = (b: Block, prof = p) => busyFor(prof, b.day).some(([s, e]) => s < b.start + b.len && b.start < e)

test('plans every session on separate days, outside work', () => {
  const { blocks, unplaced } = buildWeek(p, [goal('Spanish', 3, 30), goal('Gym', 4, 60, 2)], [], MON, MON, 0)
  assert.equal(unplaced.length, 0)
  for (const [id, n] of [['Spanish', 3], ['Gym', 4]] as const) {
    const mine = blocks.filter(b => b.goalId === id)
    assert.equal(mine.length, n)
    assert.equal(new Set(mine.map(b => b.day)).size, n)
  }
  assert.ok(blocks.every(b => !overlapsWork(b)))
  for (const a of blocks) for (const b of blocks) if (a !== b && a.day === b.day) assert.ok(a.start + a.len <= b.start || b.start + b.len <= a.start)
})

test('something came up moves only the session it hits', () => {
  const first = buildWeek(p, [goal('Gym', 3, 60)], [], MON, MON, 0).blocks
  const hit = first[0]
  const busy: Block = { id: 'x', day: hit.day, start: hit.start, len: 120, title: 'Dentist', kind: 'busy' }
  const { blocks, changes } = buildWeek(p, [goal('Gym', 3, 60)], [...first, busy], MON, MON, 0)
  assert.equal(blocks.filter(b => b.goalId === 'Gym').length, 3)
  assert.equal(changes.length, 1)
  assert.match(changes[0], /^Gym: .+ → .+$/)
  for (const keep of first.slice(1)) assert.ok(blocks.some(b => b.id === keep.id))
})

test('missed sessions are caught up later in the week, done ones stay', () => {
  const first = buildWeek(p, [goal('Gym', 3, 60)], [], MON, MON, 0).blocks
  first[0].done = true
  const wed = '2027-01-06'
  const { blocks } = buildWeek(p, [goal('Gym', 3, 60)], first, MON, wed, 0)
  const gym = blocks.filter(b => b.goalId === 'Gym')
  assert.equal(gym.length, 3)
  assert.ok(gym.filter(b => !b.done).every(b => b.day >= wed))
})

test('shift weeks avoid the shift and the morning after a night', () => {
  const shifts: Profile = { ...p, weekType: 'shifts' }
  const { blocks } = buildWeek(shifts, [goal('Gym', 5, 60)], [], MON, MON, 0)
  assert.equal(blocks.length, 5)
  assert.ok(blocks.every(b => !overlapsWork(b, shifts)))
})

test('low energy shortens sessions and defers tasks, and ok restores both', () => {
  const blocks: Block[] = [
    { id: 'a', day: MON, start: 1080, len: 30, title: 'Spanish', kind: 'goal', goalId: 'Spanish' },
    { id: 'b', day: MON, start: 1140, len: 20, title: 'Laundry', kind: 'task' },
  ]
  const low = applyEnergy(p, blocks, MON, 'low')
  assert.equal(low.blocks.find(b => b.id === 'a')!.len, 10)
  assert.equal(low.blocks.find(b => b.id === 'b')!.day, '2027-01-05')
  assert.equal(low.notes.length, 2)
  const great = applyEnergy(p, low.blocks, MON, 'great')
  assert.equal(great.blocks.find(b => b.id === 'a')!.len, 30)
  assert.equal(great.blocks.find(b => b.id === 'b')!.day, MON)
  assert.equal(great.blocks.filter(b => b.bonus).length, 1)
  assert.deepEqual(applyEnergy(p, great.blocks, MON, 'ok').blocks.map(b => b.id).sort(), ['a', 'b'])
})

test('score, streak and calorie target', () => {
  const blocks: Block[] = [
    { id: 'a', day: MON, start: 600, len: 30, title: 'A', kind: 'goal', done: true },
    { id: 'b', day: MON, start: 700, len: 90, title: 'B', kind: 'task' },
  ]
  assert.equal(dayScore(blocks, MON), 25)
  assert.equal(streak(new Set(['2027-01-02', '2027-01-03']), MON), 2)
  assert.equal(streak(new Set(['2027-01-02']), MON), 0)
  assert.equal(calorieTarget('m', 30, 180, 80, 1.2, 0), 2140)
})

import { capacity, goalProgress } from './plan.ts'
import { insights } from './insights.ts'

test('learned time, easier swap, one-week shifts, capacity and pace', () => {
  const done = ['2026-12-21', '2026-12-22', '2026-12-23'].map((day, i): Block => ({ id: `d${i}`, day, start: 390 + 30 * i, len: 30, title: 'Run', kind: 'goal', goalId: 'Run', done: true }))
  const early: Profile = { ...p, wake: 360 }
  const { blocks } = buildWeek(early, [goal('Run', 2, 30)], done, MON, MON, 0)
  assert.ok(blocks.filter(b => !b.done).every(b => b.start === 420), 'new sessions follow the usual morning time')

  const g = { ...goal('Spanish', 3, 30), easy: 'Spanish podcast' }
  const one: Block[] = [{ id: 'a', day: MON, start: 1080, len: 30, title: 'Spanish', kind: 'goal', goalId: 'Spanish' }]
  const low = applyEnergy(p, one, MON, 'low', [g])
  assert.equal(low.blocks[0].title, 'Spanish podcast')
  assert.equal(applyEnergy(p, low.blocks, MON, 'ok', [g]).blocks[0].title, 'Spanish')

  const shifts: Profile = { ...p, weekType: 'shifts', shiftWeeks: { [MON]: ['off', 'off', 'off', 'off', 'off', 'off', 'off'] } }
  assert.deepEqual(busyFor(shifts, MON), [])
  assert.equal(busyFor(shifts, '2027-01-11').length, 1)

  assert.equal(capacity(p, [goal('Gym', 3, 60)], [], MON, MON, 0).over, false)
  assert.equal(capacity(p, [goal('Everything', 14, 600)], [], MON, MON, 0).over, true)
  // Two weeks in, 2 of 36 sessions done: one a week, so far later than the 10 weeks left.
  const slow = goalProgress(goal('Spanish', 3, 30), one.map(b => ({ ...b, done: true })).concat({ ...one[0], id: 'b', done: true }), '2027-01-18')
  assert.ok(slow.lateWeeks! > 10)
})

test('insights need enough data and then report the gap', () => {
  assert.deepEqual(insights({ blocks: [], energy: {}, tx: [], food: [] }, MON), [])
  const blocks: Block[] = []
  for (let i = 0; i < 6; i++) {
    const day = `2026-12-${14 + i}`
    blocks.push({ id: `m${i}`, day, start: 420, len: 30, title: 'A', kind: 'goal', goalId: 'A', done: true })
    blocks.push({ id: `e${i}`, day, start: 1200, len: 30, title: 'A', kind: 'goal', goalId: 'A', done: i === 0 })
  }
  const found = insights({ blocks, energy: {}, tx: [], food: [] }, MON)
  assert.equal(found.length, 1)
  assert.match(found[0], /100% of sessions planned before noon and 17% of those in the evening/)
})

import { matchWorkout } from './plan.ts'

test('a workout from another app ticks the linked goal, same day first', () => {
  const gym = { ...goal('Gym', 3, 60), workouts: true }
  const blocks: Block[] = [
    { id: 'a', day: '2027-01-05', start: 1080, len: 60, title: 'Gym', kind: 'goal', goalId: 'Gym' },
    { id: 'b', day: '2027-01-07', start: 1080, len: 60, title: 'Gym', kind: 'goal', goalId: 'Gym' },
    { id: 'c', day: '2027-01-07', start: 600, len: 30, title: 'Spanish', kind: 'goal', goalId: 'Spanish' },
  ]
  assert.equal(matchWorkout(blocks, [gym, goal('Spanish', 3, 30)], '2027-01-07')?.id, 'b')
  assert.equal(matchWorkout(blocks, [gym], '2027-01-06')?.id, 'b')
  assert.equal(matchWorkout(blocks, [goal('Gym', 3, 60)], '2027-01-07'), undefined)
})
