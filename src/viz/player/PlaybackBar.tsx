import { Play, Pause, SkipBack, SkipForward, ChevronLeft, ChevronRight, RotateCcw } from 'lucide-react'
import type { Player } from './useTracePlayer'
import { IconButton } from '../../ui/Controls'
import { useState } from 'react'
export function PlaybackBar({ p }: { p: Player }) {
  const { last, index, playing } = p
  const [hover, set] = useState<number | null>(null)
  return (
    <div className="playbar" data-player="">
      <div className="transport">
        <IconButton label="回到开头" disabled={!index} onClick={() => p.seek(0)}>
          <SkipBack />
        </IconButton>
        <IconButton label="上一步" disabled={!index} onClick={() => p.seek(index - 1, false)}>
          <ChevronLeft />
        </IconButton>
        <button className="primary" disabled={!last} onClick={p.toggle}>
          {playing ? <Pause /> : index === last ? <RotateCcw /> : <Play fill="currentColor" />}
          {playing ? '暂停' : index === last ? '重播' : '播放'}
        </button>
        <IconButton label="下一步" disabled={index === last} onClick={() => p.seek(index + 1, false)}>
          <ChevronRight />
        </IconButton>
        <IconButton label="跳到结尾" disabled={index === last} onClick={() => p.seek(last)}>
          <SkipForward />
        </IconButton>
      </div>
      <div
        className="scrub"
        onPointerMove={(e) => {
          const b = e.currentTarget.getBoundingClientRect()
          set(Math.max(0, Math.min(last, Math.round(((e.clientX - b.left) / b.width) * last))))
        }}
        onPointerLeave={() => set(null)}
      >
        <div className="rail">
          <i style={{ width: (100 * index) / (last || 1) + '%' }} />
          {p.steps.map((s, i) =>
            i && s.phase !== p.steps[i - 1].phase ? (
              <u key={i} style={{ left: (100 * (i - 0.5)) / last + '%' }} />
            ) : null,
          )}
          {p.keys.map((i) => (
            <b key={i} style={{ left: (100 * i) / (last || 1) + '%' }} />
          ))}
        </div>
        <input
          type="range"
          aria-label="跳转步骤"
          aria-valuetext={p.step.title}
          min={0}
          max={last}
          value={index}
          onPointerDown={p.pause}
          onChange={(e) => p.seek(+e.target.value)}
        />
        {hover != null && p.steps[hover] && (
          <span>
            {hover + 1} · {p.steps[hover].phase}　{p.steps[hover].title}
          </span>
        )}
      </div>
      <span className="stepno mono">
        {index + 1} / {last + 1}
      </span>
      <select aria-label="播放倍速" value={p.speed} onChange={(e) => p.setSpeed(+e.target.value)}>
        {p.speeds.map((s) => (
          <option value={s} key={s}>
            {s}×
          </option>
        ))}
      </select>
    </div>
  )
}
