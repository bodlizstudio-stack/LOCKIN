import type { DayRecord, Meal, Profile, TargetPeriod } from '../types'
import { addDays, diffDays, eachDate, lastNDates, protocolDay } from './dates'
import { mean, round0, round1 } from './numbers'
import { activeNutrition, hasNutritionData } from './nutrition'
import { targetsForDate } from './targets'

export interface DayBundle {
  day: DayRecord
  meals: Meal[]
}

export function recorded(values: Array<number | undefined>): number[] {
  return values.filter((v): v is number => v !== undefined && Number.isFinite(v))
}

export function sevenDayWeight(days: DayRecord[], endDate: string) {
  const window = lastNDates(endDate, 7)
  const values = recorded(window.map((date) => days.find((d) => d.date === date)?.morningWeight))
  return {
    average: mean(values),
    count: values.length,
  }
}

export function weeklyWeight(days: DayRecord[], startDate: string, week: number) {
  if (week < 1) return { average: undefined, count: 0, from: startDate, to: startDate }
  const from = addDays(startDate, (week - 1) * 7)
  const to = addDays(from, 6)
  const values = recorded(
    eachDate(from, to).map((date) => days.find((d) => d.date === date)?.morningWeight),
  )
  return { average: mean(values), count: values.length, from, to }
}

export function nutritionForDay(day: DayRecord | undefined, meals: Meal[]) {
  if (!day) return activeNutrition({ date: '', nutritionMode: 'totals', nutritionComplete: false }, [])
  return activeNutrition(day, meals.filter((m) => m.date === day.date))
}

export function completeNutritionDays(bundles: DayBundle[], dates: string[]) {
  return dates
    .map((date) => bundles.find((b) => b.day.date === date))
    .filter((b): b is DayBundle => Boolean(b && b.day.nutritionComplete && hasNutritionData(nutritionForDay(b.day, b.meals))))
}

export function averageMetric(
  days: DayRecord[],
  dates: string[],
  pick: (day: DayRecord) => number | undefined,
) {
  const values = recorded(dates.map((date) => pick(days.find((d) => d.date === date) ?? { date, nutritionMode: 'totals', nutritionComplete: false })))
  return { average: mean(values), count: values.length }
}

export function averageCompleteNutrition(
  bundles: DayBundle[],
  dates: string[],
  pick: (snap: ReturnType<typeof nutritionForDay>) => number | undefined,
) {
  const complete = completeNutritionDays(bundles, dates)
  const values = recorded(complete.map((b) => pick(nutritionForDay(b.day, b.meals))))
  return { average: mean(values), count: values.length, completeDays: complete.length }
}

export interface TdeeResult {
  ok: boolean
  message?: string
  tdee?: number
  avgIntake?: number
  weightChange?: number
  daysBetween?: number
  weekA?: number
  weekB?: number
  completeness?: string
  limitations: string[]
}

export function estimateTdee(
  days: DayRecord[],
  meals: Meal[],
  startDate: string,
  weekA: number,
  weekB: number,
): TdeeResult {
  const limitations = [
    'To je približna ocena energijske bilance, ne meritev.',
    'Na težo vplivajo voda, sol, glikogen, kreatin in vsebina prebavil.',
    'Uporabljen je dejanski povprečni vnos, ne cilj.',
  ]
  const a = weeklyWeight(days, startDate, weekA)
  const b = weeklyWeight(days, startDate, weekB)
  const bundles = days.map((day) => ({ day, meals: meals.filter((m) => m.date === day.date) }))
  const datesA = eachDate(a.from, a.to)
  const datesB = eachDate(b.from, b.to)
  const nutA = completeNutritionDays(bundles, datesA)
  const nutB = completeNutritionDays(bundles, datesB)
  const completeness = `Teden ${weekA}: ${a.count}/7 tehtanj, ${nutA.length}/7 popolnih dni. Teden ${weekB}: ${b.count}/7 tehtanj, ${nutB.length}/7 popolnih dni.`

  const trackedDays = Math.max(0, diffDays(startDate, b.to) + 1)
  if (trackedDays < 14) {
    return { ok: false, message: 'Zbiranje podatkov za oceno maintenance.', completeness, limitations, weekA, weekB }
  }

  if (a.count < 5 || b.count < 5 || nutA.length < 6 || nutB.length < 6 || a.average === undefined || b.average === undefined) {
    return { ok: false, message: 'Zbiranje podatkov za oceno maintenance.', completeness, limitations, weekA, weekB }
  }

  const intakes = [...nutA, ...nutB]
    .map((bundle) => nutritionForDay(bundle.day, bundle.meals).calories)
    .filter((v): v is number => v !== undefined)
  const avgIntake = mean(intakes)
  if (avgIntake === undefined) {
    return { ok: false, message: 'Zbiranje podatkov za oceno maintenance.', completeness, limitations, weekA, weekB }
  }

  const midA = addDays(a.from, 3)
  const midB = addDays(b.from, 3)
  const daysBetween = Math.abs(diffDays(midA, midB))
  const weightChange = b.average - a.average
  const tdee = avgIntake - (7700 * weightChange) / daysBetween
  if (trackedDays >= 21) limitations.push('Na voljo je 21 ali več dni meritev, zato je ocena zanesljivejša.')
  else limitations.push('Za večjo zanesljivost je bolje imeti 21–28 dni doslednih meritev.')

  return {
    ok: true,
    tdee: round0(tdee),
    avgIntake: round0(avgIntake),
    weightChange: round1(weightChange),
    daysBetween,
    weekA,
    weekB,
    completeness,
    limitations,
  }
}

export function weeklyAnalysis(days: DayRecord[], meals: Meal[], startDate: string, week: number) {
  const current = weeklyWeight(days, startDate, week)
  const previous = week > 1 ? weeklyWeight(days, startDate, week - 1) : undefined
  const dates = eachDate(current.from, current.to)
  const bundles = dates.map((date) => ({
    day: days.find((d) => d.date === date) ?? { date, nutritionMode: 'totals' as const, nutritionComplete: false },
    meals: meals.filter((m) => m.date === date),
  }))
  const change = current.average !== undefined && previous?.average !== undefined ? current.average - previous.average : undefined
  const firstWeight = [...days].filter((d) => d.morningWeight !== undefined).sort((a, b) => a.date.localeCompare(b.date))[0]?.morningWeight
  const waistNow = latestWaist(days, current.to)
  const waistPrev = previous ? latestWaist(days, previous.to) : undefined
  return {
    week,
    current,
    previous,
    change,
    totalChange: current.average !== undefined && firstWeight !== undefined ? current.average - firstWeight : undefined,
    percentChange: change !== undefined && previous?.average ? (change / previous.average) * 100 : undefined,
    calories: averageCompleteNutrition(bundles, dates, (s) => s.calories),
    protein: averageCompleteNutrition(bundles, dates, (s) => s.protein),
    carbs: averageCompleteNutrition(bundles, dates, (s) => s.carbs),
    fat: averageCompleteNutrition(bundles, dates, (s) => s.fat),
    fiber: averageCompleteNutrition(bundles, dates, (s) => s.fiber),
    steps: averageMetric(days, dates, (d) => d.steps),
    sleep: averageMetric(days, dates, (d) => d.sleepHours),
    recovery: averageMetric(days, dates, (d) => d.recovery),
    hunger: averageMetric(days, dates, (d) => d.hunger),
    waistChange: waistNow !== undefined && waistPrev !== undefined ? waistNow - waistPrev : undefined,
    trainings: dates.filter((date) => {
      const type = days.find((d) => d.date === date)?.workoutType
      return Boolean(type && type !== 'Počitek')
    }).length,
  }
}

function latestWaist(days: DayRecord[], end: string) {
  return [...days]
    .filter((d) => d.date <= end && d.waistCm !== undefined)
    .sort((a, b) => b.date.localeCompare(a.date))[0]?.waistCm
}

export function latestComparableWeeks(startDate: string, today: string): [number, number] | undefined {
  const day = protocolDay(startDate, today)
  const currentWeek = Math.max(1, Math.ceil(Math.max(day, 1) / 7))
  if (currentWeek < 2) return undefined
  return [currentWeek - 1, currentWeek]
}

export function rollingSeries(days: DayRecord[], dates: string[]) {
  return dates.map((date) => {
    const daily = days.find((d) => d.date === date)?.morningWeight
    const avg = sevenDayWeight(days, date)
    return {
      date,
      weight: daily,
      avg7: avg.count ? avg.average : undefined,
    }
  })
}

export function consecutiveTrainingDays(days: DayRecord[], endDate: string): number {
  let count = 0
  let cursor = endDate
  for (let i = 0; i < 21; i += 1) {
    const day = days.find((d) => d.date === cursor)
    const trained = day?.workoutType && day.workoutType !== 'Počitek'
    if (!trained) break
    count += 1
    cursor = addDays(cursor, -1)
  }
  return count
}

export function dashboardStats(
  profile: Profile,
  days: DayRecord[],
  meals: Meal[],
  periods: TargetPeriod[],
  today: string,
) {
  const start = profile.startDate
  const weights = days.filter((d) => d.morningWeight !== undefined).sort((a, b) => a.date.localeCompare(b.date))
  const current = [...weights].reverse()[0]?.morningWeight
  const avg7 = sevenDayWeight(days, today)
  const weekAgo = sevenDayWeight(days, addDays(today, -7))
  const bundles = days.map((day) => ({ day, meals: meals.filter((m) => m.date === day.date) }))
  const from = days[0]?.date ?? start
  const dates = eachDate(from < start ? from : start, today)
  const kcal = averageCompleteNutrition(bundles, dates, (s) => s.calories)
  return {
    startWeight: profile.startingWeight,
    currentWeight: current,
    avg7: avg7.average,
    avg7Count: avg7.count,
    changeFromStart: current !== undefined ? current - profile.startingWeight : undefined,
    changeWeek: avg7.average !== undefined && weekAgo.average !== undefined ? avg7.average - weekAgo.average : undefined,
    distanceToGoal: current !== undefined ? current - profile.firstEvalWeight : undefined,
    avgCalories: kcal.average,
    avgCaloriesCount: kcal.count,
    todayTargets: targetsForDate(periods, today),
  }
}
