import { useRef, useState } from 'react'
import { EXPORT_PATH, ORGANELLES, healthy, secretion } from '@/sim/cell'
import { Swarm, Tag, along, frac, type V3 } from '@/three/kit'
import { CellModel, type Organelle } from '@/visuals/models'
import { Segments, Slider } from '@/ui/controls'
import { LabShell, Note, type LabProps } from './Shell'

const POS: Record<Organelle, V3> = { nucleus: [0.1, 0.2, 0.6], ribosomes: [0.95, 0.65, 0.75], er: [0.85, -0.2, 0.95], golgi: [-1.4, -0.45, 0.8], vesicles: [-1.55, 0.35, 1], membrane: [-1.3, 1.65, 0.5], mitochondria: [1.5, -0.45, 0.8], lysosomes: [0.75, -0.95, 1.25] }
const name = (o: Organelle) => ORGANELLES.find(x => x.id === o)!.name
export default function Cell(props: LabProps) {
  const [mode, setMode] = useState<'explore' | 'trace' | 'damage'>('explore'), [sel, setSel] = useState<Organelle | null>(null), [seen, setSeen] = useState<Organelle[]>([]), [route, setRoute] = useState<Organelle[]>([]), [slip, setSlip] = useState<string | null>(null), [perfect, setPerfect] = useState(false), [h, setH] = useState(healthy), hand = useRef(0)
  const s = secretion(h), path = EXPORT_PATH.map(o => POS[o])
  const pick = (o: Organelle) => {
    if (mode !== 'trace') { setSel(o); setSeen(x => (x.includes(o) ? x : [...x, o])); return }
    if (route.length === EXPORT_PATH.length) return
    if (o === EXPORT_PATH[route.length]) { const r = [...route, o]; setRoute(r); setSlip(null); if (r.length === EXPORT_PATH.length) setPerfect(true) }
    else { const x = ORGANELLES.find(q => q.id === o)!; setSlip(`${x.name}: ${x.job} That is not the ${route.length ? 'next' : 'first'} step, so the route starts again.`); setRoute([]) }
  }
  const act = Object.fromEntries(Object.entries(h).map(([k, v]) => [k, v / 100])) as Record<Organelle, number>, cur = ORGANELLES.find(o => o.id === sel)
  return (
    <LabShell {...props} distance={7.2} elevate={0.25} onReset={() => { setMode('explore'); setSel(null); setSeen([]); setRoute([]); setSlip(null); setPerfect(false); setH(healthy()) }}
      tests={{ tour: seen.length === 8, path: perfect, energy: s.out < 50 && EXPORT_PATH.every(o => h[o] === 100) }}
      scene={<><CellModel focus={mode === 'explore' ? sel : null} onPick={pick} activity={mode === 'damage' ? act : {}} />
        <group visible={mode === 'explore' ? sel === 'vesicles' || !sel : true}><Swarm n={9} f={(o, i, t) => { const k = 3 + frac(t * 0.05 + i / 9) * 2, a = along(path, k / 5); [o.x, o.y, o.z] = a; o.s = 0.09; o.c.set(h.vesicles < 35 && mode === 'damage' ? '#5b647e' : '#bfe6ff') }} /></group>
        {mode === 'damage' && <Swarm n={24} glow f={(o, i, t) => { hand.current = t; const speed = 0.02 + (0.1 * s.out) / 100, u = frac(t * speed + i / 24); [o.x, o.y, o.z] = along(path, u); o.s = s.out < 1 ? 0 : i / 24 < 0.15 + (0.85 * s.out) / 100 ? 0.055 : 0; o.c.set('#ffd9a0') }} />}
        {mode === 'explore' && sel && <Tag p={POS[sel]}>{name(sel)}</Tag>}{mode === 'trace' && route.map((o, i) => <Tag key={o} p={POS[o]}>{i + 1}. {name(o)}</Tag>)}</>}
      overlay={mode === 'trace' && perfect ? <Note>Delivered. The protein went from gene to cell surface.</Note> : null}
      now={mode === 'damage' ? [{ label: 'Protein exported', value: s.out, unit: '% of healthy', digits: 3 }, { label: 'Energy supply (ATP)', value: s.atp, unit: '%', digits: 3 }, { label: 'Slowed by waste', value: s.waste, unit: '%', digits: 2 }, { label: 'Step that limits output', value: name(s.bottleneck) }] : undefined}>
      <Segments label="Mode" value={mode} onChange={m => { setMode(m); setSlip(null) }} options={[['explore', 'Inspect'], ['trace', 'Trace the route'], ['damage', 'Damage test']]} />
      {mode === 'damage' ? <><p className="text-soft">{s.out > 99 ? 'A healthy cell. Lower one structure and watch the export line.' : s.limitedByEnergy ? `${name(s.bottleneck)} would keep up, but there is too little ATP to run it.` : `The whole line can go no faster than ${name(s.bottleneck).toLowerCase()}.`}</p>{ORGANELLES.map(o => <Slider key={o.id} label={o.name} value={h[o.id]} min={0} max={100} step={5} unit="%" onChange={v => setH({ ...h, [o.id]: v })} />)}</>
        : <>{mode === 'trace' && <p className="text-soft">A gene holds the plan for insulin. Pick the structures in the order in which the protein is made and shipped. Two of the eight are not on the route.</p>}{slip && <p role="status" className="rounded-xl bg-[rgba(255,169,160,.11)] p-3">{slip}</p>}
          <ul className="grid gap-1.5 sm:grid-cols-2">{ORGANELLES.map(o => { const n = route.indexOf(o.id); return <li key={o.id}><button aria-pressed={mode === 'explore' ? sel === o.id : n >= 0} onClick={() => pick(o.id)} className={`btn btn-sm min-h-11! w-full justify-start! text-left! ${(mode === 'explore' ? sel === o.id : n >= 0) ? 'border-(--accent)!' : ''}`}>{mode === 'trace' ? n >= 0 && <span className="num text-(--accent)">{n + 1}</span> : seen.includes(o.id) && <span className="text-good" aria-label="inspected">✓</span>}{o.name}</button></li> })}</ul>
          {mode === 'explore' && (cur ? <div className="card" role="status"><p className="font-semibold">{cur.name}</p><p>{cur.job}</p><p className="mt-1 text-muted">Think of it as {cur.analogy}.</p></div> : <p className="text-muted">Tap a structure in the model or in the list.</p>)}</>}
    </LabShell>
  )
}
