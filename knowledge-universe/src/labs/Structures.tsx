import { useMemo, useRef, useState } from 'react'
import { MATERIALS, analyse, type Design } from '@/sim/truss'
import { Arrow, Box, Swarm, Tag, useTick, type V3 } from '@/three/kit'
import { Segments, Slider } from '@/ui/controls'
import { LabShell, Note, type LabProps } from './Shell'

const DEF: Design = { span: 20, height: 3, panels: 6, mat: 0, size: 80, load: 200, removed: [] }, PULL = '#6fb7ff', PUSH = '#ffa262'
const kn = (n: number) => `${Math.round(Math.abs(n) / 1000)} kN ${Math.abs(n) < 500 ? '' : n > 0 ? 'pulling' : 'pushing'}`
function Bridge({ d, r, onToggle }: { d: Design; r: ReturnType<typeof analyse>; onToggle: (id: string) => void }) {
  const s = 6.6 / d.span, y0 = Math.max(-1.6, (-d.height * s) / 2 - 0.2), W = 0.75, fail = !r.holds, live = r.members.filter(m => !d.removed.includes(m.id)), pos = useRef<number[][]>([]), t = useMemo(() => Math.max(0.05, Math.min(0.26, (d.size / 1000) * s * 1.7)), [d.size, s])
  const amp = r.stable ? Math.min(60, (0.35 / s / Math.max(1e-6, r.sag / 1000)) * Math.min(1, r.worstUse)) : 0
  const goal = (i: number): number[] => { const [x, y] = r.nodes[i], u = x / d.span; if (fail) { const mid = 1 - Math.abs(2 * u - 1); return [x * s - 3.3 + (0.5 - u) * mid * 0.7, y0 + y * s - mid * 1.9 - (i > d.panels ? mid * d.height * s * 0.45 : 0)] } return [(x + r.disp[i][0] * amp) * s - 3.3, y0 + (y + r.disp[i][1] * amp) * s] }
  if (pos.current.length !== r.nodes.length) pos.current = r.nodes.map(([x, y]) => [x * s - 3.3, y0 + y * s])
  useTick((_, dt) => { const k = 1 - Math.exp(-dt * (fail ? 2.2 : 7)); pos.current.forEach((p, i) => { const g = goal(i); p[0] += (g[0] - p[0]) * k; p[1] += (g[1] - p[1]) * k }) })
  return (
    <>
      <Swarm key={live.length + '-' + d.panels} n={live.length * 2} shape="box" metal={d.mat < 2 ? 0.55 : 0} rough={d.mat < 2 ? 0.35 : 0.85} f={(o, j) => {
        const m = live[j % live.length], z = j < live.length ? W : -W, a = pos.current[m.a], b = pos.current[m.b], u = r.stable ? r.use[m.id] : 0, broke = fail && r.stable && m.id === r.worst
        o.x = (a[0] + b[0]) / 2 + (broke ? 0.1 : 0); o.y = (a[1] + b[1]) / 2; o.z = z; o.rz = Math.atan2(b[1] - a[1], b[0] - a[0]) + (broke ? 0.25 : 0); o.sx = Math.hypot(b[0] - a[0], b[1] - a[1]) * (broke ? 0.7 : 1); o.sy = o.sz = t
        o.c.set(MATERIALS[d.mat].color); if (r.stable) o.c.lerp(C[r.forces[m.id] >= 0 ? 0 : 1], Math.min(1, 0.15 + u)); if (broke) o.c.copy(C[2])
      }} />
      <Swarm key={'x' + d.panels} n={r.nodes.length} shape="cyl" metal={0.8} f={(o, i) => { const p = pos.current[i]; o.x = p[0]; o.y = p[1]; o.rx = Math.PI / 2; o.sx = o.sz = t * 0.35; o.sy = W * 2 + t; o.c.set('#dfe6f7') }} />
      <Swarm key={'k' + d.panels} n={d.panels} shape="box" rough={0.9} f={(o, i) => { const a = pos.current[i], b = pos.current[i + 1]; o.x = (a[0] + b[0]) / 2; o.y = (a[1] + b[1]) / 2 + t * 0.6; o.rz = Math.atan2(b[1] - a[1], b[0] - a[0]); o.sx = Math.hypot(b[0] - a[0], b[1] - a[1]); o.sy = 0.05; o.sz = W * 1.8; o.c.set('#4a5680') }} />
      {[-1, 1].map(k => <Box key={k} p={[k * 3.62, y0 - 1, 0]} s={[0.9, 1.9, 2.4]} c="#4d5a86" rough={0.95} />)}<Box p={[0, y0 - 2.05, 0]} s={[8.4, 0.2, 3]} c="#1b3152" rough={0.4} />
      {!fail && d.load > 0 && r.nodes.slice(1, d.panels).map(([x], i) => <Arrow key={i} from={[x * s - 3.3, y0 - 0.12, W + 0.15]} to={[x * s - 3.3, y0 - 0.35 - (d.load / 1000) * 1.1, W + 0.15] as V3} c="#ffffff" a={0.028} />)}
      {r.members.map(m => { const [x1, y1] = r.nodes[m.a], [x2, y2] = r.nodes[m.b]; return <mesh key={m.id} position={[((x1 + x2) / 2) * s - 3.3, y0 + ((y1 + y2) / 2) * s, 0]} rotation={[0, 0, Math.atan2(y2 - y1, x2 - x1)]} onClick={e => { e.stopPropagation(); if (e.delta < 6) onToggle(m.id) }} onPointerOver={() => { document.body.style.cursor = 'pointer' }} onPointerOut={() => { document.body.style.cursor = '' }}><boxGeometry args={[Math.hypot(x2 - x1, y2 - y1) * s * 0.8, 0.26, W * 2]} /><meshBasicMaterial transparent opacity={d.removed.includes(m.id) ? 0.06 : 0} depthWrite={false} color="#fff" /></mesh> })}
      <Tag p={[0, y0 - 1.6, 1.6]}>{d.span} m</Tag>
    </>
  )
}
import { Color } from 'three'
const C = [new Color(PULL), new Color(PUSH), new Color('#ff6a5c')]
export default function Structures(props: LabProps) {
  const [d, setD] = useState(DEF), r = useMemo(() => analyse(d), [d]), whole = useMemo(() => analyse({ ...d, removed: [] }).holds, [d]), set = (x: Partial<Design>) => setD({ ...d, ...x }), toggle = (id: string) => setD(q => ({ ...q, removed: q.removed.includes(id) ? q.removed.filter(x => x !== id) : [...q.removed, id] })), M = MATERIALS[d.mat]
  const k = 400 / d.span, top = d.height * k + 26
  return (
    <LabShell {...props} distance={9.8} elevate={0.24} onReset={() => setD(DEF)} scene={<Bridge key={`${d.panels}-${d.span}-${d.height}`} d={d} r={r} onToggle={toggle} />}
      tests={{ hold: r.holds && d.load >= 400 && d.span >= 24, light: r.holds && d.load >= 300 && d.span >= 24 && r.mass < 1800, fail: whole && d.removed.length === 1 && !r.holds }}
      overlay={!r.stable ? <Note>Without that member the frame is no longer made of triangles, so it folds.</Note> : !r.holds ? <Note>Collapse: a member {r.mode === 'buckling' ? 'bowed out sideways under compression (buckling)' : r.mode === 'tension' ? 'tore under tension' : 'was crushed'}. It needed {(r.worstUse * 100).toFixed(0)}% of its strength.</Note> : null}
      now={[{ label: 'State', value: r.holds ? 'standing' : 'collapsed' }, { label: 'Most stressed member', value: r.stable ? r.worstUse * 100 : 'unstable', unit: r.stable ? '% of limit' : '', digits: 3 }, { label: 'How it would fail', value: r.mode === 'mechanism' ? 'folding' : r.mode }, { label: 'Sag in the middle', value: r.holds ? r.sag : 'collapsed', unit: r.holds ? 'mm' : '', digits: 2 }, { label: 'Mass of the truss', value: Math.round(r.mass).toLocaleString('en-US'), unit: 'kg' }, { label: 'Carbon footprint (rough)', value: Math.round(r.co2).toLocaleString('en-US'), unit: 'kg CO₂' }]}>
      <figure><svg viewBox={`-14 -14 428 ${top + 14}`} className="w-full rounded-xl bg-[rgba(6,10,24,.5)]" role="group" aria-label="Side view. Select a member to remove or restore it.">{r.members.map(m => { const [x1, y1] = r.nodes[m.a], [x2, y2] = r.nodes[m.b], off = d.removed.includes(m.id), f = r.forces[m.id] ?? 0, q = [x1 * k, top - 14 - y1 * k, x2 * k, top - 14 - y2 * k], kind = { bottom: 'Lower chord', top: 'Upper chord', post: 'Post', brace: 'Diagonal' }[m.kind]
        return <g key={m.id} role="button" tabIndex={0} aria-pressed={!off} data-member={m.id} aria-label={`${kind} ${m.id}${off ? ', removed' : r.stable ? `, ${kn(f)}, ${Math.round((r.use[m.id] ?? 0) * 100)}% of limit` : ''}`} className="group cursor-pointer outline-none" onClick={() => toggle(m.id)} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(m.id) } }}><title>{off ? 'Removed. Select to restore.' : r.stable ? `${kind}: ${kn(f)}` : kind}</title><line x1={q[0]} y1={q[1]} x2={q[2]} y2={q[3]} stroke="transparent" strokeWidth={20} /><line x1={q[0]} y1={q[1]} x2={q[2]} y2={q[3]} strokeLinecap="round" stroke={off ? 'rgba(170,190,240,.35)' : !r.stable ? '#a3adc9' : f >= 0 ? PULL : PUSH} strokeDasharray={off ? '3 7' : undefined} strokeWidth={off ? 2 : 2 + Math.min(1, r.use[m.id] ?? 0) * 6} className="group-hover:stroke-white group-focus-visible:stroke-white" /></g> })}</svg>
        <figcaption className="mt-2 flex flex-wrap gap-x-4 text-sm text-soft"><span><span className="mr-1.5 inline-block h-1 w-5 rounded align-middle" style={{ background: PULL }} />Tension (pulling)</span><span><span className="mr-1.5 inline-block h-1 w-5 rounded align-middle" style={{ background: PUSH }} />Compression (pushing)</span><span className="text-muted">Thicker lines are closer to their limit.</span></figcaption></figure>
      {!!d.removed.length && <button className="btn btn-sm" onClick={() => set({ removed: [] })}>Restore {d.removed.length === 1 ? 'the member' : 'all members'}</button>}
      <Slider label="Load on the bridge" value={d.load} min={0} max={1000} step={20} unit="kN" onChange={load => set({ load })} /><p className="-mt-2 text-sm text-muted">About {Math.round(d.load / 15)} cars.</p>
      <Segments wrap label="Material" value={String(d.mat)} onChange={v => set({ mat: +v })} options={MATERIALS.map((m, i) => [String(i), m.n] as const)} />
      <Slider label="Thickness of members" value={d.size} min={40} max={300} step={10} unit="mm" onChange={size => set({ size })} /><Slider label="Span" value={d.span} min={8} max={40} step={2} unit="m" onChange={span => set({ span, removed: [] })} /><Slider label="Height" value={d.height} min={1} max={8} step={0.5} unit="m" onChange={height => set({ height, removed: [] })} />
      <Segments label="Panels" value={String(d.panels)} onChange={v => set({ panels: +v, removed: [] })} options={[['4', '4 panels'], ['6', '6 panels'], ['8', '8 panels']]} />
      <p className="text-sm text-muted">{M.n}: strength {M.t / 1e6} MPa in tension and {M.c / 1e6} MPa in compression, {M.rho.toLocaleString('en-US')} kg per m³. The sag in the 3D view is enlarged.</p>
    </LabShell>
  )
}
