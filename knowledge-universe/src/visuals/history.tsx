import { Arrow, Ball, Box, Cyl, Mat, Move, Swarm, Tag, Torus, Wire, circle, clamp, frac, mix, rnd, type SceneProps, type V3 } from '@/three/kit'
import { People } from './business'
import { Bar } from './engineering'

const Nile = ({ v }: SceneProps) => {
  const free = clamp((v.free ?? 40) / 100), rows = Math.round(1 + free * 9)
  return (
    <group position={[0, 0.1, 0]}>
      <Box p={[0, -1.15, 0]} s={[5.6, 0.2, 3.8]} c="#c9a873" rough={1} /><Box p={[-2.45, -1.03, 0]} s={[0.6, 0.04, 3.8]} c="#4fa3d8" rough={0.15} metal={0.3} />
      <Swarm n={90} shape="box" rough={1} f={(o, i) => { o.x = -1.95 + (i % 6) * 0.2; o.z = -1.7 + Math.floor(i / 6) * 0.24; o.y = -1.0; o.sx = 0.16; o.sy = 0.08; o.sz = 0.2; o.c.set((v.y ?? 600) > rnd(i) * 1600 ? '#d9c15a' : '#7a9a4a') }} />
      {/* Monument: courses rise with the share of people freed from farming */}
      <Swarm n={385} shape="box" rough={0.95} f={(o, i) => { let k = i, l = 0; while (k >= (10 - l) ** 2) { k -= (10 - l) ** 2; l++ } const w = 10 - l; o.x = 0.1 + (k % w - (w - 1) / 2) * 0.19; o.z = -0.6 + (Math.floor(k / w) - (w - 1) / 2) * 0.19; o.y = -0.96 + l * 0.19; o.s = l < rows ? 0.182 : 0; o.c.set('#ead2a0').multiplyScalar(0.88 + rnd(i) * 0.16) }} />
      {[0, 1, 2].map(i => <group key={i} position={[1.5 + i * 0.45, -1.05, 1.1]}><Cyl p={[0, 0.25, 0]} a={0.19} h={0.5} c="#d8b98a" rough={1} /><Ball p={[0, 0.5, 0]} s={0.19} c="#e6cda2" rough={1} /></group>)}
      <People n={40} at={(i, t) => { const farmer = i / 40 > free; return farmer ? { x: -1.9 + rnd(i) * 1.05, z: -1.6 + rnd(i, 1) * 3.2, y: -1.03, c: '#a5e3a0', s: 0.6 } : { x: 0.1 + Math.cos(i * 1.7 + t * 0.05) * 1.35, z: -0.6 + Math.sin(i * 1.7 + t * 0.05) * 1.3, y: -1.05, c: '#f2a7a0', s: 0.6 } }} />
    </group>
  )
}

const Press = ({ v }: SceneProps) => {
  const n = Math.round(clamp(v.n ?? 10, 1, 1000)), stack = Math.round(clamp(Math.log2(n) * 4, 1, 40)), down = (t: number) => Math.max(0, Math.sin(t * 1.4)) * 0.5
  return (
    <group>
      {[-1.05, 1.05].map(x => <Box key={x} p={[x, 0, 0]} s={[0.22, 3.2, 0.3]} c="#8a6242" rough={0.8} />)}<Box p={[0, 1.5, 0]} s={[2.4, 0.25, 0.36]} c="#9a6f4d" rough={0.8} /><Box p={[0, -0.95, 0.2]} s={[2.4, 0.2, 1.5]} c="#8a6242" rough={0.8} />
      <Swarm n={96} shape="box" metal={0.8} rough={0.3} f={(o, i) => { o.x = -0.55 + (i % 12) * 0.1; o.z = 0 + Math.floor(i / 12) * 0.09; o.y = -0.78; o.sx = 0.08; o.sz = 0.07; o.sy = 0.14; o.c.set('#aeb8d0') }} />
      <Move f={(g, t) => { g.position.y = 0.35 - down(t) * 1.75 + 0.05 }}><Box p={[0, 0, 0.3]} s={[1.35, 0.14, 1]} c="#6e4c33" /></Move>
      <Move f={(g, t) => { g.position.y = 0.95 - down(t) * 0.9; g.rotation.y = down(t) * 5 }}><Cyl a={0.11} h={1.3} c="#c9d2ea" metal={0.8} rough={0.3} />{[0, 1, 2, 3, 4, 5, 6].map(k => <Torus key={k} p={[0, -0.5 + k * 0.16, 0]} r={[Math.PI / 2 + 0.12, 0, 0]} a={0.115} b={0.022} c="#8f9bbd" metal={0.8} />)}<Cyl p={[0.45, 0, 0]} r={[0, 0, Math.PI / 2]} a={0.035} h={1} c="#9a6f4d" /></Move>
      <Swarm n={stack} shape="box" rough={0.9} f={(o, i) => { o.x = 2.0; o.y = -1.05 + i * 0.022; o.z = 0.4; o.ry = (rnd(i) - 0.5) * 0.12; o.sx = 0.62; o.sy = 0.015; o.sz = 0.85; o.c.set(i % 2 ? '#fff6e0' : '#efe2c4') }} />
      <Box p={[2.0, -1.2, 0.4]} s={[0.9, 0.12, 1.1]} c="#6e4c33" /><Tag p={[2, -1.55, 0.6]}>{n.toLocaleString('en-US')} {n === 1 ? 'copy' : 'copies'}</Tag>
      <group position={[-2.1, -0.6, 0.4]}><Box p={[0, -0.3, 0]} s={[0.7, 0.08, 0.7]} c="#6e4c33" /><Box p={[0, -0.2, 0]} r={[0.3, 0, 0]} s={[0.4, 0.02, 0.5]} c="#fff6e0" /><Move f={(g, t) => { g.position.set(Math.sin(t * 4) * 0.08, 0.05, Math.sin(t * 0.7) * 0.12) }}><mesh rotation={[0.4, 0, 0.5]}><coneGeometry args={[0.035, 0.5, 8]} /><Mat c="#cfe0ff" /></mesh></Move><Tag p={[0, -0.6, 0.3]}>scribe</Tag></group>
    </group>
  )
}

const Beam = ({ v }: SceneProps) => {
  const coal = clamp((v.coal ?? 9) / 20, 0.05, 1), th = (t: number) => t * 1.7, tilt = (t: number) => Math.sin(th(t)) * 0.2
  return (
    <group>
      <Box p={[0, -1.35, 0]} s={[5.4, 0.12, 2]} c="#3a4468" />
      <Box p={[0.2, 0.05, 0]} s={[0.24, 2.8, 0.4]} c="#7a5b48" rough={0.9} />
      <group position={[0.2, 1.5, 0]}><Move f={(g, t) => { g.rotation.z = tilt(t) }}><Box s={[2.9, 0.2, 0.26]} c="#5d6a8c" metal={0.5} /><Ball s={0.13} c="#f2d58c" metal={0.7} /></Move></group>
      <Cyl p={[-1.15, -0.2, 0]} a={0.4} h={1.3} c="#b7c3e2" o={0.35} metal={0.3} /><Move f={(g, t) => { g.position.set(-1.15, -0.2 - Math.sin(tilt(t)) * 1.35, 0) }}><Cyl a={0.37} h={0.14} c="#f2a7a0" metal={0.4} /><Cyl p={[0, 0.85, 0]} a={0.035} h={1.65} c="#dfe7fb" metal={0.8} /></Move>
      <Swarm n={50} opacity={0.6} f={(o, i, t) => { const p = -0.2 - Math.sin(tilt(t)) * 1.35; o.x = -1.15 + (rnd(i) - 0.5) * 0.6; o.z = (rnd(i, 1) - 0.5) * 0.6; o.y = mix(-0.8, p - 0.1, frac(rnd(i, 2) + t * 0.2)); o.s = 0.05; o.c.set('#eef3ff') }} />
      <group position={[-2.2, -0.75, 0]}><Cyl r={[0, 0, Math.PI / 2]} a={0.45} h={0.85} c="#8a5a48" metal={0.5} /><Swarm n={60} glow f={(o, i, t) => { const u = frac(t * 0.9 + rnd(i)); o.x = (rnd(i, 1) - 0.5) * 0.8; o.y = -0.55 + u * 0.35 * (0.4 + coal); o.z = 0.35; o.s = i < coal * 60 ? 0.05 * (1 - u) : 0; o.c.set(u < 0.5 ? '#ffd27a' : '#ff8a4d') }} /></group>
      <Bar a={[-1.9, -0.45, 0]} b={[-1.5, -0.65, 0]} c="#b08a6a" r={0.06} />
      <group position={[1.6, -0.35, 0]}><Move f={(g, t) => { g.rotation.z = -th(t) }}><Torus a={0.85} b={0.08} c="#c9d2ea" metal={0.6} />{[0, 1, 2].map(k => <Box key={k} r={[0, 0, (k * Math.PI) / 3]} s={[1.65, 0.06, 0.06]} c="#c9d2ea" metal={0.6} />)}</Move></group>
      <Move f={(g, t) => { const y0 = 1.5 + Math.sin(tilt(t)) * 1.4, a = -th(t), x1 = 1.6 + Math.cos(a) * 0.4, y1 = -0.35 + Math.sin(a) * 0.4, dx = x1 - 1.6, dy = y1 - y0; g.position.set(1.6 + dx / 2, (y0 + y1) / 2, 0.15); g.rotation.z = -Math.atan2(dx, dy); g.scale.y = Math.hypot(dx, dy) }}><Cyl a={0.035} h={1} c="#dfe7fb" metal={0.8} /></Move>
      <Swarm n={80} shape="gem" rough={0.9} f={(o, i) => { const l = Math.floor(i / 20); o.x = -2.2 + (rnd(i) - 0.5) * (0.9 - l * 0.15); o.z = 1.0 + (rnd(i, 1) - 0.5) * (0.7 - l * 0.12); o.y = -1.22 + l * 0.09; o.s = i < coal * 80 ? 0.08 : 0; o.c.set('#2a2f42') }} />
      <Tag p={[-2.1, -1.6, 1]}>{(v.coal ?? 9).toFixed(1)} t of coal a day</Tag>
    </group>
  )
}

const Shadows = ({ v }: SceneProps) => {
  const a = ((v.ang ?? 7.2) * Math.PI) / 180, s = clamp(a * 3.2, 0.1, 1.45), R = 1.5, C: V3 = [0.4, -0.35, 0], P = (th: number, r = R): V3 => [C[0] - Math.cos(th) * r, C[1] + Math.sin(th) * r, 0], base = 0.17, alex = base + s
  return (
    <group>
      <mesh position={C}><sphereGeometry args={[R, 64, 40]} /><Mat c="#2f6fb0" o={0.35} rough={0.6} /></mesh><group position={C} rotation={[Math.PI / 2, 0, 0]}><Wire pts={circle(R)} c="#8ec5ff" /></group>
      {Array.from({ length: 7 }, (_, i) => <Arrow key={i} from={[-3.1, -0.95 + i * 0.36, 0]} to={[-2.35, -0.95 + i * 0.36, 0]} c="#ffe9a8" a={0.018} glow={0.8} />)}
      <Wire pts={[C, P(base, R + 0.35)]} c="#a5e3a0" dash /><Wire pts={[C, P(alex, R + 0.5)]} c="#f2a7a0" dash />
      <Wire pts={Array.from({ length: 16 }, (_, i) => P(mix(base, alex, i / 15), 0.5))} c="#f2d58c" w={3} /><Wire pts={Array.from({ length: 16 }, (_, i) => P(mix(base, alex, i / 15), R + 0.02))} c="#fff" w={3} />
      <Bar a={P(base)} b={P(base, R + 0.32)} c="#a5e3a0" r={0.035} glow={0.3} /><Bar a={P(alex)} b={P(alex, R + 0.45)} c="#f2a7a0" r={0.035} glow={0.3} />
      <Tag p={P((base + alex) / 2, 0.78)}>{(v.ang ?? 7.2).toFixed(1)}°</Tag><Tag p={[0.4, -2.15, 0]}>angle enlarged for clarity</Tag>
      <group position={[-3.2, 0.1, 0]}><Ball s={0.16} c="#ffe9a8" glow={1} /></group>
    </group>
  )
}

const Arch = ({ v }: SceneProps) => {
  const L = v.L ?? 16, f = v.f ?? 5, k = 4.0 / 40, half = clamp((L * k) / 2 * 1.35, 0.6, 2.05), rise = clamp(f * k * 1.35 * (half / Math.max(0.2, (L * k) / 2 * 1.35)), 0.3, 2.6), th = clamp((v.t ?? 0.8) * 0.28, 0.12, 0.5), y0 = -1.1
  const Y = (x: number) => y0 + rise * (1 - (x / half) ** 2), n = 17, H = clamp((v.H ?? 256) / 900, 0.12, 1.1)
  return (
    <group>
      <Swarm n={n} shape="box" rough={0.9} f={(o, i) => { const u = (i - (n - 1) / 2) / (n / 2), x = u * half, sl = Math.atan((-2 * rise * x) / (half * half)), w = (2 * half) / n / Math.cos(sl); o.x = x; o.y = Y(x); o.rz = sl; o.sx = w * 0.94; o.sy = th; o.sz = 1; o.c.set(i === (n - 1) / 2 ? '#f2d58c' : '#e3b9a8').multiplyScalar(0.92 + 0.12 * rnd(i)) }} />
      {[-1, 1].map(s => <group key={s}><Box p={[s * (half + 0.3), y0 - 0.15, 0]} s={[0.6, 0.6, 1.2]} c="#a9b3cc" rough={0.9} /><Arrow from={[s * (half + 0.25), y0 - 0.05, 0.7]} to={[s * (half + 0.4 + H), y0 - 0.05, 0.7]} c="#f2a7a0" glow={0.6} /></group>)}
      <Swarm n={24} glow f={(o, i, t) => { const s = i % 2 ? 1 : -1, u = frac(t * 0.25 + i / 24); o.x = s * u * half; o.y = Y(o.x); o.z = 0.56; o.s = 0.04; o.c.set('#fff') }} />
      <Swarm n={9} shape="cone" f={(o, i, t) => { o.x = (i - 4) / 4 * half * 0.92; o.y = Y(0) + 0.5 + Math.sin(t * 2) * 0.02; o.rx = Math.PI; o.sx = o.sz = 0.045; o.sy = 0.1 + (v.w ?? 40) / 500; o.c.set('#8ec5ff') }} />
      <Box p={[0, y0 - 0.55, 0]} s={[6, 0.12, 2]} c="#3a4468" /><Tag p={[half + 0.8 + H * 0.4, y0 + 0.3, 0.7]}>{Math.round(v.H ?? 256)} kN</Tag>
    </group>
  )
}

const Growth = ({ v }: SceneProps) => {
  const x = clamp(Math.log2(Math.max(1, v.x ?? 1.6)) / 6, 0.03, 1)
  return (
    <group position={[0, -0.1, 0]}>
      <Box p={[0, -1.25, 0]} s={[5.8, 0.14, 3]} c="#2b3a63" />
      <Swarm n={230} shape="box" rough={0.6} f={(o, i) => {
        const z = i < 30 ? 0 : i < 90 ? 1 : 2, cx = [-2.1, -0.4, 1.7][z], sp = [0.55, 0.8, 0.95][z], a = rnd(i) - 0.5, b = rnd(i, 1) - 0.5, near = 1 - Math.hypot(a, b) * 1.2
        const h = [0.16, 0.4 + 0.4 * near, (0.35 + 2.4 * near * near) * (0.35 + x)][z] * (0.7 + 0.5 * rnd(i, 2)); o.x = cx + a * 2 * sp; o.z = b * 2.6; o.sx = o.sz = [0.16, 0.17, 0.15][z]; o.sy = h; o.y = -1.18 + h / 2; o.c.set(['#d8b98a', '#e3a99a', '#9fb4dd'][z]).multiplyScalar(0.8 + rnd(i, 3) * 0.35)
      }} />
      <Swarm n={Math.round(20 + 300 * x)} glow f={(o, i, t) => { const u = frac(t * 0.04 + rnd(i)); o.x = mix(-2.7, 2.7, u); o.z = (rnd(i, 1) - 0.5) * 2.7; o.y = -1.13; o.s = 0.022; o.c.set('#ffe2a8') }} />
      <Tag p={[0, -1.75, 0]}>× {(v.x ?? 1.6).toFixed(1)} after {v.t ?? 100} years</Tag>
    </group>
  )
}
export default { 'ancient-civs': Nile, inventions: Press, 'industrial-revolution': Beam, discoveries: Shadows, architecture: Arch, civilization: Growth } as Record<string, React.ComponentType<SceneProps>>
