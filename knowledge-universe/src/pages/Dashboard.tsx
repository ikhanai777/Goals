import { Link } from 'react-router-dom'
import { CONCEPTS, JOURNEYS, WORLDS, conceptsIn } from '@/content'
import { ACHIEVEMENTS, dayKey, recommend, streak, weakAreas, type LearnerState } from '@/engine/learner'
import { MASTERY, PASS, masteryOf } from '@/engine/mastery'
import { LABS } from '@/labs/meta'
import { storageUnavailable, useProgress } from '@/store/progress'
import { Chart } from '@/ui/Chart'
import { Icon } from '@/ui/Icon'

const LEVEL_FILL = ['rgba(170,190,240,.14)', '#2b4a7d', '#3667a8', '#4a88cf', '#79b0ea', '#c3defa']
export default function Dashboard() {
  const p = useProgress(), recs = p.records, opened = CONCEPTS.filter(c => recs[c.id]?.opened), labs = LABS.filter(l => recs[l.concept]?.experimentDone)
  const attempts = Object.entries(recs).flatMap(([id, r]) => r.attempts.map(a => ({ id, ...a }))).sort((a, b) => a.at - b.at), right = attempts.reduce((s, a) => s + a.right, 0), total = attempts.reduce((s, a) => s + a.total, 0)
  const state: LearnerState = { recs, days: p.days, concepts: CONCEPTS, worlds: WORLDS, journeysDone: Object.entries(p.journeys).filter(([, j]) => j.best >= PASS).map(([k]) => k), labsDone: labs.map(l => l.id) }
  const next = recommend(CONCEPTS, recs, JOURNEYS, Object.keys(p.journeys), 4), weak = weakAreas(CONCEPTS, recs).slice(0, 5), st = streak(p.days), exp = Object.values(recs).filter(r => r.experimentDone).length
  const days = Array.from({ length: 28 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() - 27 + i); return { k: dayKey(d), n: d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) } })
  const Tile = ({ v, n, sub }: { v: string; n: string; sub?: string }) => <div className="border-l-2 border-line pl-4"><p className="display text-[2.1rem] leading-none">{v}</p><p className="mt-1.5 text-soft">{n}</p>{sub && <p className="text-sm text-muted">{sub}</p>}</div>
  return (
    <div className="page"><div className="inner">
      <h1 className="text-4xl">Your progress</h1>{storageUnavailable() && <p className="mt-3 rounded-xl border border-warn p-3">This browser blocks storage, so your progress lasts only until you close the page.</p>}
      {!opened.length ? <div className="card mt-8 max-w-xl p-6"><h2 className="text-xl">Nothing here yet</h2><p className="mt-2 text-soft">Open a concept, finish an experiment or take a challenge, and this page will show how far you have come.</p><Link to="/concept/gravity/experiment" className="btn btn-main mt-5">Start with the Gravity Laboratory</Link></div> : <>
        <div className="mt-7 grid grid-cols-2 gap-6 md:grid-cols-5"><Tile v={`${opened.length}`} n="concepts opened" sub={`of ${CONCEPTS.length}`} /><Tile v={`${opened.filter(c => masteryOf(c, recs[c.id]) >= 3).length}`} n="understood or better" /><Tile v={`${exp}`} n="experiments completed" sub={`${labs.length} of 12 labs`} /><Tile v={total ? `${Math.round((100 * right) / total)}%` : '–'} n="answers correct" sub={total ? `${right} of ${total}` : 'no challenges yet'} /><Tile v={`${st}`} n={st === 1 ? 'day in a row' : 'days in a row'} /></div>
        <div className="mt-11 grid gap-x-12 gap-y-11 lg:grid-cols-[1.25fr_1fr]">
          <section><h2 className="text-xl">Mastery by world</h2><p className="mb-4 text-sm text-muted">Each cell is a concept. Brighter means closer to mastery.</p>
            <table className="w-full"><tbody>{WORLDS.map(w => { const cs = conceptsIn(w.id); return <tr key={w.id}><th scope="row" className="w-32 py-1.5 pr-3 text-left align-middle text-[.97rem] font-normal"><Link className="hover:underline" to={`/world/${w.id}`}>{w.id === 'history' ? 'History' : w.name}</Link></th><td className="py-1.5"><span className="flex gap-[3px]">{cs.map(c => { const m = masteryOf(c, recs[c.id]); return <Link key={c.id} to={`/concept/${c.id}`} title={`${c.title}: ${MASTERY[m]}`} aria-label={`${c.title}: ${MASTERY[m]}`} className="h-7 max-w-9 flex-1 rounded-[4px] hover:outline-2 hover:outline-ink" style={{ background: LEVEL_FILL[m] }} /> })}</span></td></tr> })}</tbody></table>
            <ul className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-sm text-soft">{MASTERY.map((m, i) => <li key={m} className="flex items-center gap-1.5"><span className="size-3 rounded-[3px]" style={{ background: LEVEL_FILL[i] }} />{m} ({CONCEPTS.filter(c => masteryOf(c, recs[c.id]) === i).length})</li>)}</ul></section>
          <section><h2 className="mb-3 text-xl">Recommended next</h2><ul>{next.map(r => <li key={r.concept.id} className="border-t border-line"><Link className="group block py-3" to={`/concept/${r.concept.id}`}><span className="font-semibold group-hover:underline">{r.concept.title}</span><span className="block text-soft">{r.why}</span></Link></li>)}</ul></section>
          <section><h2 className="mb-3 text-xl">Challenge results</h2>{attempts.length > 1 ? <Chart xLabel="Challenge" yLabel="Score (%)" series={[{ name: 'Score', points: attempts.slice(-40).map((a, i) => [i + 1, a.score * 100]) }, { name: 'Pass mark', dashed: true, points: [[1, 60], [Math.min(40, attempts.length), 60]] }]} /> : <p className="text-muted">Take two or more challenges to see a trend here.</p>}</section>
          <section><h2 className="mb-3 text-xl">Worth another look</h2>{weak.length ? <ul>{weak.map(w => <li key={w.concept.id} className="border-t border-line"><Link className="flex justify-between gap-3 py-3 hover:underline" to={`/concept/${w.concept.id}/understand`}><span>{w.concept.title}</span><span className="num text-muted">{Math.round(w.score * 100)}%</span></Link></li>)}</ul> : <p className="text-muted">{attempts.length ? 'No weak areas right now. Every latest score is 80% or higher.' : 'Your weaker topics appear here once you take challenges.'}</p>}</section>
          <section><h2 className="text-xl">Last four weeks</h2><p className="mb-3 text-sm text-muted">Days on which you learned something.</p><div role="img" aria-label={`${days.filter(d => p.days.includes(d.k)).length} active days in the last 28`} className="grid max-w-sm grid-cols-7 gap-1.5">{days.map(d => <span key={d.k} title={d.n} className="h-7 rounded-md" style={{ background: p.days.includes(d.k) ? '#4a88cf' : 'rgba(170,190,240,.11)' }} />)}</div></section>
          <section><h2 className="mb-3 text-xl">Achievements</h2><ul className="grid gap-x-6 gap-y-3 sm:grid-cols-2">{ACHIEVEMENTS.map(a => { const ok = a.got(state); return <li key={a.id} className={`flex gap-3 ${ok ? '' : 'text-muted'}`}><span className={`grid size-8 flex-none place-items-center rounded-full border ${ok ? 'border-transparent bg-warn text-void' : 'border-line'}`}>{ok && <Icon n="check" s={18} />}</span><span><span className="block font-semibold">{a.name}<span className="sr-only">{ok ? ' (earned)' : ' (not yet)'}</span></span><span className="text-[.95rem]">{a.how}</span></span></li> })}</ul></section>
        </div></>}
    </div></div>
  )
}
