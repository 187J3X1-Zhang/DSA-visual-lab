import type { ComponentType, ReactNode } from 'react'
export type Quiz = { prompt: string; options: string[]; answer: number; explain: string }
export type Demo = { scenario: string; variant?: string; mode?: string; at?: string }
export type Content = {
  intro: string
  cost: string
  demos: Demo[]
  ideas: string[][]
  quizzes: Quiz[]
  pitfalls: string[][]
}
export interface Lesson {
  id: string
  chapterId: string
  section: string
  codes: string
  title: string
  tagline: string
  keywords: string
  prereq?: string
  complexity: string[][]
  load: () => Promise<{ default: ComponentType; lab: Definition; content: Content }>
}
export interface Values {
  values?: number[]
  A?: number[]
  B?: number[]
  k?: number
  key?: number
  order?: number
  seed?: number
  d?: number
  modulus?: number
  text?: string
  pattern?: string
  rect?: number[]
  ops?: string
  h?: number
  slot?: number
  strategy?: string
}
export type Field = {
  name: keyof Values
  label: string
  kind: 'array' | 'int' | 'decimal' | 'str' | 'choice'
  min?: number
  max?: number
  choices?: Record<string, string>
  hint?: string
}
export interface Scenario {
  id: string
  label: string
  hint?: string
  data: Values
  variant?: string
}
export interface Frame {
  phase: string
  title: string
  detail: string
  invariant?: string
  vars: Record<string, string | number>
  code: string[]
  codeLines: number[]
  codeId?: string
  event?: 'key'
  tag?: string
  picture: ReactNode
  legend?: Partial<Record<import('../design/viz').Tone, string>>
}
export interface Mode {
  id: string
  label: string
  scenarios: Scenario[]
  variants?: Record<string, string>
  fields?: Field[]
  validate?: (v: Values) => string | undefined
  random?: (v: Values) => Values
  build: (v: Values, variant: string, id: string) => Frame[]
}
export interface ProofProps {
  values: Values
  index: number
  variant: string
  scene: string
  mode: string
  seek: (index: number) => void
  apply: (v: Values, focus?: boolean) => void
}
export interface Definition {
  modes: Mode[]
  proof: ComponentType<ProofProps>
  options?: string[]
}
export interface Config {
  mode: string
  scenario: string
  variant: string
  custom?: Values
  random?: boolean
  options?: string[]
}
export type Saved = Config & { index: number }
