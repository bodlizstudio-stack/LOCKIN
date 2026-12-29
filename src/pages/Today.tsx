import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useEffect } from 'react'
import { MOTIVATION, PROTOCOL_END, SCALE_HELP, expectedWorkout } from '../defaults'
import { sevenDayWeight } from '../lib/calc'
import { dailyChecklist, calorieDisciplineNote, completionPct } from '../lib/checklist'
import { addDays, diffDays, formatLongSI, formatSI, protocolDay } from '../lib/dates'
import { smartFeedback } from '../lib/feedback'
import { formatDecimal, formatInt } from '../lib/numbers'
import { activeNutrition, pct, remaining } from '../lib/nutrition'
import { phaseLabel, targetsForDate } from '../lib/targets'
import { useStore } from '../store'
import type { WorkoutType } from '../types'
import { Bar, Card, GhostButton, NumField, PrimaryButton, Saved, Scale } from '../components/ui'

const TYPES: WorkoutType[] = ['Upper', 'Lower', 'Počitek', 'Tek', 'Drugo']

export function TodayPage() {
  const { day, profile, selectedDate, setSelectedDate, patchDay, days, meals, dayMeals, targets, savedAt, setTab, setNutritionIntent } = useStore()
  const dayNum = protocolDay(profile.startDate, selectedDate)
  const shownDay = Math.max(0, dayNum)
  const progress = Math.max(0, Math.min(100, (Math.min(shownDay, profile.protocolDays) / profile.protocolDays) * 100))
  const activeTargets = targetsForDate(targets, selectedDate < profile.startDate ? profile.startDate : selectedDate)
  const nutrition = activeNutrition(day, dayMeals)
  const avg7 = sevenDayWeight(days, selectedDate)
  const checks = dailyChecklist(day, nutrition, activeTargets)
  const message = MOTIVATION[Math.abs(shownDay) % MOTIVATION.length]
  const notes = smartFeedback(profile, days, meals, targets, selectedDate)
  const calorieNote = calorieDisciplineNote(nutrition.calories, activeTargets.calories, day.nutritionComplete)
  const locked = selectedDate < profile.startDate
  const review = nextReview(profile.startDate, selectedDate, profile.protocolDays)

  useEffect(() => {
    if (locked) return
    if (!day.workoutType) {
      void patchDay({ workoutType: expectedWorkout(selectedDate) })
    }
  }, [selectedDate, locked])

  const scrollTo = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'center' })

  return (
    <div className="space-y-4">
      <div>
        <div className="display text-4xl text-gold">
          {dayNum < 1 ? 'ŠE NI ZAČETKA' : `DAN ${String(dayNum).padStart(2, '0')} / ${profile.protocolDays}`}
        </div>
        <div className="text-muted">{formatLongSI(selectedDate)}</div>
        <div className="mt-1">{phaseLabel(activeTargets.phase)}</div>
        <div className="text-gold mt-1">Aktivni plan: {activeTargets.calories} kcal</div>
        <div className="text-gold mt-2">{message}</div>
      </div>

      {locked && (
        <Card>
          <div className="display text-xl text-gold">Protokol se začne {formatSI(profile.startDate)}</div>
          <p className="mt-2">Do takrat se nič ne vpisuje. Beleženje teče od {formatSI(profile.startDate)} do {formatSI(PROTOCOL_END)}. Po 28. dnevu spremljanje ostane.</p>
        </Card>
      )}

      <div className="flex items-center gap-2">
        <button type="button" className="w-11 h-11 rounded-xl border border-line grid place-items-center" onClick={() => setSelectedDate(addDays(selectedDate, -1))}>
          <ChevronLeft />
        </button>
        <input type="date" value={selectedDate} onChange={(e) => setSelectedDate(e.target.value)} />
        <button type="button" className="w-11 h-11 rounded-xl border border-line grid place-items-center" onClick={() => setSelectedDate(addDays(selectedDate, 1))}>
          <ChevronRight />
        </button>
      </div>

      <Card>
        <div className="text-muted text-sm">Današnje kalorije</div>
        <div className="display text-4xl mt-1">
          {locked ? '—' : formatInt(nutrition.calories)} / {activeTargets.calories} kcal
        </div>
        <div className="text-muted mt-1">Preostane: {locked ? activeTargets.calories : formatInt(remaining(activeTargets.calories, nutrition.calories))} kcal</div>
        {!locked && !day.nutritionComplete && <div className="text-warn text-sm mt-2">Prehrana še ni zaključena. Nepopoln dan se ne šteje kot nizek vnos.</div>}
        <div className="space-y-3 mt-4">
          <Macro label="Beljakovine" value={locked ? undefined : nutrition.protein} target={`${activeTargets.protein}`} unit="g" />
          <Macro label="Ogljikovi hidrati" value={locked ? undefined : nutrition.carbs} target={formatDecimal(activeTargets.carbs, Number.isInteger(activeTargets.carbs) ? 0 : 1)} unit="g" barTarget={activeTargets.carbs} />
          <Macro label="Maščobe" value={locked ? undefined : nutrition.fat} target={`${activeTargets.fat}`} unit="g" />
          <Macro label="Vlaknine" value={locked ? undefined : nutrition.fiber} target={`${activeTargets.fiberMin}–${activeTargets.fiberMax}`} unit="g" barTarget={activeTargets.fiberMin} />
        </div>
      </Card>

      <div className="grid grid-cols-2 gap-3">
        <Card>
          <div className="text-muted text-sm">Današnja teža</div>
          <div className="display text-3xl">{locked ? '—' : formatDecimal(day.morningWeight)} kg</div>
        </Card>
        <Card>
          <div className="text-muted text-sm">7-dnevno povprečje</div>
          <div className="display text-3xl">{locked ? '—' : formatDecimal(avg7.average)} kg</div>
          <div className="text-muted text-xs">{locked ? '—' : avg7.count} meritev</div>
        </Card>
        <Card>
          <div className="text-muted text-sm">Začetna teža</div>
          <div className="display text-3xl">{formatDecimal(profile.startingWeight)} kg</div>
        </Card>
        <Card>
          <div className="text-muted text-sm">Prvi cilj</div>
          <div className="display text-3xl">{formatDecimal(profile.firstEvalWeight)} kg</div>
        </Card>
        <Card>
          <div className="text-muted text-sm">Koraki</div>
          <div className="display text-2xl">{locked ? '—' : formatInt(day.steps)}</div>
          <div className="text-muted text-xs">{activeTargets.stepsMin.toLocaleString('sl-SI')}–{activeTargets.stepsMax.toLocaleString('sl-SI')}</div>
        </Card>
        <Card>
          <div className="text-muted text-sm">Trening</div>
          <div className="display text-2xl">{locked ? '—' : (day.workoutType ?? expectedWorkout(selectedDate))}</div>
          <div className="text-muted text-xs">Upper / Lower / Počitek</div>
        </Card>
      </div>

      <Card>
        <div className="text-muted text-sm">Naslednji pregled napredka</div>
        <div className="display text-2xl mt-1">{review.title}</div>
        <p className="text-muted text-sm mt-1">{review.detail}</p>
      </Card>

      {locked ? null : (
      <>
      <Card>
        <div className="text-muted text-sm mb-2">Napredek protokola</div>
        <Bar value={progress} />
      </Card>

      <div className="space-y-2">
        <PrimaryButton onClick={() => { setNutritionIntent('meals'); setTab('prehrana') }}>+ Dodaj obrok</PrimaryButton>
        <GhostButton onClick={() => scrollTo('jutro')}>+ Vpiši težo</GhostButton>
        <GhostButton onClick={() => { setNutritionIntent('totals'); setTab('prehrana') }}>+ Vpiši dnevne kalorije</GhostButton>
        <GhostButton onClick={() => scrollTo('trening')}>+ Zabeleži trening</GhostButton>
        <GhostButton onClick={() => scrollTo('vecer')}>+ Večerni pregled</GhostButton>
      </div>

      <Card>
        <div className="flex justify-between mb-3">
          <div className="display text-xl">Disciplina</div>
          <div className="text-gold font-bold">{completionPct(checks)} %</div>
        </div>
        <div className="space-y-2">
          {checks.map((item) => (
            <div key={item.id} className="flex justify-between text-sm">
              <span>{item.label}</span>
              <span className={item.done ? 'text-ok' : 'text-muted'}>{item.done ? '✓' : '—'}</span>
            </div>
          ))}
        </div>
        {calorieNote && <div className="text-warn text-sm mt-3">{calorieNote}</div>}
      </Card>

      <Card className="space-y-3" >
        <div id="jutro" className="display text-xl">Jutro</div>
        <p className="text-muted text-sm">Stehtaj se po prebujanju in stranišču, pred jedjo in pitjem, na isti tehtnici.</p>
        <NumField label="Jutranja teža (kg)" value={day.morningWeight} onChange={(v) => void patchDay({ morningWeight: v })} />
        <NumField label="Obseg pasu (cm, neobvezno)" value={day.waistCm} onChange={(v) => void patchDay({ waistCm: v })} />
        <NumField label="Spanje (ure)" value={day.sleepHours} onChange={(v) => void patchDay({ sleepHours: v })} />
        <Scale
          label="Pripravljenost telesa"
          value={day.bodyReadiness}
          onChange={(v) => void patchDay({ bodyReadiness: v })}
          low={SCALE_HELP.bodyReadiness.low}
          high={SCALE_HELP.bodyReadiness.high}
          max={10}
        />
      </Card>

      <Card className="space-y-3">
        <div id="trening" className="display text-xl">Dnevna aktivnost</div>
        <NumField label="Koraki" value={day.steps} inputMode="numeric" onChange={(v) => void patchDay({ steps: v })} />
        <p className="text-muted text-xs">Koraki se shranijo za mesečni povzetek. Cilj ostaja 12.000–14.000.</p>
        <NumField label="Kreatin (g)" value={day.creatineG} onChange={(v) => void patchDay({ creatineG: v })} />
        <label className="block">
          <div className="text-muted text-sm mb-1">Trening</div>
          <select value={day.workoutType ?? expectedWorkout(selectedDate)} onChange={(e) => void patchDay({ workoutType: e.target.value as WorkoutType })}>
            {TYPES.map((type) => (
              <option key={type}>{type}</option>
            ))}
          </select>
        </label>
        <p className="text-muted text-xs">Označi, kaj si delal ta dan: Upper, Lower ali počitek.</p>
        <div className="pt-1">
          <div className="text-muted text-sm mb-2">Kardio (neobvezno, spremeniš če hočeš)</div>
          <div className="space-y-3">
            <NumField label="Kardio (minute)" value={day.cardioMinutes} inputMode="numeric" onChange={(v) => void patchDay({ cardioMinutes: v })} />
            <NumField label="Hitrost kardia (km/h)" value={day.cardioSpeed} onChange={(v) => void patchDay({ cardioSpeed: v })} />
            <NumField label="Naklon kardia (%)" value={day.cardioIncline} onChange={(v) => void patchDay({ cardioIncline: v })} />
          </div>
          <p className="text-muted text-xs mt-2">Če so koraki s steze že v števcu korakov, jih ne štej še enkrat.</p>
        </div>
      </Card>

      <Card className="space-y-4">
        <div id="vecer" className="display text-xl">Večerni pregled</div>
        <Scale label="Energija" value={day.energy} onChange={(v) => void patchDay({ energy: v })} low={SCALE_HELP.energy.low} high={SCALE_HELP.energy.high} />
        <Scale label="Lakota" value={day.hunger} onChange={(v) => void patchDay({ hunger: v })} low={SCALE_HELP.hunger.low} high={SCALE_HELP.hunger.high} />
        <Scale label="Motivacija" value={day.motivation} onChange={(v) => void patchDay({ motivation: v })} low={SCALE_HELP.motivation.low} high={SCALE_HELP.motivation.high} />
        <Scale label="Regeneracija" value={day.recovery} onChange={(v) => void patchDay({ recovery: v })} low={SCALE_HELP.recovery.low} high={SCALE_HELP.recovery.high} />
        <Scale label="Mišična utrujenost" value={day.muscleFatigue} onChange={(v) => void patchDay({ muscleFatigue: v })} low={SCALE_HELP.muscleFatigue.low} high={SCALE_HELP.muscleFatigue.high} />
        <Scale label="Kakovost treninga" value={day.workoutQuality} onChange={(v) => void patchDay({ workoutQuality: v })} low={SCALE_HELP.workoutQuality.low} high={SCALE_HELP.workoutQuality.high} />
        <Scale label="Stres" value={day.stress} onChange={(v) => void patchDay({ stress: v })} low={SCALE_HELP.stress.low} high={SCALE_HELP.stress.high} />
        <Scale label="Libido (neobvezno)" value={day.libido} onChange={(v) => void patchDay({ libido: v })} low={SCALE_HELP.libido.low} high={SCALE_HELP.libido.high} />
        <Scale label="Splošno počutje (neobvezno)" value={day.wellbeing} onChange={(v) => void patchDay({ wellbeing: v })} low={SCALE_HELP.wellbeing.low} high={SCALE_HELP.wellbeing.high} />
        <Scale label="Prebava (neobvezno)" value={day.digestion} onChange={(v) => void patchDay({ digestion: v })} low={SCALE_HELP.digestion.low} high={SCALE_HELP.digestion.high} />
        <Scale label="Zadrževanje vode (neobvezno)" value={day.waterRetention} onChange={(v) => void patchDay({ waterRetention: v })} low={SCALE_HELP.waterRetention.low} high={SCALE_HELP.waterRetention.high} />
      </Card>

      <Card>
        <div className="display text-xl mb-2">Današnje opombe</div>
        <textarea
          rows={5}
          value={day.notes ?? ''}
          placeholder="Danes sem imel zelo dober trening."
          onChange={(e) => void patchDay({ notes: e.target.value })}
        />
      </Card>

      <Card>
        <div className="display text-xl mb-2">Povratna informacija</div>
        <div className="space-y-2 text-sm">
          {notes.map((note) => (
            <p key={note}>{note}</p>
          ))}
        </div>
      </Card>

      <Saved at={savedAt} />
      </>
      )}
    </div>
  )
}

function nextReview(startDate: string, selectedDate: string, protocolDays: number) {
  const dayNum = protocolDay(startDate, selectedDate)
  if (dayNum < 1) {
    const daysLeft = Math.max(0, diffDays(selectedDate, startDate))
    return { title: `${daysLeft} dni do začetka`, detail: 'Prvi pregled je po 7. dnevu. Kalorije se ne znižajo same.' }
  }
  const checkpoints = [7, 14, 21, 28]
  const next = checkpoints.find((point) => dayNum <= point)
  if (!next || dayNum > protocolDays) {
    return { title: 'Spremljanje ostaja', detail: '28 dni je mimo. Podatki ostanejo, kalorije se ne spremenijo same.' }
  }
  const daysLeft = next - dayNum
  return {
    title: daysLeft === 0 ? 'Pregled je danes' : `${daysLeft} dni do pregleda`,
    detail: `Naslednji pregled je ${next}. dan. To je opomnik, ne samodejno znižanje kalorij.`,
  }
}

function Macro({
  label,
  value,
  target,
  unit,
  barTarget,
}: {
  label: string
  value?: number
  target: string
  unit: string
  barTarget?: number
}) {
  const numericTarget = barTarget ?? Number(target)
  return (
    <div>
      <div className="flex justify-between text-sm mb-1">
        <span>{label}</span>
        <span className="text-muted">
          {formatDecimal(value, 0)} / {target} {unit}
        </span>
      </div>
      <Bar value={pct(value, numericTarget)} />
    </div>
  )
}
