import type { LambdaBenchPoint } from '../trace'
export function ComparisonChart({
  phaseChart,
  selectedPoint,
  selectedAlphabet,
  lambdaBench,
}: {
  phaseChart: {
    W: number
    H: number
    padL: number
    padR: number
    padT: number
    padB: number
    plotW: number
    plotH: number
    toX: (lambda: number) => number
    toY: (val: number) => number
    pathBF: string
    pathKMP: string
    pathBC: string
    pathBCGS: string
    sublinearY: number
    linearY: number
    quadY: number
  }
  selectedPoint: LambdaBenchPoint
  selectedAlphabet: number
  lambdaBench: LambdaBenchPoint[]
}) {
  return (
    <div className="rounded-xl border border-[var(--color-line)] bg-[var(--color-surface-2)] p-4 overflow-x-auto">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-3 text-sm">
        <div className="flex flex-wrap items-center gap-4">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-5 rounded bg-[var(--color-ink-2)] inline-block" />
            <span className="text-[var(--color-ink-2)]">BF 蛮力</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-5 rounded bg-[var(--viz-key-solid)] inline-block" />
            <span className="text-[var(--color-ink-2)]">KMP</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-5 rounded bg-[var(--viz-b-solid)] inline-block" />
            <span className="text-[var(--color-ink-2)]">BM（仅坏字符）</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-5 rounded bg-[var(--viz-a-solid)] inline-block" />
            <span className="font-semibold text-ink">BM（坏字符与好后缀）</span>
          </span>
        </div>
        <span className="font-mono text-xs text-[var(--color-ink-3)]">
          横轴：单次匹配概率 λ ∈ (0, 1] · 纵轴：每字符比对次数（对数刻度）
        </span>
      </div>
      <svg
        width={phaseChart.W}
        height={phaseChart.H}
        viewBox={`0 0 ${phaseChart.W} ${phaseChart.H}`}
        className="mx-auto max-w-full"
      >
        {[
          { x1: 0, x2: 1 / 26, fill: 'var(--viz-a-solid)', opacity: 0.18 },
          { x1: 1 / 26, x2: 1 / 10, fill: 'var(--viz-a-solid)', opacity: 0.13 },
          { x1: 1 / 10, x2: 1 / 4, fill: 'var(--viz-a-solid)', opacity: 0.09 },
          { x1: 1 / 4, x2: 0.5, fill: 'var(--viz-a-solid)', opacity: 0.055 },
          { x1: 0.5, x2: 1.0, fill: 'var(--viz-error-solid)', opacity: 0.045 },
        ].map((band, i) => (
          <rect
            key={i}
            x={phaseChart.toX(band.x1)}
            y={phaseChart.padT}
            width={phaseChart.toX(band.x2) - phaseChart.toX(band.x1)}
            height={phaseChart.plotH}
            fill={band.fill}
            opacity={band.opacity}
          />
        ))}
        {[
          {
            y: phaseChart.quadY,
            label: 'O(n·m)',
            color: 'var(--viz-error-solid)',
          },
          {
            y: phaseChart.linearY,
            label: 'O(n+m)',
            color: 'var(--viz-a-solid)',
          },
          {
            y: phaseChart.sublinearY,
            label: 'O(n/m)',
            color: 'var(--viz-a-solid)',
          },
        ].map((ref) => (
          <g key={ref.label}>
            <line
              x1={phaseChart.padL}
              y1={ref.y}
              x2={phaseChart.W - phaseChart.padR}
              y2={ref.y}
              stroke={ref.color}
              strokeWidth="1.3"
              strokeDasharray="5 4"
              opacity={0.48}
            />
            <text
              x={phaseChart.padL - 12}
              y={ref.y + 5}
              textAnchor="end"
              fontSize="15"
              fontWeight="700"
              fontFamily="Consolas, 'SimSun', monospace"
              fill={ref.color}
            >
              {ref.label}
            </text>
          </g>
        ))}
        {selectedPoint &&
          (() => {
            const selX = phaseChart.toX(selectedPoint.lambda)
            const pillW = 128
            const pillX = Math.min(
              phaseChart.W - phaseChart.padR - pillW,
              Math.max(phaseChart.padL, selX - pillW / 2),
            )
            return (
              <g>
                <line
                  x1={selX}
                  y1={phaseChart.padT}
                  x2={selX}
                  y2={phaseChart.padT + phaseChart.plotH}
                  stroke="var(--viz-a-solid)"
                  strokeWidth="2.2"
                  strokeDasharray="4 3"
                />
                <rect x={pillX} y={4} width={pillW} height={26} rx={6} fill="var(--viz-a-solid)" />
                <text
                  x={pillX + pillW / 2}
                  y={17}
                  textAnchor="middle"
                  dominantBaseline="central"
                  fontSize="14"
                  fontWeight="700"
                  fill="var(--color-surface)"
                  fontFamily="Consolas, 'SimSun', monospace"
                >
                  当前 s = {selectedAlphabet}
                </text>
              </g>
            )
          })()}
        <line
          x1={phaseChart.padL}
          y1={phaseChart.padT}
          x2={phaseChart.padL}
          y2={phaseChart.padT + phaseChart.plotH}
          stroke="var(--viz-a-text)"
          strokeWidth="1.6"
        />
        <line
          x1={phaseChart.padL}
          y1={phaseChart.padT + phaseChart.plotH}
          x2={phaseChart.W - phaseChart.padR}
          y2={phaseChart.padT + phaseChart.plotH}
          stroke="var(--viz-a-text)"
          strokeWidth="1.6"
        />
        {[
          { v: 0, lbl: '0' },
          { v: 0.25, lbl: '0.25 (DNA)' },
          { v: 0.5, lbl: '0.5 (二进制)' },
          { v: 1.0, lbl: '1.0' },
        ].map((tick) => (
          <g key={tick.v}>
            <line
              x1={phaseChart.toX(tick.v)}
              y1={phaseChart.padT + phaseChart.plotH}
              x2={phaseChart.toX(tick.v)}
              y2={phaseChart.padT + phaseChart.plotH + 6}
              stroke="var(--viz-a-text)"
              strokeWidth="1.4"
            />
            <text
              x={phaseChart.toX(tick.v)}
              y={phaseChart.padT + phaseChart.plotH + 26}
              textAnchor="middle"
              fontSize="15"
              fill="var(--viz-a-text)"
            >
              {tick.lbl}
            </text>
          </g>
        ))}
        <polyline points={phaseChart.pathBF} fill="none" stroke="var(--color-ink-2)" strokeWidth="2.5" />
        <polyline points={phaseChart.pathKMP} fill="none" stroke="var(--viz-key-solid)" strokeWidth="2.8" />
        <polyline points={phaseChart.pathBC} fill="none" stroke="var(--viz-b-solid)" strokeWidth="3" />
        <polyline points={phaseChart.pathBCGS} fill="none" stroke="var(--viz-a-solid)" strokeWidth="3.4" />
        {lambdaBench.map((pt, idx) => {
          const cx = phaseChart.toX(pt.lambda)
          const isSel = pt.alphabetSize === selectedAlphabet
          return (
            <g key={idx}>
              <circle cx={cx} cy={phaseChart.toY(pt.bfPerChar)} r={isSel ? 5.5 : 3.2} fill="var(--color-ink-2)" />
              <circle
                cx={cx}
                cy={phaseChart.toY(pt.kmpPerChar)}
                r={isSel ? 5.5 : 3.2}
                fill="var(--viz-key-solid)"
              />
              <circle
                cx={cx}
                cy={phaseChart.toY(pt.bmBcPerChar)}
                r={isSel ? 5.5 : 3.2}
                fill="var(--viz-b-solid)"
              />
              <circle
                cx={cx}
                cy={phaseChart.toY(pt.bmBcGsPerChar)}
                r={isSel ? 6 : 3.8}
                fill="var(--viz-a-solid)"
              />
            </g>
          )
        })}
        {(() => {
          const last = lambdaBench[lambdaBench.length - 1]
          if (!last) return null
          const xLbl = phaseChart.W - phaseChart.padR + 12
          const rawYs = [
            {
              name: 'BF',
              y: phaseChart.toY(last.bfPerChar),
              color: 'var(--color-ink-2)',
            },
            {
              name: 'BM-BC',
              y: phaseChart.toY(last.bmBcPerChar),
              color: 'var(--viz-b-text)',
            },
            {
              name: 'KMP',
              y: phaseChart.toY(last.kmpPerChar),
              color: 'var(--viz-key-solid)',
            },
            {
              name: 'BM-BC+GS',
              y: phaseChart.toY(last.bmBcGsPerChar),
              color: 'var(--viz-a-solid)',
            },
          ].sort((a, b) => a.y - b.y)
          const minSep = 25
          for (let i = 1; i < rawYs.length; i++) {
            if (rawYs[i].y - rawYs[i - 1].y < minSep) {
              rawYs[i].y = rawYs[i - 1].y + minSep
            }
          }
          const maxBottom = phaseChart.padT + phaseChart.plotH + 4
          if (rawYs[rawYs.length - 1].y > maxBottom) {
            const shiftUp = rawYs[rawYs.length - 1].y - maxBottom
            for (const item of rawYs) item.y -= shiftUp
          }
          return rawYs.map((item) => (
            <text key={item.name} x={xLbl} y={item.y + 5} fontSize="15" fontWeight="700" fill={item.color}>
              {item.name}
            </text>
          ))
        })()}
      </svg>
    </div>
  )
}
