export type Tab = 'danes' | 'prehrana' | 'napredek' | 'nacrt' | 'porocilo'
export type WorkoutType = 'Upper' | 'Lower' | 'Počitek' | 'Tek' | 'Drugo'
export type NutritionMode = 'totals' | 'meals'
export type PhaseId = 'maintenance' | 'cut' | 'wait' | 'extended' | 'fatloss'
export type MealCategory =
  | 'Zajtrk'
  | 'Kosilo'
  | 'Pred treningom'
  | 'Po treningu'
  | 'Večerja'
  | 'Malica'
  | 'Drugo'
export type PhotoAngle = 'front' | 'side' | 'back'
export type FoodState = 'raw' | 'cooked'
export type RangeKey = '7' | '14' | '28' | '90' | 'all'

export interface Macros {
  calories?: number
  protein?: number
  carbs?: number
  fat?: number
  fiber?: number
}

export interface Targets {
  calories: number
  protein: number
  carbs: number
  fat: number
  fiberMin: number
  fiberMax: number
  stepsMin: number
  stepsMax: number
  sleepMin: number
  sleepMax: number
  creatine: number
  cardioMin: number
  cardioSpeed: number
  cardioIncline: number
}

export interface TargetPeriod extends Targets {
  id?: number
  effectiveFrom: string
  phase: PhaseId
  source: 'protocol' | 'coach' | 'manual' | 'review'
  note?: string
}

export interface Profile {
  id: number
  age: number
  sex: 'male' | 'female'
  heightCm: number
  startingWeight: number
  startingWeeklyAvgWeight: number
  startingWaist: number
  neckCm: number
  thighCm: number
  estimatedBodyFat: number
  bodyFatMin: number
  bodyFatMax: number
  ffm: number
  fatMass: number
  ffmi: number
  adjustedFfmi: number
  bmi: number
  rmr: number
  maintenanceKcal: number
  maintenanceMin: number
  maintenanceMax: number
  trainingYears: number
  trainingFrequency: number
  trainingSplit: string
  avgSteps: number
  stepGoalMin: number
  stepGoalMax: number
  cardioMinutes: number
  cardioSpeed: number
  cardioIncline: number
  sleepMin: number
  sleepMax: number
  creatineTarget: number
  currentCreatineNote: string
  goalText: string
  firstEvalWeight: number
  optionalEvalWeight: number
  startDate: string
  protocolDays: number
  phase: PhaseId
  maintenanceExtendedUntil?: string
  reviewDecision?: 'extend' | 'cut' | 'wait'
  lastBackupAt?: string
}

export interface DayRecord {
  date: string
  morningWeight?: number
  waistCm?: number
  sleepHours?: number
  sleepQuality?: number
  bodyReadiness?: number
  steps?: number
  workoutType?: WorkoutType
  workoutDuration?: number
  cardioMinutes?: number
  cardioSpeed?: number
  cardioIncline?: number
  extraActivity?: string
  creatineG?: number
  waterL?: number
  energy?: number
  hunger?: number
  motivation?: number
  recovery?: number
  muscleFatigue?: number
  workoutQuality?: number
  stress?: number
  libido?: number
  wellbeing?: number
  digestion?: number
  waterRetention?: number
  notes?: string
  nutritionMode: NutritionMode
  totals?: Macros
  nutritionComplete: boolean
  workoutPrefillDismissed?: boolean
}

export interface Meal {
  id?: number
  date: string
  name: string
  time: string
  category: MealCategory
  calories?: number
  protein?: number
  carbs?: number
  fat?: number
  fiber?: number
  notes?: string
}

export interface FavoriteMeal {
  id?: number
  name: string
  category: MealCategory
  calories?: number
  protein?: number
  carbs?: number
  fat?: number
  fiber?: number
  notes?: string
}

export interface FoodItem {
  id?: number
  name: string
  state: FoodState
  kcalPer100: number
  proteinPer100: number
  carbsPer100: number
  fatPer100: number
  fiberPer100: number
}

export interface Recipe {
  id?: number
  name: string
  items: { foodId: number; grams: number }[]
}

export interface ExerciseSet {
  weightKg?: number
  reps?: number
  rir?: number
}

export interface ExerciseLog {
  name: string
  sets: ExerciseSet[]
  notes?: string
}

export interface WorkoutSession {
  id?: number
  date: string
  type: WorkoutType
  durationMin?: number
  exercises: ExerciseLog[]
  notes?: string
}

export interface WorkoutTemplate {
  id?: number
  name: string
  type: 'Upper' | 'Lower'
  exercises: { name: string; defaultSets: number }[]
}

export interface ProgressPhoto {
  id?: number
  date: string
  angle: PhotoAngle
  blob: Blob
}

export interface CoachFeedback {
  id?: number
  date: string
  weekNumber: number
  text: string
  calories?: number
  protein?: number
  carbs?: number
  fat?: number
  fiberMin?: number
  fiberMax?: number
  steps?: number
  cardio?: string
  notes?: string
  reason?: string
  effectiveFrom?: string
}

export interface AppSettings {
  id: number
  includeOptionalInExport: boolean
  reportNotes: string
  planRevision?: number
}

export interface NutritionSnapshot extends Macros {
  mode: NutritionMode
  complete: boolean
  mealCount: number
}
