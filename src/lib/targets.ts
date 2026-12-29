import type { PhaseId, TargetPeriod, Targets } from '../types'
import { START_TARGETS } from '../defaults'

export function targetsForDate(periods: TargetPeriod[], date: string): TargetPeriod {
  const sorted = [...periods].sort((a, b) => a.effectiveFrom.localeCompare(b.effectiveFrom))
  let current = sorted[0]
  for (const period of sorted) {
    if (period.effectiveFrom <= date) current = period
  }
  if (current) return current
  return {
    ...START_TARGETS,
    effectiveFrom: date,
    phase: 'fatloss',
    source: 'protocol',
  }
}

export function currentTargets(periods: TargetPeriod[], today: string): TargetPeriod {
  return targetsForDate(periods, today)
}

export function phaseLabel(phase: PhaseId): string {
  if (phase === 'wait') return 'Čakanje na povratno informacijo'
  return 'Faza: izguba maščobe'
}

export function protocolTargets(_phase: PhaseId): Targets {
  return START_TARGETS
}
