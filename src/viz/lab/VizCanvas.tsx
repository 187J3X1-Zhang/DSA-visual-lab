import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Minus, Plus, Scan } from 'lucide-react'

function useReducedMotion() {
  const [query] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)'))
  const [reduce, set] = useState(query.matches)
  useEffect(() => {
    const update = () => set(query.matches)
    query.addEventListener('change', update)
    return () => query.removeEventListener('change', update)
  }, [query])
  return reduce
}

// Fit all linked diagrams together before following the active element.
function fit(el: HTMLElement, zoom: number) {
  const frame = el.querySelector<HTMLElement>('.pictures')!
  const art = [...frame.querySelectorAll<SVGSVGElement>('svg.art')]
  if (!art.length) return
  const available = el.clientWidth - 26
  const paired = art.length >= 2 && frame.querySelectorAll('.paired .art').length === 2 && available > 530
  const boxes = art.map((svg) => svg.viewBox.baseVal)
  const widths = boxes.map(({ width }, i) =>
    Math.max(width * 0.68, Math.min(available, width * Number(art[i].dataset.max))),
  )
  frame.style.minHeight = '0'
  art.forEach((svg) => {
    svg.style.height = '0'
    svg.style.width = '0'
  })
  const space = Math.max(100, el.clientHeight - frame.offsetHeight - 4)
  if (paired && frame.querySelector('.comparison')) {
    const budget = space * (art.length === 2 ? 1 : 0.58)
    const scale = Math.min(
      1.2,
      (available - 24) / (2 * Math.max(boxes[0].width, boxes[1].width)),
      budget / Math.max(boxes[0].height, boxes[1].height),
    )
    widths[0] = boxes[0].width * scale
    widths[1] = boxes[1].width * scale
    if (boxes[2]) widths[2] = Math.min(widths[2], ((space - budget) * boxes[2].width) / boxes[2].height)
  } else if (paired) {
    const maxHeight = space - 12 - (art.length > 2 ? Math.min(155, space * 0.4) : 0)
    const plane = Math.min(available * (art.length > 2 ? 0.34 : 0.49), maxHeight, boxes[0].width)
    widths[0] = plane
    widths[1] = Math.min(available - plane - 20, (maxHeight * boxes[1].width) / boxes[1].height, boxes[1].width)
    if (art.length === 3)
      widths[2] = Math.min(widths[2], ((space - maxHeight - 16) * boxes[2].width) / boxes[2].height)
  }
  const heights = boxes.map(({ height, width }, i) => (height * widths[i]) / width)
  const scale = paired ? 1 : Math.min(1, space / heights.reduce((a, b) => a + b))
  art.forEach((svg, i) => {
    const box = boxes[i]
    const factor =
      zoom *
      Math.max(paired && art.length > 2 ? 0.39 : art.length > 1 ? 0.45 : 0.56, (scale * widths[i]) / box.width)
    svg.style.width = box.width * factor + 'px'
    svg.style.height = box.height * factor + 'px'
  })
  frame.style.removeProperty('min-height')
}

import { View } from '../primitives/common'
import { TONE, type Tone } from '../../design/viz'
import { IconButton } from '../../ui/Controls'
import type { Player } from '../player/useTracePlayer'
export function VizCanvas({ p, options }: { p: Player; options: string[] }) {
  const [hover, pick] = useState(''),
    [pinned, pin] = useState(''),
    [zoom, setZoom] = useState(1)
  const ref = useRef<HTMLDivElement>(null),
    reduced = useReducedMotion()
  const duration = p.jumping || reduced ? 0 : Math.max(0.12, Math.min(0.45, 0.45 / p.speed))
  useLayoutEffect(() => {
    const el = ref.current!
    const update = () => {
      fit(el, zoom)
      const item = el.querySelector('[data-active=true]')
      if (!item) return
      const rect = item.getBoundingClientRect(),
        canvas = el.getBoundingClientRect()
      if (rect.x < canvas.x || rect.right > canvas.right)
        el.scrollLeft += rect.x + rect.width / 2 - canvas.x - canvas.width / 2
      if (rect.y < canvas.y || rect.bottom > canvas.bottom)
        el.scrollTop += rect.y + rect.height / 2 - canvas.y - canvas.height / 2
    }
    update()
    const resize = new ResizeObserver(update)
    resize.observe(el)
    return () => resize.disconnect()
  }, [p.step, zoom, options])
  useEffect(() => {
    pick('')
    pin('')
  }, [p.step])
  return (
    <div className="viz">
      <div className="viewport" ref={ref} data-testid="lab-canvas" data-jump={!duration}>
        <div className="pictures">
          <View.Provider
            value={{
              zoom,
              hover: hover || pinned,
              pick,
              pin: (id) => pin((prev) => (prev === id ? '' : id)),
              options,
              duration,
            }}
          >
            {p.step.picture}
          </View.Provider>
        </div>
      </div>
      <div className="under">
        <div className="legend">
          {Object.entries(p.step.legend ?? {}).map(([tone, title]) => (
            <span key={tone}>
              <i style={{ background: TONE[tone as Tone].fill, borderColor: TONE[tone as Tone].stroke }} />
              {title}
            </span>
          ))}
        </div>
        <div className="actions">
          <IconButton label="缩小" onClick={() => setZoom(Math.max(0.5, zoom - 0.25))}>
            <Minus />
          </IconButton>
          <IconButton label="适应画布" onClick={() => setZoom(1)}>
            <Scan />
          </IconButton>
          <IconButton label="放大" onClick={() => setZoom(Math.min(3, zoom + 0.25))}>
            <Plus />
          </IconButton>
        </div>
      </div>
    </div>
  )
}
