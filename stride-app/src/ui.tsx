import { useEffect, type ReactNode } from 'react'
import { listen, native } from './native.ts'

export function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    addEventListener('keydown', onKey)
    return () => removeEventListener('keydown', onKey)
  }, [onClose])
  return (
    <div className="backdrop" onClick={onClose}>
      <div className="sheet" role="dialog" aria-modal="true" aria-label={title} onClick={e => e.stopPropagation()}>
        <header>
          <h2>{title}</h2>
          <button className="ghost" onClick={onClose} aria-label="Close">✕</button>
        </header>
        {children}
      </div>
    </div>
  )
}

export function Seg<T extends string>({ value, options, onChange, label }: { value: T; options: readonly (T | [T, string])[]; onChange: (v: T) => void; label: string }) {
  return (
    <div className="seg" role="group" aria-label={label}>
      {options.map(o => {
        const [v, text] = Array.isArray(o) ? o : [o, o]
        return <button key={v} aria-pressed={v === value} onClick={() => onChange(v)}>{text}</button>
      })}
    </div>
  )
}

export function Bar({ value, max, over }: { value: number; max: number; over?: boolean }) {
  const pct = max > 0 ? Math.min(100, (100 * value) / max) : 0
  return <div className={`bar${over && value > max ? ' over' : ''}`} role="progressbar" aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100}><i style={{ width: `${pct}%` }} /></div>
}

export function Ring({ value, max, size = 64, children }: { value: number; max: number; size?: number; children?: ReactNode }) {
  const r = size / 2 - 5
  const c = 2 * Math.PI * r
  const pct = max > 0 ? Math.min(1, value / max) : 0
  return (
    <div className="ring" style={{ width: size, height: size }}>
      <svg width={size} height={size} aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={r} className="track" />
        <circle cx={size / 2} cy={size / 2} r={r} className="fill" strokeDasharray={c} strokeDashoffset={c * (1 - pct)} transform={`rotate(-90 ${size / 2} ${size / 2})`} />
      </svg>
      <div className="ring-in">{children}</div>
    </div>
  )
}

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return <label className="field"><span>{label}</span>{children}</label>
}

export function Num({ label, value, onChange, step, min = 0 }: { label: string; value: number; onChange: (n: number) => void; step?: number; min?: number }) {
  return (
    <Field label={label}>
      <input type="number" inputMode="decimal" min={min} step={step} value={Number.isFinite(value) && value !== 0 ? value : ''} placeholder="0"
        onChange={e => onChange(Math.max(min, Number(e.target.value) || 0))} />
    </Field>
  )
}

export const toHM = (m: number) => `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`
export const fromHM = (v: string) => { const [h, m] = v.split(':').map(Number); return (h || 0) * 60 + (m || 0) }
export function Time({ label, value, onChange }: { label: string; value: number; onChange: (m: number) => void }) {
  return <Field label={label}><input type="time" value={toHM(value)} onChange={e => e.target.value && onChange(fromHM(e.target.value))} /></Field>
}

/** One of the illustrated icons in public/icons; decorative, so hidden from screen readers. */
export const Ico = ({ name, size = 28 }: { name: string; size?: number }) => <img className="ico" src={`./icons/${name}.webp`} width={size} height={size} alt="" />

export const lookSrc = (o: { top: string; head: string; eyes: string } = { top: 'base', head: '', eyes: '' }) => `./looks/${o.top}-${o.head || 'none'}-${o.eyes || 'none'}.webp`

/** Dictation button, shown only inside the Android app. */
export function Mic({ onText }: { onText: (text: string) => void }) {
  if (!native) return null
  return <button type="button" className="mic" aria-label="Dictate" onClick={async () => { const t = await listen(); if (t) onText(t) }}>🎤</button>
}
