// Everything that only exists inside the Android app. In a browser each call quietly does nothing.
import { Capacitor, registerPlugin } from '@capacitor/core'
import { NativeBiometric } from '@capgo/capacitor-native-biometric'
import { CapacitorCalendar } from '@ebarooni/capacitor-calendar'
import { SpeechRecognition } from '@capacitor-community/speech-recognition'
import { Health } from '@capgo/capacitor-health'
import { ymd, type Block } from './plan.ts'

export const native = Capacitor.isNativePlatform()
// Implemented in android/.../StridePlugin.java
const Stride = registerPlugin<{ dnd(o: { on: boolean; ask?: boolean }): Promise<{ granted: boolean }>; widget(o: { title: string; text: string }): Promise<void> }>('Stride')

/** Do Not Disturb on or off; `ask` opens the Android permission screen when access is missing. */
export const dnd = (on: boolean, ask = false) => (native ? Stride.dnd({ on, ask }).catch(() => ({ granted: false })) : Promise.resolve({ granted: false }))
export const widget = (title: string, text: string) => { if (native) Stride.widget({ title, text }).catch(() => {}) }

export const canLock = async () => native && (await NativeBiometric.isAvailable({ useFallback: true }).catch(() => ({ isAvailable: false }))).isAvailable
/** Fingerprint or face, falling back to the phone's PIN so a failed sensor never locks the owner out. */
export async function unlock() {
  try { await NativeBiometric.verifyIdentity({ title: 'Unlock Stride', reason: 'Confirm it is you', useFallback: true }); return true } catch { return false }
}

/** Timed events of the next two weeks from the phone's calendars, as busy blocks. Null when access is refused. */
export async function calendarBlocks(): Promise<Block[] | null> {
  if (!native) return null
  try {
    if ((await CapacitorCalendar.requestReadOnlyCalendarAccess()).result !== 'granted') return null
    const from = new Date().setHours(0, 0, 0, 0)
    const { result } = await CapacitorCalendar.listEventsInRange({ from, to: from + 14 * 86_400_000 })
    return toBlocks(result, from)
  } catch { return null }
}
export function toBlocks(events: { id: string; title?: string | null; startDate?: number | null; endDate?: number | null; isAllDay?: boolean | null }[], from: number): Block[] {
  return events.filter(e => !e.isAllDay && e.startDate && e.startDate >= from).map(e => {
    const start = new Date(e.startDate!)
    const mins = start.getHours() * 60 + start.getMinutes()
    // An event that runs past midnight is cut at the end of its first day.
    const len = Math.max(15, Math.min(1440 - mins, Math.round(((e.endDate ?? e.startDate!) - e.startDate!) / 60_000)))
    return { id: `cal-${e.id}-${e.startDate}`, day: ymd(start), start: mins, len, title: e.title || 'Calendar event', kind: 'busy' as const }
  })
}

export async function listen(): Promise<string> {
  try {
    if ((await SpeechRecognition.requestPermissions()).speechRecognition !== 'granted') return ''
    return (await SpeechRecognition.start({ maxResults: 1, popup: true, partialResults: false, prompt: 'Say it' })).matches?.[0] ?? ''
  } catch { return '' }
}

/** The last week's workouts and weigh-ins that other apps (JEFIT, Strava, a watch) wrote to Health Connect. Null when unavailable or refused. */
export async function healthData() {
  if (!native) return null
  try {
    if (!(await Health.isAvailable()).available) return null
    const ok = (await Health.requestAuthorization({ read: ['workouts', 'weight'] })).readAuthorized
    const startDate = new Date(Date.now() - 7 * 86_400_000).toISOString()
    const workouts = ok.includes('workouts') ? (await Health.queryWorkouts({ startDate, limit: 50 })).workouts : []
    const weights = ok.includes('weight') ? (await Health.readSamples({ dataType: 'weight', startDate, limit: 20 })).samples : []
    return {
      workouts: workouts.map(w => ({ id: w.platformId ?? w.startDate, day: ymd(new Date(w.startDate)), minutes: Math.round(w.duration / 60), what: `${w.workoutType}${w.sourceName ? ` · ${w.sourceName}` : ''}` })),
      weights: weights.filter(x => x.unit === 'kilogram').map(x => ({ day: ymd(new Date(x.startDate)), kg: Math.round(x.value * 10) / 10 })),
    }
  } catch { return null }
}
