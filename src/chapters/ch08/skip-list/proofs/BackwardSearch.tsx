import type { Dispatch, SetStateAction } from 'react'
import { MathFormula } from '../../../../ui/MathFormula'
import { DEFAULT_SKIPLIST_DATA } from '../trace'
export function BackwardSearch({
  backwardDemo,
  probP,
  setBackwardTargetIdx,
  backwardTargetIdx,
}: {
  backwardDemo: {
    towers: { col: number; label: string; height: number; isSentinel: boolean }[]
    maxH: number
    targetCol: number
    targetKey: number
    climbMoves: { fromCol: number; fromLv: number; toCol: number; toLv: number; kind: 'up' | 'left' }[]
    leftSteps: number
    upSteps: number
  }
  probP: 0.25 | 0.5 | 0.67
  setBackwardTargetIdx: Dispatch<SetStateAction<number>>
  backwardTargetIdx: number
}) {
  return (
    <div className="space-y-5 text-sm sm:text-base leading-8 text-[var(--color-ink-2)]">
      <p>
        要估计每一层向右走了多少步，可以把查找路径<strong>倒过来看</strong>
        （倒推爬楼）：从底层命中位置出发一路退回左上角哨兵顶层。在当前位置，如果脚下这座塔还会向上延伸（非塔顶，发生概率为{' '}
        <MathFormula tex="p" />
        ），则倒推路径立即<strong>向上爬一层</strong>；只有当当前砖块恰好是<strong>塔顶</strong>（发生概率为{' '}
        <MathFormula tex="1-p" />
        ），才不得不在同层<strong>向左退一步</strong>。
      </p>
      <p>
        换言之，同一层中连续横向跨过的节点必然是紧邻的塔顶，直到遇见下一个继续长高的非塔顶节点为止。每层访问节点数{' '}
        <MathFormula tex="Y" /> 服从几何分布 <MathFormula tex="P(Y = k) = (1-p)^{k-1} p" />
        ，期望值：
      </p>
      <MathFormula
        display
        tex="\mathbb{E}[Y] = \frac{1}{p} \quad\Longrightarrow\quad \mathbb{E}[\text{总查找步数}] = O\Bigl(\frac{1}{p}\log_{1/p} n\Bigr) = O(\log n)"
      />
      <div className="rounded-xl border border-[var(--color-line)] bg-[var(--color-surface-2)] p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
          <span className="font-semibold text-[var(--color-ink)]">
            点击任意底层关键码，演示从该点“倒推爬楼”回到顶层的路径：
          </span>
          <span className="font-mono text-xs text-ink bg-white border border-line px-3 py-1 rounded-full">
            本路径：向上 {backwardDemo.upSteps} 步 · 向左（跨塔顶） {backwardDemo.leftSteps} 步 ｜ 理论每层期望 1/p
            = {(1 / probP).toFixed(2)}
          </span>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {DEFAULT_SKIPLIST_DATA.entries.map((entry, idx) => (
            <button
              key={entry.key}
              type="button"
              onClick={() => setBackwardTargetIdx(idx)}
              className={`rounded-lg border px-3 py-1 font-mono text-xs font-bold transition ${
                backwardTargetIdx === idx
                  ? 'bg-ink text-white border-line'
                  : 'bg-white text-[var(--color-ink-2)] border-[var(--color-line)] hover:border-line'
              }`}
            >
              key = {entry.key} (h={entry.height})
            </button>
          ))}
        </div>
        <div className="overflow-x-auto">
          {(() => {
            const colW = 76
            const rowH = 48
            const bw = 44
            const bh = 30
            const padL = 60
            const padT = 26
            const svgW = padL + backwardDemo.towers.length * colW + 28
            const svgH = padT + backwardDemo.maxH * rowH + 34
            const cxOf = (c: number) => padL + c * colW + bw / 2
            const cyOf = (lv: number) => padT + (backwardDemo.maxH - 1 - lv) * rowH + bh / 2
            return (
              <svg
                viewBox={`0 0 ${svgW} ${svgH}`}
                className="w-full h-auto block select-none"
                style={{ maxHeight: '340px' }}
              >
                {Array.from({ length: backwardDemo.maxH }, (_, lv) => (
                  <text
                    key={`blv-${lv}`}
                    x={padL - 14}
                    y={cyOf(lv) + 5}
                    textAnchor="end"
                    fontSize="14.5"
                    fontWeight="600"
                    fill="var(--color-ink-2)"
                    fontFamily="Consolas, 'SimSun', monospace"
                  >
                    S
                    <tspan dy="3" fontSize="11.5">
                      {lv}
                    </tspan>
                  </text>
                ))}
                {backwardDemo.towers.map((t) =>
                  Array.from({ length: t.height }, (_, lv) => {
                    const cx = cxOf(t.col)
                    const cy = cyOf(lv)
                    const isStart = t.col === backwardDemo.targetCol && lv === 0
                    const isTop = !t.isSentinel && lv === t.height - 1
                    return (
                      <g key={`mt-${t.col}-${lv}`}>
                        <rect
                          x={cx - bw / 2}
                          y={cy - bh / 2}
                          width={bw}
                          height={bh}
                          rx="7"
                          fill={
                            isStart
                              ? 'var(--viz-a-solid)'
                              : t.isSentinel
                                ? 'var(--color-surface-2)'
                                : 'var(--color-surface)'
                          }
                          stroke={
                            isStart ? 'var(--viz-a-text)' : isTop ? 'var(--viz-error-solid)' : 'var(--color-line)'
                          }
                          strokeWidth={isStart ? 2.6 : isTop ? 2.2 : 1.6}
                        />
                        <text
                          x={cx}
                          y={cy + 5}
                          textAnchor="middle"
                          fontSize="14.5"
                          fontWeight="700"
                          fill={isStart ? 'var(--color-surface)' : 'var(--color-ink)'}
                          fontFamily="Consolas, 'SimSun', monospace"
                        >
                          {t.label}
                        </text>
                      </g>
                    )
                  }),
                )}
                {backwardDemo.climbMoves.map((mv, idx) => {
                  if (mv.kind === 'up') {
                    const cx = cxOf(mv.fromCol)
                    return (
                      <line
                        key={`cm-${idx}`}
                        x1={cx}
                        y1={cyOf(mv.fromLv) - bh / 2 - 1}
                        x2={cx}
                        y2={cyOf(mv.toLv) + bh / 2 + 5}
                        stroke="var(--viz-a-solid)"
                        strokeWidth="2.8"
                        markerEnd="url(#viz-arrow)"
                      />
                    )
                  }
                  const cy = cyOf(mv.fromLv)
                  return (
                    <line
                      key={`cm-${idx}`}
                      x1={cxOf(mv.fromCol) - bw / 2 - 1}
                      y1={cy}
                      x2={cxOf(mv.toCol) + bw / 2 + 5}
                      y2={cy}
                      stroke="var(--viz-error-solid)"
                      strokeWidth="2.8"
                      markerEnd="url(#viz-arrow)"
                    />
                  )
                })}
              </svg>
            )
          })()}
        </div>
        <div className="text-xs text-[var(--color-ink-3)] flex flex-wrap gap-4">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-ink" />
            蓝色向上箭头：当前塔未到顶，以概率 p 直接爬升一层
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-ink" />
            红色向左箭头：碰见塔顶（红框），以概率 1 − p 同层左退一步
          </span>
        </div>
      </div>
    </div>
  )
}
