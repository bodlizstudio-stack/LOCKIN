import { APP_NAME, CHATGPT_PROMPT } from '../defaults'
import type { CoachFeedback, DayRecord, Meal, Profile, TargetPeriod } from '../types'
import { addDays, eachDate, formatSI, lastNDates, protocolDay, todayISO } from './dates'
import { formatDecimal, formatInt } from './numbers'
import {
  averageCompleteNutrition,
  averageMetric,
  estimateTdee,
  nutritionForDay,
  sevenDayWeight,
  weeklyWeight,
} from './calc'
import { phaseLabel, targetsForDate } from './targets'

export interface ReportOptions {
  daysCount: number | 'all'
  includeOptional: boolean
  extraNotes: string
}

export function buildReport(
  profile: Profile,
  days: DayRecord[],
  meals: Meal[],
  periods: TargetPeriod[],
  feedback: CoachFeedback[],
  options: ReportOptions,
): string {
  const today = todayISO()
  const allDates = [...new Set([...days.map((d) => d.date), ...meals.map((m) => m.date), today])].sort()
  const start = options.daysCount === 'all' ? (allDates[0] ?? profile.startDate) : lastNDates(today, options.daysCount)[0]
  const dates = eachDate(start, today)
  const dayNum = protocolDay(profile.startDate, today)
  const targets = targetsForDate(periods, today)
  const bundles = dates.map((date) => ({
    day: days.find((d) => d.date === date) ?? { date, nutritionMode: 'totals' as const, nutritionComplete: false },
    meals: meals.filter((m) => m.date === date),
  }))
  const week = Math.max(1, Math.ceil(Math.max(dayNum, 1) / 7))
  const wNow = weeklyWeight(days, profile.startDate, week)
  const wPrev = week > 1 ? weeklyWeight(days, profile.startDate, week - 1) : undefined
  const kcal = averageCompleteNutrition(bundles, dates, (s) => s.calories)
  const protein = averageCompleteNutrition(bundles, dates, (s) => s.protein)
  const carbs = averageCompleteNutrition(bundles, dates, (s) => s.carbs)
  const fat = averageCompleteNutrition(bundles, dates, (s) => s.fat)
  const fiber = averageCompleteNutrition(bundles, dates, (s) => s.fiber)
  const steps = averageMetric(bundles.map((b) => b.day), dates, (d) => d.steps)
  const sleep = averageMetric(bundles.map((b) => b.day), dates, (d) => d.sleepHours)
  const hunger = averageMetric(bundles.map((b) => b.day), dates, (d) => d.hunger)
  const energy = averageMetric(bundles.map((b) => b.day), dates, (d) => d.energy)
  const recovery = averageMetric(bundles.map((b) => b.day), dates, (d) => d.recovery)
  const trainings = bundles.filter((b) => b.day.workoutType && b.day.workoutType !== 'Počitek').length
  const rests = bundles.filter((b) => b.day.workoutType === 'Počitek').length
  const weighIns = bundles.filter((b) => b.day.morningWeight !== undefined).length
  const completeFood = bundles.filter((b) => b.day.nutritionComplete).length
  const tdee = week > 1 ? estimateTdee(days, meals, profile.startDate, week - 1, week) : estimateTdee(days, meals, profile.startDate, 1, 2)
  const avg7 = sevenDayWeight(days, today)
  const waistNow = [...days].filter((d) => d.date <= today && d.waistCm !== undefined).sort((a, b) => b.date.localeCompare(a.date))[0]?.waistCm
  const waistPrev = [...days].filter((d) => d.date <= addDays(today, -7) && d.waistCm !== undefined).sort((a, b) => b.date.localeCompare(a.date))[0]?.waistCm
  const weeklyChange = wNow.average !== undefined && wPrev?.average !== undefined ? wNow.average - wPrev.average : undefined
  const weeklyPercent = weeklyChange !== undefined && wPrev?.average ? (weeklyChange / wPrev.average) * 100 : undefined

  const lines: string[] = [
    '=================================',
    'OSEBNO FITNES POROČILO',
    '=================================',
    '',
    `Aplikacija: ${APP_NAME}`,
    `Obdobje: ${formatSI(start)} – ${formatSI(today)}`,
    `Dan programa: ${dayNum < 1 ? 'še ni začet' : `${dayNum} / ${profile.protocolDays}`}`,
    `Trenutna faza: ${phaseLabel(targets.phase)}`,
    '',
    'OSEBNI PODATKI',
    '',
    `Starost: ${profile.age}`,
    `Višina: ${formatDecimal(profile.heightCm)} cm`,
    `Začetna teža: ${formatDecimal(profile.startingWeight)} kg`,
    `Začetni obseg pasu: ${formatDecimal(profile.startingWaist)} cm`,
    `Ocenjena telesna maščoba: ${formatDecimal(profile.estimatedBodyFat, 0)} % (razpon ${profile.bodyFatMin}–${profile.bodyFatMax} %, ocena, ne meritev)`,
    `Začetna ocena maintenance: ${profile.maintenanceKcal} kcal (razpon ${profile.maintenanceMin}–${profile.maintenanceMax}, ocena)`,
    `Trenutni kalorični cilj: ${targets.calories} kcal`,
    `Trenutni cilji makrohranil: ${targets.protein} g B · ${formatDecimal(targets.carbs, Number.isInteger(targets.carbs) ? 0 : 1)} g OH · ${targets.fat} g M · vlaknine ${targets.fiberMin}–${targets.fiberMax} g`,
    `Cilj programa: ${profile.goalText}`,
    '',
    'ZGODOVINA KALORIČNIH CILJEV',
    '',
    ...[...periods].sort((a, b) => a.effectiveFrom.localeCompare(b.effectiveFrom)).map((period) => `${formatSI(period.effectiveFrom)} · ${period.calories} kcal · ${period.protein} B · ${period.carbs} OH · ${period.fat} M · ${period.note || period.source}`),
    '',
    'TEDENSKA POVPREČJA',
    '',
    `Povprečna teža: ${formatDecimal(wNow.average)} kg (${wNow.count} meritev)`,
    `Prejšnje tedensko povprečje: ${formatDecimal(wPrev?.average)} kg`,
    `Sprememba teže: ${formatDecimal(weeklyChange)} kg`,
    `Tedenska sprememba: ${formatDecimal(weeklyPercent)} %`,
    `Sprememba pasu: ${waistNow !== undefined && waistPrev !== undefined ? formatDecimal(waistNow - waistPrev) : '—'} cm`,
    `7-dnevno povprečje: ${formatDecimal(avg7.average)} kg (${avg7.count} meritev)`,
    `Povprečne kalorije: ${formatInt(kcal.average)} (${kcal.count} popolnih dni)`,
    `Povprečne beljakovine: ${formatDecimal(protein.average)} g`,
    `Povprečni ogljikovi hidrati: ${formatDecimal(carbs.average)} g`,
    `Povprečne maščobe: ${formatDecimal(fat.average)} g`,
    `Povprečne vlaknine: ${formatDecimal(fiber.average)} g`,
    `Povprečni koraki: ${formatInt(steps.average)}`,
    `Povprečno spanje: ${formatDecimal(sleep.average)} h`,
    `Povprečna lakota: ${formatDecimal(hunger.average)}`,
    `Povprečna energija: ${formatDecimal(energy.average)}`,
    `Povprečna regeneracija: ${formatDecimal(recovery.average)}`,
    '',
    `Število treningov: ${trainings}`,
    `Število dni počitka: ${rests}`,
    `Število popolnih prehranskih vnosov: ${completeFood}`,
    `Število tehtanj: ${weighIns}`,
    '',
    'DNEVNI PODATKI',
    '',
  ]

  for (const bundle of bundles) {
    const n = nutritionForDay(bundle.day, bundle.meals)
    const d = bundle.day
    lines.push(`Datum: ${formatSI(d.date)}`)
    lines.push(`Jutranja teža: ${formatDecimal(d.morningWeight)} kg`)
    lines.push(`Kalorije: ${n.calories !== undefined ? formatInt(n.calories) : '—'}${d.nutritionComplete ? '' : ' (dan ni zaključen)'}`)
    lines.push(`Beljakovine: ${formatDecimal(n.protein)} g`)
    lines.push(`Ogljikovi hidrati: ${formatDecimal(n.carbs)} g`)
    lines.push(`Maščobe: ${formatDecimal(n.fat)} g`)
    lines.push(`Vlaknine: ${formatDecimal(n.fiber)} g`)
    lines.push(`Koraki: ${formatInt(d.steps)}`)
    lines.push(`Trening: ${d.workoutType ?? '—'}`)
    lines.push(`Trajanje: ${d.workoutDuration !== undefined ? `${d.workoutDuration} min` : '—'}`)
    lines.push(`Kardio: ${d.cardioMinutes !== undefined ? `${d.cardioMinutes} min, ${formatDecimal(d.cardioSpeed)} km/h, ${formatDecimal(d.cardioIncline)} %` : '—'}`)
    lines.push(`Spanje: ${formatDecimal(d.sleepHours)} h`)
    lines.push(`Pripravljenost telesa: ${d.bodyReadiness ?? '—'}`)
    lines.push(`Kreatin: ${formatDecimal(d.creatineG)} g`)
    lines.push(`Kakovost treninga: ${d.workoutQuality ?? '—'}`)
    lines.push(`Obseg pasu: ${formatDecimal(d.waistCm)} cm`)
    lines.push(`Lakota: ${d.hunger ?? '—'}`)
    lines.push(`Energija: ${d.energy ?? '—'}`)
    lines.push(`Regeneracija: ${d.recovery ?? '—'}`)
    lines.push(`Stres: ${d.stress ?? '—'}`)
    if (options.includeOptional) {
      lines.push(`Libido: ${d.libido ?? '—'}`)
      lines.push(`Počutje: ${d.wellbeing ?? '—'}`)
      lines.push(`Prebava: ${d.digestion ?? '—'}`)
      lines.push(`Zadrževanje vode: ${d.waterRetention ?? '—'}`)
    }
    lines.push(`Opombe: ${d.notes?.trim() || '—'}`)
    lines.push('')
  }

  lines.push('TRENINGI', '')
  const loggedTrainings = bundles.filter((b) => b.day.workoutType)
  if (!loggedTrainings.length) lines.push('Ni označenih treningov v tem obdobju.')
  for (const bundle of loggedTrainings) {
    lines.push(`${formatSI(bundle.day.date)} · ${bundle.day.workoutType}`)
  }

  lines.push('', 'OCENA ENERGIJSKE PORABE', '')
  lines.push(`Začetna ocena maintenance: ${profile.maintenanceKcal} kcal`)
  if (tdee.ok) {
    lines.push(`Ocena maintenance iz dejanskih podatkov: ${tdee.tdee} kcal`)
    lines.push(`Obdobje izračuna: teden ${tdee.weekA} in teden ${tdee.weekB}`)
    lines.push(`Povprečni dejanski vnos: ${tdee.avgIntake} kcal`)
    lines.push(`Sprememba teže: ${formatDecimal(tdee.weightChange)} kg`)
  } else {
    lines.push('Ocena maintenance iz dejanskih podatkov: Zbiranje podatkov za oceno maintenance.')
  }
  lines.push(`Popolnost podatkov: ${tdee.completeness ?? '—'}`)
  lines.push('Voda, glikogen in vsebina prebavil lahko premaknejo težo. To ni potrjena izguba maščobe.')
  lines.push(`Možne omejitve: ${tdee.limitations.join(' ')}`)
  lines.push('')
  lines.push('PREJŠNJE POVRATNE INFORMACIJE', '')
  if (!feedback.length) lines.push('Ni shranjenih odgovorov trenerja.')
  for (const item of [...feedback].sort((a, b) => a.date.localeCompare(b.date))) {
    lines.push(`${formatSI(item.date)} · teden ${item.weekNumber}`)
    lines.push(item.text)
    if (item.reason) lines.push(`Razlog: ${item.reason}`)
    lines.push('')
  }
  lines.push('MOJE DODATNE OPOMBE', '')
  lines.push(options.extraNotes.trim() || '—')
  lines.push('')
  lines.push(CHATGPT_PROMPT)
  return lines.join('\n')
}

export function downloadText(filename: string, content: string, mime: string) {
  const blob = new Blob([content], { type: mime })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}

export function toCSV(days: DayRecord[], meals: Meal[]): string {
  const header = [
    'datum',
    'teza',
    'pas',
    'kalorije',
    'beljakovine',
    'ogljikovi_hidrati',
    'mascobe',
    'vlaknine',
    'prehrana_zakljucena',
    'koraki',
    'trening',
    'trajanje',
    'kardio_min',
    'spanje',
    'pripravljenost_telesa',
    'kreatin',
    'lakota',
    'energija',
    'regeneracija',
    'stres',
    'opombe',
  ]
  const dates = [...new Set([...days.map((d) => d.date), ...meals.map((m) => m.date)])].sort()
  const rows = dates.map((date) => {
    const day = days.find((d) => d.date === date) ?? { date, nutritionMode: 'totals' as const, nutritionComplete: false }
    const n = nutritionForDay(day, meals.filter((m) => m.date === date))
    return [
      date,
      day.morningWeight ?? '',
      day.waistCm ?? '',
      n.calories ?? '',
      n.protein ?? '',
      n.carbs ?? '',
      n.fat ?? '',
      n.fiber ?? '',
      day.nutritionComplete ? 'da' : 'ne',
      day.steps ?? '',
      day.workoutType ?? '',
      day.workoutDuration ?? '',
      day.cardioMinutes ?? '',
      day.sleepHours ?? '',
      day.bodyReadiness ?? '',
      day.creatineG ?? '',
      day.hunger ?? '',
      day.energy ?? '',
      day.recovery ?? '',
      day.stress ?? '',
      (day.notes ?? '').replaceAll('"', '""'),
    ]
      .map((v) => `"${String(v)}"`)
      .join(',')
  })
  return [header.join(','), ...rows].join('\n')
}
