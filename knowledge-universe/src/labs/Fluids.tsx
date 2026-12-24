import { useEffect, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import { Flow, inside, regime, type Shape } from '@/sim/lbm'
import { Mat, Swarm, rnd, useTick } from '@/three/kit'
import { useUi } from '@/store/ui'
import { Segments, Slider } from '@/ui/controls'
import { LabShell, useThrottle, type LabProps } from './Shell'

const W = 120, H = 48, K = 7.4 / W, DEF = { u: 0.08, visc: 0.45, d: 10, shape: 'cylinder' as Shape, view: 'swirl' as 'swirl' | 'speed' }, X = (x: number) => (x - W / 2) * K, Y = (y: number) => (y - H / 2) * K
/** Slider position to lattice viscosity, never below what the solver resolves. */
const nuOf = (p: typeof DEF) => Math.max((p.u * p.d) / 280, 0.004 * 50 ** p.visc)
function Field({ flow, view }: { flow: React.RefObject<Flow>; view: 'swirl' | 'speed' }) {
  const tex = useMemo(() => { const t = new THREE.DataTexture(new Uint8Array(W * H * 4), W, H); t.magFilter = t.minFilter = THREE.LinearFilter; t.colorSpace = THREE.SRGBColorSpace; return t }, []), px = tex.image.data as Uint8Array
  useEffect(() => () => tex.dispose(), [tex])
  const paint = () => {
    const f = flow.current, u0 = f.u0
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x; let r = 9, g = 15, b = 36
      if (view === 'speed') { const s = Math.min(1, Math.hypot(f.ux[i], f.uy[i]) / (1.7 * u0)); r = 9 + 200 * s ** 2; g = 15 + 190 * s; b = 36 + 190 * Math.sqrt(s) }
      else if (x > 0 && y > 0 && x < W - 1 && y < H - 1) { const c = ((f.uy[i + 1] - f.uy[i - 1] - f.ux[i + W] + f.ux[i - W]) * f.d) / u0 / 3.2, s = Math.min(1, Math.abs(c)); if (c > 0) { r += 225 * s; g += 125 * s; b += 40 * s } else { r += 50 * s; g += 145 * s; b += 205 * s } }
      px.set([r, g, b, 255], i * 4)
    }
    tex.needsUpdate = true
  }
  useTick(() => paint())
  return <mesh><planeGeometry args={[W * K, H * K]} /><meshBasicMaterial map={tex} toneMapped={false} /></mesh>
}
function Body({ shape, d }: { shape: Shape; d: number }) {
  const geo = useMemo(() => { // outline traced from the same test that the simulation uses
    const s = new THREE.Shape(), r = Array.from({ length: 96 }, (_, k) => { const a = (k / 96) * Math.PI * 2; let q = 0; while (q < d * 3 && inside(shape, Math.cos(a) * q, Math.sin(a) * q, d)) q += 0.1; return [Math.cos(a) * q, Math.sin(a) * q] }); r.forEach(([x, y], i) => (i ? s.lineTo(x * K, y * K) : s.moveTo(x * K, y * K))); s.closePath(); return new THREE.ExtrudeGeometry(s, { depth: 0.35, bevelSize: 0.015, bevelThickness: 0.015, bevelSegments: 2 })
  }, [shape, d])
  useEffect(() => () => geo.dispose(), [geo])
  return <mesh geometry={geo} position={[X(Math.round(W * 0.24)), Y((H - 1) / 2), 0]}><Mat c="#e9edf9" rough={0.3} metal={0.3} /></mesh>
}
export default function Fluids(props: LabProps) {
  const low = useUi(s => s.quality === 'low'), n = low ? 420 : 900, [p, setP] = useState(DEF), flow = useRef<Flow>(null!), [live, push] = useThrottle<{ re: number; cd: number; swing: number; turns: number; steps: number }>(300), hist = useRef<number[]>([]), cd = useRef(0), pos = useMemo(() => Array.from({ length: n }, (_, i) => [rnd(i) * W, rnd(i, 1) * H, rnd(i, 2) * 5]), [n]), cost = useRef(4)
  if (!flow.current) flow.current = new Flow(W, H, p.u, nuOf(p), p.shape, p.d)
  useEffect(() => { const f = flow.current; f.u0 = p.u; f.nu = nuOf(p); hist.current = [] }, [p.u, p.visc, p.d])
  useEffect(() => { const f = flow.current; f.setShape(p.shape, p.d); f.reset(); hist.current = [] }, [p.shape, p.d])
  const Run = () => {
    useTick((_, dt) => {
      if (!dt) return
      const f = flow.current, t0 = performance.now(), want = Math.max(1, Math.min(7, Math.floor(9 / cost.current)))
      for (let i = 0; i < want; i++) { f.step(); if (f.steps % 5 === 0) { hist.current.push(f.lift); if (hist.current.length > 500) hist.current.shift() } cd.current += (f.drag - cd.current) * 0.02 }
      cost.current += ((performance.now() - t0) / want - cost.current) * 0.1
      if (f.broken || !Number.isFinite(f.drag)) { f.reset(); cd.current = 0; hist.current = [] }
      for (const q of pos) { const [ux, uy] = f.at(q[0], q[1]); q[0] += ux * want; q[1] += uy * want; q[2] += dt; if (q[0] > W - 2 || q[1] < 1 || q[1] > H - 2 || q[2] > 9 || Math.hypot(ux, uy) < f.u0 * 0.004) { q[0] = q[2] > 9 ? rnd(q[1] * 7 + q[0]) * W : 1; q[1] = 2 + rnd(q[0] + q[1] * 3 + q[2]) * (H - 4); q[2] = 0 } }
      push(() => { const h = hist.current.slice(-300), mid = h.reduce((a, b) => a + b, 0) / (h.length || 1); let turns = 0; for (let i = 1; i < h.length; i++) if (h[i] > mid !== h[i - 1] > mid) turns++; return { re: f.re, cd: cd.current, swing: h.length > 60 ? Math.max(...h) - Math.min(...h) : 0, turns, steps: hist.current.length * 5 } })
    })
    return null
  }
  const runRef = useRef(Run); runRef.current = Run
  const Loop = useMemo(() => () => runRef.current(), []), re = (p.u * p.d) / nuOf(p), set = (x: Partial<typeof DEF>) => setP({ ...p, ...x })
  return (
    <LabShell {...props} distance={8.8} elevate={0.16} onReset={() => { setP(DEF); flow.current.reset(); cd.current = 0; hist.current = [] }}
      tests={{ calm: re < 20 && !!live && Math.abs(live.re - re) < 0.5 && live.steps > 250, street: re > 47 && !!live && live.steps > 1200 && live.turns >= 4 && live.swing > 0.25, sleek: p.shape === 'streamlined' && !!live && live.steps > 1500 && live.swing < 0.2 && live.cd > 0.2 && live.cd < 1.8 }}
      scene={<><Loop /><Field flow={flow} view={p.view} /><Body shape={p.shape} d={p.d} /><Swarm key={n} n={n} glow opacity={0.85} f={(o, i) => { const q = pos[i]; o.x = X(q[0]); o.y = Y(q[1]); o.z = 0.06; o.s = 0.014; o.c.set('#e9f2ff') }} /></>}
      now={[{ label: 'Reynolds number', value: re, digits: 3 }, { label: 'Drag coefficient', value: live && live.steps > 600 ? live.cd : 'settling', digits: 3 }, { label: 'Wake', value: !live || live.steps < 1200 ? 'settling' : live.turns >= 4 && live.swing > 0.25 ? 'swinging' : 'steady' }]}>
      <p className="text-soft" role="status">{regime(re)}.</p>
      <Segments label="Shape" wrap value={p.shape} onChange={shape => set({ shape })} options={[['cylinder', 'Cylinder'], ['square', 'Square'], ['streamlined', 'Streamlined'], ['plate', 'Plate']]} />
      <Slider label="Flow speed" value={p.u} min={0.02} max={0.12} step={0.005} show={v => `${Math.round((v / 0.12) * 100)}%`} onChange={u => set({ u })} /><Slider label="Viscosity (thin to thick)" value={p.visc} min={0} max={1} step={0.02} show={v => (v < 0.2 ? 'thin, like water' : v < 0.45 ? 'like light oil' : v < 0.75 ? 'like syrup' : 'thick, like honey')} onChange={visc => set({ visc })} /><Slider label="Size of the body" value={p.d} min={6} max={14} step={1} show={v => `${Math.round((v / 14) * 100)}%`} onChange={d => set({ d })} />
      <Segments label="Colour shows" value={p.view} onChange={view => set({ view })} options={[['swirl', 'Rotation'], ['speed', 'Speed']]} /><p className="text-sm text-muted">{p.view === 'swirl' ? 'Orange turns anticlockwise, blue clockwise.' : 'Brighter is faster.'} The viscosity names are only a feeling for the scale: the Reynolds number decides the pattern.</p>
    </LabShell>
  )
}
