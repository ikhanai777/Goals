import type { Challenge } from '@/engine/challenge'
import type { Records } from '@/engine/learner'
export interface TutorContext { concept: string | null; challenge: Challenge | null; records: Records; started: string[] }
export interface TutorTurn { from: 'you' | 'tutor'; text: string }
export interface TutorReply { text: string; concepts?: string[]; quiz?: Challenge; asks?: string[] }
/** Any tutor, rule-based or model-backed, implements this. `onText` receives the answer so far while it streams. */
export interface TutorProvider {
  id: 'local' | 'remote'
  label: string
  note: string
  ask(question: string, ctx: TutorContext, history: TutorTurn[], onText?: (soFar: string) => void): Promise<TutorReply>
}
