import { fmt } from '@/engine/experiment'
import { Icon } from './Icon'
export interface Readout { label: string; value: number | string; unit?: string; digits?: number }
const show = (r: Readout) => (typeof r.value === 'string' ? r.value : r.value === Infinity ? 'never' : fmt(r.value, r.digits)) + (r.unit && (typeof r.value === 'string' || Number.isFinite(r.value)) ? ' ' + r.unit : '')
/** Live results with an optional saved scenario to compare against. */
export function Readouts({ now, saved, onSave, onClear }: { now: Readout[]; saved?: Readout[] | null; onSave?: () => void; onClear?: () => void }) {
  return (
    <div>
      <table className="w-full"><thead className={saved ? '' : 'sr-only'}><tr className="text-sm text-muted"><th className="text-left font-normal">Result</th>{saved && <th className="text-right font-normal">Scenario A</th>}<th className="text-right font-normal">Now</th></tr></thead>
        <tbody>{now.map((r, i) => <tr key={r.label} className="border-b border-line last:border-0"><th scope="row" className="py-1.5 pr-3 text-left font-normal text-soft">{r.label}</th>{saved && <td className="num py-1.5 pr-3 text-right text-muted">{saved[i] ? show(saved[i]) : ''}</td>}<td className="num py-1.5 text-right text-[1.05rem]">{show(r)}</td></tr>)}</tbody></table>
      {onSave && <div className="mt-2 flex gap-2"><button className="btn btn-sm" onClick={onSave}><Icon n="pin" s={16} />{saved ? 'Replace scenario A' : 'Save as scenario A'}</button>{saved && <button className="btn btn-sm" onClick={onClear}>Stop comparing</button>}</div>}
    </div>
  )
}
