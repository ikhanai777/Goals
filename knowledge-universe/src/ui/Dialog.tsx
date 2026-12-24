import { useEffect, useRef, type ReactNode } from 'react'
/** Native modal dialog: focus trap, Escape and focus return come from the browser. */
export function Dialog({ open, onClose, label, children, className = '' }: { open: boolean; onClose: () => void; label: string; children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => { const d = ref.current; if (!d) return; if (open && !d.open) d.showModal?.() ?? d.setAttribute('open', ''); if (!open && d.open) d.close?.() }, [open])
  if (!open) return null
  return <dialog ref={ref} aria-label={label} onCancel={e => { e.preventDefault(); onClose() }} onClick={e => e.target === e.currentTarget && onClose()} className={`m-auto max-h-[86svh] w-[min(620px,calc(100vw-1.5rem))] overflow-hidden rounded-2xl border border-line bg-surface p-0 text-ink backdrop:bg-[rgba(4,7,18,.72)] ${className}`}>{children}</dialog>
}
