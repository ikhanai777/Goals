/** Reusable building blocks for every 3D exhibit. Scenes describe behaviour; this file handles instancing, time and materials. */
import { Html as DreiHtml, Line } from '@react-three/drei'
import { useFrame, useThree, type ThreeElements } from '@react-three/fiber'
import { createContext, useContext, useLayoutEffect, useMemo, useRef, type ComponentProps, type ReactNode } from 'react'
import * as THREE from 'three'
import { useUi } from '@/store/ui'
import type { Values } from '@/types'

export type V3 = [number, number, number]
export type SceneProps = { v: Values }

/** Stage time. Stops when the learner presses pause, so every exhibit pauses together. */
export const StageTime = createContext<{ t: number }>({ t: 0 })
export const useTick = (fn: (t: number, dt: number) => void) => {
  const clock = useContext(StageTime)
  const last = useRef(clock.t)
  useFrame(() => { const dt = clock.t - last.current; last.current = clock.t; fn(clock.t, dt) })
}

export interface Item { x: number; y: number; z: number; s: number; sx: number; sy: number; sz: number; rx: number; ry: number; rz: number; c: THREE.Color }
type Shape = 'ball' | 'box' | 'cyl' | 'cone' | 'ring' | 'gem' | 'tet'
const GEO: Record<Shape, () => THREE.BufferGeometry> = {
  ball: () => new THREE.IcosahedronGeometry(1, 2),
  box: () => new THREE.BoxGeometry(1, 1, 1),
  cyl: () => new THREE.CylinderGeometry(1, 1, 1, 16),
  cone: () => new THREE.ConeGeometry(1, 1, 14),
  ring: () => new THREE.TorusGeometry(1, 0.12, 8, 28),
  gem: () => new THREE.OctahedronGeometry(1),
  tet: () => new THREE.TetrahedronGeometry(1),
}

/** Many objects in one draw call. `f` fills in item i of n at stage time t. */
export function Swarm({ n, f, shape = 'ball', glow, rough = 0.45, metal: m = 0.05, opacity = 1 }: {
  n: number; f: (o: Item, i: number, t: number) => void; shape?: Shape; glow?: boolean; rough?: number; metal?: number; opacity?: number
}) {
  const ref = useRef<THREE.InstancedMesh>(null!), metal = useMetal(m)
  const geo = useMemo(() => GEO[shape](), [shape])
  const o = useMemo(() => ({ c: new THREE.Color() }) as Item, [])
  const d = useMemo(() => new THREE.Object3D(), [])
  useLayoutEffect(() => () => geo.dispose(), [geo])
  const fill = (t: number) => {
    const m = ref.current
    if (!m) return
    for (let i = 0; i < n; i++) {
      o.x = o.y = o.z = o.rx = o.ry = o.rz = 0; o.s = o.sx = o.sy = o.sz = 1
      f(o, i, t)
      d.position.set(o.x, o.y, o.z); d.rotation.set(o.rx, o.ry, o.rz)
      d.scale.set(o.s * o.sx, o.s * o.sy, o.s * o.sz); d.updateMatrix()
      m.setMatrixAt(i, d.matrix); m.setColorAt(i, o.c)
    }
    m.instanceMatrix.needsUpdate = true
    if (m.instanceColor) m.instanceColor.needsUpdate = true
  }
  const clock = useContext(StageTime)
  useLayoutEffect(() => { fill(clock.t); if (ref.current) (ref.current.material as THREE.Material).needsUpdate = true }, [n])
  useTick(fill)
  return (
    <instancedMesh key={n} ref={ref} args={[geo, undefined, n]} frustumCulled={false}>
      {glow ? <meshBasicMaterial toneMapped={false} transparent={opacity < 1} opacity={opacity} depthWrite={opacity === 1} />
        : <meshStandardMaterial roughness={rough} metalness={metal} transparent={opacity < 1} opacity={opacity} depthWrite={opacity === 1} />}
    </instancedMesh>
  )
}

interface MatProps { c?: string; glow?: number; o?: number; rough?: number; metal?: number; wire?: boolean; side?: THREE.Side }
/** Metals need reflections. Light mode has none, so they become plain surfaces there. */
const useMetal = (m: number) => useUi(s => (s.quality === 'low' ? m * 0.25 : m))
export function Mat({ c = '#9fb4dd', glow = 0, o = 1, rough = 0.42, metal: m = 0.08, wire, side }: MatProps) {
  const metal = useMetal(m)
  return <meshStandardMaterial key={o < 1 ? 'a' : 'b'} color={c} emissive={c} emissiveIntensity={glow} roughness={rough} metalness={metal} transparent={o < 1} opacity={o} depthWrite={o >= 0.95} wireframe={wire} side={side} />
}
type Prim = MatProps & { p?: V3; r?: V3; children?: ReactNode } & Pick<ThreeElements['mesh'], 'onClick'>
export const Ball = ({ p, r, s = 1, seg = 32, onClick, ...m }: Prim & { s?: number | V3; seg?: number }) =>
  <mesh position={p} rotation={r} scale={s} onClick={onClick}><sphereGeometry args={[1, seg, seg / 2]} /><Mat {...m} /></mesh>
export const Box = ({ p, r, s = [1, 1, 1], onClick, ...m }: Prim & { s?: V3 }) =>
  <mesh position={p} rotation={r} scale={s} onClick={onClick}><boxGeometry /><Mat {...m} /></mesh>
export const Cyl = ({ p, r, a = 1, b = a, h = 1, seg = 32, open, onClick, ...m }: Prim & { a?: number; b?: number; h?: number; seg?: number; open?: boolean }) =>
  <mesh position={p} rotation={r} onClick={onClick}><cylinderGeometry args={[a, b, h, seg, 1, open]} /><Mat {...m} /></mesh>
export const Torus = ({ p, r, a = 1, b = 0.1, arc = Math.PI * 2, ...m }: Prim & { a?: number; b?: number; arc?: number }) =>
  <mesh position={p} rotation={r}><torusGeometry args={[a, b, 14, 72, arc]} /><Mat {...m} /></mesh>

/** Straight or curved tube through points. */
export function Tube({ pts, a = 0.05, closed, seg = 64, ...m }: MatProps & { pts: V3[]; a?: number; closed?: boolean; seg?: number }) {
  const key = pts.flat().map(x => x.toFixed(3)).join()
  const geo = useMemo(() => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)), closed), seg, a, 10, closed), [key, a, closed, seg])
  useLayoutEffect(() => () => geo.dispose(), [geo])
  return <mesh geometry={geo}><Mat {...m} /></mesh>
}
export const Wire = ({ pts, c = '#8fa3d0', w = 1.5, o = 1, dash }: { pts: V3[]; c?: string; w?: number; o?: number; dash?: boolean }) =>
  pts.length > 1 ? <Line points={pts} color={c} lineWidth={w} transparent={o < 1} opacity={o} dashed={dash} dashSize={0.12} gapSize={0.08} /> : null

/** Arrow whose length can represent a quantity. */
export function Arrow({ from, to, c = '#ffffff', a = 0.05, glow = 0.4 }: { from: V3; to: V3; c?: string; a?: number; glow?: number }) {
  const f = new THREE.Vector3(...from), d = new THREE.Vector3(...to).sub(f), len = d.length()
  if (len < 0.02) return null
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize())
  const head = Math.min(a * 5, len * 0.5)
  return (
    <group position={f} quaternion={q}>
      <mesh position={[0, (len - head) / 2, 0]}><cylinderGeometry args={[a, a, Math.max(0.001, len - head), 10]} /><Mat c={c} glow={glow} /></mesh>
      <mesh position={[0, len - head / 2, 0]}><coneGeometry args={[a * 2.4, head, 14]} /><Mat c={c} glow={glow} /></mesh>
    </group>
  )
}
/** Small plain text label attached to a point. */
export const Tag = ({ p, children }: { p: V3; children: ReactNode }) =>
  <Html position={p} center zIndexRange={[5, 0]} style={{ pointerEvents: 'none' }}><span className="tag">{children}</span></Html>

/** Group whose transform is driven each frame. */
export function Move({ f, children }: { f: (g: THREE.Group, t: number, dt: number) => void; children: ReactNode }) {
  const g = useRef<THREE.Group>(null!)
  useTick((t, dt) => g.current && f(g.current, t, dt))
  return <group ref={g}>{children}</group>
}

/** Surface y = f(x, z, t) over a square, coloured by height. */
export function Sheet({ f, size = 6, seg = 48, lo, hi, wire, live = true, o = 1, range = 1 }: {
  f: (x: number, z: number, t: number) => number; size?: number; seg?: number; lo: string; hi: string; wire?: boolean; live?: boolean; o?: number; range?: number
}) {
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(size, size, seg, seg).rotateX(-Math.PI / 2)
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3), 3))
    return g
  }, [size, seg])
  useLayoutEffect(() => () => geo.dispose(), [geo])
  const [A, B, C] = useMemo(() => [new THREE.Color(lo), new THREE.Color(hi), new THREE.Color()], [lo, hi])
  const draw = (t: number) => {
    const p = geo.attributes.position, c = geo.attributes.color
    for (let i = 0; i < p.count; i++) {
      const y = f(p.getX(i), p.getZ(i), t)
      p.setY(i, y)
      C.lerpColors(A, B, Math.min(1, Math.max(0, y / (2 * range) + 0.5)))
      c.setXYZ(i, C.r, C.g, C.b)
    }
    p.needsUpdate = c.needsUpdate = true
    if (!wire) geo.computeVertexNormals()
  }
  const clock = useContext(StageTime)
  useLayoutEffect(() => draw(clock.t))
  useTick(t => live && draw(t))
  return (
    <mesh geometry={geo}>
      {wire ? <meshBasicMaterial vertexColors wireframe transparent opacity={o} /> : <meshStandardMaterial vertexColors roughness={0.6} side={THREE.DoubleSide} transparent={o < 1} opacity={o} />}
    </mesh>
  )
}

/** DOM attached to a 3D point. A fixed container matters: by default it changes while the canvas starts up, and React then empties the first label. */
export function Html(p: ComponentProps<typeof DreiHtml>) { const gl = useThree(s => s.gl), portal = useMemo(() => ({ current: gl.domElement.parentNode as HTMLElement }), [gl]); return <DreiHtml portal={portal} {...p} /> }

/** Drops to light graphics when frames stay slow, unless the person chose a quality themselves. */
export function AutoQuality() {
  const m = useRef({ slow: 0, n: 0 })
  useFrame((_, dt) => {
    const u = useUi.getState(), q = m.current; if (u.quality === 'low' || u.qualityLocked || document.hidden) return
    if (++q.n < 30) return // ignore loading and shader compilation
    q.slow = Math.max(0, q.slow + (dt > 1 / 26 ? Math.min(dt, 0.25) : -dt * 1.5))
    if (q.slow > 2.5) u.set({ quality: 'low' })
  })
  return null
}

export const TAU = Math.PI * 2
export const frac = (x: number) => x - Math.floor(x)
/** Repeatable pseudo-random number in [0, 1) for an index, for stable particle layouts. */
export const rnd = (i: number, k = 0) => frac(Math.sin(i * 127.1 + k * 311.7) * 43758.5453)
export const mix = (a: number, b: number, t: number) => a + (b - a) * t
export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x))
/** Point at fraction u along a polyline with evenly weighted segments. */
export function along(path: V3[], u: number): V3 {
  const k = clamp(u, 0, 0.9999) * (path.length - 1), i = Math.floor(k), f = k - i
  return [0, 1, 2].map(j => mix(path[i][j], path[i + 1][j], f)) as V3
}
export const circle = (r: number, n = 64, y = 0): V3[] => Array.from({ length: n + 1 }, (_, i) => [Math.cos((i / n) * TAU) * r, y, Math.sin((i / n) * TAU) * r])
