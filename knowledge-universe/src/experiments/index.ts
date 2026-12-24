import type { Experiment } from '@/types'
import { science } from './science'
import { engineering } from './engineering'
import { business } from './business'
import { mind } from './mind'
import { technology } from './technology'
import { nature } from './nature'
import { history } from './history'
import { mathematics } from './mathematics'

export const EXPERIMENTS: Experiment[] = [...science, ...engineering, ...business, ...mind, ...technology, ...nature, ...history, ...mathematics]
const byId = new Map(EXPERIMENTS.map(e => [e.id, e]))
export const experimentOf = (id: string) => byId.get(id)
