import { Link } from 'react-router-dom'
import { EXPERIMENTS } from '@/experiments'
import { conceptOf, worldOf } from '@/content'
import { LABS } from '@/labs/meta'
import { useProgress } from '@/store/progress'
export default function Labs() {
  const recs = useProgress(s => s.records)
  return (
    <div className="page"><div className="inner">
      <h1 className="text-4xl">Laboratories</h1><p className="mt-2 max-w-2xl text-soft">Twelve full simulations. Each has a goal, controls you can push too far, and missions to complete.</p>
      <ul className="mt-8 grid gap-x-10 md:grid-cols-2">{LABS.map(l => { const c = conceptOf(l.concept)!, w = worldOf(c.world)!, n = l.missions.filter(m => recs[c.id]?.missions.includes(m.id)).length
        return <li key={l.id} className="border-t border-line"><Link to={`/concept/${c.id}/experiment`} className="group flex gap-4 py-5"><span className="mt-1.5 size-4 flex-none rounded-full ring-4 ring-transparent transition group-hover:ring-[rgba(170,190,240,.2)]" style={{ background: w.color }} /><span className="flex-1"><span className="display block text-[1.35rem] group-hover:underline" style={{ textDecorationColor: w.color, textUnderlineOffset: 4 }}>{l.name}</span><span className="mt-1 block text-soft">{l.objective}</span><span className="mt-2 block text-sm text-muted">{w.name}. {n === 3 ? 'All missions complete' : `${n} of 3 missions complete`}</span></span></Link></li> })}</ul>
      <h2 className="mt-10 text-2xl">Smaller experiments</h2><p className="mt-1 text-soft">Every other concept has one too: a working model, a prediction and a mission.</p>
      <ul className="mt-4 flex flex-wrap gap-2">{EXPERIMENTS.map(e => <li key={e.id}><Link className="btn btn-sm" to={`/concept/${e.id}/experiment`}><span className="size-2.5 rounded-full" style={{ background: worldOf(conceptOf(e.id)!.world)!.color }} />{e.title}{recs[e.id]?.experimentDone && <span className="text-good" aria-label="complete">✓</span>}</Link></li>)}</ul>
    </div></div>
  )
}
