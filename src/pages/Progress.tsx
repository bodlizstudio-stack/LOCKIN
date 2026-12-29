import { useMemo, useState } from 'react'
import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { db } from '../db'
import { averageMetric, dashboardStats, estimateTdee, nutritionForDay, rollingSeries, sevenDayWeight, weeklyAnalysis, weeklyWeight } from '../lib/calc'
import { addDays, eachDate, formatSI, protocolDay, todayISO } from '../lib/dates'
import { formatDecimal, formatInt } from '../lib/numbers'
import { targetsForDate } from '../lib/targets'
import { useStore } from '../store'
import type { PhotoAngle, RangeKey } from '../types'
import { Card, GhostButton } from '../components/ui'

const RANGES: { id: RangeKey; label: string }[] = [
  { id: '7', label: '7 dni' },
  { id: '14', label: '14 dni' },
  { id: '28', label: '28 dni' },
  { id: '90', label: '90 dni' },
  { id: 'all', label: 'Vse' },
]

export function ProgressPage() {
  const { profile, days, meals, targets, photos, refresh } = useStore()
  const [range, setRange] = useState<RangeKey>('28')
  const today = todayISO()
  const dates = useMemo(() => {
    if (range === 'all') {
      const first = [...days.map((d) => d.date), profile.startDate].sort()[0]
      return eachDate(first, today)
    }
    return eachDate(addDays(today, -(Number(range) - 1)), today)
  }, [range, days, profile.startDate, today])

  const stats = dashboardStats(profile, days, meals, targets, today)
  const weightData = rollingSeries(days, dates).map((row) => ({
    ...row,
    label: formatSI(row.date).slice(0, -6),
  }))
  const chartData = dates.map((date) => {
    const day = days.find((d) => d.date === date)
    const n = nutritionForDay(day, meals.filter((m) => m.date === date))
    const t = targetsForDate(targets, date)
    return {
      date,
      label: formatSI(date).slice(0, -6),
      waist: day?.waistCm,
      calories: day?.nutritionComplete ? n.calories : undefined,
      target: t.calories,
      protein: day?.nutritionComplete ? n.protein : undefined,
      steps: day?.steps,
      sleep: day?.sleepHours,
      recovery: day?.recovery,
    }
  })
  const week = Math.max(1, Math.ceil(Math.max(1, protocolDay(profile.startDate, today)) / 7))
  const weekly = weeklyWeight(days, profile.startDate, week)
  const trainings = dates
    .map((date) => days.find((d) => d.date === date))
    .filter((d): d is NonNullable<typeof d> => Boolean(d?.workoutType))
  const avg7 = sevenDayWeight(days, today)
  const monthDates = eachDate(profile.startDate, today)
  const monthSteps = averageMetric(days, monthDates.filter((date) => date >= profile.startDate), (d) => d.steps)
  const rangeSteps = averageMetric(days, dates, (d) => d.steps)
  const analysis = weeklyAnalysis(days, meals, profile.startDate, week)
  const tdee = estimateTdee(days, meals, profile.startDate, Math.max(1, week - 1), Math.max(2, week))

  return (
    <div className="space-y-4">
      <div className="display text-3xl">Napredek</div>
      <div className="flex gap-2 overflow-x-auto pb-1">
        {RANGES.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setRange(item.id)}
            className={`min-h-10 px-3 rounded-xl border whitespace-nowrap ${range === item.id ? 'bg-gold text-black border-gold' : 'border-line'}`}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-3">
        <Stat label="Začetna teža" value={`${formatDecimal(stats.startWeight)} kg`} />
        <Stat label="Trenutna teža" value={`${formatDecimal(stats.currentWeight)} kg`} />
        <Stat label="Povprečje zadnjih 7 dni" value={`${formatDecimal(stats.avg7)} kg`} hint={`${stats.avg7Count} meritev`} />
        <Stat label="Sprememba od začetka" value={`${formatDecimal(stats.changeFromStart)} kg`} />
        <Stat label="Sprememba v zadnjem tednu" value={`${formatDecimal(stats.changeWeek)} kg`} />
        <Stat label="Razdalja do prvega cilja" value={`${formatDecimal(stats.distanceToGoal)} kg`} />
        <Stat label="Povprečen dnevni vnos kalorij" value={`${formatInt(stats.avgCalories)} kcal`} hint={`${stats.avgCaloriesCount} popolnih dni`} />
        <Stat label="Tedensko povprečje" value={`${formatDecimal(weekly.average)} kg`} hint={`${weekly.count} meritev`} />
        <Stat label="Povprečni koraki v protokolu" value={formatInt(monthSteps.average)} hint={`${monthSteps.count} dni z vpisom`} />
        <Stat label="Povprečni koraki v izbranem obdobju" value={formatInt(rangeSteps.average)} hint={`${rangeSteps.count} dni z vpisom`} />
        <Stat label="Začetna ocena maintenance" value={`${profile.maintenanceKcal} kcal`} />
        <Stat label="Ocena maintenance iz dejanskih podatkov" value={tdee.ok ? `${tdee.tdee} kcal` : 'Zbiranje podatkov'} hint={tdee.completeness} />
      </div>

      <Card className="space-y-1 text-sm">
        <div className="display text-xl mb-2">Tedenska analiza</div>
        <p>Trenutno povprečje: {formatDecimal(analysis.current.average)} kg ({analysis.current.count} meritev)</p>
        <p>Prejšnje povprečje: {formatDecimal(analysis.previous?.average)} kg</p>
        <p>Tedenska razlika: {formatDecimal(analysis.change)} kg</p>
        <p>Skupna sprememba: {formatDecimal(analysis.totalChange)} kg</p>
        <p>Tedenski odstotek: {formatDecimal(analysis.percentChange)} %</p>
        <p>Povprečne kalorije: {formatInt(analysis.calories.average)}</p>
        <p>Sprememba pasu: {formatDecimal(analysis.waistChange)} cm</p>
        <p className="text-muted">Ocena maintenance je približek. Voda ni potrjena izguba maščobe.</p>
      </Card>

      <Card>
        <div className="display text-xl mb-2">Telesna teža</div>
        <p className="text-muted text-xs mb-3">Siva črta so posamezna tehtanja. Zlata črta je 7-dnevno povprečje. Manjkajoče meritve niso interpolirane.</p>
        <Chart data={weightData} lines={[
          { key: 'weight', color: '#6b6b6b', width: 1 },
          { key: 'avg7', color: '#e5b94f', width: 3 },
        ]} refLine={profile.firstEvalWeight} />
      </Card>

      <Card>
        <div className="display text-xl mb-2">Obseg pasu</div>
        <Chart data={chartData} lines={[{ key: 'waist', color: '#e5b94f', width: 2 }]} />
      </Card>
      <Card>
        <div className="display text-xl mb-2">Kalorije proti cilju</div>
        <Chart data={chartData} lines={[
          { key: 'calories', color: '#e5b94f', width: 2 },
          { key: 'target', color: '#6b6b6b', width: 1 },
        ]} />
      </Card>
      <Card>
        <div className="display text-xl mb-2">Beljakovine</div>
        <Chart data={chartData} lines={[{ key: 'protein', color: '#e5b94f', width: 2 }]} />
      </Card>
      <Card>
        <div className="display text-xl mb-2">Koraki</div>
        <Chart data={chartData} lines={[{ key: 'steps', color: '#e5b94f', width: 2 }]} />
      </Card>
      <Card>
        <div className="display text-xl mb-2">Spanje</div>
        <Chart data={chartData} lines={[{ key: 'sleep', color: '#e5b94f', width: 2 }]} />
      </Card>
      <Card>
        <div className="display text-xl mb-2">Regeneracija</div>
        <Chart data={chartData} lines={[{ key: 'recovery', color: '#e5b94f', width: 2 }]} />
      </Card>

      <Card>
        <div className="display text-xl mb-2">Treningi</div>
        {trainings.length ? (
          <div className="space-y-1">
            {trainings.map((d) => (
              <div key={d.date} className="flex justify-between text-sm">
                <span>{formatSI(d.date)}</span>
                <span className="text-gold">{d.workoutType}</span>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-muted text-sm">Na zaslonu Danes označi Upper, Lower ali počitek.</p>
        )}
      </Card>

      <Card className="space-y-3">
        <div className="display text-xl">Tedenske fotografije</div>
        <p className="text-muted text-sm">Shranjene so samo lokalno. Aplikacija iz fotografij ne ocenjuje telesne maščobe.</p>
        {(['front', 'side', 'back'] as PhotoAngle[]).map((angle) => (
          <label key={angle} className="block">
            <div className="text-muted text-sm mb-1">{angle === 'front' ? 'Spredaj' : angle === 'side' ? 'S strani' : 'Zadaj'}</div>
            <input
              type="file"
              accept="image/*"
              onChange={async (e) => {
                const file = e.target.files?.[0]
                if (!file) return
                await db.photos.add({ date: today, angle, blob: file })
                await refresh()
              }}
            />
          </label>
        ))}
        <div className="grid grid-cols-3 gap-2">
          {photos.slice(-6).map((photo) => (
            <PhotoThumb key={photo.id} blob={photo.blob} label={`${formatSI(photo.date)} ${photo.angle}`} />
          ))}
        </div>
        {photos.length > 0 && (
          <GhostButton
            onClick={async () => {
              if (!window.confirm('Izbrišem vse fotografije napredka?')) return
              await db.photos.clear()
              await refresh()
            }}
          >
            Izbriši fotografije
          </GhostButton>
        )}
      </Card>
      <div className="text-muted text-xs">7-dnevno povprečje uporablja samo dejanska tehtanja: {avg7.count} meritev. Teden {week}.</div>
    </div>
  )
}

function Stat({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <Card>
      <div className="text-muted text-xs">{label}</div>
      <div className="display text-2xl mt-1">{value}</div>
      {hint && <div className="text-muted text-xs">{hint}</div>}
    </Card>
  )
}

function Chart({
  data,
  lines,
  refLine,
}: {
  data: Record<string, unknown>[]
  lines: { key: string; color: string; width: number }[]
  refLine?: number
}) {
  const hasData = data.some((row) => lines.some((line) => row[line.key] !== undefined && row[line.key] !== null))
  if (!hasData) return <div className="text-muted text-sm">Ni zabeleženih meritev za ta prikaz.</div>
  return (
    <div className="h-52">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data}>
          <CartesianGrid stroke="#292929" />
          <XAxis dataKey="label" stroke="#a0a0a0" tick={{ fontSize: 11 }} />
          <YAxis stroke="#a0a0a0" tick={{ fontSize: 11 }} domain={['auto', 'auto']} />
          <Tooltip contentStyle={{ background: '#151515', border: '1px solid #292929' }} />
          {refLine !== undefined && <ReferenceLine y={refLine} stroke="#e5b94f" strokeDasharray="4 4" />}
          {lines.map((line) => (
            <Line key={line.key} type="linear" dataKey={line.key} stroke={line.color} strokeWidth={line.width} dot={{ r: 2 }} connectNulls={false} isAnimationActive={false} />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}

function PhotoThumb({ blob, label }: { blob: Blob; label: string }) {
  const url = useMemo(() => URL.createObjectURL(blob), [blob])
  return (
    <div>
      <img src={url} alt={label} className="w-full h-24 object-cover rounded-xl" />
      <div className="text-[10px] text-muted mt-1">{label}</div>
    </div>
  )
}
