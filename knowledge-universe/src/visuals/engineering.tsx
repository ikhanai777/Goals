import * as THREE from 'three'
import { useMemo } from 'react'
import { Arrow, Ball, Box, Cyl, Mat, Move, Swarm, TAU, Tag, Torus, Tube, Wire, clamp, frac, rnd, type SceneProps, type V3 } from '@/three/kit'
import { Gear, gearAngles, pitchRadius } from './models'

const Gears = () => {
  const N = [16, 12, 32], r = N.map(pitchRadius), x = [0, r[0] + r[1], r[0] + 2 * r[1] + r[2]], off = x[2] / 2 + 0.35
  return (
    <group position={[-off, 0, 0]}>
      {N.map((n, i) => <group key={i} position={[x[i], 0, 0]}>
        <Move f={(g, t) => { g.rotation.z = gearAngles(N, -t * 0.8)[i] }}><Gear teeth={n} color={['#f4d58a', '#9fb4dd', '#ffb88a'][i]} /></Move>
        <Cyl r={[Math.PI / 2, 0, 0]} a={0.11} h={0.8} c="#cfd8ee" metal={0.8} rough={0.25} />
      </group>)}
    </group>
  )
}

const Lever = ({ v }: SceneProps) => {
  const La = v.La ?? 1.5, Lb = v.Lb ?? 0.5, sc = 4.2 / (La + Lb), a = La * sc, b = Lb * sc, px = 2.1 - b
  return (
    <group>
      <Cyl p={[px, -1.05, 0]} a={0.02} b={0.5} h={0.9} seg={4} c="#8b98bd" metal={0.4} />
      <group position={[px, -0.55, 0]}><Move f={(g, t) => { g.rotation.z = -0.1 + 0.16 * Math.sin(t * 1.1) }}>
        <Box p={[(b - a) / 2, 0, 0]} s={[a + b, 0.12, 0.45]} c="#ffb88a" /><Box p={[b - 0.28, 0.42, 0]} s={[0.6, 0.7, 0.6]} c="#8ec5ff" />
        <Arrow from={[-a + 0.1, 0.3 + (v.F ?? 100) * 0.004, 0]} to={[-a + 0.1, 0.1, 0]} c="#f4d58a" a={0.06} />
        <Arrow from={[b - 0.28, 0.85, 0]} to={[b - 0.28, 0.85 + clamp(Math.log10((v.out ?? 285) / 50) * 0.6, 0.1, 1.6), 0]} c="#a5e3a0" a={0.09} />
      </Move></group>
      <Box p={[0, -1.55, 0]} s={[6, 0.08, 1.6]} c="#26345c" />
    </group>
  )
}

export const Bar = ({ a, b, c = '#9fb4dd', r = 0.05, glow = 0 }: { a: V3; b: V3; c?: string; r?: number; glow?: number }) => {
  const A = new THREE.Vector3(...a), d = new THREE.Vector3(...b).sub(A), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize())
  return <mesh position={A.clone().addScaledVector(d, 0.5)} quaternion={q}><cylinderGeometry args={[r, r, d.length(), 10]} /><Mat c={c} glow={glow} metal={0.5} rough={0.35} /></mesh>
}
const Truss = () => {
  const n = 4, w = 1.3, bot = Array.from({ length: n + 1 }, (_, i) => [-2.6 + i * w, -0.75] as const), top = Array.from({ length: n - 1 }, (_, i) => [-1.3 + i * w, 0.75] as const)
  const T = '#6fb0ea', C = '#e69a78'
  return (
    <group>{[-0.65, 0.65].map(z => <group key={z}>
      {bot.slice(0, -1).map((p, i) => <Bar key={i} a={[p[0], p[1], z]} b={[bot[i + 1][0], bot[i + 1][1], z]} c={T} />)}
      {top.slice(0, -1).map((p, i) => <Bar key={i} a={[p[0], p[1], z]} b={[top[i + 1][0], top[i + 1][1], z]} c={C} r={0.065} />)}
      <Bar a={[-2.6, -0.75, z]} b={[-1.3, 0.75, z]} c={C} r={0.065} /><Bar a={[2.6, -0.75, z]} b={[1.3, 0.75, z]} c={C} r={0.065} />
      <Bar a={[-1.3, 0.75, z]} b={[0, -0.75, z]} c={T} /><Bar a={[1.3, 0.75, z]} b={[0, -0.75, z]} c={T} />
      {top.map((p, i) => <Bar key={i} a={[p[0], p[1], z]} b={[p[0], -0.75, z]} c={T} r={0.035} />)}
      {[...bot, ...top].map((p, i) => <Ball key={i} p={[p[0], p[1], z]} s={0.09} c="#dfe7fb" metal={0.5} />)}
    </group>)}
      <Box p={[0, -0.86, 0]} s={[5.3, 0.07, 1.25]} c="#3a4870" />
      {[-2.6, 2.6].map(x => <Box key={x} p={[x, -1.3, 0]} s={[0.5, 0.8, 1.6]} c="#8b98bd" />)}
      <Move f={(g, t) => { g.position.x = -2.2 + (frac(t * 0.1)) * 4.4 }}><Box p={[0, -0.6, 0]} s={[0.75, 0.32, 0.5]} c="#f4d58a" /><Arrow from={[0, 0.35, 0]} to={[0, -0.35, 0]} c="#fff" a={0.035} /></Move>
      <Tag p={[0, 1.55, 0]}>orange: squeezed, blue: stretched</Tag>
    </group>
  )
}

const rect: V3[] = [[-2.1, -1.4, 0], [-2.1, 1.4, 0], [2.1, 1.4, 0], [2.1, -1.4, 0], [-2.1, -1.4, 0]]
const onRect = (u: number): V3 => { const L = [2.8, 4.2, 2.8, 4.2]; let d = frac(u) * 14; for (let i = 0; i < 4; i++) { if (d <= L[i]) { const f = d / L[i], a = rect[i], b = rect[i + 1]; return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, 0] } d -= L[i] } return rect[0] }
const Circuit = () => (
  <group>
    <Wire pts={rect} w={3} c="#8b98bd" />
    <Cyl p={[-2.1, 0, 0]} a={0.26} h={1} c="#5fbf9f" /><Cyl p={[-2.1, 0.57, 0]} a={0.09} h={0.14} c="#dfe7fb" metal={0.8} />
    <Cyl p={[0, 1.4, 0]} r={[0, 0, Math.PI / 2]} a={0.17} h={0.95} c="#e0c79a" />{[-0.28, -0.08, 0.12, 0.3].map((x, i) => <Cyl key={x} p={[x, 1.4, 0]} r={[0, 0, Math.PI / 2]} a={0.178} h={0.07} c={['#f4d58a', '#a98bf0', '#7a4a2b', '#d8b45a'][i]} />)}
    <group position={[2.1, 0, 0]}><Ball s={[0.28, 0.34, 0.28]} c="#ff8f82" glow={1.1} o={0.9} /><Cyl p={[0, -0.28, 0]} a={0.3} h={0.1} c="#ffb0a6" /><pointLight intensity={6} color="#ff8f82" /></group>
    <Swarm n={36} glow f={(o, i, t) => { const p = onRect(i / 36 + t * 0.035);[o.x, o.y, o.z] = p; o.s = 0.05; o.c.set('#cfe5ff') }} />
  </group>
)

const Robot = ({ v }: SceneProps) => {
  const S = 1.45, a = ((v.t1 ?? 55) * Math.PI) / 180, b = ((v.t2 ?? -45) * Math.PI) / 180, L1 = 1.1 * S, L2 = (v.L2 ?? 0.9) * S
  const link = (L: number, c: string, w: number) => <><Box p={[L / 2, 0, 0]} s={[L, w, w]} c={c} rough={0.3} /><Cyl r={[Math.PI / 2, 0, 0]} a={w * 0.85} h={w * 1.8} c="#dfe7fb" metal={0.6} rough={0.25} /></>
  const demo = v.t1 === undefined
  return (
    <group position={[0, -1.35, 0]}>
      <Cyl p={[0, -0.25, 0]} a={0.5} b={0.7} h={0.3} c="#5b6a94" metal={0.5} />
      <Move f={(g, t) => { g.rotation.z = a + (demo ? Math.sin(t * 0.7) * 0.25 : 0) }}>{link(L1, '#ffb88a', 0.26)}
        <group position={[L1, 0, 0]} rotation={[0, 0, b]}>{link(L2, '#8ec5ff', 0.2)}
          <group position={[L2, 0, 0]}><Cyl r={[0, 0, Math.PI / 2]} a={0.12} h={0.12} c="#dfe7fb" metal={0.6} />{[-1, 1].map(k => <Box key={k} p={[0.17, k * 0.12, 0]} s={[0.26, 0.05, 0.12]} c="#dfe7fb" metal={0.6} />)}</group>
        </group></Move>
      <Torus p={[1 * S, 1.2 * S, 0]} a={0.16} b={0.025} c="#f4d58a" glow={0.9} />
      <Wire pts={Array.from({ length: 50 }, (_, i) => { const q = (i / 49) * Math.PI, R = L1 + L2; return [Math.cos(q) * R, Math.sin(q) * R, 0] as V3 })} o={0.35} dash />
      <Box p={[0, -0.44, 0]} s={[6, 0.06, 2]} c="#26345c" />
    </group>
  )
}

const Tensile = ({ v }: SceneProps) => {
  const sf = v.sf ?? 3, over = sf < 1, w = 0.14 + (v.d ?? 16) * 0.009, ext = over ? 0.45 : clamp((v.strain ?? 0.4) * 0.05, 0, 0.35), c = ['#aebbd6', '#d6dfee', '#b9b3c9', '#f0e6d0'][v.mat ?? 0]
  const prof = useMemo(() => { const p: THREE.Vector2[] = []; for (let i = 0; i <= 40; i++) { const y = i / 40 - 0.5; const neck = over ? 1 - 0.6 * Math.exp(-((y * 9) ** 2)) : 1; p.push(new THREE.Vector2((Math.abs(y) > 0.4 ? w * 1.7 : w) * neck, y * (2.6 + ext))) } return p }, [w, ext, over])
  const heat = new THREE.Color('#6fb0ea').lerp(new THREE.Color('#ff8f6b'), clamp(1 / sf)).getStyle()
  return (
    <group>
      <mesh><latheGeometry args={[prof, 32]} /><Mat c={c} metal={0.7} rough={0.3} /></mesh>
      {[-1, 1].map(k => <group key={k}><Box p={[0, k * (1.55 + ext / 2), 0]} s={[1.3, 0.55, 0.8]} c="#5b6a94" metal={0.5} /><Arrow from={[0.95, k * (1.4 + ext / 2), 0]} to={[0.95, k * (1.5 + ext / 2 + (v.F ?? 20) * 0.008), 0]} c="#f4d58a" /></group>)}
      <Torus p={[0, 0, 0]} r={[Math.PI / 2, 0, 0]} a={w + 0.12} b={0.02} c={heat} glow={0.8} />
      <group position={[2.0, 0.1, 0]}><Swarm n={75} rough={0.3} f={(o, i, t) => { const gx = i % 5, gy = Math.floor(i / 5) % 5, gz = Math.floor(i / 25), g = gx + gy > 4 ? 0.35 : 0; const X = (gx - 2) * 0.24, Y = (gy - 2) * 0.24 * (1 + ext * 0.5); o.x = X * Math.cos(g) - Y * Math.sin(g) + Math.sin(t * 6 + i) * 0.008; o.y = X * Math.sin(g) + Y * Math.cos(g); o.z = (gz - 1) * 0.24; o.s = 0.1; o.c.set(g ? '#a98bf0' : '#8ec5ff') }} /></group>
      {over && <Tag p={[0, -2.35, 0]}>yielded: permanent deformation</Tag>}
    </group>
  )
}

const Factory = ({ v }: SceneProps) => {
  const y = (v.y ?? 92) / 100
  return (
    <group>
      <Box p={[0, -0.6, 0]} s={[6.6, 0.16, 1]} c="#3a4870" />
      <Swarm n={24} shape="cyl" f={(o, i) => { o.x = -3.2 + i * 0.28; o.y = -0.68; o.rx = Math.PI / 2; o.sx = o.sz = 0.1; o.sy = 1.05; o.c.set('#7d8cb5') }} />
      {[[-0.7, '#ffb88a'], [1.35, '#8ec5ff']].map(([x, c]) => <group key={x as number} position={[x as number, 0, 0]}>{[-0.62, 0.62].map(z => <Box key={z} p={[0, 0.25, z]} s={[0.2, 1.7, 0.14]} c="#5b6a94" />)}<Box p={[0, 1.1, 0]} s={[0.7, 0.3, 1.4]} c={c as string} /></group>)}
      <Move f={(g, t) => { g.position.y = -0.45 * Math.pow(Math.abs(Math.sin(t * 1.75)), 5) }}><Box p={[-0.7, 0.62, 0]} s={[0.5, 0.5, 0.6]} c="#dfe7fb" metal={0.7} /></Move>
      <Box p={[1.35, 0.3, 0]} s={[0.03, 1.4, 0.9]} c="#8ec5ff" o={0.25} glow={1} />
      <Swarm n={9} shape="box" metal={0.3} f={(o, i, t) => {
        const u = frac(t * 0.062 + i / 9), k = Math.floor(t * 0.062 + i / 9), bad = rnd(i * 13 + k, 3) > y, x = -3.1 + u * 6.2, off = bad && x > 1.5 ? (x - 1.5) : 0
        o.x = x - off * 0.4; o.z = off * 1.4; o.y = x < -0.7 ? -0.32 : -0.42 - Math.max(0, off - 0.6) * 1.2; o.sx = x < -0.7 ? 0.34 : 0.42; o.sy = x < -0.7 ? 0.4 : 0.18; o.sz = 0.38; o.c.set(x < -0.7 ? '#aebbd6' : bad ? '#f2857a' : '#a5e3a0')
      }} />
    </group>
  )
}

const Bracket = ({ v }: SceneProps) => {
  const w = (v.w ?? 50) / 34, t = (v.t ?? 6) / 34, L = (v.L ?? 150) / 38, h = (v.h ?? 10) / 68, bend = clamp((v.defl ?? 1) * 0.035, 0, 0.6)
  const geo = useMemo(() => {
    const s = new THREE.Shape(); s.moveTo(-L / 2, -w / 2); s.lineTo(L / 2, -w / 2); s.lineTo(L / 2, w / 2); s.lineTo(-L / 2, w / 2); s.closePath()
    if (h > 0) for (const x of [0, L * 0.3]) { const q = new THREE.Path(); q.absarc(x, 0, h, 0, TAU, true); s.holes.push(q) }
    const g = new THREE.ExtrudeGeometry(s, { depth: t, bevelEnabled: false, curveSegments: 24 }).rotateX(-Math.PI / 2), p = g.attributes.position
    for (let i = 0; i < p.count; i++) { const u = (p.getX(i) + L / 2) / L; p.setY(i, p.getY(i) - bend * (3 * u * u - u ** 3) / 2) }
    g.computeVertexNormals(); return g
  }, [w, t, L, h, bend])
  return (
    <group>
      <mesh geometry={geo}><Mat c="#cdd8f0" metal={0.6} rough={0.3} /></mesh>
      <lineSegments><edgesGeometry args={[geo, 30]} /><lineBasicMaterial color="#ffb88a" /></lineSegments>
      <Box p={[-L / 2 - 0.12, 0, 0]} s={[0.24, 1.6, w + 0.3]} c="#5b6a94" /><Torus p={[-L / 2 + 0.12, t + 0.12, 0]} r={[0, 0, Math.PI]} a={0.12} b={0.03} arc={Math.PI / 2} c="#ffb88a" glow={0.4} />
      <Arrow from={[L / 2 - 0.1, 1.1, 0]} to={[L / 2 - 0.1, t - bend + 0.05, 0]} c="#f4d58a" />
      <Tag p={[0, -0.55, w / 2 + 0.2]}>{Math.round(v.L ?? 150)} mm</Tag><Tag p={[L / 2 + 0.45, -bend, 0]}>{v.t ?? 6} mm thick</Tag>
    </group>
  )
}

const Loop = ({ v }: SceneProps) => {
  const left = v.left ?? 40, P: V3[] = [[-1.9, 0.9, 0], [1.9, 0.9, 0], [1.9, -0.9, 0], [-1.9, -0.9, 0]]
  return (
    <group>
      <Torus a={1.9} b={0.03} c="#5b6a94" /><Swarm n={5} glow f={(o, i, t) => { const a = -t * 0.5 - i * 0.12; o.x = Math.cos(a) * 1.9; o.y = Math.sin(a) * 1.9; o.s = 0.09 - i * 0.012; o.c.set('#f4d58a') }} />
      <group position={P[0]}><Ball p={[0, 0.17, 0]} s={0.2} c="#f2c9ae" /><Cyl p={[0, -0.25, 0]} a={0.1} b={0.3} h={0.5} c="#8ec5ff" /></group>
      <group position={P[1]}><Box p={[0, 0, 0]} s={[0.55, 0.55, 0.4]} c="#e2c79a" rough={0.9} /></group>
      <group position={P[2]}><Torus a={0.25} b={0.05} c="#a5e3a0" /><Cyl p={[0.26, -0.26, 0]} r={[0, 0, Math.PI / 4]} a={0.045} h={0.35} c="#a5e3a0" /></group>
      <group position={P[3]}><Move f={(g, t) => { g.rotation.z = t * 0.7 }}><Gear teeth={14} color="#ffb88a" depth={0.16} /></Move></group>
      <group><Cyl p={[0, -0.75, 0]} a={0.5} b={0.55} h={0.12} c="#dfe7fb" metal={0.4} /><Tube pts={[[0, -0.7, 0], [-0.25, -0.1, 0], [0.1, 0.5, 0]]} c="#dfe7fb" metal={0.4} /><Cyl p={[0.28, 0.45, 0]} r={[0, 0, 0.7]} a={0.12} b={0.38} h={0.4} c="#ffb88a" /><pointLight position={[0.45, 0.1, 0.3]} intensity={3} color="#ffe0a8" />
        <Swarm n={40} glow f={(o, i) => { o.s = i < left * 0.4 ? 0.035 : 0; const a = rnd(i) * TAU, y = rnd(i, 1) * 1.6 - 0.8; o.x = Math.cos(a) * 0.55; o.z = Math.sin(a) * 0.55; o.y = y; o.c.set('#ff8f82') }} /></group>
      <Tag p={[0, -1.25, 0]}>red dots: problems still in the design</Tag>
    </group>
  )
}

/** Potential flow around a cylinder upstream, with an alternating vortex street downstream. */
const Flow = () => (
  <group>
    <Cyl r={[Math.PI / 2, 0, 0]} p={[-0.6, 0, 0]} a={0.5} h={1} c="#ffb88a" />
    <Swarm n={560} glow shape="tet" f={(o, i, t) => {
      const lane = (i % 20) / 19 - 0.5, z = ((i * 7) % 3 - 1) * 0.3, u = frac(t * 0.09 + rnd(i)), x = -3.2 + u * 6.4; let y = lane * 2.6
      const dx = x + 0.6, r2 = dx * dx + y * y; y += Math.sign(y || 1) * 0.36 * Math.exp(-(dx * dx) / 0.6) * Math.exp(-Math.abs(y) * 0.7) + (r2 < 0.3 ? Math.sign(y || 1) * 0.25 : 0)
      if (dx > 0.4) { const k = clamp((dx - 0.4) * 0.8) * Math.exp(-(y * y) / 0.9), ph = dx * 3.4 - t * 2.4; y += Math.sin(ph) * 0.42 * k; o.x = x + Math.cos(ph) * 0.2 * k } else o.x = x
      o.y = y; o.z = z; o.s = 0.028; o.c.set(dx > 0.4 && Math.abs(y) < 0.9 ? '#ffb88a' : '#8ec5ff')
    }} />
  </group>
)

export default { gears: Gears, 'machine-elements': Lever, structures: Truss, circuits: Circuit, robotics: Robot, materials: Tensile, manufacturing: Factory, cad: Bracket, 'product-design': Loop, fluids: Flow } as Record<string, React.ComponentType<SceneProps>>
