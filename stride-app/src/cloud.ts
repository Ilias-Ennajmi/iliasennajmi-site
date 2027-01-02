// Online backup and update check, both through the user's own Supabase project.
// The copy is encrypted on the device with a key made from the email and password; the server only sees a hash of that key.
import { adopt, backupJson, getState, update } from './store.ts'

const URL = import.meta.env.VITE_SUPABASE_URL as string | undefined
const KEY = import.meta.env.VITE_SUPABASE_KEY as string | undefined
export const cloudReady = !!URL && !!KEY
export const VERSION: string = __VERSION__

async function rpc<T>(fn: string, body: object): Promise<T> {
  const r = await fetch(`${URL}/rest/v1/rpc/${fn}`, { method: 'POST', headers: { apikey: KEY!, Authorization: `Bearer ${KEY}`, 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
  if (!r.ok) throw new Error(`Online backup answered ${r.status}`)
  return r.json()
}

const bytes = (text: string) => new TextEncoder().encode(text)
const digest = async (text: string) => new Uint8Array(await crypto.subtle.digest('SHA-256', bytes(text)))
const hex = (b: Uint8Array) => Array.from(b, x => x.toString(16).padStart(2, '0')).join('')
const toB64 = (b: Uint8Array) => { let s = ''; for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode(...b.subarray(i, i + 0x8000)); return btoa(s) }
const fromB64 = (s: string) => Uint8Array.from(atob(s), c => c.charCodeAt(0))
const idOf = async (code: string) => hex(await digest(`stride-id:${code}`))
const keyOf = async (code: string) => crypto.subtle.importKey('raw', await digest(`stride-key:${code}`), 'AES-GCM', false, ['encrypt', 'decrypt'])

export async function seal(code: string, text: string) {
  const iv = crypto.getRandomValues(new Uint8Array(12))
  return `${toB64(iv)}.${toB64(new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await keyOf(code), bytes(text))))}`
}
export async function open(code: string, data: string) {
  const [iv, body] = data.split('.')
  return new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: fromB64(iv) }, await keyOf(code), fromB64(body)))
}

/** The secret every device of one account shares. Slow on purpose, so a stolen copy cannot be guessed quickly. */
export async function secretOf(email: string, password: string) {
  const base = await crypto.subtle.importKey('raw', bytes(password), 'PBKDF2', false, ['deriveBits'])
  return hex(new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: bytes(`stride:${email.trim().toLowerCase()}`), iterations: 310_000 }, base, 256)))
}
export const accountEmail = () => localStorage.getItem('stride.account') ?? ''

/** Newest copy wins: pulls when the online copy is newer, pushes when this phone is. */
export async function sync(): Promise<'pulled' | 'pushed' | 'same' | 'off'> {
  const s = getState()
  if (!cloudReady || !s.syncCode) return 'off'
  const [remote] = await rpc<{ rev: number; data: string }[]>('stride_pull', { p_id: await idOf(s.syncCode) })
  if (remote && remote.rev > s.rev) { adopt(await open(s.syncCode, remote.data), s.syncCode); return 'pulled' }
  if (remote && remote.rev === s.rev) return 'same'
  await rpc('stride_push', { p_id: await idOf(s.syncCode), p_rev: s.rev, p_data: await seal(s.syncCode, backupJson()) })
  return 'pushed'
}

/** Signs this device in. A new device takes the online copy; a device with data keeps whichever copy is newer. */
export async function signIn(email: string, password: string, mustExist: boolean) {
  if (!/^\S+@\S+\.\S+$/.test(email.trim())) throw new Error('Enter your email address.')
  if (password.length < 8) throw new Error('Use a password of at least 8 characters.')
  const code = await secretOf(email, password)
  const [remote] = await rpc<{ rev: number; data: string }[]>('stride_pull', { p_id: await idOf(code) })
  if (mustExist && !remote) throw new Error('No account found with that email and password.')
  localStorage.setItem('stride.account', email.trim().toLowerCase())
  if (mustExist) adopt(await open(code, remote.data), code)
  else { update(s => { s.syncCode = code }); await sync() }
}
export const leave = () => { localStorage.removeItem('stride.account'); update(s => { s.syncCode = undefined }) }

const newer = (a: string, b: string) => a.localeCompare(b, undefined, { numeric: true }) > 0
export async function latest(): Promise<{ version: string; url: string } | null> {
  if (!cloudReady) return null
  const [r] = await rpc<{ version: string; url: string }[]>('stride_latest', {})
  return r && newer(r.version, VERSION) ? r : null
}
