const TZ = 'Europe/Ljubljana'

export function todayISO(): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: TZ,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date())
}

export function parseISODate(iso: string): { y: number; m: number; d: number } {
  const [y, m, d] = iso.split('-').map(Number)
  return { y, m, d }
}

export function isoFromParts(y: number, m: number, d: number): string {
  return `${String(y).padStart(4, '0')}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`
}

export function addDays(iso: string, days: number): string {
  const { y, m, d } = parseISODate(iso)
  const utc = Date.UTC(y, m - 1, d + days)
  const dt = new Date(utc)
  return isoFromParts(dt.getUTCFullYear(), dt.getUTCMonth() + 1, dt.getUTCDate())
}

export function diffDays(from: string, to: string): number {
  const a = parseISODate(from)
  const b = parseISODate(to)
  const ms = Date.UTC(b.y, b.m - 1, b.d) - Date.UTC(a.y, a.m - 1, a.d)
  return Math.round(ms / 86400000)
}

export function weekdayIndex(iso: string): number {
  const { y, m, d } = parseISODate(iso)
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay()
}

export function formatSI(iso: string): string {
  const { y, m, d } = parseISODate(iso)
  return `${d}. ${m}. ${y}`
}

export function formatLongSI(iso: string): string {
  const names = ['nedelja', 'ponedeljek', 'torek', 'sreda', 'četrtek', 'petek', 'sobota']
  return `${names[weekdayIndex(iso)]}, ${formatSI(iso)}`
}

export function eachDate(from: string, to: string): string[] {
  const out: string[] = []
  let cur = from
  while (diffDays(cur, to) >= 0) {
    out.push(cur)
    cur = addDays(cur, 1)
  }
  return out
}

export function lastNDates(end: string, n: number): string[] {
  return eachDate(addDays(end, -(n - 1)), end)
}

export function protocolDay(startDate: string, date: string): number {
  return diffDays(startDate, date) + 1
}

export function isBeforeStart(startDate: string, date: string): boolean {
  return date < startDate
}

export function protocolWeek(day: number): number {
  if (day < 1) return 0
  return Math.ceil(day / 7)
}
