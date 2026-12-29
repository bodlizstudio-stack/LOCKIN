import { useEffect, useMemo, useState } from 'react'
import { MEAL_CATEGORIES } from '../defaults'
import { db } from '../db'
import { formatDecimal, formatInt, parseDecimal } from '../lib/numbers'
import { activeNutrition, estimateCalories, pct, remaining, scaleFood } from '../lib/nutrition'
import { targetsForDate } from '../lib/targets'
import { useStore } from '../store'
import type { FoodState, Macros, Meal, MealCategory } from '../types'
import { Bar, Card, GhostButton, Label, NumField, PrimaryButton, Saved, TextField } from '../components/ui'

const emptyMeal = (date: string): Meal => ({
  date,
  name: '',
  time: new Date().toTimeString().slice(0, 5),
  category: 'Malica',
})

export function NutritionPage() {
  const store = useStore()
  const { day, dayMeals, selectedDate, patchDay, targets, savedAt, refresh, favorites, foods, recipes, profile, nutritionIntent, setNutritionIntent } = store
  const activeTargets = targetsForDate(targets, selectedDate)
  const nutrition = activeNutrition(day, dayMeals)
  const [editing, setEditing] = useState<Meal | null>(null)
  const [quickOnly, setQuickOnly] = useState(false)
  const [foodName, setFoodName] = useState('')
  const [foodState, setFoodState] = useState<FoodState>('raw')
  const [foodVals, setFoodVals] = useState({ kcal: '', p: '', c: '', f: '', fi: '' })
  const [serveFoodId, setServeFoodId] = useState<number | ''>('')
  const [serveGrams, setServeGrams] = useState('100')
  const [recipeName, setRecipeName] = useState('')
  const [recipeFoodId, setRecipeFoodId] = useState<number | ''>('')
  const [recipeGrams, setRecipeGrams] = useState('100')
  const [recipeItems, setRecipeItems] = useState<{ foodId: number; grams: number }[]>([])

  useEffect(() => {
    if (!nutritionIntent || selectedDate < profile.startDate) return
    if (day.nutritionMode !== nutritionIntent) void patchDay({ nutritionMode: nutritionIntent })
    setNutritionIntent(null)
  }, [nutritionIntent, selectedDate, profile.startDate, day.nutritionMode, patchDay, setNutritionIntent])

  const switchMode = async (mode: 'totals' | 'meals') => {
    if (mode === day.nutritionMode) return
    const ok = window.confirm('Prejšnji podatki ostanejo shranjeni, aktivni seštevek pa se zamenja. Nadaljujem?')
    if (!ok) return
    await patchDay({ nutritionMode: mode, nutritionComplete: false })
  }

  const saveMeal = async (meal: Meal) => {
    if (selectedDate < profile.startDate) return
    if (meal.calories === undefined) {
      const estimated = estimateCalories(meal)
      if (estimated !== undefined && window.confirm(`Kalorije niso vpisane. Izračunam oceno ${Math.round(estimated)} kcal iz makrohranil?`)) {
        meal = { ...meal, calories: Math.round(estimated) }
      }
    }
    if (meal.id) await db.meals.put(meal)
    else await db.meals.add(meal)
    if (day.nutritionMode !== 'meals') await patchDay({ nutritionMode: 'meals' })
    setEditing(null)
    await refresh()
  }

  const applyFood = async () => {
    const food = foods.find((f) => f.id === serveFoodId)
    const grams = parseDecimal(serveGrams)
    if (!food || grams === undefined) return
    await saveMeal({
      ...emptyMeal(selectedDate),
      name: `${food.name} (${grams} g, ${food.state === 'raw' ? 'surovo' : 'kuhano'})`,
      calories: Math.round(scaleFood(food.kcalPer100, grams)),
      protein: scaleFood(food.proteinPer100, grams),
      carbs: scaleFood(food.carbsPer100, grams),
      fat: scaleFood(food.fatPer100, grams),
      fiber: scaleFood(food.fiberPer100, grams),
    })
  }

  const recipeMacros = useMemo(() => {
    const totals: Macros = { calories: 0, protein: 0, carbs: 0, fat: 0, fiber: 0 }
    for (const item of recipeItems) {
      const food = foods.find((f) => f.id === item.foodId)
      if (!food) continue
      totals.calories = (totals.calories ?? 0) + scaleFood(food.kcalPer100, item.grams)
      totals.protein = (totals.protein ?? 0) + scaleFood(food.proteinPer100, item.grams)
      totals.carbs = (totals.carbs ?? 0) + scaleFood(food.carbsPer100, item.grams)
      totals.fat = (totals.fat ?? 0) + scaleFood(food.fatPer100, item.grams)
      totals.fiber = (totals.fiber ?? 0) + scaleFood(food.fiberPer100, item.grams)
    }
    return totals
  }, [recipeItems, foods])

  if (selectedDate < profile.startDate) {
    return (
      <div className="space-y-4">
        <div className="display text-3xl">Prehrana</div>
        <Card>
          <div className="display text-xl text-gold">Še ni začetka</div>
          <p className="mt-2">Prehrana se začne vpisovati 5. 1. 2027. Do takrat se nič ne shrani.</p>
        </Card>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <div className="display text-3xl">Prehrana</div>
      <div className="grid grid-cols-2 gap-2">
        <button type="button" onClick={() => void switchMode('totals')} className={`min-h-12 rounded-xl border ${day.nutritionMode === 'totals' ? 'bg-gold text-black border-gold' : 'border-line'}`}>
          Hitri dnevni seštevek
        </button>
        <button type="button" onClick={() => void switchMode('meals')} className={`min-h-12 rounded-xl border ${day.nutritionMode === 'meals' ? 'bg-gold text-black border-gold' : 'border-line'}`}>
          Posamezni obroki
        </button>
      </div>

      <Card>
        <div className="display text-3xl">{formatInt(nutrition.calories)} kcal</div>
        <div className="text-muted">Preostane: {formatInt(remaining(activeTargets.calories, nutrition.calories))} kcal</div>
        <div className="text-sm mt-2">Cilj: {activeTargets.calories} kcal · {activeTargets.protein} g B · {formatDecimal(activeTargets.carbs, Number.isInteger(activeTargets.carbs) ? 0 : 1)} g OH · {activeTargets.fat} g M</div>
        <div className="space-y-2 mt-3">
          <Row label="Beljakovine" value={nutrition.protein} target={activeTargets.protein} />
          <Row label="Ogljikovi hidrati" value={nutrition.carbs} target={activeTargets.carbs} />
          <Row label="Maščobe" value={nutrition.fat} target={activeTargets.fat} />
          <Row label="Vlaknine" value={nutrition.fiber} target={activeTargets.fiberMin} />
        </div>
        <div className="text-muted text-sm mt-3">Doseženo: {Math.round(pct(nutrition.calories, activeTargets.calories))} % kaloričnega cilja</div>
      </Card>

      {day.nutritionMode === 'totals' ? (
        <Card className="space-y-3">
          <div className="display text-xl">Dnevni seštevek</div>
          <p className="text-muted text-sm">Vpiši skupne vrednosti iz druge aplikacije. To traja manj kot 15 sekund.</p>
          <NumField label="Kalorije" value={day.totals?.calories} onChange={(v) => void patchDay({ totals: { ...day.totals, calories: v } })} />
          <NumField label="Beljakovine (g)" value={day.totals?.protein} onChange={(v) => void patchDay({ totals: { ...day.totals, protein: v } })} />
          <NumField label="Ogljikovi hidrati (g)" value={day.totals?.carbs} onChange={(v) => void patchDay({ totals: { ...day.totals, carbs: v } })} />
          <NumField label="Maščobe (g)" value={day.totals?.fat} onChange={(v) => void patchDay({ totals: { ...day.totals, fat: v } })} />
          <NumField label="Vlaknine (g)" value={day.totals?.fiber} onChange={(v) => void patchDay({ totals: { ...day.totals, fiber: v } })} />
          {day.totals?.calories === undefined && estimateCalories(day.totals ?? {}) !== undefined && (
            <GhostButton
              onClick={() => {
                const estimated = estimateCalories(day.totals ?? {})
                if (estimated === undefined) return
                if (window.confirm(`Kalorije niso vpisane. Izračunam oceno ${Math.round(estimated)} kcal?`)) {
                  void patchDay({ totals: { ...day.totals, calories: Math.round(estimated) } })
                }
              }}
            >
              Oceni kalorije iz makrohranil
            </GhostButton>
          )}
        </Card>
      ) : (
        <Card className="space-y-3">
          <div className="display text-xl">Obroki</div>
          {dayMeals.map((meal) => (
            <div key={meal.id} className="border border-line rounded-xl p-3">
              <div className="font-semibold">{meal.name || meal.category}</div>
              <div className="text-muted text-sm">{meal.time} · {meal.category} · {formatInt(meal.calories)} kcal</div>
              <div className="grid grid-cols-3 gap-2 mt-2">
                <button type="button" className="min-h-10 rounded-lg border border-line" onClick={() => setEditing(meal)}>Uredi</button>
                <button
                  type="button"
                  className="min-h-10 rounded-lg border border-line"
                  onClick={async () => {
                    await db.meals.add({ ...meal, id: undefined })
                    await refresh()
                  }}
                >
                  Podvoji
                </button>
                <button
                  type="button"
                  className="min-h-10 rounded-lg border border-line text-bad"
                  onClick={async () => {
                    if (!meal.id || !window.confirm('Izbrišem obrok?')) return
                    await db.meals.delete(meal.id)
                    await refresh()
                  }}
                >
                  Izbriši
                </button>
              </div>
              <button
                type="button"
                className="mt-2 text-gold text-sm"
                onClick={async () => {
                  await db.favorites.add({
                    name: meal.name,
                    category: meal.category,
                    calories: meal.calories,
                    protein: meal.protein,
                    carbs: meal.carbs,
                    fat: meal.fat,
                    fiber: meal.fiber,
                    notes: meal.notes,
                  })
                  await refresh()
                }}
              >
                Shrani med priljubljene
              </button>
            </div>
          ))}
          <PrimaryButton onClick={() => { setQuickOnly(false); setEditing(emptyMeal(selectedDate)) }}>+ DODAJ OBROK</PrimaryButton>
          <GhostButton onClick={() => { setQuickOnly(true); setEditing({ ...emptyMeal(selectedDate), name: 'Hitri vnos kalorij', category: 'Drugo' }) }}>Hitri vnos samo kalorij</GhostButton>
          <GhostButton
            onClick={async () => {
              const prev = addPrev(selectedDate)
              const prevMeals = store.meals.filter((m) => m.date === prev)
              if (!prevMeals.length) return window.alert('Včeraj ni shranjenih obrokov.')
              if (!window.confirm('Kopiram včerajšnje obroke?')) return
              for (const meal of prevMeals) await db.meals.add({ ...meal, id: undefined, date: selectedDate })
              await patchDay({ nutritionMode: 'meals' })
              await refresh()
            }}
          >
            Kopiraj obroke s prejšnjega dne
          </GhostButton>
        </Card>
      )}

      {editing && (
        <MealEditor
          meal={editing}
          quickOnly={quickOnly}
          onCancel={() => setEditing(null)}
          onSave={(meal) => void saveMeal(meal)}
        />
      )}

      {favorites.length > 0 && (
        <Card className="space-y-2">
          <div className="display text-xl">Priljubljeni obroki</div>
          {favorites.map((fav) => (
            <button
              key={fav.id}
              type="button"
              className="w-full text-left border border-line rounded-xl p-3"
              onClick={() => void saveMeal({ ...emptyMeal(selectedDate), ...fav, id: undefined, date: selectedDate, time: emptyMeal(selectedDate).time })}
            >
              {fav.name} · {formatInt(fav.calories)} kcal
            </button>
          ))}
        </Card>
      )}

      <Card className="space-y-3">
        <div className="display text-xl">Lastna živila</div>
        <TextField label="Ime živila" value={foodName} onChange={setFoodName} placeholder="Piščančje prsi" />
        <label>
          <Label>Masa</Label>
          <select value={foodState} onChange={(e) => setFoodState(e.target.value as FoodState)}>
            <option value="raw">Surovo</option>
            <option value="cooked">Kuhano</option>
          </select>
        </label>
        <div className="grid grid-cols-2 gap-2">
          <input placeholder="kcal / 100 g" inputMode="decimal" value={foodVals.kcal} onChange={(e) => setFoodVals({ ...foodVals, kcal: e.target.value })} />
          <input placeholder="B / 100 g" inputMode="decimal" value={foodVals.p} onChange={(e) => setFoodVals({ ...foodVals, p: e.target.value })} />
          <input placeholder="OH / 100 g" inputMode="decimal" value={foodVals.c} onChange={(e) => setFoodVals({ ...foodVals, c: e.target.value })} />
          <input placeholder="M / 100 g" inputMode="decimal" value={foodVals.f} onChange={(e) => setFoodVals({ ...foodVals, f: e.target.value })} />
          <input placeholder="Vlaknine / 100 g" inputMode="decimal" value={foodVals.fi} onChange={(e) => setFoodVals({ ...foodVals, fi: e.target.value })} />
        </div>
        <GhostButton
          onClick={async () => {
            if (!foodName.trim()) return
            await db.foods.add({
              name: foodName.trim(),
              state: foodState,
              kcalPer100: parseDecimal(foodVals.kcal) ?? 0,
              proteinPer100: parseDecimal(foodVals.p) ?? 0,
              carbsPer100: parseDecimal(foodVals.c) ?? 0,
              fatPer100: parseDecimal(foodVals.f) ?? 0,
              fiberPer100: parseDecimal(foodVals.fi) ?? 0,
            })
            setFoodName('')
            await refresh()
          }}
        >
          Shrani živilo
        </GhostButton>
        {foods.length > 0 && (
          <>
            <select value={serveFoodId} onChange={(e) => setServeFoodId(e.target.value ? Number(e.target.value) : '')}>
              <option value="">Izberi živilo</option>
              {foods.map((food) => (
                <option key={food.id} value={food.id}>
                  {food.name} ({food.state === 'raw' ? 'surovo' : 'kuhano'})
                </option>
              ))}
            </select>
            <input inputMode="decimal" value={serveGrams} onChange={(e) => setServeGrams(e.target.value)} placeholder="Količina v gramih" />
            <GhostButton onClick={() => void applyFood()}>Dodaj porcijo kot obrok</GhostButton>
          </>
        )}
      </Card>

      <Card className="space-y-3">
        <div className="display text-xl">Recepti</div>
        <TextField label="Ime recepta" value={recipeName} onChange={setRecipeName} />
        <select value={recipeFoodId} onChange={(e) => setRecipeFoodId(e.target.value ? Number(e.target.value) : '')}>
          <option value="">Živilo</option>
          {foods.map((food) => (
            <option key={food.id} value={food.id}>{food.name}</option>
          ))}
        </select>
        <input inputMode="decimal" value={recipeGrams} onChange={(e) => setRecipeGrams(e.target.value)} />
        <GhostButton
          onClick={() => {
            const grams = parseDecimal(recipeGrams)
            if (!recipeFoodId || grams === undefined) return
            setRecipeItems([...recipeItems, { foodId: recipeFoodId, grams }])
          }}
        >
          Dodaj sestavino
        </GhostButton>
        <div className="text-sm text-muted">
          Recept: {formatInt(recipeMacros.calories)} kcal · {formatDecimal(recipeMacros.protein)} g B
        </div>
        <GhostButton
          onClick={async () => {
            if (!recipeName.trim() || !recipeItems.length) return
            await db.recipes.add({ name: recipeName.trim(), items: recipeItems })
            await saveMeal({
              ...emptyMeal(selectedDate),
              name: recipeName.trim(),
              calories: Math.round(recipeMacros.calories ?? 0),
              protein: recipeMacros.protein,
              carbs: recipeMacros.carbs,
              fat: recipeMacros.fat,
              fiber: recipeMacros.fiber,
            })
            setRecipeItems([])
            setRecipeName('')
            await refresh()
          }}
        >
          Shrani recept in dodaj kot obrok
        </GhostButton>
        {recipes.map((recipe) => (
          <div key={recipe.id} className="text-sm border border-line rounded-xl p-3">{recipe.name}</div>
        ))}
      </Card>

      <PrimaryButton
        onClick={() => {
          if (!window.confirm('Označim dan kot popolnoma zabeležen?')) return
          void patchDay({ nutritionComplete: true })
        }}
      >
        Zaključi prehrano za danes
      </PrimaryButton>
      {day.nutritionComplete && <div className="text-ok">Prehrana za ta dan je zaključena.</div>}
      <Saved at={savedAt} />
    </div>
  )
}

function Row({ label, value, target }: { label: string; value?: number; target: number }) {
  return (
    <div>
      <div className="flex justify-between text-sm mb-1">
        <span>{label}</span>
        <span className="text-muted">
          {formatDecimal(value)} / {formatDecimal(target, Number.isInteger(target) ? 0 : 1)} g · ostane {formatDecimal(remaining(target, value))} g
        </span>
      </div>
      <Bar value={pct(value, target)} />
    </div>
  )
}

function MealEditor({
  meal,
  quickOnly,
  onCancel,
  onSave,
}: {
  meal: Meal
  quickOnly: boolean
  onCancel: () => void
  onSave: (meal: Meal) => void
}) {
  const [draft, setDraft] = useState(meal)
  return (
    <Card className="space-y-3">
      <div className="display text-xl">{meal.id ? 'Uredi obrok' : 'Nov obrok'}</div>
      {!quickOnly && <TextField label="Ime obroka" value={draft.name} onChange={(v) => setDraft({ ...draft, name: v })} />}
      <label>
        <Label>Čas</Label>
        <input type="time" value={draft.time} onChange={(e) => setDraft({ ...draft, time: e.target.value })} />
      </label>
      {!quickOnly && (
        <label>
          <Label>Kategorija</Label>
          <select value={draft.category} onChange={(e) => setDraft({ ...draft, category: e.target.value as MealCategory })}>
            {MEAL_CATEGORIES.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </label>
      )}
      <NumField label="Kalorije" value={draft.calories} onChange={(v) => setDraft({ ...draft, calories: v })} />
      {!quickOnly && (
        <>
          <NumField label="Beljakovine" value={draft.protein} onChange={(v) => setDraft({ ...draft, protein: v })} />
          <NumField label="Ogljikovi hidrati" value={draft.carbs} onChange={(v) => setDraft({ ...draft, carbs: v })} />
          <NumField label="Maščobe" value={draft.fat} onChange={(v) => setDraft({ ...draft, fat: v })} />
          <NumField label="Vlaknine" value={draft.fiber} onChange={(v) => setDraft({ ...draft, fiber: v })} />
          <TextField label="Opombe" value={draft.notes} onChange={(v) => setDraft({ ...draft, notes: v })} />
        </>
      )}
      <PrimaryButton onClick={() => onSave(draft)}>Shrani obrok</PrimaryButton>
      <GhostButton onClick={onCancel}>Prekliči</GhostButton>
    </Card>
  )
}

function addPrev(date: string) {
  const [y, m, d] = date.split('-').map(Number)
  const dt = new Date(Date.UTC(y, m - 1, d - 1))
  return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, '0')}-${String(dt.getUTCDate()).padStart(2, '0')}`
}
