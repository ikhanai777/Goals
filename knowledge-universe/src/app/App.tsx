import { MotionConfig } from 'framer-motion'
import { lazy, Suspense, useEffect } from 'react'
import { HashRouter, Link, NavLink, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import { JOURNEYS, conceptOf, worldOf } from '@/content'
import NotFound from '@/pages/NotFound'
import { useProgress } from '@/store/progress'
import { useUi } from '@/store/ui'
import { ErrorBoundary } from '@/ui/ErrorBoundary'
import { Icon } from '@/ui/Icon'
import { Search } from './Search'
import { Settings } from './Settings'

const Universe = lazy(() => import('@/universe/UniverseView')), ConceptPage = lazy(() => import('@/pages/ConceptPage')), Labs = lazy(() => import('@/pages/Labs')), Journeys = lazy(() => import('@/pages/Journeys')), Graph = lazy(() => import('@/pages/Graph')), Dashboard = lazy(() => import('@/pages/Dashboard')), Tutor = lazy(() => import('./Tutor'))
const NAV = [['/', 'Universe', 'universe'], ['/labs', 'Labs', 'lab'], ['/journeys', 'Journeys', 'journey'], ['/graph', 'Graph', 'graph'], ['/dashboard', 'Progress', 'progress']] as const

function crumbs(path: string): [string, string][] {
  const [, a, b] = path.split('/'), w = a === 'world' ? worldOf(b) : a === 'concept' ? worldOf(conceptOf(b)?.world ?? '') : undefined
  if (w) return [['/', 'Universe'], [`/world/${w.id}`, w.name], ...(a === 'concept' ? [[path, conceptOf(b)!.title] as [string, string]] : [])]
  const n = NAV.find(x => x[0] === '/' + a && a); if (!n) return []
  const j = a === 'journeys' && JOURNEYS.find(x => x.id === b); return [['/', 'Universe'], [n[0], n[1]], ...(j ? [[path, j.title] as [string, string]] : [])]
}
function Shell() {
  const { pathname } = useLocation(), nav = useNavigate(), { set, tutor, calm } = useUi(), trail = crumbs(pathname), up = trail.at(-2)?.[0], [, a, b] = pathname.split('/')
  const world = a === 'world' ? worldOf(b) : a === 'concept' ? worldOf(conceptOf(b)?.world ?? '') : undefined
  useEffect(() => { document.documentElement.style.setProperty('--accent', world?.color ?? '#8ec5ff') }, [world?.color])
  useEffect(() => { document.documentElement.dataset.calm = calm ? '1' : '' }, [calm])
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement, typing = /INPUT|TEXTAREA|SELECT/.test(el.tagName) && (el as HTMLInputElement).type !== 'range'
      if (typing || e.metaKey || e.ctrlKey || e.altKey) return
      const u = useUi.getState()
      if (e.key === '/') { e.preventDefault(); set({ search: true }) }
      else if (e.key === 'Escape' && !u.search && !u.settings) { if (u.tutor) set({ tutor: false }); else if (up) nav(up) }
    }
    addEventListener('keydown', on); return () => removeEventListener('keydown', on)
  }, [up])
  const chip = 'grid size-11 place-items-center rounded-xl hover:bg-[rgba(170,190,240,.14)]'
  return (
    <div className="relative h-full overflow-hidden">
      <a href="#main" onClick={e => { e.preventDefault(); document.getElementById('main')?.focus() }} className="btn btn-main absolute top-2 left-2 z-[70] -translate-y-24 focus:translate-y-0">Skip to content</a>
      <header className="absolute inset-x-0 top-0 z-40 flex h-14 items-center gap-1 px-2 lg:h-16 lg:px-5" style={{ background: 'linear-gradient(rgba(6,10,24,.88), rgba(6,10,24,.5) 70%, transparent)' }}>
        {up ? <Link to={up} className={`${chip} lg:hidden`} aria-label={`Back to ${trail.at(-2)![1]}`}><Icon n="back" /></Link> : null}
        {trail.length ? <nav aria-label="Breadcrumb" className="min-w-0 flex-1"><ol className="flex min-w-0 items-center gap-2 text-[.98rem]">{trail.map(([to, n], i) => <li key={to} className={`min-w-0 ${i < trail.length - 1 ? 'hidden flex-none text-muted lg:block' : 'truncate font-semibold'}`}>{i < trail.length - 1 ? <><Link className="hover:text-ink" to={to}>{n}</Link><span className="ml-2 opacity-60" aria-hidden>›</span></> : <span aria-current="page">{n}</span>}</li>)}</ol></nav>
          : <Link to="/" className="display flex-1 truncate px-2 text-[1.15rem] font-semibold">Knowledge Universe</Link>}
        <nav aria-label="Main" className="mr-2 hidden gap-1 lg:flex">{NAV.map(([to, n]) => <NavLink key={to} to={to} end={to === '/'} className={({ isActive }) => `flex min-h-11 items-center rounded-xl px-3.5 ${isActive ? 'text-ink' : 'text-muted hover:text-ink'}`}>{n}</NavLink>)}</nav>
        <button className={chip} aria-label="Search" title="Search (press /)" onClick={() => set({ search: true })}><Icon n="search" /></button>
        <button className={chip} aria-label="Tutor" aria-expanded={tutor} title="Tutor" onClick={() => set({ tutor: !tutor })}><Icon n="tutor" /></button>
        <button className={chip} aria-label="Settings" title="Settings" onClick={() => set({ settings: true })}><Icon n="settings" /></button>
      </header>
      <main id="main" tabIndex={-1} className="h-full outline-none">
        <ErrorBoundary k={pathname}><Suspense fallback={<div className="grid h-full place-items-center text-muted" role="status">Loading…</div>}>
          <Routes>
            <Route path="/" element={<Universe />} /><Route path="/world/:id" element={<Universe />} /><Route path="/concept/:id/:tab?" element={<ConceptPage />} />
            <Route path="/labs" element={<Labs />} /><Route path="/journeys/:id?" element={<Journeys />} /><Route path="/graph" element={<Graph />} /><Route path="/dashboard" element={<Dashboard />} /><Route path="*" element={<NotFound />} />
          </Routes></Suspense></ErrorBoundary>
      </main>
      <nav aria-label="Main" className="glass absolute inset-x-0 bottom-0 z-40 flex justify-around border-x-0 border-b-0 pb-[env(safe-area-inset-bottom)] lg:hidden" style={{ background: 'rgba(8,13,30,.94)' }}>{NAV.map(([to, n, i]) => <NavLink key={to} to={to} end={to === '/'} className={({ isActive }) => `flex min-h-14 flex-1 flex-col items-center justify-center gap-0.5 text-[.8rem] ${isActive ? 'text-ink' : 'text-muted'}`}><Icon n={i} s={21} />{n}</NavLink>)}</nav>
      <Search /><Settings />{tutor && <Suspense fallback={null}><Tutor /></Suspense>}
    </div>
  )
}
export default function App() {
  const ready = useProgress(s => s.ready), calm = useUi(s => s.calm)
  if (!ready) return null
  return <MotionConfig reducedMotion={calm ? 'always' : 'user'}><HashRouter><Shell /></HashRouter></MotionConfig>
}
