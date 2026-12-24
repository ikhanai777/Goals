import { useMemo, useRef, useState } from 'react'
import { rng } from '@/engine/rng'
import { SCENARIOS, chanceBelow, expected, live, type Option } from '@/sim/decisions'
import { Ball, Box, Swarm, Tag, Tube, along, clamp, frac, rnd, useTick, type V3 } from '@/three/kit'
import { Verdict } from '@/ui/controls'
import { LabShell, type LabProps } from './Shell'

const num = (v: number, unit: string) => (unit === '$' ? (v < 0 ? '−$' : '$') + Math.abs(Math.round(v)).toLocaleString('en-US') : unit === 'thousand $' ? (v < 0 ? '−$' : '$') + Math.abs(v).toFixed(Number.isInteger(v) ? 0 : 1) + 'k' : `${Math.round(v * 10) / 10} ${unit}`)
interface Bin { v: number; p: number; name: string }
/** Few outcomes stay separate; many are grouped into ranges. */
function binsOf(o: Option, unit: string): Bin[] {
  if (o.outcomes.length <= 4) return o.outcomes.map(([p, v]) => ({ v, p, name: num(v, unit) }))
  const cut = [-Infinity, 0, 1000, 2000, Infinity], n = ['a loss', '$0 to $1,000', '$1,000 to $2,000', 'over $2,000']
  return n.map((name, i) => { const xs = o.outcomes.filter(([, v]) => v >= cut[i] && v < cut[i + 1]), p = xs.reduce((s, x) => s + x[0], 0); return { name, p, v: xs.reduce((s, x) => s + x[0] * x[1], 0) / (p || 1) } })
}
const place = (b: Bin[], v: number) => (b.length === 4 && b[0].name === 'a loss' ? (v < 0 ? 0 : v < 1000 ? 1 : v < 2000 ? 2 : 3) : b.findIndex(x => x.v === v))
const COL = ['#3d8fd1', '#d07a3c', '#2fa58f']
function Futures({ sc, chosen, counts, runAt, hot }: { sc: (typeof SCENARIOS)[number]; chosen: number | null; counts: (number[] | undefined)[]; runAt: React.RefObject<number[]>; hot: number | null }) {
  const clock = useRef(0), n = sc.options.length; useTick(t => { clock.current = t; runAt.current.forEach((x, i) => { if (x === -1) runAt.current[i] = t }) })
  const lanes = useMemo(() => sc.options.map((o, i) => { const b = binsOf(o, sc.unit), y = 0, z = (i - (n - 1) / 2) * 1.9; return { b, z, ends: b.map((_, k): V3 => [1.75, y, z + (k - (b.length - 1) / 2) * Math.min(0.62, 1.6 / b.length)]) } }), [sc])
  return (
    <group position={[0, -0.7, 0]} rotation={[0, -0.25, 0]}>
      <Box p={[0, -0.1, 0]} s={[7.4, 0.08, n * 1.95]} c="#141f40" rough={0.9} /><Ball p={[-3, 0.3, 0]} s={0.2} c="#fff" glow={0.5} /><Tag p={[-3, 0.75, 0]}>You decide here</Tag>
      {lanes.map((l, i) => <group key={i}>
        <Tube a={chosen === i || hot === i ? 0.05 : 0.025} seg={30} c={COL[i]} glow={chosen === i || hot === i ? 0.7 : 0.1} pts={[[-3, 0.3, 0], [-1.7, 0.2, l.z * 0.8], [-0.6, 0.12, l.z]]} />
        {l.ends.map((e, k) => <group key={k}><Tube a={0.012 + l.b[k].p * 0.05} seg={16} c={COL[i]} o={0.8} pts={[[-0.6, 0.12, l.z], [0.5, 0.08, (l.z + e[2]) / 2], e]} /><Box p={[e[0] + 0.25, 0, e[2]]} s={[0.42, 0.06, 0.42]} c={l.b[k].v < 0 ? '#7a4a4a' : '#3a5a55'} /><Tag p={[2.75, 0.02, e[2]]}>{l.b[k].name}</Tag></group>)}
        {counts[i] && <Swarm key={`c${i}`} n={l.b.length} shape="box" f={(o, k, t) => { const g = clamp((t - Math.max(0, runAt.current[i])) / 2.6), tot = counts[i]!.reduce((a, b) => a + b, 0), h = (counts[i]![k] / tot) * 2.3 * g; o.x = l.ends[k][0] + 0.25; o.z = l.ends[k][2]; o.sx = o.sz = 0.34; o.sy = Math.max(0.001, h); o.y = 0.03 + h / 2; o.c.set(COL[i]) }} />}
        {counts[i] && <Swarm key={`f${i}`} n={70} glow f={(o, j, t) => { const s = t - Math.max(0, runAt.current[i]), u = frac(s * 0.55 + rnd(j)), done = s > 3.2; let q = rnd(j, 1), k = 0; while (k < l.b.length - 1 && q > l.b[k].p) q -= l.b[k++].p; [o.x, o.y, o.z] = along([[-3, 0.3, 0], [-1.7, 0.2, l.z * 0.8], [-0.6, 0.15, l.z], [0.5, 0.14, (l.z + l.ends[k][2]) / 2], l.ends[k]], u); o.s = done ? 0 : 0.05; o.c.set('#fff3da') }} />}
      </group>)}
    </group>
  )
}
export default function Decisions(props: LabProps) {
  const [at, setAt] = useState(0), sc = SCENARIOS[at], [picked, setPicked] = useState<Record<string, number>>({}), [fate, setFate] = useState<Record<string, number>>({}), [named, setNamed] = useState<Record<string, string>>({}), [counts, setCounts] = useState<Record<string, (number[] | undefined)[]>>({}), [hot, setHot] = useState<number | null>(null), runAt = useRef<number[]>([]), r = useMemo(() => rng((Date.now() % 1e9) | 0), [])
  const mine = picked[sc.id], c = counts[sc.id] ?? [], name = named[sc.id], answers = useMemo(() => [sc.bias.name, ...sc.decoys].sort(), [sc])
  const choose = (i: number) => { setPicked({ ...picked, [sc.id]: i }); setFate({ ...fate, [sc.id]: live(sc.options[i], r) }) }
  const thousand = (i: number) => { const b = binsOf(sc.options[i], sc.unit), k = Array(b.length).fill(0); for (let j = 0; j < 1000; j++) k[place(b, live(sc.options[i], r))]++; runAt.current[i] = -1; const n = [...c]; n[i] = k; setCounts({ ...counts, [sc.id]: n }) }
  const goTo = (i: number) => { setAt(i); runAt.current = []; setHot(null) }
  return (
    <LabShell {...props} distance={8.4} elevate={0.5} onReset={() => { setPicked({}); setFate({}); setNamed({}); setCounts({}); goTo(0) }} scene={<Futures key={sc.id} sc={sc} chosen={mine ?? null} counts={c} runAt={runAt} hot={hot} />}
      tests={{ all: Object.keys(picked).length === 5, spot: SCENARIOS.filter(s => named[s.id] === s.bias.name).length >= 4, thousand: SCENARIOS.some(s => s.options.every((_, i) => counts[s.id]?.[i])) }}>
      <nav aria-label="Scenarios" className="flex gap-1.5">{SCENARIOS.map((s, i) => <button key={s.id} aria-label={`Scenario ${i + 1}: ${s.title}${picked[s.id] !== undefined ? ', decided' : ''}`} aria-current={i === at} onClick={() => goTo(i)} className={`num min-h-11 flex-1 rounded-lg border ${i === at ? 'border-(--accent)' : 'border-line'} ${picked[s.id] !== undefined ? 'text-good' : ''}`}>{picked[s.id] !== undefined ? '✓' : i + 1}</button>)}</nav>
      <div><h3 className="text-[1.3rem]">{sc.title}</h3><p className="mt-1.5">{sc.story}</p></div>
      <div className="space-y-2"><p className="font-semibold">{sc.ask}</p>{sc.options.map((o, i) => <button key={o.name} disabled={mine !== undefined} onPointerEnter={() => setHot(i)} onPointerLeave={() => setHot(null)} onFocus={() => setHot(i)} onBlur={() => setHot(null)} onClick={() => choose(i)} className={`flex min-h-12 w-full items-center gap-3 rounded-xl border px-4 py-2.5 text-left ${mine === i ? 'border-(--accent) bg-[rgba(170,190,240,.1)]' : 'border-line hover:border-[rgba(170,190,240,.45)]'} disabled:opacity-90`}><span className="size-3 flex-none rounded-full" style={{ background: COL[i] }} />{o.name}</button>)}</div>
      {mine !== undefined && <>
        <div className="card space-y-2" role="status"><p><span className="font-semibold">What happened this time: </span>{num(fate[sc.id], sc.unit)}.</p><p className="text-soft">{sc.options[mine].after}</p></div>
        <section><h3 className="mb-2 text-lg">Now live it a thousand times</h3><table className="w-full text-left"><thead className="text-sm text-muted"><tr><th className="font-normal">Option</th><th className="text-right font-normal">On average</th>{sc.options.some(o => chanceBelow(o, 0) > 0) && <th className="text-right font-normal">Chance of a loss</th>}</tr></thead><tbody>{sc.options.map((o, i) => <tr key={o.name} className="border-t border-line"><td className="py-2 pr-2">{c[i] ? <span className="flex items-center gap-2"><span className="size-3 flex-none rounded-full" style={{ background: COL[i] }} />{o.name}</span> : <button className="btn btn-sm text-left!" onClick={() => thousand(i)}>Run: {o.name}</button>}</td><td className="num text-right">{c[i] ? num(expected(o), sc.unit) : ''}</td>{sc.options.some(q => chanceBelow(q, 0) > 0) && <td className="num text-right">{c[i] ? `${(chanceBelow(o, 0) * 100).toFixed(0)}%` : ''}</td>}</tr>)}</tbody></table>{c.some(Boolean) && <p className="mt-2 text-sm text-muted">The columns show your 1,000 simulated futures. Averages and chances are exact.</p>}</section>
        <section><h3 className="mb-2 text-lg">Which bias is pulling at people here?</h3><div className="flex flex-wrap gap-2">{answers.map(a => <button key={a} disabled={!!name} onClick={() => setNamed({ ...named, [sc.id]: a })} className={`btn btn-sm ${name && a === sc.bias.name ? 'border-good!' : name === a ? 'border-bad!' : ''}`}>{a}</button>)}</div>{name && <div className="mt-3 space-y-3"><Verdict ok={name === sc.bias.name}>{sc.bias.name}: {sc.bias.what}</Verdict><p><span className="font-semibold">A way to counter it: </span>{sc.bias.counter}</p><p className="text-sm text-muted">{sc.note}</p><div className="flex gap-2">{name !== sc.bias.name && <button className="btn btn-sm" onClick={() => { const x = { ...named }; delete x[sc.id]; setNamed(x) }}>Try again</button>}{at < 4 && <button className="btn btn-main" onClick={() => goTo(at + 1)}>Next scenario</button>}</div></div>}</section></>}
    </LabShell>
  )
}
