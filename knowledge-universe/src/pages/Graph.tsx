import { OrbitControls } from '@react-three/drei'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import type { OrbitControls as Controls } from 'three-stdlib'
import * as THREE from 'three'
import { CONCEPTS, EDGES, WORLDS, conceptOf, neighbours, worldOf } from '@/content'
import { masteryOf } from '@/engine/mastery'
import { useProgress } from '@/store/progress'
import { useUi } from '@/store/ui'
import { Html, Wire } from '@/three/kit'
import { hasWebGL } from '@/three/Stage'
import type { WorldId } from '@/types'
import { ErrorBoundary } from '@/ui/ErrorBoundary'
import { LearnLayout } from '@/ui/LearnLayout'
import { GRAPH } from '@/universe/layout'

const deg = new Map(CONCEPTS.map(c => [c.id, neighbours(c.id).length]))
function Net({ at, world, onPick }: { at: string | null; world: WorldId | null; onPick: (id: string) => void }) {
  const near = useMemo(() => new Set(at ? neighbours(at).map(n => n.concept.id) : []), [at]), [hot, setHot] = useState<string | null>(null), ctl = useRef<Controls>(null), { size, camera } = useThree(), calm = useUi(s => s.calm), goal = useMemo(() => new THREE.Vector3(...(at ? GRAPH[at] : [0, 0, 0])), [at])
  useEffect(() => { camera.position.set(0, 0, Math.max(17, 17 / (size.width / size.height))) }, [])
  const near2 = useRef(false); useEffect(() => { near2.current = !!at }, [at])
  // Move in on a chosen idea so that its neighbours have room for their names.
  useFrame((_, dt) => { const c = ctl.current; if (c && near2.current) { const o = camera.position.clone().sub(c.target), want = Math.max(9.5, 9 / (size.width / size.height)); if (o.length() > want + 0.1) camera.position.sub(o.multiplyScalar((1 - want / o.length()) * (calm ? 1 : 1 - Math.exp(-dt * 3)))); else near2.current = false; c.update() }
    if (c && c.target.distanceTo(goal) > 0.01) { const d = goal.clone().sub(c.target).multiplyScalar(calm ? 1 : 1 - Math.exp(-dt * 3.5)); c.target.add(d); camera.position.add(d); c.update() } })
  const vis = (id: string) => (world ? conceptOf(id)!.world === world : true) && (at ? id === at || near.has(id) : true), quiet = useMemo(() => { const p: number[] = [], c: number[] = [], C = new THREE.Color(); for (const e of EDGES) { p.push(...GRAPH[e.a], ...GRAPH[e.b]); for (const x of [e.a, e.b]) { C.set(worldOf(conceptOf(x)!.world)!.color); c.push(C.r, C.g, C.b) } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); return g }, [])
  return (
    <>
      <hemisphereLight args={['#dfe7ff', '#22204a', 2.2]} /><directionalLight position={[4, 6, 8]} intensity={1.6} />
      <lineSegments geometry={quiet}><lineBasicMaterial vertexColors transparent opacity={at || world ? 0.07 : 0.26} /></lineSegments>
      {EDGES.filter(e => (at ? e.a === at || e.b === at : world && (conceptOf(e.a)!.world === world || conceptOf(e.b)!.world === world))).map(e => <Wire key={e.a + e.b} pts={[GRAPH[e.a], GRAPH[e.b]]} c={worldOf(conceptOf(e.a === at ? e.b : e.a)!.world)!.color} o={0.75} w={at ? 2 : 1.2} />)}
      {CONCEPTS.map(c => { const on = c.id === at, v = vis(c.id), r = 0.13 + Math.sqrt(deg.get(c.id)!) * 0.045, col = worldOf(c.world)!.color
        return <group key={c.id} position={GRAPH[c.id]}><mesh scale={r * (on ? 1.5 : hot === c.id ? 1.25 : 1)} onClick={e => { e.stopPropagation(); if (e.delta < 6) onPick(c.id) }} onPointerOver={e => { e.stopPropagation(); setHot(c.id); document.body.style.cursor = 'pointer' }} onPointerOut={() => { setHot(null); document.body.style.cursor = '' }}><sphereGeometry args={[1, 24, 16]} /><meshStandardMaterial color={col} emissive={col} emissiveIntensity={v ? 0.35 : 0.03} transparent={!v} opacity={v ? 1 : 0.22} roughness={0.4} /></mesh>
          {(hot === c.id || on || (at && near.has(c.id)) || (!at && (world ? v : deg.get(c.id)!   >= 10))) && <Html center position={[0, -r - 0.22, 0]} zIndexRange={[9, 0]} style={{ pointerEvents: 'none' }}><span className="tag" style={on ? { background: col, color: '#0a1022', fontWeight: 650 } : undefined}>{c.title}</span></Html>}</group> })}
      <OrbitControls ref={ctl} makeDefault enablePan={false} minDistance={4} maxDistance={60} autoRotate={!at && !calm} autoRotateSpeed={0.35} />
    </>
  )
}
export default function Graph() {
  const [q, setQ] = useSearchParams(), at = conceptOf(q.get('at') ?? '')?.id ?? null, [world, setWorld] = useState<WorldId | null>(null), c = at ? conceptOf(at)! : null, recs = useProgress(s => s.records), low = useUi(s => s.quality === 'low'), pick = (id: string | null) => setQ(id ? { at: id } : {}, { replace: true })
  useEffect(() => { document.documentElement.style.setProperty('--accent', c ? worldOf(c.world)!.color : '#8ec5ff') }, [c])
  return (
    <LearnLayout stage={hasWebGL() ? <ErrorBoundary><div className="stage absolute inset-0" aria-hidden><Canvas dpr={low ? 1 : [1, 1.75]} camera={{ fov: 45, position: [0, 0, 17] }} onPointerMissed={() => pick(null)}><Net at={at} world={world} onPick={id => { setWorld(null); pick(id) }} /></Canvas></div></ErrorBoundary> : <p className="grid h-full place-items-center p-6 text-muted">3D is not available. Use the list to follow connections.</p>}
      panel={<div className="space-y-6"><div><h1 className="text-[1.75rem]">Knowledge graph</h1><p className="mt-1 text-soft">{CONCEPTS.length} ideas and {EDGES.length} connections. Tap an idea to see what it touches.</p></div>
        <select aria-label="Find a concept" value={at ?? ''} onChange={e => { setWorld(null); pick(e.target.value || null) }} className="min-h-11 w-full rounded-xl border border-line bg-raised px-3"><option value="">All ideas</option>{CONCEPTS.map(x => x).sort((a, b) => a.title.localeCompare(b.title)).map(x => <option key={x.id} value={x.id}>{x.title}</option>)}</select>
        {c ? <section><h2 className="text-xl" style={{ color: 'var(--accent)' }}>{c.title}</h2><p className="mt-1 text-soft">{c.hook}</p><Link className="btn btn-main mt-3" to={`/concept/${c.id}`}>{masteryOf(c, recs[c.id]) ? 'Return to this concept' : 'Open this concept'}</Link>
          <ul className="mt-5" data-testid="neighbours">{neighbours(c.id).map(n => <li key={n.concept.id} className="border-t border-line"><button className="flex w-full gap-3 py-2.5 text-left hover:bg-[rgba(170,190,240,.08)]" onClick={() => pick(n.concept.id)}><span className="mt-2 size-2.5 flex-none rounded-full" style={{ background: worldOf(n.concept.world)!.color }} /><span><span className="font-semibold">{n.concept.title}</span><span className="block text-soft">{n.why}</span></span></button></li>)}</ul></section>
          : <section><h2 className="mb-2 text-lg">Show one world</h2><div className="flex flex-wrap gap-2">{WORLDS.map(w => <button key={w.id} aria-pressed={world === w.id} className={`btn btn-sm ${world === w.id ? 'border-ink!' : ''}`} onClick={() => setWorld(world === w.id ? null : w.id)}><span className="size-2.5 rounded-full" style={{ background: w.color }} />{w.name}</button>)}</div>
            <h2 className="mt-6 mb-1 text-lg">Most connected ideas</h2><ul>{[...CONCEPTS].filter(x => !world || x.world === world).sort((a, b) => deg.get(b.id)! - deg.get(a.id)!).slice(0, 7).map(x => <li key={x.id} className="border-t border-line"><button className="flex min-h-11 w-full items-center gap-3 text-left hover:bg-[rgba(170,190,240,.08)]" onClick={() => pick(x.id)}><span className="size-2.5 rounded-full" style={{ background: worldOf(x.world)!.color }} /><span className="flex-1">{x.title}</span><span className="num text-muted">{deg.get(x.id)}</span></button></li>)}</ul></section>}
      </div>} />
  )
}
