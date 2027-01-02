import { useSyncExternalStore } from 'react'
import { Capacitor } from '@capacitor/core'
import { Directory, Encoding, Filesystem } from '@capacitor/filesystem'
import { Share } from '@capacitor/share'
import { addDays, dayScore, streak, ymd, type Block, type Energy, type Goal, type Profile } from './plan.ts'

export type Tx = { id: string; day: string; amount: number; type: 'in' | 'out' | 'save'; cat: string; note: string; potId?: string }
export type Pot = { id: string; name: string; target: number; debt?: boolean; goalId?: string }
export type Bill = { id: string; name: string; amount: number; cat: string; dom: number; type: 'in' | 'out'; last?: string }
export type Food = { id: string; day: string; meal: string; name: string; kcal: number; p: number; c: number; f: number }
export type Session = { id: string; day: string; minutes: number; goalId?: string; note?: string }
export type Letter = { id: string; written: string; openOn: string; text: string; opened?: boolean }
export type Wish = { id: string; list: 'buy' | 'do' | 'meet' | 'go'; text: string; cost?: number; done?: boolean }
export type Timer = { end: number; minutes: number; goalId?: string; blockId?: string }

export type State = {
  v: 1
  onboarded: boolean
  profile: Profile
  goals: Goal[]
  blocks: Block[]
  energy: Record<string, Energy>
  sessions: Session[]
  points: number
  look: string
  looks: string[]
  repaired: string[]
  timer?: Timer
  tx: Tx[]
  pots: Pot[]
  bills: Bill[]
  budgets: Record<string, number>
  currency: string
  food: Food[]
  kcalTarget: number
  water: Record<string, number>
  weight: { day: string; kg: number }[]
  meals: Record<string, string[]>
  shopping: { id: string; text: string; done?: boolean }[]
  letters: Letter[]
  theme: 'dark' | 'light' | 'auto'
  accent: string
  bucket: Wish[]
  shutdown: Record<string, string> // the note written when closing each day
}

export const CATS = ['Food', 'Transport', 'Shopping', 'Bills', 'Fun', 'Other']
export const MEALS = ['Breakfast', 'Lunch', 'Dinner', 'Snack']
export const LOOKS: { id: string; name: string; cost: number }[] = [
  { id: 'base', name: 'Everyday', cost: 0 },
  { id: 'beanie', name: 'Beanie', cost: 300 },
  { id: 'shades', name: 'Shades', cost: 600 },
  { id: 'cap', name: 'Cap', cost: 900 },
  { id: 'sport', name: 'Training', cost: 1400 },
  { id: 'coat', name: 'Overcoat', cost: 2000 },
  { id: 'shell', name: 'Shell', cost: 2800 },
  { id: 'suit', name: 'Tailored', cost: 4000 },
]
export const ACCENTS = ['#c8e35b', '#f5a04a', '#7cc4f5', '#f58fb0', '#e5d3a4']
export const GOAL_COLORS = ['#c8e35b', '#f5a04a', '#7cc4f5', '#f58fb0', '#b69cf5', '#5fd3b0']
export const POINTS_PER_MIN = 4 // 120 for a 30 minute session
export const REPAIR_COST = 200

const KEY = 'stride.v1'
const blank = (): State => ({
  v: 1, onboarded: false,
  profile: { name: '', weekType: '9-5', workStart: 540, workEnd: 1020, shifts: ['early', 'early', 'late', 'late', 'off', 'off', 'night'], wake: 420, sleep: 1380, buffer: 30 },
  goals: [], blocks: [], energy: {}, sessions: [], points: 0, look: 'base', looks: ['base'], repaired: [],
  tx: [], pots: [], bills: [], budgets: {}, currency: '€',
  food: [], kcalTarget: 2200, water: {}, weight: [], meals: {}, shopping: [], letters: [],
  theme: 'dark', accent: ACCENTS[0], bucket: [], shutdown: {},
})

function load(): State {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) return { ...blank(), ...JSON.parse(raw) }
  } catch { /* unreadable data falls through to a fresh start; the raw value is left in place */ }
  return blank()
}

let state = load()
const subs = new Set<() => void>()

// shortcut: everything is one JSON value in localStorage (about 5 MB), move to IndexedDB if years of food logs outgrow it
export function update(fn: (s: State) => void) {
  const next = structuredClone(state)
  fn(next)
  state = next
  localStorage.setItem(KEY, JSON.stringify(state))
  subs.forEach(f => f())
}
export const getState = () => state
export const useStore = () => useSyncExternalStore(cb => (subs.add(cb), () => subs.delete(cb)), getState)

export const today = () => ymd(new Date())
export const nowMin = () => new Date().getHours() * 60 + new Date().getMinutes()
export const monthOf = (day: string) => day.slice(0, 7)
export const money = (n: number, cur: string) => `${n < 0 ? '−' : ''}${cur}${Math.abs(n).toLocaleString(undefined, { maximumFractionDigits: 2 })}`

export function activeDays(s: State): Set<string> {
  return new Set([...s.blocks.filter(b => b.done).map(b => b.day), ...s.sessions.map(x => x.day), ...s.repaired])
}
export const currentStreak = (s: State) => streak(activeDays(s), today())
export const level = (s: State) => Math.floor(s.sessions.reduce((n, x) => n + x.minutes, 0) / 120) + 1
export const potSaved = (s: State, id: string) => s.tx.filter(t => t.potId === id).reduce((n, t) => n + t.amount, 0)

/** Adds this month's recurring entries once their day of the month has come. */
export function postBills(s: State, day: string) {
  const month = monthOf(day)
  for (const b of s.bills) {
    if (b.last === month || Number(day.slice(8)) < b.dom) continue
    s.tx.push({ id: `${b.id}-${month}`, day: `${month}-${String(b.dom).padStart(2, '0')}`, amount: b.amount, type: b.type, cat: b.cat, note: b.name })
    b.last = month
  }
}

export function monthMoney(s: State, day: string) {
  const month = monthOf(day)
  const tx = s.tx.filter(t => monthOf(t.day) === month)
  const sum = (type: Tx['type']) => tx.filter(t => t.type === type).reduce((n, t) => n + t.amount, 0)
  const due = s.bills.filter(b => b.type === 'out' && b.last !== month).reduce((n, b) => n + b.amount, 0)
  const daysInMonth = new Date(Number(day.slice(0, 4)), Number(day.slice(5, 7)), 0).getDate()
  const daysLeft = daysInMonth - Number(day.slice(8)) + 1
  const left = sum('in') - sum('out') - sum('save') - due
  return { tx, in: sum('in'), out: sum('out'), save: sum('save'), due, left, perDay: left / daysLeft, daysLeft }
}

export function dayFood(s: State, day: string) {
  const items = s.food.filter(f => f.day === day)
  const sum = (k: 'kcal' | 'p' | 'c' | 'f') => Math.round(items.reduce((n, f) => n + f[k], 0))
  return { items, kcal: sum('kcal'), p: sum('p'), c: sum('c'), f: sum('f') }
}

export function recap(s: State, from: string, to: string) {
  const inRange = (d: string) => d >= from && d <= to
  const blocks = s.blocks.filter(b => inRange(b.day) && b.kind !== 'busy')
  const days: string[] = []
  for (let d = from; d <= to && d <= today(); d = addDays(d, 1)) days.push(d)
  const scored = days.filter(d => blocks.some(b => b.day === d))
  const foodDays = days.filter(d => s.food.some(f => f.day === d))
  const weights = s.weight.filter(w => inRange(w.day)).sort((a, b) => a.day.localeCompare(b.day))
  const tx = s.tx.filter(t => inRange(t.day))
  const sum = (type: Tx['type']) => tx.filter(t => t.type === type).reduce((n, t) => n + t.amount, 0)
  const active = activeDays(s)
  return {
    focusMin: s.sessions.filter(x => inRange(x.day)).reduce((n, x) => n + x.minutes, 0),
    done: blocks.filter(b => b.done).length,
    planned: blocks.length,
    score: scored.length ? Math.round(scored.reduce((n, d) => n + dayScore(s.blocks, d), 0) / scored.length) : 0,
    activeDays: days.filter(d => active.has(d)).length,
    days: days.length,
    spent: sum('out'), saved: sum('save'), earned: sum('in'),
    kcal: foodDays.length ? Math.round(foodDays.reduce((n, d) => n + dayFood(s, d).kcal, 0) / foodDays.length) : 0,
    weightChange: weights.length > 1 ? Math.round((weights[weights.length - 1].kg - weights[0].kg) * 10) / 10 : null,
  }
}

/** Saves a file: the Android share sheet inside the app, a normal download in a browser. */
export async function exportFile(name: string, text: string, type: string) {
  if (Capacitor.isNativePlatform()) {
    const { uri } = await Filesystem.writeFile({ path: name, data: text, directory: Directory.Cache, encoding: Encoding.UTF8 })
    await Share.share({ title: name, url: uri })
    return
  }
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([text], { type }))
  a.download = name
  a.click()
  URL.revokeObjectURL(a.href)
}

export const backupJson = () => JSON.stringify(state, null, 1)
export function restore(json: string) {
  const data = JSON.parse(json)
  if (data?.v !== 1 || !Array.isArray(data.blocks) || !Array.isArray(data.goals)) throw new Error('This is not a Stride backup file.')
  update(s => Object.assign(s, blank(), data))
}
export const moneyCsv = (s: State) =>
  ['date,type,category,amount,note', ...s.tx.map(t => [t.day, t.type, t.cat, t.amount, `"${t.note.replaceAll('"', '""')}"`].join(','))].join('\n')
export function resetAll() {
  localStorage.removeItem(KEY)
  state = blank()
  subs.forEach(f => f())
}
