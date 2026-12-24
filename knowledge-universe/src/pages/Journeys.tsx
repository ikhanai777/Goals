import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { JOURNEYS, conceptOf } from '@/content'
import { toChoice } from '@/engine/challenge'
import { MASTERY, PASS, bestScore, masteryOf } from '@/engine/mastery'
import { rng, shuffle } from '@/engine/rng'
import { useProgress } from '@/store/progress'
import type { Journey } from '@/types'
import { ChallengeRunner } from './ChallengeRunner'
import NotFound from './NotFound'

function One({ j }: { j: Journey }) {
  const p = useProgress(), st = p.journeys[j.id], [final, setFinal] = useState(false), [round, setRound] = useState(0), passed = j.steps.filter(s => bestScore(p.records[s.concept]) >= PASS).length, ready = passed >= j.steps.length - 1
  const items = useMemo(() => { const r = rng(round + 17); return shuffle(j.final.questions.map((q, i) => toChoice(q, `${j.id}:${i}`, r)), r) }, [j, round])
  useEffect(() => document.documentElement.style.setProperty('--accent', j.color), [j])
  const next = j.steps.find(s => bestScore(p.records[s.concept]) < PASS)
  return (
    <div className="page"><div className="inner grid gap-10 lg:grid-cols-[1fr_340px]">
      <div><h1 className="text-4xl">{j.title}</h1><p className="mt-2 text-[1.15rem] text-soft">{j.promise}</p>
        {!final && <div className="mt-5 flex flex-wrap items-center gap-3">{next && <Link className="btn btn-main" to={`/concept/${next.concept}`} onClick={() => p.startJourney(j.id)}>{st ? `Continue with ${conceptOf(next.concept)!.title}` : 'Begin the journey'}</Link>}<span className="text-muted">{passed} of {j.steps.length} steps passed</span></div>}
        {final ? <section className="card mt-8"><h2 className="mb-1 text-2xl">Final challenge</h2><p className="mb-5 text-soft">{j.final.intro}</p><ChallengeRunner items={items} onDone={r => p.finishJourney(j.id, r.score)} onAgain={() => setRound(round + 1)} footer={() => <button className="btn" onClick={() => setFinal(false)}>Back to the journey</button>} /></section> : <>
          <ol className="mt-8">{j.steps.map((s, i) => { const c = conceptOf(s.concept)!, ok = bestScore(p.records[c.id]) >= PASS; return <li key={c.id} className="relative flex gap-5 pb-7"><span className={`num z-10 grid size-10 flex-none place-items-center rounded-full border-2 ${ok ? 'border-good bg-good text-void' : 'border-(--accent) bg-void'}`}>{ok ? '✓' : i + 1}</span>{i < j.steps.length - 1 && <span className="absolute top-10 bottom-0 left-[19px] w-0.5 bg-line" />}<Link to={`/concept/${c.id}`} className="group flex-1 pt-1.5" onClick={() => p.startJourney(j.id)}><span className="display text-[1.25rem] group-hover:underline">{c.title}</span><span className="block text-soft">{s.why}</span><span className="text-sm text-muted">{MASTERY[masteryOf(c, p.records[c.id])]}</span></Link></li> })}</ol>
          <section className="card"><h2 className="text-xl">Final challenge</h2><p className="mt-1 text-soft">{st?.best ? `Your best result is ${Math.round(st.best * 100)}%. ` : ''}{ready ? j.final.intro : `Opens when you have scored 60% or more in ${j.steps.length - 1} steps.`}</p><button className="btn mt-4" disabled={!ready} onClick={() => setFinal(true)}>{st?.best ? 'Take it again' : 'Start the final challenge'}</button></section></>}
      </div>
      <aside className="space-y-7 lg:pt-2"><section><h2 className="mb-2 text-lg">You will learn to</h2><ul className="space-y-2 text-soft">{j.objectives.map(o => <li key={o}>{o}</li>)}</ul></section><section><h2 className="mb-2 text-lg">Before you start</h2><p className="text-soft">{j.prerequisites}</p></section><section><h2 className="mb-2 text-lg">Things to do on the way</h2><ul className="space-y-2 text-soft">{j.practice.map(o => <li key={o}>{o}</li>)}</ul></section></aside>
    </div></div>
  )
}
export default function Journeys() {
  const { id } = useParams(), p = useProgress(), j = JOURNEYS.find(x => x.id === id)
  if (id) return j ? <One key={j.id} j={j} /> : <NotFound what="journey" />
  return (
    <div className="page"><div className="inner"><h1 className="text-4xl">Journeys</h1><p className="mt-2 max-w-2xl text-soft">Guided paths through several ideas, in an order in which each one prepares the next.</p>
      <ul className="mt-8">{JOURNEYS.map(x => { const n = x.steps.filter(s => bestScore(p.records[s.concept]) >= PASS).length; return (
        <li key={x.id} className="border-t border-line"><Link to={`/journeys/${x.id}`} className="group grid gap-x-10 gap-y-3 py-6 md:grid-cols-[1fr_1.2fr]"><span><span className="display block text-[1.6rem] group-hover:underline" style={{ color: x.color }}>{x.title}</span><span className="mt-1 block text-soft">{x.promise}</span><span className="mt-2 block text-sm text-muted">{p.journeys[x.id]?.best >= PASS ? 'Completed' : p.journeys[x.id] ? `${n} of ${x.steps.length} steps passed` : `${x.steps.length} steps and a final challenge`}</span></span>
          <span className="flex flex-wrap content-center items-center gap-y-2">{x.steps.map((s, i) => <span key={s.concept} className="flex items-center"><span className="rounded-lg border border-line px-2.5 py-1 text-[.95rem] text-soft">{conceptOf(s.concept)!.title}</span>{i < x.steps.length - 1 && <span className="px-1.5 text-muted" aria-hidden>›</span>}</span>)}</span></Link></li>) })}</ul></div></div>
  )
}
