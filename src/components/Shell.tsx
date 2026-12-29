import { CalendarDays, ChartNoAxesCombined, ClipboardList, Settings, Soup, Sun } from 'lucide-react'
import { useEffect, useRef, type ReactNode } from 'react'
import { APP_NAME } from '../defaults'
import { useStore } from '../store'
import type { Tab } from '../types'

const TABS: { id: Tab; label: string; icon: typeof Sun }[] = [
  { id: 'danes', label: 'Danes', icon: Sun },
  { id: 'prehrana', label: 'Prehrana', icon: Soup },
  { id: 'napredek', label: 'Napredek', icon: ChartNoAxesCombined },
  { id: 'nacrt', label: 'Načrt', icon: CalendarDays },
  { id: 'porocilo', label: 'Trener', icon: ClipboardList },
]

export function Shell({ children }: { children: ReactNode }) {
  const { tab, setTab, setSettingsOpen } = useStore()
  const scroller = useRef<HTMLElement>(null)

  useEffect(() => {
    scroller.current?.scrollTo({ top: 0 })
  }, [tab])

  return (
    <div className="app-shell text-text">
      <header className="safe-top shrink-0 bg-bg border-b border-line px-4 pb-3 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <img src="/icon-192.png" alt="LOCK IN" className="w-10 h-10 rounded-xl" width={40} height={40} />
          <div>
            <div className="display text-xl leading-none">{APP_NAME}</div>
            <div className="text-muted text-xs">28 DAY PROTOCOL</div>
          </div>
        </div>
        <button
          type="button"
          aria-label="Nastavitve"
          onClick={() => setSettingsOpen(true)}
          className="w-11 h-11 rounded-xl border border-line grid place-items-center"
        >
          <Settings size={20} />
        </button>
      </header>
      <main ref={scroller} className="app-scroll px-4 pt-4 pb-4 max-w-lg mx-auto w-full">{children}</main>
      <nav className="shrink-0 bg-[#0c0c0c] border-t border-line" style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}>
        <div className="max-w-lg mx-auto grid grid-cols-5">
          {TABS.map((item) => {
            const Icon = item.icon
            const active = tab === item.id
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`min-h-16 flex flex-col items-center justify-center gap-1 text-[11px] ${active ? 'text-gold' : 'text-muted'}`}
              >
                <Icon size={20} />
                {item.label}
              </button>
            )
          })}
        </div>
      </nav>
    </div>
  )
}
