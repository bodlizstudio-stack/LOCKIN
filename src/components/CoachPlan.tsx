import { useState } from 'react'
import { CALORIE_PRESETS } from '../defaults'
import { db } from '../db'
import { formatSI, todayISO } from '../lib/dates'
import { parseDecimal } from '../lib/numbers'
import { targetsForDate } from '../lib/targets'
import { useStore } from '../store'
import type { CoachFeedback, Targets } from '../types'
import { Card, GhostButton, Label, PrimaryButton, TextField } from './ui'

export function CoachPlanForm({ title = 'Nova povratna informacija' }: { title?: string }) {
  const { feedback, targets, refresh, profile } = useStore()
  const planDate = todayISO() < profile.startDate ? profile.startDate : todayISO()
  const current = targetsForDate(targets, planDate)
  const [draft, setDraft] = useState<CoachFeedback>(() => emptyDraft(planDate))
  const [pending, setPending] = useState<Targets | null>(null)

  const applyPreset = (targetsPreset: Targets) => {
    setDraft((prev) => ({
      ...prev,
      calories: targetsPreset.calories,
      protein: targetsPreset.protein,
      carbs: targetsPreset.carbs,
      fat: targetsPreset.fat,
      fiberMin: targetsPreset.fiberMin,
      fiberMax: targetsPreset.fiberMax,
    }))
  }

  const nextTargets = (): Targets => ({
    ...current,
    calories: draft.calories ?? current.calories,
    protein: draft.protein ?? current.protein,
    carbs: draft.carbs ?? current.carbs,
    fat: draft.fat ?? current.fat,
    fiberMin: draft.fiberMin ?? current.fiberMin,
    fiberMax: draft.fiberMax ?? current.fiberMax,
    stepsMin: draft.steps ?? current.stepsMin,
  })

  return (
    <div className="space-y-4">
      <Card className="space-y-3">
        <div className="display text-xl">{title}</div>
        <div className="grid grid-cols-2 gap-2">
          {CALORIE_PRESETS.map((preset) => (
            <GhostButton key={preset.id} onClick={() => applyPreset(preset.targets)}>
              {preset.label}
            </GhostButton>
          ))}
          <GhostButton onClick={() => setDraft((prev) => ({ ...prev, calories: prev.calories }))}>Po meri</GhostButton>
        </div>
        <label>
          <Label>Datum</Label>
          <input type="date" value={draft.date} onChange={(e) => setDraft({ ...draft, date: e.target.value })} />
        </label>
        <label>
          <Label>Teden programa</Label>
          <input inputMode="numeric" value={draft.weekNumber} onChange={(e) => setDraft({ ...draft, weekNumber: Number(e.target.value) || 1 })} />
        </label>
        <label>
          <Label>Celoten odgovor trenerja</Label>
          <textarea rows={5} placeholder="Prilepi odgovor ChatGPT" value={draft.text} onChange={(e) => setDraft({ ...draft, text: e.target.value })} />
        </label>
        <NumberInput label="Nove kalorije" value={draft.calories} onChange={(calories) => setDraft({ ...draft, calories })} />
        <NumberInput label="Nove beljakovine" value={draft.protein} onChange={(protein) => setDraft({ ...draft, protein })} />
        <NumberInput label="Novi ogljikovi hidrati" value={draft.carbs} onChange={(carbs) => setDraft({ ...draft, carbs })} />
        <NumberInput label="Nove maščobe" value={draft.fat} onChange={(fat) => setDraft({ ...draft, fat })} />
        <NumberInput label="Nove vlaknine od" value={draft.fiberMin} onChange={(fiberMin) => setDraft({ ...draft, fiberMin })} />
        <NumberInput label="Nove vlaknine do" value={draft.fiberMax} onChange={(fiberMax) => setDraft({ ...draft, fiberMax })} />
        <NumberInput label="Novi koraki" value={draft.steps} onChange={(steps) => setDraft({ ...draft, steps })} />
        <TextField label="Novi kardio" value={draft.cardio} onChange={(cardio) => setDraft({ ...draft, cardio })} />
        <TextField label="Razlog za spremembo" value={draft.reason} onChange={(reason) => setDraft({ ...draft, reason })} />
        <label>
          <Label>Datum začetka novih ciljev</Label>
          <input type="date" value={draft.effectiveFrom ?? todayISO()} onChange={(e) => setDraft({ ...draft, effectiveFrom: e.target.value })} />
        </label>
        <GhostButton
          onClick={async () => {
            if (!draft.text.trim()) return
            await db.feedback.add(draft)
            setDraft(emptyDraft(planDate))
            await refresh()
          }}
        >
          Shrani povratno informacijo
        </GhostButton>
        <PrimaryButton onClick={() => setPending(nextTargets())}>Spremeni prehranski načrt</PrimaryButton>
      </Card>

      {pending && (
        <Card className="space-y-2">
          <div className="display text-xl">Trenutni načrt → novi načrt</div>
          <p>Kalorije: {current.calories} → {pending.calories}</p>
          <p>Beljakovine: {current.protein} → {pending.protein} g</p>
          <p>OH: {current.carbs} → {pending.carbs} g</p>
          <p>Maščobe: {current.fat} → {pending.fat} g</p>
          <p>Vlaknine: {current.fiberMin}–{current.fiberMax} → {pending.fiberMin}–{pending.fiberMax} g</p>
          <p className="text-muted text-sm">Velja od {formatSI(draft.effectiveFrom ?? todayISO())}. Zgodovinski cilji ostanejo nespremenjeni.</p>
          <PrimaryButton
            onClick={async () => {
              await db.targets.add({
                ...current,
                ...pending,
                id: undefined,
                effectiveFrom: draft.effectiveFrom ?? todayISO(),
                phase: 'fatloss',
                source: 'coach',
                note: draft.reason?.trim() || 'Potrjena sprememba prehranskega načrta.',
              })
              if (draft.text.trim()) await db.feedback.add(draft)
              setPending(null)
              setDraft(emptyDraft(planDate))
              await refresh()
            }}
          >
            POTRDI NOVI NAČRT
          </PrimaryButton>
          <GhostButton onClick={() => setPending(null)}>Prekliči</GhostButton>
        </Card>
      )}

      <Card className="space-y-3">
        <div className="display text-xl">Zgodovina trenerja</div>
        {feedback.length === 0 && <p className="text-muted text-sm">Še ni shranjenih odgovorov.</p>}
        {[...feedback].sort((a, b) => b.date.localeCompare(a.date)).map((item) => (
          <div key={item.id} className="border border-line rounded-xl p-3 space-y-2">
            <div className="text-sm text-muted">{formatSI(item.date)} · teden {item.weekNumber}</div>
            <div className="text-sm whitespace-pre-wrap">{item.text}</div>
            {item.reason && <div className="text-muted text-sm">{item.reason}</div>}
          </div>
        ))}
      </Card>
    </div>
  )
}

function emptyDraft(planDate: string): CoachFeedback {
  return { date: todayISO(), weekNumber: 1, text: '', effectiveFrom: planDate }
}

function NumberInput({ label, value, onChange }: { label: string; value?: number; onChange: (value: number | undefined) => void }) {
  return (
    <label>
      <Label>{label}</Label>
      <input inputMode="decimal" value={value ?? ''} onChange={(e) => onChange(parseDecimal(e.target.value))} />
    </label>
  )
}
