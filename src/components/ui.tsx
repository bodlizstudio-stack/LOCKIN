import { useEffect, useState, type ReactNode } from 'react'
import { parseDecimal } from '../lib/numbers'

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <section className={`bg-card border border-line rounded-2xl p-4 ${className}`}>{children}</section>
}

export function Label({ children }: { children: ReactNode }) {
  return <div className="text-muted text-sm mb-1">{children}</div>
}

export function NumField({
  label,
  value,
  onChange,
  placeholder,
  inputMode = 'decimal',
}: {
  label: string
  value?: number
  onChange: (value: number | undefined) => void
  placeholder?: string
  inputMode?: 'decimal' | 'numeric'
}) {
  const [text, setText] = useState(value === undefined ? '' : String(value).replace('.', ','))
  useEffect(() => {
    setText(value === undefined ? '' : String(value).replace('.', ','))
  }, [value])
  return (
    <label className="block">
      <Label>{label}</Label>
      <input
        inputMode={inputMode}
        placeholder={placeholder}
        value={text}
        onChange={(e) => {
          setText(e.target.value)
          onChange(parseDecimal(e.target.value))
        }}
        onBlur={() => onChange(parseDecimal(text))}
      />
    </label>
  )
}

export function TextField({
  label,
  value,
  onChange,
  placeholder,
}: {
  label: string
  value?: string
  onChange: (value: string) => void
  placeholder?: string
}) {
  return (
    <label className="block">
      <Label>{label}</Label>
      <input value={value ?? ''} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
    </label>
  )
}

export function Bar({ value, color = '#e5b94f' }: { value: number; color?: string }) {
  return (
    <div className="h-2 rounded-full bg-[#222] overflow-hidden">
      <div className="h-full rounded-full" style={{ width: `${Math.max(0, Math.min(100, value))}%`, background: color }} />
    </div>
  )
}

export function PrimaryButton({
  children,
  onClick,
  type = 'button',
}: {
  children: ReactNode
  onClick?: () => void
  type?: 'button' | 'submit'
}) {
  return (
    <button type={type} onClick={onClick} className="w-full min-h-12 rounded-2xl bg-gold text-black font-bold display tracking-wide">
      {children}
    </button>
  )
}

export function GhostButton({ children, onClick }: { children: ReactNode; onClick?: () => void }) {
  return (
    <button type="button" onClick={onClick} className="w-full min-h-12 rounded-2xl border border-line bg-card text-white font-semibold">
      {children}
    </button>
  )
}

export function Scale({
  label,
  value,
  onChange,
  low,
  high,
  max = 5,
}: {
  label: string
  value?: number
  onChange: (value: number | undefined) => void
  low: string
  high: string
  max?: number
}) {
  const options = Array.from({ length: max }, (_, i) => i + 1)
  return (
    <div>
      <div className="flex justify-between gap-3 mb-2">
        <div className="font-semibold">{label}</div>
        <div className="text-muted text-sm">{value ?? '—'}</div>
      </div>
      <div className="grid grid-cols-5 gap-2">
        {options.map((n) => (
          <button
            key={n}
            type="button"
            onClick={() => onChange(value === n ? undefined : n)}
            className={`min-h-11 rounded-xl border ${value === n ? 'bg-gold text-black border-gold' : 'bg-[#0d0d0d] border-line text-white'}`}
          >
            {n}
          </button>
        ))}
      </div>
      <div className="text-muted text-xs mt-1 flex justify-between gap-2">
        <span>{low}</span>
        <span className="text-right">{high}</span>
      </div>
    </div>
  )
}

export function Saved({ at }: { at: number }) {
  if (!at) return null
  return <div className="text-ok text-sm">Shranjeno ✓</div>
}
