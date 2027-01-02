import { useMemo, useState } from 'react'
import { TrendingDown } from 'lucide-react'
import { MathFormula } from '../../../../ui/MathFormula'
function formatTickValue(v: number): string {
  if (v >= 1000) {
    const k = v / 1000
    return Number.isInteger(k) ? `${k}k` : `${k.toFixed(1)}k`
  }
  return String(v)
}
export default function Experiment() {
  const [pfsN, setPfsN] = useState<number>(80)
  const [pfsE, setPfsE] = useState<number>(480)
  const [pfsD, setPfsD] = useState<number>(8)
  const maxE = Math.floor((pfsN * (pfsN - 1)) / 2)
  const clampedE = Math.max(pfsN, Math.min(maxE, pfsE))
  const theoreticalDStar = Math.max(2, Math.round(clampedE / pfsN + 2))
  const maxPlotD = Math.max(20, Math.min(72, Math.ceil(theoreticalDStar * 2.4) + 4))
  const clampedD = Math.max(2, Math.min(maxPlotD, pfsD))
  const pfsChart = useMemo(() => {
    const pts: {
      d: number
      delMax: number
      increase: number
      total: number
    }[] = []
    for (let dVal = 2; dVal <= maxPlotD; dVal++) {
      const logDn = Math.log(pfsN) / Math.log(dVal)
      const delMax = pfsN * dVal * logDn
      const increase = clampedE * logDn
      pts.push({ d: dVal, delMax, increase, total: delMax + increase })
    }
    const maxY = Math.max(...pts.map((p) => p.total), 1)
    const minTotalPt = pts.reduce((best, p) => (p.total < best.total ? p : best), pts[0])
    const starPt = pts.find((p) => p.d === theoreticalDStar) ?? minTotalPt
    const curPt = pts.find((p) => p.d === clampedD) ?? pts[0]
    const binPt = pts[0]
    return { pts, maxY, minTotalPt, starPt, curPt, binPt }
  }, [pfsN, clampedE, maxPlotD, theoreticalDStar, clampedD])
  return (
    <div className="proof">
      <div className="space-y-5">
        <div className="rounded-xl border border-[var(--color-line)] bg-white p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-1">
              <h3 className="text-base font-semibold text-[var(--color-ink)] inline-flex items-center gap-2">
                <TrendingDown className="h-4 w-4 text-[var(--color-ink)]" />图 PFS 最优分叉度{' '}
                <MathFormula tex="d^* \approx e/n + 2" /> 交互代价曲线
              </h3>
              <p className="text-sm sm:text-base leading-7 text-[var(--color-ink-2)]">
                调节图的顶点数 <MathFormula tex="n" />
                、边数 <MathFormula tex="e" /> 与多叉堆分叉度 <MathFormula tex="d" />
                ，观察下滤代价与上滤代价如何此消彼长并在谷底达到平衡。
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-1.5 text-xs sm:text-sm">
              <button
                type="button"
                onClick={() => {
                  const nextE = Math.min(maxE, 2 * pfsN)
                  setPfsE(nextE)
                  setPfsD(Math.max(2, Math.round(nextE / pfsN + 2)))
                }}
                className="rounded-lg border border-[var(--color-line)] bg-[var(--color-surface-2)] px-2.5 py-1.5 font-medium text-[var(--color-ink-2)] hover:border-line transition"
              >
                稀疏图（e = 2n）
              </button>
              <button
                type="button"
                onClick={() => {
                  const nextE = Math.min(maxE, 10 * pfsN)
                  setPfsE(nextE)
                  setPfsD(Math.max(2, Math.round(nextE / pfsN + 2)))
                }}
                className="rounded-lg border border-[var(--color-line)] bg-[var(--color-surface-2)] px-2.5 py-1.5 font-medium text-[var(--color-ink-2)] hover:border-line transition"
              >
                中等图（e = 10n）
              </button>
              <button
                type="button"
                onClick={() => {
                  const nextE = Math.min(maxE, Math.floor((pfsN * pfsN) / 4))
                  setPfsE(nextE)
                  setPfsD(Math.max(2, Math.round(nextE / pfsN + 2)))
                }}
                className="rounded-lg border border-[var(--color-line)] bg-[var(--color-surface-2)] px-2.5 py-1.5 font-medium text-[var(--color-ink-2)] hover:border-line transition"
              >
                稠密图（e = n²/4）
              </button>
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 rounded-xl border border-[var(--color-line)] bg-[var(--color-surface-2)] p-4 text-sm">
            <div className="space-y-1.5">
              <div className="flex justify-between">
                <span className="font-semibold text-[var(--color-ink)]">顶点数 n</span>
                <span className="font-mono font-bold text-ink">{pfsN}</span>
              </div>
              <input
                type="range"
                min={20}
                max={200}
                step={5}
                value={pfsN}
                onChange={(e) => setPfsN(Number(e.target.value))}
                className="w-full h-2 accent-[var(--viz-a-solid)] cursor-pointer"
                aria-label="顶点数 n"
              />
            </div>
            <div className="space-y-1.5">
              <div className="flex justify-between">
                <span className="font-semibold text-[var(--color-ink)]">
                  边数 e（密度 e/n = {(clampedE / pfsN).toFixed(1)}）
                </span>
                <span className="font-mono font-bold text-ink">{clampedE}</span>
              </div>
              <input
                type="range"
                min={pfsN}
                max={maxE}
                step={Math.max(1, Math.floor((maxE - pfsN) / 100))}
                value={clampedE}
                onChange={(e) => setPfsE(Number(e.target.value))}
                className="w-full h-2 accent-[var(--viz-a-solid)] cursor-pointer"
                aria-label="边数 e"
              />
            </div>
            <div className="space-y-1.5">
              <div className="flex justify-between">
                <span className="font-semibold text-[var(--color-ink)]">当前观察分叉度 d</span>
                <span className="font-mono font-bold text-ink">
                  d = {clampedD}（推荐 d* = {theoreticalDStar}）
                </span>
              </div>
              <input
                type="range"
                min={2}
                max={maxPlotD}
                value={clampedD}
                onChange={(e) => setPfsD(Number(e.target.value))}
                className="w-full h-2 accent-[var(--viz-error-solid)] cursor-pointer"
                aria-label="分叉度 d"
              />
            </div>
          </div>
          <div className="overflow-x-auto rounded-xl border border-[var(--color-line)] bg-[var(--color-surface-2)] p-3">
            {(() => {
              const W = 780
              const H = 355
              const padL = 86
              const padR = 28
              const padT = 42
              const padB = 54
              const innerW = W - padL - padR
              const innerH = H - padT - padB
              const xOf = (dVal: number) => padL + ((dVal - 2) / Math.max(1, maxPlotD - 2)) * innerW
              const yOf = (val: number) => padT + innerH - (val / pfsChart.maxY) * innerH
              const polyTotal = pfsChart.pts
                .map((p) => `${xOf(p.d).toFixed(1)},${yOf(p.total).toFixed(1)}`)
                .join(' ')
              const polyDel = pfsChart.pts
                .map((p) => `${xOf(p.d).toFixed(1)},${yOf(p.delMax).toFixed(1)}`)
                .join(' ')
              const polyInc = pfsChart.pts
                .map((p) => `${xOf(p.d).toFixed(1)},${yOf(p.increase).toFixed(1)}`)
                .join(' ')
              const starX = xOf(pfsChart.starPt.d)
              const starY = yOf(pfsChart.starPt.total)
              const curX = xOf(pfsChart.curPt.d)
              const curY = yOf(pfsChart.curPt.total)
              const xTickCount = 6
              const xTicks = Array.from({ length: xTickCount + 1 }, (_, i) =>
                Math.round(2 + (i / xTickCount) * (maxPlotD - 2)),
              )
              const badgeX = Math.min(W - padR - 120, Math.max(padL + 4, starX - 60))
              return (
                <svg
                  viewBox={`0 0 ${W} ${H}`}
                  className="w-full min-w-[600px] h-auto max-w-[780px] mx-auto block select-none"
                  role="img"
                  aria-label="图 PFS 代价随分叉度 d 变化曲线"
                >
                  {[0, 0.25, 0.5, 0.75, 1].map((frac) => {
                    const y = padT + innerH * (1 - frac)
                    const v = Math.round(pfsChart.maxY * frac)
                    return (
                      <g key={frac}>
                        <line x1={padL} y1={y} x2={W - padR} y2={y} stroke="var(--color-line)" strokeWidth={1} />
                        <text
                          x={padL - 10}
                          y={y}
                          textAnchor="end"
                          dominantBaseline="central"
                          fontSize={14}
                          fill="var(--color-ink-2)"
                          fontFamily="Consolas, 'SimSun', monospace"
                        >
                          {formatTickValue(v)}
                        </text>
                      </g>
                    )
                  })}
                  <line
                    x1={padL}
                    y1={padT}
                    x2={padL}
                    y2={padT + innerH}
                    stroke="var(--viz-a-solid)"
                    strokeWidth={1.6}
                  />
                  <line
                    x1={padL}
                    y1={padT + innerH}
                    x2={W - padR}
                    y2={padT + innerH}
                    stroke="var(--viz-a-solid)"
                    strokeWidth={1.6}
                  />
                  {xTicks.map((tick, idx) => (
                    <g key={`${tick}-${idx}`}>
                      <line
                        x1={xOf(tick)}
                        y1={padT + innerH}
                        x2={xOf(tick)}
                        y2={padT + innerH + 6}
                        stroke="var(--viz-a-solid)"
                        strokeWidth={1.5}
                      />
                      <text
                        x={xOf(tick)}
                        y={padT + innerH + 22}
                        textAnchor="middle"
                        fontSize={14}
                        fill="var(--viz-a-text)"
                        fontFamily="Consolas, 'SimSun', monospace"
                      >
                        {tick}
                      </text>
                    </g>
                  ))}
                  <text
                    x={padL + innerW / 2}
                    y={H - 8}
                    textAnchor="middle"
                    fontSize={15}
                    fontWeight={600}
                    fill="var(--viz-a-text)"
                  >
                    分叉度 d
                  </text>
                  <polyline
                    points={polyDel}
                    fill="none"
                    stroke="var(--viz-key-solid)"
                    strokeWidth={2.4}
                    strokeDasharray="6 4"
                  />
                  <polyline
                    points={polyInc}
                    fill="none"
                    stroke="var(--viz-b-solid)"
                    strokeWidth={2.4}
                    strokeDasharray="6 4"
                  />
                  <polyline points={polyTotal} fill="none" stroke="var(--viz-a-solid)" strokeWidth={3.2} />
                  <line
                    x1={starX}
                    y1={padT}
                    x2={starX}
                    y2={padT + innerH}
                    stroke="var(--viz-a-solid)"
                    strokeWidth={1.8}
                    strokeDasharray="4 3"
                  />
                  <circle
                    cx={starX}
                    cy={starY}
                    r={6.5}
                    fill="var(--viz-a-solid)"
                    stroke="var(--color-surface)"
                    strokeWidth={2}
                  />
                  <rect
                    x={badgeX}
                    y={4}
                    width={120}
                    height={28}
                    rx={7}
                    fill="var(--color-surface-2)"
                    stroke="var(--viz-a-solid)"
                    strokeWidth={1.4}
                  />
                  <text
                    x={badgeX + 60}
                    y={18}
                    textAnchor="middle"
                    dominantBaseline="central"
                    fontSize={14.5}
                    fontWeight={700}
                    fill="var(--viz-a-solid)"
                    fontFamily="Consolas, 'SimSun', monospace"
                  >
                    d* = {pfsChart.starPt.d}
                  </text>
                  <circle
                    cx={curX}
                    cy={curY}
                    r={7.5}
                    fill="var(--viz-error-solid)"
                    stroke="var(--color-surface)"
                    strokeWidth={2.2}
                  />
                </svg>
              )
            })()}
            <div className="mt-3 flex flex-wrap items-center justify-center gap-5 text-xs sm:text-sm text-[var(--color-ink-2)]">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-1 w-6 rounded bg-[var(--viz-a-solid)]" />
                总代价 <MathFormula tex="T_{\text{PFS}}(d) = (nd + e)\log_d n" />
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-0.5 w-6 border-t-2 border-dashed border-[var(--viz-key-solid)]" />
                下滤 <MathFormula tex="n\cdot d\log_d n" />
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-0.5 w-6 border-t-2 border-dashed border-[var(--viz-b-solid)]" />
                上滤 <MathFormula tex="e\log_d n" />
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-3 w-3 rounded-full bg-[var(--viz-error-solid)]" />
                当前选定 d = {clampedD}
              </span>
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-sm sm:text-base">
            <div className="rounded-xl border border-line bg-surface-2 p-4">
              <div className="text-xs text-[var(--color-ink-3)]">当前选择 d = {clampedD}</div>
              <div className="font-mono text-lg font-bold text-ink mt-1">
                总代价 {Math.round(pfsChart.curPt.total)}
              </div>
              <div className="text-xs text-[var(--color-ink-2)] mt-1 font-mono">
                delMax {Math.round(pfsChart.curPt.delMax)} + increase {Math.round(pfsChart.curPt.increase)}
              </div>
            </div>
            <div className="rounded-xl border border-line bg-surface-2 p-4">
              <div className="text-xs text-[var(--color-ink-3)]">理论推荐 d* ≈ e/n + 2 = {theoreticalDStar}</div>
              <div className="font-mono text-lg font-bold text-ink mt-1">
                总代价 {Math.round(pfsChart.starPt.total)}
              </div>
              <div className="text-xs text-[var(--color-ink-2)] mt-1">
                相对二叉堆（d=2，总代价 {Math.round(pfsChart.binPt.total)}）节省{' '}
                <strong>
                  {Math.max(0, Math.round((1 - pfsChart.starPt.total / Math.max(1, pfsChart.binPt.total)) * 100))}%
                </strong>
              </div>
            </div>
            <div className="rounded-xl border border-[var(--color-line)] bg-[var(--color-surface-2)] p-4">
              <div className="text-xs text-[var(--color-ink-3)]">稀疏图与稠密图两极结论</div>
              <div className="text-sm text-[var(--color-ink-2)] leading-7 mt-1">
                稀疏图（
                <MathFormula tex="e=\Theta(n)" />
                ）取常数 <MathFormula tex="d^*" />
                ，得 <MathFormula tex="O(n\log n)" />
                ；稠密图（
                <MathFormula tex="e=\Theta(n^2)" />
                ）取 <MathFormula tex="d^*\approx n" />
                ，得 <MathFormula tex="O(n^2)=O(e)" />。
              </div>
            </div>
          </div>
          <div className="rounded-xl border border-[var(--color-line)] bg-[var(--color-surface-2)]/60 p-4 text-sm sm:text-base leading-8 text-[var(--color-ink-2)] space-y-2">
            <p>
              在邻接表表示的图上运行 PFS（例如 Dijkstra 或 Prim），累计需要 <MathFormula tex="n" /> 次{' '}
              <code>delMax</code> 与至多 <MathFormula tex="e" /> 次 <code>increase</code>
              ，总体时间表达式为：
            </p>
            <MathFormula
              display
              tex="T_{\text{PFS}}(d) = n \cdot d \log_d n + e \cdot \log_d n = (n\cdot d + e)\log_d n"
            />
            <p>
              当取 <MathFormula tex="d^* \approx e/n + 2" /> 时，括号内两项恰好量级相当（
              <MathFormula tex="nd^* \approx e + 2n" />
              ，其中 <MathFormula tex="+2" /> 确保稀疏图下仍有 <MathFormula tex="d \ge 2" />
              ），整体复杂度自适应地收敛至 <MathFormula tex="O\!\left(e\log_{e/n+2} n\right)" />
              。尤其当图为稠密图（
              <MathFormula tex="e = \Theta(n^2)" />
              ）时，
              <MathFormula tex="\log_{n} n = 1" />
              ，成功消去了二叉堆多出的 <MathFormula tex="\log n" /> 因子。
            </p>
          </div>
        </div>
      </div>
      <details className="derivation">
        <summary>展开原理与推导</summary>
        <div className="space-y-4 leading-8">
          <p className="leading-8">
            在完全二叉堆中，上滤与下滤存在一个明显的不对称：上滤每上升一层只需把元素与唯一父节点比较{' '}
            <strong>1 次</strong>
            ，而下滤每下降一层必须先在左右两个孩子中选出较大者、再与待下滤元素比较，一共需要 <strong>2 次</strong>
            比较。堆排序全程依赖下滤，比较次数的常系数因此约为 <MathFormula tex="2 n \log_2 n" />。
          </p>
          <p className="leading-8">
            <strong>锦标赛树</strong>
            换了一个思路来消除这种冗余：把全部参赛选手放在完全二叉树的叶节点上，内部节点两两决出胜者并逐层晋级，树根就是冠军。每次摘除冠军后，只要把对应的叶节点改为负无穷哨兵（懒惰删除），再沿父链自底向上重赛，每一层只需将新晋级者与另一侧的既有胜者比较{' '}
            <strong>1 次</strong>。不过，在<strong>胜者树</strong>
            里，冠军会在通往树根的路径上重复出现多次，重赛时每层都必须先去读取兄弟节点、再写回父节点，单轮要访问{' '}
            <MathFormula tex="2h" /> 个节点。
          </p>
          <p className="leading-8">
            <strong>败者树</strong>
            用“对称的结构记录互补的信息”巧妙地解决了这个问题：每个内部节点改存本场对决的
            <strong>败者</strong>
            ，同时在树顶单设一个位置存放未尝败绩的总冠军。其核心不变式在于：
            <strong>每个父节点里存放的败者，恰恰就是其兄弟子树当前的胜者</strong>
            （因为此前两棵子树的胜者在此交锋，胜者继续上行，败者留守原地）。因此当冠军出列并从对应叶位重赛时，新晋级者一路沿父链直上，在每一层无需绕访兄弟节点，只需直接与父节点中存着的既有败者比一次——输的留下、赢的继续上行。整轮仅访问{' '}
            <MathFormula tex="h" /> 个节点且仍保持每层 1 次比较，在外部排序的多路归并中非常实用。
          </p>
          <p className="leading-8">
            另一方面，当我们在图的优先级搜索（如 Dijkstra 最短路径或 Prim
            最小生成树）中使用优先级队列时，整趟算法会执行约 <MathFormula tex="n" /> 次 <code>delMax</code>
            （下滤）和至多 <MathFormula tex="e" /> 次优先级更新 <code>increase</code>
            （上滤）。如果把二叉堆拓展为每个节点有 <MathFormula tex="d" /> 个孩子的
            <strong>多叉堆（d-ary Heap）</strong>，树高压缩至 <MathFormula tex="\log_d n" />
            ，呈现出显著的<strong>读写不对称性</strong>：上滤代价随树高降至 <MathFormula tex="O(\log_d n)" />
            （上山容易），下滤却因每层要在 <MathFormula tex="d" /> 个孩子中择优而变为{' '}
            <MathFormula tex="O(d\log_d n)" />
            （下山难）。总代价 <MathFormula tex="(nd + e)\log_d n" /> 中，取{' '}
            <MathFormula tex="d^* \approx e/n + 2" /> 恰好让 <MathFormula tex="nd" /> 与 <MathFormula tex="e" />{' '}
            量级平衡，其中常数项 <MathFormula tex="+2" /> 保证即便在极稀疏图（
            <MathFormula tex="e/n" /> 很小）上也能兜底维持 <MathFormula tex="d \ge 2" />
            ，避免堆退化为单叉链表。
          </p>
        </div>
      </details>
    </div>
  )
}
