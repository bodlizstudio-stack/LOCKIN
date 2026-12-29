import type { DayRecord, Profile, Targets, WorkoutTemplate, WorkoutType } from './types'
import { weekdayIndex } from './lib/dates'

export const PROTOCOL_START = '2027-01-05'
export const PROTOCOL_END = '2027-02-01'
export const PROTOCOL_DAYS = 28
export const PLAN_REVISION = 3

export const APP_NAME = 'LOCK IN'
export const APP_SUBTITLE = '28 DAY PROTOCOL'

export const MOTIVATION = [
  'Ne ugibaj. Izmeri.',
  'Doslednost je tvoja prednost.',
  'Danes opravi svoje delo.',
  'Disciplina tudi takrat, ko ni motivacije.',
  'Regeneracija je del napredka.',
  'Vsak dan šteje.',
]

const BASE_TARGETS = {
  fiberMin: 35,
  fiberMax: 40,
  stepsMin: 12000,
  stepsMax: 14000,
  sleepMin: 8,
  sleepMax: 9,
  creatine: 5,
  cardioMin: 15,
  cardioSpeed: 6,
  cardioIncline: 1.5,
}

export const WEEK1_TARGETS: Targets = {
  calories: 2800,
  protein: 190,
  carbs: 397.5,
  fat: 50,
  ...BASE_TARGETS,
}

export const LEVEL1_TARGETS: Targets = {
  calories: 2800,
  protein: 190,
  carbs: 330,
  fat: 80,
  ...BASE_TARGETS,
}

export const LEVEL2_TARGETS: Targets = {
  calories: 2700,
  protein: 190,
  carbs: 316,
  fat: 75,
  ...BASE_TARGETS,
}

export const LEVEL3_TARGETS: Targets = {
  calories: 2600,
  protein: 190,
  carbs: 291,
  fat: 75,
  ...BASE_TARGETS,
}

export const START_TARGETS = WEEK1_TARGETS
export const MAINTENANCE_TARGETS = LEVEL1_TARGETS
export const CUT_TARGETS = LEVEL2_TARGETS

export const CALORIE_PRESETS = [
  { id: '2800', label: '2800 kcal', targets: LEVEL1_TARGETS },
  { id: '2700', label: '2700 kcal', targets: LEVEL2_TARGETS },
  { id: '2600', label: '2600 kcal', targets: LEVEL3_TARGETS },
] as const

export const DEFAULT_PROFILE: Profile = {
  id: 1,
  age: 21,
  sex: 'male',
  heightCm: 183.5,
  startingWeight: 86.6,
  startingWeeklyAvgWeight: 86.6,
  startingWaist: 84,
  neckCm: 41,
  thighCm: 54,
  estimatedBodyFat: 14,
  bodyFatMin: 11,
  bodyFatMax: 17,
  ffm: 74.5,
  fatMass: 12.1,
  ffmi: 22.1,
  adjustedFfmi: 21.9,
  bmi: 25.7,
  rmr: 1950,
  maintenanceKcal: 3100,
  maintenanceMin: 2850,
  maintenanceMax: 3400,
  trainingYears: 5,
  trainingFrequency: 6,
  trainingSplit: 'Upper / Lower',
  avgSteps: 13000,
  stepGoalMin: 12000,
  stepGoalMax: 14000,
  cardioMinutes: 15,
  cardioSpeed: 6,
  cardioIncline: 1.5,
  sleepMin: 8,
  sleepMax: 9,
  creatineTarget: 5,
  currentCreatineNote: 'Prej 8–12 g. Med spremljanjem ohrani 5 g in zapiši vsako spremembo.',
  goalText: 'Zmanjšati maščobo ob ohranjanju mišic, moči in zmogljivosti.',
  firstEvalWeight: 84,
  optionalEvalWeight: 83,
  startDate: PROTOCOL_START,
  protocolDays: PROTOCOL_DAYS,
  phase: 'fatloss',
}

export const WEEKLY_SCHEDULE: Record<number, WorkoutType> = {
  1: 'Upper',
  2: 'Lower',
  3: 'Upper',
  4: 'Lower',
  5: 'Upper',
  6: 'Lower',
  0: 'Počitek',
}

export function expectedWorkout(date: string): WorkoutType {
  return WEEKLY_SCHEDULE[weekdayIndex(date)]
}

export function emptyDay(date: string): DayRecord {
  return {
    date,
    nutritionMode: 'totals',
    nutritionComplete: false,
  }
}

export const DEFAULT_TEMPLATES: WorkoutTemplate[] = [
  {
    name: 'Upper',
    type: 'Upper',
    exercises: [
      { name: 'Potisk s prsi', defaultSets: 2 },
      { name: 'Veslanje', defaultSets: 2 },
      { name: 'Priteg na prsi', defaultSets: 2 },
      { name: 'Stranski dvigi', defaultSets: 2 },
      { name: 'Biceps', defaultSets: 2 },
      { name: 'Triceps', defaultSets: 2 },
    ],
  },
  {
    name: 'Lower',
    type: 'Lower',
    exercises: [
      { name: 'Počep', defaultSets: 2 },
      { name: 'Romunski mrtvi dvig', defaultSets: 2 },
      { name: 'Izteg kolena', defaultSets: 2 },
      { name: 'Upogib kolena', defaultSets: 2 },
      { name: 'Meča', defaultSets: 2 },
    ],
  },
]

export const MEAL_CATEGORIES = [
  'Zajtrk',
  'Kosilo',
  'Pred treningom',
  'Po treningu',
  'Večerja',
  'Malica',
  'Drugo',
] as const

export const SCALE_HELP: Record<string, { low: string; high: string }> = {
  energy: { low: '1 = zelo nizka energija', high: '5 = visoka, stabilna energija' },
  hunger: { low: '1 = skoraj brez lakote', high: '5 = zelo močna lakota' },
  motivation: { low: '1 = težko začnem', high: '5 = pripravljen na delo' },
  recovery: { low: '1 = slabo regeneriran', high: '5 = dobro spočit' },
  muscleFatigue: { low: '1 = mišice sveže', high: '5 = zelo utrujene' },
  workoutQuality: { low: '1 = slaba izvedba', high: '5 = odlična izvedba' },
  stress: { low: '1 = miren dan', high: '5 = zelo visok stres' },
  libido: { low: '1 = nizek', high: '5 = običajen / visok' },
  wellbeing: { low: '1 = slabo počutje', high: '5 = dobro počutje' },
  digestion: { low: '1 = težave', high: '5 = urejena prebava' },
  waterRetention: { low: '1 = ni občutka zadrževanja', high: '5 = izrazito zadrževanje' },
  sleepQuality: { low: '1 = zelo slab spanec', high: '5 = zelo dober spanec' },
  bodyReadiness: { low: '1 = telo ni pripravljeno', high: '10 = telo je popolnoma pripravljeno' },
}

export const CHATGPT_PROMPT = `Deluj kot moj osebni strokovnjak za športno prehrano, fiziologijo in trening za hipertrofijo.

Moj začetni ocenjeni maintenance je 3100 kcal. Program sem začel z 2800 kcal dnevno.

Moj prvi cilj je doseči približno 84 kg ob maksimalnem ohranjanju mišične mase in moči.

Na podlagi priloženih dejanskih podatkov:

1. Oceni moj dejanski maintenance.
2. Izračunaj trend telesne teže.
3. Oceni, koliko spremembe lahko predstavljajo voda, glikogen in maščoba.
4. Oceni hitrost izgubljanja maščobe.
5. Preveri ohranjanje mišične mase in moči.
6. Analiziraj mojo regeneracijo in spanec.
7. Preveri, ali zaužijem dovolj beljakovin.
8. Povej, ali naj ostanem na trenutnih kalorijah, jih zmanjšam za 100 kcal ali povečam.
9. Določi kalorije in makrohranila za naslednjih sedem dni.
10. Povej, ali potrebujem spremembe pri kardiu, korakih ali treningu.
11. Opozori me na morebitne znake prenizkega energijskega vnosa.
12. Oceni, koliko časa približno še potrebujem do prvega cilja.

Bodi objektiven in znanstveno utemeljen.
Ne zmanjšuj kalorij brez zadostnih dokazov.
Ne izmišljaj manjkajočih podatkov.
Upoštevaj vse prejšnje prilagoditve načrta.`
