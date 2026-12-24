import { Canvas } from '@react-three/fiber'
import { AnimatePresence, motion } from 'framer-motion'
import { Suspense, useCallback, useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { CONCEPTS, JOURNEYS, WORLDS, conceptOf, conceptsIn, worldOf } from '@/content'
import { recommend } from '@/engine/learner'
import { MASTERY, masteryOf } from '@/engine/mastery'
import { useProgress } from '@/store/progress'
import { useUi } from '@/store/ui'
import { hasWebGL } from '@/three/Stage'
import type { WorldId } from '@/types'
import { ErrorBoundary } from '@/ui/ErrorBoundary'
import NotFound from '@/pages/NotFound'
import { Opening } from '@/app/Opening'
import { UniverseScene } from './Scene'

const WorldPanel = ({ id, hover, setHover, onOpen }: { id: WorldId; hover: string | null; setHover: (s: string | null) => void; onOpen: (id: string) => void }) => {
  const w = worldOf(id)!, recs = useProgress(s => s.records), i = WORLDS.indexOf(w), cs = conceptsIn(id)
  return (
    <motion.section initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.45, delay: 0.25 }} aria-label={w.name} className="glass absolute inset-x-0 bottom-0 z-20 flex h-[52svh] flex-col rounded-t-2xl pb-16 lg:inset-x-auto lg:top-20 lg:right-4 lg:bottom-4 lg:h-auto lg:w-[400px] lg:rounded-2xl lg:pb-0">
      <header className="px-5 pt-5 pb-3"><h1 className="text-[1.9rem]" style={{ color: w.color }}>{w.name}</h1><p className="mt-1 text-soft">{w.intro}</p></header>
      <ul className="min-h-0 flex-1 overflow-y-auto px-3 pb-3">{cs.map(c => { const m = masteryOf(c, recs[c.id]); return (
        <li key={c.id}><button onClick={() => onOpen(c.id)} onPointerEnter={() => setHover(c.id)} onPointerLeave={() => setHover(null)} onFocus={() => setHover(c.id)} className={`flex w-full items-baseline gap-3 rounded-xl px-3 py-2.5 text-left ${hover === c.id ? 'bg-[rgba(170,190,240,.13)]' : ''}`}><span className="flex-1"><span className="font-semibold">{c.title}</span><span className="block text-[.95rem] text-muted">{c.hook}</span></span><span className="flex-none text-sm" style={{ color: m ? 'var(--color-good)' : w.color }}>{m ? MASTERY[m] : c.lab ? 'Lab' : ''}</span></button></li>) })}</ul>
      <footer className="flex justify-between gap-2 border-t border-line p-3">{[WORLDS[(i + 7) % 8], WORLDS[(i + 1) % 8]].map((n, k) => <Link key={n.id} className="btn btn-sm" to={`/world/${n.id}`}>{k ? `${n.name} →` : `← ${n.name}`}</Link>)}</footer>
    </motion.section>
  )
}
const Home = () => {
  const p = useProgress(), used = Object.keys(p.records).length > 0, { hoverWorld, set } = useUi(), next = used ? recommend(CONCEPTS, p.records, JOURNEYS, Object.keys(p.journeys), 1)[0] : null
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="pointer-events-none absolute inset-0 z-10 flex flex-col justify-between pt-16 pb-[4.6rem] lg:pt-20 lg:pb-5">
      <div className="px-5 lg:px-8"><h1 className="text-[1.45rem] lg:text-[2.6rem]">Where do you want to go?</h1>
        {next ? <p className="pointer-events-auto mt-1 max-w-sm text-soft"><Link className="link" to={`/concept/${next.concept.id}`}>{next.concept.title}</Link>: {next.why}</p> : <p className="mt-1 hidden max-w-xs text-soft lg:block">Eight worlds, {CONCEPTS.length} ideas, twelve laboratories. Choose a world to travel there.</p>}</div>
      <nav aria-label="Worlds" className="pointer-events-auto mx-auto hidden max-w-full gap-1 overflow-x-auto rounded-2xl p-1.5 md:flex glass" onKeyDown={e => { const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (d) { const b = [...e.currentTarget.querySelectorAll('a')], i = b.indexOf(document.activeElement as HTMLAnchorElement); b[(i + d + b.length) % b.length]?.focus(); e.preventDefault() } }}>
        {WORLDS.map(w => <Link key={w.id} to={`/world/${w.id}`} onPointerEnter={() => set({ hoverWorld: w.id })} onPointerLeave={() => set({ hoverWorld: null })} onFocus={() => set({ hoverWorld: w.id })} onBlur={() => set({ hoverWorld: null })} className={`flex min-h-11 flex-none items-center gap-2 rounded-xl px-3 text-[.95rem] ${hoverWorld === w.id ? 'bg-[rgba(170,190,240,.16)]' : ''}`}><span className="size-3 rounded-full" style={{ background: w.color }} />{w.id === 'history' ? 'History' : w.name}</Link>)}
      </nav>
      <nav aria-label="Worlds" className="sr-only md:hidden">{WORLDS.map(w => <Link key={w.id} to={`/world/${w.id}`}>{w.name}</Link>)}</nav>
    </motion.div>
  )
}
const Flat = ({ world }: { world: WorldId | null }) => <div className="page"><div className="inner"><h1 className="text-3xl">{world ? worldOf(world)!.name : 'Knowledge Universe'}</h1><p className="mt-2 text-muted">3D is not available in this browser, so here is the map as a list. Everything else works.</p><ul className="mt-6 grid gap-3 sm:grid-cols-2">{world ? conceptsIn(world).map(c => <li key={c.id}><Link className="card block" to={`/concept/${c.id}`}><b>{c.title}</b><br />{c.hook}</Link></li>) : WORLDS.map(w => <li key={w.id}><Link className="card block" to={`/world/${w.id}`}><b style={{ color: w.color }}>{w.name}</b><br />{w.tagline}</Link></li>)}</ul></div></div>

export default function UniverseView() {
  const { id } = useParams(), nav = useNavigate(), world = id ? worldOf(id) : undefined, quality = useUi(s => s.quality), calm = useUi(s => s.calm), introSeen = useProgress(s => s.introSeen)
  const [dive, setDive] = useState<string | null>(null), [hover, setHover] = useState<string | null>(null), intro = !introSeen && !id ? 1 : 0
  useEffect(() => { setDive(null); setHover(null); useUi.getState().set({ hoverWorld: null }); document.body.style.cursor = '' }, [id])
  const open = useCallback((c: string) => { if (calm || !hasWebGL()) nav(`/concept/${c}`); else { setDive(c); setTimeout(() => { if (location.hash.includes('/world/')) nav(`/concept/${c}`) }, 1600) } }, [calm])
  const dived = useCallback(() => { setDive(d => { if (d) queueMicrotask(() => nav(`/concept/${d}`)); return d }) }, [])
  const go = useCallback((w: WorldId) => { const u = useUi.getState(); if (u.tour !== null && u.tour < 2) u.set({ tour: 2 }); nav(`/world/${w}`) }, [])
  if (id && !world) return <NotFound what="world" />
  if (!hasWebGL()) return <><Flat world={(id as WorldId) ?? null} /><Opening flat /></>
  return (
    <div className="absolute inset-0" data-testid="universe">
      <ErrorBoundary fallback={() => <Flat world={(id as WorldId) ?? null} />}>
        <div className="absolute inset-0" aria-hidden><Canvas key={quality} dpr={quality === 'low' ? 1 : [1, 1.75]} camera={{ fov: 45, near: 0.1, far: 220, position: [0, 9.5, 30] }} gl={{ antialias: quality === 'low', powerPreference: 'high-performance' }}><Suspense fallback={null}><UniverseScene view={{ world: (world?.id ?? null), dive, intro, onDived: dived }} hover={hover} setHover={setHover} onWorld={go} onConcept={open} /></Suspense></Canvas></div>
      </ErrorBoundary>
      <AnimatePresence mode="wait">{world ? <WorldPanel key={world.id} id={world.id} hover={hover} setHover={setHover} onOpen={open} /> : !intro && <Home key="home" />}</AnimatePresence>
      {dive && <motion.div className="pointer-events-none absolute inset-0 z-40 bg-void" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.35, duration: 0.4 }}><p className="grid h-full place-items-center text-soft">{conceptOf(dive)?.title}</p></motion.div>}
      <Opening />
    </div>
  )
}
