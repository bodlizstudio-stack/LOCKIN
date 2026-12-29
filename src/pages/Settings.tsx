import { db, exportAll, importAll } from '../db'
import { todayISO } from '../lib/dates'
import { parseDecimal } from '../lib/numbers'
import { downloadText } from '../lib/report'
import { useStore } from '../store'
import { Card, GhostButton, Label, PrimaryButton } from '../components/ui'

export function SettingsPage() {
  const { profile, patchProfile, setSettingsOpen, refresh } = useStore()
  const backupDue =
    !profile.lastBackupAt || Date.now() - new Date(profile.lastBackupAt).getTime() > 7 * 24 * 60 * 60 * 1000

  return (
    <div className="settings-scroll safe-top safe-bottom px-4">
      <div className="max-w-lg mx-auto space-y-4 py-4">
        <div className="flex justify-between items-center">
          <div className="display text-3xl">Nastavitve</div>
          <button type="button" className="min-h-11 px-4 rounded-xl border border-line" onClick={() => setSettingsOpen(false)}>
            Zapri
          </button>
        </div>

        {backupDue && (
          <Card>
            <div className="text-warn">Priporočam varnostno kopijo. Zadnja kopija je starejša od 7 dni ali je še ni.</div>
          </Card>
        )}

        <Card className="space-y-3">
          <div className="display text-xl">Profil</div>
          <p className="text-muted text-sm">Ocenjena telesna maščoba in maintenance nista medicinski meritvi.</p>
          <Field label="Starost" value={profile.age} onSave={(v) => v !== undefined && void patchProfile({ age: v })} />
          <Field label="Višina (cm)" value={profile.heightCm} onSave={(v) => v !== undefined && void patchProfile({ heightCm: v })} />
          <Field label="Začetna jutranja teža (kg)" value={profile.startingWeight} onSave={(v) => v !== undefined && void patchProfile({ startingWeight: v })} />
          <Field label="Začetno tedensko povprečje (kg)" value={profile.startingWeeklyAvgWeight} onSave={(v) => v !== undefined && void patchProfile({ startingWeeklyAvgWeight: v })} />
          <Field label="Začetni pas (cm)" value={profile.startingWaist} onSave={(v) => v !== undefined && void patchProfile({ startingWaist: v })} />
          <Field label="Vrat (cm)" value={profile.neckCm} onSave={(v) => v !== undefined && void patchProfile({ neckCm: v })} />
          <Field label="Stegno (cm)" value={profile.thighCm} onSave={(v) => v !== undefined && void patchProfile({ thighCm: v })} />
          <Field label="Ocenjena maščoba (%)" value={profile.estimatedBodyFat} onSave={(v) => v !== undefined && void patchProfile({ estimatedBodyFat: v })} />
          <Field label="Ocenjeni maintenance (kcal)" value={profile.maintenanceKcal} onSave={(v) => v !== undefined && void patchProfile({ maintenanceKcal: v })} />
          <Field label="Prvi cilj teže (kg)" value={profile.firstEvalWeight} onSave={(v) => v !== undefined && void patchProfile({ firstEvalWeight: v })} />
          <Field label="Neobvezni kasnejši cilj (kg)" value={profile.optionalEvalWeight} onSave={(v) => v !== undefined && void patchProfile({ optionalEvalWeight: v })} />
          <label>
            <Label>Začetni datum protokola</Label>
            <input
              type="date"
              value={profile.startDate}
              onChange={async (e) => {
                await patchProfile({ startDate: e.target.value })
                const first = (await db.targets.orderBy('effectiveFrom').first())
                if (first?.id) await db.targets.update(first.id, { effectiveFrom: e.target.value })
                await refresh()
              }}
            />
          </label>
          <label>
            <Label>Cilj programa</Label>
            <textarea value={profile.goalText} onChange={(e) => void patchProfile({ goalText: e.target.value })} />
          </label>
        </Card>

        <Card className="space-y-3">
          <div className="display text-xl">Podatki</div>
          <p className="text-sm text-muted">
            Vsi podatki so samo na tej napravi. Če izbrišeš podatke brskalnika ali zamenjaš telefon, se lahko izgubijo. Redno izvozi varnostno kopijo.
          </p>
          <PrimaryButton
            onClick={async () => {
              const data = await exportAll(true)
              downloadText(`lock-in-backup-${todayISO()}.json`, JSON.stringify(data), 'application/json')
              await patchProfile({ lastBackupAt: new Date().toISOString() })
            }}
          >
            Izvozi varnostno kopijo
          </PrimaryButton>
          <label className="block">
            <Label>Obnovi iz JSON</Label>
            <input
              type="file"
              accept="application/json"
              onChange={async (e) => {
                const file = e.target.files?.[0]
                if (!file) return
                try {
                  const payload = JSON.parse(await file.text())
                  if (!window.confirm('Obnovitev prepiše trenutne podatke. Nadaljujem?')) return
                  await importAll(payload)
                  await refresh()
                  window.alert('Podatki so obnovljeni.')
                } catch (error) {
                  window.alert(`Uvoz ni uspel. Podatki niso bili spremenjeni. ${error instanceof Error ? error.message : ''}`)
                }
              }}
            />
          </label>
          <GhostButton
            onClick={async () => {
              if (!window.confirm('Izbrišem vse lokalne podatke? Tega ni mogoče razveljaviti brez varnostne kopije.')) return
              await db.delete()
              window.location.reload()
            }}
          >
            Izbriši lokalne podatke
          </GhostButton>
        </Card>
      </div>
    </div>
  )
}

function Field({ label, value, onSave }: { label: string; value: number; onSave: (value: number | undefined) => void }) {
  return (
    <label>
      <Label>{label}</Label>
      <input
        inputMode="decimal"
        defaultValue={String(value).replace('.', ',')}
        onBlur={(e) => onSave(parseDecimal(e.target.value))}
      />
    </label>
  )
}
