import { createContext, useContext, useId, type ReactNode } from 'react'
import { TONE, ink, paper, type Ring, type Tone } from '../../design/viz'
export const View = createContext({
  duration: 0,
  options: [] as string[],
  hover: '',
  pick: (_id: string) => {},
  pin: (_id: string) => {},
  zoom: 1,
})
export const useMove = () => ({
  duration: useContext(View).duration,
  ease: [0.4, 0, 0.2, 1] as [number, number, number, number],
})
export function useLink() {
  const { pin, pick } = useContext(View)
  return (id: string) => ({
    tabIndex: 0,
    role: 'button',
    onFocus: () => pick(id),
    onBlur: () => pick(''),
    onMouseEnter: () => pick(id),
    onMouseLeave: () => pick(''),
    onClick: () => pin(id),
    onKeyDown: (e: React.KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault()
        pin(id)
      }
    },
  })
}
export function Art({
  w,
  h,
  children,
  label,
  max = 1.24,
}: {
  w: number
  h: number
  children: ReactNode
  label: string
  max?: number
}) {
  return (
    <svg
      className="art"
      role="group"
      aria-label={label}
      viewBox={`0 0 ${w} ${h}`}
      width={w}
      height={h}
      data-max={max}
    >
      {children}
    </svg>
  )
}
export function RingMark({ w, h, r, ring }: { w: number; h: number; r: number; ring?: Ring }) {
  if (!ring) return null
  const violation = ring === 'violation'
  return (
    <g>
      <rect
        x={-w / 2 - 4}
        y={-h / 2 - 4}
        width={w + 8}
        height={h + 8}
        rx={r + 4}
        fill="none"
        stroke={violation ? TONE.error.solid : ink}
        strokeWidth={ring === 'compare' ? 2 : 2.5}
        strokeDasharray={ring === 'focus' ? undefined : '4 3'}
      />
      {violation && (
        <g transform={`translate(${w / 2} ${-h / 2})`}>
          <circle r="8" fill={TONE.error.solid} />
          <text y="4" fontSize="12" fill={paper}>
            !
          </text>
        </g>
      )}
    </g>
  )
}
export function Arrow({
  x,
  y,
  u,
  v,
  label,
  swap = false,
  tone = 'default',
}: {
  x: number
  y: number
  u: number
  v: number
  label?: string
  swap?: boolean
  tone?: Tone
}) {
  const id = useId(),
    color = tone === 'default' ? 'var(--arrow)' : TONE[tone].solid
  const mid = (x + u) / 2,
    top = Math.min(y, v) - Math.min(42, Math.abs(u - x) * 0.25 + 16)
  return (
    <g>
      <defs>
        <marker
          id={id}
          viewBox="0 0 8 8"
          refX={7}
          refY={4}
          markerWidth="5"
          markerHeight="5"
          orient="auto-start-reverse"
        >
          <path fill={color} d="M0 0L8 4L0 8Z" />
        </marker>
      </defs>
      <path
        d={`M${x} ${y} Q${mid} ${2 * top - y} ${u} ${v}`}
        fill="none"
        stroke={color}
        strokeWidth="1.75"
        markerStart={swap ? 'url(#' + id + ')' : undefined}
        markerEnd={'url(#' + id + ')'}
      />
      {label && (
        <text x={mid} y={top + 3} fontSize="12" stroke={paper} strokeWidth="6" paintOrder="stroke" fill={color}>
          {label}
        </text>
      )}
    </g>
  )
}
export function Figure({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <div className="figure">
      {title && <div className="figure-name">{title}</div>}
      {children}
    </div>
  )
}
