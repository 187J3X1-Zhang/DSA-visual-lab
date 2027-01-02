import type { ProofProps } from '../../../../lesson/types'
import { useMemo, useState } from 'react'
import { Layers, Calculator } from 'lucide-react'
import { MathFormula } from '../../../../ui/MathFormula'
import { RANGE_2D_PRESETS, buildRangeTree, type RangeTreeNode } from '../trace'
type CountingPerspective = 'point-centric' | 'level-centric'
export default function Experiment({ scene: presetId }: ProofProps) {
  const [countingView, setCountingView] = useState<CountingPerspective>('point-centric')
  const [selectedPointId, setSelectedPointId] = useState<string>(
    RANGE_2D_PRESETS.find((p) => p.id === presetId)!.points[0].id,
  )
  const [selectedDepth, setSelectedDepth] = useState<number>(2)
  const [dimD, setDimD] = useState<number>(3)
  const preset = useMemo(() => RANGE_2D_PRESETS.find((p) => p.id === presetId) ?? RANGE_2D_PRESETS[0], [presetId])
  const model = useMemo(() => buildRangeTree(preset.points), [preset.points])
  const nodesByDepth = useMemo(() => {
    const levels: RangeTreeNode[][] = Array.from({ length: model.maxDepth + 1 }, () => [])
    for (const nd of model.nodes) levels[nd.depth].push(nd)
    for (const lv of levels) lv.sort((a, b) => a.leafLo - b.leafLo)
    return levels
  }, [model])
  const nodesContainingSelectedPoint = useMemo(() => {
    const set = new Set<number>()
    for (const nd of model.nodes) {
      if (nd.yVec.some((e) => e.point.id === selectedPointId)) {
        set.add(nd.id)
      }
    }
    return set
  }, [model, selectedPointId])
  const scaleEstimate = useMemo(() => {
    const logN = 20
    const nVal = 1_000_000
    const mlstQuery = Math.pow(logN, dimD)
    const rtQuery = Math.pow(logN, dimD - 1)
    const kdQuery = Math.round(Math.pow(nVal, 1 - 1 / dimD))
    const spaceFactor = Math.pow(logN, dimD - 1)
    return { mlstQuery, rtQuery, kdQuery, spaceFactor }
  }, [dimD])
  return (
    <div className="proof">
      <div className="space-y-6">
        <div className="rounded-xl border border-[var(--color-line)] bg-white p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="inline-flex items-center gap-2 text-lg font-semibold text-[var(--color-ink)]">
              <Layers className="h-5 w-5 text-[var(--color-ink)]" />
              证明 1 · 交互式双重计数空间证明：
              <MathFormula tex="O(n\log n)" />
            </h3>
            <div className="inline-flex rounded-xl border border-[var(--color-line)] bg-[var(--color-surface-2)] p-1">
              <button
                type="button"
                onClick={() => setCountingView('point-centric')}
                className={`rounded-lg px-3 py-1.5 text-sm font-medium transition ${
                  countingView === 'point-centric'
                    ? 'bg-white text-[var(--color-ink)]  font-semibold'
                    : 'text-[var(--color-ink-2)]'
                }`}
              >
                视角 A · 以点为中心（
                <MathFormula tex="n \times O(\log n)" />）
              </button>
              <button
                type="button"
                onClick={() => setCountingView('level-centric')}
                className={`rounded-lg px-3 py-1.5 text-sm font-medium transition ${
                  countingView === 'level-centric'
                    ? 'bg-white text-[var(--color-ink)]  font-semibold'
                    : 'text-[var(--color-ink-2)]'
                }`}
              >
                视角 B · 以层为中心（
                <MathFormula tex="O(\log n) \times n" />）
              </button>
            </div>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <div className="lg:col-span-7 rounded-xl border border-[var(--color-line)] bg-[var(--color-surface-2)] p-4 space-y-3">
              {countingView === 'point-centric' ? (
                <div className="flex flex-wrap items-center gap-1.5 text-xs">
                  <span className="font-semibold text-[var(--color-ink)] mr-1">点选任意一个数据点：</span>
                  {preset.points.map((pt) => (
                    <button
                      key={pt.id}
                      type="button"
                      onClick={() => setSelectedPointId(pt.id)}
                      className={`rounded-md border px-2 py-1 font-mono font-bold transition ${
                        selectedPointId === pt.id
                          ? 'border-line bg-ink text-white'
                          : 'border-[var(--color-line)] bg-white text-[var(--color-ink-2)] hover:border-line'
                      }`}
                    >
                      {pt.id}
                    </button>
                  ))}
                </div>
              ) : (
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="font-semibold text-[var(--color-ink)]">点选任意一层深度 d：</span>
                  {nodesByDepth.map((_, d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => setSelectedDepth(d)}
                      className={`rounded-md border px-2.5 py-1 font-mono font-bold transition ${
                        selectedDepth === d
                          ? 'border-line bg-ink text-white'
                          : 'border-[var(--color-line)] bg-white text-[var(--color-ink-2)] hover:border-line'
                      }`}
                    >
                      第 {d} 层
                    </button>
                  ))}
                </div>
              )}
              <div className="space-y-1.5">
                {nodesByDepth.map((row, d) => {
                  const rowSum = row.reduce((acc, nd) => acc + nd.yVec.length, 0)
                  const isLevelSelected = countingView === 'level-centric' && selectedDepth === d
                  return (
                    <div key={d} className="flex items-center gap-2">
                      <span className="w-11 shrink-0 font-mono text-xs text-[var(--color-ink-3)]">d={d}</span>
                      <div
                        className="flex-1 grid gap-1 h-8"
                        style={{
                          gridTemplateColumns: `repeat(${model.leafIds.length}, minmax(0, 1fr))`,
                        }}
                      >
                        {row.map((nd) => {
                          const span = nd.leafHi - nd.leafLo
                          const hasPt = countingView === 'point-centric' && nodesContainingSelectedPoint.has(nd.id)
                          const cls = hasPt
                            ? 'bg-ink text-white border-line font-bold'
                            : isLevelSelected && nd.yVec.length > 0
                              ? 'bg-ink text-white border-line font-bold'
                              : nd.yVec.length === 0
                                ? 'bg-surface-2 text-ink-3 border-line'
                                : 'bg-white text-[var(--color-ink-2)] border-[var(--color-line)]'
                          return (
                            <div
                              key={nd.id}
                              style={{ gridColumn: `span ${span} / span ${span}` }}
                              className={`rounded border flex items-center justify-center font-mono text-xs ${cls}`}
                            >
                              {nd.yVec.length}
                            </div>
                          )
                        })}
                      </div>
                      <span
                        className={`w-16 shrink-0 text-right font-mono text-xs font-bold ${
                          isLevelSelected ? 'text-ink' : 'text-[var(--color-ink-3)]'
                        }`}
                      >
                        和={rowSum}
                      </span>
                    </div>
                  )
                })}
              </div>
            </div>
            <div className="lg:col-span-5 rounded-xl border border-[var(--color-line)] bg-[var(--color-surface)] p-5 space-y-3 text-sm sm:text-base leading-7 text-[var(--color-ink-2)]">
              {countingView === 'point-centric' ? (
                <>
                  <div className="font-semibold text-ink">
                    视角 A（以点为中心）：点 {selectedPointId} 共记录在{' '}
                    <span className="font-mono">{nodesContainingSelectedPoint.size}</span> 棵 y-树中
                  </div>
                  <p className="leading-7">
                    对任意一个数据点而言，它只出现在从自身叶节点通往树根的唯一祖先路径上，共{' '}
                    <MathFormula tex="h + 1 = O(\log n)" /> 个节点的 <MathFormula tex="\text{yVec}" /> 里。共有{' '}
                    <MathFormula tex={`n = ${preset.points.length}`} /> 个数据点，因此总条目数为：
                  </p>
                  <MathFormula
                    display
                    tex={`\\sum_{p \\in P} (\\text{depth}(p) + 1) = ${preset.points.length} \\times ${model.maxDepth + 1} = ${model.totalYEntries} = O(n\\log n)`}
                  />
                </>
              ) : (
                <>
                  <div className="font-semibold text-ink">
                    视角 B（以层为中心）：第 {selectedDepth} 层所有 y-树互不相交，合计恰为{' '}
                    <span className="font-mono">{preset.points.length}</span> 项
                  </div>
                  <p className="leading-7">
                    在 <MathFormula tex="x" />
                    -树的同一深度层，各子树对应的叶节点集合彼此不重不漏，合起来恰好完整划分全部{' '}
                    <MathFormula tex="n" /> 个数据点。树共有 <MathFormula tex="h + 1 = O(\log n)" />{' '}
                    层，逐层相加同样得出：
                  </p>
                  <MathFormula
                    display
                    tex={`\\sum_{d = 0}^{${model.maxDepth}} \\sum_{\\text{depth}(v)=d} |v.\\text{yVec}| = ${model.maxDepth + 1} \\times ${preset.points.length} = ${model.totalYEntries} = O(n\\log n)`}
                  />
                </>
              )}
            </div>
          </div>
        </div>
        <div className="rounded-xl border border-[var(--color-line)] bg-white p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="inline-flex items-center gap-2 text-lg font-semibold text-[var(--color-ink)]">
              <Calculator className="h-5 w-5 text-[var(--color-ink)]" />
              证明 2 · <MathFormula tex="d" /> 维空间缩放与三大结构对照
            </h3>
            <div className="flex items-center gap-2 text-sm">
              <span className="text-[var(--color-ink-2)]">
                选择维度 <MathFormula tex="d" />：
              </span>
              {[2, 3, 4, 5].map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setDimD(d)}
                  className={`rounded-lg border px-3 py-1 font-mono text-sm font-semibold transition ${
                    dimD === d
                      ? 'border-line bg-ink text-white'
                      : 'border-[var(--color-line)] bg-white text-[var(--color-ink-2)]'
                  }`}
                >
                  d = {d}
                </button>
              ))}
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm">
            <div className="rounded-xl border border-[var(--color-line)] bg-[var(--color-surface-2)] p-4 space-y-1">
              <div className="text-xs text-[var(--color-ink-3)]">d = {dimD}, n = 10⁶ 时（取 log₂ n ≈ 20）</div>
              <div className="font-semibold text-[var(--color-ink)]">多层搜索树 MLST 查询项</div>
              <div className="font-mono text-lg font-bold text-ink">
                log^{dimD} n ≈ {scaleEstimate.mlstQuery.toLocaleString()}
              </div>
            </div>
            <div className="rounded-xl border border-line bg-surface-2 p-4 space-y-1">
              <div className="text-xs text-ink">分散级联省去最后 1 维对数因子</div>
              <div className="font-semibold text-ink">范围树 Range Tree 查询项</div>
              <div className="font-mono text-lg font-bold text-ink">
                log^{dimD - 1} n ≈ {scaleEstimate.rtQuery.toLocaleString()}
              </div>
            </div>
            <div className="rounded-xl border border-line bg-surface-2 p-4 space-y-1">
              <div className="text-xs text-ink">线性空间，但随维度升高加速退化</div>
              <div className="font-semibold text-ink">kd-树查询项 n^(1−1/{dimD})</div>
              <div className="font-mono text-lg font-bold text-ink">
                ≈ {scaleEstimate.kdQuery.toLocaleString()}
              </div>
            </div>
          </div>
          <div className="overflow-x-auto rounded-xl border border-[var(--color-line)]">
            <table className="w-full text-sm sm:text-base leading-7 border-collapse">
              <thead className="bg-[var(--color-surface-2)] text-left text-[var(--color-ink)]">
                <tr>
                  <th className="px-4 py-2.5 font-semibold">
                    数据结构（
                    <MathFormula tex="d \ge 2" />）
                  </th>
                  <th className="px-4 py-2.5 font-semibold">预处理时间</th>
                  <th className="px-4 py-2.5 font-semibold">存储空间</th>
                  <th className="px-4 py-2.5 font-semibold">查询时间</th>
                  <th className="px-4 py-2.5 font-semibold">工程取舍特征</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--color-line)] text-[var(--color-ink-2)]">
                <tr>
                  <td className="px-4 py-2.5 font-medium text-[var(--color-ink)]">多层搜索树（MLST）</td>
                  <td className="px-4 py-2.5">
                    <MathFormula tex="O(n\log^{d-1} n)" />
                  </td>
                  <td className="px-4 py-2.5">
                    <MathFormula tex="O(n\log^{d-1} n)" />
                  </td>
                  <td className="px-4 py-2.5">
                    <MathFormula tex="O(r + \log^d n)" />
                  </td>
                  <td className="px-4 py-2.5">逐维嵌套构建，每多一维在时间与空间上各乘以一个对数因子</td>
                </tr>
                <tr className="bg-surface-2">
                  <td className="px-4 py-2.5 font-medium text-[var(--color-ink)]">范围树（分散级联）</td>
                  <td className="px-4 py-2.5">
                    <MathFormula tex="O(n\log^{d-1} n)" />
                  </td>
                  <td className="px-4 py-2.5">
                    <MathFormula tex="O(n\log^{d-1} n)" />
                  </td>
                  <td className="px-4 py-2.5 text-ink font-semibold">
                    <MathFormula tex="O(r + \log^{d-1} n)" />
                  </td>
                  <td className="px-4 py-2.5">
                    查询极快（低维近乎最优），但在高维时空间倍数{' '}
                    <MathFormula
                      tex={`\\log^{${dimD - 1}} n \\approx ${scaleEstimate.spaceFactor.toLocaleString()}`}
                    />{' '}
                    偏大
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-2.5 font-medium text-[var(--color-ink)]">kd-树</td>
                  <td className="px-4 py-2.5">
                    <MathFormula tex="O(n\log n)" />
                  </td>
                  <td className="px-4 py-2.5 text-ink font-semibold">
                    <MathFormula tex="O(n)" />
                  </td>
                  <td className="px-4 py-2.5 text-ink font-semibold">
                    <MathFormula tex="O(r + n^{1 - 1/d})" />
                  </td>
                  <td className="px-4 py-2.5">始终保持严格线性空间，适合内存受限的中低维几何检索</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
      <details className="derivation">
        <summary>展开原理与推导</summary>
        <div className="space-y-5 leading-8">
          <div className="space-y-3">
            <h3 className="text-lg font-semibold text-[var(--color-ink)]">
              从数轴上的两条边界路径到平面上的范围查询
            </h3>
            <p className="leading-8">
              如果只是做一维范围查询，排序数组配合二分查找再顺序遍历就能达到 <MathFormula tex="O(r + \log n)" />
              。但推广到二维平面后，如果先把 <MathFormula tex="x \in (x_1, x_2]" /> 命中的{' '}
              <MathFormula tex="r_1" /> 个点全部展开输出，再逐个检验 <MathFormula tex="y \in (y_1, y_2]" />
              ，最坏情况下 <MathFormula tex="r_1 = \Theta(n)" /> 而最终答案 <MathFormula tex="r = \Theta(1)" />
              ，算法便失去了输出敏感性。
            </p>
            <p className="leading-8">
              静态叶向平衡搜索树化解了这个瓶颈：把输入点全部放在叶子层，并在最左端补上{' '}
              <MathFormula tex="-\infty" /> 哨兵，令每个内部节点存放右子树的最小值。对 <MathFormula tex="x_1" /> 与{' '}
              <MathFormula tex="x_2" /> 分别查找，两条路径如同两把热刀沿分层蛋糕切下，在最低共同祖先{' '}
              <MathFormula tex="\text{LCA}" /> 处分叉。记住收拢口诀：
              <strong>左藤蔓向左拐时收下其右子树，右藤蔓向右拐时收下其左子树</strong>
              ——夹在两条藤蔓之间的整块规范子树合起来至多只有 <MathFormula tex="O(\log n)" />{' '}
              棵，它们互不相交且正好覆盖所有 <MathFormula tex="x" /> 命中点。这样第一阶段
              <strong>无需输出任何叶子</strong>，就能在 <MathFormula tex="O(\log n)" />{' '}
              时间内把所有候选点打包成少量整棵子树。
            </p>
          </div>
          <div className="space-y-3">
            <h3 className="text-lg font-semibold text-[var(--color-ink)]">用分散级联省去各层重复的二分查找</h3>
            <p className="leading-8">
              在多层搜索树（MLST）中，我们对锁定的 <MathFormula tex="O(\log n)" /> 棵规范子树，分别去它们关联的{' '}
              <MathFormula tex="y" />
              -有序向量里各做一次二分查找，总查询时间为 <MathFormula tex="O(r + \log^2 n)" />
              。但仔细观察会发现，这些二分查找的目标上界完全相同，都是同一个 <MathFormula tex="y_2" />。
            </p>
            <p className="leading-8">
              因为每个父节点的 <MathFormula tex="V.\text{yVec}" /> 本身就是由左右孩子的{' '}
              <MathFormula tex="L.\text{yVec}" /> 与 <MathFormula tex="R.\text{yVec}" />{' '}
              经二路归并而成的，我们只需在归并时顺手给 <MathFormula tex="V.\text{yVec}" />{' '}
              的每一项记录两个下标指针，分别指向左右孩子中不超过当前 <MathFormula tex="y" />{' '}
              值的最大元素。此后每次查询只需在 <MathFormula tex="\text{LCA}" /> 做<strong>唯一一次</strong>
              二分查找，沿左、右藤蔓每下沉一层只需 <MathFormula tex="O(1)" /> 沿捷径跳步，便直接落到每棵规范子树中{' '}
              <MathFormula tex="y \le y_2" /> 的起点，把总查询时间从 <MathFormula tex="O(r + \log^2 n)" /> 压低至{' '}
              <MathFormula tex="O(r + \log n)" />。
            </p>
          </div>
        </div>
      </details>
    </div>
  )
}
