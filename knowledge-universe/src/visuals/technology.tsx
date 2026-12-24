import { useMemo } from 'react'
import * as THREE from 'three'
import { Arrow, Ball, Box, Cyl, Mat, Move, Swarm, TAU, Tag, Torus, Tube, Wire, along, circle, clamp, frac, mix, rnd, type SceneProps, type V3 } from '@/three/kit'
import { turtle } from '@/experiments/technology'
import { fitExperiment, polyval, truth } from '@/sim/stats'

const LAYERS = [3, 5, 5, 2]
const at = (l: number, i: number): V3 => [-2.1 + l * 1.4, (i - (LAYERS[l] - 1) / 2) * 0.62, 0]
const Net = () => {
  const edges = LAYERS.slice(1).flatMap((n, l) => Array.from({ length: LAYERS[l] * n }, (_, k) => [at(l, k % LAYERS[l]), at(l + 1, Math.floor(k / LAYERS[l])), rnd(k, l) * 2 - 1] as const))
  return (
    <group>
      {edges.map(([a, b, w], i) => <Wire key={i} pts={[a, b]} c={w > 0 ? '#7fe3d4' : '#ffb88a'} w={0.6 + Math.abs(w) * 2.6} o={0.25 + Math.abs(w) * 0.5} />)}
      {LAYERS.flatMap((n, l) => Array.from({ length: n }, (_, i) => <Ball key={`${l}${i}`} p={at(l, i)} s={0.19} c={['#8ec5ff', '#7fe3d4', '#7fe3d4', '#f2d58c'][l]} glow={0.3} />))}
      <Swarm n={36} glow f={(o, i, t) => { const e = edges[(i * 7) % edges.length], u = frac(t * 0.35 - e[0][0] * 0.12); o.x = mix(e[0][0], e[1][0], u); o.y = mix(e[0][1], e[1][1], u); o.s = 0.035; o.c.set('#fff') }} />
    </group>
  )
}

const Turtle = ({ v }: SceneProps) => {
  const n = Math.round(v.n ?? 4), pts = useMemo(() => {
    const p = turtle(n, v.turn ?? 90, v.g ?? 0), xs = p.map(q => q[0]), ys = p.map(q => q[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), s = 3.2 / Math.max(x1 - x0, y1 - y0, 0.5)
    return p.map(([x, y]) => [(x - (x0 + x1) / 2) * s, (y - (y0 + y1) / 2) * s, 0.05] as V3)
  }, [n, v.turn, v.g])
  const head = (t: number) => frac(t * 0.12) * 1.15
  return (
    <group>
      <Box p={[0, 0, -0.06]} s={[4.2, 3.8, 0.06]} c="#141d3b" />
      <Swarm n={169} f={(o, i) => { o.x = (i % 13 - 6) * 0.32; o.y = (Math.floor(i / 13) - 6) * 0.29; o.z = -0.02; o.s = 0.012; o.c.set('#5b6a94') }} />
      <Wire pts={pts} c="#7fe3d4" w={3} />
      <Ball p={pts[0]} s={0.09} c="#a5e3a0" glow={0.6} />
      <Move f={(g, t) => { const u = Math.min(1, head(t)), k = Math.min(pts.length - 2, Math.floor(u * (pts.length - 1))), p = along(pts, u); g.position.set(p[0], p[1], 0.16); g.rotation.z = Math.atan2(pts[k + 1][1] - pts[k][1], pts[k + 1][0] - pts[k][0]) }}>
        <group scale={0.8}><mesh scale={[0.2, 0.16, 0.1]}><sphereGeometry args={[1, 24, 16]} /><Mat c="#f2d58c" rough={0.6} /></mesh><Ball p={[0.24, 0, 0]} s={0.07} c="#a5e3a0" />{[[0.12, 0.15], [0.12, -0.15], [-0.12, 0.15], [-0.12, -0.15]].map(([x, y]) => <Ball key={`${x}${y}`} p={[x, y, -0.02]} s={0.055} c="#a5e3a0" />)}</group>
      </Move>
    </group>
  )
}

const N = 31, HIT = 27
const STEPS = (() => { const out: [number, number, number][] = []; let a = 0, b = N - 1; while (a <= b) { const m = (a + b) >> 1; out.push([a, b, m]); if (m === HIT) break; if (m < HIT) a = m + 1; else b = m - 1 } return out })()
const Bars = () => (
  <group>
    <Box p={[0, -1.35, 0]} s={[5.4, 0.08, 1]} c="#26345c" />
    <Swarm n={N} shape="box" f={(o, i, t) => { const [a, b, m] = STEPS[Math.min(STEPS.length - 1, Math.floor(frac(t / 8) * (STEPS.length + 1)))]; const h = 0.35 + i * 0.075; o.x = -2.4 + i * 0.16; o.sx = 0.115; o.sz = 0.4; o.sy = h; o.y = -1.3 + h / 2; o.c.set(i === m ? (m === HIT ? '#a5e3a0' : '#f2d58c') : i >= a && i <= b ? '#7fe3d4' : '#34406b') }} />
    <Move f={(g, t) => { const m = STEPS[Math.min(STEPS.length - 1, Math.floor(frac(t / 8) * (STEPS.length + 1)))][2], x = -2.4 + m * 0.16; g.position.x += (x - g.position.x) * 0.15; g.position.y = -0.7 + m * 0.075 + Math.sin(t * 3) * 0.03 }}><mesh rotation={[Math.PI, 0, 0]}><coneGeometry args={[0.1, 0.22, 16]} /><Mat c="#f2d58c" glow={0.6} /></mesh></Move>
  </group>
)

const Person = ({ x, c }: { x: number; c: string }) => <group position={[x, 0, 0]}><Ball p={[0, 0.35, 0]} s={0.26} c={c} /><Cyl p={[0, -0.3, 0]} a={0.16} b={0.42} h={0.8} c={c} /></group>
/** A longer key gives a tougher shell around the message. */
const Cipher = ({ v }: SceneProps) => {
  const s = clamp((v.bits ?? 38) / 128, 0.08, 1)
  return (
    <group>
      <Person x={-2.3} c="#8ec5ff" /><Person x={2.3} c="#a5e3a0" />
      <group position={[0, 0.9, 0]}><Ball s={0.2} c="#f2a7a0" /><Cyl p={[0, -0.42, 0]} a={0.12} b={0.32} h={0.5} c="#8a4b46" /></group>
      <Wire pts={[[-1.8, -0.4, 0], [1.8, -0.4, 0]]} o={0.4} />
      <Move f={(g, t) => { const u = frac(t * 0.12); g.position.x = mix(-1.7, 1.7, u); g.position.y = -0.4 }}>
        <Box s={[0.34, 0.22, 0.05]} c="#fff6e0" glow={0.3} /><Ball s={0.3 + 0.18 * s} c="#7fe3d4" o={0.18 + 0.35 * s} /><Move f={(g, t) => { g.rotation.set(t * 0.4, t * 0.6, 0) }}><Swarm n={Math.round(8 + 70 * s)} shape="gem" f={(o, i) => { const a = i * 2.4, z = 1 - (2 * (i + 0.5)) / (8 + 70 * s), q = Math.sqrt(1 - z * z), r = 0.32 + 0.2 * s; o.x = Math.cos(a) * q * r; o.y = Math.sin(a) * q * r; o.z = z * r; o.s = 0.035; o.c.set('#7fe3d4') }} /></Move>
      </Move>
      <Swarm n={34} glow f={(o, i, t) => { const u = frac(t * 0.6 + i / 34); o.x = mix(0, (frac(t * 0.12) - 0.5) * 3.4, u) + (rnd(i) - 0.5) * 0.1; o.y = mix(0.7, -0.05, u); o.s = 0.02; o.c.set('#f2a7a0') }} />
      <Tag p={[0, -1.35, 0]}>key strength: {Math.round(v.bits ?? 38)} bits</Tag>
    </group>
  )
}

const Fit = ({ v }: SceneProps) => {
  const deg = Math.round(v.deg ?? 1), noise = v.noise ?? 0.25, n = Math.round(v.n ?? 12), f = useMemo(() => fitExperiment(deg, noise, n), [deg, noise, n]), P = (x: number, y: number, z = 0): V3 => [x * 2.4, clamp(y, -1.9, 1.9) * 0.95, z]
  const xs = Array.from({ length: 81 }, (_, i) => -1 + i / 40)
  return (
    <group>
      <Box p={[0, 0, -0.12]} s={[5.2, 3.8, 0.05]} c="#141d3b" />
      <Wire pts={xs.map(x => P(x, truth(x)))} dash o={0.6} /><Tube pts={xs.filter((_, i) => i % 2 === 0).map(x => P(x, polyval(f.c, x), 0.04))} a={0.035} c="#7fe3d4" glow={0.5} seg={120} />
      <Swarm n={n} f={(o, i) => { [o.x, o.y, o.z] = P(f.tr.xs[i], f.tr.ys[i], 0.08); o.s = 0.075; o.c.set('#ffb88a') }} />
      <Swarm n={60} f={(o, i) => { [o.x, o.y, o.z] = P(f.te.xs[i], f.te.ys[i], 0.02); o.s = 0.035; o.c.set('#aab4ff') }} />
      {f.tr.xs.map((x, i) => <Wire key={`${n}-${i}`} pts={[P(x, f.tr.ys[i], 0.05), P(x, polyval(f.c, x), 0.05)]} c="#ffb88a" o={0.5} w={1} />)}
      <Tag p={[-1.2, -2.05, 0]}>orange: training</Tag><Tag p={[1.2, -2.05, 0]}>violet: test</Tag>
    </group>
  )
}

const sph = (la: number, lo: number, r: number): V3 => [Math.cos(la) * Math.sin(lo) * r, Math.sin(la) * r, Math.cos(la) * Math.cos(lo) * r]
const CITY = [[0.7, -1.2], [0.85, 0], [0.5, 0.6], [0.1, 0.3], [-0.4, -0.5], [0.6, 1.5], [-0.5, 1.1], [0.35, -0.7], [0.62, 2.4], [-0.3, 2.6], [0.4, -2.2]] as const
const ROUTES = [[0, 1], [1, 2], [2, 3], [0, 7], [7, 4], [4, 3], [2, 5], [5, 6], [6, 3], [5, 8], [8, 9], [0, 10], [10, 8]] as const
const arc = (a: number, b: number): V3[] => { const A = new THREE.Vector3(...sph(CITY[a][0], CITY[a][1], 1)), B = new THREE.Vector3(...sph(CITY[b][0], CITY[b][1], 1)); return Array.from({ length: 25 }, (_, i) => { const u = i / 24, p = A.clone().lerp(B, u).normalize().multiplyScalar(1.92 + Math.sin(u * Math.PI) * 0.16 * A.distanceTo(B)); return [p.x, p.y, p.z] }) }
const ARCS = ROUTES.map(([a, b]) => arc(a, b))
const Globe = ({ v }: SceneProps) => {
  const speed = clamp(60 / (v.rtt ?? 66), 0.06, 1.6)
  return (
    <group>
      <Ball s={1.9} c="#123058" rough={0.7} seg={64} />
      <Swarm n={900} glow opacity={0.55} f={(o, i) => { const la = Math.asin(1 - (2 * (i + 0.5)) / 900), lo = i * 2.39996, k = Math.sin(lo * 1.3 + 1) + Math.sin(la * 3 + lo) + Math.cos(lo * 2 - la * 2); [o.x, o.y, o.z] = sph(la, lo, 1.905); o.s = k > 0.4 ? 0.02 : 0; o.c.set('#7fe3d4') }} />
      {ARCS.map((p, i) => <Wire key={i} pts={p} c="#7fe3d4" o={0.55} />)}
      {CITY.map(([la, lo], i) => <Ball key={i} p={sph(la, lo, 1.92)} s={0.055} c="#f2d58c" glow={0.9} seg={12} />)}
      <Swarm n={39} glow f={(o, i, t) => { [o.x, o.y, o.z] = along(ARCS[i % ARCS.length], frac(t * 0.35 * speed + rnd(i))); o.s = 0.035; o.c.set('#fff') }} />
    </group>
  )
}

/** Two Bloch spheres. Low error keeps the state arrow long; noise shrinks it towards the centre. */
const Bloch = ({ x, len, ph }: { x: number; len: number; ph: number }) => (
  <group position={[x, 0, 0]}>
    <Ball s={1.05} c="#7fe3d4" o={0.12} /><Wire pts={circle(1.05)} o={0.5} c="#7fe3d4" /><group rotation={[Math.PI / 2, 0, 0]}><Wire pts={circle(1.05)} o={0.35} c="#7fe3d4" /></group>
    <Wire pts={[[0, -1.05, 0], [0, 1.05, 0]]} dash o={0.5} /><Tag p={[0, 1.22, 0]}>0</Tag><Tag p={[0, -1.24, 0]}>1</Tag>
    <Move f={(g, t) => { g.rotation.y = t * 0.8 + ph; g.scale.setScalar(Math.max(0.05, len)) }}><Arrow from={[0, 0, 0]} to={[0.72, 0.72, 0]} c="#f2d58c" a={0.035} glow={0.7} /></Move>
  </group>
)
const Qubits = ({ v }: SceneProps) => {
  const ok = Math.sqrt(clamp((v.ok ?? 50) / 100, 0, 1))
  return (
    <group><Bloch x={-1.75} len={ok} ph={0} /><Bloch x={1.75} len={ok} ph={Math.PI} />
      <Swarm n={50} glow opacity={0.9} f={(o, i, t) => { const u = frac(i / 50 + t * 0.05); o.x = mix(-0.75, 0.75, u); const a = u * TAU * 2 + (i % 2) * Math.PI + t; o.y = Math.cos(a) * 0.22 * ok; o.z = Math.sin(a) * 0.22 * ok; o.s = 0.03 * ok; o.c.set(i % 2 ? '#d9a8ff' : '#7fe3d4') }} />
      <Torus p={[1.75, 1.6, 0]} r={[Math.PI / 2, 0, 0]} a={0.3} b={0.03} c="#ffb88a" glow={0.5} /><Tag p={[0, -1.6, 0]}>state kept: {Math.round((v.ok ?? 50))}%</Tag>
    </group>
  )
}
export default { 'neural-networks': Net, programming: Turtle, algorithms: Bars, cybersecurity: Cipher, 'machine-learning': Fit, internet: Globe, 'future-tech': Qubits } as Record<string, React.ComponentType<SceneProps>>
