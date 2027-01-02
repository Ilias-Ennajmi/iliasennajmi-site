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
export type Timer = { end: number; minutes: number; goalId?: string; blockId?: string; paused?: number } // paused: milliseconds left while paused
export type Outfit = { top: string; head: string; eyes: string }

export type State = {
  v: 1
  onboarded: boolean
  profile: Profile
  goals: Goal[]
  blocks: Block[]
  energy: Record<string, Energy>
  sessions: Session[]
  points: number
  outfit: Outfit
  looks: string[] // ids of the wardrobe items owned
  room: string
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
  rev: number // time of the last change, decides which copy wins when syncing
  syncCode?: string
  lock?: boolean
  calendar?: boolean
  dnd?: boolean
  health?: boolean
  hcSeen: string[] // workouts from Health Connect already counted
}

export const CATS = ['Food', 'Transport', 'Shopping', 'Bills', 'Fun', 'Other']
export const MEALS = ['Breakfast', 'Lunch', 'Dinner', 'Snack']
// One picture exists for every combination of top, headwear and eyewear (public/looks/<top>-<head>-<eyes>.webp).
export const ITEMS: { id: string; slot: keyof Outfit; name: string; cost?: number }[] = [
  { id: 'base', slot: 'top', name: 'Everyday', cost: 0 },
  { id: 'sport', slot: 'top', name: 'Training', cost: 1400 },
  { id: 'shell', slot: 'top', name: 'Shell', cost: 2800 },
  { id: 'coat', slot: 'top', name: 'Overcoat' },
  { id: 'suit', slot: 'top', name: 'Tailored' },
  { id: 'beanie', slot: 'head', name: 'Beanie', cost: 300 },
  { id: 'cap', slot: 'head', name: 'Cap', cost: 900 },
  { id: 'shades', slot: 'eyes', name: 'Shades', cost: 600 },
]
/** Items without a price are earned. */
export const EARN: Record<string, { how: string; ok: (s: State) => boolean }> = {
  coat: { how: '7-day streak', ok: s => currentStreak(s) >= 7 },
  suit: { how: 'Finish a goal', ok: s => s.goals.some(g => s.blocks.filter(b => b.goalId === g.id && b.done).length >= g.perWeek * g.weeks) },
}
export const ROOMS = [
  { id: 'studio', name: 'Studio', level: 1 },
  { id: 'loft', name: 'Loft', level: 3 },
  { id: 'rooftop', name: 'Rooftop', level: 6 },
  { id: 'library', name: 'Library', level: 10 },
]
export const ACCENTS = ['#c8e35b', '#f5a04a', '#7cc4f5', '#f58fb0', '#e5d3a4']
export const GOAL_COLORS = ['#c8e35b', '#f5a04a', '#7cc4f5', '#f58fb0', '#b69cf5', '#5fd3b0']
export const POINTS_PER_MIN = 4 // 120 for a 30 minute session
export const REPAIR_COST = 200

const KEY = 'stride.v1'
const blank = (): State => ({
  v: 1, onboarded: false,
  profile: { name: '', weekType: '9-5', workStart: 540, workEnd: 1020, shifts: ['early', 'early', 'late', 'late', 'off', 'off', 'night'], wake: 420, sleep: 1380, buffer: 30 },
  goals: [], blocks: [], energy: {}, sessions: [], points: 0, outfit: { top: 'base', head: '', eyes: '' }, looks: ['base'], room: 'studio', repaired: [],
  tx: [], pots: [], bills: [], budgets: {}, currency: '€',
  food: [], kcalTarget: 2200, water: {}, weight: [], meals: {}, shopping: [], letters: [],
  theme: 'dark', accent: ACCENTS[0], bucket: [], shutdown: {}, rev: 0, hcSeen: [],
})

/** Fills a saved state up to the current shape; version 1 saves had one whole-picture `look`. */
function hydrate(data: Partial<State> & { look?: string }): State {
  const s = { ...blank(), ...data }
  if (!data.outfit && data.look) {
    const slot = ITEMS.find(i => i.id === data.look)?.slot
    if (slot) s.outfit = { ...s.outfit, [slot]: data.look }
  }
  return s
}

function load(): State {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) return hydrate(JSON.parse(raw))
  } catch { /* unreadable data falls through to a fresh start; the raw value is left in place */ }
  return blank()
}

let state = load()
const subs = new Set<() => void>()

// shortcut: everything is one JSON value in localStorage (about 5 MB), move to IndexedDB if years of food logs outgrow it
export function update(fn: (s: State) => void) {
  const next = structuredClone(state)
  fn(next)
  next.rev = Date.now()
  put(next)
}
function put(next: State) {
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
function parse(json: string): State {
  const data = JSON.parse(json)
  if (data?.v !== 1 || !Array.isArray(data.blocks) || !Array.isArray(data.goals)) throw new Error('This is not a Stride backup file.')
  return hydrate(data)
}
export function restore(json: string) {
  const data = parse(json)
  update(s => Object.assign(s, data, { syncCode: s.syncCode }))
}
/** Takes over the copy from the online backup as it is, keeping its own change time. */
export function adopt(json: string, syncCode: string) {
  put({ ...parse(json), syncCode })
}

/** How the avatar carries himself: worn out after three idle days, sharp on a streak. */
export function mood(s: State): 'tired' | 'sharp' | '' {
  const active = activeDays(s)
  if (active.size === 0) return ''
  if ([0, 1, 2].every(i => !active.has(addDays(today(), -i)))) return 'tired'
  return currentStreak(s) >= 3 ? 'sharp' : ''
}
export const moneyCsv = (s: State) =>
  ['date,type,category,amount,note', ...s.tx.map(t => [t.day, t.type, t.cat, t.amount, `"${t.note.replaceAll('"', '""')}"`].join(','))].join('\n')
export function resetAll() {
  localStorage.removeItem(KEY)
  localStorage.removeItem('stride.account')
  state = blank()
  subs.forEach(f => f())
}
