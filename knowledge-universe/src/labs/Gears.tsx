import { useMemo, useRef, useState } from 'react'
import { gearTrain, type Layout } from '@/sim/gears'
import { Ball, Cyl, Move, TAU, Tag, Wire, circle, type V3 } from '@/three/kit'
import { Gear, gearAngles, pitchRadius } from '@/visuals/models'
import { Segments, Slider } from '@/ui/controls'
import { LabShell, type LabProps } from './Shell'

const DEF = { layout: 'pair' as Layout, t: [12, 24, 14, 30], rpm: 20, torque: 5, open: 0 }, COL = ['#e0a27c', '#9fb4dd', '#f4d58a', '#7fe3d4']
function Train({ layout, t, rpm, open }: Omit<typeof DEF, 'torque'>) {
  const th = useRef(0), R = t.map(pitchRadius), n = layout === 'pair' ? 2 : layout === 'idler' ? 3 : 4, teeth = t.slice(0, n)
  const { pos, scale } = useMemo(() => {
    const x = [0, R[0] + R[1]]; if (layout === 'idler') x.push(x[1] + R[1] + R[2]); if (layout === 'compound') x.push(x[1], x[1] + R[2] + R[3])
    const lo = Math.min(...x.map((a, i) => a - R[i])), hi = Math.max(...x.map((a, i) => a + R[i])), k = Math.min(6.4 / (hi - lo), 3.6 / (2 * Math.max(...R.slice(0, n))))
    return { pos: x.map(a => a - (lo + hi) / 2), scale: Math.min(1.5, k) }
  }, [layout, t.join()])
  // Gears one and two mesh in the front plane. In a compound train, three and four mesh behind them.
  const z = (i: number) => (layout === 'compound' ? (i < 2 ? 0.25 + open * (i ? 0.6 : 1.1) : -0.25 - open * (i === 2 ? 0.6 : 1.1)) : (i % 2 ? -1 : 1) * open * 0.7)
  const angles = () => { if (layout !== 'compound') return gearAngles(teeth, th.current); const [a, b] = gearAngles(teeth.slice(0, 2), th.current), [, d] = gearAngles(teeth.slice(2), b); return [a, b, b, d] }
  const out = n - 1, { speeds } = gearTrain(layout, t, rpm, 1), rm = Math.max(...R.slice(0, n)) + 0.3
  return (
    <group scale={scale}>
      <Move f={(_, __, dt) => { th.current -= (dt * rpm * TAU) / 60 }}>{null}</Move>
      {teeth.map((q, i) => <group key={i} position={[pos[i], 0, z(i)]}>
        <Move f={g => { g.rotation.z = angles()[i] }}><Gear teeth={q} color={COL[i]} /><Ball p={[R[i] * 0.78, 0, 0.17]} s={0.07} c="#fff" glow={0.7} /></Move>
      </group>)}
      {(layout === 'compound' ? [0, 1, 3] : teeth.map((_, i) => i)).map(i => <Cyl key={i} p={[pos[i], 0, layout === 'compound' ? 0 : z(i)]} r={[Math.PI / 2, 0, 0]} a={0.1} h={layout === 'compound' ? 1.4 + open * 2.2 : 0.9} c="#cfd8ee" metal={0.9} rough={0.25} />)}
      {[0, out].map(i => <group key={'a' + i} position={[pos[i], 0, z(i) + 0.3]}><Wire pts={circle(R[i] + 0.2, 64).slice(4, 20).map(([x, , y]) => [x, y, 0] as V3)} c="#fff" w={2} /><Arrowhead a={speeds[i] > 0 ? (4 / 64) * TAU : (19 / 64) * TAU} r={R[i] + 0.2} cw={speeds[i] > 0} /></group>)}
      <Tag p={[pos[0], -rm, 0]}>Input</Tag><Tag p={[pos[out], -rm, 0]}>Output</Tag>
    </group>
  )
}
const Arrowhead = ({ a, r, cw }: { a: number; r: number; cw: boolean }) => <mesh position={[Math.cos(a) * r, Math.sin(a) * r, 0]} rotation={[0, 0, a + (cw ? Math.PI : 0)]}><coneGeometry args={[0.09, 0.24, 12]} /><meshBasicMaterial color="#fff" /></mesh>

export default function Gears(props: LabProps) {
  const [p, setP] = useState(DEF), g = gearTrain(p.layout, p.t, p.rpm, p.torque), n = p.layout === 'pair' ? 2 : p.layout === 'idler' ? 3 : 4, tooth = (i: number) => (v: number) => setP({ ...p, t: p.t.map((x, k) => (k === i ? v : x)) })
  const names = p.layout === 'compound' ? ['Gear 1 (input)', 'Gear 2', 'Gear 3 (same shaft as 2)', 'Gear 4 (output)'] : p.layout === 'idler' ? ['Input gear', 'Idler gear', 'Output gear'] : ['Input gear', 'Output gear']
  return (
    <LabShell {...props} distance={8.4} elevate={0.22} onReset={() => setP(DEF)} scene={<Train {...p} />}
      tests={{ four: Math.abs(g.ratio - 4) < 0.04, same: g.same && g.torque > p.torque, ten: g.torque >= p.torque * 10 }}
      now={[{ label: 'Gear ratio', value: `${g.ratio >= 0.995 ? g.ratio.toFixed(2) : g.ratio.toFixed(3)} : 1` }, { label: 'Output speed', value: Math.abs(g.out), unit: 'rpm', digits: 3 }, { label: 'Output direction', value: g.same ? 'same as input' : 'reversed' }, { label: 'Output torque', value: g.torque, unit: 'N·m', digits: 3 }, { label: 'Mechanical advantage', value: g.torque / p.torque, unit: '×', digits: 3 }, { label: 'Power in', value: g.power, unit: 'W', digits: 3 }, { label: 'Power out', value: g.powerOut, unit: 'W', digits: 3 }]}>
      <Segments label="Arrangement" value={p.layout} onChange={layout => setP({ ...p, layout })} options={[['pair', 'Pair'], ['idler', 'With idler'], ['compound', 'Compound']]} />
      {names.slice(0, n).map((x, i) => <Slider key={x} label={x} value={p.t[i]} min={8} max={60} step={1} unit="teeth" onChange={tooth(i)} />)}
      <Slider label="Input speed" value={p.rpm} min={2} max={90} step={1} unit="rpm" onChange={rpm => setP({ ...p, rpm })} /><Slider label="Input torque" value={p.torque} min={1} max={50} step={1} unit="N·m" onChange={torque => setP({ ...p, torque })} /><Slider label="Take it apart" value={p.open} min={0} max={1} step={0.05} show={v => (v ? `${Math.round(v * 100)}%` : 'assembled')} onChange={open => setP({ ...p, open })} />
    </LabShell>
  )
}
