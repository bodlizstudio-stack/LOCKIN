import { lazy, Suspense } from 'react'
import { Shell } from './components/Shell'
import { NutritionPage } from './pages/Nutrition'
import { PlanPage } from './pages/Plan'
import { SettingsPage } from './pages/Settings'
import { TodayPage } from './pages/Today'
import { StoreProvider, useStore } from './store'

const ProgressPage = lazy(() => import('./pages/Progress').then((mod) => ({ default: mod.ProgressPage })))
const ReportPage = lazy(() => import('./pages/Report').then((mod) => ({ default: mod.ReportPage })))

function Screens() {
  const { tab, settingsOpen } = useStore()
  return (
    <>
      <Shell>
        {tab === 'danes' && <TodayPage />}
        {tab === 'prehrana' && <NutritionPage />}
        {tab === 'napredek' && (
          <Suspense fallback={<div className="text-muted text-sm">Nalagam napredek…</div>}>
            <ProgressPage />
          </Suspense>
        )}
        {tab === 'nacrt' && <PlanPage />}
        {tab === 'porocilo' && (
          <Suspense fallback={<div className="text-muted text-sm">Nalagam trenerja…</div>}>
            <ReportPage />
          </Suspense>
        )}
      </Shell>
      {settingsOpen && <SettingsPage />}
    </>
  )
}

export default function App() {
  return (
    <StoreProvider>
      <Screens />
    </StoreProvider>
  )
}
