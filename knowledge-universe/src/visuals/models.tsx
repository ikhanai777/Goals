/** Anatomical and mechanical models shared between concept scenes and the signature laboratories. */
import { useLayoutEffect, useMemo } from 'react'
import * as THREE from 'three'
import { Ball, Cyl, Mat, Move, Swarm, TAU, Torus, Tube, clamp, rnd, type V3 } from '@/three/kit'

/* ---------- Gears ---------- */
/** Tooth pitch in scene units: gears with the same module mesh. */
export const MODULE = 0.075
export const pitchRadius = (teeth: number) => (teeth * MODULE) / 2 * 1.6

/** Rotation of every gear in a line so that teeth interlock, given the first gear's angle. */
export function gearAngles(teeth: number[], theta: number): number[] {
  const out = [theta]
  for (let i = 1; i < teeth.length; i++) out.push(Math.PI + Math.PI / teeth[i] - (out[i - 1] * teeth[i - 1]) / teeth[i])
  return out
}

export function gearShape(teeth: number, bore = 0.12) {
  const r = pitchRadius(teeth), add = MODULE * 0.75, ded = MODULE * 0.95, s = new THREE.Shape()
  const step = TAU / teeth
  for (let i = 0; i < teeth; i++) {
    const a = i * step, pt = (rad: number, k: number) => [Math.cos(a + k * step) * rad, Math.sin(a + k * step) * rad] as const
    // Flanks widen towards the root, approximating an involute profile.
    const pts = [pt(r - ded, -0.31), pt(r, -0.235), pt(r + add, -0.12), pt(r + add, 0.12), pt(r, 0.235), pt(r - ded, 0.31)]
    pts.forEach(([x, y], j) => (i === 0 && j === 0 ? s.moveTo(x, y) : s.lineTo(x, y)))
  }
  s.closePath()
  const hole = new THREE.Path(); hole.absarc(0, 0, bore, 0, TAU, true); s.holes.push(hole)
  if (r > 0.75) for (let k = 0; k < 5; k++) {
    const h = new THREE.Path(), a = (k / 5) * TAU, d = r * 0.52
    h.absarc(Math.cos(a) * d, Math.sin(a) * d, r * 0.2, 0, TAU, true); s.holes.push(h)
  }
  return s
}
export function Gear({ teeth, color, depth = 0.28 }: { teeth: number; color: string; depth?: number }) {
  const geo = useMemo(() => new THREE.ExtrudeGeometry(gearShape(teeth), { depth, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.015, bevelSegments: 1, curveSegments: 18 }).translate(0, 0, -depth / 2), [teeth, depth])
  useLayoutEffect(() => () => geo.dispose(), [geo])
  return <mesh geometry={geo} castShadow><Mat c={color} metal={0.65} rough={0.32} /></mesh>
}

/* ---------- Animal cell ---------- */
export type Organelle = 'nucleus' | 'er' | 'golgi' | 'mitochondria' | 'ribosomes' | 'membrane' | 'vesicles' | 'lysosomes'
export function CellModel({ focus, onPick, activity = {} }: { focus?: Organelle | null; onPick?: (o: Organelle) => void; activity?: Partial<Record<Organelle, number>> }) {
  const pick = (o: Organelle) => onPick && ((e: { stopPropagation(): void }) => { e.stopPropagation(); onPick(o) })
  const op = (o: Organelle) => (!focus || focus === o ? 1 : 0.22)
  const hue = (o: Organelle, c: string) => ((activity[o] ?? 1) < 0.35 ? '#5b647e' : c)
  const mitos: V3[] = [[1.5, -0.45, 0.6], [1.2, 0.95, -0.5], [-1.2, 0.8, -0.8], [0.4, -1.45, 0.4], [-0.6, -1.3, -0.7]]
  return (
    <group>
      {/* Membrane, cut away at the front so the inside is visible */}
      <mesh onClick={pick('membrane')}><sphereGeometry args={[2.1, 64, 40, Math.PI * 0.95, Math.PI * 1.35]} /><Mat c={hue('membrane', '#8ec5ff')} o={0.26 * op('membrane') + 0.04} rough={0.15} side={THREE.DoubleSide} /></mesh>
      <Swarm n={260} rough={0.3} opacity={op('membrane')} f={(o, i) => {
        const a = Math.PI * 0.95 + rnd(i) * Math.PI * 1.35, b = Math.acos(1 - 2 * rnd(i, 1))
        o.x = -Math.cos(a) * Math.sin(b) * 2.1; o.y = Math.cos(b) * 2.1; o.z = Math.sin(a) * Math.sin(b) * 2.1; o.s = 0.035; o.c.set('#b9dcff')
      }} />
      {/* Nucleus with nucleolus and chromatin */}
      <group onClick={pick('nucleus')}>
        <Ball s={0.72} c={hue('nucleus', '#a98bf0')} o={0.55 * op('nucleus')} rough={0.25} />
        <Ball s={0.22} p={[0.16, 0.1, 0.2]} c="#e0c4ff" o={op('nucleus')} glow={0.25} />
        <Tube a={0.028} seg={160} c="#ffd9a0" glow={0.35} o={op('nucleus')} pts={Array.from({ length: 26 }, (_, i) => [(rnd(i, 2) - 0.5) * 0.85, (rnd(i, 3) - 0.5) * 0.85, (rnd(i, 4) - 0.5) * 0.85] as V3)} />
      </group>
      {/* Rough ER: nested folded sheets with ribosomes on the surface */}
      <group onClick={pick('er')}>
        {[0.95, 1.1, 1.25].map((r, k) => <mesh key={r} rotation={[0.35, 1.9 + k * 0.12, 0.1]}><sphereGeometry args={[r, 40, 24, 0.2, 1.7, 0.9, 1.25]} /><Mat c={hue('er', '#f2a7a0')} o={op('er')} side={THREE.DoubleSide} rough={0.5} /></mesh>)}
      </group>
      <group onClick={pick('ribosomes')}>
        <Swarm n={150} opacity={op('ribosomes')} f={(o, i, t) => {
          if (i < 90) { // on the ER surface
            const r = [0.98, 1.13, 1.28][i % 3], a = 0.2 + rnd(i) * 1.7, b = 0.9 + rnd(i, 1) * 1.25
            const v = new THREE.Vector3(-Math.cos(a) * Math.sin(b), Math.cos(b), Math.sin(a) * Math.sin(b)).multiplyScalar(r).applyEuler(new THREE.Euler(0.35, 1.9 + (i % 3) * 0.12, 0.1))
            o.x = v.x; o.y = v.y; o.z = v.z
          } else { const a = rnd(i) * TAU + t * 0.02, h = (rnd(i, 1) - 0.5) * 2.4, q = 1.35 + rnd(i, 2) * 0.35; o.x = Math.cos(a) * q; o.y = h; o.z = Math.sin(a) * q * 0.7 - 0.2 }
          o.s = 0.034; o.c.set((activity.ribosomes ?? 1) < 0.35 ? '#5b647e' : '#ffe2a8')
        }} />
      </group>
      {/* Golgi: a stack of curved sacs */}
      <group position={[-1.4, -0.65, 0.5]} rotation={[0.2, 0.6, 0.35]} onClick={pick('golgi')}>
        {[0, 1, 2, 3, 4].map(k => <group key={k} position={[0, k * 0.105, 0]} scale={[1, 1, 0.55]}><Torus a={0.34 - Math.abs(k - 2) * 0.03} b={0.045} arc={Math.PI * 1.25} r={[Math.PI / 2, 0, 0.4]} c={hue('golgi', '#f4d58a')} o={op('golgi')} /></group>)}
      </group>
      {/* Mitochondria with inner folds */}
      <group onClick={pick('mitochondria')}>
        {mitos.map((p, i) => (
          <group key={i} position={p} rotation={[rnd(i) * 2, rnd(i, 1) * 3, rnd(i, 2) * 2]}>
            <mesh><capsuleGeometry args={[0.17, 0.34, 8, 18]} /><Mat c={hue('mitochondria', '#ff9d7a')} o={0.55 * op('mitochondria')} rough={0.3} /></mesh>
            <Tube a={0.022} c="#ffe0cf" glow={0.3 * (activity.mitochondria ?? 1)} o={op('mitochondria')} pts={Array.from({ length: 13 }, (_, k) => [(k % 2 ? 1 : -1) * 0.1, -0.27 + k * 0.045, 0] as V3)} />
          </group>))}
      </group>
      <group onClick={pick('lysosomes')}>{([[0.75, -0.95, 1.1], [-0.35, -1.0, 1.25], [1.45, 0.35, 0.9]] as V3[]).map((p, i) => <Ball key={i} p={p} s={0.13} c={hue('lysosomes', '#a5e3a0')} o={op('lysosomes')} />)}</group>
    </group>
  )
}

/* ---------- Brain ---------- */
export type Region = 'frontal' | 'parietal' | 'temporal' | 'occipital' | 'cerebellum' | 'brainstem' | 'hippocampus' | 'amygdala'
export const REGION_COLORS: Record<Region, string> = {
  frontal: '#8ec5ff', parietal: '#d9a8ff', temporal: '#a5e3a0', occipital: '#f4d58a', cerebellum: '#f2a7a0', brainstem: '#c3cbe0', hippocampus: '#7fe3d4', amygdala: '#ffb88a',
}
export const REGION_POS: Record<Region, V3> = {
  frontal: [-1.15, 0.65, 0.55], parietal: [0.55, 1.25, 0.5], temporal: [-0.15, -0.35, 1.15], occipital: [1.65, 0.3, 0.4], cerebellum: [1.2, -0.85, 0.35], brainstem: [0.45, -1.35, 0], hippocampus: [0.25, -0.1, 0.45], amygdala: [-0.4, -0.25, 0.45],
}
/** Which lobe a cortical surface point belongs to. x runs front (−) to back (+), y up, z to the side. */
function lobe(x: number, y: number, z: number): Region {
  if (y < 0.12 - (x + 0.3) * 0.12 && x < 0.95 && Math.abs(z) > 0.32) return 'temporal'
  if (x > 1.05 - y * 0.12) return 'occipital'
  if (x > -0.05 + (0.9 - y) * 0.12) return 'parietal'
  return 'frontal'
}
export function BrainModel({ active = {}, glass = false, onPick, focus }: { active?: Partial<Record<Region, number>>; glass?: boolean; onPick?: (r: Region) => void; focus?: Region | null }) {
  const cortex = useMemo(() => {
    const g = new THREE.IcosahedronGeometry(1, 44), p = g.attributes.position
    const byLobe: Record<string, number[]> = { frontal: [], parietal: [], temporal: [], occipital: [] }
    const v = new THREE.Vector3()
    const orig: number[] = []
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i)
      let x = v.x * 1.75, y = v.y * 1.18, z = v.z * 1.25
      if (y < -0.2) y = -0.2 + (y + 0.2) * 0.45 // flatten the base
      if (y < 0.15 && x < 0.7 && Math.abs(z) > 0.45) { y -= 0.28 * clamp((Math.abs(z) - 0.45) * 2) * clamp(0.9 - Math.abs(x + 0.15)); }
      orig.push(x, y, z)
      // Folds: warped sine bands read as gyri and sulci
      const w = Math.sin(x * 5.1 + Math.sin(y * 4.3 + z * 2.2) * 1.9) + Math.sin(z * 6.4 + Math.sin(x * 4.7 - y * 3.1) * 1.7) + Math.sin(y * 6.1 + Math.sin(z * 4.1 + x * 3.3) * 1.8)
      const fold = 1 - 0.085 * Math.pow(Math.abs(Math.sin(w * 1.35)), 0.7) + 0.03
      const cleft = 1 - 0.13 * Math.exp(-((z * 9) ** 2)) * clamp(y + 0.3) // gap between hemispheres
      p.setXYZ(i, x * fold, y * fold * cleft, z * fold)
    }
    for (let i = 0; i < p.count; i += 3) {
      const cx = (orig[i * 3] + orig[i * 3 + 3] + orig[i * 3 + 6]) / 3, cy = (orig[i * 3 + 1] + orig[i * 3 + 4] + orig[i * 3 + 7]) / 3, cz = (orig[i * 3 + 2] + orig[i * 3 + 5] + orig[i * 3 + 8]) / 3
      const list = byLobe[lobe(cx, cy, cz)]
      for (let k = 0; k < 3; k++) list.push(p.getX(i + k), p.getY(i + k), p.getZ(i + k))
    }
    g.dispose()
    return Object.entries(byLobe).map(([k, pos]) => {
      const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); b.computeVertexNormals()
      return [k as Region, b] as const
    })
  }, [])
  useLayoutEffect(() => () => cortex.forEach(([, g]) => g.dispose()), [cortex])
  const pick = (r: Region) => onPick && ((e: { stopPropagation(): void }) => { e.stopPropagation(); onPick(r) })
  const shade = (r: Region) => ({ c: focus && focus !== r ? '#59637f' : REGION_COLORS[r], glow: (active[r] ?? 0) * 0.75 + (focus === r ? 0.25 : 0) })
  const o = glass ? 0.2 : 1
  return (
    <group>
      {cortex.map(([k, g]) => <mesh key={k} geometry={g} onClick={glass ? undefined : pick(k)}><Mat {...shade(k)} o={active[k] && glass ? 0.45 : o} rough={0.55} /></mesh>)}
      <group position={[1.15, -0.72, 0]} onClick={pick('cerebellum')}>
        {Array.from({ length: 9 }, (_, i) => { const y = -0.36 + i * 0.09, r = Math.sqrt(Math.max(0, 0.2 - y * y)) * 1.35; return <Torus key={i} p={[0, y, 0]} r={[Math.PI / 2, 0, 0]} a={Math.max(0.04, r * 0.82)} b={0.085} {...shade('cerebellum')} o={glass ? 0.4 : 1} /> })}
        <Ball s={[0.5, 0.36, 0.5]} {...shade('cerebellum')} o={glass ? 0.3 : 1} />
      </group>
      <group onClick={pick('brainstem')}><Tube a={0.17} pts={[[0.35, -0.45, 0], [0.45, -0.95, 0], [0.6, -1.65, 0]]} {...shade('brainstem')} o={glass ? 0.5 : 1} /></group>
      {[-1, 1].map(s => <group key={s}>
        <group onClick={pick('hippocampus')}><Tube a={0.085} pts={[[-0.15, -0.28, s * 0.5], [0.1, -0.18, s * 0.58], [0.45, -0.05, s * 0.5], [0.62, 0.12, s * 0.3]]} {...shade('hippocampus')} glow={0.3 + (active.hippocampus ?? 0)} /></group>
        <Ball p={[-0.4, -0.27, s * 0.48]} s={0.12} {...shade('amygdala')} glow={0.3 + (active.amygdala ?? 0)} onClick={pick('amygdala')} />
      </group>)}
    </group>
  )
}

/* ---------- Neuron ---------- */
export function NeuronModel({ rate = 1, speed = 1 }: { rate?: number; speed?: number }) {
  const dend = useMemo(() => Array.from({ length: 7 }, (_, i) => {
    const a = 1.1 + (i / 6) * 4.1
    const at = (r: number, j: number): V3 => [-1.9 + Math.cos(a + j) * r, Math.sin(a + j) * r, Math.sin(i * 2.4 + r) * 0.35]
    return { main: [at(0.3, 0), at(0.65, 0.12), at(1.05, -0.05)] as V3[], tips: [[at(0.65, 0.12), at(1.0, 0.4)], [at(0.8, 0.05), at(1.2, -0.3)]] as V3[][] }
  }), [])
  return (
    <group>
      <Ball p={[-1.9, 0, 0]} s={0.42} c="#d9a8ff" rough={0.35} /><Ball p={[-1.83, 0.05, 0.3]} s={0.16} c="#8a63c9" />
      {dend.map((d, i) => <group key={i}><Tube a={0.055} seg={16} pts={d.main} c="#d9a8ff" />{d.tips.map((t, k) => <Tube key={k} a={0.03} seg={8} pts={t} c="#d9a8ff" />)}</group>)}
      <Cyl p={[0.2, 0, 0]} r={[0, 0, Math.PI / 2]} a={0.06} h={3.6} c="#c79df0" />
      {[0, 1, 2, 3, 4].map(i => <mesh key={i} position={[-0.95 + i * 0.62, 0, 0]} rotation={[0, 0, Math.PI / 2]}><capsuleGeometry args={[0.16, 0.26, 6, 18]} /><Mat c="#a9d4ff" o={0.6} rough={0.25} /></mesh>)}
      {[-0.6, -0.2, 0.2, 0.6].map((y, i) => <group key={i}><Tube a={0.035} seg={14} pts={[[2, 0, 0], [2.25, y * 0.6, 0], [2.6, y, 0]]} c="#c79df0" /><Ball p={[2.66, y, 0]} s={0.09} c="#ffd9a0" glow={0.3} /></group>)}
      <Swarm n={6} glow f={(o, i, t) => {
        const u = ((t * 0.5 * speed + i / 6) * Math.max(0.01, rate)) % 1, on = rate > 0.01 && i / 6 < Math.min(1, rate)
        o.x = -1.5 + u * 3.6; o.s = on ? 0.1 + 0.05 * Math.sin(u * Math.PI) : 0; o.c.set('#fff3c9')
      }} />
    </group>
  )
}
export { Move }
