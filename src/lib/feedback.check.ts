import { smartFeedback } from './feedback'
import type { DayRecord, Profile } from '../types'
import { DEFAULT_PROFILE } from '../defaults'

const profile: Profile = { ...DEFAULT_PROFILE, startDate: '2027-01-05' }

function day(date: string, weight: number, waist?: number): DayRecord {
  return { date, morningWeight: weight, waistCm: waist, nutritionMode: 'totals', nutritionComplete: true, recovery: 4, energy: 4, sleepHours: 8, workoutQuality: 4 }
}

const week1 = Array.from({ length: 7 }, (_, i) => day(`2027-01-${String(5 + i).padStart(2, '0')}`, 86.6 - i * 0.05, 84))
const firstWeek = smartFeedback(profile, week1, [], [], '2027-01-11')
if (firstWeek.some((note) => note.includes('zmanjšanju vnosa'))) {
  throw new Error('Week 1 must not recommend a calorie cut from weight alone')
}

const slow: DayRecord[] = []
for (let i = 0; i < 21; i += 1) {
  const date = new Date(Date.UTC(2027, 0, 5 + i)).toISOString().slice(0, 10)
  const week = Math.floor(i / 7)
  slow.push(day(date, 86.6 - week * 0.1, 84))
}
const slowNotes = smartFeedback(profile, slow, [], [], '2027-01-25')
if (!slowNotes.includes('Napredek je počasnejši od načrtovanega. Preveri natančnost beleženja prehrane. Razmisli o zmanjšanju vnosa za 100 kcal.')) {
  throw new Error(`Slow progress message missing: ${slowNotes.join(' | ')}`)
}

const good: DayRecord[] = []
for (let i = 0; i < 14; i += 1) {
  const date = new Date(Date.UTC(2027, 0, 5 + i)).toISOString().slice(0, 10)
  good.push(day(date, i < 7 ? 86.6 : 86.2, 84))
}
const goodNotes = smartFeedback(profile, good, [], [], '2027-01-18')
if (!goodNotes.includes('Odličen napredek. Ohrani trenutni kalorični vnos.')) {
  throw new Error(`Target loss message missing: ${goodNotes.join(' | ')}`)
}

const tired = good.map((item, index) => (index >= 10 ? { ...item, recovery: 2, energy: 2, sleepHours: 6 } : item))
const tiredNotes = smartFeedback(profile, tired, [], [], '2027-01-18')
if (!tiredNotes[0]?.includes('slabšanje regeneracije')) {
  throw new Error('Recovery warning must come first')
}
if (tiredNotes.some((note) => note.includes('zmanjšanju vnosa'))) {
  throw new Error('Recovery warning must block calorie-cut advice')
}

console.log('feedback checks passed')
