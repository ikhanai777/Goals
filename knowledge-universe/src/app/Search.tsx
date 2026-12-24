import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { CONCEPTS, WORLDS, worldOf } from '@/content'
import { makeSearch } from '@/engine/search'
import { useUi } from '@/store/ui'
import { Dialog } from '@/ui/Dialog'
import { Icon } from '@/ui/Icon'
const search = makeSearch(CONCEPTS, WORLDS)
export function Search() {
  const { search: open, set } = useUi(), [q, setQ] = useState(''), [k, setK] = useState(0), nav = useNavigate(), input = useRef<HTMLInputElement>(null)
  const hits = useMemo(() => search(q, 9), [q]), close = () => set({ search: false })
  useEffect(() => { if (open) { setQ(''); setK(0); setTimeout(() => input.current?.focus(), 20) } }, [open])
  useEffect(() => setK(0), [q])
  const go = (id: string) => { close(); nav(`/concept/${id}`) }
  return (
    <Dialog open={open} onClose={close} label="Search" className="mt-[10svh]!">
      <div className="flex items-center gap-3 border-b border-line px-5"><Icon n="search" /><input ref={input} value={q} onChange={e => setQ(e.target.value)} placeholder="Search ideas, parts and topics" aria-label="Search" role="combobox" aria-expanded={!!hits.length} aria-controls="hits" aria-activedescendant={hits[k] ? `hit-${k}` : undefined} className="min-h-14 flex-1 bg-transparent text-[1.1rem] outline-none placeholder:text-muted"
        onKeyDown={e => { if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); setK((k + (e.key === 'ArrowDown' ? 1 : -1) + hits.length) % Math.max(1, hits.length)) } else if (e.key === 'Enter' && hits[k]) go(hits[k].concept.id) }} /><button className="btn btn-sm" onClick={close}>Close</button></div>
      <div className="max-h-[62svh] overflow-y-auto p-2">
        {!q && <div className="p-3"><p className="text-muted">Try “why do things float”, “piston” or “habits”. Or go straight to a world:</p><div className="mt-3 flex flex-wrap gap-2">{WORLDS.map(w => <button key={w.id} className="btn btn-sm" onClick={() => { close(); nav(`/world/${w.id}`) }}><span className="size-2.5 rounded-full" style={{ background: w.color }} />{w.name}</button>)}</div></div>}
        {q && !hits.length && <p className="p-4 text-muted" role="status">Nothing matches “{q}”. Try a broader word, or ask the tutor.</p>}
        <ul id="hits" role="listbox" aria-label="Results">{hits.map((h, i) => { const w = worldOf(h.concept.world)!; return <li key={h.concept.id} id={`hit-${i}`} role="option" aria-selected={i === k} onPointerEnter={() => setK(i)} onClick={() => go(h.concept.id)} className={`flex cursor-pointer gap-3 rounded-xl px-4 py-2.5 ${i === k ? 'bg-[rgba(170,190,240,.14)]' : ''}`}><span className="mt-2 size-2.5 flex-none rounded-full" style={{ background: w.color }} /><span><span className="font-semibold">{h.concept.title}</span> <span className="text-sm text-muted">{w.name}{h.concept.lab ? ', laboratory' : ''}</span><span className="block text-[.95rem] text-soft">{h.concept.hook}</span></span></li> })}</ul>
      </div>
    </Dialog>
  )
}
