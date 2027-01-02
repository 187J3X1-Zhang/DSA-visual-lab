import type { Dispatch, SetStateAction } from 'react'
import { TrendingUp } from 'lucide-react'
import { MathFormula } from '../../../../ui/MathFormula'
import { catalanNumber } from '../trace'
export function HeightChart({
  labN,
  setLabN,
  chartData,
}: {
  labN: number
  setLabN: Dispatch<SetStateAction<number>>
  chartData: {
    W: number
    H: number
    padL: number
    padR: number
    padT: number
    padB: number
    plotW: number
    plotH: number
    maxH: number
    xOf: (n: number) => number
    yOf: (h: number) => number
    worstPath: string
    catalanPath: string
    randPermPath: string
    idealPath: string
    probe: {
      x: number
      worst: number
      catalan: number
      randPerm: number
      ideal: number
    }
  }
}) {
  return (
    <div className="rounded-xl border border-[var(--color-line)] bg-white p-6 space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1.5">
          <h3 className="inline-flex items-center gap-2 text-lg font-semibold text-[var(--color-ink)]">
            <TrendingUp className="h-5 w-5 text-[var(--color-ink)]" />
            四种树高增长趋势对比（拖动滑块查看规模 <MathFormula tex="n" /> 下的渐近阶曲线）
          </h3>
          <p className="text-sm sm:text-base leading-8 text-[var(--color-ink-2)]">
            现实数据往往带有局部性、分段单调性或近似周期性，既不会完全满足理想随机排列，也随时可能滑向有序退化。这正是引入平衡搜索树（如
            AVL 树）以主动维护平衡的根本原因。
          </p>
        </div>
        <span className="rounded-full border border-[var(--color-line)] bg-[var(--color-surface-2)] px-3.5 py-1.5 font-mono text-sm font-semibold text-[var(--color-ink)]">
          n = {labN}（{labN <= 12 ? `S(${labN}) = ${catalanNumber(labN).toLocaleString()}` : 'Catalan 数已超百万'}
          ）
        </span>
      </div>
      <div className="space-y-2">
        <input
          type="range"
          min={3}
          max={256}
          step={1}
          value={labN}
          onChange={(e) => setLabN(Number(e.target.value))}
          className="w-full h-2 accent-[var(--color-ink)] cursor-pointer"
          aria-label="调整节点规模 n"
        />
        <div className="flex justify-between font-mono text-xs text-[var(--color-ink-3)]">
          <span>n = 3</span>
          <span>n = 64</span>
          <span>n = 128</span>
          <span>n = 256</span>
        </div>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
        <div className="lg:col-span-8 overflow-x-auto rounded-xl border border-[var(--color-line)] bg-[var(--color-surface-2)] p-3">
          <svg
            width={chartData.W}
            height={chartData.H}
            viewBox={`0 0 ${chartData.W} ${chartData.H}`}
            className="mx-auto block max-w-full h-auto"
          >
            {[0, 15, 30, 45, 60].map((tick) => {
              const y = chartData.yOf(tick)
              return (
                <g key={tick}>
                  <line
                    x1={chartData.padL}
                    y1={y}
                    x2={chartData.W - chartData.padR}
                    y2={y}
                    stroke="var(--color-line)"
                    strokeWidth={1}
                  />
                  <text
                    x={chartData.padL - 10}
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
            {[3, 64, 128, 192, 256].map((nTick) => {
              const x = chartData.xOf(nTick)
              return (
                <text
                  key={nTick}
                  x={x}
                  y={chartData.H - 14}
                  textAnchor="middle"
                  fontSize="14"
                  fontFamily="Consolas, 'SimSun', monospace"
                  fill="var(--color-ink-2)"
                >
                  {nTick}
                </text>
              )
            })}
            <line
              x1={chartData.padL}
              y1={chartData.padT}
              x2={chartData.padL}
              y2={chartData.H - chartData.padB}
              stroke="var(--viz-a-solid)"
              strokeWidth={1.6}
            />
            <line
              x1={chartData.padL}
              y1={chartData.H - chartData.padB}
              x2={chartData.W - chartData.padR}
              y2={chartData.H - chartData.padB}
              stroke="var(--viz-a-solid)"
              strokeWidth={1.6}
            />
            <path d={chartData.worstPath} fill="none" stroke="var(--viz-error-solid)" strokeWidth={2.6} />
            <path
              d={chartData.catalanPath}
              fill="none"
              stroke="var(--viz-b-solid)"
              strokeWidth={2.4}
              strokeDasharray="6 4"
            />
            <path d={chartData.randPermPath} fill="none" stroke="var(--viz-a-solid)" strokeWidth={2.6} />
            <path
              d={chartData.idealPath}
              fill="none"
              stroke="var(--viz-key-solid)"
              strokeWidth={2.4}
              strokeDasharray="4 3"
            />
            <line
              x1={chartData.probe.x}
              y1={chartData.padT}
              x2={chartData.probe.x}
              y2={chartData.H - chartData.padB}
              stroke="var(--viz-a-text)"
              strokeWidth={1.4}
              strokeDasharray="4 4"
            />
            {chartData.probe.worst <= chartData.maxH && (
              <circle
                cx={chartData.probe.x}
                cy={chartData.yOf(chartData.probe.worst)}
                r={5}
                fill="var(--viz-error-solid)"
              />
            )}
            <circle
              cx={chartData.probe.x}
              cy={chartData.yOf(chartData.probe.catalan)}
              r={5}
              fill="var(--viz-b-solid)"
            />
            <circle
              cx={chartData.probe.x}
              cy={chartData.yOf(chartData.probe.randPerm)}
              r={5}
              fill="var(--viz-a-solid)"
            />
            <circle
              cx={chartData.probe.x}
              cy={chartData.yOf(chartData.probe.ideal)}
              r={5}
              fill="var(--viz-key-solid)"
            />
            <text
              x={chartData.padL + 10}
              y={chartData.padT - 10}
              fontSize="14"
              fontFamily="Consolas, 'SimSun', monospace"
              fill="var(--viz-a-text)"
            >
              树高 h 渐近阶曲线（纵轴截断于 60 以便对比对数与根号阶）
            </text>
          </svg>
        </div>
        <div className="lg:col-span-4 space-y-2.5 text-sm">
          <div className="rounded-xl border border-line bg-surface-2 px-3.5 py-2.5 flex items-center justify-between">
            <span className="inline-flex items-center gap-2 font-medium text-ink">
              <span className="size-2.5 shrink-0 rounded-full bg-[var(--viz-error-solid)]" aria-hidden="true" />
              最坏有序插入 (n − 1)
            </span>
            <span className="font-mono font-bold text-ink">{chartData.probe.worst}</span>
          </div>
          <div className="rounded-xl border border-line bg-surface-2 px-3.5 py-2.5 flex items-center justify-between">
            <span className="inline-flex items-center gap-2 font-medium text-ink">
              <span className="size-2.5 shrink-0 rounded-full bg-[var(--viz-b-solid)]" aria-hidden="true" />
              随机组成 Θ(√n) 参考
            </span>
            <span className="font-mono font-bold text-ink">≈ {chartData.probe.catalan.toFixed(1)}</span>
          </div>
          <div className="rounded-xl border border-line bg-surface-2 px-3.5 py-2.5 flex items-center justify-between">
            <span className="inline-flex items-center gap-2 font-medium text-ink">
              <span className="size-2.5 shrink-0 rounded-full bg-[var(--viz-a-solid)]" aria-hidden="true" />
              随机生成 Θ(log n) 参考
            </span>
            <span className="font-mono font-bold text-ink">≈ {chartData.probe.randPerm.toFixed(1)}</span>
          </div>
          <div className="rounded-xl border border-line bg-surface-2 px-3.5 py-2.5 flex items-center justify-between">
            <span className="inline-flex items-center gap-2 font-medium text-ink">
              <span className="size-2.5 shrink-0 rounded-full bg-[var(--viz-key-solid)]" aria-hidden="true" />
              理想下界 ⌊log₂ n⌋
            </span>
            <span className="font-mono font-bold text-ink">{chartData.probe.ideal}</span>
          </div>
        </div>
      </div>
    </div>
  )
}
