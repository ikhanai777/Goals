import { useEffect, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import { AU_YR, PLACES, fallTime, launch, orbit, stepBody, type Body } from '@/sim/gravity'
import { Ball, Box, Move, Sheet, Tag, Wire, useTick, type V3 } from '@/three/kit'
import { Segments, Slider, Toggle } from '@/ui/controls'
import { LabShell, Note, type LabProps } from './Shell'

const DEF = { mass: 1, r: 1, v: 24 }
/** Path left behind by a moving object. */
function Trail({ at, n = 500, c, k }: { at: () => V3; n?: number; c: string; k: unknown }) {
  const line = useMemo(() => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setDrawRange(0, 0); const l = new THREE.Line(g, new THREE.LineBasicMaterial({ color: c, transparent: true, opacity: 0.9 })); l.frustumCulled = false; return l }, [n, c]), count = useRef(0)
  useEffect(() => { count.current = 0; line.geometry.setDrawRange(0, 0) }, [k, line]); useEffect(() => () => { line.geometry.dispose(); (line.material as THREE.Material).dispose() }, [line])
  useTick((_, dt) => { if (!dt) return; const a = line.geometry.attributes.position as THREE.BufferAttribute, p = at(); if (count.current >= n) { a.array.copyWithin(0, 3); count.current = n - 1 } a.setXYZ(count.current++, ...p); a.needsUpdate = true; line.geometry.setDrawRange(0, count.current) })
  return <primitive object={line} />
}
/** Arrow driven every frame, for forces and velocities. */
export function LiveArrow({ f, c }: { f: () => { p: V3; d: V3 }; c: string }) {
  const g = useRef<THREE.Group>(null!), up = useMemo(() => new THREE.Vector3(0, 1, 0), []), d = useMemo(() => new THREE.Vector3(), [])
  useTick(() => { const x = f(); d.set(...x.d); const l = d.length(); g.current.visible = l > 0.05; g.current.position.set(...x.p); if (l) g.current.quaternion.setFromUnitVectors(up, d.divideScalar(l)); g.current.scale.set(1, l, 1) })
  return <group ref={g}><mesh position={[0, 0.42, 0]}><cylinderGeometry args={[0.022, 0.022, 0.84, 8]} /><meshBasicMaterial color={c} /></mesh><mesh position={[0, 0.9, 0]}><coneGeometry args={[0.07, 0.2, 12]} /><meshBasicMaterial color={c} /></mesh></group>
}
function OrbitScene({ mass, r, k, run, arrows, onCrash }: { mass: number; r: number; k: number; run: number; arrows: boolean; onCrash: () => void }) {
  const o = orbit(mass, r, k), view = Math.min(r * 4, Math.max(r, Number.isFinite(o.far) ? o.far : r * 3)), s = 3.1 / view, b = useRef<Body>(launch(mass, r, k)), hit = useRef(false), y = 0
  useEffect(() => { b.current = launch(mass, r, k); hit.current = false }, [run, mass, r, k])
  const rate = Math.sqrt(view ** 3 / mass) / 5.5
  const path = useMemo(() => { const q = launch(mass, r, k), pts: V3[] = [[q.x * s, 0, 0]], T = o.bound ? o.period : rate * 12; let t = 0, i = 0; while (t < T && i++ < 9000) { const d = Math.hypot(q.x, q.y); if (d < 0.03 || d > view * 3.4) break; const dt = Math.min(T / 160, 0.02 * d ** 1.5 / Math.sqrt(mass)); stepBody(q, mass, dt); t += dt; if (i % 3 === 0) pts.push([q.x * s, 0, -q.y * s]) } return pts }, [mass, r, k])
  useTick((_, dt) => {
    if (!run || hit.current) return
    let left = dt * rate, n = 0
    while (left > 0 && n++ < 500) { const d = Math.hypot(b.current.x, b.current.y); if (d < 0.03) { hit.current = true; onCrash(); return } if (d > view * 9) return; const h = Math.min(left, 0.012 * d ** 1.5 / Math.sqrt(mass)); stepBody(b.current, mass, h); left -= h }
  })
  const at = (): V3 => [b.current.x * s, y, -b.current.y * s], star = 0.24 + 0.1 * Math.cbrt(mass), col = mass < 0.6 ? '#ffb27a' : mass < 1.5 ? '#ffe3a3' : mass < 3 ? '#fff4e0' : '#cfe0ff'
  return (
    <>
      <group position={[0, -0.35, 0]}><Sheet wire live={false} size={9} seg={60} lo="#8ec5ff" hi="#2a3d78" o={0.34} range={1.3} f={(x, z) => -0.55 * Math.sqrt(mass) / (Math.hypot(x, z) + 0.34)} /></group>
      <Ball s={star} c={col} glow={1.5} /><pointLight intensity={16} color={col} />
      <Wire pts={path} c="#8fa6e8" dash o={0.75} />
      <Trail k={`${run}-${mass}-${r}-${k}`} at={at} c="#ffffff" />
      <Move f={g => g.position.set(...at())}><Ball s={0.13} c="#6fa8e8" rough={0.6} /></Move>
      {arrows && <><LiveArrow c="#a5e3a0" f={() => { const q = b.current, w = 0.95 / (orbit(mass, r, 1).vCirc / AU_YR); return { p: at(), d: [q.vx * w, 0, -q.vy * w] } }} /><LiveArrow c="#ffb27a" f={() => { const q = b.current, d = Math.hypot(q.x, q.y), f = Math.min(1.6, 0.8 * (r / d) ** 2); return { p: at(), d: [(-q.x / d) * f, 0, (q.y / d) * f] } }} /></>}
    </>
  )
}
function DropScene({ h, run, heavy }: { h: number; run: number; heavy: boolean }) {
  const t0 = useRef(-1), now = useRef(0); useEffect(() => { t0.current = run ? now.current : -1 }, [run]); useTick(t => { now.current = t })
  return <>{PLACES.map((p, i) => { const x = -2.7 + i * 1.8, T = fallTime(h, p.g)
    return <group key={p.n}><Box p={[x, -1.75, 0]} s={[1.4, 0.12, 1.4]} c={['#b9bdca', '#d08a62', '#5f9a6a', '#d9b78e'][i]} rough={0.9} /><Tag p={[x, -2.15, 0]}>{p.n}</Tag><Wire pts={[[x - 0.65, -1.69, -0.3], [x - 0.65, 1.6, -0.3]]} c="#5b6b9a" />
      {[0, 1].map(k => <Move key={k} f={g => { const t = t0.current < 0 ? 0 : (now.current - t0.current), y = t >= T ? 0 : h - 0.5 * p.g * t * t; g.position.set(x + (k ? 0.3 : -0.3), -1.69 + (k && heavy ? 0.24 : 0.13) + (y / h) * 3, 0) }}><Ball s={k && heavy ? 0.24 : 0.13} c={k ? '#d07a3c' : '#8ec5ff'} metal={0.3} /></Move>)}
      {run > 0 && <Tag p={[x, 1.85, 0]}>{T.toFixed(2)} s</Tag>}</group> })}</>
}
export default function Gravity(props: LabProps) {
  const [mode, setMode] = useState<'orbit' | 'drop'>('orbit'), [p, setP] = useState(DEF), [run, setRun] = useState(0), [crash, setCrash] = useState(false), [arrows, setArrows] = useState(true), [h, setH] = useState(20), [heavy, setHeavy] = useState(true), [drop, setDrop] = useState(0)
  const vc = orbit(p.mass, p.r, 1).vCirc, o = orbit(p.mass, p.r, p.v / vc), go = run > 0, set = (k: keyof typeof DEF) => (v: number) => { setP({ ...p, [k]: v }); setRun(0); setCrash(false) }
  const shape = o.crash ? 'falls into the star' : !o.bound ? 'escapes' : o.e < 0.05 ? 'circle' : 'ellipse'
  return (
    <LabShell {...props} distance={mode === 'orbit' ? 8.4 : 8.8} elevate={mode === 'orbit' ? 0.72 : 0.12} onReset={() => { setP(DEF); setRun(0); setCrash(false); setMode('orbit'); setDrop(0); setH(20) }}
      tests={{ circle: go && o.bound && o.e < 0.05 && p.r >= 2, fast: go && o.bound && !o.crash && o.period * 365.25 < 100, escape: go && !o.bound }}
      scene={mode === 'orbit' ? <OrbitScene mass={p.mass} r={p.r} k={p.v / vc} run={run} arrows={arrows} onCrash={() => setCrash(true)} /> : <DropScene h={h} run={drop} heavy={heavy} />}
      overlay={mode === 'drop' ? drop > 0 && <Note>On each world both balls land together. Mass cancels out, and only the local gravity counts. Air is left out.</Note> : crash ? <Note>The planet fell into the star. Too little sideways speed means the fall never misses.</Note> : go && !o.bound ? <Note>Escaping: it keeps slowing down but will never return.</Note> : null}
      now={mode === 'orbit' ? [{ label: 'Speed for a circle here', value: vc, unit: 'km/s', digits: 3 }, { label: 'Predicted path', value: shape }, { label: 'Eccentricity', value: o.e, digits: 2 }, { label: 'Length of a year', value: o.bound && !o.crash ? o.period * 365.25 : 'none', unit: o.bound && !o.crash ? 'days' : '', digits: 3 }, { label: 'Closest approach', value: o.near, unit: 'AU', digits: 2 }, { label: 'Farthest distance', value: o.far, unit: 'AU', digits: 2 }] : PLACES.map(x => ({ label: `${x.n}, ${x.g} m/s²`, value: fallTime(h, x.g), unit: 's', digits: 3 }))}>
      <Segments label="Experiment" value={mode} onChange={setMode} options={[['orbit', 'Orbits'], ['drop', 'Falling objects']]} />
      {mode === 'orbit' ? <>
        <Slider label="Mass of the star" value={p.mass} min={0.2} max={5} step={0.1} unit="× Sun" onChange={set('mass')} /><Slider label="Starting distance" value={p.r} min={0.3} max={4} step={0.05} unit="AU" onChange={set('r')} /><Slider label="Sideways speed" value={p.v} min={0} max={120} step={0.5} unit="km/s" digits={3} onChange={set('v')} />
        <Toggle label="Show velocity and force" hint="Green is velocity, orange is the pull of gravity." on={arrows} onChange={setArrows} />
        <button className="btn btn-main w-full" onClick={() => { setCrash(false); setRun(run + 1) }}>{go ? 'Launch again' : 'Launch the planet'}</button></>
        : <><Slider label="Height" value={h} min={5} max={100} step={5} unit="m" onChange={v => { setH(v); setDrop(0) }} /><Toggle label="Make the right ball ten times heavier" on={heavy} onChange={v => { setHeavy(v); setDrop(0) }} /><button className="btn btn-main w-full" onClick={() => setDrop(drop + 1)}>Drop them</button></>}
    </LabShell>
  )
}
