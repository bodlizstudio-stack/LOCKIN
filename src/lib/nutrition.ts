import type { DayRecord, Macros, Meal, NutritionSnapshot } from '../types'

export function emptyMacros(): Macros {
  return {}
}

export function sumMeals(meals: Meal[]): Macros {
  const out: Macros = {}
  const add = (key: keyof Macros, value?: number) => {
    if (value === undefined) return
    out[key] = (out[key] ?? 0) + value
  }
  for (const meal of meals) {
    add('calories', meal.calories)
    add('protein', meal.protein)
    add('carbs', meal.carbs)
    add('fat', meal.fat)
    add('fiber', meal.fiber)
  }
  return out
}

export function estimateCalories(macros: Macros): number | undefined {
  if (macros.protein === undefined && macros.carbs === undefined && macros.fat === undefined) return undefined
  return (macros.protein ?? 0) * 4 + (macros.carbs ?? 0) * 4 + (macros.fat ?? 0) * 9
}

export function activeNutrition(day: DayRecord, meals: Meal[]): NutritionSnapshot {
  const source = day.nutritionMode === 'meals' ? sumMeals(meals) : (day.totals ?? {})
  return {
    ...source,
    mode: day.nutritionMode,
    complete: day.nutritionComplete,
    mealCount: meals.length,
  }
}

export function hasNutritionData(snap: NutritionSnapshot): boolean {
  return [snap.calories, snap.protein, snap.carbs, snap.fat, snap.fiber].some((v) => v !== undefined)
}

export function scaleFood(per100: number, grams: number): number {
  return (per100 * grams) / 100
}

export function remaining(target: number, consumed?: number): number | undefined {
  if (consumed === undefined) return target
  return target - consumed
}

export function pct(consumed: number | undefined, target: number): number {
  if (!target || consumed === undefined) return 0
  return Math.max(0, Math.min(100, (consumed / target) * 100))
}
