import type { Experiment, Series, Values } from '@/types'

export const defaults = (e: Experiment): Values => Object.fromEntries(e.params.map(p => [p.key, p.def]))
export const run = (e: Experiment, p: Values): Values => ({ ...p, ...e.model(p) })

/** Evaluate the real model across one parameter's range, holding the others fixed. */
export function plotSeries(e: Experiment, p: Values): { series: Series[]; xLabel: string; yLabel: string } {
  if (e.plot.kind === 'series') return { series: e.plot.series(p), xLabel: e.plot.xLabel, yLabel: e.plot.yLabel }
  const { x, y, yLabel } = e.plot
  const px = e.params.find(q => q.key === x)!
  const n = px.names ? px.max - px.min : 60
  const series = y.map(k => ({ name: e.out.find(o => o.key === k)?.label ?? k, points: [] as [number, number][] }))
  for (let i = 0; i <= n; i++) {
    const v = px.min + ((px.max - px.min) * i) / n
    const o = e.model({ ...p, [x]: v })
    y.forEach((k, j) => Number.isFinite(o[k]) && series[j].points.push([v, o[k]]))
  }
  return { series, xLabel: px.label + (px.unit ? ` (${px.unit})` : ''), yLabel }
}

export function fmt(v: number, digits = 2): string {
  if (!Number.isFinite(v)) return '—'
  const a = Math.abs(v)
  if (a !== 0 && (a >= 1e7 || a < 10 ** -digits / 2)) {
    const [m, ex] = v.toExponential(2).split('e')
    const sup = String(+ex).replace(/./g, ch => '⁰¹²³⁴⁵⁶⁷⁸⁹'[+ch] ?? '⁻')
    return `${m} × 10${sup}`
  }
  return v.toLocaleString('en-US', { maximumFractionDigits: digits }).replace('-', '−')
}
export const showParam = (e: Experiment, key: string, v: number) => {
  const p = e.params.find(q => q.key === key)!
  return p.names ? p.names[Math.round(v - p.min)] : `${fmt(v, 3)}${p.unit ? ' ' + p.unit : ''}`
}

/** Rounds to significant digits, with thousands separators. */
export const sig = (v: number, d = 3) => { const r = Number(v.toPrecision(d)); return (Object.is(r, -0) ? 0 : r).toLocaleString('en-US', { maximumFractionDigits: 6 }).replace('-', '−') }
