import * as THREE from 'three'
import { Arrow, Ball, Box, Cyl, Mat, Move, Sheet, Swarm, TAU, Tag, Torus, Tube, Wire, along, circle, clamp, frac, mix, rnd, type SceneProps, type V3 } from '@/three/kit'
import { CellModel } from './models'

const Forces = ({ v }: SceneProps) => {
  const a = v.a ?? 3, s = 0.35 + (v.m ?? 8) * 0.035, fr = Math.min(v.F ?? 40, (v.mu ?? 0) * (v.m ?? 8) * 9.81)
  return (
    <group>
      <Box p={[0, -1.1, 0]} s={[7, 0.12, 1.8]} c="#26345c" />
      <Swarm n={29} shape="box" f={(o, i, t) => { const d = Math.min(9, 0.5 * a * (t % 4) ** 2) * 0.6; o.x = -3.4 + ((((i * 0.25 - d) % 7) + 7) % 7); o.y = -1.03; o.sx = 0.03; o.sy = 0.02; o.sz = 1.6; o.c.set('#6f86bd') }} />
      <Move f={(g, t) => { g.position.x = clamp(Math.sin((t % 4) * 0.8) * a * 0.05, 0, 0.6) }}>
        <Box p={[0, -0.75 + s * 0.8, 0]} s={[1.7, s * 1.6, 1.1]} c="#8ec5ff" rough={0.3} />
        <Swarm n={4} shape="cyl" metal={0.5} f={(o, i) => { o.x = i < 2 ? -0.55 : 0.55; o.z = i % 2 ? 0.45 : -0.45; o.y = -0.88; o.rx = Math.PI / 2; o.sx = o.sz = 0.16; o.sy = 0.14; o.c.set('#dfe7fb') }} />
        <Arrow from={[-1 - (v.F ?? 40) * 0.02, -0.1, 0]} to={[-0.9, -0.1, 0]} c="#f4d58a" a={0.07} />
        <Arrow from={[0.6, -0.95, 0.75]} to={[0.6 - fr * 0.02, -0.95, 0.75]} c="#f2a7a0" a={0.05} />
        <Arrow from={[0.95, 0.1, 0]} to={[0.95 + a * 0.22, 0.1, 0]} c="#a5e3a0" a={0.05} />
      </Move>
      {a > 0 ? <Tag p={[1.6 + a * 0.12, 0.45, 0]}>acceleration</Tag> : <Tag p={[1.8, 0.4, 0]}>friction holds it still</Tag>}
    </group>
  )
}

const FourForces = () => (
  <group>
    <group position={[-1.7, 1, 0]}><Swarm n={7} f={(o, i, t) => { const a = (i / 6) * TAU; if (i) { o.x = Math.cos(a) * 0.27; o.y = Math.sin(a) * 0.27; o.z = Math.sin(a * 2) * 0.15 } o.x += Math.sin(t * 9 + i * 4) * 0.02; o.s = 0.2; o.c.set(i % 2 ? '#f2a7a0' : '#aab4ff') }} /></group>
    <group position={[1.7, 1, 0]}><Ball s={0.14} c="#f2a7a0" glow={0.4} />{[0, 1.05, 2.1].map((r, k) => <group key={k} rotation={[Math.PI / 2 - 0.4, r, 0]}><Wire pts={circle(0.7)} o={0.45} c="#8ec5ff" /></group>)}
      <Swarm n={3} glow f={(o, i, t) => { const p = new THREE.Vector3(Math.cos(t * 2 + i) * 0.7, 0, Math.sin(t * 2 + i) * 0.7).applyEuler(new THREE.Euler(Math.PI / 2 - 0.4, i * 1.05, 0)); o.x = p.x; o.y = p.y; o.z = p.z; o.s = 0.06; o.c.set('#cfe5ff') }} /></group>
    <group position={[-1.7, -1.7, 0]}><Swarm n={4} f={(o, i, t) => { const u = (t * 0.35) % 1; o.s = i === 0 ? 0.24 : 0.09; o.c.set(i === 0 ? (u < 0.4 ? '#aab4ff' : '#f2a7a0') : i === 1 ? '#7fe3d4' : '#f4d58a'); if (i) { const d = u < 0.4 ? 0 : (u - 0.4) * 2.2; if (u < 0.4 || i === 3) o.s = 0; o.x = i === 1 ? d : -d * 0.9; o.y = i === 1 ? d * 0.6 : d * 0.7 } }} /></group>
    <group position={[1.7, -1.8, 0]}><Ball s={0.34} c="#8ec5ff" /><Move f={(g, t) => { g.rotation.y = t }}><Ball p={[0.85, 0, 0]} s={0.09} c="#dfe7fb" /></Move><Wire pts={circle(0.85)} o={0.3} /></group>
    <Wire pts={[[0, 2, 0], [0, -2.4, 0]]} o={0.15} /><Wire pts={[[-3, -0.35, 0], [3, -0.35, 0]]} o={0.15} />
  </group>
)

const well = (x: number, z: number) => -0.95 / Math.sqrt(x * x + z * z + 0.32) + 0.15
const GravityWell = () => (
  <group position={[0, -0.2, 0]}>
    <Sheet f={(x, z) => well(x, z) - 0.6} live={false} size={7} seg={44} wire lo="#17386b" hi="#8ec5ff" o={0.55} range={1.2} />
    <Ball p={[0, -0.4, 0]} s={0.5} c="#ffdf9e" glow={1.1} /><pointLight position={[0, 0.2, 0]} intensity={12} color="#ffdf9e" />
    <Move f={(g, t) => { g.position.set(Math.cos(t * 0.7) * 2.2, 0.02, Math.sin(t * 0.7) * 2.2) }}><Ball s={0.2} c="#8ec5ff" /></Move>
    <Wire pts={circle(2.2, 80, 0.02)} c="#cfe5ff" o={0.4} dash />
  </group>
)

const hill = (x: number, b: number) => 0.1 + b * Math.exp(-((x + 0.2) ** 2) / 0.55) - 1.1 / (1 + Math.exp(-(x - 0.7) * 3)) + 0
const Reaction = ({ v }: SceneProps) => {
  const b = (v.eff ?? 60) / 34, b0 = (v.Ea ?? 60) / 34, f = clamp(0.04 + 0.12 * Math.log10(1 + (v.rel ?? 1) * 4), 0.02, 0.7)
  const pts = (h: number): V3[] => Array.from({ length: 50 }, (_, i) => { const x = -3 + i * 0.122; return [x, hill(x, h), 0] })
  return (
    <group>
      <Tube pts={pts(b)} a={0.05} c="#8ec5ff" glow={0.25} seg={90} />{b0 - b > 0.02 && <Wire pts={pts(b0)} dash o={0.6} c="#f2a7a0" />}
      <Swarm n={48} rough={0.25} f={(o, i, t) => {
        const cross = rnd(i) < f, u = frac(t * 0.16 + rnd(i, 1)), x = cross ? -2.6 + u * 5.2 : -2.5 + Math.sin(t * 1.6 + i) * (0.5 + rnd(i, 2) * 0.9) * 0.9
        o.x = x; o.y = hill(x, b) + 0.17; o.z = (rnd(i, 3) - 0.5) * 1.6; o.s = 0.1; o.c.set(x > 0.1 ? '#a5e3a0' : '#f4d58a')
      }} />
      <Box p={[0, -1.7, 0]} s={[6.4, 0.05, 2]} c="#1c2a50" />
    </group>
  )
}

const kepler = (M: number, e: number) => { let E = M; for (let i = 0; i < 7; i++) E -= (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E)); return E }
const Orbit = ({ v }: SceneProps) => {
  const e = v.e ?? 0.3, A = 2.15, B = A * Math.sqrt(1 - e * e), at = (E: number): V3 => [A * (Math.cos(E) - e), 0, B * Math.sin(E)]
  const T = clamp(4 + 3 * Math.log2(1 + (v.T ?? 1)), 3, 18), sizeStar = 0.28 + 0.12 * Math.cbrt(v.M ?? 1)
  const wedge = (M0: number): V3[] => [[0, 0, 0], ...Array.from({ length: 13 }, (_, i) => at(kepler(M0 + (i / 12) * 0.7, e))), [0, 0, 0]]
  return (
    <group>
      <Ball s={sizeStar} c="#ffdf9e" glow={1.2} /><pointLight intensity={16} color="#ffe6b8" />
      <Wire pts={Array.from({ length: 97 }, (_, i) => at((i / 96) * TAU))} c="#8ec5ff" w={2} />
      <Wire pts={wedge(-0.35)} c="#a5e3a0" w={2} /><Wire pts={wedge(Math.PI - 0.35)} c="#a5e3a0" w={2} />
      <Tag p={[0.9 * A * (1 - e), -0.3, 0.2]}>equal areas in equal times</Tag>
      <Move f={(g, t) => { const p = at(kepler(((t / T) % 1) * TAU, e)); g.position.set(...p) }}><Ball s={0.16} c="#8ec5ff" /></Move>
    </group>
  )
}

const starColor = (T: number) => T > 20000 ? '#9db8ff' : T > 10000 ? '#bcd0ff' : T > 7000 ? '#eef2ff' : T > 5600 ? '#ffe9b8' : T > 4200 ? '#ffc98a' : '#ff9a6b'
const Star = ({ v }: SceneProps) => {
  const s = clamp(0.62 + 0.42 * Math.log2(1 + (v.R ?? 1)) * 0.9, 0.55, 1.6) / 1.04, c = starColor(v.T ?? 5772)
  const shell = (r: number, col: string, g: number) => <mesh><sphereGeometry args={[r, 48, 32, Math.PI * 0.75, Math.PI * 1.5]} /><Mat c={col} glow={g} side={THREE.DoubleSide} rough={1} /></mesh>
  return (
    <group scale={s}>
      <group rotation={[0, -Math.PI * 0.5, 0]}>{shell(2, c, 0.7)}{shell(1.45, '#ffbe7a', 0.55)}<Ball s={0.6} c="#fff6de" glow={1.6} /></group>
      <Swarm n={70} glow opacity={0.9} f={(o, i, t) => { // photons random-walking outwards
        const u = frac(t * 0.07 + rnd(i)), r = 0.6 + u * 0.85, a = -0.7 + rnd(i, 1) * 1.4 + Math.sin(t * 2 + i) * 0.12, b = (rnd(i, 2) - 0.5) * 1.8 + Math.cos(t * 2.4 + i * 3) * 0.1
        o.x = Math.sin(a) * r * 0.75; o.y = Math.sin(b) * r; o.z = Math.cos(a) * 0.35; o.s = 0.022; o.c.set('#fff')
      }} />
      <Swarm n={40} glow f={(o, i, t) => { // convection loops near the surface
        const a = (Math.floor(i / 5) / 8) * TAU, q = t * 0.9 + (i % 5) * 1.256, r = 1.72 + Math.cos(q) * 0.2, w = a + Math.sin(q) * 0.13
        o.x = Math.cos(w) * r * 0.72; o.y = Math.sin(w) * r; o.z = 0.12; o.s = 0.035; o.c.set('#ffe0a8')
      }} />
      <pointLight intensity={10} color={c} />
    </group>
  )
}

const Galaxy = ({ v }: SceneProps) => {
  const h = (v.halo ?? 12) / 40
  return (
    <group rotation={[0.45, 0, 0.12]}>
      <Swarm n={1500} glow shape="tet" f={(o, i, t) => {
        const u = rnd(i), arm = i % 2, r = 0.15 + 2.7 * Math.pow(u, 0.75), spin = t * 0.22 * (h > 0.05 ? 1 / Math.max(0.6, r) : 1 / Math.max(0.6, r) ** 1.5)
        const a = arm * Math.PI + Math.log(r + 0.35) * 2.6 + (rnd(i, 1) - 0.5) * (0.5 + 0.5 / r) + spin * 0.6
        o.x = Math.cos(a) * r; o.z = Math.sin(a) * r; o.y = (rnd(i, 2) - 0.5) * (r < 0.6 ? 0.45 : 0.1); o.s = 0.012 + 0.018 * rnd(i, 3)
        o.c.set(r < 0.7 ? '#ffe0ac' : rnd(i, 4) > 0.85 ? '#f2a7c8' : '#a9ccff')
      }} />
      <Ball s={0.3} c="#ffe6bd" glow={1.1} />
      <Ball s={2.95} c="#6f7fd6" o={0.03 + 0.14 * h} rough={1} /><Wire pts={circle(2.95)} o={0.2 + h * 0.4} dash />
    </group>
  )
}

const BlackHole = ({ v }: SceneProps) => {
  const s = clamp(0.75 + ((v.lm ?? 5) - 5) * 0.05, 0.6, 1)
  return (
    <group rotation={[0.28, 0, 0.12]}>
      <mesh scale={s}><sphereGeometry args={[0.86, 48, 32]} /><meshBasicMaterial color="#000" /></mesh>
      <Torus a={1.12 * s} b={0.022} c="#ffe9c4" glow={2} /><Torus a={1.12 * s} b={0.02} r={[Math.PI / 2, 0, 0]} c="#ffd49a" glow={1.6} />
      <Swarm n={900} glow shape="tet" f={(o, i, t) => {
        const r = 1.3 + 1.5 * Math.pow(rnd(i), 1.3), a = rnd(i, 1) * TAU + (t * 1.7) / r ** 1.5
        o.x = Math.cos(a) * r * s; o.z = Math.sin(a) * r * s; o.y = (rnd(i, 2) - 0.5) * 0.07 * r; o.s = 0.02 + 0.016 * rnd(i, 3)
        const beam = 0.55 + 0.45 * Math.cos(a); o.c.set(r < 1.7 ? '#fff0d4' : r < 2.2 ? '#ffb46b' : '#d9683f').multiplyScalar(0.35 + beam)
      }} />
      <Move f={(g, t) => { const x = (v.x ?? 3) * 0.86 * s; g.position.set(Math.cos(0.9) * x, 0.75, Math.sin(0.9) * Math.min(3, x)); g.rotation.y = t / (v.slow ?? 1) }}><Ball s={0.08} c="#8ec5ff" glow={0.6} /><Torus a={0.17} b={0.015} c="#8ec5ff" /></Move>
    </group>
  )
}

const Cosmos = ({ v }: SceneProps) => (
  <group>
    <Swarm n={90} f={(o, i, t) => {
      const u = 0.55 + 0.45 * frac((t * (v.H ?? 70)) / 1400), k = i === 0 ? 0 : 1, th = Math.acos(1 - 2 * rnd(i)), a = rnd(i, 1) * TAU, r = (0.6 + 1.9 * Math.cbrt(rnd(i, 2))) * u * k
      if (i === 1) { o.x = 2.1 * u; o.y = 1.1 * u - 0.25; o.z = 0.3 * u } else { o.x = Math.sin(th) * Math.cos(a) * r; o.y = Math.cos(th) * r; o.z = Math.sin(th) * Math.sin(a) * r }
      const d = Math.hypot(o.x, o.y, o.z) / 2.5; o.sx = 0.13; o.sz = 0.13; o.sy = 0.035; o.rx = rnd(i, 3) * 3; o.rz = rnd(i, 4) * 3
      o.c.set(i === 0 ? '#8ec5ff' : '#fff').lerp(new THREE.Color('#e0563a'), i === 0 ? 0 : clamp(d))
    }} rough={0.8} />
    <Swarm n={14} glow opacity={0.8} f={(o, i, t) => { const u = frac(t * 0.12 + i / 14); o.x = 2.1 * (1 - u); o.y = 0.9 * (1 - u) + Math.sin(u * (30 - 18 * u)) * 0.07; o.z = 0.3 * (1 - u); o.s = 0.03; o.c.set('#9db8ff').lerp(new THREE.Color('#ff7a5c'), u) }} />
    <Ball s={2.7} c="#c78bff" o={0.09} rough={1} />
  </group>
)

const Quantum = ({ v }: SceneProps) => {
  const n = v.n ?? 2, W = clamp(1.4 + (v.L ?? 1) * 1.1, 1.6, 4.7), y0 = -0.35
  return (
    <group>
      {[-1, 1].map(k => <Box key={k} p={[(k * W) / 2 + k * 0.08, 0.3, 0]} s={[0.14, 2.8, 1.4]} c="#8ec5ff" o={0.35} />)}
      <Wire pts={[[-W / 2, y0, 0], [W / 2, y0, 0]]} o={0.35} />
      <Swarm n={90} f={(o, i, t) => { const u = i / 89; o.x = (u - 0.5) * W; o.y = y0 + Math.sin(n * Math.PI * u) * Math.cos(t * (1 + n * 0.7)) * 1.15; o.s = 0.045; o.c.set('#aab4ff') }} />
      <Swarm n={420} glow opacity={0.75} shape="tet" f={(o, i, t) => { // sampled from |ψ|²
        let u = rnd(i); const k = Math.floor(t * 0.8 + rnd(i, 9)); for (let q = 0; q < 6; q++) { u = rnd(i + k * 17, q); if (rnd(i + k * 31, q + 10) < Math.sin(n * Math.PI * u) ** 2) break }
        o.x = (u - 0.5) * W; o.y = -1.35 + rnd(i, 5) * 0.35; o.z = (rnd(i, 6) - 0.5) * 1.1; o.s = 0.022; o.c.set('#f4d58a')
      }} />
      <Tag p={[0, -1.75, 0]}>detections gather where |ψ|² is large</Tag>
    </group>
  )
}

const bodyLoop: V3[] = [[0.65, -0.5, 0.35], [0.45, 0.6, 0.1], [0.55, 1.45, 0], [1.7, 1.1, 0], [2.3, -0.5, 0], [1.3, -2, 0], [0, -2.25, 0], [-1.4, -2, 0], [-2.2, -0.5, 0], [-1.6, 0.9, 0], [-0.75, 0.6, 0.35], [-0.6, -0.5, 0.4]]
const lungLoop: V3[] = [[-0.6, -0.5, 0.4], [-0.3, 0.6, 0.3], [-0.45, 1.5, 0], [-1, 2.1, 0], [0, 2.25, 0], [1, 2.1, 0], [0.75, 1.4, 0], [0.75, 0.6, 0.35], [0.65, -0.5, 0.35]]
const Heart = ({ v }: SceneProps) => {
  const hr = v.hr ?? 70, sv = (v.sv ?? 70) / 70, w = clamp(1.5 - (v.r ?? 18) / 30, 0.45, 1.3)
  const beat = (t: number, d = 0) => Math.pow(Math.max(0, Math.sin((t * hr) / 60 * TAU * 0.5 + d)), 6)
  const ch = (p: V3, s: V3, c: string, d: number) => <Move f={(g, t) => { g.scale.setScalar(1 - 0.14 * sv * beat(t, d)) }}><Ball p={p} s={s} c={c} rough={0.35} /></Move>
  return (
    <group>
      {ch([-0.62, 0.45, 0.1], [0.45, 0.4, 0.42], '#7f9be0', 1.2)}{ch([0.62, 0.45, 0.1], [0.45, 0.4, 0.42], '#ee8f86', 1.2)}
      {ch([-0.45, -0.5, 0.15], [0.52, 0.75, 0.5], '#5f7fd6', 0)}{ch([0.5, -0.6, 0.12], [0.62, 0.9, 0.6], '#dd6a62', 0)}
      <Tube pts={bodyLoop.slice(1, 10)} a={0.07 * w + 0.03} c="#8b98bd" o={0.3} /><Tube pts={lungLoop.slice(1, 8)} a={0.08} c="#8b98bd" o={0.3} />
      {[-1, 1].map(k => <Ball key={k} p={[k * 0.95, 2.05, -0.1]} s={[0.5, 0.42, 0.3]} c="#f2b9c4" o={0.4} />)}
      <Swarm n={150} f={(o, i, t) => {
        const lung = i % 3 === 0, u = frac(t * 0.05 * (hr / 70) * sv + i / 150 * 7.13), p = along(lung ? lungLoop : bodyLoop, u)
        o.x = p[0] + (rnd(i) - 0.5) * 0.09; o.y = p[1] + (rnd(i, 1) - 0.5) * 0.09; o.z = p[2]; o.s = 0.055; o.sy = 0.6
        o.c.set((lung ? u > 0.5 : u < 0.55) ? '#ff6d62' : '#6d8cf0')
      }} />
    </group>
  )
}

const BASES = ['#f2a7a0', '#8ec5ff', '#a5e3a0', '#f4d58a']
const DNA = () => (
  <Move f={(g, t) => { g.rotation.y = t * 0.25 }}>
    <Swarm n={104} rough={0.3} f={(o, i) => { const k = i >> 1, a = k * 0.36 + (i % 2) * 2.4, y = (k - 26) * 0.085; o.x = Math.cos(a); o.y = y; o.z = Math.sin(a); o.s = 0.12; o.c.set(k < 17 ? '#ffd58f' : '#aebfe8') }} />
    <Swarm n={104} shape="cyl" f={(o, i) => {
      const k = i >> 1, s = i % 2, a = k * 0.36, b = a + 2.4, m: V3 = [(Math.cos(a) + Math.cos(b)) / 2, (k - 26) * 0.085, (Math.sin(a) + Math.sin(b)) / 2], e = s ? b : a
      const dx = Math.cos(e) - m[0], dz = Math.sin(e) - m[2]; o.x = m[0] + dx / 2; o.y = m[1]; o.z = m[2] + dz / 2; o.rz = Math.PI / 2; o.ry = -Math.atan2(dz, dx); o.sx = o.sz = 0.035; o.sy = Math.hypot(dx, dz)
      const at = rnd(k) < 0.5, fl = rnd(k, 1) < 0.5; o.c.set(BASES[at ? (fl === !!s ? 0 : 1) : fl === !!s ? 2 : 3])
    }} />
  </Move>
)
const Dna = ({ v }: SceneProps) => (
  <group>
    <DNA />
    {v.p1 !== undefined && <group position={[2.35, -0.3, 0]}><Swarm n={Math.round(v.n ?? 3)} f={(o, i) => { const q = rnd(i, 7) * 100; o.x = (i % 2) * 0.55; o.y = 1.1 - Math.floor(i / 2) * 0.5; o.s = 0.17; o.c.set(q < v.aff ? '#f2a7a0' : q < v.aff + v.car ? '#f4d58a' : '#a5e3a0') }} /><Tag p={[0.27, 1.6, 0]}>one possible family</Tag></group>}
  </group>
)

const Engine = ({ v }: SceneProps) => {
  const Th = v.Th ?? 800, Tc = v.Tc ?? 300, e = (v.eta ?? 60) / 100, ph = (t: number) => (Math.sin(t * 1.3) + 1) / 2
  return (
    <group>
      <Box p={[-1.9, -1.45, 0]} s={[1.3, 0.8, 1.2]} c="#ff8b5e" glow={clamp((Th - 300) / 1300) * 0.8} /><Box p={[1.9, -1.45, 0]} s={[1.3, 0.8, 1.2]} c="#7db8ff" glow={0.15} />
      <Tag p={[-1.9, -2.05, 0]}>{Math.round(Th)} K</Tag><Tag p={[1.9, -2.05, 0]}>{Math.round(Tc)} K</Tag>
      <Cyl p={[0, -0.1, 0]} a={0.95} h={3} open c="#bcd2ff" o={0.16} side={THREE.DoubleSide} /><Cyl p={[0, -1.62, 0]} a={0.95} h={0.08} c="#6b7ba8" metal={0.6} />
      <Move f={(g, t) => { g.position.y = mix(-0.1, 0.9, ph(t)) }}><Cyl a={0.92} h={0.2} c="#dfe7fb" metal={0.7} rough={0.25} /><Cyl p={[0, 0.75, 0]} a={0.09} h={1.4} c="#dfe7fb" metal={0.7} /></Move>
      <Swarm n={110} f={(o, i, t) => {
        const T = mix(Tc, Th, ph(t + 1.2)), sp = Math.sqrt(T / 300) * 1.3, top = mix(-0.25, 0.75, ph(t)), h = top + 1.5, a = rnd(i) * TAU
        const w = (k: number, ph0: number) => Math.abs(((t * sp * (0.4 + rnd(i, k)) + ph0 * 10) % 2) - 1); const r = 0.8 * w(1, rnd(i, 5))
        o.x = Math.cos(a) * r; o.z = Math.sin(a) * r; o.y = -1.5 + h * w(2, rnd(i, 6)); o.s = 0.05; o.c.set('#7db8ff').lerp(new THREE.Color('#ff7a4d'), clamp((T - 250) / 900))
      }} />
      <Arrow from={[-1.2, -1.0, 0.6]} to={[-0.7, -0.75, 0.6]} c="#ffb48f" a={0.07} /><Arrow from={[0.7, -0.75, 0.6]} to={[0.7 + 0.7 * (1 - e) + 0.05, -1.0, 0.6]} c="#a9ccff" a={0.02 + 0.07 * (1 - e)} />
    </group>
  )
}

export default {
  'forces-motion': Forces, 'fundamental-forces': FourForces, gravity: GravityWell, 'chemical-reactions': Reaction, cell: () => <CellModel />, orbits: Orbit, stars: Star,
  galaxies: Galaxy, 'black-holes': BlackHole, cosmology: Cosmos, quantum: Quantum, heart: Heart, dna: Dna, thermodynamics: Engine,
} as Record<string, React.ComponentType<SceneProps>>
