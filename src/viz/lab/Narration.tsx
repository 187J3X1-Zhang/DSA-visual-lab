import { Modal } from '../../ui/Controls'
import { Maximize2 } from 'lucide-react'
import { useLayoutEffect, useRef, useState } from 'react'
import type { Player } from '../player/useTracePlayer'
import { RichText } from '../../ui/RichText'
export function Narration({ p }: { p: Player }) {
  const s = p.step,
    ref = useRef<HTMLDivElement>(null),
    body = useRef<HTMLDivElement>(null)
  const [zoom, expand] = useState(false)
  const lines = s.code.map((line, i) => (
    <div key={i} data-current={s.codeLines.includes(i + 1)}>
      <i>{i + 1}</i>
      <code>{line}</code>
    </div>
  ))
  const previous = p.steps[p.index - 1]?.vars
  useLayoutEffect(() => {
    if (body.current) body.current.scrollTop = 0
    const code = ref.current,
      active = code?.querySelector<HTMLElement>('[data-current=true]')
    if (!code || !active) return
    const align = () => {
      code.scrollTop = active.offsetTop - code.clientHeight / 2 + 12
      code.scrollLeft = 0
    }
    align()
    const resizer = new ResizeObserver(align)
    resizer.observe(code)
    return () => resizer.disconnect()
  }, [s])
  return (
    <div className="narration">
      <div className="story" ref={body}>
        <div className="between">
          <small>
            第 {p.index + 1} / {p.last + 1} 步
          </small>
          <span className="chip">{s.phase}</span>
        </div>
        <h3>{s.title}</h3>
        <p data-step-detail="">
          <RichText text={s.detail} />
        </p>
        {s.invariant && (
          <div className="invariant">
            <b>观察要点</b>　<RichText text={s.invariant} />
          </div>
        )}
        <div className="vars">
          {Object.entries(s.vars).map(([k, v]) => (
            <div key={k}>
              <span>{k}</span>
              <b key={String(v)} className={!p.jumping && previous && previous[k] !== v ? 'flash' : ''}>
                {v}
              </b>
            </div>
          ))}
        </div>
      </div>
      <details className="code" open={window.innerWidth >= 1024}>
        <summary>
          参考代码{' '}
          <button
            type="button"
            className="code-zoom"
            aria-label="放大参考代码"
            onClick={(e) => {
              e.preventDefault()
              p.pause()
              expand(true)
            }}
          >
            {s.codeId ?? 'C++'} <Maximize2 />
          </button>
        </summary>
        <div className="source" ref={ref}>
          {lines}
        </div>
      </details>
      {zoom && (
        <Modal kind="code-preview" title={'参考代码 · ' + (s.codeId ?? 'C++')} close={() => expand(false)}>
          <div
            className="source"
            ref={(el) => {
              if (el)
                requestAnimationFrame(() =>
                  el.querySelector('[data-current=true]')?.scrollIntoView({ block: 'nearest' }),
                )
            }}
          >
            {lines}
          </div>
        </Modal>
      )}
    </div>
  )
}
