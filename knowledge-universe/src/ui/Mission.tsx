import { Icon } from './Icon'
export const Mission = ({ items }: { items: { text: string; done: boolean }[] }) => (
  <ul className="space-y-2">{items.map(m => (
    <li key={m.text} className="flex gap-3"><span className={`mt-0.5 grid size-6 flex-none place-items-center rounded-full border ${m.done ? 'border-transparent bg-good text-void' : 'border-[rgba(170,190,240,.45)]'}`}>{m.done && <Icon n="check" s={16} />}</span><span className={m.done ? 'text-muted' : ''}><span className="sr-only">{m.done ? 'Done: ' : 'To do: '}</span>{m.text}</span></li>
  ))}</ul>
)
