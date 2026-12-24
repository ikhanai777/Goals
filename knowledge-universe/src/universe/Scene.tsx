import { OrbitControls } from '@react-three/drei'
import { useFrame, useThree } from '@react-three/fiber'
import { Bloom, EffectComposer } from '@react-three/postprocessing'
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import type { OrbitControls as Controls } from 'three-stdlib'
import * as THREE from 'three'
import { WORLDS, conceptOf, conceptsIn, neighbours, worldOf } from '@/content'
import { masteryOf } from '@/engine/mastery'
import { useProgress } from '@/store/progress'
import { useUi } from '@/store/ui'
import { AutoQuality, Html, Ball, StageTime, Swarm, Wire, frac, rnd, type V3 } from '@/three/kit'
import type { WorldId } from '@/types'
import { BRIDGES, RADIUS, nodePositions, spread, worldPosition } from './layout'
import { Planet } from './Planet'
import { Glow, Nebula, Stars } from './sky'

const V = (p: V3) => new THREE.Vector3(...p)
export interface View { world: WorldId | null; dive: string | null; intro: number; onDived: () => void }

/** Flies between overview, worlds and concepts, then hands control back to the learner. */
function Rig({ view, tall }: { view: View; tall: boolean }) {
  const ctl = useRef<Controls>(null), { camera, size } = useThree(), calm = useUi(s => s.calm), quality = useUi(s => s.quality)
  const s = useRef({ t: 1, dur: 1, p0: new THREE.Vector3(), t0: new THREE.Vector3(), p1: new THREE.Vector3(), t1: new THREE.Vector3(), off: 0, first: true, dive: '' })
  const goal = useMemo(() => {
    const i = WORLDS.findIndex(w => w.id === view.world), aspect = size.width / size.height
    if (i < 0) return { p: tall ? new THREE.Vector3(0, 0.4, Math.max(27, 13.4 / aspect)) : new THREE.Vector3(0, 9.5, Math.max(25.5, 37 / aspect)), t: new THREE.Vector3(0, tall ? 0 : -1.1, 0), side: 0, up: 0 }
    const c = V(worldPosition(i, tall)), wide = size.width >= 1024
    if (view.dive) { const k = conceptsIn(view.world!).findIndex(x => x.id === view.dive), n = c.clone().add(V(nodePositions(view.world!)[Math.max(0, k)])); return { p: n.clone().add(new THREE.Vector3(0, 0, 0.7)), t: n, side: wide ? 210 : 0, up: 0 } }
    return { p: c.clone().add(new THREE.Vector3(0.9, 0.9, wide ? Math.max(11.2, 16.6 / aspect) : Math.max(13, 8.4 / aspect))), t: c, side: wide ? 210 : 0, up: wide ? 0 : size.height * 0.23 }
  }, [view.world, view.dive, tall, size.width, size.height])
  useEffect(() => {
    const q = s.current, c = ctl.current; if (!c) return
    q.p1.copy(goal.p); q.t1.copy(goal.t)
    if (q.first && !view.intro && !view.world) { camera.position.copy(goal.p).multiplyScalar(calm ? 1 : 1.25) }
    if (q.first && view.intro) camera.position.set(3, 26, 74)
    if (q.first && view.world) { camera.position.copy(goal.p).lerp(goal.t, -0.35); c.target.copy(goal.t) }
    q.p0.copy(camera.position); q.t0.copy(c.target); q.t = calm ? 1 : 0; q.dur = view.intro && q.first ? 6.5 : view.dive ? 0.75 : q.first ? 1.4 : 1.9; q.first = false; q.dive = view.dive ?? ''
    if (calm) { camera.position.copy(goal.p); c.target.copy(goal.t); c.update() }
  }, [goal])
  useFrame((_, dt) => {
    const q = s.current, c = ctl.current; if (!c) return
    // Slow renderers still finish flights in real time.
    if (q.t < 1) {
      q.t = Math.min(1, q.t + Math.min(dt, 0.25) / q.dur); const e = q.t < 0.5 ? 4 * q.t ** 3 : 1 - (-2 * q.t + 2) ** 3 / 2
      camera.position.lerpVectors(q.p0, q.p1, e); c.target.lerpVectors(q.t0, q.t1, e); c.update()
    }
    if (q.t >= 1 && q.dive) { q.dive = ''; view.onDived() }
    c.enabled = q.t >= 1
    const cam = camera as THREE.PerspectiveCamera, k = calm ? 1 : 1 - Math.exp(-dt * 4)
    q.off += (goal.side - q.off) * k; const oy = goal.up * (goal.side || view.world ? 1 : 0)
    if (Math.abs(q.off) > 0.5 || oy) cam.setViewOffset(size.width, size.height, q.off, oy, size.width, size.height); else if (cam.view?.enabled) cam.clearViewOffset()
  })
  const auto = !view.world && !calm && quality === 'high' && !tall
  return <OrbitControls ref={ctl} makeDefault enablePan={false} enableDamping dampingFactor={0.07} rotateSpeed={0.45} minDistance={view.world ? 4.6 : 12} maxDistance={view.world ? 28 : 80} minPolarAngle={0.35} maxPolarAngle={Math.PI * 0.72} autoRotate={auto} autoRotateSpeed={0.12} minAzimuthAngle={view.world || tall ? -1 : -Infinity} maxAzimuthAngle={view.world || tall ? 1 : Infinity} onStart={() => { if (useUi.getState().tour === 0) useUi.getState().set({ tour: 1 }) }} />
}

function Bridges({ tall, active }: { tall: boolean; active: string | null }) {
  const arcs = useMemo(() => BRIDGES.map(({ a, b, n }) => {
    const A = V(worldPosition(a, tall)), B = V(worldPosition(b, tall)), m = A.clone().add(B).multiplyScalar(0.5); m.y += 1.2 + A.distanceTo(B) * 0.1; if (tall) m.z -= 3
    const pts = new THREE.QuadraticBezierCurve3(A, m, B).getPoints(28).map(p => [p.x, p.y, p.z] as V3)
    return { a, b, n, pts }
  }), [tall])
  const total = arcs.length
  return (
    <>
      {arcs.map(({ a, b, n, pts }) => { const on = active === WORLDS[a].id || active === WORLDS[b].id; return <Wire key={`${a}-${b}`} pts={pts} c={on ? WORLDS[active === WORLDS[a].id ? b : a].color : '#8fa6e8'} w={on ? 1 + n * 0.4 : 0.6 + n * 0.16} o={active ? (on ? 0.8 : 0.06) : 0.1 + n * 0.028} /> })}
      <Swarm n={total * 3} glow opacity={0.95} f={(o, i, t) => { const k = i % total, x = arcs[k], on = !active || active === WORLDS[x.a].id || active === WORLDS[x.b].id, u = frac(t * (0.03 + rnd(i) * 0.03) + rnd(i, 1)) * 28, j = Math.min(27, Math.floor(u)), f = u - j; o.x = x.pts[j][0] + (x.pts[j + 1][0] - x.pts[j][0]) * f; o.y = x.pts[j][1] + (x.pts[j + 1][1] - x.pts[j][1]) * f; o.z = x.pts[j][2] + (x.pts[j + 1][2] - x.pts[j][2]) * f; o.s = i < total || x.n > (i < total * 2 ? 3 : 6) ? (on ? 0.05 : 0.015) : 0; o.c.set(WORLDS[i % 2 ? x.a : x.b].color) }} />
    </>
  )
}

function Nodes({ world, onOpen, tall, hover, setHover }: { world: WorldId; onOpen: (id: string) => void; tall: boolean; hover: string | null; setHover: (id: string | null) => void }) {
  const cs = conceptsIn(world), pos = nodePositions(world), recs = useProgress(s => s.records), color = worldOf(world)!.color, small = useThree(s => s.size.width) < 1024
  const inside = cs.flatMap((c, i) => c.links.map(([to]) => [i, cs.findIndex(x => x.id === to)] as const)).filter(([a, b]) => b >= 0 && (a < b || !cs[b].links.some(l => l[0] === cs[a].id)))
  return (
    <>
      {inside.map(([a, b]) => { const on = hover && (cs[a].id === hover || cs[b].id === hover), m: V3 = [(pos[a][0] + pos[b][0]) * 0.36, (pos[a][1] + pos[b][1]) * 0.36, -1.9]; return <Wire key={`${a}-${b}`} pts={new THREE.QuadraticBezierCurve3(V(pos[a]), V(m), V(pos[b])).getPoints(20).map(p => [p.x, p.y, p.z] as V3)} c={color} o={on ? 0.95 : 0.24} w={on ? 2.2 : 1} /> })}
      {cs.map((c, i) => { const m = masteryOf(c, recs[c.id]), left = pos[i][0] < -0.15, on = hover === c.id
        return (
          <group key={c.id} position={pos[i]}>
            <Ball s={(c.lab ? 0.17 : 0.125) * (on ? 1.25 : 1)} c={m >= 3 ? '#a5e3a0' : m ? '#ffffff' : color} glow={on ? 1.1 : 0.5} seg={20} onClick={e => { e.stopPropagation(); onOpen(c.id) }} />{c.lab && <mesh rotation={[1.2, 0.3, 0]}><torusGeometry args={[0.27, 0.014, 8, 40]} /><meshBasicMaterial color={color} /></mesh>}
            {(!small || on) && <Html position={[left ? -0.26 : 0.26, 0, 0]} zIndexRange={[8, 0]} style={{ transform: `translate(${left ? '-100%' : '0'}, -50%)` }}><button tabIndex={-1} aria-hidden className={`planet-label text-[14.5px]! ${on ? 'on' : ''}`} onClick={() => onOpen(c.id)} onPointerEnter={() => setHover(c.id)} onPointerLeave={() => setHover(null)}>{c.title}{c.lab && <small style={{ color }}>Laboratory</small>}</button></Html>}
          </group>
        ) })}
      {hover && neighbours(hover).filter(n => n.concept.world !== world).slice(0, 6).map(n => { const k = WORLDS.findIndex(w => w.id === n.concept.world), here = V(worldPosition(WORLDS.findIndex(w => w.id === world), tall)), from = pos[cs.findIndex(c => c.id === hover)], to = V(spread(worldPosition(k, tall), [here.x, here.y, here.z])).sub(here); return <Wire key={n.concept.id} pts={[from, [to.x, to.y, to.z]]} c={WORLDS[k].color} o={0.55} w={1.4} /> })}
    </>
  )
}

/** Eases a world to where the current view wants it. */
function Drift({ to, visible, children }: { to: V3; visible: boolean; children: ReactNode }) {
  const g = useRef<THREE.Group>(null!), goal = useMemo(() => V(to), [to.join()]), calm = useUi(s => s.calm), start = useRef(to)
  useFrame((_, dt) => { g.current.position.lerp(goal, calm ? 1 : 1 - Math.exp(-Math.min(dt, 0.1) * 2.6)) })
  return <group ref={g} position={start.current} visible={visible}>{children}</group>
}
export function UniverseScene({ view, hover, setHover, onWorld, onConcept }: { view: View; hover: string | null; setHover: (c: string | null) => void; onWorld: (w: WorldId) => void; onConcept: (id: string) => void }) {
  const { quality, calm, hoverWorld, set } = useUi(), size = useThree(s => s.size), tall = size.width / size.height < 0.85, low = quality === 'low', recs = useProgress(s => s.records), time = useMemo(() => ({ t: 0 }), [])
  const [shown, setShown] = useState(view.intro ? 0 : 8)
  // Worlds appear one after another during the opening.
  useEffect(() => { if (!view.intro) { setShown(8); return } const id = setInterval(() => setShown(n => Math.min(8, n + 1)), 480); return () => clearInterval(id) }, [view.intro])
  useFrame((_, dt) => { time.t += Math.min(dt, 0.05) * (calm ? 0.25 : 1) }, -1)
  return (
    <StageTime.Provider value={time}>
      <AutoQuality /><Nebula /><Stars n={low ? 1300 : 3200} still={calm} /><Rig view={view} tall={tall} />
      <hemisphereLight args={['#c4d3ff', '#160f30', 0.9]} /><directionalLight position={[-6, 7, 7]} intensity={2.4} color="#fff1e0" />
      {/* The shared core all fields draw from */}
      <group position={[0, tall ? 0.2 : 0, tall ? -5 : 0]}><Glow color="#5f7dff" size={5.4} strength={0.42} /><Glow color="#ffe7c4" size={1.7} strength={0.95} />
        <Swarm n={low ? 110 : 260} glow f={(o, i, t) => { const y = 1 - 2 * rnd(i), r = Math.sqrt(1 - y * y), a = rnd(i, 1) * 6.283 + t * (0.05 + 0.1 * rnd(i, 2)), q = 0.7 + rnd(i, 3) * 0.75; o.x = Math.cos(a) * r * q; o.y = y * q; o.z = Math.sin(a) * r * q; o.s = 0.012 + 0.016 * rnd(i, 4); o.c.set(WORLDS[i % 8].color) }} /></group>
      {!view.world && <Bridges tall={tall} active={hoverWorld} />}
      {WORLDS.map((w, i) => {
        const at = WORLDS.findIndex(x => x.id === view.world), base = worldPosition(i, tall), p = at < 0 || at === i ? base : spread(base, worldPosition(at, tall)), cs = conceptsIn(w.id), n = cs.filter(c => recs[c.id]?.opened).length, here = view.world === w.id, r = tall && !here ? RADIUS * 0.8 : RADIUS
        return (
          <Drift key={w.id} to={p} visible={i < shown}>
            <Planet world={w} r={r} low={low} onClick={view.world || view.intro ? undefined : () => onWorld(w.id)} onHover={h => !view.world && set({ hoverWorld: h ? w.id : null })} />
            {here && <Nodes world={w.id} onOpen={onConcept} tall={tall} hover={hover} setHover={setHover} />}
            {!view.world && i < shown && <Html center position={[0, tall ? -2.05 : -2.75, 0]} zIndexRange={[8, 0]}><button className={`planet-label ${hoverWorld === w.id ? 'on' : ''}`} tabIndex={-1} disabled={!!view.intro} onClick={() => onWorld(w.id)} onPointerEnter={() => set({ hoverWorld: w.id })} onPointerLeave={() => set({ hoverWorld: null })}>{w.name}<small>{n ? `${n} of ${cs.length} opened` : w.tagline}</small></button></Html>}
          </Drift>
        )
      })}
      {!low && <EffectComposer multisampling={4}><Bloom mipmapBlur intensity={0.55} luminanceThreshold={0.72} luminanceSmoothing={0.2} radius={0.62} /></EffectComposer>}
    </StageTime.Provider>
  )
}
export const conceptWorld = (id: string) => conceptOf(id)?.world
