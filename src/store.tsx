import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { db, ensureSeed, getDay, saveDay } from './db'
import { emptyDay } from './defaults'
import { todayISO } from './lib/dates'
import type {
  AppSettings,
  CoachFeedback,
  DayRecord,
  FavoriteMeal,
  FoodItem,
  Meal,
  Profile,
  ProgressPhoto,
  Recipe,
  Tab,
  TargetPeriod,
  WorkoutSession,
  WorkoutTemplate,
} from './types'

interface Store {
  ready: boolean
  tab: Tab
  setTab: (tab: Tab) => void
  settingsOpen: boolean
  setSettingsOpen: (open: boolean) => void
  selectedDate: string
  setSelectedDate: (date: string) => void
  nutritionIntent: 'totals' | 'meals' | null
  setNutritionIntent: (mode: 'totals' | 'meals' | null) => void
  savedAt: number
  profile: Profile
  days: DayRecord[]
  meals: Meal[]
  favorites: FavoriteMeal[]
  foods: FoodItem[]
  recipes: Recipe[]
  workouts: WorkoutSession[]
  templates: WorkoutTemplate[]
  photos: ProgressPhoto[]
  feedback: CoachFeedback[]
  targets: TargetPeriod[]
  settings: AppSettings
  day: DayRecord
  dayMeals: Meal[]
  refresh: () => Promise<void>
  patchDay: (patch: Partial<DayRecord>) => Promise<void>
  patchProfile: (patch: Partial<Profile>) => Promise<void>
  patchSettings: (patch: Partial<AppSettings>) => Promise<void>
}

const Ctx = createContext<Store | null>(null)

export function StoreProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false)
  const [tab, setTab] = useState<Tab>('danes')
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [selectedDate, setSelectedDate] = useState(todayISO())
  const [nutritionIntent, setNutritionIntent] = useState<'totals' | 'meals' | null>(null)
  const [savedAt, setSavedAt] = useState(0)
  const [profile, setProfile] = useState<Profile | null>(null)
  const [days, setDays] = useState<DayRecord[]>([])
  const [meals, setMeals] = useState<Meal[]>([])
  const [favorites, setFavorites] = useState<FavoriteMeal[]>([])
  const [foods, setFoods] = useState<FoodItem[]>([])
  const [recipes, setRecipes] = useState<Recipe[]>([])
  const [workouts, setWorkouts] = useState<WorkoutSession[]>([])
  const [templates, setTemplates] = useState<WorkoutTemplate[]>([])
  const [photos, setPhotos] = useState<ProgressPhoto[]>([])
  const [feedback, setFeedback] = useState<CoachFeedback[]>([])
  const [targets, setTargets] = useState<TargetPeriod[]>([])
  const [settings, setSettings] = useState<AppSettings>({ id: 1, includeOptionalInExport: false, reportNotes: '' })

  const refresh = useCallback(async () => {
    await ensureSeed()
    const [p, d, m, f, fo, r, w, t, ph, fb, tg, s] = await Promise.all([
      db.profile.get(1),
      db.days.toArray(),
      db.meals.toArray(),
      db.favorites.toArray(),
      db.foods.toArray(),
      db.recipes.toArray(),
      db.workouts.toArray(),
      db.templates.toArray(),
      db.photos.toArray(),
      db.feedback.toArray(),
      db.targets.toArray(),
      db.settings.get(1),
    ])
    if (p) setProfile(p)
    setDays(d)
    setMeals(m)
    setFavorites(f)
    setFoods(fo)
    setRecipes(r)
    setWorkouts(w)
    setTemplates(t)
    setPhotos(ph)
    setFeedback(fb)
    setTargets(tg)
    if (s) setSettings(s)
    setReady(true)
  }, [])

  useEffect(() => {
    void refresh()
  }, [refresh])

  const day = useMemo(() => days.find((d) => d.date === selectedDate) ?? emptyDay(selectedDate), [days, selectedDate])
  const dayMeals = useMemo(() => meals.filter((m) => m.date === selectedDate), [meals, selectedDate])

  const patchDay = useCallback(
    async (patch: Partial<DayRecord>) => {
      const currentProfile = await db.profile.get(1)
      if (currentProfile && selectedDate < currentProfile.startDate) return
      const current = await getDay(selectedDate)
      const next = { ...current, ...patch, date: selectedDate }
      await saveDay(next)
      setDays((prev) => {
        const rest = prev.filter((d) => d.date !== selectedDate)
        return [...rest, next]
      })
      setSavedAt(Date.now())
    },
    [selectedDate],
  )

  const patchProfile = useCallback(async (patch: Partial<Profile>) => {
    const current = (await db.profile.get(1))!
    const next = { ...current, ...patch, id: 1 }
    await db.profile.put(next)
    setProfile(next)
    setSavedAt(Date.now())
  }, [])

  const patchSettings = useCallback(async (patch: Partial<AppSettings>) => {
    const current = (await db.settings.get(1)) ?? { id: 1, includeOptionalInExport: false, reportNotes: '' }
    const next = { ...current, ...patch, id: 1 }
    await db.settings.put(next)
    setSettings(next)
    setSavedAt(Date.now())
  }, [])

  if (!ready || !profile) {
    return (
      <div className="min-h-dvh grid place-items-center bg-bg text-gold display text-2xl">
        LOCK IN
      </div>
    )
  }

  return (
    <Ctx.Provider
      value={{
        ready,
        tab,
        setTab,
        settingsOpen,
        setSettingsOpen,
        selectedDate,
        setSelectedDate,
        nutritionIntent,
        setNutritionIntent,
        savedAt,
        profile,
        days,
        meals,
        favorites,
        foods,
        recipes,
        workouts,
        templates,
        photos,
        feedback,
        targets,
        settings,
        day,
        dayMeals,
        refresh,
        patchDay,
        patchProfile,
        patchSettings,
      }}
    >
      {children}
    </Ctx.Provider>
  )
}

export function useStore() {
  const ctx = useContext(Ctx)
  if (!ctx) throw new Error('Store missing')
  return ctx
}
