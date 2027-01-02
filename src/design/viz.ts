export const tones = ['default', 'a', 'b', 'key', 'done', 'muted', 'error', 'rb-red', 'rb-black'] as const
export type Tone = (typeof tones)[number]
export type Ring = 'focus' | 'compare' | 'violation'
export const TONE = Object.fromEntries(
  tones.map((t) => [
    t,
    Object.fromEntries(['fill', 'stroke', 'text', 'solid'].map((k) => [k, 'var(--viz-' + t + '-' + k + ')'])),
  ]),
) as Record<Tone, Record<'fill' | 'stroke' | 'text' | 'solid', string>>
export const ink = 'var(--color-ink)',
  edge = 'var(--edge)',
  paper = 'var(--color-surface)'
