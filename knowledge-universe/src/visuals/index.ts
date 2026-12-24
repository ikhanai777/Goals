import { lazy, type ComponentType, type LazyExoticComponent } from 'react'
import type { Concept, WorldId } from '@/types'
import type { SceneProps } from '@/three/kit'

type Pack = Promise<{ default: Record<string, ComponentType<SceneProps>> }>
/** One lazily loaded chunk per world. */
export const PACKS: Record<WorldId, () => Pack> = {
  science: () => import('./science'), engineering: () => import('./engineering'), business: () => import('./business'), mind: () => import('./mind'),
  technology: () => import('./technology'), nature: () => import('./nature'), history: () => import('./history'), mathematics: () => import('./mathematics'),
}
const cache = new Map<string, LazyExoticComponent<ComponentType<SceneProps>>>()
export function visualFor(c: Concept) {
  if (!cache.has(c.id)) cache.set(c.id, lazy(async () => {
    const V = (await PACKS[c.world]()).default[c.id]
    if (!V) throw new Error(`No 3D scene for ${c.id}`)
    return { default: V }
  }))
  return cache.get(c.id)!
}
