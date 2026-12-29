import { CALORIE_PRESETS, PROTOCOL_END, expectedWorkout } from '../defaults'
import { estimateTdee, weeklyAnalysis } from '../lib/calc'
import { addDays, formatSI, protocolDay, todayISO } from '../lib/dates'
import { formatDecimal, formatInt, parseDecimal } from '../lib/numbers'
import { phaseLabel, targetsForDate } from '../lib/targets'
import { useStore } from '../store'
import { Card, GhostButton } from '../components/ui'
import { CoachPlanForm } from '../components/CoachPlan'

const WEEK_PLAN = [
  { title: 'Začetno spremljanje', note: '2800 kcal, 190 g beljakovin, 397,5 g OH in 50 g maščob. Kalorij zaradi same teže še ne znižuj.' },
  { title: 'Prva ocena', note: 'Privzeto ostani na 2800 kcal. Izvozi tedensko poročilo in počakaj na dovolj podatkov.' },
  { title: 'Prilagoditev', note: 'Lahko ostaneš na 2800, greš na 2700, povečaš vnos ali vpišeš cilje po meri. Samo po potrditvi.' },
  { title: 'Druga ocena', note: 'Ponovno preglej napredek. 2600 kcal je možnost, ne obvezen korak.' },
]

export function PlanPage() {
  const { profile, days, meals, targets, patchProfile } = useStore()
  const today = todayISO()
  const dayNum = protocolDay(profile.startDate, today)
  const active = targetsForDate(targets, today < profile.startDate ? profile.startDate : today)
  const week = Math.max(1, Math.ceil(Math.max(dayNum, 1) / 7))
  const analysis = weeklyAnalysis(days, meals, profile.startDate, Math.min(week, 4))
  const tdee = estimateTdee(days, meals, profile.startDate, Math.max(1, week - 1), Math.max(2, week))

  return (
    <div className="space-y-4">
      <div className="display text-3xl">Načrt</div>
      <Card>
        <div className="text-muted text-sm">Trenutna faza</div>
        <div className="display text-2xl mt-1">{phaseLabel(active.phase)}</div>
        <p className="text-sm mt-2">Aktivni plan: {active.calories} kcal · {active.protein} g B · {formatDecimal(active.carbs, Number.isInteger(active.carbs) ? 0 : 1)} g OH · {active.fat} g M · vlaknine {active.fiberMin}–{active.fiberMax} g</p>
        <p className="text-muted text-sm mt-2">3100 kcal je začetna ocena maintenance, ne dnevni cilj. Kaloričnih ciljev aplikacija ne spreminja sama.</p>
      </Card>

      <Card className="space-y-3">
        <div className="display text-xl">Prednastavitve</div>
        <p className="text-muted text-sm">To so možnosti, ne tedenski urnik. Lahko ostaneš na 2800 ves mesec.</p>
        {CALORIE_PRESETS.map((preset) => (
          <div key={preset.id} className="rounded-xl border border-line p-3">
            <div className="flex justify-between">
              <div className="font-semibold">{preset.label}</div>
              <div className="text-gold">{preset.targets.calories}</div>
            </div>
            <div className="text-sm text-muted leading-snug">{preset.targets.protein} g B · {preset.targets.carbs} g OH · {preset.targets.fat} g M</div>
            <div className="text-sm text-muted">Vlaknine {preset.targets.fiberMin}–{preset.targets.fiberMax} g</div>
          </div>
        ))}
      </Card>

      <Card className="space-y-3">
        <div className="display text-xl">28-dnevni protokol</div>
        <p className="text-muted text-sm">{formatSI(profile.startDate)} – {formatSI(PROTOCOL_END)}. Po 28. dnevu spremljanje ostane.</p>
        {WEEK_PLAN.map((weekPlan, index) => {
          const from = addDays(profile.startDate, index * 7)
          const to = addDays(from, 6)
          const activeWeek = dayNum >= 1 && Math.min(4, Math.ceil(dayNum / 7)) === index + 1
          return (
            <div key={weekPlan.title} className={`rounded-xl border p-3 ${activeWeek ? 'border-gold' : 'border-line'}`}>
              <div className="text-muted text-xs">Teden {index + 1} · {formatSI(from)} – {formatSI(to)}</div>
              <div className="font-semibold">{weekPlan.title}</div>
              <div className="text-sm mt-1">{index === 0 ? '1. teden: 2800 kcal · 190 g B · 397,5 g OH · 50 g M' : `Trenutni cilj ostane ${active.calories} kcal, dokler ga sam ne potrdiš.`}</div>
              <div className="text-muted text-sm">{weekPlan.note}</div>
            </div>
          )
        })}
      </Card>

      {dayNum >= 7 && (
        <Card className="space-y-2">
          <div className="display text-xl">Tedenska analiza</div>
          <p>Trenutno tedensko povprečje: {formatDecimal(analysis.current.average)} kg ({analysis.current.count} meritev)</p>
          <p>Prejšnje tedensko povprečje: {formatDecimal(analysis.previous?.average)} kg ({analysis.previous?.count ?? 0} meritev)</p>
          <p>Tedenska razlika: {formatDecimal(analysis.change)} kg</p>
          <p>Skupna sprememba: {formatDecimal(analysis.totalChange)} kg</p>
          <p>Tedenska sprememba: {formatDecimal(analysis.percentChange)} %</p>
          <p>Povprečne kalorije: {formatInt(analysis.calories.average)} ({analysis.calories.count} popolnih dni)</p>
          <p>Beljakovine: {formatDecimal(analysis.protein.average)} g</p>
          <p>Ogljikovi hidrati: {formatDecimal(analysis.carbs.average)} g</p>
          <p>Maščobe: {formatDecimal(analysis.fat.average)} g</p>
          <p>Vlaknine: {formatDecimal(analysis.fiber.average)} g</p>
          <p>Koraki: {formatInt(analysis.steps.average)}</p>
          <p>Spanje: {formatDecimal(analysis.sleep.average)} h</p>
          <p>Regeneracija: {formatDecimal(analysis.recovery.average)}</p>
          <p>Lakota: {formatDecimal(analysis.hunger.average)}</p>
          <p>Sprememba pasu: {formatDecimal(analysis.waistChange)} cm</p>
          <p>Treningi: {analysis.trainings}</p>
          <p>Začetna ocena maintenance: {profile.maintenanceKcal} kcal</p>
          <p>Ocena maintenance iz dejanskih podatkov: {tdee.ok ? `${tdee.tdee} kcal` : 'Zbiranje podatkov za oceno maintenance.'}</p>
          <p className="text-muted text-sm">{tdee.completeness}</p>
          <p className="text-muted text-sm">Ciljna izguba je 0,3–0,5 kg na teden. Priporočilo ne spremeni kalorij.</p>
        </Card>
      )}

      <Card className="space-y-2">
        <div className="display text-xl">Tedenski razpored</div>
        {['Ponedeljek Upper', 'Torek Lower', 'Sreda Upper', 'Četrtek Lower', 'Petek Upper', 'Sobota Lower', 'Nedelja počitek'].map((row) => (
          <div key={row}>{row}</div>
        ))}
        <p className="text-muted text-sm">Danes je pričakovan trening: {expectedWorkout(today)}. Na zaslonu Danes označiš Upper, Lower ali počitek.</p>
      </Card>

      <Card className="space-y-2 text-sm">
        <div className="display text-xl">Meritve in beleženje</div>
        <p>Pas izmeri sproščeno pri popku po izdihu, 2–3-krat tedensko. Enkrat na teden ponovi fotografije: spredaj, s strani, zadaj.</p>
        <p>Beleži olje, omake, prigrizke, pijače in mleko v kavi. Surovo in kuhano maso uskladi z zapisom živila.</p>
        <p>Kreatin ohrani pri 5 g. Če odmerek spremeniš, zapiši datum. Teža se lahko premakne zaradi vode.</p>
        <p>Ocenjena telesna maščoba {profile.estimatedBodyFat} % in maintenance {profile.maintenanceKcal} kcal sta oceni, ne medicinski meritvi.</p>
      </Card>

      <CoachPlanForm title="Spremeni prehranski načrt" />

      <Card>
        <div className="display text-xl mb-2">Zgodovina ciljev</div>
        {[...targets].sort((a, b) => b.effectiveFrom.localeCompare(a.effectiveFrom)).map((period) => (
          <div key={period.id} className="border-b border-line py-2 text-sm">
            {formatSI(period.effectiveFrom)} · {period.calories} kcal · {period.protein} B · {period.carbs} OH · {period.fat} M
            <div className="text-muted">{period.note || period.source}</div>
          </div>
        ))}
      </Card>

      <GhostButton
        onClick={async () => {
          const extra = window.prompt('Za koliko dni naj podaljšam protokol?', '7')
          const n = parseDecimal(extra ?? '')
          if (!n || n < 1) return
          await patchProfile({ protocolDays: profile.protocolDays + Math.round(n) })
        }}
      >
        Podaljšaj protokol
      </GhostButton>
    </div>
  )
}
