import { useState } from 'react'
import { uid } from './plan.ts'
import { propose } from './Plan.tsx'
import { money, today, update, useStore, type Wish } from './store.ts'
import { Ico, Mic, Num, Seg } from './ui.tsx'

const LISTS: [Wish['list'], string, string][] = [['buy', 'To buy', 'Standing desk'], ['do', 'To do', 'Run a half marathon'], ['meet', 'To meet', 'An old friend, a mentor'], ['go', 'To visit', 'Lisbon']]

export default function Bucket({ back }: { back: () => void }) {
  const s = useStore()
  const [list, setList] = useState<Wish['list']>('buy')
  const [text, setText] = useState('')
  const [cost, setCost] = useState(0)
  const [msg, setMsg] = useState('')
  const items = s.bucket.filter(w => w.list === list)
  const add = () => {
    if (!text.trim()) return
    update(st => { st.bucket.push({ id: uid(), list, text: text.trim(), cost: list === 'buy' || list === 'go' ? cost || undefined : undefined }) })
    setText('')
    setCost(0)
  }
  return (
    <main>
      <header className="top"><button className="ghost" onClick={back} aria-label="Back">‹ Back</button></header>
      <h1 className="with-ico"><Ico name="bucket" size={36} />Bucket list</h1>
      <Seg label="List" value={list} options={LISTS.map(([id, name]) => [id, name] as [Wish['list'], string])} onChange={v => { setList(v); setMsg('') }} />
      <ul className="blocks">
        {items.map(w => (
          <li key={w.id} className={`block task${w.done ? ' done' : ''}`}>
            <input type="checkbox" checked={!!w.done} aria-label={`${w.text} done`} onChange={() => update(st => { const x = st.bucket.find(x => x.id === w.id); if (x) x.done = !x.done })} />
            <div className="block-main"><b>{w.text}</b>{w.cost ? <span>{money(w.cost, s.currency)}{s.pots.some(p => p.name === w.text) ? ' · has a pot' : ''}</span> : null}</div>
            {!w.done && w.cost && !s.pots.some(p => p.name === w.text) ? (
              <button onClick={() => { update(st => { st.pots.push({ id: uid(), name: w.text, target: w.cost! }) }); setMsg(`Pot “${w.text}” created in Money.`) }}>Save for it</button>
            ) : null}
            {!w.done && !w.cost && (
              <button onClick={() => { update(st => { st.blocks = propose(st, today(), false, [...st.blocks, { id: uid(), day: today(), start: 1110, len: 30, title: w.text, kind: 'task' }]).blocks }); setMsg(`“${w.text}” added to today’s plan.`) }}>Plan it</button>
            )}
            <button className="ghost" aria-label={`Remove ${w.text}`} onClick={() => update(st => { st.bucket = st.bucket.filter(x => x.id !== w.id) })}>✕</button>
          </li>
        ))}
        {items.length === 0 && <li className="muted empty">Nothing here yet.</li>}
      </ul>
      {msg && <p role="status" className="muted">{msg}</p>}
      <form className="row" onSubmit={e => { e.preventDefault(); add() }}>
        <input aria-label="New item" value={text} onChange={e => setText(e.target.value)} placeholder={LISTS.find(l => l[0] === list)![2]} />
        <Mic onText={setText} />
        <button>Add</button>
      </form>
      {(list === 'buy' || list === 'go') && <Num label={`Cost (${s.currency}), optional`} value={cost} onChange={setCost} />}
    </main>
  )
}
