/** Shared domain types. Content, simulation and rendering all meet here and nowhere else. */

export type WorldId =
  | 'science' | 'engineering' | 'business' | 'mind'
  | 'technology' | 'nature' | 'history' | 'mathematics'

export interface World {
  id: WorldId
  name: string
  color: string
  deep: string
  tagline: string
  intro: string
  topics: string[]
}

export type LabId =
  | 'gravity' | 'cell' | 'gears' | 'neural-net' | 'business' | 'fluids'
  | 'circuits' | 'brain' | 'evolution' | 'structures' | 'probability' | 'decisions'

/** Options are authored as [text, why]; the FIRST option is always the correct one and is shuffled for display. */
export interface QuizItem {
  q: string
  kind?: 'idea' | 'scenario' | 'problem' | 'predict'
  o: [text: string, why: string][]
}

/** A labelled spot in the concept's 3D scene. The description must not give away the name. */
export type Part = [name: string, description: string, position: [number, number, number]]

export interface Concept {
  id: string
  world: WorldId
  topic: string
  title: string
  /** One-line invitation. */
  hook: string
  /** Learning objective, phrased as something the learner can do. */
  goal: string
  /** Beginner, intermediate, advanced. */
  levels: [string, string, string]
  apply: string[]
  example: string
  myths: [myth: string, truth: string][]
  /** Cause-and-effect chain in the correct order. Also used for the ordering puzzle. */
  chain: string[]
  parts: Part[]
  links: [conceptId: string, why: string][]
  quiz: QuizItem[]
  src: string[]
  /** What remains uncertain, debated or simplified here. */
  open: string
  lab?: LabId
}

export type Values = Record<string, number>

export interface Param {
  key: string
  label: string
  min: number
  max: number
  step: number
  def: number
  unit?: string
  /** Names for discrete values, e.g. material choices. */
  names?: string[]
}

export interface Output {
  key: string
  label: string
  unit?: string
  digits?: number
}

export interface Series {
  name: string
  points: [number, number][]
  dashed?: boolean
}

export type Plot =
  | { kind: 'sweep'; x: string; y: string[]; yLabel: string }
  | { kind: 'series'; xLabel: string; yLabel: string; series: (p: Values) => Series[] }

export interface Experiment {
  id: string
  title: string
  /** What to try. */
  brief: string
  params: Param[]
  out: Output[]
  model: (p: Values) => Values
  plot: Plot
  equation: string
  /** A target the learner must reach by reasoning about the model. */
  mission: { text: string; test: (o: Values, p: Values) => boolean }
  /** The relationship people usually do not expect. Revealed after the mission. */
  insight: string
  /** Simplifications, stated openly. */
  assumes: string
}

export interface JourneyStep { concept: string; why: string }
export interface Journey {
  id: string
  title: string
  color: string
  promise: string
  objectives: string[]
  prerequisites: string
  steps: JourneyStep[]
  practice: string[]
  final: { intro: string; questions: QuizItem[] }
}
