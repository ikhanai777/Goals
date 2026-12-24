import { lazy, Suspense, useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { CONCEPTS, JOURNEYS, SOURCES, conceptOf, neighbours, pathBetween, worldOf } from '@/content'
import { buildChallenge, makePrediction, type Challenge } from '@/engine/challenge'
import { defaults, plotSeries, run } from '@/engine/experiment'
import { MASTERY, masteryOf, nextStep } from '@/engine/mastery'
import { hintFor } from '@/engine/tutor/local'
import { experimentOf } from '@/experiments'
import { useProgress } from '@/store/progress'
import { useUi } from '@/store/ui'
import { Stage } from '@/three/Stage'
import type { Concept, Experiment, Values } from '@/types'
import { Chart } from '@/ui/Chart'
import { Meter, Segments, Slider, Verdict } from '@/ui/controls'
import { Icon } from '@/ui/Icon'
import { LearnLayout } from '@/ui/LearnLayout'
import { Mission } from '@/ui/Mission'
import { Readouts, type Readout } from '@/ui/Readouts'
import { visualFor } from '@/visuals'
import { ChallengeRunner } from './ChallengeRunner'
import NotFound from './NotFound'

const LabView = lazy(() => import('@/labs/LabView'))
export const TABS = [['see', 'See'], ['experiment', 'Experiment'], ['understand', 'Understand'], ['challenge', 'Challenge'], ['connect', 'Connect']] as const
type Tab = (typeof TABS)[number][0]

export function ConceptHead({ c, tab }: { c: Concept; tab: Tab }) {
  const rec = useProgress(s => s.records[c.id]), m = masteryOf(c, rec)
  return (
    <header className="mb-5">
      <h1 className="text-[1.75rem]">{c.title}</h1>
      <div className="mt-2 flex items-center gap-3"><div className="w-28"><Meter value={m} label="Mastery" /></div><span className="text-sm text-soft">{MASTERY[m]}</span></div>
      <p className="mt-1 text-sm text-muted">{nextStep(c, rec)}</p>
      <nav aria-label="Ways to learn" className="-mx-1 mt-4 flex gap-1 overflow-x-auto border-b border-line">
        {TABS.map(([id, name]) => <Link key={id} to={`/concept/${c.id}/${id}`} replace aria-current={tab === id ? 'page' : undefined} className={`flex min-h-11 flex-none items-center border-b-2 px-2.5 text-[.98rem] ${tab === id ? 'border-(--accent) font-semibold' : 'border-transparent text-muted hover:text-ink'}`}>{name}</Link>)}
      </nav>
    </header>
  )
}

const See = ({ c, focus, onFocus }: { c: Concept; focus: number | null; onFocus: (i: number) => void }) => {
  const seen = useProgress(s => s.records[c.id]?.parts) ?? []
  return (
    <div className="space-y-6">
      <p className="text-[1.15rem] leading-snug">{c.hook}</p>
      <section><h2 className="mb-2 text-lg">Inspect the parts</h2><ul className="space-y-1.5">{c.parts.map(([n, d], i) => (
        <li key={n}><button onClick={() => onFocus(i)} aria-expanded={focus === i} className={`flex w-full gap-3 rounded-xl border px-3 py-2.5 text-left ${focus === i ? 'border-(--accent) bg-[rgba(170,190,240,.09)]' : 'border-line hover:border-[rgba(170,190,240,.4)]'}`}><span className={`num grid size-7 flex-none place-items-center rounded-full border ${seen.includes(n) ? 'border-good text-good' : 'border-(--accent)'}`}>{i + 1}</span><span className="pt-0.5"><span className="font-semibold">{n}</span>{focus === i && <span className="mt-1 block text-soft">{d}</span>}</span></button></li>
      ))}</ul></section>
      <section><h2 className="mb-2 text-lg">How it works</h2><ol className="space-y-0">{c.chain.map((s, i) => <li key={s} className="relative flex gap-3 pb-3 last:pb-0"><span className="num w-5 flex-none text-(--accent)">{i + 1}</span>{i < c.chain.length - 1 && <span className="absolute top-6 bottom-0 left-[4px] w-px bg-line" />}<span>{s}</span></li>)}</ol></section>
      <section className="border-t border-line pt-4 text-soft"><span className="font-semibold text-ink">You will be able to: </span>{c.goal}</section>
      <Link className="btn btn-main w-full" to={`/concept/${c.id}/experiment`} replace>{c.lab ? 'Enter the laboratory' : 'Try the experiment'}</Link>
    </div>
  )
}

function Predict({ e, onReveal }: { e: Experiment; onReveal: (key: string, v: number) => void }) {
  const [seed, setSeed] = useState(1), [a, setA] = useState<number | null>(null), predict = useProgress(s => s.predict), ch = useMemo(() => makePrediction(e, seed * 31 + e.id.length), [e, seed])
  if (ch?.type !== 'choice') return null
  return (
    <section className="card"><h2 className="text-lg">Predict first</h2><p className="mt-1.5">{ch.q.replace(`${e.title}: e`, 'E')}</p>
      <div className="mt-3 flex flex-wrap gap-2">{ch.options.map((o, i) => <button key={o.text} disabled={a !== null} onClick={() => { setA(i); predict(e.id, o.right); if (ch.change) onReveal(ch.change.key, ch.change.to) }} className={`btn btn-sm ${a !== null && o.right ? 'border-good!' : a === i ? 'border-bad!' : ''}`}>{o.text}</button>)}</div>
      {a !== null && <div className="mt-3 space-y-3"><Verdict ok={ch.options[a].right}>{ch.options[a].why}</Verdict><button className="btn btn-sm" onClick={() => { setA(null); setSeed(seed + 1) }}>Another prediction</button></div>}
    </section>
  )
}

function ExperimentPanel({ e, p, setP }: { e: Experiment; p: Values; setP: (v: Values) => void }) {
  const o = run(e, p), solved = e.mission.test(o, p), prog = useProgress(), done = prog.records[e.id]?.missions.includes('mission') ?? false
  const [touched, setTouched] = useState(false), [saved, setSaved] = useState<{ r: Readout[]; p: Values } | null>(null), dirty = e.params.some(q => p[q.key] !== q.def)
  useEffect(() => { if (touched && solved) prog.mission(e.id, 'mission') }, [touched, solved])
  const plot = useMemo(() => plotSeries(e, p), [e, p]), pinned = useMemo(() => (saved ? plotSeries(e, saved.p).series.filter(s => !s.dashed) : null), [e, saved])
  const now = e.out.map(x => ({ label: x.label, value: o[x.key], unit: x.unit, digits: x.digits })), change = (k: string, v: number) => { setTouched(true); setP({ ...p, [k]: v }) }
  return (
    <div className="space-y-6">
      <section><h2 className="text-xl">{e.title}</h2><p className="mt-1 text-soft">{e.brief}</p></section>
      <section className="space-y-3">{e.params.map(({ key, ...q }) => <Slider key={key} {...q} value={p[key]} onChange={v => change(key, v)} />)}
        <button className="btn btn-sm" disabled={!dirty} onClick={() => setP(defaults(e))}><Icon n="reset" s={16} />Reset the experiment</button></section>
      <Readouts now={now} saved={saved?.r} onSave={() => setSaved({ r: now, p })} onClear={() => setSaved(null)} />
      <Chart {...plot} at={e.plot.kind === 'sweep' ? p[e.plot.x] : undefined} pinned={pinned} />
      <section className="card"><h2 className="mb-3 text-lg">Your mission</h2><Mission items={[{ text: e.mission.text, done }]} />{done && <p className="mt-3 border-t border-line pt-3 text-soft">{e.insight}</p>}</section>
      <Predict e={e} onReveal={(k, v) => { setTouched(true); setP({ ...defaults(e), [k]: v }) }} />
      <section className="border-t border-line pt-4 text-[.95rem] text-muted"><p className="num text-ink">{e.equation}</p><p className="mt-2">This model assumes: {e.assumes}</p></section>
    </div>
  )
}

function Understand({ c }: { c: Concept }) {
  const [lv, setLv] = useState('0'), read = useProgress(s => s.readLevel), levels = useProgress(s => s.records[c.id]?.levels) ?? [], [open, setOpen] = useState<number[]>([])
  // A level counts as read after enough time to actually read it, not on click.
  useEffect(() => { const l = +lv, ms = Math.min(12000, c.levels[l].split(' ').length * 110), t = setTimeout(() => read(c.id, l), ms); return () => clearTimeout(t) }, [lv, c.id])
  return (
    <div className="space-y-7">
      <section><Segments label="Explanation level" value={lv} onChange={setLv} options={['Beginner', 'Intermediate', 'Advanced'].map((n, i) => [String(i), levels.includes(i) ? <span key={i}>{n}<span className="sr-only"> (read)</span> <span className="text-good" aria-hidden>✓</span></span> : n])} />
        <p className="mt-4 text-[1.08rem] leading-relaxed" data-testid="level-text">{c.levels[+lv]}</p></section>
      <section><h2 className="mb-1.5 text-lg">In the real world</h2><p>{c.example}</p><ul className="mt-3 list-disc space-y-1 pl-5 text-soft marker:text-(--accent)">{c.apply.map(a => <li key={a}>{a}</li>)}</ul></section>
      <section><h2 className="mb-2 text-lg">True or not?</h2><p className="mb-3 text-muted">People often say these things. Decide what is wrong with each one, then check.</p>
        <ul className="space-y-2">{c.myths.map((m, i) => <li key={m[0]} className="rounded-xl border border-line"><button className="flex min-h-11 w-full items-center justify-between gap-3 px-4 py-3 text-left" aria-expanded={open.includes(i)} onClick={() => setOpen(open.includes(i) ? open.filter(x => x !== i) : [...open, i])}><span>“{m[0]}”</span><Icon n={open.includes(i) ? 'up' : 'down'} s={18} /></button>{open.includes(i) && <p className="border-t border-line px-4 py-3 text-soft">{m[1]}</p>}</li>)}</ul></section>
      <section><h2 className="mb-1.5 text-lg">How sure are we?</h2><p className="text-soft">{c.open}</p></section>
      <section><h2 className="mb-1.5 text-lg">Read further</h2><ul className="space-y-1">{c.src.map(s => <li key={s}><a className="link" href={SOURCES[s].url} target="_blank" rel="noreferrer">{SOURCES[s].title}</a></li>)}</ul></section>
      <Link className="btn btn-main w-full" to={`/concept/${c.id}/challenge`} replace>Take the challenge</Link>
    </div>
  )
}

function Connect({ c }: { c: Concept }) {
  const [to, setTo] = useState(''), near = neighbours(c.id), path = to ? pathBetween(c.id, to) : [], js = JOURNEYS.filter(j => j.steps.some(s => s.concept === c.id))
  const list = (xs: typeof near) => <ul className="space-y-1.5">{xs.map(n => { const w = worldOf(n.concept.world)!; return <li key={n.concept.id}><Link to={`/concept/${n.concept.id}`} className="flex gap-3 rounded-xl border border-line px-3.5 py-2.5 hover:border-[rgba(170,190,240,.4)]"><span className="mt-1.5 size-3 flex-none rounded-full" style={{ background: w.color }} /><span><span className="font-semibold">{n.concept.title}</span> <span className="text-sm text-muted">{w.name}</span><span className="block text-soft">{n.why}</span></span></Link></li> })}</ul>
  const across = near.filter(n => n.concept.world !== c.world), same = near.filter(n => n.concept.world === c.world)
  return (
    <div className="space-y-7">
      {!!across.length && <section><h2 className="mb-2 text-lg">In other worlds</h2>{list(across)}</section>}{!!same.length && <section><h2 className="mb-2 text-lg">In {worldOf(c.world)!.name}</h2>{list(same)}</section>}
      <section><h2 className="text-lg">Find a path of ideas</h2><label className="mt-1 block text-soft" htmlFor="path">How does {c.title} lead to…</label>
        <select id="path" value={to} onChange={e => setTo(e.target.value)} className="mt-2 min-h-11 w-full rounded-xl border border-line bg-raised px-3"><option value="">Choose a concept</option>{CONCEPTS.filter(x => x.id !== c.id).sort((a, b) => a.title.localeCompare(b.title)).map(x => <option key={x.id} value={x.id}>{x.title}</option>)}</select>
        {!!path.length && <ol className="mt-3 space-y-1.5" data-testid="path">{path.map((x, i) => <li key={x.concept.id} className="flex gap-2.5"><span className="mt-2 size-2.5 flex-none rounded-full" style={{ background: worldOf(x.concept.world)!.color }} /><span><Link className="link" to={`/concept/${x.concept.id}`}>{x.concept.title}</Link>{i > 0 && <span className="text-soft">: {x.why}</span>}</span></li>)}</ol>}</section>
      {!!js.length && <section><h2 className="mb-2 text-lg">Part of a journey</h2>{js.map(j => <Link key={j.id} className="btn mr-2" to={`/journeys/${j.id}`}>{j.title}</Link>)}</section>}
      <Link className="btn w-full" to={`/graph?at=${c.id}`}>Show in the knowledge graph</Link>
    </div>
  )
}

export default function ConceptPage() {
  const { id = '', tab: t } = useParams(), c = conceptOf(id), nav = useNavigate(), prog = useProgress(), set = useUi(s => s.set)
  const tab = (TABS.some(x => x[0] === t) ? t : 'see') as Tab, e = experimentOf(id)
  const [focus, setFocus] = useState<number | null>(null), [p, setP] = useState<Values>({}), [q, setQ] = useState<Challenge | null>(null), [picked, setPicked] = useState<number | null>(null), [round, setRound] = useState(() => prog.records[id]?.attempts.length ?? 0)
  useEffect(() => { if (!c) return; prog.open(c.id); set({ concept: c.id }); setP(e ? defaults(e) : {}); setFocus(null); setRound(useProgress.getState().records[c.id]?.attempts.length ?? 0); return () => set({ concept: null, challenge: null }) }, [id])
  useEffect(() => { document.getElementById('panel')?.scrollTo?.(0, 0); setPicked(null) }, [id, tab])
  const items = useMemo(() => (c ? buildChallenge(c, e, round) : []), [c, e, round])
  const onItem = useCallback((x: Challenge | null) => { setQ(x); setPicked(null); set({ challenge: x }) }, [])
  const v = useMemo(() => (e ? run(e, e.params.every(k => k.key in p) ? p : defaults(e)) : {}), [e, p])
  if (!c) return <NotFound what="concept" />
  const head = <ConceptHead c={c} tab={tab} />
  if (tab === 'experiment' && c.lab) return <Suspense fallback={<div className="grid h-full place-items-center text-muted">Opening the laboratory…</div>}><LabView key={c.id} concept={c} head={head} /></Suspense>
  const Visual = visualFor(c), inspect = (i: number) => { setFocus(i); prog.inspect(c.id, c.parts[i][0]); if (tab !== 'see') nav(`/concept/${c.id}/see`, { replace: true }) }
  const seeking = tab === 'challenge' && q?.type === 'identify'
  return (
    <LearnLayout
      stage={<Stage label={c.title} parts={c.parts} focus={seeking ? picked : tab === 'see' ? focus : null} seen={prog.records[c.id]?.parts} mode={seeking ? 'numbers' : tab === 'see' ? 'names' : 'off'} onPart={i => (seeking ? setPicked(i) : inspect(i))}><Visual v={v} /></Stage>}
      panel={<>{head}
        {tab === 'see' && <See c={c} focus={focus} onFocus={inspect} />}
        {tab === 'experiment' && e && <ExperimentPanel key={c.id} e={e} p={e.params.every(k => k.key in p) ? p : defaults(e)} setP={setP} />}
        {tab === 'understand' && <Understand key={c.id} c={c} />}
        {tab === 'challenge' && <ChallengeRunner key={c.id} items={items} picked={picked} onItem={onItem} hint={x => hintFor(x, c)} onDone={r => prog.attempt(c.id, r)} onAgain={() => setRound(round + 1)} footer={() => <Link className="btn" to={`/concept/${c.id}/connect`} replace>Follow a connection</Link>} />}
        {tab === 'connect' && <Connect key={c.id} c={c} />}</>}
    />
  )
}
