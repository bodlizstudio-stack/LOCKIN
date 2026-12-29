import type { DayRecord, NutritionSnapshot, Targets } from '../types'
import { expectedWorkout } from '../defaults'

export interface CheckItem {
  id: string
  label: string
  done: boolean
}

export function dailyChecklist(day: DayRecord, nutrition: NutritionSnapshot, targets: Targets): CheckItem[] {
  const planned = day.workoutType ?? expectedWorkout(day.date)
  const restDay = day.workoutType === 'Počitek' || (day.workoutType === undefined && planned === 'Počitek')
  const trainedOrRest = restDay || Boolean(day.workoutType && day.workoutType !== 'Počitek')
  const evening = [day.energy, day.hunger, day.motivation, day.recovery, day.muscleFatigue, day.workoutQuality, day.stress].some(
    (v) => v !== undefined,
  )
  return [
    { id: 'weight', label: 'Jutranje tehtanje', done: day.morningWeight !== undefined },
    { id: 'food', label: 'Zabeležena prehrana', done: day.nutritionComplete || nutrition.calories !== undefined },
    { id: 'protein', label: 'Dosežen cilj beljakovin', done: (nutrition.protein ?? -1) >= targets.protein },
    { id: 'steps', label: 'Zabeleženi koraki', done: day.steps !== undefined },
    { id: 'train', label: 'Opravljen trening ali načrtovan počitek', done: trainedOrRest },
    { id: 'crea', label: 'Kreatin', done: day.creatineG !== undefined && day.creatineG >= targets.creatine },
    { id: 'sleep', label: 'Zabeleženo spanje', done: day.sleepHours !== undefined },
    { id: 'evening', label: 'Večerni pregled počutja', done: evening },
  ]
}

export function completionPct(items: CheckItem[]): number {
  if (!items.length) return 0
  return Math.round((items.filter((i) => i.done).length / items.length) * 100)
}

export function calorieDisciplineNote(consumed: number | undefined, target: number, complete: boolean): string | undefined {
  if (!complete || consumed === undefined) return undefined
  if (consumed < target * 0.8) {
    return 'Vnos je občutno pod ciljem. Aplikacija tega ne šteje kot uspeh. Preveri beleženje in regeneracijo.'
  }
  return undefined
}
