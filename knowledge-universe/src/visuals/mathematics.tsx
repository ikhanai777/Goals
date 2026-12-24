import { useMemo } from 'react'
import * as THREE from 'three'
import { Ball, Box, Cyl, Swarm, Tag, Tube, Wire, clamp, frac, rnd, type SceneProps, type V3 } from '@/three/kit'
import { gauss, rng } from '@/engine/rng'
import { seeds } from '@/experiments/mathematics'
import { Bar } from './engineering'

const Scale = ({ v }: SceneProps) => {
  const k = Math.round(clamp(v.k ?? 2, 1, 10)), s = 2.6 / k, A = new THREE.Color('#aab4ff'), B = new THREE.Color('#f2d58c'), ball = !!v.sh
  return (
    <group rotation={[0, 0.35, 0]}>
      <Swarm n={k ** 3} shape={ball && k === 1 ? 'ball' : 'box'} rough={0.35} f={(o, i, t) => { const x = i % k, y = Math.floor(i / k) % k, z = Math.floor(i / k / k), c = (k - 1) / 2, e = 1 + 0.07 * (1 + Math.sin(t * 0.6)); o.x = (x - c) * s * e; o.y = (y - c) * s * e; o.z = (z - c) * s * e; o.s = s * 0.95 * (ball && k === 1 ? 0.5 : 1); if (ball && Math.hypot(x - c, y - c, z - c) > k / 2 + 0.01) o.s = 0; const inner = x > 0 && y > 0 && z > 0 && x < k - 1 && y < k - 1 && z < k - 1; o.c.copy(inner ? B : A).multiplyScalar(0.85 + 0.2 * rnd(i)) }} />
      <Tag p={[0, -1.95, 0]}>{k ** 3} times the volume, {k * k} times the surface</Tag>
    </group>
  )
}

const Axes = ({ x0 = -2.5, x1 = 2.5, y0 = -1.9, y1 = 1.9, ox = 0, oy = 0 }) => <><Bar a={[x0, oy, -0.02]} b={[x1, oy, -0.02]} c="#6d7bab" r={0.015} /><Bar a={[ox, y0, -0.02]} b={[ox, y1, -0.02]} c="#6d7bab" r={0.015} /></>
const Quadratic = ({ v }: SceneProps) => {
  const a = v.a ?? 0.5, b = v.b ?? -1, c = v.c ?? -2, k = 0.45, f = (x: number) => a * x * x + b * x + c, pts: V3[] = []
  for (let x = -5.4; x <= 5.4; x += 0.09) { const y = f(x) * k; if (Math.abs(y) < 1.95) pts.push([x * k, y, 0]) }
  const D = b * b - 4 * a * c, roots = Math.abs(a) < 1e-9 ? (b ? [-c / b] : []) : D >= -1e-9 ? [1, -1].map(s => (-b + s * Math.sqrt(Math.max(0, D))) / (2 * a)) : []
  return (
    <group>
      <Box p={[0, 0, -0.1]} s={[5.2, 4, 0.04]} c="#141d3b" /><Swarm n={99} f={(o, i) => { o.x = (i % 11 - 5) * k; o.y = (Math.floor(i / 11) - 4) * k; o.z = -0.06; o.s = 0.014; o.c.set('#5b6a94') }} /><Axes />
      {pts.length > 3 && <Tube pts={pts} a={0.045} c="#aab4ff" glow={0.5} seg={160} />}
      {roots.filter(r => Math.abs(r * k) < 2.5).map((r, i) => <Ball key={i} p={[r * k, 0, 0]} s={0.1} c="#f2d58c" glow={0.6} />)}
      {Math.abs(c * k) < 1.95 && <Ball p={[0, c * k, 0]} s={0.09} c="#a5e3a0" glow={0.6} />}{Number.isFinite(v.yv) && Math.abs(v.yv * k) < 1.95 && Math.abs(v.xv * k) < 2.5 && <Ball p={[v.xv * k, v.yv * k, 0]} s={0.09} c="#ffb88a" glow={0.6} />}
    </group>
  )
}

const Riemann = ({ v }: SceneProps) => {
  const n = Math.round(v.n ?? 6), b = v.b ?? 3, how = Math.round(v.how ?? 0), f = (x: number) => 0.4 * x * x + 0.5, X = (x: number) => -2.1 + x * 1.4, Y = (y: number) => -1.6 + y * 0.75
  const xs = Array.from({ length: 49 }, (_, i) => (i / 48) * 3)
  return (
    <group>
      <Axes x0={-2.2} x1={2.4} y0={-1.65} y1={2} ox={-2.1} oy={-1.6} />
      <Swarm n={n} shape="box" rough={0.35} f={(o, i) => { const w = b / n, h = f((i + how / 2) * w); o.x = X((i + 0.5) * w); o.y = Y(h / 2); o.sx = w * 1.4 * (n > 50 ? 0.98 : 0.94); o.sy = h * 0.75; o.sz = 0.8; o.c.set('#8d99f0').multiplyScalar(i % 2 ? 1 : 0.88) }} />
      <Tube pts={xs.map(x => [X(x), Y(f(x)), 0.42] as V3)} a={0.035} c="#f2d58c" glow={0.6} />
      {(() => { const x = 0.25, m = 0.8 * x, q = 0.55; return <Bar a={[X(x - q), Y(f(x) - m * q), 0.45]} b={[X(x + q), Y(f(x) + m * q), 0.45]} c="#a5e3a0" r={0.02} glow={0.6} /> })()}
      <Tag p={[1.2, -1.95, 0]}>sum {(v.sum ?? 0).toFixed(3)}, exact {(v.ex ?? 0).toFixed(3)}</Tag>
    </group>
  )
}

const ROWS = 9
const Galton = () => {
  const drop = (i: number, cycle: number) => { const r = rng(i * 7919 + cycle); let k = 0; const path = [0]; for (let j = 0; j < ROWS; j++) { k += r() < 0.5 ? 0 : 1; path.push(k - (j + 1) / 2) } return path }
  const settled = useMemo(() => { const c = Array(ROWS + 1).fill(0), r = rng(3); return Array.from({ length: 220 }, () => { let k = 0; for (let j = 0; j < ROWS; j++) k += r() < 0.5 ? 0 : 1; return [k, c[k]++] }) }, [])
  const X = (d: number) => d * 0.36, Y = (j: number) => 1.55 - j * 0.25
  return (
    <group>
      <Box p={[0, 0, -0.14]} s={[4.2, 4.2, 0.06]} c="#1b2648" />
      <Swarm n={(ROWS * (ROWS + 1)) / 2} shape="cyl" metal={0.5} f={(o, i) => { let r = 0; while (((r + 1) * (r + 2)) / 2 <= i) r++; const k = i - (r * (r + 1)) / 2; o.x = X(k - r / 2); o.y = Y(r); o.rx = Math.PI / 2; o.sx = o.sz = 0.05; o.sy = 0.26; o.c.set('#c9d2ea') }} />
      {Array.from({ length: ROWS + 2 }, (_, i) => <Box key={i} p={[X(i - (ROWS + 1) / 2), -1.45, 0]} s={[0.025, 1.15, 0.22]} c="#5b6a94" />)}<Box p={[0, -2.03, 0]} s={[3.7, 0.05, 0.3]} c="#5b6a94" />
      <Swarm n={220} f={(o, i) => { const [k, h] = settled[i]; o.x = X(k - ROWS / 2) + ((h % 3) - 1) * 0.1; o.y = -1.97 + Math.floor(h / 3) * 0.082; o.s = 0.043; o.c.set('#aab4ff') }} />
      <Swarm n={16} f={(o, i, t) => { const u = t * 0.22 + i / 16, p = drop(i, Math.floor(u)), q = frac(u) * (ROWS + 1.5), j = Math.min(ROWS - 1, Math.floor(q)), e = clamp(q - j); if (q < ROWS) { o.x = X(p[j] + (p[j + 1] - p[j]) * e); o.y = Y(j) + 0.12 - e * 0.25 + Math.sin(e * Math.PI) * 0.09 } else { o.x = X(p[ROWS]); o.y = Y(ROWS) - (q - ROWS) * 0.9 } o.s = 0.05; o.z = 0.02; o.c.set('#f2d58c') }} />
    </group>
  )
}

const Sampling = ({ v }: SceneProps) => {
  const n = Math.round(v.n ?? 100), sd = v.sd ?? 15, bias = v.bias ?? 0, se = v.se ?? 1.5
  const d = useMemo(() => { const r = rng(21); return Array.from({ length: 700 }, () => [gauss(r), r(), r()] as const) }, [])
  const hist = useMemo(() => { const r = rng(8), c = new Map<number, number>(); return Array.from({ length: 160 }, () => { const x = clamp((bias + se * gauss(r)) / 10 * 0.8, -0.85, 0.85), b = Math.round(x / 0.075), h = c.get(b) ?? 0; c.set(b, h + 1); return [b * 0.075, h] as const }) }, [bias, se])
  const shown = clamp(Math.round(n / 5), 4, 180), S = (sd / 40) * 0.42
  return (
    <group>
      <Swarm n={700} f={(o, i, t) => { const [g, a, b] = d[i]; o.x = -1.9 + clamp(g * S, -0.95, 0.95); o.y = -0.05 + (a - 0.5) * 2.4 * Math.exp(-g * g * 0.35) + Math.sin(t + i) * 0.01; o.z = (b - 0.5) * 0.9; o.s = 0.032; o.c.set('#8ec5ff').lerp(new THREE.Color('#aab4ff'), a) }} />
      <Swarm n={180} f={(o, i) => { const [g, a, b] = d[i]; o.x = 0 + clamp((g + bias / Math.max(4, sd)) * S * 0.6, -0.55, 0.55); o.y = (a - 0.5) * 1.3; o.z = (b - 0.5) * 0.6; o.s = i < shown ? 0.045 : 0; o.c.set('#f2d58c') }} />
      <Swarm n={160} shape="box" f={(o, i) => { const [x, h] = hist[i]; o.x = 1.75 + x; o.y = -1.2 + h * 0.055; o.s = o.y < 1.25 ? 1 : 0; o.sx = 0.066; o.sy = 0.048; o.sz = 0.3; o.c.set('#a5e3a0') }} />
      <Bar a={[1.75, -1.35, 0.2]} b={[1.75, 1.2, 0.2]} c="#fff" r={0.012} glow={0.6} /><Tag p={[1.75, -1.55, 0]}>true value</Tag><Bar a={[0.85, -1.24, 0]} b={[2.65, -1.24, 0]} c="#6d7bab" r={0.015} />
      <Swarm n={16} glow f={(o, i, t) => { const u = frac(t * 0.3 + i / 16); o.x = i % 2 ? -1 + u * 0.5 : 0.55 + u * 0.4; o.y = Math.sin(i) * 0.3; o.s = 0.02; o.c.set('#fff') }} />
    </group>
  )
}

const Sunflower = ({ v }: SceneProps) => {
  const n = Math.round(v.n ?? 260), p = useMemo(() => seeds(n, v.turn ?? 137.5), [n, v.turn]), R = 2.25 / Math.sqrt(n)
  return (
    <group rotation={[0.55, 0, 0]}>
      <Cyl p={[0, -0.12, 0]} a={2.35} h={0.14} c="#6b4b2d" seg={64} rough={1} /><Swarm n={34} f={(o, i) => { const a = (i / 34) * Math.PI * 2; o.x = Math.cos(a) * 2.6; o.z = Math.sin(a) * 2.6; o.y = -0.1; o.ry = -a; o.sx = 0.45; o.sy = 0.03; o.sz = 0.2; o.c.set('#f2c94c') }} />
      <Swarm n={n} rough={0.4} f={(o, i, t) => { const [x, z] = p[i], u = Math.sqrt(i / n); o.x = x * R; o.z = z * R; o.y = 0.03 + (1 - u * u) * 0.28; o.s = R * 0.82 * (0.75 + 0.25 * u) * (1 + 0.03 * Math.sin(t * 2 - u * 8)); o.c.set('#f2d58c').lerp(new THREE.Color('#aab4ff'), 1 - u) }} />
      <Wire pts={p.slice(-1).map(q => [q[0] * R, 0.2, q[1] * R] as V3)} />
      <Tag p={[0, 0.2, 2.95]}>{(v.turn ?? 137.5).toFixed(1)}° per seed</Tag>
    </group>
  )
}
export default { geometry: Scale, algebra: Quadratic, calculus: Riemann, probability: Galton, statistics: Sampling, patterns: Sunflower } as Record<string, React.ComponentType<SceneProps>>
