import { useMemo } from 'react'
import * as THREE from 'three'
import { Arrow, Ball, Box, Cyl, Mat, Move, Sheet, Swarm, TAU, Tag, Tube, Wire, clamp, frac, mix, rnd, type SceneProps, type V3 } from '@/three/kit'
import { predatorPrey } from '@/experiments/nature'

export const Tree = ({ p, s = 1, c = '#5fae6b' }: { p: V3; s?: number; c?: string }) => <group position={p} scale={s}><Cyl p={[0, 0.2, 0]} a={0.05} b={0.07} h={0.4} c="#8a6a4d" />{[0, 1, 2].map(i => <mesh key={i} position={[0, 0.5 + i * 0.22, 0]}><coneGeometry args={[0.34 - i * 0.08, 0.38, 12]} /><Mat c={c} rough={0.8} /></mesh>)}</group>
const Animal = ({ n, at, c, s }: { n: number; at: (i: number, t: number) => { x: number; z: number; a: number; on: boolean }; c: string; s: number }) => <>
  <Swarm n={n} f={(o, i, t) => { const p = at(i, t); o.x = p.x; o.z = p.z; o.y = -0.42 + s * 1.1 + Math.abs(Math.sin(t * 5 + i)) * 0.03; o.ry = -p.a; o.sx = s * 1.5; o.sy = o.sz = s * 0.85; o.s = p.on ? 1 : 0; o.c.set(c) }} />
  <Swarm n={n} f={(o, i, t) => { const p = at(i, t); o.x = p.x + Math.cos(p.a) * s * 1.6; o.z = p.z + Math.sin(p.a) * s * 1.6; o.y = -0.42 + s * 1.9 + Math.abs(Math.sin(t * 5 + i)) * 0.03; o.s = p.on ? s * 0.6 : 0; o.c.set(c).multiplyScalar(1.15) }} />
</>
/** Numbers of animals follow the simulated populations as time runs. */
const Eco = ({ v }: SceneProps) => {
  const sim = useMemo(() => predatorPrey({ r: v.r ?? 1, a: v.a ?? 0.1, K: v.K ?? 200 }), [v.r, v.a, v.K]), k = (t: number) => Math.floor(frac(t / 40) * (sim.prey.length - 1))
  const walk = (i: number, t: number, q: number, sp: number) => { const a = rnd(i, q) * TAU + t * sp * (rnd(i, q + 1) > 0.5 ? 1 : -1), r = 0.5 + rnd(i, q + 2) * 1.75; return { x: Math.cos(a) * r, z: Math.sin(a) * r, a: a + (rnd(i, q + 1) > 0.5 ? 1 : -1) * Math.PI / 2 } }
  return (
    <group position={[0, -0.1, 0]}>
      <Cyl p={[0, -0.6, 0]} a={2.7} b={2.4} h={0.35} c="#3f7d4c" seg={64} rough={0.9} /><Cyl p={[0, -0.95, 0]} a={2.4} b={1.5} h={0.5} c="#5a4636" seg={64} rough={1} />
      <mesh position={[1.1, -0.415, -1.2]} rotation={[-Math.PI / 2, 0, 0]} scale={[0.75, 0.5, 1]}><circleGeometry args={[1, 40]} /><Mat c="#6fb7e8" rough={0.1} metal={0.3} /></mesh>
      {Array.from({ length: 12 }, (_, i) => <Tree key={i} p={[-1.9 + rnd(i) * 1.4, -0.42, -1.7 + rnd(i, 1) * 1.6]} s={0.6 + rnd(i, 2) * 0.5} />)}
      <Swarm n={180} shape="cone" rough={0.9} f={(o, i) => { const a = rnd(i, 7) * TAU, r = Math.sqrt(rnd(i, 8)) * 2.55; o.x = Math.cos(a) * r; o.z = Math.sin(a) * r; o.y = -0.37; o.sx = o.sz = 0.02; o.sy = 0.13; o.c.set('#7fcf83') }} />
      <Animal n={110} s={0.055} c="#f1e6d2" at={(i, t) => ({ ...walk(i, t, 0, 0.06), on: i < sim.prey[k(t)][1] / 2 })} /><Animal n={30} s={0.095} c="#ff9e63" at={(i, t) => ({ ...walk(i, t, 11, 0.13), on: i < sim.pred[k(t)][1] })} />
    </group>
  )
}

const Beetle = ({ n, f }: { n: number; f: (i: number) => { p: V3; c: THREE.Color; on?: boolean } }) => <>
  <Swarm n={n} rough={0.25} metal={0.2} f={(o, i, t) => { const q = f(i); [o.x, o.y, o.z] = q.p; o.ry = Math.sin(t * 0.4 + i) * 0.7; o.sx = 0.13; o.sy = 0.07; o.sz = 0.17; o.s = q.on === false ? 0 : 1; o.c.copy(q.c) }} />
  <Swarm n={n} f={(o, i, t) => { const q = f(i), a = Math.sin(t * 0.4 + i) * 0.7; o.x = q.p[0] + Math.sin(a) * 0.17; o.y = q.p[1]; o.z = q.p[2] + Math.cos(a) * 0.17; o.s = q.on === false ? 0 : 0.055; o.c.set('#26345c') }} />
</>
const Evo = () => {
  const spot = (i: number, k: number): V3 => [-2 + k * 2 + (rnd(i, k) - 0.5) * 1.35, -0.52, (rnd(i, k + 3) - 0.5) * 2], A = new THREE.Color('#f2ead0'), B = new THREE.Color('#3f7d4c')
  return (
    <group position={[0, 0.2, 0]}>
      {[0, 1, 2].map(k => <Cyl key={k} p={[-2 + k * 2, -0.68, 0]} a={0.94} b={0.8} h={0.18} seg={48} c={'#4a8a57'} rough={0.95} />)}
      {[0, 1, 2].map(k => <Beetle key={k} n={16} f={i => ({ p: spot(i, k), on: k !== 1 || i % 2 === 0, c: A.clone().lerp(B, k === 0 ? rnd(i, 5) : k === 1 ? 0.35 + rnd(i, 5) * 0.65 : 0.72 + rnd(i, 5) * 0.28) })} />)}
      <Arrow from={[-0.98, 0.1, 0]} to={[-0.5, 0.1, 0]} c="#aab8e8" a={0.025} /><Arrow from={[0.6, 0.1, 0]} to={[1.05, 0.1, 0]} c="#aab8e8" a={0.025} />
      <Move f={(g, t) => { g.position.set(Math.sin(t * 0.8) * 0.45, 0.9 + Math.sin(t * 1.6) * 0.18, Math.cos(t * 0.8) * 0.3); g.rotation.y = Math.cos(t * 0.8) }}><mesh scale={[0.3, 0.14, 0.16]}><sphereGeometry args={[1, 24, 16]} /><Mat c="#8ec5ff" /></mesh><mesh position={[0.36, 0, 0]} rotation={[0, 0, -Math.PI / 2]}><coneGeometry args={[0.05, 0.18, 10]} /><Mat c="#f2d58c" /></mesh>{[1, -1].map(s => <Move key={s} f={(g, t) => { g.rotation.x = s * Math.sin(t * 9) * 0.6 }}><Box p={[-0.03, 0, s * 0.28]} s={[0.22, 0.03, 0.45]} c="#6ba7e0" /></Move>)}</Move>
    </group>
  )
}

const Marine = ({ v }: SceneProps) => {
  const k = v.k ?? 0.03, eu = v.eu ?? 150, y = (z: number) => 1.75 - (z / 1000) * 3.4, me = y(v.z ?? 50), band = clamp(eu / 1000, 0.01, 1) * 3.4
  return (
    <group>
      {Array.from({ length: 14 }, (_, i) => { const z = (i + 0.5) * (1000 / 14), L = Math.exp(-k * z * 0.35); return <Box key={i} p={[0, y(z), -0.4]} s={[4.6, 3.4 / 14, 2]} c={new THREE.Color('#050b22').lerp(new THREE.Color('#4fb4e8'), L).getStyle()} o={0.42} glow={L * 0.35} /> })}
      <Sheet size={2} seg={1} lo="#8fdcff" hi="#8fdcff" live={false} o={0} f={() => 1.75} />
      <Wire pts={[[-2.3, 1.75 - band, 0.65], [2.3, 1.75 - band, 0.65]]} dash c="#f2d58c" /><Tag p={[2.35, 1.75 - band, 0.7]}>1% light</Tag>
      <Swarm n={120} glow f={(o, i, t) => { o.x = (rnd(i) - 0.5) * 4.3; o.y = 1.7 - rnd(i, 1) * band; o.z = 0.65 + rnd(i, 2) * 0.1 + Math.sin(t + i) * 0.03; o.s = 0.018; o.c.set('#a5e3a0') }} />
      <Swarm n={34} f={(o, i, t) => { const u = frac(t * 0.05 + i / 34) - 0.5; o.x = u * 4.2; o.y = 1.2 + Math.sin(i * 2.1) * 0.28 + Math.sin(t + i) * 0.03; o.z = 0.72; o.sx = 0.085; o.sy = 0.035; o.sz = 0.03; o.c.set('#ffd9a0') }} />
      <Swarm n={90} f={(o, i, t) => { o.x = (rnd(i, 4) - 0.5) * 4.3; o.y = 1.6 - frac(rnd(i, 5) + t * 0.03) * 3.3; o.z = 0.7; o.s = 0.01; o.c.set('#cfd8f3') }} />
      <Swarm n={14} glow f={(o, i, t) => { o.x = (rnd(i, 6) - 0.5) * 4 + Math.sin(t * 0.3 + i) * 0.2; o.y = -0.3 - rnd(i, 7) * 1.1; o.z = 0.72; o.s = 0.03 * (0.5 + 0.5 * Math.sin(t * 2 + i * 3)); o.c.set('#7fe3d4') }} />
      <Box p={[0, -1.75, 0]} s={[4.8, 0.18, 2.3]} c="#2b2438" />
      <Cyl p={[0.9, -1.45, 0.75]} a={0.1} b={0.28} h={0.5} c="#6b5a66" rough={1} /><Swarm n={40} opacity={0.6} f={(o, i, t) => { const u = frac(t * 0.25 + i / 40); o.x = 0.9 + Math.sin(i + u * 4) * 0.12 * (0.4 + u); o.y = -1.2 + u * 0.75; o.z = 0.8; o.s = 0.03 + u * 0.06; o.c.set('#8b8398') }} />
      <Swarm n={12} shape="cyl" f={(o, i, t) => { o.x = 0.45 + (i % 6) * 0.17 + (i > 5 ? 0.07 : 0); o.y = -1.5; o.z = 0.95 + (i % 2) * 0.12; o.sx = o.sz = 0.02; o.sy = 0.32; o.rz = Math.sin(t + i) * 0.1; o.c.set('#f2a7a0') }} />
      <group position={[-1.1, me, 0.95]}><Ball s={0.16} c="#f2d58c" /><Ball p={[0.1, 0.02, 0.08]} s={0.09} c="#cfe6ff" rough={0.1} /><Tag p={[0.65, 0, 0]}>{Math.round(v.z ?? 50)} m</Tag></group>
    </group>
  )
}

const Plates = ({ v }: SceneProps) => {
  const w = clamp((v.w ?? 1500) / 12000, 0.06, 1), s = clamp((v.v ?? 2.5) / 16, 0.05, 1)
  return (
    <group>
      <Box p={[0, -1.35, 0]} s={[5.4, 1.1, 1.8]} c="#a8432f" glow={0.25} /><Swarm n={60} glow opacity={0.7} f={(o, i, t) => { const a = t * (0.1 + 0.3 * s) + i * 0.7, side = i % 2 ? 1 : -1; o.x = -1.2 + side * (0.95 + Math.cos(a) * 0.75); o.y = -1.35 + Math.sin(a) * 0.4 * -side; o.z = 0.92; o.s = 0.03; o.c.set('#ffb88a') }} />
      {/* Oceanic plates on both sides of the ridge */}
      <Box p={[-2.0, 0.02, 0]} s={[1.5, 0.3, 1.8]} c="#5d6a8c" /><Box p={[0.1, 0.02, 0]} s={[2.5, 0.3, 1.8]} c="#5d6a8c" />
      <mesh position={[-1.2, 0.2, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[1, 1, 1]}><cylinderGeometry args={[0.34, 0.34, 1.8, 3]} /><Mat c="#76839f" rough={0.9} /></mesh><Box p={[-1.2, 0.35, 0]} s={[0.1, 0.36, 1.78]} c="#ff8a4d" glow={1} />
      <group position={[1.75, -0.52, 0]} rotation={[0, 0, -0.75]}><Box s={[1.6, 0.3, 1.78]} c="#4d5979" /></group>
      <Box p={[2.15, 0.25, 0]} s={[1.3, 0.5, 1.8]} c="#7c9a68" rough={0.9} />
      {[-0.5, 0.1, 0.6].map(z => <group key={z} position={[2.15, 0.75, z]}><mesh><coneGeometry args={[0.3, 0.6, 20]} /><Mat c="#6b5a58" rough={1} /></mesh><Ball p={[0, 0.3, 0]} s={0.07} c="#ff8a4d" glow={1} /></group>)}
      <Swarm n={36} opacity={0.5} f={(o, i, t) => { const u = frac(t * 0.12 + i / 36); o.x = 2.15 + u * 0.3 * Math.sin(i); o.y = 1.1 + u * 0.7; o.z = [-0.5, 0.1, 0.6][i % 3]; o.s = 0.04 + u * 0.09; o.c.set('#9aa3bd') }} />
      {/* Magnetic stripes move away from the ridge */}
      <Swarm n={24} shape="box" f={(o, i, t) => { const u = frac(i / 24 * 2 + t * 0.03 * (0.4 + s * 3)), side = i < 12 ? -1 : 1, L = side < 0 ? 1.45 : 2.35; o.x = -1.2 + side * (0.12 + u * L); o.y = 0.185; o.sx = 0.07; o.sy = 0.02; o.sz = 1.8; o.s = 1; o.c.set(i % 2 ? '#f2d58c' : '#8ec5ff') }} />
      <Box p={[-0.35, 0.5, 0]} s={[3.7, 0.32, 1.78]} c="#4fb4e8" o={0.22} />
      <Arrow from={[-1.45, 0.85, 0.5]} to={[-1.45 - 0.2 - w * 0.9, 0.85, 0.5]} c="#fff" a={0.03} /><Arrow from={[-0.95, 0.85, 0.5]} to={[-0.75 + w * 1.6, 0.85, 0.5]} c="#fff" a={0.03} />
      <Tag p={[-1.2, 1.5, 0.5]}>ocean {Math.round(v.w ?? 1500).toLocaleString('en-US')} km wide</Tag>
    </group>
  )
}

const Climate = ({ v }: SceneProps) => {
  const co2 = v.co2 ?? 280, al = v.al ?? 0.3, T = v.T ?? 15, warm = clamp((T - 16) / 14), ghg = Math.round(clamp(co2 / 5, 30, 240))
  return (
    <group>
      <Ball s={1.15} seg={64} c={new THREE.Color('#2a6fb8').lerp(new THREE.Color('#c4705a'), warm * 0.55).getStyle()} rough={0.7} />
      <Swarm n={2600} f={(o, i) => { const y = 1 - (2 * (i + 0.5)) / 2600, r = Math.sqrt(1 - y * y), a = i * 2.39996, ice = Math.abs(y) > 1.25 - al * 1.15, x = Math.cos(a) * r, z = Math.sin(a) * r, land = Math.sin(x * 3.1 + 1) + Math.sin(z * 2.7 + y * 2.2) + Math.sin(y * 4.3 - x * 2) * 0.7 > 0.55; o.x = Math.cos(a) * r * 1.15; o.y = y * 1.15; o.z = Math.sin(a) * r * 1.15; o.s = ice ? 0.042 : land ? 0.038 : 0; o.c.set(ice ? '#f3f8ff' : '#6aa36b') }} />
      <Ball s={1.62} c="#8ec5ff" o={0.09} seg={48} />
      <Swarm n={ghg} opacity={0.85} f={(o, i, t) => { const y = 1 - 2 * rnd(i), r = Math.sqrt(1 - y * y), a = rnd(i, 1) * TAU + t * 0.05, q = 1.3 + rnd(i, 2) * 0.28; o.x = Math.cos(a) * r * q; o.y = y * q; o.z = Math.sin(a) * r * q; o.s = 0.024; o.c.set('#d9a8ff') }} />
      <Swarm n={30} glow f={(o, i, t) => { const u = frac(t * 0.3 + i / 30), refl = i % 10 < al * 10, yy = ((i % 6) - 2.5) * 0.3; if (u < 0.6) { o.x = mix(-3, -1.1, u / 0.6); o.y = yy + 0.5 * (1 - u / 0.6) } else if (refl) { o.x = mix(-1.1, -2.6, (u - 0.6) / 0.4); o.y = yy + (u - 0.6) * 3 } else o.s = 0; if (o.s) o.s = 0.045; o.c.set('#ffe9a8') }} />
      <Swarm n={40} glow f={(o, i, t) => { const u = frac(t * 0.22 + i / 40), a = (rnd(i) - 0.5) * 2.6, back = rnd(i, 1) < clamp(0.35 + Math.log2(co2 / 280) * 0.18, 0.1, 0.85), q = back ? 1.15 + Math.sin(u * Math.PI) * 0.36 : 1.15 + u * 1.5; o.x = Math.cos(a) * q; o.y = Math.sin(a) * q; o.z = 0.3; o.s = 0.04; o.c.set('#ff8a6a') }} />
      <Tag p={[0, -1.85, 0]}>{T.toFixed(1)} °C</Tag>
    </group>
  )
}

const Plant = ({ v }: SceneProps) => {
  const A = clamp((v.A ?? 20) / 80, 0.03, 1), leaf: [V3, V3, number][] = [[[0.75, 1.0, 0], [0, 0.35, 0.45], 1], [[-0.75, 0.35, 0], [0, 0.35, 2.75], 0.95], [[0.55, 0.05, -0.35], [0, 1.1, 0.5], 0.75], [[-0.4, 1.35, 0.2], [0, -0.6, 2.4], 0.7]]
  return (
    <group>
      <Tube a={0.07} c="#5fae6b" pts={[[0, -1.0, 0], [0.05, 0, 0], [-0.04, 0.9, 0], [0, 1.6, 0]]} />
      {leaf.map(([p, r, s], i) => <group key={i} position={p} rotation={r} scale={s}><mesh scale={[0.85, 0.05, 0.42]}><sphereGeometry args={[1, 40, 20]} /><Mat c={new THREE.Color('#8f9a55').lerp(new THREE.Color('#57c26c'), clamp(A * 1.6)).getStyle()} rough={0.5} glow={A * 0.12} /></mesh><Wire pts={[[-0.8, 0.055, 0], [0.8, 0.055, 0]]} c="#cdf3cf" o={0.6} /></group>)}
      <Swarm n={14} f={(o, i) => { o.x = -1.35 + (i % 7) * 0.18; o.y = 0.5 - (i % 7) * 0.075 + 0.03; o.z = 0.12 + (i > 6 ? -0.24 : 0); o.sx = 0.035; o.sy = 0.02; o.sz = 0.02; o.c.set('#2c5b35') }} />
      <Cyl p={[0, -1.12, 0]} a={1.7} h={0.14} c="#6b4f3a" rough={1} seg={48} /><Cyl p={[0, -1.6, 0]} a={1.68} b={1.3} h={0.85} c="#5a4030" o={0.45} rough={1} seg={48} />
      {Array.from({ length: 9 }, (_, i) => { const a = (i / 9) * TAU; return <Tube key={i} a={0.03} seg={24} c="#d8c2a0" pts={[[0, -1.05, 0], [Math.cos(a) * 0.3, -1.35, Math.sin(a) * 0.3], [Math.cos(a + 0.3) * 0.75, -1.65, Math.sin(a + 0.3) * 0.75]]} /> })}
      <Swarm n={60} glow f={(o, i, t) => { const u = frac(t * 0.4 + rnd(i)); o.x = mix(2.6, 0.7, u) + (rnd(i, 1) - 0.5) * 1.3; o.y = mix(2.7, 0.9, u); o.z = (rnd(i, 2) - 0.5) * 0.8; o.s = i < (v.L ?? 200) / 2000 * 60 ? 0.032 : 0; o.c.set('#ffe9a8') }} />
      <Swarm n={50} f={(o, i, t) => { const u = frac(t * 0.18 + rnd(i, 3)); o.x = mix(-2.6, -0.8, u); o.y = 0.4 + (rnd(i, 4) - 0.5) * 1.6 * (1 - u); o.z = (rnd(i, 5) - 0.5) * 1.2 * (1 - u); o.s = i < (v.C ?? 420) / 1500 * 50 ? 0.04 : 0; o.c.set('#aab8d8') }} />
      <Swarm n={50} glow f={(o, i, t) => { const u = frac(t * 0.22 + rnd(i, 6)); o.x = (rnd(i, 7) - 0.5) * 1.8; o.y = 1 + u * 1.5; o.z = (rnd(i, 8) - 0.5); o.s = i < A * 50 ? 0.034 : 0; o.c.set('#8ec5ff') }} />
      <Tag p={[-2.2, 1.35, 0]}>grey: CO₂ in</Tag><Tag p={[0.2, 2.65, 0]}>blue: O₂ out</Tag>
    </group>
  )
}

/** A flock steering by three local rules (boids), stepped with stage time. */
const Flock = ({ v }: SceneProps) => {
  const n = Math.round(clamp((v.n ?? 4) * 4, 8, 200))
  const birds = useMemo(() => Array.from({ length: 200 }, (_, i) => ({ p: new THREE.Vector3((rnd(i) - 0.5) * 3, 0.6 + (rnd(i, 1) - 0.5) * 1.5, (rnd(i, 2) - 0.5) * 2), v: new THREE.Vector3(rnd(i, 3) - 0.5, 0, rnd(i, 4) - 0.5).normalize() })), [])
  const hawk = (t: number) => new THREE.Vector3(Math.cos(t * 0.35) * 2.3, 1.15 + Math.sin(t * 0.5) * 0.5, Math.sin(t * 0.35) * 1.4), w = useMemo(() => ({ last: 0, a: new THREE.Vector3(), b: new THREE.Vector3(), e: new THREE.Euler(), q: new THREE.Quaternion(), up: new THREE.Vector3(0, 1, 0) }), [])
  const step = (t: number) => {
    const dt = Math.min(0.04, t - w.last); w.last = t; if (dt <= 0) return
    const h = hawk(t)
    for (let i = 0; i < n; i++) {
      const b = birds[i], c = w.a.set(0, 0, 0), m = w.b.set(0, 0, 0); let k = 0, sx = 0, sy = 0, sz = 0
      for (let j = 0; j < n; j++) if (j !== i) { const q = birds[j], dx = b.p.x - q.p.x, dy = b.p.y - q.p.y, dz = b.p.z - q.p.z, d2 = dx * dx + dy * dy + dz * dz; if (d2 < 0.5) { k++; c.add(q.p); m.add(q.v); if (d2 < 0.05) { const f = 0.05 / (d2 + 0.004); sx += dx * f; sy += dy * f; sz += dz * f } } }
      if (k) { c.divideScalar(k).sub(b.p); m.divideScalar(k); b.v.addScaledVector(c, dt * 1.6).addScaledVector(m, dt * 1.8); b.v.x += sx * dt * 3; b.v.y += sy * dt * 3; b.v.z += sz * dt * 3 }
      const hd = b.p.distanceTo(h); if (hd < 0.9) b.v.addScaledVector(c.copy(b.p).sub(h), (dt * 6) / (hd + 0.1))
      b.v.x -= b.p.x * dt * 0.45; b.v.y -= (b.p.y - 0.6) * dt * 0.8; b.v.z -= b.p.z * dt * 0.6; b.v.setLength(clamp(b.v.length(), 0.7, 1.15)); b.p.addScaledVector(b.v, dt)
    }
  }
  return (
    <group>
      <Swarm n={n} shape="cone" f={(o, i, t) => { if (i === 0) step(t); const b = birds[i]; o.x = b.p.x; o.y = b.p.y; o.z = b.p.z; w.e.setFromQuaternion(w.q.setFromUnitVectors(w.up, w.a.copy(b.v).normalize())); o.rx = w.e.x; o.ry = w.e.y; o.rz = w.e.z; o.sx = 0.05; o.sz = 0.025; o.sy = 0.17; o.c.set('#cfe9d0') }} />
      <Move f={(g, t) => { const h = hawk(t); g.position.copy(h); g.rotation.y = -t * 0.35 - Math.PI / 2 }}><mesh rotation={[0, 0, -Math.PI / 2]}><coneGeometry args={[0.09, 0.42, 12]} /><Mat c="#f2a7a0" glow={0.3} /></mesh><Box s={[0.14, 0.02, 0.72]} c="#c77" /></Move>
      <Cyl p={[0, -1.4, 0]} a={2.7} h={0.08} c="#2b4d3a" seg={48} rough={1} />{[[-1.6, 0.6], [1.7, -0.8], [0.4, 1.3], [-0.6, -1.4], [2, 0.7]].map(([x, z], i) => <Tree key={i} p={[x, -1.36, z]} s={0.8} c="#3f7d4c" />)}
      <Tag p={[0, -1.75, 0]}>noticed in time: {Math.round(v.det ?? 60)}%</Tag>
    </group>
  )
}
export default { ecosystems: Eco, evolution: Evo, marine: Marine, geology: Plates, climate: Climate, plants: Plant, 'animal-behaviour': Flock } as Record<string, React.ComponentType<SceneProps>>
