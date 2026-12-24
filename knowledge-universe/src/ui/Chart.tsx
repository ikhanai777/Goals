import { useEffect, useMemo, useRef, useState } from 'react'
import { fmt } from '@/engine/experiment'
import type { Series } from '@/types'
import { Icon } from './Icon'

/** Fixed categorical order, validated for colour-vision deficiency on the panel surface. */
export const SERIES = ['#3d8fd1', '#d07a3c', '#2fa58f', '#a974d8']
export function ticks(lo: number, hi: number, n = 4) {
  const raw = (hi - lo) / n || 1, mag = 10 ** Math.floor(Math.log10(raw)), step = [1, 2, 2.5, 5, 10].map(k => k * mag).find(s => s >= raw * 0.999)!
  const out = []; for (let v = Math.ceil(lo / step - 1e-9) * step; v <= hi + step * 1e-6; v += step) out.push(Math.abs(v) < step * 1e-6 ? 0 : v)
  return out
}
const short = (v: number) => { const a = Math.abs(v); return a >= 1e9 ? v.toExponential(0).replace('e+', '×10^') : a >= 1e6 ? fmt(v / 1e6, 1) + 'M' : a >= 1e4 ? fmt(v / 1e3, 0) + 'k' : fmt(v, a < 1 ? 2 : a < 10 ? 1 : 0) }
const nearest = (p: [number, number][], x: number) => p.reduce((a, b) => (Math.abs(b[0] - x) < Math.abs(a[0] - x) ? b : a), p[0])

/** Line chart with crosshair, tooltip, optional marker at the current setting, pinned comparison and table view. */
export function Chart({ series, xLabel, yLabel, at, pinned, height = 210 }: { series: Series[]; xLabel: string; yLabel: string; at?: number; pinned?: Series[] | null; height?: number }) {
  const box = useRef<HTMLDivElement>(null), [w, setW] = useState(360), [hx, setHx] = useState<number | null>(null), [table, setTable] = useState(false)
  useEffect(() => { const el = box.current; if (!el || typeof ResizeObserver === 'undefined') return; const o = new ResizeObserver(e => setW(Math.max(200, e[0].contentRect.width))); o.observe(el); return () => o.disconnect() }, [])
  const L = 46, R = 12, T = 10, B = 28, h = height
  const g = useMemo(() => {
    const pts = [...series, ...(pinned ?? [])].flatMap(s => s.points).filter(p => p.every(Number.isFinite)), xs = pts.map(p => p[0]), ys = pts.map(p => p[1])
    if (!pts.length) return null
    let x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys)
    if (y0 > 0 && y0 < y1 * 0.6) y0 = 0
    if (y1 - y0 < 1e-9 * Math.max(1, Math.abs(y1))) { y0 -= Math.abs(y0) * 0.1 || 1; y1 += Math.abs(y1) * 0.1 || 1 }
    if (x1 === x0) x1 = x0 + 1
    const pad = (y1 - y0) * 0.06; y1 += pad; if (y0 !== 0) y0 -= pad
    return { x0, x1, y0, y1 }
  }, [series, pinned])
  if (!g) return <div className="grid h-40 place-items-center rounded-xl border border-line text-muted">No data to draw yet.</div>
  const X = (x: number) => L + ((x - g.x0) / (g.x1 - g.x0)) * (w - L - R), Y = (y: number) => T + (1 - (y - g.y0) / (g.y1 - g.y0)) * (h - T - B)
  const path = (s: Series) => s.points.filter(p => p.every(Number.isFinite)).map((p, i) => `${i ? 'L' : 'M'}${X(p[0]).toFixed(1)},${Y(p[1]).toFixed(1)}`).join('')
  // A closed or folded path (such as a drawing) has no single y for each x, so it gets no crosshair.
  const mono = series.every(s => s.points.every((p, i) => !i || p[0] >= s.points[i - 1][0] - 1e-9))
  const cur = hx ?? at ?? null, tip = mono && cur !== null && Number.isFinite(cur) ? series.filter(s => s.points.length).map((s, i) => ({ s, i, p: nearest(s.points, cur) })) : []
  const move = (e: React.PointerEvent<SVGSVGElement>) => { const r = e.currentTarget.getBoundingClientRect(); setHx(g.x0 + Math.min(1, Math.max(0, (e.clientX - r.left - L) / (w - L - R))) * (g.x1 - g.x0)) }
  const main = series.filter(s => !s.dashed), color = (s: Series) => (s.dashed ? '#a3adc9' : SERIES[main.indexOf(s) % 4])
  return (
    <figure ref={box} className="min-w-0">
      <figcaption className="mb-1 flex items-center justify-between gap-2 text-sm text-soft"><span>{yLabel}</span>
        <button type="button" className="-my-2 flex min-h-9 items-center gap-1.5 rounded-lg px-2 text-muted hover:text-ink" aria-pressed={table} onClick={() => setTable(!table)}><Icon n="table" s={16} />{table ? 'Chart' : 'Table'}</button></figcaption>
      {table ? (
        <div className="max-h-52 overflow-auto rounded-xl border border-line"><table className="num w-full text-sm"><thead className="sticky top-0 bg-raised text-left"><tr><th className="px-3 py-1.5 font-medium">{xLabel}</th>{series.map(s => <th key={s.name} className="px-3 py-1.5 font-medium">{s.name}</th>)}</tr></thead>
          <tbody>{series[0].points.filter((_, i) => i % Math.max(1, Math.floor(series[0].points.length / 14)) === 0).map(p => <tr key={p[0]} className="border-t border-line"><td className="px-3 py-1">{fmt(p[0], 2)}</td>{series.map(s => <td key={s.name} className="px-3 py-1">{fmt(nearest(s.points, p[0])[1], 2)}</td>)}</tr>)}</tbody></table></div>
      ) : (
        <svg width={w} height={h} role="img" aria-label={`Chart of ${yLabel} against ${xLabel}`} onPointerMove={move} onPointerLeave={() => setHx(null)} style={{ display: 'block', touchAction: 'pan-y' }}>
          {ticks(g.y0, g.y1).map(t => <g key={t}><line x1={L} x2={w - R} y1={Y(t)} y2={Y(t)} stroke="rgba(170,190,240,.13)" /><text x={L - 7} y={Y(t) + 4} textAnchor="end" fontSize="12" fill="#a3adc9">{short(t)}</text></g>)}
          {ticks(g.x0, g.x1, w < 300 ? 3 : 5).map(t => <text key={t} x={X(t)} y={h - 9} textAnchor="middle" fontSize="12" fill="#a3adc9">{short(t)}</text>)}
          {pinned?.map((s, i) => <path key={'p' + i} d={path(s)} fill="none" stroke="#a3adc9" strokeWidth="1.5" strokeDasharray="2 4" />)}
          {series.map(s => <path key={s.name} d={path(s)} fill="none" stroke={color(s)} strokeWidth={s.dashed ? 1.5 : 2} strokeDasharray={s.dashed ? '6 5' : undefined} strokeLinejoin="round" />)}
          {mono && cur !== null && Number.isFinite(cur) && <line x1={X(cur)} x2={X(cur)} y1={T} y2={h - B} stroke="rgba(233,237,249,.4)" strokeWidth="1" />}
          {tip.map(({ s, p }) => p && Number.isFinite(p[1]) && <circle key={s.name} cx={X(p[0])} cy={Y(p[1])} r="4.5" fill={color(s)} stroke="#0b1226" strokeWidth="2" />)}
        </svg>
      )}
      <div className="mt-0.5 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-sm text-muted">
        <span className="flex flex-wrap gap-x-4">{(series.length > 1 || pinned) && series.map(s => <span key={s.name} className="flex items-center gap-1.5 text-soft"><svg width="16" height="8"><line x1="0" x2="16" y1="4" y2="4" stroke={color(s)} strokeWidth={s.dashed ? 1.5 : 2.5} strokeDasharray={s.dashed ? '4 3' : undefined} /></svg>{s.name}</span>)}{pinned && <span className="flex items-center gap-1.5 text-soft"><svg width="16" height="8"><line x1="0" x2="16" y1="4" y2="4" stroke="#a3adc9" strokeWidth="1.5" strokeDasharray="2 3" /></svg>Scenario A</span>}</span>
        <span className="num ml-auto text-right">{tip.length ? `${fmt(tip[0].p[0], 2)} → ${tip.map(t => fmt(t.p[1], 2)).join(' and ')}` : xLabel}</span>
      </div>
      {tip.length > 0 && <div className="text-right text-sm text-muted">{xLabel}</div>}
    </figure>
  )
}
