import { AnimatePresence, motion } from 'framer-motion'
import { useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { WORLDS } from '@/content'
import { useProgress } from '@/store/progress'
import { useUi } from '@/store/ui'

const LINES = ['Everything you will ever learn is connected.', 'Eight worlds hold the ideas that explain ours.', 'You do not read them. You try them.']
const FIRST = [
  { to: '/concept/gravity/experiment', q: 'Can you put a planet into orbit?', a: 'Gravity laboratory', c: '#8ec5ff' },
  { to: '/concept/cell/experiment', q: 'What happens inside a single cell?', a: 'Human cell explorer', c: '#a5e3a0' },
  { to: '/concept/neural-networks/experiment', q: 'How does a machine learn?', a: 'Artificial intelligence laboratory', c: '#7fe3d4' },
  { to: '/concept/memory', q: 'Why do I forget what I studied?', a: 'Memory, in Human Mind', c: '#d9a8ff' },
]
const TOUR = ['Drag to turn the universe. Pinch or scroll to move closer.', 'Now travel somewhere. Tap any world.', 'Each point is an idea, and ringed points hold a laboratory. Open one, or pick a first question below.']

/** First visit: a short opening, a three-step tour done by doing, then a first question to chase. */
export function Opening({ flat }: { flat?: boolean }) {
  const p = useProgress(), { tour, set, calm } = useUi(), [k, setK] = useState(0), nav = useNavigate(), at = useLocation().pathname
  const intro = p.ready && !p.introSeen && at === '/', done = () => { p.setFlag('introSeen', true); if (!p.tourDone) set({ tour: flat ? 2 : 0 }) }
  useEffect(() => { if (!intro) return; if (k >= LINES.length) { done(); return } const t = setTimeout(() => setK(k + 1), calm ? 3200 : 2700); return () => clearTimeout(t) }, [intro, k])
  const close = () => { set({ tour: null }); p.setFlag('tourDone', true) }
  useEffect(() => { if (tour === null && !p.tourDone && p.introSeen && p.ready && !Object.keys(p.records).length && at === '/') set({ tour: 0 }) }, [p.ready])
  useEffect(() => { if (tour !== null && tour < 2 && at.startsWith('/world/')) set({ tour: 2 }) }, [at, tour])
  if (intro) return (
    <div className="absolute inset-0 z-50 flex flex-col items-center justify-end px-6 pb-[16svh] text-center" role="dialog" aria-label="Opening">
      <AnimatePresence mode="wait">{k < LINES.length && <motion.p key={k} className="display max-w-2xl text-[1.7rem] text-balance md:text-[2.5rem]" initial={{ opacity: 0, y: calm ? 0 : 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.6 }}>{LINES[k]}</motion.p>}</AnimatePresence>
      <button className="btn glass absolute right-5 bottom-6" onClick={done}>Skip the opening</button>
    </div>
  )
  if (tour === null || p.tourDone) return null
  return (
    <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} role="dialog" aria-label="Tour" className={`glass absolute z-30 rounded-2xl p-5 ${tour < 2 ? 'inset-x-4 bottom-24 mx-auto max-w-md text-center' : 'inset-x-3 top-16 mx-auto max-h-[calc(100svh-9rem)] max-w-lg overflow-y-auto lg:top-24 lg:bottom-auto lg:left-6 lg:mx-0'}`} style={{ background: 'rgba(11,18,38,.94)' }}>
      <p className="text-[1.1rem]" aria-live="polite">{TOUR[tour]}</p>
      {tour === 2 && <div className="mt-4 grid gap-2">{FIRST.map(f => <button key={f.to} className="flex items-center gap-3 rounded-xl border border-line px-4 py-3 text-left hover:border-[rgba(170,190,240,.45)]" onClick={() => { close(); nav(f.to) }}><span className="size-3 flex-none rounded-full" style={{ background: f.c }} /><span><span className="block font-semibold">{f.q}</span><span className="text-sm text-muted">{f.a}</span></span></button>)}</div>}
      <div className={`mt-4 flex gap-2 ${tour < 2 ? 'justify-center' : ''}`}>{tour < 2 && <button className="btn btn-sm" onClick={() => set({ tour: tour + 1 })}>Next</button>}<button className="btn btn-sm" onClick={close}>{tour < 2 ? 'Skip the tour' : 'Explore on my own'}</button></div>
      <span className="sr-only">{WORLDS.length} worlds</span>
    </motion.div>
  )
}
