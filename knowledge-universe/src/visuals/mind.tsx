import * as THREE from 'three'
import { Ball, Box, Cyl, Mat, Move, Swarm, TAU, Tag, Torus, Tube, Wire, along, clamp, frac, mix, rnd, type SceneProps, type V3 } from '@/three/kit'
import { delayedLoop } from '@/experiments/mind'
import { BrainModel, NeuronModel } from './models'

const Neuron = ({ v }: SceneProps) => <NeuronModel rate={(v.spikes ?? 4) / 4} speed={1} />
const Brain = () => <group rotation={[0, 0.15, 0]}><BrainModel active={{ frontal: 0.5, parietal: 0.3, occipital: 0.4 }} /></group>

/** Two fields of dots: the second has the added amount. Can you see the difference? */
const Weber = ({ v }: SceneProps) => {
  const n = Math.round(clamp((v.I ?? 100) / 2.5, 6, 330)), n2 = Math.round(clamp(((v.I ?? 100) + (v.d ?? 10)) / 2.5, 6, 370)), seen = (v.ratio ?? 1) >= 1
  const field = (cx: number) => (o: { x: number; y: number; z: number; s: number; c: THREE.Color }, i: number) => { const a = i * 2.39996, r = Math.sqrt(i / 370) * 1.05; o.x = cx + Math.cos(a) * r; o.y = 0.35 + Math.sin(a) * r; o.z = 0.08; o.s = 0.034; o.c.set('#ffe9b8') }
  return (
    <group>
      {[-1.45, 1.45].map(x => <group key={x}><Cyl p={[x, 0.35, 0]} r={[Math.PI / 2, 0, 0]} a={1.2} h={0.08} c="#1b2648" seg={64} /><Torus p={[x, 0.35, 0.02]} a={1.2} b={0.03} c={x > 0 && seen ? '#a5e3a0' : '#7a86b5'} glow={x > 0 && seen ? 0.6 : 0.1} /></group>)}
      <Swarm n={n} glow f={field(-1.45)} /><Swarm n={n2} glow f={field(1.45)} />
      <Ball p={[0, -0.6, 1.8]} s={0.24} c="#d9a8ff" /><Cyl p={[0, -1.15, 1.8]} a={0.12} b={0.34} h={0.6} c="#8d6bc4" />
      <Wire pts={[[0, -0.55, 1.7], [-1.45, 0.35, 0.1]]} dash o={0.4} /><Wire pts={[[0, -0.55, 1.7], [1.45, 0.35, 0.1]]} dash o={0.4} />
      <Tag p={[1.45, -1.15, 0.1]}>{seen ? 'noticeably more' : 'looks the same'}</Tag>
    </group>
  )
}

/** 1,000 people. Colour carries the test result, height carries the illness. */
const Grid = ({ v }: SceneProps) => {
  const ill = Math.round(10 * (v.b ?? 1)), tp = Math.round(v.tp ?? 9), fp = Math.round(v.fp ?? 50)
  return (
    <group>
      <Swarm n={1000} shape="cyl" f={(o, i) => {
        // Column-major order puts the ill on the left, false alarms next, true negatives after.
        const cx = Math.floor(i / 20), cy = i % 20
        o.x = -2.5 + cx * 0.102; o.y = 1.0 - cy * 0.102; o.rx = Math.PI / 2; o.sx = o.sz = 0.038
        const isIll = i < ill, pos = isIll ? i < tp : i < ill + fp
        o.sy = isIll ? 0.34 : pos ? 0.2 : 0.06; o.z = o.sy / 2
        o.c.set(isIll ? (pos ? '#d9a8ff' : '#7d3f9e') : pos ? '#ffb88a' : '#3d4a78')
      }} />
      <Box p={[0, 0.03, -0.05]} s={[5.4, 2.3, 0.05]} c="#141d3b" />
      <Tag p={[-1.6, -1.35, 0]}>violet: ill and positive</Tag><Tag p={[1.1, -1.35, 0]}>orange: healthy but positive</Tag>
    </group>
  )
}

const netNode = (i: number): V3 => { const u = rnd(i) * 2 - 1; return [u * 2.3, (rnd(i, 1) - 0.5) * 1.7 * (1.1 - u * u * 0.3), (rnd(i, 2) - 0.5) * 1.5] }
const MEM_EDGES = Array.from({ length: 80 }, (_, i) => [i, Array.from({ length: 80 }, (_, j) => j).filter(j => j !== i).sort((a, b) => dist(i, a) - dist(i, b)).slice(0, 2)] as const).flatMap(([i, js]) => js.map(j => [i, j] as const))
function dist(a: number, b: number) { const p = netNode(a), q = netNode(b); return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) }
/** Links that were strengthened stay bright; the rest fade with the modelled recall. */
const Memory = ({ v }: SceneProps) => {
  const R = (v.R ?? 50) / 100
  return (
    <group>
      <Swarm n={80} f={(o, i, t) => { const p = netNode(i), right = (p[0] + 2.3) / 4.6, on = right > 0.62 ? 1 : R; [o.x, o.y, o.z] = p; o.s = 0.05 + 0.05 * on * (1 + 0.15 * Math.sin(t * 2 + i)); o.c.set('#43507e').lerp(new THREE.Color(right > 0.62 ? '#d9a8ff' : '#ffd9a0'), on) }} />
      {MEM_EDGES.map(([a, b]) => { const A = netNode(a), B = netNode(b), r = ((A[0] + B[0]) / 2 + 2.3) / 4.6; return <Wire key={a + '-' + b} pts={[A, B]} c={r > 0.62 ? '#d9a8ff' : '#ffd9a0'} o={r > 0.62 ? 0.8 : 0.12 + 0.7 * R} w={r > 0.62 ? 2 : 1.4} /> })}
      <Swarm n={12} glow f={(o, i, t) => { const [a, b] = MEM_EDGES[(i * 11 + Math.floor(t * 0.4 + i / 12) * 7) % MEM_EDGES.length], u = frac(t * 0.4 + i / 12), A = netNode(a), B = netNode(b); o.x = mix(A[0], B[0], u); o.y = mix(A[1], B[1], u); o.z = mix(A[2], B[2], u); o.s = 0.035; o.c.set('#fff') }} />
    </group>
  )
}

/** A synapse whose receptor count and spine grow with practice. */
const Synapse = ({ v }: SceneProps) => {
  const g = clamp((v.gain ?? 60) / 100, 0.05, 1), rec = Math.round(6 + 26 * g)
  return (
    <group>
      <Tube a={0.34} c="#8ec5ff" o={0.55} pts={[[-3, 0.35, 0], [-2.2, 0.25, 0], [-1.4, 0.15, 0], [-0.9, 0.05, 0]]} />
      <mesh position={[-0.75, 0, 0]} scale={[0.55, 0.95, 0.95]}><sphereGeometry args={[1, 40, 24]} /><Mat c="#8ec5ff" o={0.4} rough={0.2} /></mesh>
      <mesh position={[1, 0, 0]} scale={[0.5 + 0.18 * g, 0.75 + 0.4 * g, 0.75 + 0.4 * g]}><sphereGeometry args={[1, 40, 24]} /><Mat c="#d9a8ff" o={0.45} rough={0.2} /></mesh>
      <Tube a={0.26} c="#d9a8ff" o={0.6} pts={[[1.3, 0, 0], [2, 0.1, 0], [2.9, 0.3, 0]]} />
      <Swarm n={26} f={(o, i, t) => { o.x = -0.8 + (rnd(i) - 0.5) * 0.7; o.y = (rnd(i, 1) - 0.5) * 1.3 + Math.sin(t + i) * 0.02; o.z = (rnd(i, 2) - 0.5) * 1.1; o.s = 0.085; o.c.set('#ffd9a0') }} />
      <Swarm n={90} glow f={(o, i, t) => { const u = frac(t * 0.45 + rnd(i)), y = (rnd(i, 1) - 0.5) * 1.3; o.x = mix(-0.22, 0.42, u); o.y = y + Math.sin(u * 5 + i) * 0.04; o.z = (rnd(i, 2) - 0.5) * 1.1; o.s = i < 25 + 65 * g ? 0.022 : 0; o.c.set('#ffd9a0') }} />
      <Swarm n={rec} shape="cyl" f={(o, i) => { const a = i * 2.4, r = Math.sqrt((i + 0.5) / rec) * (0.55 + 0.3 * g); o.y = Math.cos(a) * r; o.z = Math.sin(a) * r; o.x = 0.5 - 0.12 * g + r * r * 0.3; o.rz = Math.PI / 2; o.sx = o.sz = 0.045; o.sy = 0.16; o.c.set('#a5e3a0') }} />
      <Swarm n={6} glow f={(o, i, t) => { const u = frac(t * 0.5 + i / 6); [o.x, o.y, o.z] = along([[-3, 0.35, 0], [-1.6, 0.18, 0], [-0.7, 0, 0]], u); o.y += 0.02; o.s = 0.07; o.c.set('#fff') }} />
      <Tag p={[0.45, -1.35, 0]}>receptors: {rec}</Tag>
    </group>
  )
}

/** The loop gets thicker and faster as the behaviour becomes automatic. */
const Habit = ({ v }: SceneProps) => {
  const A = clamp((v.A ?? 50) / 100, 0.02, 1), at = [2.2, 0.35, -1.95], names = ['cue', 'routine', 'reward'], col = ['#8ec5ff', '#d9a8ff', '#f2d58c']
  return (
    <group>
      <Torus a={1.6} b={0.03 + 0.11 * A} c="#a974d8" glow={0.15 + A * 0.5} /><Torus a={1.6} b={0.16} c="#aab8e8" o={0.08} />
      {at.map((a, i) => <group key={i} position={[Math.cos(a) * 1.6, Math.sin(a) * 1.6, 0]}><Ball s={0.34} c={col[i]} glow={0.2} /><Tag p={[0, -0.52, 0]}>{names[i]}</Tag></group>)}
      <Swarm n={14} glow f={(o, i, t) => { const a = 2.2 - TAU * frac(t * (0.05 + 0.22 * A) + i / 14); o.x = Math.cos(a) * 1.6; o.y = Math.sin(a) * 1.6; o.s = i < 3 + 11 * A ? 0.06 : 0; o.z = 0.18; o.c.set('#fff') }} />
      {/* Deliberate effort fades from the centre */}
      <Ball s={0.75 * (1 - A) + 0.12} c="#ffb88a" o={0.35} glow={0.3} /><Tag p={[0, 0, 0.8]}>effort {Math.round((1 - A) * 100)}%</Tag>
    </group>
  )
}

const Creative = ({ v }: SceneProps) => {
  const n = Math.round(clamp(v.n ?? 10, 1, 200)), sd = (v.sd ?? 10) / 30, best = clamp((v.best ?? 60) / 110, 0, 1)
  return (
    <group>
      <Ball p={[-1.7, 0.4, 0.2]} s={0.34} c="#8ec5ff" glow={0.4} /><Ball p={[-1.75, -0.5, -0.2]} s={0.28} c="#ffb88a" glow={0.4} />
      <Swarm n={n} shape="gem" f={(o, i, t) => { const a = rnd(i) * TAU, r = (0.25 + 0.95 * sd) * Math.sqrt(rnd(i, 1)); o.x = 0.1 + Math.cos(a) * r * 1.1; o.y = 0.15 + Math.sin(a) * r * 1.1 + Math.sin(t + i) * 0.03; o.z = (rnd(i, 2) - 0.5) * 1.6 * (0.3 + sd); o.s = 0.05 + 0.05 * rnd(i, 3); o.rx = t * 0.5 + i; o.c.set('#8ec5ff').lerp(new THREE.Color('#ffb88a'), rnd(i, 4)) }} />
      {Array.from({ length: 6 }, (_, i) => <Wire key={i} pts={[[-1.7, i % 2 ? 0.4 : -0.5, 0], [0.1 + Math.cos(i) * 0.5, 0.15 + Math.sin(i) * 0.6, 0]]} o={0.35} c="#d9a8ff" />)}
      <group position={[1.75, 0.7, 0.2]}><Move f={(g, t) => { g.rotation.y = t * 0.6; g.scale.setScalar(0.22 + 0.42 * best) }}><mesh><octahedronGeometry args={[1]} /><Mat c="#d9a8ff" glow={0.35 + best * 0.5} rough={0.15} metal={0.3} /></mesh></Move></group>
      <Wire pts={[[0.9, 0.3, 0], [1.4, 0.6, 0.1]]} c="#d9a8ff" /><Cyl p={[1.75, -0.7, 0.2]} a={0.5} h={0.5} c="#26345c" /><Tag p={[1.75, -1.2, 0.2]}>best idea: {Math.round(v.best ?? 55)}</Tag>
    </group>
  )
}

/** A claim rests on evidence and assumptions; it tilts as its support weakens. */
const Claim = ({ v }: SceneProps) => {
  const ppv = clamp((v.ppv ?? 50) / 100, 0, 1), tilt = (1 - ppv) * 0.32
  return (
    <group>
      <Box p={[0, -1.6, 0]} s={[4.4, 0.12, 2]} c="#1b2648" />
      <Cyl p={[-1.3, -0.45, 0]} a={0.12 + 0.3 * ppv} h={2.2} c="#a5e3a0" /><Cyl p={[1.3, -0.45 - tilt, 0]} a={0.38 - 0.18 * (1 - ppv)} b={0.42} h={2.2 - tilt * 2} c="#ffb88a" />
      <group position={[0, 0.85 - tilt * 0.8, 0]} rotation={[0, 0, -tilt]}><Box s={[3.6, 0.3, 1.3]} c="#d9a8ff" glow={0.1 + ppv * 0.25} /><Tag p={[0, 0.02, 0.75]}>true with {Math.round(ppv * 100)}%</Tag></group>
      <Swarm n={40} shape="box" f={(o, i) => { const fluke = i < (v.any ?? 60) / 100 * 40; o.x = -2 + (i % 20) * 0.21; o.y = -1.48; o.z = 0.65 + Math.floor(i / 20) * 0.2; o.s = 0.09; o.c.set(fluke ? '#ffb88a' : '#46547f') }} />
    </group>
  )
}

const Tank = ({ v }: SceneProps) => {
  const g = v.g ?? 0.3, d = Math.round(v.d ?? 5), x = delayedLoop(g, d)
  const level = (t: number) => clamp((x[Math.floor(frac(t / 20) * 80)] ?? 38) / 76, 0.03, 1.05) * 1.9
  return (
    <group>
      <Cyl p={[0, -0.15, 0]} a={0.95} h={2.1} open c="#bcd2ff" o={0.18} side={THREE.DoubleSide} /><Torus p={[0, 0.9, 0]} r={[Math.PI / 2, 0, 0]} a={0.95} b={0.03} c="#dfe7fb" />
      <Move f={(k, t) => { const h = level(t); k.position.y = -1.18 + h / 2; k.scale.y = h }}><Cyl a={0.92} h={1} c="#d9a8ff" o={0.75} glow={0.15} /></Move>
      <mesh position={[0, -0.23, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.97, 0.02, 8, 64]} /><Mat c="#a5e3a0" glow={0.8} /></mesh><Tag p={[1.5, -0.23, 0]}>goal</Tag>
      <Tube a={0.1} c="#8ec5ff" pts={[[-2.4, 1.3, 0], [-1.4, 1.35, 0], [-0.6, 1.35, 0], [-0.5, 1.05, 0]]} /><Tube a={0.1} c="#ffb88a" pts={[[0.9, -1.05, 0], [1.6, -1.1, 0], [2.3, -1.45, 0]]} />
      <Swarm n={30} glow f={(o, i, t) => { const inn = i < 15, u = frac(t * 0.5 + i / 15); [o.x, o.y, o.z] = inn ? along([[-2.4, 1.3, 0], [-0.55, 1.35, 0], [-0.5, 0.4, 0]], u) : along([[0.9, -1.05, 0], [1.6, -1.1, 0], [2.4, -1.6, 0]], u); o.s = 0.05; o.c.set(inn ? '#8ec5ff' : '#ffb88a') }} />
      <Tube a={0.025} c="#f2d58c" glow={0.6} pts={[[0.95, 0.3, 0], [1.7, 1.2, 0], [0.6, 2.05, 0], [-1, 2.05, 0], [-1.7, 1.5, 0]]} />
      <Swarm n={Math.max(1, d + 1)} glow f={(o, i, t) => { [o.x, o.y, o.z] = along([[0.95, 0.3, 0], [1.7, 1.2, 0], [0.6, 2.05, 0], [-1, 2.05, 0], [-1.7, 1.5, 0]], frac(t / (1.5 + d * 0.6) + i / (d + 1))); o.s = 0.06; o.c.set('#f2d58c') }} />
      <Tag p={[1.6, 2.0, 0]}>signal arrives {d} s late</Tag>
    </group>
  )
}

export default { neuron: Neuron, brain: Brain, psychology: Weber, biases: Grid, memory: Memory, learning: Synapse, habits: Habit, creativity: Creative, 'critical-thinking': Claim, 'systems-thinking': Tank } as Record<string, React.ComponentType<SceneProps>>
