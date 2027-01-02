import type { Dispatch, SetStateAction } from 'react'
import { TrendingUp } from 'lucide-react'
import { MathFormula } from '../../../../ui/MathFormula'
export function GrowthChart({
  chartN,
  setChartN,
  growthChart,
}: {
  chartN: number
  setChartN: Dispatch<SetStateAction<number>>
  growthChart: {
    W: number
    H: number
    padL: number
    padR: number
    padT: number
    padB: number
    maxY: number
    xOf: (n: number) => number
    yOf: (val: number) => number
    sqrtPath: string
    upperPath: string
    idealPath: string
    stairPath: string
    probe: {
      x: number
      ideal: number
      fibMax: number
      upper144: number
      sqrtVal: number
    }
  }
}) {
  return (
    <div className="rounded-xl border border-[var(--color-line)] bg-white p-6 space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1.5">
          <h3 className="inline-flex items-center gap-2 text-lg font-semibold text-[var(--color-ink)]">
            <TrendingUp className="h-5 w-5 text-[var(--color-ink)]" />
            比较树高曲线　
            <MathFormula tex="\lfloor\log_2 n\rfloor" />
            、AVL 最大树高、
            <MathFormula tex="1.44\log_2 n" /> 与 <MathFormula tex="\sqrt{n}" />
          </h3>
          <p className="text-sm sm:text-base leading-8 text-[var(--color-ink-2)]">
            把节点数从 19 调到 20，表示最大树高的阶梯就会从 4 跳到 5。继续增加节点数，下一次跳跃要等到
            33。对照旁边的对数曲线，可以看到越往后，要让树高再多一层，所需的新节点也越多。
          </p>
        </div>
        <span className="rounded-full border border-[var(--color-line)] bg-[var(--color-surface-2)] px-3.5 py-1.5 font-mono text-sm font-semibold text-[var(--color-ink)]">
          节点规模 n = {chartN}
        </span>
      </div>
      <div className="space-y-1.5">
        <input
          type="range"
          min={1}
          max={1000}
          step={1}
          value={chartN}
          onChange={(e) => setChartN(Number(e.target.value))}
          className="w-full h-2 accent-[var(--color-ink)] cursor-pointer"
          aria-label="调整节点规模 n"
        />
        <div className="flex justify-between font-mono text-xs text-[var(--color-ink-3)]">
          <span>n = 1</span>
          <span>n = 250</span>
          <span>n = 500</span>
          <span>n = 750</span>
          <span>n = 1000</span>
        </div>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
        <div className="lg:col-span-8 overflow-x-auto rounded-xl border border-[var(--color-line)] bg-[var(--color-surface-2)] p-3">
          <svg
            width={growthChart.W}
            height={growthChart.H}
            viewBox={`0 0 ${growthChart.W} ${growthChart.H}`}
            className="mx-auto block max-w-full h-auto"
          >
            {[0, 8, 16, 24, 32].map((tick) => {
              const y = growthChart.yOf(tick)
              return (
                <g key={tick}>
                  <line
                    x1={growthChart.padL}
                    y1={y}
                    x2={growthChart.W - growthChart.padR}
                    y2={y}
                    stroke="var(--color-line)"
                    strokeWidth={1}
                  />
                  <text
                    x={growthChart.padL - 10}
                    y={y + 5}
                    textAnchor="end"
                    fontSize="14"
                    fontFamily="Consolas, 'SimSun', monospace"
                    fill="var(--color-ink-2)"
                  >
                    {tick}
                  </text>
                </g>
              )
            })}
            {[1, 250, 500, 750, 1000].map((nt) => {
              const x = growthChart.xOf(nt)
              return (
                <text
                  key={nt}
                  x={x}
                  y={growthChart.H - 14}
                  textAnchor="middle"
                  fontSize="14"
                  fontFamily="Consolas, 'SimSun', monospace"
                  fill="var(--color-ink-2)"
                >
                  {nt}
                </text>
              )
            })}
            <line
              x1={growthChart.padL}
              y1={growthChart.padT}
              x2={growthChart.padL}
              y2={growthChart.H - growthChart.padB}
              stroke="var(--viz-a-solid)"
              strokeWidth={1.6}
            />
            <line
              x1={growthChart.padL}
              y1={growthChart.H - growthChart.padB}
              x2={growthChart.W - growthChart.padR}
              y2={growthChart.H - growthChart.padB}
              stroke="var(--viz-a-solid)"
              strokeWidth={1.6}
            />
            <path d={growthChart.sqrtPath} fill="none" stroke="var(--viz-error-solid)" strokeWidth={2.5} />
            <path
              d={growthChart.upperPath}
              fill="none"
              stroke="var(--viz-b-solid)"
              strokeWidth={2.4}
              strokeDasharray="6 4"
            />
            <path d={growthChart.stairPath} fill="none" stroke="var(--viz-a-solid)" strokeWidth={2.7} />
            <path
              d={growthChart.idealPath}
              fill="none"
              stroke="var(--viz-key-solid)"
              strokeWidth={2.4}
              strokeDasharray="4 3"
            />
            <line
              x1={growthChart.probe.x}
              y1={growthChart.padT}
              x2={growthChart.probe.x}
              y2={growthChart.H - growthChart.padB}
              stroke="var(--viz-a-text)"
              strokeWidth={1.4}
              strokeDasharray="4 4"
            />
            <circle
              cx={growthChart.probe.x}
              cy={growthChart.yOf(growthChart.probe.sqrtVal)}
              r={5}
              fill="var(--viz-error-solid)"
            />
            <circle
              cx={growthChart.probe.x}
              cy={growthChart.yOf(growthChart.probe.upper144)}
              r={5}
              fill="var(--viz-b-solid)"
            />
            <circle
              cx={growthChart.probe.x}
              cy={growthChart.yOf(growthChart.probe.fibMax)}
              r={5}
              fill="var(--viz-a-solid)"
            />
            <circle
              cx={growthChart.probe.x}
              cy={growthChart.yOf(growthChart.probe.ideal)}
              r={5}
              fill="var(--viz-key-solid)"
            />
            <text
              x={growthChart.padL + 10}
              y={growthChart.padT - 10}
              fontSize="14"
              fontFamily="Consolas, 'SimSun', monospace"
              fill="var(--viz-a-text)"
            >
              树高 h（纵轴）随节点规模 n（横轴）的变化
            </text>
          </svg>
        </div>
        <div className="lg:col-span-4 space-y-2.5 text-sm">
          <div className="rounded-xl border border-line bg-surface-2 px-3.5 py-2.5 flex items-center justify-between">
            <span className="inline-flex items-center gap-2 font-medium text-ink">
              <span className="size-2.5 shrink-0 rounded-full bg-[var(--viz-error-solid)]" aria-hidden="true" />
              根号参考 √n
            </span>
            <span className="font-mono font-bold text-ink">{growthChart.probe.sqrtVal.toFixed(1)}</span>
          </div>
          <div className="rounded-xl border border-line bg-surface-2 px-3.5 py-2.5 flex items-center justify-between">
            <span className="inline-flex items-center gap-2 font-medium text-ink">
              <span className="size-2.5 shrink-0 rounded-full bg-[var(--viz-b-solid)]" aria-hidden="true" />
              理论渐近上界 1.44 log₂ n
            </span>
            <span className="font-mono font-bold text-ink">{growthChart.probe.upper144.toFixed(2)}</span>
          </div>
          <div className="rounded-xl border border-line bg-surface-2 px-3.5 py-2.5 flex items-center justify-between">
            <span className="inline-flex items-center gap-2 font-medium text-ink">
              <span className="size-2.5 shrink-0 rounded-full bg-[var(--viz-a-solid)]" aria-hidden="true" />
              fibAVL 实际最坏树高
            </span>
            <span className="font-mono font-bold text-ink">{growthChart.probe.fibMax}</span>
          </div>
          <div className="rounded-xl border border-line bg-surface-2 px-3.5 py-2.5 flex items-center justify-between">
            <span className="inline-flex items-center gap-2 font-medium text-ink">
              <span className="size-2.5 shrink-0 rounded-full bg-[var(--viz-key-solid)]" aria-hidden="true" />
              理想平衡下界 ⌊log₂ n⌋
            </span>
            <span className="font-mono font-bold text-ink">{growthChart.probe.ideal}</span>
          </div>
        </div>
      </div>
    </div>
  )
}
