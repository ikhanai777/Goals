import type { Records } from '@/engine/learner'

/** The whole persisted learner profile. Versioned so it can be migrated or synced later. */
export interface Profile {
  version: 1
  records: Records
  days: string[]
  journeys: Record<string, { started: number; best: number }>
  introSeen: boolean
  tourDone: boolean
  updated: number
}
export const emptyProfile = (): Profile => ({ version: 1, records: {}, days: [], journeys: {}, introSeen: false, tourDone: false, updated: 0 })

/**
 * Storage boundary. The app only knows this interface: an account-backed
 * implementation can fetch and push the same Profile and be passed to
 * `connectRepository` without touching any UI or engine code.
 */
export interface ProgressRepository {
  load(): Promise<Profile | null>
  save(p: Profile): Promise<void>
  clear(): Promise<void>
}

const KEY = 'knowledge-universe/profile'

export function parseProfile(raw: string | null): Profile | null {
  if (!raw) return null
  try {
    const p = JSON.parse(raw)
    if (p?.version !== 1 || typeof p.records !== 'object' || !p.records) return null
    return { ...emptyProfile(), ...p }
  } catch { return null }
}

export class LocalRepository implements ProgressRepository {
  /** Set when the browser refuses storage (private mode, sandbox); progress then lasts for this visit only. */
  unavailable = false
  async load() { try { return parseProfile(localStorage.getItem(KEY)) } catch { this.unavailable = true; return null } }
  async save(p: Profile) { try { localStorage.setItem(KEY, JSON.stringify(p)) } catch { this.unavailable = true } }
  async clear() { try { localStorage.removeItem(KEY) } catch { this.unavailable = true } }
}
