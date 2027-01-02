import type { Dispatch, SetStateAction } from 'react'
import { RotateCcw } from 'lucide-react'
import { MathFormula } from '../../../../ui/MathFormula'
export function ResizeCosts({
  lambdaVal,
  setLambdaVal,
  curveGeometry,
  probeStats,
}: {
  lambdaVal: number
  setLambdaVal: Dispatch<SetStateAction<number>>
  curveGeometry: {
    w: number
    h: number
    padL: number
    padR: number
    padT: number
    padB: number
    plotW: number
    plotH: number
    yMax: number
    toX: (lam: number) => number
    toY: (val: number) => number
    paths: {
      linearUnsucc: string
      linearSucc: string
      uniformUnsucc: string
      uniformSucc: string
      chainingSucc: string
    }
  }
  probeStats: {
    linearSucc: number
    linearUnsucc: number
    uniformSucc: number
    uniformUnsucc: number
    chainingSucc: number
    chainingUnsucc: number
  }
}) {
  return (
    <div className="rounded-xl border border-[var(--color-line)] bg-white p-6 space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1.5">
          <h3 className="text-lg font-semibold text-[var(--color-ink)]">
            实验二：装填因子 <MathFormula tex="\lambda" /> 曲线与 50% 阈值分析
          </h3>
          <p className="text-sm sm:text-base leading-8 text-[var(--color-ink-2)]">
            拖动滑块改变装填因子 <MathFormula tex="\lambda \in [0.05, 0.95]" />
            ，对比线性试探、均匀双散列与独立链法在成功与不成功查找下的期望探测次数。
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="rounded-full border border-line bg-surface-2 px-3.5 py-1 font-mono text-sm font-semibold text-ink">
            <MathFormula tex={`\\lambda = ${lambdaVal.toFixed(2)}`} />
          </span>
          <button
            type="button"
            onClick={() => setLambdaVal(0.5)}
            className="inline-flex items-center gap-1 rounded-lg border border-[var(--color-line)] bg-white px-2.5 py-1 text-xs text-[var(--color-ink-2)] hover:border-line"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            回到 0.50
          </button>
        </div>
      </div>
      <div className="space-y-1.5">
        <input
          type="range"
          min={5}
          max={95}
          step={1}
          value={Math.round(lambdaVal * 100)}
          onChange={(e) => setLambdaVal(Number(e.target.value) / 100)}
          className="w-full h-2 accent-[var(--color-ink)] cursor-pointer"
        />
        <div className="flex justify-between font-mono text-xs text-[var(--color-ink-3)]">
          <span>0.05（极稀疏）</span>
          <span>0.50（重散列阈值）</span>
          <span>0.75</span>
          <span>0.95（逼近满表）</span>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs sm:text-sm text-[var(--color-ink-2)]">
        <span className="inline-flex items-center gap-2">
          <span className="w-5 border-t-2 border-dashed border-[var(--viz-error-text)]" />
          线性试探·失败 <MathFormula tex="\frac{1}{2}(1+\frac{1}{(1-\lambda)^2})" />
        </span>
        <span className="inline-flex items-center gap-2">
          <span className="w-5 border-t-2 border-[var(--viz-error-solid)]" />
          线性试探·成功 <MathFormula tex="\frac{1}{2}(1+\frac{1}{1-\lambda})" />
        </span>
        <span className="inline-flex items-center gap-2">
          <span className="w-5 border-t-2 border-dashed border-[var(--viz-a-text)]" />
          双散列/均匀·失败 <MathFormula tex="\frac{1}{1-\lambda}" />
        </span>
        <span className="inline-flex items-center gap-2">
          <span className="w-5 border-t-2 border-[var(--viz-a-solid)]" />
          双散列/均匀·成功 <MathFormula tex="\frac{1}{\lambda}\ln\frac{1}{1-\lambda}" />
        </span>
        <span className="inline-flex items-center gap-2">
          <span className="w-5 border-t-2 border-[var(--viz-key-solid)]" />
          独立链·成功 <MathFormula tex="1+\frac{\lambda}{2}" />
        </span>
      </div>
      <div className="overflow-x-auto">
        <svg viewBox={`0 0 ${curveGeometry.w} ${curveGeometry.h}`} className="w-full h-auto max-w-[700px] mx-auto">
          {[0, 2, 4, 6, 8, 10].map((yVal) => (
            <g key={yVal}>
              <line
                x1={curveGeometry.padL}
                y1={curveGeometry.toY(yVal)}
                x2={curveGeometry.padL + curveGeometry.plotW}
                y2={curveGeometry.toY(yVal)}
                stroke="var(--color-line)"
                strokeWidth="1"
              />
              <text
                x={curveGeometry.padL - 10}
                y={curveGeometry.toY(yVal) + 5}
                textAnchor="end"
                fontSize="14"
                fill="var(--color-ink-2)"
                fontFamily="Consolas, 'SimSun', monospace"
              >
                {yVal === 10 ? '10+' : yVal}
              </text>
            </g>
          ))}
          {[0.1, 0.3, 0.5, 0.7, 0.9].map((xVal) => (
            <g key={xVal}>
              <line
                x1={curveGeometry.toX(xVal)}
                y1={curveGeometry.padT}
                x2={curveGeometry.toX(xVal)}
                y2={curveGeometry.padT + curveGeometry.plotH}
                stroke={xVal === 0.5 ? 'var(--viz-a-solid)' : 'var(--color-surface-2)'}
                strokeDasharray={xVal === 0.5 ? '5 4' : undefined}
                strokeWidth={xVal === 0.5 ? 1.8 : 1}
              />
              <text
                x={curveGeometry.toX(xVal)}
                y={curveGeometry.padT + curveGeometry.plotH + 22}
                textAnchor="middle"
                fontSize="14"
                fontWeight={xVal === 0.5 ? '700' : '400'}
                fill={xVal === 0.5 ? 'var(--viz-a-solid)' : 'var(--color-ink-2)'}
                fontFamily="Consolas, 'SimSun', monospace"
              >
                {xVal.toFixed(1)}
              </text>
            </g>
          ))}
          <line
            x1={curveGeometry.padL}
            y1={curveGeometry.padT}
            x2={curveGeometry.padL}
            y2={curveGeometry.padT + curveGeometry.plotH}
            stroke="var(--color-ink-4)"
            strokeWidth="1.8"
          />
          <line
            x1={curveGeometry.padL}
            y1={curveGeometry.padT + curveGeometry.plotH}
            x2={curveGeometry.padL + curveGeometry.plotW}
            y2={curveGeometry.padT + curveGeometry.plotH}
            stroke="var(--color-ink-4)"
            strokeWidth="1.8"
          />
          <text
            x={curveGeometry.padL + curveGeometry.plotW / 2}
            y={curveGeometry.h - 6}
            textAnchor="middle"
            fontSize="14.5"
            fill="var(--viz-a-text)"
            fontFamily="Consolas, 'SimSun', monospace"
          >
            装填因子 λ（虚线为 λ = 0.50 重散列界限）
          </text>
          <text
            x={22}
            y={curveGeometry.padT + curveGeometry.plotH / 2}
            textAnchor="middle"
            fontSize="14.5"
            fill="var(--viz-a-text)"
            fontFamily="Consolas, 'SimSun', monospace"
            transform={`rotate(-90 22 ${curveGeometry.padT + curveGeometry.plotH / 2})`}
          >
            期望探测次数
          </text>
          <path
            d={curveGeometry.paths.linearUnsucc}
            fill="none"
            stroke="var(--viz-error-text)"
            strokeWidth="2.5"
            strokeDasharray="6 4"
          />
          <path d={curveGeometry.paths.linearSucc} fill="none" stroke="var(--viz-error-solid)" strokeWidth="2.7" />
          <path
            d={curveGeometry.paths.uniformUnsucc}
            fill="none"
            stroke="var(--viz-a-text)"
            strokeWidth="2.5"
            strokeDasharray="6 4"
          />
          <path d={curveGeometry.paths.uniformSucc} fill="none" stroke="var(--viz-a-solid)" strokeWidth="2.7" />
          <path d={curveGeometry.paths.chainingSucc} fill="none" stroke="var(--viz-key-solid)" strokeWidth="2.7" />
          <line
            x1={curveGeometry.toX(lambdaVal)}
            y1={curveGeometry.padT}
            x2={curveGeometry.toX(lambdaVal)}
            y2={curveGeometry.padT + curveGeometry.plotH}
            stroke="var(--color-ink-2)"
            strokeWidth="1.6"
          />
          {[
            { v: probeStats.linearUnsucc, color: 'var(--viz-error-text)' },
            { v: probeStats.linearSucc, color: 'var(--viz-error-solid)' },
            { v: probeStats.uniformUnsucc, color: 'var(--viz-a-text)' },
            { v: probeStats.uniformSucc, color: 'var(--viz-a-solid)' },
            { v: probeStats.chainingSucc, color: 'var(--viz-key-solid)' },
          ].map((pt, idx) => (
            <circle
              key={idx}
              cx={curveGeometry.toX(lambdaVal)}
              cy={curveGeometry.toY(pt.v)}
              r="5"
              fill={pt.color}
              stroke="var(--color-surface)"
              strokeWidth="1.8"
            />
          ))}
        </svg>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm sm:text-base leading-7 border-collapse">
          <thead>
            <tr className="border-b border-[var(--color-line)] text-[var(--color-ink-3)]">
              <th className="py-2 pr-4 font-semibold">冲突排解策略</th>
              <th className="py-2 pr-4 font-semibold">
                成功查找（
                <MathFormula tex={`\\lambda = ${lambdaVal.toFixed(2)}`} />）
              </th>
              <th className="py-2 pr-4 font-semibold">不成功查找</th>
              <th className="py-2 font-semibold">
                在 <MathFormula tex="\lambda = 0.50" /> 处表现
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--color-line)]">
            <tr>
              <td className="py-2.5 pr-4 font-medium text-ink">线性试探</td>
              <td className="py-2.5 pr-4 font-mono">{probeStats.linearSucc.toFixed(2)} 次</td>
              <td className="py-2.5 pr-4 font-mono text-ink">{probeStats.linearUnsucc.toFixed(2)} 次</td>
              <td className="py-2.5 font-mono text-[var(--color-ink-2)]">成功 1.50 / 失败 2.50</td>
            </tr>
            <tr>
              <td className="py-2.5 pr-4 font-medium text-ink">双散列 / 均匀散列</td>
              <td className="py-2.5 pr-4 font-mono">{probeStats.uniformSucc.toFixed(2)} 次</td>
              <td className="py-2.5 pr-4 font-mono text-ink">{probeStats.uniformUnsucc.toFixed(2)} 次</td>
              <td className="py-2.5 font-mono text-[var(--color-ink-2)]">成功 1.39 / 失败 2.00</td>
            </tr>
            <tr>
              <td className="py-2.5 pr-4 font-medium text-ink-2">独立链法（开放散列）</td>
              <td className="py-2.5 pr-4 font-mono">{probeStats.chainingSucc.toFixed(2)} 次</td>
              <td className="py-2.5 pr-4 font-mono">{probeStats.chainingUnsucc.toFixed(2)} 次</td>
              <td className="py-2.5 font-mono text-[var(--color-ink-2)]">成功 1.25 / 失败 0.50</td>
            </tr>
          </tbody>
        </table>
      </div>
      <div className="rounded-xl border border-line bg-surface-2 p-4 text-sm sm:text-base leading-8 text-[var(--color-ink-2)] space-y-2">
        <p>
          <strong className="text-ink">装填率、平均探查次数和重建成本的关系</strong>
        </p>
        <p>
          一方面，只要有效装填因子不超过 50%，即使是最简单的线性试探，成功查找的期望探测次数也不到 1.5
          次，同时享有步长为 1 的连续内存缓存优势。另一方面，每次 <code className="font-mono">rehash()</code>{' '}
          将容量设为 <MathFormula tex="M_{\text{new}} = \text{primeNLT}(4N) \ge 4N" />{' '}
          并清空全部故居，重散列结束时必有 <MathFormula tex="U = N \le M_{\text{new}}/4" />
          。要再次达到 <MathFormula tex="U > M_{\text{new}}/2" />
          ，至少需要再经历超过 <MathFormula tex="M_{\text{new}}/4" /> 次占用空宅的插入操作，因此单次{' '}
          <MathFormula tex="O(M_{\text{new}})" /> 的重建开销被均匀分摊到此前每次插入上，分摊代价仍为常数{' '}
          <MathFormula tex="O(1)" />。
        </p>
      </div>
    </div>
  )
}
