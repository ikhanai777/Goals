import { useRef, useState } from 'react'
import { evaluate, forward, makeData, makeNet, neuron, train, type Dataset, type Net } from '@/sim/nn'
import { Ball, Sheet, Swarm, Tag, Wire, useTick } from '@/three/kit'
import { Chart } from '@/ui/Chart'
import { Segments, Slider } from '@/ui/controls'
import { Icon } from '@/ui/Icon'
import { LabShell, useThrottle, type LabProps } from './Shell'

const S = 2.6, LO = '#c96a2c', HI = '#3d8fd1'
const lift = (p: number) => (p - 0.5) * 1.5
/** The network, drawn from its actual weights. */
function Diagram({ net, single }: { net: Net; single?: [number, number, number] }) {
  const h = single ? 0 : net.h, H = Math.max(120, h * 26 + 16), y = (i: number, n: number) => (H * (i + 1)) / (n + 1), line = (k: string, a: number[], b: number[], w: number) => <line key={k} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke={w >= 0 ? HI : LO} strokeWidth={Math.min(7, 0.4 + Math.abs(w) * 1.3)} opacity={0.75} />
  return (
    <svg viewBox={`0 0 400 ${H}`} className="w-full" role="img" aria-label="Diagram of the network. Line width shows the size of each weight.">
      {single ? <>{line('a', [50, y(0, 2)], [320, H / 2], single[0] * 2)}{line('b', [50, y(1, 2)], [320, H / 2], single[1] * 2)}</> : Array.from({ length: h }, (_, i) => [line(`x${i}`, [50, y(0, 2)], [190, y(i, h)], net.w[2 * i]), line(`y${i}`, [50, y(1, 2)], [190, y(i, h)], net.w[2 * i + 1]), line(`v${i}`, [190, y(i, h)], [320, H / 2], net.v[i])])}
      {['x', 'y'].map((n, i) => <g key={n}><circle cx={50} cy={y(i, 2)} r={15} fill="#121b36" stroke="#c3cce4" /><text x={50} y={y(i, 2) + 5} textAnchor="middle" fill="#e9edf9" fontSize="15">{n}</text></g>)}
      {Array.from({ length: h }, (_, i) => <circle key={i} cx={190} cy={y(i, h)} r={9} fill="#121b36" stroke="#7fe3d4" />)}<circle cx={320} cy={H / 2} r={16} fill="#121b36" stroke="#c3cce4" /><text x={344} y={H / 2 + 5} fill="#c3cce4" fontSize="15">output</text>
    </svg>
  )
}
export default function NeuralNet(props: LabProps) {
  const [mode, setMode] = useState<'hand' | 'train' | 'infer'>('hand'), [w, setW] = useState({ w1: -0.6, w2: 0.8, b: 0.3 }), [set, setSet] = useState<Dataset>('circle'), [hidden, setHidden] = useState(4), [lr, setLr] = useState(0.8), [play, setPlay] = useState(false), [seed, setSeed] = useState(1), [probe, setProbe] = useState({ x: 0.3, y: 0.3 }), [asked, setAsked] = useState<{ x: number; y: number; p: number }[]>([])
  const net = useRef(makeNet(4, 1)), steps = useRef(0), curve = useRef<[number, number][]>([]), [, refresh] = useThrottle<number>(200), data = makeData(mode === 'hand' ? 'line' : set)
  const fresh = (h = hidden, s = seed) => { net.current = makeNet(h, s); steps.current = 0; curve.current = []; setAsked([]); setPlay(false); refresh(Math.random, true) }
  const learn = (n: number) => { train(net.current, data, lr, n); steps.current += n; const l = curve.current; l.push([steps.current, evaluate(net.current, data).loss]); if (l.length > 240) curve.current = l.filter((_, i) => i % 2 === 0) }
  const hand = data.filter(d => neuron(w.w1, w.w2, w.b, d.x, d.y) > 0.5 === !!d.c).length / data.length * 100, ev = evaluate(net.current, data), f = (x: number, y: number) => (mode === 'hand' ? neuron(w.w1, w.w2, w.b, x, y) : forward(net.current, x, y).p), px = f(probe.x, probe.y)
  const Loop = () => { useTick((_, dt) => { if (play && dt && mode === 'train') { learn(6); refresh(Math.random) } }); return null }
  return (
    <LabShell {...props} distance={8.8} elevate={0.85} onReset={() => { setMode('hand'); setW({ w1: -0.6, w2: 0.8, b: 0.3 }); setSet('circle'); setHidden(4); setLr(0.8); setSeed(1); fresh(4, 1) }}
      tests={{ hand: mode === 'hand' && hand >= 95, xor: mode === 'train' && set === 'xor' && steps.current > 0 && ev.acc >= 93, infer: asked.length >= 3 }}
      scene={<><Loop key="loop" /><Sheet size={S * 2} seg={44} lo={LO} hi={HI} range={0.75} live o={0.92} f={(x, z) => lift(f(x / S, -z / S))} />
        <Swarm key={mode + set} n={data.length} f={(o, i) => { const d = data[i], p = f(d.x, d.y); o.x = d.x * S; o.z = -d.y * S; o.y = lift(p) + 0.12; o.s = 0.085; o.c.set(d.c ? '#a9d6ff' : '#ffbf8f') }} />
        <Wire pts={[[-S, -0.8, S], [S, -0.8, S]]} c="#8fa3d0" /><Wire pts={[[-S, -0.8, S], [-S, -0.8, -S]]} c="#8fa3d0" /><Tag p={[S, -0.95, S]}>x</Tag><Tag p={[-S, -0.95, -S]}>y</Tag>
        {mode === 'infer' && <><Ball p={[probe.x * S, lift(px) + 0.75, -probe.y * S]} s={0.12} c="#fff" glow={0.8} /><Wire pts={[[probe.x * S, lift(px), -probe.y * S], [probe.x * S, lift(px) + 0.75, -probe.y * S]]} c="#fff" /></>}</>}
      now={mode === 'hand' ? [{ label: 'Points sorted correctly', value: hand, unit: '%', digits: 3 }] : mode === 'train' ? [{ label: 'Training steps', value: String(steps.current) }, { label: 'Loss (error)', value: ev.loss, digits: 3 }, { label: 'Points sorted correctly', value: ev.acc, unit: '%', digits: 3 }] : undefined}
      below={mode === 'train' && curve.current.length > 1 ? <Chart xLabel="Training steps" yLabel="Loss" series={[{ name: 'Loss', points: [...curve.current] }]} /> : null}>
      <Segments label="Stage" value={mode} onChange={m => { setMode(m); setPlay(false) }} options={[['hand', 'One neuron'], ['train', 'Training'], ['infer', 'Inference']]} />
      <p className="text-soft">{mode === 'hand' ? 'You are the learning algorithm. The surface is the neuron’s output: high and blue means “blue group”. Set the weights until the slope passes between the groups.' : mode === 'train' ? 'Now the network adjusts its own weights to lower the loss. Each step nudges every weight a little downhill.' : steps.current ? 'The weights are frozen. The network now only computes answers for points it was never shown.' : 'This network has not been trained, so its answers are meaningless. Train it first, or ask anyway to see the difference.'}</p>
      <Diagram net={net.current} single={mode === 'hand' ? [w.w1, w.w2, w.b] : undefined} />
      {mode === 'hand' ? <><Slider label="Weight of x" value={w.w1} min={-2} max={2} step={0.1} onChange={w1 => setW({ ...w, w1 })} /><Slider label="Weight of y" value={w.w2} min={-2} max={2} step={0.1} onChange={w2 => setW({ ...w, w2 })} /><Slider label="Bias" value={w.b} min={-1.5} max={1.5} step={0.05} onChange={b => setW({ ...w, b })} /></>
        : mode === 'train' ? <><Segments label="Data" value={set} onChange={d => { setSet(d); fresh() }} options={[['line', 'Straight'], ['circle', 'Circle'], ['xor', 'Crossed']]} /><Slider label="Hidden neurons" value={hidden} min={1} max={8} step={1} onChange={h => { setHidden(h); fresh(h) }} /><Slider label="Learning rate" value={lr} min={0.05} max={3} step={0.05} onChange={setLr} />
          <div className="flex flex-wrap gap-2"><button className="btn btn-main" onClick={() => setPlay(!play)}><Icon n={play ? 'pause' : 'play'} s={18} />{play ? 'Pause training' : 'Train'}</button><button className="btn" onClick={() => { learn(1); refresh(Math.random, true) }}>One step</button><button className="btn" onClick={() => { const s = seed + 1; setSeed(s); fresh(hidden, s) }}>New random weights</button></div></>
          : <><Slider label="Probe x" value={probe.x} min={-1} max={1} step={0.05} onChange={x => setProbe({ ...probe, x })} /><Slider label="Probe y" value={probe.y} min={-1} max={1} step={0.05} onChange={y => setProbe({ ...probe, y })} /><button className="btn btn-main" onClick={() => setAsked(a => (a.some(q => q.x === probe.x && q.y === probe.y) || !steps.current ? a : [...a, { ...probe, p: px }].slice(-6)))} disabled={!steps.current}>Ask the network</button>{!steps.current && <button className="btn ml-2" onClick={() => setMode('train')}>Go to training</button>}
            {!!asked.length && <table className="w-full text-left"><thead className="text-sm text-muted"><tr><th className="font-normal">Place</th><th className="font-normal">Answer</th><th className="text-right font-normal">Confidence</th></tr></thead><tbody>{asked.map(q => <tr key={`${q.x},${q.y}`} className="border-t border-line"><td className="num py-1.5">{q.x.toFixed(2)}, {q.y.toFixed(2)}</td><td>{q.p > 0.5 ? 'blue group' : 'orange group'}</td><td className="num text-right">{(Math.max(q.p, 1 - q.p) * 100).toFixed(0)}%</td></tr>)}</tbody></table>}</>}
    </LabShell>
  )
}
