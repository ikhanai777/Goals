import { useEffect, useState } from 'react'
import { grade, type Challenge } from '@/engine/challenge'
import { useUi } from '@/store/ui'
import { Icon } from '@/ui/Icon'
import { Verdict } from '@/ui/controls'

export interface RunnerProps {
  items: Challenge[]
  onDone: (r: { score: number; right: number; total: number }) => void
  onAgain: () => void
  /** Numbered markers in the 3D scene: tells the page which question is active and receives clicks from it. */
  onItem?: (c: Challenge | null) => void
  picked?: number | null
  hint?: (c: Challenge) => string
  footer?: (score: number) => React.ReactNode
}
export function ChallengeRunner({ items, onDone, onAgain, onItem, picked, hint, footer }: RunnerProps) {
  const [k, setK] = useState(0), [answer, setAnswer] = useState<number | string[] | null>(null), [checked, setChecked] = useState(false), [right, setRight] = useState(0), [done, setDone] = useState(false), [help, setHelp] = useState(false), set = useUi(s => s.set)
  const it = items[k]
  useEffect(() => { onItem?.(done ? null : it); setAnswer(it.type === 'order' ? it.items : null); setChecked(false); setHelp(false) }, [k, items, done])
  useEffect(() => () => onItem?.(null), [])
  useEffect(() => { if (picked != null && it.type === 'identify' && !checked) setAnswer(picked) }, [picked])
  const ok = answer !== null && grade(it, answer), score = right / items.length
  const check = () => { setChecked(true); if (ok) setRight(right + 1) }
  const next = () => { if (k + 1 < items.length) setK(k + 1); else { setDone(true); onDone({ score, right, total: items.length }) } }
  if (done) return (
    <div role="status"><p className="display text-3xl">{right} of {items.length}</p><p className="mt-2 text-soft">{score >= 0.85 ? 'Strong recall. Doing this again on another day makes it stick.' : score >= 0.6 ? 'You have the core of it. The explanations you saw are the best place to look again.' : 'This one needs another look. Go back to the scene and the explanation, then try a fresh set.'}</p>
      <div className="mt-4 flex flex-wrap gap-2"><button className="btn btn-main" onClick={() => { setK(0); setRight(0); setDone(false); onAgain() }}>Try a new set</button>{footer?.(score)}</div></div>
  )
  const move = (i: number, d: number) => { const a = [...(answer as string[])]; [a[i], a[i + d]] = [a[i + d], a[i]]; setAnswer(a) }
  return (
    <div>
      <div className="flex items-center justify-between text-sm text-muted"><span>{it.type === 'choice' ? it.kind : it.type === 'identify' ? 'Find it in 3D' : 'Put in order'}</span><span className="num">{k + 1} / {items.length}</span></div>
      <h3 className="mt-2 text-[1.2rem] leading-snug" id="question">{it.q}</h3>
      <div className="mt-4" role="group" aria-labelledby="question">
        {it.type === 'choice' && <div className="space-y-2">{it.options.map((o, i) => {
          const mark = checked && (o.right ? 'good' : i === answer ? 'bad' : null)
          return <button key={o.text} disabled={checked} aria-pressed={answer === i} onClick={() => setAnswer(i)} className={`flex min-h-12 w-full items-center gap-3 rounded-xl border px-4 py-2.5 text-left transition-colors ${mark === 'good' ? 'border-good' : mark === 'bad' ? 'border-bad' : answer === i ? 'border-(--accent) bg-[rgba(170,190,240,.12)]' : 'border-line hover:border-[rgba(170,190,240,.4)]'} disabled:cursor-default`}><span className="flex-1">{o.text}</span>{mark && <span className={mark === 'good' ? 'text-good' : 'text-bad'}><Icon n={mark === 'good' ? 'check' : 'close'} /></span>}</button>
        })}</div>}
        {it.type === 'identify' && <><p className="mb-3 text-muted">Tap a numbered marker in the scene, or choose its number here.</p><div className="flex flex-wrap gap-2">{it.parts.map((p, i) => <button key={p[0]} disabled={checked} aria-pressed={answer === i} onClick={() => setAnswer(i)} className={`num grid size-12 place-items-center rounded-full border-2 ${checked && i === it.answer ? 'border-good text-good' : checked && i === answer ? 'border-bad text-bad' : answer === i ? 'border-(--accent) bg-(--accent) text-void' : 'border-line'}`}>{i + 1}</button>)}</div></>}
        {it.type === 'order' && Array.isArray(answer) && <ol className="space-y-2">{answer.map((x, i) => <li key={x} className={`flex items-center gap-2 rounded-xl border py-1 pr-1 pl-4 ${checked ? (x === it.correct[i] ? 'border-good' : 'border-bad') : 'border-line'}`}><span className="num text-muted">{i + 1}</span><span className="flex-1 py-1">{x}</span>
          {!checked && <><button className="grid size-10 place-items-center rounded-lg hover:bg-[rgba(170,190,240,.14)] disabled:opacity-25" disabled={!i} aria-label={`Move “${x}” up`} onClick={() => move(i, -1)}><Icon n="up" s={18} /></button><button className="grid size-10 place-items-center rounded-lg hover:bg-[rgba(170,190,240,.14)] disabled:opacity-25" disabled={i === answer.length - 1} aria-label={`Move “${x}” down`} onClick={() => move(i, 1)}><Icon n="down" s={18} /></button></>}</li>)}</ol>}
      </div>
      {help && !checked && <p role="status" className="mt-4 rounded-xl border border-line p-3.5 text-soft">{hint?.(it)}</p>}
      {checked && <div className="mt-4"><Verdict ok={ok}>{it.type === 'choice' ? <>{it.options[answer as number].why}{!ok && <span className="mt-2 block text-soft">The better answer: {it.options.find(o => o.right)!.text}. {it.options.find(o => o.right)!.why.replace(/^Right\. /, '')}</span>}</> : it.why}</Verdict></div>}
      <div className="mt-5 flex flex-wrap gap-2">{!checked ? <><button className="btn btn-main" disabled={answer === null} onClick={check}>Check answer</button>{hint && <button className="btn" onClick={() => setHelp(true)}>Give me a hint</button>}</> : <><button className="btn btn-main" onClick={next}>{k + 1 < items.length ? 'Next question' : 'See result'}</button>{!ok && <button className="btn" onClick={() => set({ tutor: true })}>Ask the tutor</button>}</>}</div>
    </div>
  )
}
