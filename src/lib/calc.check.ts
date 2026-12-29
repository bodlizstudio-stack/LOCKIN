import { estimateTdee, sevenDayWeight } from './calc'
import type { DayRecord, Meal } from '../types'

function day(date: string, weight?: number, complete = false, calories?: number): DayRecord {
  return {
    date,
    morningWeight: weight,
    nutritionMode: 'totals',
    nutritionComplete: complete,
    totals: calories !== undefined ? { calories } : undefined,
  }
}

const days: DayRecord[] = []
for (let i = 1; i <= 14; i += 1) {
  const date = `2026-01-${String(i).padStart(2, '0')}`
  const weight = i <= 7 ? 86.6 : 86.4
  days.push(day(date, weight, true, 3100))
}

const avg = sevenDayWeight(days, '2026-01-07')
if (avg.count !== 7 || Math.abs((avg.average ?? 0) - 86.6) > 0.001) {
  throw new Error(`Seven-day average failed: ${JSON.stringify(avg)}`)
}

const missing = sevenDayWeight(
  days.map((d, i) => (i === 2 ? { ...d, morningWeight: undefined } : d)),
  '2026-01-07',
)
if (missing.count !== 6) throw new Error('Missing measurements must be excluded')

const meals: Meal[] = []
const tdee = estimateTdee(days, meals, '2026-01-01', 1, 2)
if (!tdee.ok || tdee.tdee !== 3320) {
  throw new Error(`TDEE failed: ${JSON.stringify(tdee)}`)
}

const incomplete = days.map((d, i) => (i === 8 || i === 9 ? { ...d, nutritionComplete: false } : d))
const blocked = estimateTdee(incomplete, meals, '2026-01-01', 1, 2)
if (blocked.ok) throw new Error('Incomplete nutrition days must block TDEE')
if (blocked.message !== 'Zbiranje podatkov za oceno maintenance.') throw new Error('Missing data message failed')

const revised: DayRecord[] = []
for (let i = 5; i <= 18; i += 1) {
  const date = `2027-01-${String(i).padStart(2, '0')}`
  revised.push(day(date, i <= 11 ? 86.6 : 86.3, true, 2800))
}
const revisedTdee = estimateTdee(revised, meals, '2027-01-05', 1, 2)
if (!revisedTdee.ok || revisedTdee.tdee !== 3130) {
  throw new Error(`Revised TDEE failed: ${JSON.stringify(revisedTdee)}`)
}

const short = estimateTdee(revised.slice(0, 7), meals, '2027-01-05', 1, 1)
if (short.ok || short.message !== 'Zbiranje podatkov za oceno maintenance.') {
  throw new Error('TDEE must wait for 14 days')
}

console.log('calc checks passed', { avg, tdee: tdee.tdee, revised: revisedTdee.tdee })
