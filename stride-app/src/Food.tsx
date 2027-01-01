import { useEffect, useRef, useState } from 'react'
import { addDays, calorieTarget, toDate, uid } from './plan.ts'
import { MEALS, dayFood, today, update, useStore, type Food as Entry } from './store.ts'
import { Bar, Field, Num, Ring, Seg, Sheet } from './ui.tsx'

type Product = { name: string; kcal: number; p: number; c: number; f: number } // per 100 g

// Open Food Facts returns values per 100 g; anything missing counts as 0.
function toProduct(x: any): Product | null {
  const n = x?.nutriments ?? {}
  const name = [x?.product_name, Array.isArray(x?.brands) ? x.brands[0]?.replace(/^\w\w:/, '') : x?.brands?.split(',')[0]].filter(Boolean).join(' · ')
  const kcal = Number(n['energy-kcal_100g'])
  if (!name || !Number.isFinite(kcal)) return null
  return { name, kcal, p: Number(n.proteins_100g) || 0, c: Number(n.carbohydrates_100g) || 0, f: Number(n.fat_100g) || 0 }
}
const FIELDS = 'product_name,brands,nutriments,code'
async function search(q: string): Promise<Product[]> {
  const r = await fetch(`https://search.openfoodfacts.org/search?q=${encodeURIComponent(q)}&page_size=15&fields=${FIELDS}`)
  if (!r.ok) throw new Error(`Food search failed (${r.status})`)
  return ((await r.json()).hits ?? []).map(toProduct).filter(Boolean)
}
async function byBarcode(code: string): Promise<Product | null> {
  const r = await fetch(`https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(code)}.json?fields=${FIELDS}`)
  if (!r.ok && r.status !== 404) throw new Error(`Barcode lookup failed (${r.status})`)
  return toProduct((await r.json()).product)
}

function Scanner({ onCode }: { onCode: (code: string) => void }) {
  const video = useRef<HTMLVideoElement>(null)
  const [error, setError] = useState('')
  useEffect(() => {
    const Detector = (window as any).BarcodeDetector
    if (!Detector) { setError('This device cannot scan in the app. Type the number under the barcode instead.'); return }
    let stream: MediaStream | undefined, timer = 0, stopped = false
    navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } }).then(st => {
      stream = st
      if (stopped) return st.getTracks().forEach(t => t.stop())
      const v = video.current!
      v.srcObject = st
      v.play()
      const detector = new Detector({ formats: ['ean_13', 'ean_8', 'upc_a', 'upc_e'] })
      timer = window.setInterval(async () => {
        const found = await detector.detect(v).catch(() => [])
        if (found[0]?.rawValue) onCode(found[0].rawValue)
      }, 400)
    }).catch(() => setError('Camera access was refused. Type the number under the barcode instead.'))
    return () => { stopped = true; clearInterval(timer); stream?.getTracks().forEach(t => t.stop()) }
  }, [onCode])
  return error ? <p className="warn">{error}</p> : <video ref={video} className="scanner" muted playsInline />
}

function AddSheet({ day, onClose }: { day: string; onClose: () => void }) {
  const s = useStore()
  const hour = new Date().getHours()
  const [meal, setMeal] = useState(hour < 11 ? 'Breakfast' : hour < 15 ? 'Lunch' : hour < 21 ? 'Dinner' : 'Snack')
  const [mode, setMode] = useState<'search' | 'barcode' | 'manual'>('search')
  const [q, setQ] = useState('')
  const [code, setCode] = useState('')
  const [scan, setScan] = useState(false)
  const [results, setResults] = useState<Product[] | null>(null)
  const [picked, setPicked] = useState<Product | null>(null)
  const [grams, setGrams] = useState(100)
  const [manual, setManual] = useState<Product>({ name: '', kcal: 0, p: 0, c: 0, f: 0 })
  const [status, setStatus] = useState('')

  const run = async (fn: () => Promise<void>) => {
    setStatus('Looking…')
    try { await fn(); setStatus('') } catch (e) { setStatus(navigator.onLine ? (e as Error).message : 'You are offline. Add it by hand instead.') }
  }
  const lookup = (c: string) => run(async () => {
    setScan(false)
    setCode(c)
    const p = await byBarcode(c)
    if (p) setPicked(p)
    else setStatus('That barcode is not in the database. Add it by hand instead.')
  })
  const add = (e: Omit<Entry, 'id' | 'day' | 'meal'>) => { update(st => { st.food.push({ id: uid(), day, meal, ...e }) }); onClose() }
  // The last few distinct things eaten, for one-tap logging.
  const recent = [...new Map(s.food.slice().reverse().map(f => [f.name, f])).values()].slice(0, 6)
  const k = grams / 100

  return (
    <Sheet title="Log food" onClose={onClose}>
      <Seg label="Meal" value={meal} options={MEALS} onChange={setMeal} />
      {picked ? (
        <>
          <p><b>{picked.name}</b><br /><span className="muted">{Math.round(picked.kcal)} kcal per 100 g</span></p>
          <Num label="Grams" value={grams} min={1} onChange={setGrams} />
          <p className="muted">{Math.round(picked.kcal * k)} kcal · {Math.round(picked.p * k)} g protein · {Math.round(picked.c * k)} g carbs · {Math.round(picked.f * k)} g fat</p>
          <div className="row">
            <button onClick={() => setPicked(null)}>Back</button>
            <button className="primary" onClick={() => add({ name: `${picked.name} (${grams} g)`, kcal: picked.kcal * k, p: picked.p * k, c: picked.c * k, f: picked.f * k })}>Add</button>
          </div>
        </>
      ) : (
        <>
          <Seg label="How" value={mode} options={[['search', 'Search'], ['barcode', 'Barcode'], ['manual', 'By hand']]} onChange={m => { setMode(m); setStatus(''); setScan(false) }} />
          {mode === 'search' && (
            <>
              <form className="row" onSubmit={e => { e.preventDefault(); if (q.trim()) run(async () => setResults(await search(q.trim()))) }}>
                <input aria-label="Search food" autoFocus value={q} onChange={e => setQ(e.target.value)} placeholder="Greek yoghurt" />
                <button>Search</button>
              </form>
              <ul className="plain pick">
                {results?.map((p, i) => <li key={i}><button onClick={() => setPicked(p)}><b>{p.name}</b><span className="muted">{Math.round(p.kcal)} kcal / 100 g</span></button></li>)}
                {results?.length === 0 && <li className="muted">No match. Try fewer words, or add it by hand.</li>}
              </ul>
              {!results && !q && recent.length > 0 && (
                <>
                  <h3>Recent</h3>
                  <ul className="plain pick">
                    {recent.map(f => <li key={f.id}><button onClick={() => add({ name: f.name, kcal: f.kcal, p: f.p, c: f.c, f: f.f })}><b>{f.name}</b><span className="muted">{Math.round(f.kcal)} kcal</span></button></li>)}
                  </ul>
                </>
              )}
            </>
          )}
          {mode === 'barcode' && (
            <>
              {scan ? <Scanner onCode={lookup} /> : <button onClick={() => setScan(true)}>Scan with the camera</button>}
              <form className="row" onSubmit={e => { e.preventDefault(); if (/^\d{8,14}$/.test(code)) lookup(code); else setStatus('A barcode has 8 to 14 digits.') }}>
                <input aria-label="Barcode number" inputMode="numeric" value={code} onChange={e => setCode(e.target.value.replace(/\D/g, ''))} placeholder="Number under the barcode" />
                <button>Look up</button>
              </form>
            </>
          )}
          {mode === 'manual' && (
            <>
              <Field label="Name"><input autoFocus value={manual.name} onChange={e => setManual({ ...manual, name: e.target.value })} placeholder="Chicken and rice" /></Field>
              <div className="row">
                <Num label="kcal" value={manual.kcal} onChange={kcal => setManual({ ...manual, kcal })} />
                <Num label="Protein g" value={manual.p} onChange={p => setManual({ ...manual, p })} />
              </div>
              <div className="row">
                <Num label="Carbs g" value={manual.c} onChange={c => setManual({ ...manual, c })} />
                <Num label="Fat g" value={manual.f} onChange={f => setManual({ ...manual, f })} />
              </div>
              <button className="primary" disabled={!manual.name.trim() || manual.kcal <= 0} onClick={() => add({ ...manual, name: manual.name.trim() })}>Add</button>
            </>
          )}
          {status && <p className="warn" role="status">{status}</p>}
        </>
      )}
    </Sheet>
  )
}

function TargetSheet({ onClose }: { onClose: () => void }) {
  const s = useStore()
  const [v, setV] = useState({ sex: 'm' as 'm' | 'f', age: 30, cm: 175, kg: s.weight[s.weight.length - 1]?.kg ?? 75, activity: '1.375', aim: '0' })
  const target = calorieTarget(v.sex, v.age, v.cm, v.kg, Number(v.activity), Number(v.aim) as -1 | 0 | 1)
  return (
    <Sheet title="Calorie target" onClose={onClose}>
      <Seg label="Sex" value={v.sex} options={[['m', 'Male'], ['f', 'Female']]} onChange={sex => setV({ ...v, sex })} />
      <div className="row">
        <Num label="Age" value={v.age} min={1} onChange={age => setV({ ...v, age })} />
        <Num label="Height cm" value={v.cm} min={1} onChange={cm => setV({ ...v, cm })} />
        <Num label="Weight kg" value={v.kg} min={1} step={0.1} onChange={kg => setV({ ...v, kg })} />
      </div>
      <Field label="Activity">
        <select value={v.activity} onChange={e => setV({ ...v, activity: e.target.value })}>
          <option value="1.2">Mostly sitting</option><option value="1.375">Light, 1–3 sessions a week</option>
          <option value="1.55">Moderate, 3–5 sessions a week</option><option value="1.725">Hard, 6–7 sessions a week</option>
        </select>
      </Field>
      <Seg label="Aim" value={v.aim} options={[['-1', 'Lose'], ['0', 'Maintain'], ['1', 'Gain']]} onChange={aim => setV({ ...v, aim })} />
      <p><b className="big">{target}</b> kcal a day <span className="muted">(an estimate, not medical advice)</span></p>
      <div className="row">
        <Num label="Or set it yourself" value={s.kcalTarget} min={0} step={10} onChange={n => update(st => { st.kcalTarget = n })} />
        <button className="primary" onClick={() => { update(st => { st.kcalTarget = target }); onClose() }}>Use {target}</button>
      </div>
    </Sheet>
  )
}

export default function Food() {
  const s = useStore()
  const [day, setDay] = useState(today())
  const [sheet, setSheet] = useState<'add' | 'target' | null>(null)
  const [kg, setKg] = useState(0)
  const d = dayFood(s, day)
  const water = s.water[day] ?? 0
  const lastWeight = [...s.weight].sort((a, b) => a.day.localeCompare(b.day)).slice(-1)[0]

  return (
    <main>
      <header className="top"><h1>Food</h1><button className="primary" onClick={() => setSheet('add')}>+ Log</button></header>
      <div className="row between">
        <button className="ghost" aria-label="Previous day" onClick={() => setDay(addDays(day, -1))}>‹</button>
        <b>{day === today() ? 'Today' : toDate(day).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' })}</b>
        <button className="ghost" aria-label="Next day" disabled={day >= today()} onClick={() => setDay(addDays(day, 1))}>›</button>
      </div>

      <section className="card row">
        <Ring size={112} value={d.kcal} max={s.kcalTarget}><b className="big">{d.kcal}</b><span className="muted">kcal</span></Ring>
        <div className="grow">
          <button className="ghost left" onClick={() => setSheet('target')}>{Math.max(0, s.kcalTarget - d.kcal)} left of {s.kcalTarget} · change</button>
          {([['Protein', d.p], ['Carbs', d.c], ['Fat', d.f]] as const).map(([name, g]) => (
            <div key={name} className="row between muted"><span>{name}</span><span>{g} g</span></div>
          ))}
        </div>
      </section>

      {MEALS.map(meal => {
        const items = d.items.filter(f => f.meal === meal)
        if (!items.length) return null
        return (
          <section key={meal}>
            <h2>{meal} <span className="muted">{Math.round(items.reduce((n, f) => n + f.kcal, 0))} kcal</span></h2>
            <ul className="plain">
              {items.map(f => (
                <li key={f.id} className="row between">
                  <span><b>{f.name}</b><br /><span className="muted">{Math.round(f.p)} P · {Math.round(f.c)} C · {Math.round(f.f)} F</span></span>
                  <span className="row">{Math.round(f.kcal)}<button className="ghost" aria-label={`Delete ${f.name}`} onClick={() => update(st => { st.food = st.food.filter(x => x.id !== f.id) })}>✕</button></span>
                </li>
              ))}
            </ul>
          </section>
        )
      })}
      {d.items.length === 0 && <p className="muted empty">Nothing logged for this day.</p>}

      <h2>Water</h2>
      <section className="card">
        <div className="row between"><b>{(water / 1000).toFixed(2)} L</b><span className="muted">of 2 L</span></div>
        <Bar value={water} max={2000} />
        <div className="row">
          <button disabled={water <= 0} onClick={() => update(st => { st.water[day] = Math.max(0, water - 250) })}>− 250 ml</button>
          <button onClick={() => update(st => { st.water[day] = water + 250 })}>+ 250 ml</button>
        </div>
      </section>

      <h2>Weight</h2>
      <section className="card">
        <span className="muted">{lastWeight ? `Last: ${lastWeight.kg} kg on ${lastWeight.day}` : 'No weight logged yet'}</span>
        <form className="row" onSubmit={e => { e.preventDefault(); if (kg > 0) { update(st => { st.weight = [...st.weight.filter(w => w.day !== day), { day, kg }] }); setKg(0) } }}>
          <Num label="kg" value={kg} step={0.1} onChange={setKg} />
          <button disabled={kg <= 0}>Save</button>
        </form>
      </section>

      {sheet === 'add' && <AddSheet day={day} onClose={() => setSheet(null)} />}
      {sheet === 'target' && <TargetSheet onClose={() => setSheet(null)} />}
    </main>
  )
}
