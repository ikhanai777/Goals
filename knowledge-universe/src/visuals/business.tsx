import { Ball, Box, Cyl, Move, Swarm, TAU, Tag, Torus, Wire, clamp, frac, rnd, circle, type SceneProps, type V3 } from '@/three/kit'
import * as THREE from 'three'
import { Bar } from './engineering'

/** Body and head for simple people, drawn as two swarms sharing one layout. */
export const People = ({ n, at }: { n: number; at: (i: number, t: number) => { x: number; y?: number; z: number; c: string; s?: number } | null }) => (
  <>
    <Swarm n={n} shape="cone" f={(o, i, t) => { const p = at(i, t); if (!p) { o.s = 0; return } const s = p.s ?? 1; o.x = p.x; o.z = p.z; o.y = (p.y ?? -1) + 0.16 * s; o.sx = o.sz = 0.11 * s; o.sy = 0.34 * s; o.c.set(p.c) }} />
    <Swarm n={n} f={(o, i, t) => { const p = at(i, t); if (!p) { o.s = 0; return } const s = p.s ?? 1; o.x = p.x; o.z = p.z; o.y = (p.y ?? -1) + 0.4 * s; o.s = 0.085 * s; o.c.set(p.c).lerp(new THREE.Color('#fff'), 0.45) }} />
  </>
)
const Floor = ({ y = -1.05, s = [6.6, 4] as [number, number] }) => <Box p={[0, y - 0.04, 0]} s={[s[0], 0.06, s[1]]} c="#26345c" />

export const Kiosk = ({ c = '#f2d58c' }: { c?: string }) => (
  <group>
    <Box p={[0, -0.6, 0]} s={[1.3, 0.8, 0.8]} c="#dfe7fb" /><Box p={[0, -0.16, 0.08]} s={[1.45, 0.08, 1]} c={c} />
    {[-0.6, 0.6].map(x => <Cyl key={x} p={[x, 0.3, 0.3]} a={0.035} h={0.95} c="#8b98bd" />)}
    <Swarm n={7} shape="box" f={(o, i) => { o.x = -0.66 + i * 0.22; o.y = 0.86; o.z = 0.12; o.rx = 0.25; o.sx = 0.215; o.sy = 0.07; o.sz = 1; o.c.set(i % 2 ? '#fff6e0' : c) }} />
  </group>
)
const Value = () => (
  <group><Floor /><Kiosk />
    <People n={12} at={(i, t) => { const u = frac(t * 0.05 + i / 12); return { x: -3 + u * 2.5, z: 0.75 - u * 0.1 + Math.sin(i) * 0.18, c: '#8ec5ff' } }} />
    <Swarm n={8} glow f={(o, i, t) => { const u = frac(t * 0.25 + i / 8); o.x = 0.5 + u * 1.7; o.y = -0.1 + Math.sin(u * Math.PI) * 0.9; o.z = 0.2; o.s = 0.06; o.c.set('#f2d58c') }} />
    <Swarm n={24} shape="cyl" metal={0.7} rough={0.25} f={(o, i) => { o.x = 2.2 + (Math.floor(i / 8) - 1) * 0.36; o.y = -1 + (i % 8) * 0.085; o.sx = o.sz = 0.16; o.sy = 0.07; o.c.set('#f2d58c'); if (i % 8 > 3 + Math.floor(i / 8) * 2) o.s = 0 }} />
  </group>
)

const Adoption = ({ v }: SceneProps) => {
  const F = (v.F ?? 45) / 100
  return (
    <group rotation={[0.25, 0, 0]}><Floor s={[5.6, 4.4]} />
      <People n={150} at={i => { const gx = i % 15, gz = Math.floor(i / 15), d = Math.hypot(gx - 2, gz - 8) / 14.5, got = d * 0.85 + rnd(i) * 0.15 < F || rnd(i, 2) < 0.02; return { x: -2.45 + gx * 0.35, z: -1.7 + gz * 0.38, c: got ? '#f2d58c' : '#55648f', s: got ? 1.1 : 0.9 } }} />
    </group>
  )
}

const Market = ({ v }: SceneProps) => {
  const D = v.D ?? 100, e = v.e ?? 1, S = (v.S ?? 20) + (v.tax ?? 0), k = 0.023, X = (q: number) => -1.6 + q * k * 1.25, Y = (p: number) => -1.35 + p * k * 0.92
  const q1 = Math.min(130, D), pb = v.pb ?? 60, q = v.q ?? 40, qs = Math.max(0, Math.min(130, 135 - S))
  return (
    <group>
      <Bar a={[-1.65, -1.4, 0]} b={[-1.65, 2, 0]} c="#5b6a94" r={0.02} /><Bar a={[-1.65, -1.4, 0]} b={[2.4, -1.4, 0]} c="#5b6a94" r={0.02} />
      <Bar a={[X(Math.max(0, D - e * 140)), Y(Math.min(140, D / e)), 0]} b={[X(q1), Y((D - q1) / e), 0]} c="#8ec5ff" r={0.045} glow={0.3} /><Bar a={[X(0), Y(S), 0]} b={[X(qs), Y(S + qs), 0]} c="#ffb88a" r={0.045} glow={0.3} />
      <Ball p={[X(q), Y(pb), 0]} s={0.13} c="#fff" glow={0.8} /><Wire pts={[[X(q), -1.4, 0], [X(q), Y(pb), 0], [-1.65, Y(pb), 0]]} dash o={0.6} />
      {!!v.tax && <Bar a={[X(q), Y(pb), 0.05]} b={[X(q), Y(v.ps), 0.05]} c="#f2a7a0" r={0.07} glow={0.5} />}
      <Tag p={[2.2, -1.7, 0]}>quantity</Tag><Tag p={[-2, 2.05, 0]}>price</Tag>
      <People n={30} at={(i, t) => i < clamp(q / 5, 1, 30) ? { x: -1.3 + (i % 10) * 0.38, z: 0.9 + Math.floor(i / 10) * 0.4, y: -1.75 + Math.abs(Math.sin(t * 2 + i)) * 0.03, c: '#8ec5ff', s: 0.8 } : null} />
    </group>
  )
}

const Bucket = ({ v }: SceneProps) => {
  const c = v.c ?? 8, g = v.g ?? 100, h = clamp((v.base ?? 1250) / 3000, 0.06, 1) * 1.9
  return (
    <group>
      <Cyl p={[0, -0.3, 0]} a={1.25} b={0.95} h={2.2} open c="#bcd2ff" o={0.18} side={THREE.DoubleSide} /><Torus p={[0, 0.8, 0]} r={[Math.PI / 2, 0, 0]} a={1.25} b={0.035} c="#dfe7fb" metal={0.6} /><Cyl p={[0, -1.42, 0]} a={0.97} h={0.05} c="#5b6a94" />
      <Swarm n={260} f={(o, i, t) => { const q = Math.sqrt(rnd(i)) * 0.95, a = rnd(i, 1) * TAU; o.x = Math.cos(a) * q; o.z = Math.sin(a) * q; const y = rnd(i, 2) * 1.9; o.y = -1.3 + y + Math.sin(t * 2 + i) * 0.01; o.s = y < h ? 0.07 : 0; o.c.set('#f2d58c') }} />
      <Swarm n={40} f={(o, i, t) => { const u = frac(t * 0.5 + i / 40); o.x = (rnd(i) - 0.5) * 0.4; o.z = (rnd(i, 1) - 0.5) * 0.4; o.y = 2.3 - u * u * 2.6; o.s = i < g / 10 ? 0.06 : 0; o.c.set('#a5e3a0') }} />
      <Swarm n={40} f={(o, i, t) => { const u = frac(t * 0.6 + i / 40), a = (i % 3 - 1) * 0.45 + 0.4; o.x = Math.cos(a) * (1.02 + u * 0.8); o.z = Math.sin(a) * (1.02 + u * 0.8); o.y = -1.05 - u * u * 0.9; o.s = i < c * 1.6 ? 0.055 : 0; o.c.set('#f2a7a0') }} />
    </group>
  )
}

const Funnel = ({ v }: SceneProps) => {
  const eff = clamp((v.m ?? 28) / (v.S ?? 80), 0.03, 1), R = [1.75, 1.2, 0.65]
  return (
    <group>
      {[1.4, 0.3, -0.85].map((y, k) => <Torus key={k} p={[0, y, 0]} r={[Math.PI / 2, 0, 0]} a={R[k]} b={0.045} c={['#f2d58c', '#ffcf9a', '#ffb88a'][k]} glow={0.3} />)}
      <Cyl p={[0, 0.27, 0]} a={1.75} b={0.6} h={2.3} open c="#f2d58c" o={0.08} side={THREE.DoubleSide} />
      <Swarm n={200} f={(o, i, t) => { const u = frac(t * 0.1 + rnd(i)), a = rnd(i, 1) * TAU + t * 0.3, keep = rnd(i, 2) < eff; const y = 2 - u * 3.8, r = y > -0.9 ? (0.55 + (y + 0.85) * 0.5) * rnd(i, 3) : 0.35 * rnd(i, 3); const lost = !keep && y < 0.8 ? (0.8 - y) : 0; o.x = Math.cos(a) * (r + lost * 0.9); o.z = Math.sin(a) * (r + lost * 0.9); o.y = y - lost * 0.2; o.s = lost > 1.4 ? 0 : 0.055; o.c.set(keep && y < -0.85 ? '#a5e3a0' : lost ? '#5f6c92' : '#f2d58c') }} />
    </group>
  )
}

const Column = ({ x, h, c, label }: { x: number; h: number; c: string; label: string }) => { const a = Math.max(0.02, Math.abs(h)); return <group><Box p={[x, -1.3 + (h < 0 ? -a / 2 : a / 2), 0]} s={[0.8, a, 0.8]} c={c} rough={0.3} /><Tag p={[x, -1.3 + (h < 0 ? 0.22 : a + 0.2), 0]}>{label}</Tag></group> }
const usd = (x: number) => (x < 0 ? '−$' : '$') + Math.round(Math.abs(x)).toLocaleString('en-US')
const BreakEven = ({ v }: SceneProps) => {
  const F = v.F ?? 300, vc = (v.V ?? 3) * (v.n ?? 80), R = v.rev ?? 640, k = 2.5 / Math.max(R, F + vc, 100), p = R - F - vc
  return (
    <group><Floor y={-1.3} />
      <Box p={[-1.6, -1.3 + (F * k) / 2, 0]} s={[0.8, Math.max(0.01, F * k), 0.8]} c="#8b98bd" /><Box p={[-1.6, -1.27 + F * k + (vc * k) / 2, 0]} s={[0.8, Math.max(0.01, vc * k), 0.8]} c="#ffb88a" />
      <Column x={0.2} h={R * k} c="#8ec5ff" label={`revenue ${usd(R)}`} /><Column x={1.9} h={p * k} c={p >= 0 ? '#a5e3a0' : '#f2857a'} label={`${p >= 0 ? 'profit' : 'loss'} ${usd(p)}`} />
      <Wire pts={[[-2.1, -1.3 + (F + vc) * k, 0.45], [2.4, -1.3 + (F + vc) * k, 0.45]]} dash o={0.7} />
    </group>
  )
}
const Pricing = ({ v }: SceneProps) => {
  const R = v.rev ?? 20000, C = v.cost ?? 8000, P = v.pi ?? 12000, k = 2.6 / Math.max(R, C, 1000)
  return <group><Floor y={-1.3} /><Column x={-1.6} h={R * k} c="#8ec5ff" label={`revenue ${usd(R)}`} /><Column x={0} h={C * k} c="#ffb88a" label={`cost ${usd(C)}`} /><Column x={1.6} h={P * k} c={P >= 0 ? '#a5e3a0' : '#f2857a'} label={`profit ${usd(P)}`} />
    <People n={36} at={(i, t) => i < clamp((v.q ?? 1000) / 60, 0, 36) ? { x: -2.7 + (i % 12) * 0.48, z: 1.1 + Math.floor(i / 12) * 0.42, y: -1.28 + Math.abs(Math.sin(t * 2 + i)) * 0.03, c: '#f2d58c', s: 0.75 } : null} /></group>
}

const Rivals = ({ v }: SceneProps) => {
  const a = v.a ?? 500, b = v.b ?? 500, d = v.d ?? 0.5, lean = clamp(0.5 + (((v.p2 ?? 30) - (v.p1 ?? 30)) / 40) * (0.4 + d), 0, 1)
  const tower = (x: number, h: number, c: string) => { const H = clamp(h / 420, 0.05, 2.1); return <group><Box p={[x, -1 + H / 2, 0]} s={[0.95, H, 0.95]} c={c} rough={0.25} metal={0.25} /><Swarm n={24} shape="box" glow f={(o, i) => { const y = Math.floor(i / 4) * 0.35 + 0.18; o.x = x - 0.3 + (i % 4) * 0.2; o.y = -1 + y; o.z = 0.48; o.sx = 0.1; o.sy = 0.16; o.sz = 0.02; if (y > H - 0.1) o.s = 0; o.c.set('#fff3d0') }} /></group> }
  return <group><Floor />{tower(-1.6, a, '#6fb0ea')}{tower(1.6, b, '#e69a78')}
    <People n={40} at={(i, t) => { const mine = rnd(i) < lean, u = 0.5 + 0.5 * Math.sin(t * 0.4 + i), x = (rnd(i, 1) - 0.5) * 1.6; return { x: x + (mine ? -1 : 1) * u * 0.9, z: 0.6 + rnd(i, 2) * 1.2, c: mine ? '#8ec5ff' : '#ffb88a', s: 0.8 } }} /></group>
}

const Deal = ({ v }: SceneProps) => {
  const X = (p: number) => -2.6 + (p / 1000) * 5.2, s = X(v.s ?? 250), b = X(v.b ?? 780), ok = b >= s, deal = Number.isFinite(v.deal) ? X(v.deal) : X(515)
  return (
    <group>
      <Bar a={[-2.7, -1, 0]} b={[2.7, -1, 0]} c="#5b6a94" r={0.03} /><Tag p={[-2.7, -1.3, 0]}>$0</Tag><Tag p={[2.7, -1.3, 0]}>$1,000</Tag>
      <Box p={[(s + 2.7) / 2, 0.3, 0]} s={[Math.max(0.02, 2.7 - s), 0.3, 0.6]} c="#ffb88a" o={0.75} /><Box p={[(b - 2.7) / 2, -0.5, 0]} s={[Math.max(0.02, b + 2.7), 0.3, 0.6]} c="#8ec5ff" o={0.75} />
      {ok ? <><Box p={[(s + b) / 2, -0.1, 0]} s={[Math.max(0.02, b - s), 1.9, 0.5]} c="#a5e3a0" o={0.22} glow={0.5} /><Move f={(g, t) => { g.position.set(deal, 0.9 + Math.sin(t * 2) * 0.05, 0) }}><Ball s={0.16} c="#fff" glow={0.7} /></Move></> : <Tag p={[0, 1, 0]}>no overlap: both prefer to walk away</Tag>}
      <Tag p={[1.8, 0.3, 0.4]}>seller accepts</Tag><Tag p={[-1.8, -0.5, 0.4]}>buyer accepts</Tag>
    </group>
  )
}

const Org = ({ v }: SceneProps) => {
  const s = Math.min(8, Math.round(v.s ?? 6)), L = Math.min(3, Math.round(v.layers ?? 3)), pos: V3[] = [[0, 1.4, 0]], links: [V3, V3][] = []
  const mid = L >= 2 ? s : 0
  for (let i = 0; i < mid; i++) { const a = (i / mid) * TAU, m: V3 = [Math.cos(a) * 1.35, 0.3, Math.sin(a) * 1.35]; pos.push(m); links.push([pos[0], m]); for (let k = 0; k < s; k++) { const b = a + ((k + 0.5) / s - 0.5) * (TAU / mid) * 0.95, p: V3 = [Math.cos(b) * (2.2 + (k % 2) * 0.35), -1.05, Math.sin(b) * (2.2 + (k % 2) * 0.35)]; pos.push(p); links.push([m, p]) } }
  if (!mid) for (let k = 0; k < s; k++) { const b = (k / s) * TAU, p: V3 = [Math.cos(b) * 1.8, -0.6, Math.sin(b) * 1.8]; pos.push(p); links.push([pos[0], p]) }
  return <group>
    {links.map((l, i) => <Wire key={`${s}${L}${i}`} pts={l} o={0.4} c="#f2d58c" w={1} />)}
    <Swarm n={pos.length} f={(o, i) => { [o.x, o.y, o.z] = pos[i]; o.s = i === 0 ? 0.24 : i > 0 && pos[i][1] > 0 ? 0.16 : 0.1; o.c.set(i === 0 ? '#f2d58c' : pos[i][1] > 0 ? '#ffb88a' : '#8ec5ff') }} />
    <Swarm n={24} glow f={(o, i, t) => { const l = links[(i * 7 + Math.floor(t * 0.6 + i * 0.3)) % links.length], u = frac(t * 0.6 + i * 0.3), up = i % 2; for (const [j, k] of [[0, 'x'], [1, 'y'], [2, 'z']] as const) o[k] = l[up][j] + (l[1 - up][j] - l[up][j]) * u; o.s = 0.04; o.c.set('#fff') }} />
    <Wire pts={circle(1.35, 48, 0.3)} o={0.12} />
  </group>
}

const Queue = ({ v }: SceneProps) => {
  const n = Number.isFinite(v.N) ? clamp(Math.round(v.N ?? 4), 0, 34) : 34, sp = clamp((v.lam ?? 16) / 16, 0.2, 2.4)
  return <group><Floor /><group position={[1.3, 0, -0.2]}><Kiosk /></group>
    <People n={34} at={(i, t) => i < n ? { x: 0.4 - (i % 9) * 0.33, z: 0.55 + Math.floor(i / 9) * 0.4, y: -1.02 + Math.abs(Math.sin(t * 1.5 + i)) * 0.02, c: i > 12 ? '#f2857a' : i > 5 ? '#ffb88a' : '#8ec5ff' } : null} />
    <People n={7} at={(i, t) => { const u = frac(t * 0.09 * sp + i / 7 + 0.05 * Math.sin(i * 9)); return { x: -3.2 + u * 0.9, z: 0.55, c: '#c9d6f2' } }} />
    <People n={5} at={(i, t) => ({ x: 1.6 + frac(t * 0.09 * Math.min(sp, (v.mu ?? 20) / 16) + i / 5) * 1.7, z: 0.8, c: '#a5e3a0' })} /></group>
}

const Tree = () => {
  const c: V3 = [-2.3, 0, 0], ch: V3[] = [[-0.2, 1.05, 0], [-0.2, -1.05, 0]], out: V3[] = [[2.3, 1.7, 0], [2.3, 0.45, 0], [2.3, -0.45, 0], [2.3, -1.7, 0]], pr = [0.7, 0.3, 0.35, 0.65]
  return <group>
    {ch.map((p, i) => <Bar key={i} a={c} b={p} c="#f2d58c" r={0.045} />)}{out.map((p, i) => <Bar key={i} a={ch[i >> 1]} b={p} c="#8b98bd" r={0.015 + pr[i] * 0.06} />)}
    <Box p={c} s={[0.42, 0.42, 0.42]} c="#f2d58c" />{ch.map((p, i) => <Ball key={i} p={p} s={0.24} c="#d9a8ff" />)}{out.map((p, i) => <Ball key={i} p={p} s={0.2} c={['#a5e3a0', '#f2857a', '#a5e3a0', '#f2857a'][i]} />)}
    <Swarm n={40} glow f={(o, i, t) => { const k = Math.floor(t * 0.3 + i / 40), u = frac(t * 0.3 + i / 40), a = rnd(i + k * 40) < 0.5 ? 0 : 1, w = a * 2 + (rnd(i + k * 40, 2) < pr[a * 2] ? 0 : 1), A = u < 0.45 ? c : ch[a], B = u < 0.45 ? ch[a] : out[w], f = u < 0.45 ? u / 0.45 : (u - 0.45) / 0.55; o.x = A[0] + (B[0] - A[0]) * f; o.y = A[1] + (B[1] - A[1]) * f; o.z = 0.12; o.s = 0.05; o.c.set('#fff') }} />
    {out.map((p, i) => <Tag key={i} p={[1.05, (ch[i >> 1][1] + p[1]) / 2 + 0.2, 0]}>{Math.round(pr[i] * 100)}%</Tag>)}
  </group>
}

export default { 'value-creation': Value, products: Adoption, 'supply-demand': Market, customers: Bucket, marketing: Funnel, 'revenue-costs': BreakEven, pricing: Pricing, strategy: Rivals, negotiation: Deal, leadership: Org, operations: Queue, 'decision-making': Tree } as Record<string, React.ComponentType<SceneProps>>
