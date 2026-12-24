import { lazy, type ComponentType } from 'react'
import type { LabId } from '@/types'
import type { LabProps } from './Shell'
const L: Record<LabId, ComponentType<LabProps>> = {
  gravity: lazy(() => import('./Gravity')), cell: lazy(() => import('./Cell')), gears: lazy(() => import('./Gears')), 'neural-net': lazy(() => import('./NeuralNet')), business: lazy(() => import('./Business')), fluids: lazy(() => import('./Fluids')),
  circuits: lazy(() => import('./Circuits')), brain: lazy(() => import('./BrainLab')), evolution: lazy(() => import('./Evolution')), structures: lazy(() => import('./Structures')), probability: lazy(() => import('./Probability')), decisions: lazy(() => import('./Decisions')),
}
export default function LabView(p: LabProps) { const C = L[p.concept.lab!]; return <C {...p} /> }
