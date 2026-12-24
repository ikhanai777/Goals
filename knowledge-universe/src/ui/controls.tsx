import { useId, type ReactNode } from 'react'
import { fmt } from '@/engine/experiment'
import { Icon } from './Icon'

export function Slider({ label, value, min, max, step, unit, names, onChange, digits = 3, show }: {
  label: string; value: number; min: number; max: number; step: number; unit?: string; names?: string[]; digits?: number; show?: (v: number) => string; onChange: (v: number) => void
}) {
  const id = useId()
  const text = show ? show(value) : names ? names[Math.round(value - min)] : `${fmt(value, digits)}${unit ? ' ' + unit : ''}`
  if (names && names.length <= 5) return (
    <fieldset className="min-w-0"><legend className="mb-1.5 text-soft">{label}</legend>
      <Segments label={label} value={String(Math.round(value))} options={names.map((n, i) => [String(min + i), n])} onChange={v => onChange(+v)} wrap />
    </fieldset>
  )
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3"><label htmlFor={id} className="text-soft">{label}</label><output htmlFor={id} className="num text-right">{text}</output></div>
      <input id={id} className="range" type="range" min={min} max={max} step={step} value={value} aria-valuetext={text} style={{ ['--f' as string]: `${((value - min) / (max - min)) * 100}%` }} onChange={e => onChange(+e.target.value)} />
    </div>
  )
}

export function Segments<T extends string>({ label, value, options, onChange, wrap }: { label: string; value: T; options: (readonly [T, ReactNode])[]; onChange: (v: T) => void; wrap?: boolean }) {
  return (
    <div role="group" aria-label={label} className={`flex gap-1 rounded-xl bg-[rgba(170,190,240,.08)] p-1 ${wrap ? 'flex-wrap' : ''}`}>
      {options.map(([v, l]) => (
        <button key={v} type="button" aria-pressed={v === value} onClick={() => onChange(v)}
          className={`min-h-10 flex-1 rounded-[9px] px-3 py-1.5 text-[.95rem] leading-tight transition-colors ${v === value ? 'bg-[rgba(170,190,240,.2)] font-semibold text-ink' : 'text-muted hover:text-ink'}`}>{l}</button>
      ))}
    </div>
  )
}
export const Toggle = ({ label, on, onChange, hint }: { label: string; on: boolean; onChange: (v: boolean) => void; hint?: string }) => (
  <button type="button" role="switch" aria-checked={on} onClick={() => onChange(!on)} className="flex min-h-11 w-full items-center justify-between gap-4 text-left">
    <span><span className="block">{label}</span>{hint && <span className="block text-sm text-muted">{hint}</span>}</span>
    <span className={`relative h-6 w-11 flex-none rounded-full transition-colors ${on ? 'bg-(--accent)' : 'bg-[rgba(170,190,240,.25)]'}`}><span className={`absolute top-1 size-4 rounded-full bg-void transition-all ${on ? 'left-6' : 'left-1'}`} style={{ background: on ? '#0a1022' : '#e9edf9' }} /></span>
  </button>
)
export const Meter = ({ value, label }: { value: number; label: string }) => (
  <div role="img" aria-label={`${label}: ${value} of 5`} className="flex gap-1">{[1, 2, 3, 4, 5].map(i => <span key={i} className="h-1.5 flex-1 rounded-full" style={{ background: i <= value ? 'var(--accent)' : 'rgba(170,190,240,.2)' }} />)}</div>
)
/** Right or wrong feedback; the icon and words carry the meaning, not colour alone. */
export const Verdict = ({ ok, children }: { ok: boolean; children: ReactNode }) => (
  <div role="status" className="flex gap-3 rounded-xl p-3.5" style={{ background: ok ? 'rgba(165,227,160,.11)' : 'rgba(255,169,160,.11)' }}>
    <span className={`mt-0.5 ${ok ? 'text-good' : 'text-bad'}`}><Icon n={ok ? 'check' : 'close'} /></span><div><span className={`font-semibold ${ok ? 'text-good' : 'text-bad'}`}>{ok ? 'Correct. ' : 'Not quite. '}</span>{children}</div>
  </div>
)
