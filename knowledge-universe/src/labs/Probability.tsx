import { useMemo, useRef, useState } from 'react'
import { rng } from '@/engine/rng'
import { label, mismatch, theory, trial, type Game } from '@/sim/probability'
import { Box, Cyl, Swarm, Tag, TAU, Wire, clamp, rnd, useTick, type V3 } from '@/three/kit'
import { Segments, Slider } from '@/ui/controls'
import { LabShell, useThrottle, type LabProps } from './Shell'

const DEFN: Record<Game, number> = { galton: 10, dice: 2, coins: 6 }, WORD: Record<Game, [string, string]> = { galton: ['Rows of pegs', 'Chance of bouncing right'], dice: ['Dice per roll', ''], coins: ['Coins per toss', 'Chance of heads'] }
interface Drop { path: number[]; t: number; done?: boolean }
const PIP: Record<number, [number, number][]> = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, 1], [-1, 1], [1, -1]], 5: [[-1, -1], [1, 1], [-1, 1], [1, -1], [0, 0]], 6: [[-1, -1], [1, 1], [-1, 1], [1, -1], [-1, 0], [1, 0]] }
export default function Probability(props: LabProps) {
  const [game, setGame] = useState<Game>('galton'), [n, setN] = useState(10), [p, setP] = useState(0.5), counts = useRef<number[]>(Array(11).fill(0)), drops = useRef<Drop[]>([]), clock = useRef(0), [last, setLast] = useState<number[]>([]), thrown = useRef(0), [full, setFull] = useState<Game[]>([]), r = useMemo(() => rng((Date.now() % 1e9) | 0), []), [, push] = useThrottle<number>(120)
  const th = useMemo(() => theory(game, n, p), [game, n, p]), total = counts.current.reduce((a, b) => a + b, 0), gap = mismatch(counts.current, th), mean = total ? counts.current.reduce((s, c, i) => s + c * label(game, n, i), 0) / total : 0, thMean = th.reduce((s, q, i) => s + q * label(game, n, i), 0)
  const clear = (g = game, k = n) => { counts.current = Array(theory(g, k, 0.5).length).fill(0); drops.current = []; setLast([]); push(Math.random, true) }
  const count = (i: number) => { counts.current[i]++ }, tally = () => { if (counts.current.reduce((a, b) => a + b, 0) >= 100) setFull(f => (f.includes(game) ? f : [...f, game])) }
  const go = (k: number) => {
    if (game === 'galton' && k <= 100) { const busy = Math.max(clock.current, ...drops.current.map(d => d.t)); for (let i = 0; i < k; i++) drops.current.push({ path: Array.from({ length: n }, () => (r() < p ? 1 : 0)), t: busy + i * (k > 10 ? 0.06 : 0.28) }) }
    else if (k === 1 || game === 'galton') { if (game === 'galton') { for (let i = 0; i < k; i++) count(trial(game, n, p, r)) } else { const one = Array.from({ length: n }, () => (game === 'dice' ? 1 + Math.floor(r() * 6) : r() < p ? 1 : 0)); thrown.current = clock.current; setLast(one); count(one.reduce((a, b) => a + b, 0) - (game === 'dice' ? n : 0)) } }
    else { let one: number[] = []; for (let i = 0; i < k; i++) { one = Array.from({ length: n }, () => (game === 'dice' ? 1 + Math.floor(r() * 6) : r() < p ? 1 : 0)); count(one.reduce((a, b) => a + b, 0) - (game === 'dice' ? n : 0)) } thrown.current = clock.current; setLast(one) }
    tally(); push(Math.random, true)
  }
  const B = th.length, gapX = Math.min(0.52, 6 / B), X = (i: number) => (i - (B - 1) / 2) * gapX, floor = -2.1, H = game === 'galton' ? 1.7 : 2.2, peak = Math.max(...th) * 1.25, topY = 2.35, rowH = 2.1 / n
  const loop = useRef<(t: number) => void>(() => {}); loop.current = t => { clock.current = t; let any = false; for (const d of drops.current) if (!d.done && t - d.t > (n + 2) * 0.13) { d.done = true; count(d.path.reduce((a, b) => a + b, 0)); any = true } if (any) { drops.current = drops.current.filter(d => !d.done); tally(); push(Math.random, drops.current.length === 0) } }
  const Loop = useMemo(() => () => { useTick(t => loop.current(t)); return null }, [])
  const change = (g: Game, k: number, q = p) => { setGame(g); setN(k); setP(g === 'dice' ? 0.5 : q); clear(g, k) }
  return (
    <LabShell {...props} distance={8} elevate={0.14} onReset={() => { change('galton', 10, 0.5) }}
      tests={{ small: total >= 10 && total <= 50 && gap > 15 && !drops.current.length, big: total > 0 && gap < 3, three: full.length === 3 }}
      scene={<><Loop /><Box p={[0, -0.05, -0.3]} s={[6.9, 5.1, 0.08]} c="#141f40" rough={0.9} />
        <Swarm key={'bars' + B} n={B} shape="box" f={(o, i) => { const c = counts.current, tot = c.reduce((a, b) => a + b, 0), h = Math.min(H * 1.35, tot ? (c[i] / tot / peak) * H : 0); o.x = X(i); o.sx = gapX * 0.78; o.sz = 0.34; o.sy = Math.max(0.001, h); o.y = floor + h / 2; o.c.set('#3d8fd1') }} />
        <Wire pts={th.map((q, i) => [X(i), floor + (q / peak) * H, 0.24] as V3)} c="#ffb27a" w={3} />{th.map((_, i) => (B <= 13 || i % 5 === 0) && <Tag key={i} p={[X(i), floor - 0.28, 0]}>{label(game, n, i)}</Tag>)}
        {game === 'galton' ? <><Swarm key={'pegs' + n} n={(n * (n + 1)) / 2} metal={0.8} rough={0.25} f={(o, i) => { let row = 0, k = i; while (k > row) { k -= row + 1; row++ } o.x = (k - row / 2) * gapX; o.y = topY - row * rowH; o.s = 0.045; o.c.set('#cfd8ee') }} />
          <Swarm n={110} f={(o, i, t) => { const d = drops.current[i]; if (!d || t < d.t) { o.s = 0; return } const u = (t - d.t) / 0.13, k = Math.floor(u), f = u - k; let x = 0; for (let j = 0; j < Math.min(k, n); j++) x += d.path[j] - 0.5; if (k < n) { x += (d.path[k] - 0.5) * f; o.y = topY + 0.12 - (k + f * f) * rowH + Math.sin(f * Math.PI) * 0.05 } else o.y = Math.max(floor + 0.1, topY - n * rowH - (u - n) * 0.9); o.x = x * gapX; o.z = 0.02; o.s = 0.07; o.c.set('#ffcf8f') }} /></>
          : last.map((v, i) => <Tossed key={i} i={i} n={last.length} v={v} game={game} since={thrown} />)}
        {game !== 'galton' && !last.length && <Tag p={[0, 1.4, 0]}>{game === 'dice' ? 'Roll the dice' : 'Toss the coins'}</Tag>}</>}
      now={[{ label: 'Trials', value: total.toLocaleString('en-US') }, { label: 'Average, theory', value: thMean, digits: 3 }, { label: 'Average, your results', value: total ? mean : 'none yet', digits: 3 }, { label: 'Mismatch with theory', value: total ? gap : 'none yet', unit: total ? '%' : '', digits: 2 }]}
      below={total > 0 ? <details className="rounded-xl border border-line p-3"><summary>Compare every result</summary><table className="mt-2 w-full"><thead className="text-sm text-muted"><tr><th className="text-left font-normal">Result</th><th className="text-right font-normal">Theory</th><th className="text-right font-normal">Yours</th></tr></thead><tbody>{th.map((q, i) => <tr key={i} className="num border-t border-line"><td className="py-1">{label(game, n, i)}</td><td className="text-right">{(q * 100).toFixed(1)}%</td><td className="text-right">{((counts.current[i] / total) * 100).toFixed(1)}%</td></tr>)}</tbody></table></details> : null}>
      <Segments label="Game" value={game} onChange={g => change(g, DEFN[g], 0.5)} options={[['galton', 'Falling balls'], ['dice', 'Dice'], ['coins', 'Coins']]} />
      <Slider label={WORD[game][0]} value={n} min={game === 'galton' ? 2 : 1} max={game === 'dice' ? 5 : 12} step={1} onChange={v => change(game, v)} />{game !== 'dice' && <Slider label={WORD[game][1]} value={p} min={0.1} max={0.9} step={0.05} show={v => `${Math.round(v * 100)}%`} onChange={v => change(game, n, v)} />}
      <div className="flex flex-wrap gap-2" role="group" aria-label="Run trials">{[1, 10, 100, 1000, 10000].map(k => <button key={k} className={`btn btn-sm ${k === 10 ? 'btn-main' : ''}`} onClick={() => go(k)}>{k.toLocaleString('en-US')}{k === 1 ? ' trial' : ''}</button>)}<button className="btn btn-sm" onClick={() => clear()}>Clear</button></div>
      <p className="flex flex-wrap gap-x-4 text-sm text-soft"><span><span className="mr-1.5 inline-block size-3 rounded-sm bg-[#3d8fd1] align-middle" />Your results</span><span><span className="mr-1.5 inline-block h-[3px] w-5 rounded bg-[#ffb27a] align-middle" />Theory</span><span className="text-muted">{game === 'galton' ? 'Batches of 1,000 or more are added at once.' : 'For batches, the last throw is shown.'}</span></p>
    </LabShell>
  )
}
function Tossed({ i, n, v, game, since }: { i: number; n: number; v: number; game: Game; since: React.RefObject<number> }) {
  const g = useRef<import('three').Group>(null!), per = Math.min(6, n), row = Math.floor(i / per), cols = Math.min(per, n - row * per), x = ((i % per) - (cols - 1) / 2) * 1
  useTick(t => { const u = clamp((t - since.current) / 0.9), e = 1 - (1 - u) ** 3; g.current.position.set(x, 1.55 - row * 0.95 + (1 - e) * 1.2 + Math.abs(Math.sin(u * 9)) * (1 - u) * 0.4, 0.4); g.current.rotation.set((1 - e) * TAU * (2 + rnd(i)), (1 - e) * TAU * (1 + rnd(i, 1)), 0) })
  return <group ref={g}>{game === 'dice' ? <><Box s={[0.62, 0.62, 0.62]} c="#f2f5ff" rough={0.3} />{PIP[v].map(([a, b], k) => <Cyl key={k} p={[a * 0.17, b * 0.17, 0.315]} r={[Math.PI / 2, 0, 0]} a={0.055} h={0.02} c="#1a2547" />)}</> : <><Cyl r={[Math.PI / 2, 0, 0]} a={0.36} h={0.07} c={v ? '#f4d06a' : '#9aa6c8'} metal={0.8} rough={0.3} /><Tag p={[0, 0, 0.1]}>{v ? 'H' : 'T'}</Tag></>}</group>
}
