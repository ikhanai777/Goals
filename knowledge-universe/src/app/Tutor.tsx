import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { conceptOf } from '@/content'
import { grade, type Challenge } from '@/engine/challenge'
import { localTutor } from '@/engine/tutor/local'
import { configuredTutor, remoteTutor } from '@/engine/tutor/remote'
import type { TutorReply, TutorTurn } from '@/engine/tutor/types'
import { useProgress } from '@/store/progress'
import { useUi } from '@/store/ui'
import { Icon } from '@/ui/Icon'
import { Verdict } from '@/ui/controls'

type Turn = TutorTurn & Omit<TutorReply, 'text'>
function Quiz({ q }: { q: Challenge }) {
  const [a, setA] = useState<number | null>(null)
  if (q.type !== 'choice') return null
  return <div className="mt-3 space-y-2"><p className="font-semibold">{q.q}</p>{q.options.map((o, i) => <button key={o.text} disabled={a !== null} onClick={() => setA(i)} className={`block min-h-11 w-full rounded-lg border px-3 py-2 text-left ${a !== null && o.right ? 'border-good' : a === i ? 'border-bad' : 'border-line hover:border-[rgba(170,190,240,.4)]'}`}>{o.text}</button>)}{a !== null && <Verdict ok={grade(q, a)}>{q.options[a].why}</Verdict>}</div>
}
export default function Tutor() {
  const { tutor, set, concept, challenge } = useUi(), prog = useProgress(), c = concept ? conceptOf(concept) : undefined
  const provider = useMemo(() => { const u = configuredTutor(); return u ? remoteTutor(u) : localTutor }, [])
  const [turns, setTurns] = useState<Turn[]>([]), [text, setText] = useState(''), [busy, setBusy] = useState(false), end = useRef<HTMLDivElement>(null), input = useRef<HTMLInputElement>(null)
  useEffect(() => { end.current?.scrollIntoView?.({ block: 'end' }) }, [turns])
  useEffect(() => { if (tutor && matchMedia?.('(min-width: 900px)').matches) input.current?.focus() }, [tutor])
  if (!tutor) return null
  const ask = async (q: string) => {
    if (!q.trim() || busy) return
    const hist = turns.map(({ from, text }) => ({ from, text }))
    setText(''); setBusy(true); setTurns([...turns, { from: 'you', text: q }, { from: 'tutor', text: '' }])
    const put = (t: Turn) => setTurns(x => [...x.slice(0, -1), t])
    const r = await provider.ask(q, { concept, challenge, records: prog.records, started: Object.keys(prog.journeys) }, hist, t => put({ from: 'tutor', text: t }))
    put({ from: 'tutor', ...r }); setBusy(false)
  }
  const starters = challenge ? ['Give me a hint', 'Why was I wrong?', 'Explain it simply'] : c ? ['Explain it simply', 'Go deeper', 'Give me a practice problem', 'How does this connect to other subjects?'] : ['Where should I start?', 'What is a neural network?', 'How are gravity and memory connected?']
  const last = turns.at(-1), asks = last?.from === 'tutor' && last.asks ? last.asks : turns.length ? [] : starters
  return (
    <aside role="dialog" aria-label="Tutor" className="glass fixed inset-x-0 bottom-0 z-50 flex max-h-[82svh] flex-col rounded-t-2xl lg:inset-x-auto lg:top-20 lg:right-4 lg:bottom-4 lg:max-h-none lg:w-[430px] lg:rounded-2xl" style={{ background: 'rgba(11,18,38,.96)' }} onKeyDown={e => { if (e.key === 'Escape') { e.stopPropagation(); set({ tutor: false }) } }}>
      <header className="flex items-start justify-between gap-3 border-b border-line px-5 py-4"><div><h2 className="text-xl">{provider.label}</h2><p className="text-sm text-muted">{provider.note}</p></div><button className="grid size-10 flex-none place-items-center rounded-lg hover:bg-[rgba(170,190,240,.14)]" aria-label="Close tutor" onClick={() => set({ tutor: false })}><Icon n="close" /></button></header>
      <div className="min-h-32 flex-1 space-y-5 overflow-y-auto px-5 py-4" aria-live="polite">
        {!turns.length && <p className="text-soft">{c ? `Ask anything about ${c.title}. I give hints before answers.` : 'Ask about any topic, or let me suggest where to begin.'}</p>}
        {turns.map((t, i) => t.from === 'you' ? <p key={i} className="ml-10 rounded-xl bg-[rgba(170,190,240,.13)] px-4 py-2.5">{t.text}</p> : (
          <div key={i}><p className="whitespace-pre-line">{t.text || 'Thinking…'}</p>{t.quiz && <Quiz q={t.quiz} />}
            {!!t.concepts?.length && <div className="mt-3 flex flex-wrap gap-2">{t.concepts.map(id => <Link key={id} className="btn btn-sm" to={`/concept/${id}`} onClick={() => innerWidth < 900 && set({ tutor: false })}>{conceptOf(id)?.title}</Link>)}</div>}</div>
        ))}
        <div ref={end} />
      </div>
      <footer className="border-t border-line p-4">
        {!!asks.length && <div className="mb-3 flex flex-wrap gap-2">{asks.map(a => <button key={a} className="btn btn-sm" disabled={busy} onClick={() => ask(a)}>{a}</button>)}</div>}
        <form className="flex gap-2" onSubmit={e => { e.preventDefault(); void ask(text) }}><input ref={input} value={text} onChange={e => setText(e.target.value)} aria-label="Your question" placeholder="Type a question" className="min-h-11 min-w-0 flex-1 rounded-xl border border-line bg-void px-4 placeholder:text-muted" /><button className="btn btn-main" disabled={busy || !text.trim()} aria-label="Send"><Icon n="send" /></button></form>
      </footer>
    </aside>
  )
}
