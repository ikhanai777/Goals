import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { useProgress } from '@/store/progress'
import { Stage, type MarkerProps } from '@/three/Stage'
import type { Concept } from '@/types'
import { Icon } from '@/ui/Icon'
import { LearnLayout } from '@/ui/LearnLayout'
import { Mission } from '@/ui/Mission'
import { Readouts, type Readout } from '@/ui/Readouts'
import { sig } from '@/engine/experiment'
import { LABS } from './meta'

export interface LabProps { concept: Concept; head: ReactNode }
interface Props extends LabProps {
  scene: ReactNode; distance?: number; elevate?: number; stageControls?: ReactNode; markers?: MarkerProps
  /** Conditions for each mission, by id. They count only once the learner has changed something. */
  tests: Record<string, boolean>
  now?: Readout[]; onReset: () => void; children: ReactNode; overlay?: ReactNode; below?: ReactNode
}
/** Shared frame: objective, steps, controls, results with comparison, missions, assumptions and assessment. */
export function LabShell({ concept, head, scene, distance, elevate, stageControls, markers, tests, now: raw, onReset, children, overlay, below }: Props) {
  // `digits` counts significant digits here, which suits quantities of very different size.
  const now = raw?.map(r => (typeof r.value === 'number' && Number.isFinite(r.value) ? { ...r, value: sig(r.value, r.digits ?? 3) } : r))
  const meta = LABS.find(l => l.id === concept.lab)!, prog = useProgress(), done = prog.records[concept.id]?.missions ?? [], touched = useRef(false), [saved, setSaved] = useState<Readout[] | null>(null), [help, setHelp] = useState(() => !LABS.some(l => prog.records[l.concept]?.missions.length)), goal = useRef<HTMLElement>(null)
  useEffect(() => {
    if (!touched.current) return
    for (const m of meta.missions) if (tests[m.id] && !useProgress.getState().records[concept.id]?.missions.includes(m.id)) {
      const all = meta.missions.every(x => x.id === m.id || useProgress.getState().records[concept.id]?.missions.includes(x.id))
      prog.mission(concept.id, m.id, all)
    }
  })
  const touch = () => { touched.current = true }, count = meta.missions.filter(m => done.includes(m.id)).length
  return (
    <LearnLayout
      stage={<div className="h-full" onPointerDownCapture={touch}><Stage label={meta.name} distance={distance} elevate={elevate} controls={stageControls} mode="off" {...markers}>{scene}</Stage>{overlay && <div className="pointer-events-none absolute inset-x-0 top-0 z-20 flex justify-center p-3">{overlay}</div>}</div>}
      panel={<>{head}<div className="space-y-6" onPointerDownCapture={touch} onKeyDownCapture={touch}>
        <section><div className="flex items-start justify-between gap-3"><h2 className="text-xl">{meta.name}</h2><button className="btn btn-sm flex-none" aria-expanded={help} onClick={() => setHelp(!help)}>How to</button></div><p className="mt-1 text-soft">{meta.objective}</p><button className="link mt-2" onClick={() => goal.current?.scrollIntoView({ block: 'center' })}>{count === 3 ? 'All three missions complete' : `${3 - count} mission${count === 2 ? '' : 's'} to complete`}</button>{help && <ol className="mt-3 list-decimal space-y-1 pl-5 marker:text-(--accent)">{meta.steps.map(s => <li key={s}>{s}</li>)}</ol>}</section>
        <section className="space-y-4" aria-label="Controls">{children}<button className="btn btn-sm" onClick={onReset}><Icon n="reset" s={16} />Reset the laboratory</button></section>
        {now && <Readouts now={now} saved={saved} onSave={() => setSaved(now)} onClear={() => setSaved(null)} />}
        {below}
        <section ref={goal} className="card" data-testid="missions"><h2 className="mb-3 text-lg">Missions <span className="text-base font-normal text-muted">{count} of 3</span></h2><Mission items={meta.missions.map(m => ({ text: m.text, done: done.includes(m.id) }))} />
          {!!count && <div className="mt-4 space-y-2 border-t border-line pt-3 text-soft" role="status"><p className="font-semibold text-ink">What you found</p>{meta.missions.filter(m => done.includes(m.id)).map(m => <p key={m.id}>{m.why}</p>)}</div>}</section>
        <Link className={`btn w-full ${count === 3 ? 'btn-main' : ''}`} to={`/concept/${concept.id}/challenge`} replace>Test what you learned</Link>
        <p className="border-t border-line pt-4 text-[.95rem] text-muted">What this simulation leaves out: {meta.assumes}</p>
      </div></>} />
  )
}
/** Calls setState at most every `ms` from the animation loop, so panels stay live without re-rendering each frame. */
export function useThrottle<T>(ms = 160) { const [v, set] = useState<T | null>(null), at = useRef(0); return [v, (f: () => T, force?: boolean) => { const n = performance.now(); if (force || n - at.current > ms) { at.current = n; set(f()) } }, () => set(null)] as const }
export const Note = ({ children }: { children: ReactNode }) => <p className="pointer-events-auto max-w-lg rounded-xl bg-[rgba(6,10,24,.82)] px-4 py-2 text-center text-[.98rem]" role="status">{children}</p>
