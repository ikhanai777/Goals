import { useState } from 'react'
import { FIRM, advance, bestPrice, newFirm, type Firm } from '@/sim/business'
import { Ball, Box, Cyl, Swarm, Tag, frac, rnd } from '@/three/kit'
import { Chart } from '@/ui/Chart'
import { Slider } from '@/ui/controls'
import { LabShell, Note, type LabProps } from './Shell'

const DEF = { price: 20, make: 250, ads: 1000 }, $ = (v: number) => (v < 0 ? '−$' : '$') + Math.abs(Math.round(v)).toLocaleString('en-US')
/** A shop whose shelves, visitors and coins are drawn from the current month's figures. */
function Shop({ f }: { f: Firm }) {
  const m = f.months.at(-1), stock = Math.min(60, Math.round(f.stock / 15)), come = m ? Math.min(26, Math.round(m.demand / 30)) : 0, buy = m && m.demand ? m.sold / m.demand : 0, coins = Math.min(90, Math.max(0, Math.round(f.cash / 500)))
  return (
    <group position={[0, -0.9, 0]}>
      <Cyl p={[0, -0.12, 0]} a={3.7} h={0.2} c="#1a2547" rough={0.9} seg={64} />
      <Box p={[-0.2, 1, -1.5]} s={[3.8, 2.1, 0.12]} c="#33406b" /><Box p={[-2.05, 1, -0.7]} s={[0.12, 2.1, 1.7]} c="#2b365d" /><Box p={[1.65, 1, -0.7]} s={[0.12, 2.1, 1.7]} c="#2b365d" />
      {Array.from({ length: 7 }, (_, i) => <Box key={i} p={[-1.85 + i * 0.55, 2.12, 0.35]} r={[0.5, 0, 0]} s={[0.55, 0.05, 1.05]} c={i % 2 ? '#fff3da' : '#e0b04a'} />)}
      <Box p={[-0.2, 0.36, 0.35]} s={[2.7, 0.72, 0.5]} c="#c98f58" rough={0.8} /><Box p={[-0.2, 0.74, 0.35]} s={[2.85, 0.06, 0.62]} c="#f0dcc0" />
      <Swarm key={stock} n={Math.max(1, stock)} shape="box" rough={0.8} f={(o, i) => { o.x = -1.75 + (i % 12) * 0.27; o.y = 0.13 + Math.floor(i / 12) * 0.26; o.z = -1.2; o.s = stock ? 0.23 : 0; o.c.set(i % 5 ? '#e4b778' : '#f3d5a0') }} />
      <Swarm key={'c' + coins} n={Math.max(1, coins)} shape="cyl" metal={0.9} rough={0.25} f={(o, i) => { const k = i % 9; o.x = 2.35 + (k % 3) * 0.3; o.z = 0.3 + Math.floor(k / 3) * 0.3; o.y = 0.02 + Math.floor(i / 9) * 0.075; o.sx = o.sz = 0.13; o.sy = 0.06; o.s = coins ? 1 : 0; o.c.set('#f4d06a') }} />
      {[0, 1].map(part => <Swarm key={part + '-' + come} n={Math.max(1, come)} shape={part ? 'ball' : 'cone'} f={(o, i, t) => { const u = frac(t * 0.07 + rnd(i)), ok = rnd(i, 3) < buy, x = (rnd(i, 1) - 0.5) * 2.4, near = Math.min(1, u * 2.4), away = Math.max(0, u - 0.6) * 2.5; o.x = -0.2 + x + (ok ? 1 : -1) * away * 1.9; o.z = 3.3 - near * 2.2 + away * 1.6; o.y = part ? 0.68 : 0.28; o.s = come ? (part ? 0.12 : 1) : 0; if (!part) { o.sx = o.sz = 0.17; o.sy = 0.6 } o.c.set(u > 0.6 ? (ok ? '#a5e3a0' : '#ffa9a0') : '#c9d6f5') }} />)}
      <Tag p={[2.65, -0.35, 1.1]}>Cash {$(f.cash)}</Tag><Tag p={[-0.9, 1.6, -1.35]}>Stock {f.stock}</Tag><Ball p={[1.65, 2.25, -0.7]} s={0.08} c={f.bankrupt ? '#ff7a6c' : '#a5e3a0'} glow={1} />
    </group>
  )
}
function story(f: Firm) {
  const m = f.months.at(-1); if (!m) return 'Nobody knows your product yet. Choose a plan and run the first month.'
  if (f.bankrupt) return `You ran out of cash in month ${m.m}${m.profit > 0 ? ', although that month was profitable on paper' : ''}. The company closes.`
  const prev = f.months.at(-2)?.cash ?? FIRM.start
  if (m.lost > m.demand * 0.08) return `You turned away ${m.lost} buyers because the shelves were empty. Some will not come back.`
  if (m.stock > m.sold * 0.9) return `${m.stock} units are left over. That is ${$(m.stock * FIRM.unitCost)} of your cash sitting on a shelf.`
  if (m.profit > 0 && m.cash < prev) return `A profit of ${$(m.profit)}, yet cash fell by ${$(prev - m.cash)}: you paid for goods now, and customers pay ${$(f.owed)} next month.`
  if (m.profit < 0) return `A loss of ${$(-m.profit)}. ${m.revenue - m.sold * FIRM.unitCost < FIRM.fixed ? 'Sales did not cover the fixed costs.' : 'Advertising cost more than the extra sales brought in.'}`
  return `A sound month: ${$(m.profit)} profit, and customers still owe you ${$(f.owed)}.`
}
export default function Business(props: LabProps) {
  const [d, setD] = useState(DEF), [f, setF] = useState(newFirm), m = f.months.at(-1), over = f.months.length >= 12 || f.bankrupt, total = f.months.reduce((s, x) => s + x.profit, 0)
  const next = (n: number) => setF(x => { for (let i = 0; i < n && x.months.length < 12 && !x.bankrupt; i++) x = advance(x, d); return x })
  let sum = 0
  return (
    <LabShell {...props} distance={9.2} elevate={0.42} onReset={() => { setD(DEF); setF(newFirm()) }} scene={<Shop f={f} />}
      tests={{ year: f.months.length >= 12 && !f.bankrupt, profit: f.months.length >= 12 && !f.bankrupt && total > 8000, gap: f.months.some((x, i) => x.profit > 0 && x.cash < (f.months[i - 1]?.cash ?? FIRM.start)) }}
      overlay={over ? <Note>{f.bankrupt ? 'Out of cash. Start again with a different plan.' : `Year complete with ${$(total)} total ${total < 0 ? 'loss' : 'profit'} and ${$(f.cash)} in cash.`}</Note> : null}
      now={m ? [{ label: 'Wanted to buy', value: String(m.demand) }, { label: 'Sold', value: String(m.sold) }, { label: 'Revenue', value: $(m.revenue) }, { label: 'Profit this month', value: $(m.profit) }, { label: 'Profit so far', value: $(total) }, { label: 'Cash in the bank', value: $(m.cash) }, { label: 'People who know you', value: m.awareness * 100, unit: '%', digits: 2 }] : undefined}
      below={f.months.length > 1 ? <Chart xLabel="Month" yLabel="Dollars" series={[{ name: 'Cash', points: [[0, FIRM.start], ...f.months.map(x => [x.m, x.cash] as [number, number])] }, { name: 'Profit so far', points: [[0, 0], ...f.months.map(x => [x.m, (sum += x.profit)] as [number, number])] }]} /> : null}>
      <p className="rounded-xl bg-[rgba(170,190,240,.08)] p-3.5" role="status">{story(f)}</p>
      <Slider label="Price" value={d.price} min={14} max={60} step={1} show={v => `$${v}`} onChange={price => setD({ ...d, price })} /><Slider label="Units to make" value={d.make} min={0} max={1000} step={10} onChange={make => setD({ ...d, make })} /><Slider label="Advertising" value={d.ads} min={0} max={6000} step={100} show={$} onChange={ads => setD({ ...d, ads })} />
      <p className="text-sm text-muted">Making a unit costs ${FIRM.unitCost}. Rent and wages cost {$(FIRM.fixed)} a month. This plan spends {$(d.make * FIRM.unitCost + d.ads + FIRM.fixed)}.</p>
      <div className="flex flex-wrap gap-2">{over ? <button className="btn btn-main" onClick={() => setF(newFirm())}>Start a new company</button> : <><button className="btn btn-main" onClick={() => next(1)}>Run month {f.months.length + 1}</button><button className="btn" onClick={() => next(3)}>Run three months</button></>}</div>
      {over && <p className="text-soft">For this product, the price with the highest profit per month is about {$(bestPrice())}, if production matches demand.</p>}
    </LabShell>
  )
}
