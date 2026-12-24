import { create } from 'zustand'
import { emptyRecord, type ConceptRecord, type QuizAttempt } from '@/engine/mastery'
import { dayKey } from '@/engine/learner'
import { emptyProfile, LocalRepository, type Profile, type ProgressRepository } from './repository'

let repo: ProgressRepository = new LocalRepository()

interface ProgressStore extends Profile {
  ready: boolean
  open(id: string): void
  readLevel(id: string, level: number): void
  inspect(id: string, part: string): void
  predict(id: string, right: boolean): void
  mission(id: string, key: string, done?: boolean): void
  attempt(id: string, a: Omit<QuizAttempt, 'at'>): void
  startJourney(id: string): void
  finishJourney(id: string, score: number): void
  setFlag(k: 'introSeen' | 'tourDone', v: boolean): void
  reset(): void
}

const add = <T,>(xs: T[], x: T) => (xs.includes(x) ? xs : [...xs, x])

export const useProgress = create<ProgressStore>((set, get) => {
  const patch = (id: string, f: (r: ConceptRecord) => ConceptRecord, activity = true) => {
    const s = get()
    const prev = s.records[id] ?? emptyRecord(Date.now())
    const next = f(prev)
    if (next === prev && s.records[id]) return
    set({ records: { ...s.records, [id]: next }, days: activity ? add(s.days, dayKey()) : s.days, updated: Date.now() })
  }
  return {
    ...emptyProfile(),
    ready: false,
    open: id => patch(id, r => r, false),
    readLevel: (id, l) => patch(id, r => (r.levels.includes(l) ? r : { ...r, levels: [...r.levels, l] })),
    inspect: (id, p) => patch(id, r => (r.parts.includes(p) ? r : { ...r, parts: [...r.parts, p] })),
    predict: (id, ok) => patch(id, r => ({ ...r, predictions: { right: r.predictions.right + +ok, total: r.predictions.total + 1 } })),
    mission: (id, key, done = true) => patch(id, r => (r.missions.includes(key) && r.experimentDone === (r.experimentDone || done) ? r
      : { ...r, missions: add(r.missions, key), experimentDone: r.experimentDone || done })),
    attempt: (id, a) => patch(id, r => ({ ...r, attempts: [...r.attempts, { ...a, at: Date.now() }].slice(-20) })),
    startJourney: id => { if (!get().journeys[id]) set({ journeys: { ...get().journeys, [id]: { started: Date.now(), best: 0 } }, updated: Date.now() }) },
    finishJourney: (id, score) => {
      const j = get().journeys[id] ?? { started: Date.now(), best: 0 }
      set({ journeys: { ...get().journeys, [id]: { ...j, best: Math.max(j.best, score) } }, days: add(get().days, dayKey()), updated: Date.now() })
    },
    setFlag: (k, v) => set({ [k]: v, updated: Date.now() } as Partial<ProgressStore>),
    reset: () => { set({ ...emptyProfile(), introSeen: true, tourDone: true, updated: Date.now() }) },
  }
})

const snapshot = (s: ProgressStore): Profile => ({
  version: 1, records: s.records, days: s.days, journeys: s.journeys, introSeen: s.introSeen, tourDone: s.tourDone, updated: s.updated,
})

const KEYS = ['records', 'days', 'journeys', 'introSeen', 'tourDone'] as const
let stop: (() => void) | undefined
/** Load a profile from a repository and keep saving to it. */
export async function connectRepository(r: ProgressRepository = repo) {
  repo = r
  stop?.()
  const p = await r.load()
  useProgress.setState({ ...(p ?? emptyProfile()), ready: true })
  stop = useProgress.subscribe((s, prev) => { // Compare the data itself. Two changes in one millisecond share a timestamp.
    if (KEYS.some(k => s[k] !== prev[k])) void r.save(snapshot(s)) })
}
export const storageUnavailable = () => repo instanceof LocalRepository && repo.unavailable
