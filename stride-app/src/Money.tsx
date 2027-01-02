import { useState } from 'react'
import { uid } from './plan.ts'
import { CATS, exportFile, money, moneyCsv, monthMoney, potSaved, today, update, useStore, type Bill, type Pot, type Tx } from './store.ts'
import { Bar, Field, Num, Seg, Sheet } from './ui.tsx'

export function TxSheet({ start, onClose }: { start: Partial<Tx>; onClose: () => void }) {
  const s = useStore()
  const [t, setT] = useState<Tx>({ id: uid(), day: today(), amount: 0, type: 'out', cat: 'Food', note: '', ...start })
  const set = (patch: Partial<Tx>) => setT({ ...t, ...patch })
  return (
    <Sheet title="Add money" onClose={onClose}>
      <Seg label="Type" value={t.type} options={[['out', 'Spent'], ['in', 'Money in'], ['save', 'Put aside']]} onChange={type => set({ type })} />
      <Num label={`Amount (${s.currency})`} value={t.amount} step={0.01} onChange={amount => set({ amount })} />
      {t.type === 'out' && <Field label="Category"><select value={t.cat} onChange={e => set({ cat: e.target.value })}>{CATS.map(c => <option key={c}>{c}</option>)}</select></Field>}
      {t.type === 'save' && (
        <Field label="Pot">
          <select value={t.potId ?? ''} onChange={e => set({ potId: e.target.value || undefined })}>
            <option value="">No pot</option>
            {s.pots.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        </Field>
      )}
      <Field label="Note"><input value={t.note} onChange={e => set({ note: e.target.value })} placeholder="Optional" /></Field>
      <Field label="Date"><input type="date" value={t.day} max={today()} onChange={e => e.target.value && set({ day: e.target.value })} /></Field>
      <button className="primary" disabled={t.amount <= 0} onClick={() => { update(st => { st.tx.push({ ...t, cat: t.type === 'out' ? t.cat : t.type === 'in' ? 'Income' : 'Savings' }) }); onClose() }}>Save</button>
    </Sheet>
  )
}

function PotSheet({ onClose }: { onClose: () => void }) {
  const s = useStore()
  const [p, setP] = useState<Pot>({ id: uid(), name: '', target: 0 })
  return (
    <Sheet title="New pot" onClose={onClose}>
      <Seg label="Kind" value={p.debt ? 'debt' : 'save'} options={[['save', 'Savings'], ['debt', 'Debt to clear']]} onChange={v => setP({ ...p, debt: v === 'debt' })} />
      <Field label="Name"><input autoFocus value={p.name} onChange={e => setP({ ...p, name: e.target.value })} placeholder={p.debt ? 'Credit card' : 'Trip to Lisbon'} /></Field>
      <Num label={`Target (${s.currency})`} value={p.target} onChange={target => setP({ ...p, target })} />
      <Field label="Linked goal">
        <select value={p.goalId ?? ''} onChange={e => setP({ ...p, goalId: e.target.value || undefined })}>
          <option value="">None</option>
          {s.goals.map(g => <option key={g.id} value={g.id}>{g.name}</option>)}
        </select>
      </Field>
      <button className="primary" disabled={!p.name.trim() || p.target <= 0} onClick={() => { update(st => { st.pots.push(p) }); onClose() }}>Save</button>
    </Sheet>
  )
}

function BillSheet({ onClose }: { onClose: () => void }) {
  const s = useStore()
  const [b, setB] = useState<Bill>({ id: uid(), name: '', amount: 0, cat: 'Bills', dom: 1, type: 'out' })
  return (
    <Sheet title="Recurring each month" onClose={onClose}>
      <Seg label="Type" value={b.type} options={[['out', 'Bill'], ['in', 'Income']]} onChange={type => setB({ ...b, type, cat: type === 'in' ? 'Income' : 'Bills' })} />
      <Field label="Name"><input autoFocus value={b.name} onChange={e => setB({ ...b, name: e.target.value })} placeholder={b.type === 'in' ? 'Salary' : 'Rent'} /></Field>
      <div className="row">
        <Num label={`Amount (${s.currency})`} value={b.amount} step={0.01} onChange={amount => setB({ ...b, amount })} />
        <Num label="Day of month" value={b.dom} min={1} onChange={dom => setB({ ...b, dom: Math.min(28, dom) })} />
      </div>
      <button className="primary" disabled={!b.name.trim() || b.amount <= 0} onClick={() => { update(st => { st.bills.push(b) }); onClose() }}>Save</button>
    </Sheet>
  )
}

export default function Money() {
  const s = useStore()
  const [sheet, setSheet] = useState<Partial<Tx> | 'pot' | 'bill' | null>(null)
  const [budgetFor, setBudgetFor] = useState<string | null>(null)
  const m = monthMoney(s, today())
  const spentIn = (cat: string) => m.tx.filter(t => t.type === 'out' && t.cat === cat).reduce((n, t) => n + t.amount, 0)
  const cur = s.currency

  return (
    <main>
      <header className="top"><h1>Money</h1><button className="primary" onClick={() => setSheet({})}>+ Add</button></header>

      <section className="card">
        <span className="muted">Left to spend per day · {m.daysLeft} days left</span>
        <b className={`huge${m.perDay < 0 ? ' warn' : ''}`}>{money(Math.round(m.perDay * 100) / 100, cur)}</b>
        <span className="muted">{money(m.left, cur)} left this month{m.due ? ` after ${money(m.due, cur)} of bills still to come` : ''}</span>
      </section>
      <section className="stats">
        <div className="card stat"><b>{money(m.in, cur)}</b><span>Money in</span></div>
        <div className="card stat"><b>{money(m.out, cur)}</b><span>Spent</span></div>
        <div className="card stat"><b>{money(m.save, cur)}</b><span>Put aside</span></div>
      </section>

      <h2>Budgets</h2>
      <section className="card">
        {CATS.map(c => {
          const spent = spentIn(c), budget = s.budgets[c] ?? 0
          return (
            <button key={c} className="budget" onClick={() => setBudgetFor(c)}>
              <div className="row between"><span>{c}</span><span className={budget && spent > budget ? 'warn' : 'muted'}>{money(spent, cur)}{budget ? ` of ${money(budget, cur)}` : ' · set a budget'}</span></div>
              <Bar value={spent} max={budget || Math.max(spent, 1)} over />
            </button>
          )
        })}
      </section>

      <h2>Pots</h2>
      {s.pots.map(p => {
        const saved = potSaved(s, p.id)
        return (
          <section key={p.id} className="card">
            <div className="row between"><b>{p.name}</b><span className="muted">{p.debt ? 'Debt' : 'Savings'}{p.goalId ? ` · ${s.goals.find(g => g.id === p.goalId)?.name ?? ''}` : ''}</span></div>
            <Bar value={saved} max={p.target} />
            <div className="row between">
              <span className="muted">{money(saved, cur)} of {money(p.target, cur)}</span>
              <span className="row">
                <button className="ghost" aria-label={`Delete ${p.name}`} onClick={() => update(st => { st.pots = st.pots.filter(x => x.id !== p.id) })}>✕</button>
                <button onClick={() => setSheet({ type: 'save', potId: p.id })}>{p.debt ? 'Pay off' : 'Add'}</button>
              </span>
            </div>
          </section>
        )
      })}
      <button onClick={() => setSheet('pot')}>+ Pot</button>

      <h2>Recurring</h2>
      <ul className="plain">
        {s.bills.map(b => (
          <li key={b.id} className="row between">
            <span><b>{b.name}</b> · day {b.dom} · {b.last === today().slice(0, 7) ? 'posted' : 'to come'}</span>
            <span className="row">{b.type === 'in' ? '+' : ''}{money(b.amount, cur)}<button className="ghost" aria-label={`Delete ${b.name}`} onClick={() => update(st => { st.bills = st.bills.filter(x => x.id !== b.id) })}>✕</button></span>
          </li>
        ))}
        {s.bills.length === 0 && <li className="muted">Rent, salary and subscriptions are added on their day each month.</li>}
      </ul>
      <button onClick={() => setSheet('bill')}>+ Recurring</button>

      <h2>This month</h2>
      <ul className="plain">
        {[...m.tx].sort((a, b) => b.day.localeCompare(a.day)).map(t => (
          <li key={t.id} className="row between">
            <span><b>{t.note || t.cat}</b> · {t.day.slice(5)} · {t.cat}</span>
            <span className="row">{t.type === 'in' ? '+' : t.type === 'out' ? '−' : '→ '}{money(t.amount, cur)}<button className="ghost" aria-label="Delete entry" onClick={() => update(st => { st.tx = st.tx.filter(x => x.id !== t.id) })}>✕</button></span>
          </li>
        ))}
        {m.tx.length === 0 && <li className="muted">Nothing logged this month.</li>}
      </ul>
      <button disabled={s.tx.length === 0} onClick={() => exportFile('stride-money.csv', moneyCsv(s), 'text/csv')}>Export all as CSV</button>

      {sheet === 'pot' ? <PotSheet onClose={() => setSheet(null)} /> : sheet === 'bill' ? <BillSheet onClose={() => setSheet(null)} /> : sheet && <TxSheet start={sheet} onClose={() => setSheet(null)} />}
      {budgetFor && (
        <Sheet title={`${budgetFor} budget`} onClose={() => setBudgetFor(null)}>
          <Num label={`Monthly budget (${cur}), 0 for none`} value={s.budgets[budgetFor] ?? 0} onChange={n => update(st => { st.budgets[budgetFor] = n })} />
          <button className="primary" onClick={() => setBudgetFor(null)}>Done</button>
        </Sheet>
      )}
    </main>
  )
}
