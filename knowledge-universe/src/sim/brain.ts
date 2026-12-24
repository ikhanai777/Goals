import type { Region } from '@/visuals/models'
export const REGIONS: { id: Region; name: string; does: string; note: string }[] = [
  { id: 'frontal', name: 'Frontal lobe', does: 'Planning, decisions, holding goals in mind, and voluntary movement at its rear edge.', note: 'It keeps maturing until about the mid-twenties.' },
  { id: 'parietal', name: 'Parietal lobe', does: 'Touch, body position and attention to places in space.', note: 'Damage on the right side can make people ignore the left half of the world.' },
  { id: 'temporal', name: 'Temporal lobe', does: 'Hearing, understanding words, and recognising objects and faces.', note: 'Language comprehension is on the left side in most people.' },
  { id: 'occipital', name: 'Occipital lobe', does: 'First stages of vision: edges, colours and motion.', note: 'It is at the very back, far from the eyes.' },
  { id: 'cerebellum', name: 'Cerebellum', does: 'Fine-tunes movement and timing, and helps to learn skills.', note: 'It contains most of the brain’s neurons.' },
  { id: 'brainstem', name: 'Brainstem', does: 'Breathing, heart rate, sleep and waking.', note: 'It links brain and spinal cord.' },
  { id: 'hippocampus', name: 'Hippocampus', does: 'Forms new memories of facts and events, and maps places.', note: 'Without it, old memories mostly remain but new ones do not last.' },
  { id: 'amygdala', name: 'Amygdala', does: 'Flags what matters emotionally, including possible threats.', note: 'It strengthens memories of emotional events.' },
]
export interface Task { id: string; name: string; steps: { active: Partial<Record<Region, number>>; text: string }[] }
export const TASKS: Task[] = [
  { id: 'catch', name: 'Catch a ball', steps: [{ active: { occipital: 1 }, text: 'Visual areas register an approaching object.' }, { active: { occipital: 0.5, parietal: 1 }, text: 'Parietal areas work out where it is relative to your hand.' }, { active: { parietal: 0.5, frontal: 1 }, text: 'Motor areas of the frontal lobe send the command.' }, { active: { frontal: 0.6, cerebellum: 1 }, text: 'The cerebellum corrects the timing while you move.' }] },
  { id: 'read', name: 'Read a sentence', steps: [{ active: { occipital: 1 }, text: 'Visual areas detect the strokes of the letters.' }, { active: { occipital: 0.5, temporal: 1 }, text: 'Temporal areas turn letters into words and meaning.' }, { active: { temporal: 0.7, frontal: 1 }, text: 'Frontal areas hold the sentence together and work out its grammar.' }] },
  { id: 'remember', name: 'Learn a new name', steps: [{ active: { temporal: 1 }, text: 'Temporal areas process the sound and the face.' }, { active: { frontal: 1, temporal: 0.5 }, text: 'Attention, directed by frontal areas, decides whether it gets further.' }, { active: { hippocampus: 1, temporal: 0.5 }, text: 'The hippocampus binds face, name and place into one memory.' }, { active: { hippocampus: 0.8, frontal: 0.4, temporal: 0.8 }, text: 'Later, especially during sleep, it is replayed and gradually anchored in the cortex.' }] },
  { id: 'startle', name: 'Hear a sudden bang', steps: [{ active: { brainstem: 1 }, text: 'The brainstem triggers a startle within a fraction of a second.' }, { active: { amygdala: 1, temporal: 0.5 }, text: 'The amygdala flags a possible threat, and the heart beats faster.' }, { active: { frontal: 1, amygdala: 0.4 }, text: 'Frontal areas judge that it was only a door, and calm the response.' }] },
]
/** Illustrative one-week recall model: attention gates encoding, sleep consolidates, spacing and self-testing slow forgetting. */
export function recall({ attention, sleep, sessions, testing }: { attention: number; sleep: number; sessions: number; testing: boolean }) {
  const encode = (attention / 100) ** 1.3, consolidate = 0.35 + 0.65 / (1 + Math.exp(-(sleep - 5.6) * 1.3))
  const stability = 3.2 * consolidate * (1 + 0.85 * (sessions - 1)) * (testing ? 1.7 : 1)
  return { encode: 100 * encode, consolidate: 100 * consolidate, week: 100 * encode * Math.exp(-7 / stability), curve: Array.from({ length: 29 }, (_, i) => [i / 4, 100 * encode * Math.exp(-i / 4 / stability)] as [number, number]) }
}
