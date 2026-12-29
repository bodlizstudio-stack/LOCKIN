import { useState } from 'react'
import { db, exportAll } from '../db'
import { todayISO } from '../lib/dates'
import { buildReport, downloadText, toCSV } from '../lib/report'
import { useStore } from '../store'
import { Card, GhostButton, PrimaryButton } from '../components/ui'
import { CoachPlanForm } from '../components/CoachPlan'

export function ReportPage() {
  const store = useStore()
  const [status, setStatus] = useState('')
  const [showForm, setShowForm] = useState(false)
  const options = {
    includeOptional: store.settings.includeOptionalInExport,
    extraNotes: store.settings.reportNotes,
  }

  const report = (daysCount: number | 'all') =>
    buildReport(store.profile, store.days, store.meals, store.targets, store.feedback, {
      daysCount,
      ...options,
    })

  const copy = async (daysCount: number | 'all', label: string) => {
    const text = report(daysCount)
    await navigator.clipboard.writeText(text)
    setStatus(`${label} je kopirano. Prilepi ga v ChatGPT.`)
  }

  return (
    <div className="space-y-4">
      <div className="display text-3xl">Moj trener</div>
      <p className="text-muted text-sm">Poročilo ostane na napravi. Nič se ne pošlje samodejno. Kalorije se spremenijo šele po tvoji potrditvi.</p>
      <Card>
        <label className="flex items-start gap-3 min-h-11">
          <input
            type="checkbox"
            checked={store.settings.includeOptionalInExport}
            onChange={(e) => void store.patchSettings({ includeOptionalInExport: e.target.checked })}
            className="mt-0.5"
          />
          <span>Vključi neobvezne kazalnike (libido, počutje, prebava, voda)</span>
        </label>
        <div className="text-muted text-sm mt-3 mb-1">Moje dodatne opombe</div>
        <textarea
          rows={4}
          value={store.settings.reportNotes}
          onChange={(e) => void store.patchSettings({ reportNotes: e.target.value })}
          placeholder="Kaj naj ChatGPT posebej upošteva?"
        />
      </Card>
      <PrimaryButton onClick={() => void copy(1, 'Dnevno poročilo')}>Dnevno poročilo</PrimaryButton>
      <GhostButton onClick={() => void copy(7, 'Tedensko poročilo')}>Tedensko poročilo</GhostButton>
      <GhostButton onClick={() => void copy(14, '14-dnevna analiza')}>14-dnevna analiza</GhostButton>
      <GhostButton onClick={() => void copy(28, '28-dnevna analiza')}>28-dnevna analiza</GhostButton>
      <GhostButton onClick={() => void copy('all', 'Celotna zgodovina')}>Celotna zgodovina</GhostButton>
      <GhostButton onClick={() => void copy(7, 'Podatki za ChatGPT')}>Kopiraj podatke za ChatGPT</GhostButton>
      <GhostButton onClick={() => setShowForm(true)}>Dodaj odgovor trenerja</GhostButton>
      <GhostButton onClick={() => setShowForm(true)}>Spremeni prehranski načrt</GhostButton>
      {showForm && <CoachPlanForm />}
      <GhostButton onClick={() => downloadText('lock-in.csv', toCSV(store.days, store.meals), 'text/csv;charset=utf-8')}>Izvozi CSV</GhostButton>
      <GhostButton
        onClick={async () => {
          const data = await exportAll(false)
          downloadText('lock-in.json', JSON.stringify(data, null, 2), 'application/json')
        }}
      >
        Izvozi JSON
      </GhostButton>
      <GhostButton onClick={() => void import('../lib/pdf').then((mod) => mod.exportPdf('LOCK IN — osebno fitnes poročilo', report(28)))}>Izvozi PDF</GhostButton>
      {status && <div className="text-ok">{status}</div>}
      <Card>
        <div className="display text-xl mb-2">Predogled zadnjih 7 dni</div>
        <pre className="whitespace-pre-wrap text-xs text-muted max-h-80 overflow-auto">{report(7)}</pre>
      </Card>
      <div className="text-muted text-xs">Zadnja varnostna kopija: {store.profile.lastBackupAt ? new Date(store.profile.lastBackupAt).toLocaleString('sl-SI') : 'še ni ustvarjena'}.</div>
      <GhostButton
        onClick={async () => {
          const data = await exportAll(true)
          downloadText(`lock-in-backup-${todayISO()}.json`, JSON.stringify(data), 'application/json')
          await db.profile.update(1, { lastBackupAt: new Date().toISOString() })
          await store.refresh()
        }}
      >
        Ustvari celotno varnostno kopijo
      </GhostButton>
    </div>
  )
}
