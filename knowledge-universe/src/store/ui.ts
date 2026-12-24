import { create } from 'zustand'
import type { Challenge } from '@/engine/challenge'

export type Quality = 'high' | 'low'
interface Ui {
  quality: Quality
  /** True once the person chose a quality themselves, so automatic changes stop. */
  qualityLocked: boolean
  calm: boolean
  paused: boolean
  search: boolean
  settings: boolean
  tutor: boolean
  hoverWorld: string | null
  /** What the learner is looking at, so the tutor can answer in context. */
  concept: string | null
  challenge: Challenge | null
  tour: number | null
  set(p: Partial<Ui>): void
}

const read = (k: string) => { try { return localStorage.getItem('knowledge-universe/' + k) } catch { return null } }
export const remember = (k: string, v: string) => { try { localStorage.setItem('knowledge-universe/' + k, v) } catch { /* storage refused; keep in memory */ } }

function detect(): Quality {
  if (typeof document === 'undefined' || typeof WebGLRenderingContext === 'undefined') return 'low'
  const small = Math.min(innerWidth, innerHeight) < 600, weak = (navigator.hardwareConcurrency ?? 8) <= 4
  try {
    const gl = document.createElement('canvas').getContext('webgl')
    const ext = gl?.getExtension('WEBGL_debug_renderer_info')
    const name = ext ? String(gl!.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : ''
    gl?.getExtension('WEBGL_lose_context')?.loseContext()
    if (/swiftshader|llvmpipe|software/i.test(name)) return 'low'
  } catch { return 'low' }
  return small || weak ? 'low' : 'high'
}

const savedQ = read('quality') as Quality | null
const savedCalm = read('calm')
export const useUi = create<Ui>(set => ({
  quality: savedQ ?? detect(),
  qualityLocked: !!savedQ,
  calm: savedCalm ? savedCalm === '1' : typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches,
  paused: false,
  search: false,
  settings: false,
  tutor: false,
  hoverWorld: null,
  concept: null,
  challenge: null,
  tour: null,
  set: p => set(p),
}))
