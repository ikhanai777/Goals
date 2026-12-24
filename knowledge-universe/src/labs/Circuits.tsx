import { useEffect, useMemo, useRef, useState } from 'react'
import { LED, solveCircuit, type Part, type PartKind } from '@/sim/circuit'
import { Ball, Box, Cyl, Swarm, Torus, frac, type V3 } from '@/three/kit'
import { sig } from '@/engine/experiment'
import { Segments, Slider } from '@/ui/controls'
import { LabShell, Note, type LabProps } from './Shell'

const COLS = 5, ROWS = 3, NODES = COLS * ROWS, G = 1.45, NAME: Record<PartKind, string> = { wire: 'Wire', battery: 'Battery', resistor: 'Resistor', led: 'LED', switch: 'Switch' }
const SLOTS = [...Array(NODES).keys()].flatMap(i => { const c = i % COLS, r = Math.floor(i / COLS); return [...(c < COLS - 1 ? [[i, i + 1]] : []), ...(r < ROWS - 1 ? [[i, i + COLS]] : [])] as [number, number][] }), key = (a: number, b: number) => `${Math.min(a, b)}-${Math.max(a, b)}`
type Board = Record<string, Part & { dead?: boolean }>
const XY = (n: number): [number, number] => [n % COLS, Math.floor(n / COLS)], P3 = (n: number): V3 => [(n % COLS - (COLS - 1) / 2) * G, 0, (Math.floor(n / COLS) - (ROWS - 1) / 2) * G]
const mk = (xs: [PartKind, number, number, number?, boolean?][]): Board => Object.fromEntries(xs.map(([kind, a, b, value, closed]) => [key(a, b), { kind, a, b, value, closed }]))
const START = mk([['battery', 5, 10, 9], ['wire', 0, 5], ['wire', 0, 1], ['led', 2, 3], ['wire', 3, 4], ['wire', 4, 9], ['wire', 9, 14], ['wire', 13, 14], ['wire', 12, 13], ['wire', 11, 12], ['wire', 10, 11]])
const PRESETS: [string, Board][] = [['Almost done', START], ['Short circuit', mk([['battery', 5, 10, 9], ['wire', 5, 6], ['wire', 6, 11], ['wire', 10, 11]])], ['Voltage divider', mk([['battery', 0, 5, 9], ['resistor', 0, 1, 330], ['resistor', 1, 6, 330], ['wire', 5, 6]])], ['Empty board', {}]]

function Item({ p, i, dead, sel }: { p: Part; i: number; dead?: boolean; sel: boolean }) {
  const A = P3(p.a), B = P3(p.b), m: V3 = [(A[0] + B[0]) / 2, 0.16, (A[2] + B[2]) / 2], ry = -Math.atan2(B[2] - A[2], B[0] - A[0]), glow = Math.min(3.5, (Math.max(0, i) / 0.02) * 2.6)
  return (
    <group position={m} rotation={[0, ry, 0]}>
      {p.kind !== 'switch' && <Cyl r={[0, 0, Math.PI / 2]} a={0.035} h={G} c={sel ? '#ffffff' : '#c9d3ec'} metal={0.8} rough={0.3} />}
      {p.kind === 'battery' && <><Cyl r={[0, 0, Math.PI / 2]} a={0.2} h={0.86} c="#2f3b66" /><Cyl p={[-0.33, 0, 0]} r={[0, 0, Math.PI / 2]} a={0.206} h={0.24} c="#e0a24a" metal={0.6} /><Cyl p={[-0.48, 0, 0]} r={[0, 0, Math.PI / 2]} a={0.08} h={0.1} c="#e9edf9" metal={0.9} /></>}
      {p.kind === 'resistor' && <><Cyl r={[0, 0, Math.PI / 2]} a={0.125} h={0.62} c="#dcc39a" rough={0.7} />{['#a8542e', '#3b2f2a', '#c96a2c'].map((c, k) => <Cyl key={k} p={[-0.16 + k * 0.13, 0, 0]} r={[0, 0, Math.PI / 2]} a={0.13} h={0.05} c={c} />)}</>}
      {p.kind === 'led' && <><Cyl p={[0, 0.02, 0]} a={0.17} h={0.1} c={dead ? '#3a3a44' : '#ff9a90'} /><Ball p={[0, 0.16, 0]} s={0.155} c={dead ? '#33323c' : '#ff8f84'} glow={dead ? 0 : glow} o={0.92} />{glow > 0.1 && !dead && <pointLight position={[0, 0.5, 0]} intensity={glow * 0.9} color="#ff9a90" distance={3} />}<mesh position={[0.3, 0, 0]} rotation={[0, 0, -Math.PI / 2]}><coneGeometry args={[0.09, 0.16, 12]} /><meshStandardMaterial color="#e9edf9" /></mesh></>}
      {p.kind === 'switch' && <><Box s={[0.9, 0.06, 0.26]} p={[0, -0.08, 0]} c="#33406b" />{[-0.36, 0.36].map(x => <Ball key={x} p={[x, 0, 0]} s={0.07} c="#e9edf9" metal={0.9} />)}<group position={[-0.36, 0, 0]} rotation={[0, 0, p.closed ? 0 : 0.6]}><Box p={[0.36, 0.03, 0]} s={[0.78, 0.045, 0.08]} c="#ffcf8f" metal={0.6} /></group>{[-0.54, 0.54].map(x => <Cyl key={x} p={[x, 0, 0]} r={[0, 0, Math.PI / 2]} a={0.035} h={0.37} c="#c9d3ec" metal={0.8} />)}</>}
      {sel && <Torus r={[Math.PI / 2, 0, 0]} p={[0, -0.12, 0]} a={0.55} b={0.018} c="#ffffff" glow={0.6} />}
    </group>
  )
}
/** Schematic of the same board. Every position is a button, so the lab works from the keyboard and with screen readers. */
function Schematic({ board, sel, cur, onSlot }: { board: Board; sel: string | null; cur: Record<string, number>; onSlot: (k: string) => void }) {
  const U = 88, O = 34, at = (n: number) => { const [c, r] = XY(n); return [O + c * U, O + r * U] }
  return (
    <svg viewBox={`0 0 ${O * 2 + U * (COLS - 1)} ${O * 2 + U * (ROWS - 1)}`} className="w-full rounded-xl bg-[rgba(6,10,24,.5)]" role="group" aria-label="Circuit diagram">
      {SLOTS.map(([a, b]) => { const k = key(a, b), p = board[k], [x1, y1] = at(p?.a ?? a), [x2, y2] = at(p?.b ?? b), mx = (x1 + x2) / 2, my = (y1 + y2) / 2, ang = (Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI, lit = p?.kind === 'led' && cur[k] > LED.lit && !p.dead, [ca, ra] = XY(a), [cb, rb] = XY(b)
        const name = `${p ? NAME[p.kind] + (p.kind === 'switch' ? (p.closed ? ', closed' : ', open') : p.dead ? ', burnt out' : lit ? ', lit' : '') : 'Empty gap'}, between row ${ra + 1} column ${ca + 1} and row ${rb + 1} column ${cb + 1}`
        return <g key={k} role="button" tabIndex={0} aria-label={name} data-slot={k} className="group cursor-pointer outline-none" onClick={() => onSlot(k)} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onSlot(k) } }}>
          <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="transparent" strokeWidth={34} /><line x1={x1} y1={y1} x2={x2} y2={y2} stroke={sel === k ? '#fff' : p ? '#c3cce4' : 'rgba(170,190,240,.25)'} strokeWidth={p ? 2.5 : 1.5} strokeDasharray={p ? undefined : '3 6'} className="group-hover:stroke-white group-focus-visible:stroke-white" />
          <g transform={`translate(${mx} ${my}) rotate(${ang})`}>{p?.kind === 'battery' && <><rect x={-6} y={-16} width={12} height={32} fill="#0b1226" /><line x1={-6} y1={-15} x2={-6} y2={15} stroke="#fff" strokeWidth={2.5} /><line x1={6} y1={-8} x2={6} y2={8} stroke="#fff" strokeWidth={4} /><text x={-16} y={-8} fill="#ffcf8f" fontSize={15}>+</text></>}
            {p?.kind === 'resistor' && <rect x={-19} y={-8} width={38} height={16} fill="#0b1226" stroke="#fff" strokeWidth={2} />}{p?.kind === 'led' && <><circle r={17} fill={lit ? '#ff9a90' : '#0b1226'} stroke={p.dead ? '#ffa9a0' : 'none'} /><path d="M-9 -9 L9 0 L-9 9Z" fill={lit ? '#0b1226' : '#fff'} /><line x1={9} y1={-10} x2={9} y2={10} stroke={lit ? '#0b1226' : '#fff'} strokeWidth={2.5} />{p.dead && <path d="M-13 -13L13 13M13 -13L-13 13" stroke="#ffa9a0" strokeWidth={3} />}</>}
            {p?.kind === 'switch' && <><rect x={-18} y={-16} width={36} height={24} fill="#0b1226" /><line x1={-18} y1={0} x2={p.closed ? 18 : 13} y2={p.closed ? 0 : -14} stroke="#ffcf8f" strokeWidth={3} /><circle cx={-18} r={3.5} fill="#fff" /><circle cx={18} r={3.5} fill="#fff" /></>}</g>
          {!p && <circle cx={mx} cy={my} r={6} fill="rgba(170,190,240,.18)" className="group-hover:fill-white group-focus-visible:fill-white" />}
        </g> })}
      {Array.from({ length: NODES }, (_, n) => <circle key={n} cx={at(n)[0]} cy={at(n)[1]} r={4.5} fill="#8fa3d0" pointerEvents="none" />)}
    </svg>
  )
}
export default function Circuits(props: LabProps) {
  const [board, setBoard] = useState<Board>(START), [tool, setTool] = useState<PartKind>('resistor'), [sel, setSel] = useState<string | null>(null), [built, setBuilt] = useState(false), [note, setNote] = useState(''), wasLit = useRef<Set<string>>(new Set()), [switched, setSwitched] = useState(false)
  const keys = Object.keys(board), live = keys.filter(k => !board[k].dead), r = useMemo(() => solveCircuit(live.map(k => board[k]), NODES), [board]), cur = Object.fromEntries(live.map((k, i) => [k, r.i[i]])) as Record<string, number>
  const lit = live.filter(k => board[k].kind === 'led' && cur[k] > LED.lit && cur[k] <= LED.max), burnt = live.filter((_, i) => r.burnt[i])
  // An LED above its limit burns out for good and then acts as a gap.
  useEffect(() => { if (!burnt.length) return; const t = setTimeout(() => { setBoard(b => { const c = { ...b }; for (const k of burnt) if (c[k]) c[k] = { ...c[k], dead: true }; return c }); setNote('An LED burnt out: more than 30 mA. Remove it, then add resistance before trying a new one.') }, 700); return () => clearTimeout(t) }, [burnt.join()])
  useEffect(() => { const sw = keys.filter(k => board[k].kind === 'switch'); if (!sw.length) { wasLit.current.clear(); return } if (sw.some(k => board[k].closed) && lit.length) wasLit.current = new Set(lit); else if (sw.some(k => !board[k].closed) && [...wasLit.current].some(k => board[k] && !board[k].dead && Math.abs(cur[k] ?? 1) < LED.lit)) setSwitched(true) }, [board])
  const edit = (k: string, x: Partial<Part>) => setBoard(b => ({ ...b, [k]: { ...b[k], ...x } }))
  const slot = (k: string) => {
    const [a, b] = k.split('-').map(Number)
    if (board[k]) { if (board[k].kind === 'switch') edit(k, { closed: !board[k].closed }); setSel(k); return }
    setNote(''); setBuilt(true); setBoard({ ...board, [k]: { kind: tool, a, b, value: tool === 'battery' ? 9 : tool === 'resistor' ? 470 : undefined, closed: tool === 'switch' ? false : undefined } }); setSel(tool === 'wire' ? null : k)
  }
  const load = (b: Board) => { setBoard(b); setSel(null); setBuilt(false); setNote(''); wasLit.current.clear() }, s = sel ? board[sel] : null, si = sel ? cur[sel] ?? 0 : 0, flow = live.map((k, i) => ({ p: board[k], i: r.i[i] })).filter(x => Math.abs(x.i) > 1e-5), bat = live.filter(k => board[k].kind === 'battery'), total = bat.reduce((m, k) => Math.max(m, Math.abs(cur[k])), 0), phase = useRef<number[]>([]), last = useRef(0)
  return (
    <LabShell {...props} distance={8.8} elevate={1.1} onReset={() => { load(START); setTool('resistor'); setSwitched(false) }} tests={{ light: built && !burnt.length && live.some(k => board[k].kind === 'led' && cur[k] >= 0.005 && cur[k] <= 0.0201), two: built && !burnt.length && lit.length >= 2, switch: built && switched }}
      overlay={r.short ? <Note>Short circuit: {sig(total, 2)} A with nothing to limit it. A real battery would overheat. Add resistance.</Note> : note ? <Note>{note}</Note> : null}
      scene={<group position={[0, -0.2, 0]}><Box p={[0, -0.14, 0]} s={[G * COLS, 0.14, G * ROWS + 0.4]} c="#16224a" rough={0.8} />
        {Array.from({ length: NODES }, (_, n) => <Cyl key={n} p={[P3(n)[0], 0.05, P3(n)[2]]} a={0.085} h={0.26} c="#b9c6e8" metal={0.9} rough={0.25} />)}
        {SLOTS.map(([a, b]) => { const k = key(a, b), A = P3(a), B = P3(b), h = a + 1 === b; return <group key={k}><mesh position={[(A[0] + B[0]) / 2, 0.12, (A[2] + B[2]) / 2]} onClick={e => { e.stopPropagation(); if (e.delta < 6) slot(k) }} onPointerOver={() => { document.body.style.cursor = 'pointer' }} onPointerOut={() => { document.body.style.cursor = '' }}><boxGeometry args={h ? [G * 0.78, 0.5, 0.5] : [0.5, 0.5, G * 0.78]} /><meshBasicMaterial transparent opacity={0} depthWrite={false} /></mesh>{!board[k] && <Ball p={[(A[0] + B[0]) / 2, -0.03, (A[2] + B[2]) / 2]} s={[0.07, 0.03, 0.07]} c="#5b6ea8" />}</group> })}
        {keys.map(k => <Item key={k} p={board[k]} i={cur[k] ?? 0} dead={board[k].dead} sel={sel === k} />)}
        {!!flow.length && <Swarm key={flow.length} n={flow.length * 3} glow f={(o, j, t) => { if (j === 0) { const dt = Math.max(0, Math.min(0.1, t - last.current)); last.current = t; flow.forEach((x, q) => { phase.current[q] = frac((phase.current[q] ?? 0) + Math.sign(x.i) * dt * Math.min(1.6, 0.25 + Math.abs(x.i) * 28)) }) } const x = flow[Math.floor(j / 3)], u = frac(phase.current[Math.floor(j / 3)] + (j % 3) / 3), A = P3(x.p.kind === 'battery' ? x.p.b : x.p.a), B = P3(x.p.kind === 'battery' ? x.p.a : x.p.b); o.x = A[0] + (B[0] - A[0]) * u; o.z = A[2] + (B[2] - A[2]) * u; o.y = 0.24; o.s = 0.042; o.c.set('#ffe9a8') }} />}</group>}
      now={[{ label: 'Current from the battery', value: total * 1000, unit: 'mA', digits: 3 }, { label: 'Power', value: r.power * 1000, unit: 'mW', digits: 3 }, { label: 'LEDs lit', value: String(lit.length) }]}>
      <Segments wrap label="Part to place" value={tool} onChange={setTool} options={(Object.keys(NAME) as PartKind[]).map(k => [k, NAME[k]] as const)} />
      <Schematic board={board} sel={sel} cur={cur} onSlot={slot} />
      <p className="text-soft" role="status">{!bat.length ? 'There is no battery on the board, so nothing drives a current.' : total < 1e-5 ? 'No current flows. Look for a gap in the loop, an open switch or an LED that points the wrong way.' : lit.length ? `${lit.length === 1 ? 'One LED is' : `${lit.length} LEDs are`} lit. Moving dots show the direction of conventional current, from + to −.` : 'Current is flowing. Moving dots show its direction, from + to −.'}</p>
      {s && sel ? <div className="card space-y-3"><p className="font-semibold">{NAME[s.kind]}{s.dead ? ', burnt out' : ''}</p>
        {s.kind === 'battery' && <Slider label="Voltage" value={s.value!} min={1.5} max={12} step={0.5} unit="V" onChange={value => edit(sel, { value })} />}{s.kind === 'resistor' && <Slider label="Resistance" value={s.value!} min={10} max={2000} step={10} unit="Ω" digits={4} onChange={value => edit(sel, { value })} />}
        <p className="num text-[.95rem] text-soft">{s.kind === 'resistor' ? `V = I × R: ${sig(Math.abs(si * s.value!), 3)} V = ${sig(Math.abs(si) * 1000, 3)} mA × ${s.value} Ω` : `Current ${sig(Math.abs(si) * 1000, 3)} mA`}</p>
        <div className="flex flex-wrap gap-2">{s.kind === 'switch' && <button className="btn btn-sm" onClick={() => edit(sel, { closed: !s.closed })}>{s.closed ? 'Open the switch' : 'Close the switch'}</button>}{(s.kind === 'battery' || s.kind === 'led') && <button className="btn btn-sm" onClick={() => edit(sel, { a: s.b, b: s.a })}>Turn around</button>}<button className="btn btn-sm" onClick={() => { const c = { ...board }; delete c[sel]; setBoard(c); setSel(null); setNote(''); setBuilt(true) }}>Remove</button></div></div> : <p className="text-sm text-muted">Pick a part, then tap a gap on the board or in the diagram.</p>}
      <div><p className="mb-2 text-soft">Load a board</p><div className="flex flex-wrap gap-2">{PRESETS.map(([n, b]) => <button key={n} className="btn btn-sm" onClick={() => load(b)}>{n}</button>)}</div></div>
    </LabShell>
  )
}
