import type { DayRecord, Meal, Profile, TargetPeriod } from '../types'
import { protocolDay } from './dates'
import { consecutiveTrainingDays, weeklyAnalysis, weeklyWeight } from './calc'

export function smartFeedback(
  profile: Profile,
  days: DayRecord[],
  _meals: Meal[],
  _periods: TargetPeriod[],
  today: string,
): string[] {
  const notes: string[] = []
  const dayNum = protocolDay(profile.startDate, today)
  const thisWeek = Math.max(1, Math.ceil(Math.max(dayNum, 1) / 7))
  const recoveryWarning = recoveryOrStrengthDeclining(days, today)

  if (recoveryWarning) notes.push(recoveryWarning)

  if (dayNum < 1) {
    notes.push('Protokol se še ni začel. Cilj je 2800 kcal, ko začneš beležiti.')
    return notes
  }

  if (dayNum <= 7) {
    notes.push('Prvi teden je za spremljanje. Sprememba teže je lahko voda, glikogen ali vsebina prebavil. Kalorij zaradi same teže še ne znižuj.')
  } else if (thisWeek >= 2) {
    const analysis = weeklyAnalysis(days, _meals, profile.startDate, thisWeek)
    const change = analysis.change
    const loss = change !== undefined ? -change : undefined
    const waistStable = analysis.waistChange !== undefined && Math.abs(analysis.waistChange) < 0.3
    const waistDown = analysis.waistChange !== undefined && analysis.waistChange <= -0.3
    const previousLoss = previousWeeklyLoss(days, profile.startDate, thisWeek)

    if (loss !== undefined && Math.abs(change ?? 0) < 0.2 && waistDown) {
      notes.push('Obseg pasu se zmanjšuje. Trenutno ni potrebe po dodatnem znižanju kalorij.')
    } else if (
      !recoveryWarning &&
      loss !== undefined &&
      loss < 0.2 &&
      previousLoss !== undefined &&
      previousLoss < 0.2 &&
      waistStable
    ) {
      notes.push('Napredek je počasnejši od načrtovanega. Preveri natančnost beleženja prehrane. Razmisli o zmanjšanju vnosa za 100 kcal.')
    } else if (loss !== undefined && loss >= 0.2 && loss < 0.3) {
      notes.push('Napredek je nekoliko počasnejši. Preveri spremembo obsega pasu in regeneracijo.')
    } else if (loss !== undefined && loss >= 0.3 && loss <= 0.5) {
      notes.push('Odličen napredek. Ohrani trenutni kalorični vnos.')
    } else if (loss !== undefined && loss > 0.5 && loss <= 0.6) {
      notes.push('Napredek je hitrejši. Spremljaj moč, lakoto in regeneracijo.')
    } else if (!recoveryWarning && loss !== undefined && loss > 0.6 && dayNum >= 14) {
      notes.push('Izguba teže je hitra. Preveri regeneracijo in razmisli o povečanju vnosa za 100–150 kcal.')
    }
  }

  const streak = consecutiveTrainingDays(days, today)
  if (streak >= 9) {
    notes.push('Treniraš že 9 ali več dni zapored. Vključi dan počitka. Počitek je del napredka.')
  } else if (streak > 6) {
    notes.push('Treniraš več kot šest dni zapored. Razmisli o načrtovanem počitku.')
  }

  const creatine = days.filter((d) => d.date <= today && d.creatineG !== undefined).slice(-5)
  if (creatine.some((d) => (d.creatineG ?? 5) !== profile.creatineTarget)) {
    notes.push('Odmerek kreatina se je spremenil. Teža se lahko premakne zaradi vode, ne zaradi maščobe.')
  }

  if (!notes.length) notes.push('Nadaljuj z beleženjem. Odločitve sprejemaj iz večdnevnega trenda, ne iz enega tehtanja.')
  notes.push('Priporočila kalorij ne spremenijo. Vsaka sprememba potrebuje tvojo potrditev.')
  return notes
}

function previousWeeklyLoss(days: DayRecord[], start: string, week: number) {
  if (week < 3) return undefined
  const earlier = weeklyWeight(days, start, week - 2)
  const previous = weeklyWeight(days, start, week - 1)
  if (earlier.average === undefined || previous.average === undefined) return undefined
  return earlier.average - previous.average
}

function recoveryOrStrengthDeclining(days: DayRecord[], today: string) {
  const recent = days.filter((d) => d.date <= today).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 4)
  const lowRecovery = recent.filter((d) => (d.recovery ?? 5) <= 2 || (d.energy ?? 5) <= 2 || (d.sleepHours ?? 9) < 7)
  const quality = recent.map((d) => d.workoutQuality).filter((v): v is number => v !== undefined)
  const qualityDrop = quality.length >= 3 && quality[0] <= 2 && quality[1] <= 2 && quality[2] <= 2
  if (lowRecovery.length >= 3 || qualityDrop) {
    return 'Zaznano je slabšanje regeneracije ali moči. Pred dodatnim zmanjšanjem kalorij preveri spanje, trening in energijski vnos.'
  }
  return undefined
}

export function sevenDaySummary(days: DayRecord[], today: string) {
  return weeklyWeight(days, today, 1)
}
