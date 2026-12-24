import { gauss, rng } from '@/engine/rng'
export interface World { gen: number; env: number; pop: number[]; next: () => number; history: { gen: number; mean: number; sd: number; env: number; size: number; survivors: number }[] }
export interface EvoParams { target: number; rate: number; mutation: number; selection: number }
export const CAP = 150
const stats = (p: number[]) => { const m = p.reduce((a, b) => a + b, 0) / (p.length || 1); return { mean: m, sd: Math.sqrt(p.reduce((s, x) => s + (x - m) ** 2, 0) / (p.length || 1)) } }
/** Trait: shade from 0 (pale) to 1 (dark). Everyone starts near the starting background. */
export function newWorld(env = 0.2, seed = 1, spread = 0.1): World {
  const next = rng(seed), pop = Array.from({ length: CAP }, () => Math.min(1, Math.max(0, env + spread * gauss(next))))
  return { gen: 0, env, pop, next, history: [{ gen: 0, ...stats(pop), env, size: CAP, survivors: CAP }] }
}
export const fitness = (trait: number, env: number, selection: number) => 0.85 * Math.exp(-(((trait - env) / (0.75 - 0.62 * selection)) ** 2))
/** One generation: the background shifts, predators remove poorly matched animals, survivors have young that vary slightly. */
export function generation(w: World, p: EvoParams): World {
  if (!w.pop.length) return w
  const env = w.env + Math.max(-p.rate, Math.min(p.rate, p.target - w.env))
  const live = w.pop.filter(x => w.next() < fitness(x, env, p.selection))
  const size = live.length < 2 ? 0 : Math.min(CAP, Math.round(live.length * 2.6))
  const pop = Array.from({ length: size }, () => { const a = live[Math.floor(w.next() * live.length)], b = live[Math.floor(w.next() * live.length)]; const mid = w.next() < 0.5 ? a : b; return Math.min(1, Math.max(0, mid + p.mutation * gauss(w.next))) })
  const s = pop.length ? stats(pop) : { mean: NaN, sd: 0 }
  return { ...w, gen: w.gen + 1, env, pop, history: [...w.history, { gen: w.gen + 1, ...s, env, size, survivors: live.length }] }
}
