import type { ProofProps } from '../../../../lesson/types'
import { useMemo, useState } from 'react'
import { BarChart3 } from 'lucide-react'
import { MathFormula } from '../../../../ui/MathFormula'
import { INTERVAL_PRESETS, buildIntervalTree, buildSegmentTree, type IntervalItem } from '../trace'
function buildNestedIntervals(n: number): IntervalItem[] {
  const palette = [
    'var(--viz-a-text)',
    'var(--viz-a-solid)',
    'var(--viz-a-solid)',
    'var(--viz-a-solid)',
    'var(--viz-error-solid)',
    'var(--viz-error-text)',
    'var(--viz-error-solid)',
  ]
  return Array.from({ length: n }, (_, i) => {
    const gap = Math.max(2, Math.floor(44 / n))
    const l = 4 + i * gap
    const r = 96 - i * gap
    return {
      id: `I${i + 1}`,
      l,
      r: Math.max(l + 2, r),
      color: palette[i % palette.length],
    }
  })
}
export default function Experiment({ scene: presetId, values }: ProofProps) {
  const [selectedSegId, setSelectedSegId] = useState<string>(
    values.text ?? INTERVAL_PRESETS.find((p) => p.id === presetId)!.defaultSegId,
  )
  const [labNestedN, setLabNestedN] = useState(8)
  const preset = useMemo(() => INTERVAL_PRESETS.find((p) => p.id === presetId) ?? INTERVAL_PRESETS[0], [presetId])
  const intervals = preset.intervals
  const intervalTree = useMemo(() => buildIntervalTree(intervals), [intervals])
  const segmentTree = useMemo(() => buildSegmentTree(intervals), [intervals])
  const activeSegInterval = useMemo(
    () => intervals.find((s) => s.id === selectedSegId) ?? intervals[0],
    [intervals, selectedSegId],
  )
  const labNestedModel = useMemo(() => {
    const items = buildNestedIntervals(labNestedN)
    const st = buildSegmentTree(items)
    const it = buildIntervalTree(items)
    return {
      n: labNestedN,
      naiveLeafEntries: st.naiveLeafEntries,
      segEntries: st.totalStoredEntries,
      itEntries: it.totalListEntries,
    }
  }, [labNestedN])
  const selectedIntervalStats = segmentTree.perIntervalStats[activeSegInterval.id]
  return (
    <div className="proof">
      <div className="rounded-xl border border-[var(--color-line)] bg-white p-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="inline-flex items-center gap-2 text-lg font-semibold text-[var(--color-ink)]">
            <BarChart3 className="h-5 w-5 text-[var(--color-ink)]" />
            空间复杂度与“每层至多访问 4 个节点”交互实验室
          </h3>
          <span className="font-mono text-xs rounded-full bg-surface-2 border border-line px-3 py-1 text-ink">
            当前数据集：{preset.label}
          </span>
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="rounded-xl border border-[var(--color-line)] bg-[var(--color-surface-2)] p-5 space-y-4">
            <div className="text-sm sm:text-base font-semibold text-[var(--color-ink)]">
              1. 当前数据集的实测存储条目数对比（
              <MathFormula tex={`n = ${intervals.length}`} />）
            </div>
            {[
              {
                name: '朴素初级区间表（仅存叶子）',
                formula: '\\Omega(n^2)',
                count: segmentTree.naiveLeafEntries,
                barClass: 'bg-ink',
                note: '每段区间在所跨全部叶子各留一份复本',
              },
              {
                name: '线段树（贪心向上合并）',
                formula: 'O(n \\log n)',
                count: segmentTree.totalStoredEntries,
                barClass: 'bg-ink',
                note: '合并到高层作用域，大幅削减冗余条目',
              },
              {
                name: '区间树（L 与 R 关联表）',
                formula: 'O(n)',
                count: intervalTree.totalListEntries,
                barClass: 'bg-ink',
                note: `每段区间只在唯一节点存 2 份，精确等于 2n = ${2 * intervals.length}`,
              },
            ].map((row) => {
              const maxVal = Math.max(
                segmentTree.naiveLeafEntries,
                segmentTree.totalStoredEntries,
                intervalTree.totalListEntries,
                1,
              )
              return (
                <div key={row.name} className="space-y-1">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-medium text-[var(--color-ink)]">
                      {row.name}（<MathFormula tex={row.formula} />）
                    </span>
                    <span className="font-mono font-bold text-[var(--color-ink)]">{row.count} 条</span>
                  </div>
                  <div className="h-4 w-full rounded-full bg-surface-2 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${row.barClass}`}
                      style={{ width: `${Math.max(8, (row.count / maxVal) * 100)}%` }}
                    />
                  </div>
                  <div className="text-xs text-[var(--color-ink-3)]">{row.note}</div>
                </div>
              )
            })}
            <div className="pt-3 border-t border-[var(--color-line)] space-y-2.5">
              <div className="flex items-center justify-between text-sm">
                <span className="font-medium text-[var(--color-ink)]">
                  嵌套最坏规模实验（拖动调节 <MathFormula tex="n" />）
                </span>
                <span className="font-mono font-bold text-ink">n = {labNestedN}</span>
              </div>
              <input
                type="range"
                min={4}
                max={18}
                value={labNestedN}
                onChange={(e) => setLabNestedN(Number(e.target.value))}
                className="w-full h-2 accent-[var(--color-ink)] cursor-pointer"
              />
              <div className="grid grid-cols-3 gap-2 text-center font-mono text-xs">
                <div className="rounded-lg bg-surface-2 border border-line p-2">
                  <div className="text-ink">朴素 EI</div>
                  <div className="text-base font-bold text-ink">{labNestedModel.naiveLeafEntries}</div>
                </div>
                <div className="rounded-lg bg-surface-2 border border-line p-2">
                  <div className="text-ink">线段树</div>
                  <div className="text-base font-bold text-ink">{labNestedModel.segEntries}</div>
                </div>
                <div className="rounded-lg bg-surface-2 border border-line p-2">
                  <div className="text-ink">区间树 (2n)</div>
                  <div className="text-base font-bold text-ink">{labNestedModel.itEntries}</div>
                </div>
              </div>
            </div>
          </div>
          <div className="rounded-xl border border-[var(--color-line)] bg-[var(--color-surface-2)] p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-sm sm:text-base font-semibold text-[var(--color-ink)]">
                2. 线段树每层访问上限核验（区间 {activeSegInterval.id}）
              </span>
              <select
                value={activeSegInterval.id}
                onChange={(e) => {
                  setSelectedSegId(e.target.value)
                }}
                className="rounded-lg border border-[var(--color-line)] bg-white px-2.5 py-1 font-mono text-xs text-[var(--color-ink)]"
              >
                {intervals.map((s) => (
                  <option key={s.id} value={s.id}>
                    区间 {s.id} [{s.l}, {s.r}]
                  </option>
                ))}
              </select>
            </div>
            {selectedIntervalStats && (
              <div className="overflow-x-auto">
                <table className="w-full text-sm sm:text-base leading-7 border-collapse">
                  <thead>
                    <tr className="border-b border-[var(--color-line)] text-left text-xs text-[var(--color-ink-3)]">
                      <th className="py-1.5 pr-2">深度 d</th>
                      <th className="py-1.5 px-2">存入节点 (≤2)</th>
                      <th className="py-1.5 px-2">跨界递归 (≤2)</th>
                      <th className="py-1.5 pl-2 text-right">本层合计 (≤4)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--color-line)] font-mono text-sm">
                    {selectedIntervalStats.levelCounts.map((lv) => {
                      const total = lv.stored + lv.recursed
                      return (
                        <tr key={lv.depth}>
                          <td className="py-1.5 pr-2 text-[var(--color-ink-2)]">第 {lv.depth} 层</td>
                          <td className="py-1.5 px-2 text-ink font-semibold">{lv.stored}</td>
                          <td className="py-1.5 px-2 text-ink font-semibold">{lv.recursed}</td>
                          <td className="py-1.5 pl-2 text-right">
                            <span
                              className={`inline-flex items-center rounded-md px-2 py-0.5 text-xs font-bold ${
                                total <= 4 ? 'bg-surface-2 text-ink' : 'bg-surface-2 text-ink'
                              }`}
                            >
                              {total} ≤ 4
                            </span>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            )}
            <p className="text-sm sm:text-base leading-7 text-[var(--color-ink-2)]">
              <strong>每层至多保存两段，再沿两条边界继续分解</strong>
              同一层所有节点的作用域彼此不相交：区间 <MathFormula tex="s" /> 只有左、右两个端点，因此至多令{' '}
              <strong>2 个节点</strong>被端点切开而不得不继续向下递归；另一方面，若同层有 3 个或更多节点被存入{' '}
              <MathFormula tex="s" />
              ，其中必然有一对左右亲兄弟，这意味着它们的父亲也完全被 <MathFormula tex="s" />{' '}
              覆盖，按贪心原则早就应该合并存在父亲处而不会下沉。由此可得单次插入严格为{' '}
              <MathFormula tex="O(\log n)" />
              ，总空间为 <MathFormula tex="O(n\log n)" />。
            </p>
          </div>
        </div>
        <div className="overflow-x-auto rounded-xl border border-[var(--color-line)]">
          <table className="w-full text-sm sm:text-base leading-7 border-collapse">
            <thead className="bg-[var(--color-surface-2)] text-left text-[var(--color-ink)]">
              <tr>
                <th className="px-4 py-2.5 font-semibold">数据结构</th>
                <th className="px-4 py-2.5 font-semibold">预处理时间</th>
                <th className="px-4 py-2.5 font-semibold">存储空间</th>
                <th className="px-4 py-2.5 font-semibold">穿刺查询时间</th>
                <th className="px-4 py-2.5 font-semibold">核心机制</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--color-line)] text-[var(--color-ink-2)]">
              <tr>
                <td className="px-4 py-2.5 font-medium text-[var(--color-ink)]">朴素初级区间表</td>
                <td className="px-4 py-2.5">
                  <MathFormula tex="O(n^2)" />
                </td>
                <td className="px-4 py-2.5 text-ink font-semibold">
                  <MathFormula tex="\Omega(n^2)" />
                </td>
                <td className="px-4 py-2.5">
                  <MathFormula tex="O(r + \log n)" />
                </td>
                <td className="px-4 py-2.5">仅在底层初级区间记录命中列表，长区间造成严重冗余</td>
              </tr>
              <tr>
                <td className="px-4 py-2.5 font-medium text-[var(--color-ink)]">线段树</td>
                <td className="px-4 py-2.5">
                  <MathFormula tex="O(n\log n)" />
                </td>
                <td className="px-4 py-2.5 text-ink font-semibold">
                  <MathFormula tex="O(n\log n)" />
                </td>
                <td className="px-4 py-2.5 text-ink font-semibold">
                  <MathFormula tex="O(r + \log n)" />
                </td>
                <td className="px-4 py-2.5">高层贪心合并，查询只走单条路径且便于维护区间统计量</td>
              </tr>
              <tr className="bg-surface-2">
                <td className="px-4 py-2.5 font-medium text-[var(--color-ink)]">区间树</td>
                <td className="px-4 py-2.5">
                  <MathFormula tex="O(n\log n)" />
                </td>
                <td className="px-4 py-2.5 text-ink font-semibold">
                  <MathFormula tex="O(n)" />
                </td>
                <td className="px-4 py-2.5 text-ink font-semibold">
                  <MathFormula tex="O(r + \log n)" />
                </td>
                <td className="px-4 py-2.5">中位线三分 + 外向内有序列表，线性空间且首个失配即停</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
      <details className="derivation">
        <summary>展开原理与推导</summary>
        <div className="space-y-5 leading-8">
          <div className="space-y-3">
            <h3 className="text-lg font-semibold text-[var(--color-ink)]">
              一、区间树：先解决“有公共点”的特例，再分而治之
            </h3>
            <p className="leading-8">
              面对一组相互交叠的区间，直接按左端点排序并不能快速筛出包含 <MathFormula tex="q_x" />{' '}
              的所有区间，因为左端点很小的长区间可能早就结束了。区间树换了一个切入点：先考虑所有区间都穿过同一个点{' '}
              <MathFormula tex="m" /> 的简单情形。当 <MathFormula tex="q_x > m" /> 时，所有区间的左端点都已在{' '}
              <MathFormula tex="q_x" /> 左侧，一段区间能否被刺中，只取决于它的右端点是否够远（
              <MathFormula tex="r_i \ge q_x" />
              ）。只要提前把所有区间按<strong>由外向内</strong>的顺序分别排成两份列表——左端点升序{' '}
              <MathFormula tex="\mathcal{L}" /> 与右端点降序 <MathFormula tex="\mathcal{R}" />
              ，查询时顺次扫描，<strong>一旦遇到第一个失配区间即可立刻早停</strong>
              （后面的区间只会更靠内，绝无可能够到 <MathFormula tex="q_x" />
              ）。
            </p>
            <p className="leading-8">
              对于一般区间集，我们取所有端点的中位点 <MathFormula tex="x_{\text{mid}}" />
              ，将区间划分为严格在左的 <MathFormula tex="S_{\text{left}}" />
              、跨越中位线的 <MathFormula tex="S_{\text{mid}}" /> 与严格在右的{' '}
              <MathFormula tex="S_{\text{right}}" />
              。根节点用 <MathFormula tex="\mathcal{L}" /> 与 <MathFormula tex="\mathcal{R}" /> 两份列表存好{' '}
              <MathFormula tex="S_{\text{mid}}" />
              ，其余两类递归交给左右子树。因为{' '}
              <MathFormula tex="\max(|S_{\text{left}}|, |S_{\text{right}}|) \le n/2" />
              ，树高严格为 <MathFormula tex="O(\log n)" />
              ；且每段区间只归属于唯一节点，总空间严格是 <MathFormula tex="O(n)" />。
            </p>
          </div>
          <div className="space-y-3">
            <h3 className="text-lg font-semibold text-[var(--color-ink)]">
              二、线段树：从端点离散化到贪心向上合并
            </h3>
            <p className="leading-8">
              线段树走的是另一条思路：先把所有区间的端点排序，把整条数轴切成至多 <MathFormula tex="2n - 1" />{' '}
              段相邻端点之间的<strong>初级区间（Elementary Interval，简称 EI）</strong>
              。落在同一段初级区间内的任意查询点，答案集合完全相同。
            </p>
            <p className="leading-8">
              如果直接把每个初级区间命中的所有区间都存在叶子上，查询虽然只需 <MathFormula tex="O(r + \log n)" />
              ，但当许多长区间层层叠加时，单个区间可能横跨 <MathFormula tex="\Omega(n)" /> 个叶子，总空间会膨胀到{' '}
              <MathFormula tex="\Omega(n^2)" />
              。线段树的巧妙之处在于：以所有初级区间为叶子建一棵平衡二叉树，令每个内部节点的作用域{' '}
              <MathFormula tex="R(v)" /> 等于其子孙初级区间之并；插入区间 <MathFormula tex="s" />{' '}
              时，只要发现某高层节点满足 <MathFormula tex="R(v) \subseteq s" />
              ，就
              <strong>
                贪心地直接把 <MathFormula tex="s" /> 存入节点 <MathFormula tex="v" />
              </strong>{' '}
              而不再拆到更下层。这样一来，查询依然只需沿一条根到叶的路径输出沿途节点的预存列表，而每层至多存入 2
              个节点（否则必有亲兄弟被同时覆盖，按贪心原则早就合并存进父节点了），总空间骤降到{' '}
              <MathFormula tex="O(n\log n)" />。
            </p>
          </div>
        </div>
      </details>
    </div>
  )
}
