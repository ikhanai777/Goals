import { useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import { CAP, generation, newWorld } from '@/sim/evolution'
import { Cyl, Swarm, rnd, useTick } from '@/three/kit'
import { Chart } from '@/ui/Chart'
import { Slider } from '@/ui/controls'
import { Icon } from '@/ui/Icon'
import { LabShell, Note, type LabProps } from './Shell'

const DEF = { target: 0.8, rate: 0.03, mutation: 0.05, selection: 0.6 }, A = new THREE.Color('#efe2c4'), B = new THREE.Color('#2b2233'), shade = (v: number) => `#${A.clone().lerp(B, v).getHexString()}`
function Beetles({ pop, env }: { pop: number[]; env: number }) {
  const at = (i: number) => { const a = i * 2.39996, r = 0.28 * Math.sqrt(i + 0.8); return [Math.cos(a) * r + (rnd(i) - 0.5) * 0.12, Math.sin(a) * r + (rnd(i, 1) - 0.5) * 0.12] }, C = useMemo(() => new THREE.Color(), []), born = useRef({ pop, t: 0 }), now = useRef(0)
  useTick(t => { now.current = t; if (born.current.pop !== pop) born.current = { pop, t } })
  const pose = (o: { x: number; z: number; ry: number }, i: number, t: number) => { const [x, z] = at(i), w = Math.sin(t * 0.6 + i * 1.7) * 0.06; o.x = x + w; o.z = z + Math.cos(t * 0.5 + i) * 0.05; o.ry = rnd(i, 2) * 6.28 + w * 3; return Math.min(1, 0.35 + (t - born.current.t) * 3) }
  return (
    <group position={[0, -0.5, 0]}>
      <Cyl p={[0, -0.16, 0]} a={3.75} b={3.6} h={0.3} seg={80} c={shade(env)} rough={0.95} />
      <Swarm n={90} shape="gem" rough={0.95} f={(o, i) => { const a = rnd(i) * 6.28, r = Math.sqrt(rnd(i, 1)) * 3.6; o.x = Math.cos(a) * r; o.z = Math.sin(a) * r; o.y = 0; o.s = 0.03 + rnd(i, 2) * 0.07; o.sy = 0.5; o.c.copy(A).lerp(B, Math.min(1, Math.max(0, env + (rnd(i, 3) - 0.5) * 0.16))) }} />
      {!!pop.length && <><Swarm key={'b' + pop.length} n={pop.length} rough={0.35} f={(o, i, t) => { o.s = pose(o, i, t); o.y = 0.06; o.sx = 0.13; o.sy = 0.075; o.sz = 0.095; o.c.copy(A).lerp(B, pop[i]) }} />
        <Swarm key={'h' + pop.length} n={pop.length} rough={0.4} f={(o, i, t) => { const k = pose(o, i, t); o.x += Math.cos(o.ry) * 0.13 * k; o.z -= Math.sin(o.ry) * 0.13 * k; o.y = 0.05; o.s = 0.05 * k; C.copy(A).lerp(B, pop[i]); o.c.copy(C).multiplyScalar(0.72) }} /></>}
    </group>
  )
}
export default function Evolution(props: LabProps) {
  const [p, setP] = useState(DEF), [w, setW] = useState(() => newWorld()), [play, setPlay] = useState(false), [seed, setSeed] = useState(1), weakest = useRef(1), gap = useRef(0), h = w.history.at(-1)!, dead = !w.pop.length
  const step = () => { weakest.current = Math.min(weakest.current, p.selection); setW(x => generation(x, p)) }, again = (s: number) => { setSeed(s); setW(newWorld(0.2, s)); setPlay(false); weakest.current = 1 }
  const tick = useRef<(dt: number) => void>(() => {}); tick.current = dt => { if (!play || dead) return; gap.current += dt; if (gap.current > 0.45) { gap.current = 0; step() } }
  const Loop = useMemo(() => () => { useTick((_, dt) => tick.current(dt)); return null }, []), bins = Array.from({ length: 20 }, (_, i) => w.pop.filter(x => Math.min(19, Math.floor(x * 20)) === i).length), top = Math.max(1, ...bins), moved = Math.abs(w.env - 0.2)
  const change = (x: Partial<typeof DEF>) => setP({ ...p, ...x })
  return (
    <LabShell {...props} distance={9.4} elevate={0.95} onReset={() => { setP(DEF); again(1) }} scene={<><Loop /><Beetles pop={w.pop} env={w.env} /></>}
      tests={{ adapt: !dead && moved >= 0.3 && Math.abs(h.mean - w.env) < 0.1, extinct: dead && w.gen > 0, rescue: !dead && moved >= 0.5 && weakest.current >= 0.7 && w.gen > 0 && Math.abs(h.mean - w.env) < 0.15 }}
      overlay={dead ? <Note>Extinct after {w.gen} generations. The ground changed by {p.rate.toFixed(2)} per generation, faster than this population could follow.</Note> : null}
      now={[{ label: 'Generation', value: String(w.gen) }, { label: 'Population', value: `${w.pop.length} of ${CAP}` }, { label: 'Average shade of beetles', value: dead ? 'none' : h.mean, digits: 2 }, { label: 'Shade of the ground', value: w.env, digits: 2 }, { label: 'Variation (spread)', value: h.sd, digits: 2 }]}
      below={<>{w.history.length > 1 && <Chart xLabel="Generation" yLabel="Shade, 0 pale to 1 dark" series={[{ name: 'Average beetle', points: w.history.filter(x => x.size).map(x => [x.gen, x.mean]) }, { name: 'Ground', points: w.history.map(x => [x.gen, x.env]), dashed: true }]} />}
        <figure><figcaption className="mb-1.5 text-soft">How many beetles have each shade</figcaption><div className="flex h-20 items-end gap-0.5" role="img" aria-label={`Shades range around ${dead ? 'none' : h.mean.toFixed(2)}`}>{bins.map((b, i) => <span key={i} className="flex-1 rounded-t border border-[rgba(233,237,249,.35)]" style={{ height: `${(b / top) * 100}%`, background: shade((i + 0.5) / 20), opacity: b ? 1 : 0 }} />)}</div><div className="relative mt-1 h-4 border-t border-line text-xs text-muted"><span className="absolute -translate-x-1/2" style={{ left: `${w.env * 100}%` }}>▲ ground</span></div></figure></>}>
      <Slider label="Where the ground is heading" value={p.target} min={0} max={1} step={0.05} show={v => (v < 0.25 ? 'pale sand' : v < 0.5 ? 'light soil' : v < 0.75 ? 'brown soil' : 'dark rock')} onChange={target => change({ target })} />
      <Slider label="Speed of the change" value={p.rate} min={0} max={0.3} step={0.01} show={v => `${v.toFixed(2)} per generation`} onChange={rate => change({ rate })} /><Slider label="Mutation (new variation)" value={p.mutation} min={0} max={0.15} step={0.005} show={v => v.toFixed(3)} onChange={mutation => change({ mutation })} /><Slider label="Strength of selection" value={p.selection} min={0} max={1} step={0.05} show={v => (v < 0.3 ? 'few predators' : v < 0.7 ? 'some predators' : 'many sharp-eyed predators') + ` (${v.toFixed(2)})`} onChange={selection => change({ selection })} />
      <div className="flex flex-wrap gap-2">{dead ? <button className="btn btn-main" onClick={() => again(seed + 1)}>Start a new population</button> : <><button className="btn btn-main" onClick={() => setPlay(!play)}><Icon n={play ? 'pause' : 'play'} s={18} />{play ? 'Pause' : 'Run generations'}</button><button className="btn" onClick={step}>One generation</button><button className="btn" onClick={() => again(seed + 1)}>New population</button></>}</div>
    </LabShell>
  )
}
