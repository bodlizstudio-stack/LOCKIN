import Dexie, { type Table } from 'dexie'
import { DEFAULT_PROFILE, DEFAULT_TEMPLATES, LEVEL1_TARGETS, PLAN_REVISION, PROTOCOL_DAYS, PROTOCOL_START, START_TARGETS, emptyDay } from './defaults'
import { addDays } from './lib/dates'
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
  TargetPeriod,
  WorkoutSession,
  WorkoutTemplate,
} from './types'

class LockInDB extends Dexie {
  profile!: Table<Profile, number>
  days!: Table<DayRecord, string>
  meals!: Table<Meal, number>
  favorites!: Table<FavoriteMeal, number>
  foods!: Table<FoodItem, number>
  recipes!: Table<Recipe, number>
  workouts!: Table<WorkoutSession, number>
  templates!: Table<WorkoutTemplate, number>
  photos!: Table<ProgressPhoto, number>
  feedback!: Table<CoachFeedback, number>
  targets!: Table<TargetPeriod, number>
  settings!: Table<AppSettings, number>

  constructor() {
    super('lock-in-db')
    this.version(1).stores({
      profile: 'id',
      days: 'date',
      meals: '++id, date',
      favorites: '++id, name',
      foods: '++id, name',
      recipes: '++id, name',
      workouts: '++id, date, type',
      templates: '++id, type',
      photos: '++id, date, angle',
      feedback: '++id, date',
      targets: '++id, effectiveFrom',
      settings: 'id',
    })
  }
}

export const db = new LockInDB()

export async function ensureSeed(): Promise<void> {
  const profile = await db.profile.get(1)
  if (!profile) {
    await db.profile.put({ ...DEFAULT_PROFILE })
    await db.targets.add({
      ...START_TARGETS,
      effectiveFrom: DEFAULT_PROFILE.startDate,
      phase: 'fatloss',
      source: 'protocol',
      note: '1. teden: 2800 kcal, 190 g beljakovin, 397,5 g OH, 50 g maščob.',
    })
    await db.targets.add({
      ...LEVEL1_TARGETS,
      effectiveFrom: addDays(DEFAULT_PROFILE.startDate, 7),
      phase: 'fatloss',
      source: 'protocol',
      note: 'Od 2. tedna: 2800 kcal, 190 g beljakovin, 330 g OH, 80 g maščob, dokler ne potrdiš spremembe.',
    })
    await db.templates.bulkAdd(DEFAULT_TEMPLATES)
    await db.settings.put({ id: 1, includeOptionalInExport: false, reportNotes: '', planRevision: PLAN_REVISION })
    return
  }

  if (profile.startDate !== PROTOCOL_START) {
    await db.profile.put({
      ...profile,
      startDate: PROTOCOL_START,
      protocolDays: profile.protocolDays === 32 ? PROTOCOL_DAYS : profile.protocolDays,
    })
    const firstTarget = await db.targets.orderBy('effectiveFrom').first()
    if (firstTarget?.id) await db.targets.update(firstTarget.id, { effectiveFrom: PROTOCOL_START })
  }

  await migratePlan()

  const earlyDays = (await db.days.toArray()).filter((day) => day.date < PROTOCOL_START)
  if (earlyDays.length) await db.days.bulkDelete(earlyDays.map((day) => day.date))
  const earlyMeals = (await db.meals.toArray()).filter((meal) => meal.date < PROTOCOL_START)
  if (earlyMeals.length) await db.meals.bulkDelete(earlyMeals.map((meal) => meal.id!).filter(Boolean))
}

async function migratePlan(): Promise<void> {
  const settings = (await db.settings.get(1)) ?? { id: 1, includeOptionalInExport: false, reportNotes: '' }
  if ((settings.planRevision ?? 1) >= PLAN_REVISION) return

  const profile = await db.profile.get(1)
  if (profile) {
    await db.profile.put({
      ...profile,
      startingWeight: profile.startingWeight === 87 ? 86.6 : profile.startingWeight,
      startingWeeklyAvgWeight: profile.startingWeeklyAvgWeight || 86.6,
      protocolDays: profile.protocolDays === 32 ? PROTOCOL_DAYS : profile.protocolDays,
      phase: 'fatloss',
    })
  }

  const periods = await db.targets.toArray()
  const onlySeed = periods.length === 1 && periods[0]?.calories === 3100 && periods[0]?.source === 'protocol'
  if (onlySeed && periods[0]?.id) {
    await db.targets.update(periods[0].id, {
      ...START_TARGETS,
      phase: 'fatloss',
      note: '1. teden: 2800 kcal, 190 g beljakovin, 397,5 g OH, 50 g maščob.',
    })
  }

  await applyWeekOneFat()

  await db.settings.put({ ...settings, id: 1, planRevision: PLAN_REVISION })
}

async function applyWeekOneFat(): Promise<void> {
  const settings = (await db.settings.get(1)) ?? { id: 1, includeOptionalInExport: false, reportNotes: '' }
  if ((settings.planRevision ?? 1) >= PLAN_REVISION) return
  const profile = await db.profile.get(1)
  if (!profile) return
  const periods = await db.targets.orderBy('effectiveFrom').toArray()
  const untouched = periods.length > 0 && periods.every((period) => period.source === 'protocol' && period.calories === 2800)
  if (untouched) {
    const first = periods[0]
    if (first?.id) {
      await db.targets.update(first.id, {
        ...START_TARGETS,
        effectiveFrom: profile.startDate,
        phase: 'fatloss',
        note: '1. teden: 2800 kcal, 190 g beljakovin, 397,5 g OH, 50 g maščob.',
      })
    }
    const weekTwoFrom = addDays(profile.startDate, 7)
    const hasWeekTwo = periods.some((period) => period.effectiveFrom === weekTwoFrom)
    if (!hasWeekTwo) {
      await db.targets.add({
        ...LEVEL1_TARGETS,
        effectiveFrom: weekTwoFrom,
        phase: 'fatloss',
        source: 'protocol',
        note: 'Od 2. tedna: 2800 kcal, 190 g beljakovin, 330 g OH, 80 g maščob, dokler ne potrdiš spremembe.',
      })
    }
  }
  await db.settings.put({ ...settings, id: 1, planRevision: PLAN_REVISION })
}

export async function getDay(date: string): Promise<DayRecord> {
  return (await db.days.get(date)) ?? emptyDay(date)
}

export async function saveDay(day: DayRecord): Promise<void> {
  await db.days.put(day)
}

export async function exportAll(includePhotos: boolean) {
  const photos = includePhotos ? await db.photos.toArray() : []
  const photoPayload = await Promise.all(
    photos.map(async (p) => ({
      id: p.id,
      date: p.date,
      angle: p.angle,
      mime: p.blob.type || 'image/jpeg',
      data: await blobToBase64(p.blob),
    })),
  )
  return {
    version: 1,
    exportedAt: new Date().toISOString(),
    profile: await db.profile.get(1),
    days: await db.days.toArray(),
    meals: await db.meals.toArray(),
    favorites: await db.favorites.toArray(),
    foods: await db.foods.toArray(),
    recipes: await db.recipes.toArray(),
    workouts: await db.workouts.toArray(),
    templates: await db.templates.toArray(),
    feedback: await db.feedback.toArray(),
    targets: await db.targets.toArray(),
    settings: await db.settings.get(1),
    photos: photoPayload,
  }
}

export async function importAll(payload: unknown): Promise<void> {
  if (!payload || typeof payload !== 'object') throw new Error('Neveljavna datoteka.')
  const data = payload as Record<string, unknown>
  if (!data.profile || !Array.isArray(data.days) || !Array.isArray(data.targets)) {
    throw new Error('Varnostna kopija nima pričakovane strukture.')
  }
  await db.transaction(
    'rw',
    [db.profile, db.days, db.meals, db.favorites, db.foods, db.recipes, db.workouts, db.templates, db.photos, db.feedback, db.targets, db.settings],
    async () => {
      await Promise.all([
        db.profile.clear(),
        db.days.clear(),
        db.meals.clear(),
        db.favorites.clear(),
        db.foods.clear(),
        db.recipes.clear(),
        db.workouts.clear(),
        db.templates.clear(),
        db.photos.clear(),
        db.feedback.clear(),
        db.targets.clear(),
        db.settings.clear(),
      ])
      await db.profile.put(data.profile as Profile)
      await db.days.bulkPut(data.days as DayRecord[])
      if (Array.isArray(data.meals)) await db.meals.bulkPut(data.meals as Meal[])
      if (Array.isArray(data.favorites)) await db.favorites.bulkPut(data.favorites as FavoriteMeal[])
      if (Array.isArray(data.foods)) await db.foods.bulkPut(data.foods as FoodItem[])
      if (Array.isArray(data.recipes)) await db.recipes.bulkPut(data.recipes as Recipe[])
      if (Array.isArray(data.workouts)) await db.workouts.bulkPut(data.workouts as WorkoutSession[])
      if (Array.isArray(data.templates)) await db.templates.bulkPut(data.templates as WorkoutTemplate[])
      if (Array.isArray(data.feedback)) await db.feedback.bulkPut(data.feedback as CoachFeedback[])
      await db.targets.bulkPut(data.targets as TargetPeriod[])
      if (data.settings) await db.settings.put(data.settings as AppSettings)
      if (Array.isArray(data.photos)) {
        for (const raw of data.photos as { date: string; angle: ProgressPhoto['angle']; mime?: string; data: string }[]) {
          if (!raw?.data || !raw.date || !raw.angle) continue
          await db.photos.add({
            date: raw.date,
            angle: raw.angle,
            blob: base64ToBlob(raw.data, raw.mime || 'image/jpeg'),
          })
        }
      }
    },
  )
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => {
      const result = String(reader.result)
      resolve(result.split(',')[1] ?? '')
    }
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(blob)
  })
}

function base64ToBlob(data: string, mime: string): Blob {
  const binary = atob(data)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i)
  return new Blob([bytes], { type: mime })
}
