import type { Organelle } from '@/visuals/models'
export const ORGANELLES: { id: Organelle; name: string; job: string; analogy: string }[] = [
  { id: 'nucleus', name: 'Nucleus', job: 'Keeps the DNA and copies genes into RNA messages.', analogy: 'the library with the master plans' },
  { id: 'ribosomes', name: 'Ribosomes', job: 'Read RNA messages and join amino acids into proteins.', analogy: 'the assembly benches' },
  { id: 'er', name: 'Rough endoplasmic reticulum', job: 'Folds proteins that are bound for membranes or export.', analogy: 'the finishing hall' },
  { id: 'golgi', name: 'Golgi apparatus', job: 'Modifies, sorts and labels proteins for delivery.', analogy: 'the sorting office' },
  { id: 'vesicles', name: 'Vesicles', job: 'Small bubbles that carry cargo between compartments.', analogy: 'the delivery vans' },
  { id: 'membrane', name: 'Cell membrane', job: 'Controls what enters and leaves, and senses signals.', analogy: 'the guarded gate' },
  { id: 'mitochondria', name: 'Mitochondria', job: 'Release energy from sugar and store it as ATP.', analogy: 'the power station' },
  { id: 'lysosomes', name: 'Lysosomes', job: 'Digest worn-out parts and recycle their pieces.', analogy: 'the recycling centre' },
]
export const EXPORT_PATH: Organelle[] = ['nucleus', 'ribosomes', 'er', 'golgi', 'vesicles', 'membrane']
export type Health = Record<Organelle, number>
export const healthy = (): Health => ({ nucleus: 100, ribosomes: 100, er: 100, golgi: 100, vesicles: 100, membrane: 100, mitochondria: 100, lysosomes: 100 })
/** Secreted protein is limited by the slowest step. Energy scales the costly steps; waste slows everything. */
export function secretion(h: Health) {
  const atp = h.mitochondria / 100, waste = (1 - h.lysosomes / 100) * 0.4
  const steps: { id: Organelle; rate: number }[] = [
    { id: 'nucleus', rate: h.nucleus * (0.4 + 0.6 * atp) }, { id: 'ribosomes', rate: h.ribosomes * atp }, { id: 'er', rate: h.er * (0.3 + 0.7 * atp) },
    { id: 'golgi', rate: h.golgi * (0.5 + 0.5 * atp) }, { id: 'vesicles', rate: h.vesicles * (0.2 + 0.8 * atp) }, { id: 'membrane', rate: h.membrane },
  ]
  const slow = steps.reduce((a, b) => (b.rate < a.rate - 1e-9 ? b : a))
  return { out: slow.rate * (1 - waste), atp: atp * 100, waste: waste * 100, bottleneck: slow.id, limitedByEnergy: atp < 1 && h[slow.id] > slow.rate + 1e-9, steps }
}
