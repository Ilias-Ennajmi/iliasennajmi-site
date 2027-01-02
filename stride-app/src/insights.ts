// Plain-arithmetic observations from the user's own history. Each one needs enough days to mean something.
import { DAY_NAMES, dayScore, weekday, type Block, type Energy } from './plan.ts'

type Data = {
  blocks: Block[]
  energy: Record<string, Energy>
  tx: { day: string; amount: number; type: string }[]
  food: { day: string; kcal: number }[]
}
const avg = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length
const pct = (n: number) => `${Math.round(n * 100)}%`

export function insights(s: Data, today: string): string[] {
  const out: string[] = []
  const past = s.blocks.filter(b => b.kind === 'goal' && b.day < today)

  // When sessions actually get done.
  const slots = [['before noon', 0, 720], ['in the afternoon', 720, 1080], ['in the evening', 1080, 1440]] as const
  const rates = slots.map(([name, from, to]) => {
    const mine = past.filter(b => b.start >= from && b.start < to)
    return { name, n: mine.length, rate: mine.length ? mine.filter(b => b.done).length / mine.length : 0 }
  }).filter(r => r.n >= 4)
  if (rates.length >= 2) {
    const best = rates.reduce((a, b) => (b.rate > a.rate ? b : a)), worst = rates.reduce((a, b) => (b.rate < a.rate ? b : a))
    if (best.rate - worst.rate >= 0.2) out.push(`You finish ${pct(best.rate)} of sessions planned ${best.name} and ${pct(worst.rate)} of those ${worst.name}.`)
  }

  // Strongest weekday.
  const byDay = DAY_NAMES.map((name, i) => {
    const mine = past.filter(b => weekday(b.day) === i)
    return { name, n: mine.length, rate: mine.length ? mine.filter(b => b.done).length / mine.length : 0 }
  }).filter(d => d.n >= 3)
  if (byDay.length >= 3) {
    const best = byDay.reduce((a, b) => (b.rate > a.rate ? b : a)), worst = byDay.reduce((a, b) => (b.rate < a.rate ? b : a))
    if (best.rate - worst.rate >= 0.3) out.push(`${best.name} is your strongest day (${pct(best.rate)} done) and ${worst.name} your weakest (${pct(worst.rate)}).`)
  }

  // Eating and the day score.
  const kcalByDay = new Map<string, number>()
  for (const f of s.food) if (f.day < today) kcalByDay.set(f.day, (kcalByDay.get(f.day) ?? 0) + f.kcal)
  const fed = [...kcalByDay].filter(([d]) => s.blocks.some(b => b.day === d && b.kind !== 'busy'))
  if (fed.length >= 6) {
    const median = fed.map(([, k]) => k).sort((a, b) => a - b)[Math.floor(fed.length / 2)]
    const low = fed.filter(([, k]) => k < median).map(([d]) => dayScore(s.blocks, d)), high = fed.filter(([, k]) => k >= median).map(([d]) => dayScore(s.blocks, d))
    if (low.length >= 2 && high.length >= 2 && Math.abs(avg(high) - avg(low)) >= 10)
      out.push(`On days you eat under ${Math.round(median)} kcal your day score averages ${Math.round(avg(low))}, against ${Math.round(avg(high))} on the others.`)
  }

  // Spending and energy.
  const spendOn = (d: string) => s.tx.filter(t => t.day === d && t.type === 'out').reduce((n, t) => n + t.amount, 0)
  const days = Object.entries(s.energy).filter(([d]) => d < today)
  const low = days.filter(([, e]) => e === 'low').map(([d]) => spendOn(d)), rest = days.filter(([, e]) => e !== 'low').map(([d]) => spendOn(d))
  if (low.length >= 3 && rest.length >= 3 && avg(rest) > 0 && avg(low) / avg(rest) >= 1.3)
    out.push(`You spend ${(avg(low) / avg(rest)).toFixed(1)} times as much on low-energy days.`)

  return out
}
