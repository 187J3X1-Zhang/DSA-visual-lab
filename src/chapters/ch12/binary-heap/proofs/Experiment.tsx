import { Chart } from '../../../../viz/primitives/Chart'
import { computeHeapifyStats } from '../trace'
const sizes = Array.from({ length: 16 }, (_, i) => (i + 1) * 8)
const costs = sizes.map((n) => computeHeapifyStats(Array.from({ length: n }, (_, i) => i)))
import { useMemo, useState } from 'react'
import { ArrowUpDown, Scale } from 'lucide-react'
import { MathFormula } from '../../../../ui/MathFormula'
export default function Experiment() {
  const [proofH, setProofH] = useState<number>(4)
  const [proofView, setProofView] = useState<'floyd' | 'naive'>('floyd')
  const proofData = useMemo(() => {
    const n = (1 << (proofH + 1)) - 1
    const rows = Array.from({ length: proofH + 1 }, (_, d) => {
      const count = 1 << d
      const height = proofH - d
      const floydWork = count * height
      const naiveWork = count * d
      return { depth: d, count, height, floydWork, naiveWork }
    })
    const floydTotal = rows.reduce((acc, r) => acc + r.floydWork, 0)
    const naiveTotal = rows.reduce((acc, r) => acc + r.naiveWork, 0)
    const maxRowWork = Math.max(1, ...rows.map((r) => (proofView === 'floyd' ? r.floydWork : r.naiveWork)))
    return { n, rows, floydTotal, naiveTotal, maxRowWork }
  }, [proofH, proofView])
  return (
    <div className="proof">
      <Chart
        x={sizes}
        label="递增输入规模 n"
        series={[
          {
            tone: 'a',
            label: 'Floyd 比较次数',
            values: costs.map((c) => c.floyd.comparisons),
          },
          {
            tone: 'b',
            label: '逐个插入比较次数',
            values: costs.map((c) => c.naive.comparisons),
          },
        ]}
      />
      <div className="space-y-5">
        <div className="rounded-xl border border-[var(--color-line)] bg-white p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1">
              <h3 className="text-base font-semibold text-[var(--color-ink)] inline-flex items-center gap-2">
                <Scale className="h-4 w-4 text-[var(--color-ink)]" />
                Floyd 建堆 <MathFormula tex="O(n)" /> 与朴素建堆 <MathFormula tex="\Theta(n\log n)" />{' '}
                对比实验室（“正堆 vs 倒堆”）
              </h3>
              <p className="text-sm sm:text-base leading-7 text-[var(--color-ink-2)]">
                拖动满二叉树高度 <MathFormula tex="h" />{' '}
                并切换两种建堆方向，观察每一层的节点数与最大位移步数如何相乘。
              </p>
            </div>
            <div className="inline-flex rounded-xl border border-[var(--color-line)] bg-[var(--color-surface-2)] p-1">
              <button
                type="button"
                onClick={() => setProofView('floyd')}
                className={`rounded-lg px-3.5 py-1.5 text-sm font-semibold transition ${
                  proofView === 'floyd' ? 'bg-white text-ink ' : 'text-[var(--color-ink-2)]'
                }`}
              >
                自底向上 Floyd（按高度）
              </button>
              <button
                type="button"
                onClick={() => setProofView('naive')}
                className={`rounded-lg px-3.5 py-1.5 text-sm font-semibold transition ${
                  proofView === 'naive' ? 'bg-white text-ink ' : 'text-[var(--color-ink-2)]'
                }`}
              >
                自顶向下朴素（按深度）
              </button>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-4 rounded-xl border border-[var(--color-line)] bg-[var(--color-surface-2)] px-4 py-3 text-sm sm:text-base">
            <span className="font-semibold text-[var(--color-ink)]">
              满二叉树高度 <MathFormula tex="h" />：
            </span>
            <input
              type="range"
              min={2}
              max={6}
              value={proofH}
              onChange={(e) => setProofH(Number(e.target.value))}
              className="flex-1 min-w-[160px] h-2 accent-[var(--viz-a-solid)] cursor-pointer"
              aria-label="满二叉树高度"
            />
            <span className="rounded-lg bg-white border border-line px-3 py-1 font-mono font-bold text-ink">
              h = {proofH}，节点总数 n = {proofData.n}
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm sm:text-base">
            <div className="rounded-xl border border-line bg-surface-2 p-4">
              <div className="text-xs text-[var(--color-ink-3)]">Floyd 高度总和 S(n)</div>
              <div className="font-mono text-xl font-bold text-ink mt-1">{proofData.floydTotal} 次下移</div>
              <div className="text-xs text-[var(--color-ink-2)] mt-0.5">
                精确等于 n − h − 1 = {proofData.n} − {proofH} − 1
              </div>
            </div>
            <div className="rounded-xl border border-line bg-surface-2 p-4">
              <div className="text-xs text-[var(--color-ink-3)]">朴素深度总和 D(n)</div>
              <div className="font-mono text-xl font-bold text-ink mt-1">{proofData.naiveTotal} 次上移</div>
              <div className="text-xs text-[var(--color-ink-2)] mt-0.5">精确等于 (h − 1)·2^(h+1) + 2</div>
            </div>
            <div className="rounded-xl border border-[var(--color-line)] bg-[var(--color-surface-2)] p-4">
              <div className="text-xs text-[var(--color-ink-3)]">最坏工作量差距 D(n) / S(n)</div>
              <div className="font-mono text-xl font-bold text-[var(--color-ink)] mt-1">
                {(proofData.naiveTotal / Math.max(1, proofData.floydTotal)).toFixed(2)} 倍
              </div>
              <div className="text-xs text-[var(--color-ink-2)] mt-0.5">树越高，底部一半节点带来的差距越明显</div>
            </div>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <div className="lg:col-span-7 space-y-2.5">
              <div className="text-sm font-semibold text-[var(--color-ink)]">
                各层工作量分解（
                {proofView === 'floyd' ? '节点数 × 节点高度 k' : '节点数 × 节点深度 d'}）
              </div>
              <div className="space-y-2">
                {proofData.rows.map((r) => {
                  const mult = proofView === 'floyd' ? r.height : r.depth
                  const work = proofView === 'floyd' ? r.floydWork : r.naiveWork
                  const pct = (work / proofData.maxRowWork) * 100
                  return (
                    <div key={r.depth} className="space-y-1">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                        <span className="font-mono text-[var(--color-ink-2)]">
                          第 {r.depth} 层（{r.count} 个节点，
                          {proofView === 'floyd' ? `高度 k=${r.height}` : `深度 d=${r.depth}`}）
                        </span>
                        <span className="font-mono font-semibold text-[var(--color-ink)]">
                          {r.count} × {mult} = {work}
                        </span>
                      </div>
                      <div className="h-5 w-full rounded-md bg-[var(--color-surface-2)] overflow-hidden">
                        <div
                          className={`h-full rounded-md transition-all ${
                            proofView === 'floyd' ? 'bg-ink' : 'bg-ink'
                          }`}
                          style={{
                            width: `${work === 0 ? 0 : Math.max(4, pct)}%`,
                          }}
                        />
                      </div>
                    </div>
                  )
                })}
              </div>
              <p className="text-sm sm:text-base leading-7 text-[var(--color-ink-2)] pt-1">
                {proofView === 'floyd'
                  ? `在自底向上建堆中，最底层共有 ${1 << proofH} 个叶节点（超过全树半数），它们的高度 k = 0，完全不需要下滤；倒数第二层的 ${1 << (proofH - 1)} 个节点最多也只下移 1 步。绝大多数节点只做极少工作，因此总和严格保持在 O(n)。`
                  : `在自顶向下建堆中，最底层 ${1 << proofH} 个叶节点的深度 d = ${proofH}，最坏情况下每个都要一路爬升 ${proofH} 层，单单这一层就贡献了 ${(1 << proofH) * proofH} 次上移，使总体代价膨胀至 Θ(n log n)。`}
              </p>
            </div>
            <div className="lg:col-span-5 rounded-xl border border-[var(--color-line)] bg-[var(--color-surface-2)] p-4 space-y-3">
              <div className="text-sm font-semibold text-[var(--color-ink)] inline-flex items-center gap-1.5">
                <ArrowUpDown className="h-4 w-4 text-[var(--color-ink)]" />
                几何直觉：正堆与倒堆
              </div>
              <svg
                viewBox="0 0 430 225"
                className="w-full h-auto block"
                role="img"
                aria-label="正堆与倒堆对比示意图"
              >
                <polygon
                  points="108,22 24,166 192,166"
                  fill={proofView === 'floyd' ? 'var(--color-surface-2)' : 'var(--color-surface-2)'}
                  stroke={proofView === 'floyd' ? 'var(--viz-a-solid)' : 'var(--color-ink-4)'}
                  strokeWidth={2.4}
                />
                <text x="108" y="106" textAnchor="middle" fontSize="16" fontWeight="700" fill="var(--viz-a-solid)">
                  Floyd 正堆
                </text>
                <text x="108" y="132" textAnchor="middle" fontSize="14" fill="var(--viz-a-text)">
                  底层宽，位移短
                </text>
                <text
                  x="108"
                  y="204"
                  textAnchor="middle"
                  fontSize="14.5"
                  fontWeight="700"
                  fill="var(--viz-a-solid)"
                  fontFamily="Consolas, 'SimSun', monospace"
                >
                  S(n) = O(n)
                </text>
                <polygon
                  points="238,22 406,22 322,166"
                  fill={proofView === 'naive' ? 'var(--color-surface-2)' : 'var(--color-surface-2)'}
                  stroke={proofView === 'naive' ? 'var(--viz-error-solid)' : 'var(--color-ink-4)'}
                  strokeWidth={2.4}
                />
                <text
                  x="322"
                  y="68"
                  textAnchor="middle"
                  fontSize="16"
                  fontWeight="700"
                  fill="var(--viz-error-text)"
                >
                  朴素倒堆
                </text>
                <text x="322" y="94" textAnchor="middle" fontSize="14" fill="var(--viz-a-text)">
                  底层宽，位移长
                </text>
                <text
                  x="322"
                  y="204"
                  textAnchor="middle"
                  fontSize="14.5"
                  fontWeight="700"
                  fill="var(--viz-error-text)"
                  fontFamily="Consolas, 'SimSun', monospace"
                >
                  D(n) = Θ(n log n)
                </text>
              </svg>
              <p className="text-sm leading-7 text-[var(--color-ink-2)]">
                把建堆顺序颠倒后，单节点代价从“正比于深度”变为“正比于高度”，人数最多的底层节点恰巧只需要最短路径。
              </p>
            </div>
          </div>
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7 rounded-xl border border-[var(--color-line)] bg-white p-6 space-y-3 text-sm sm:text-base leading-8 text-[var(--color-ink-2)]">
            <h3 className="text-base font-semibold text-[var(--color-ink)]">
              代数推导：为何所有内部节点高度之和不超过 n
            </h3>
            <p>
              不失一般性，考查高度为 <MathFormula tex="h" />
              、总规模为 <MathFormula tex="n = 2^{h+1} - 1" /> 的满二叉树。高度为 <MathFormula tex="k" />（
              <MathFormula tex="1 \le k \le h" />
              ）的内部节点共有 <MathFormula tex="2^{h-k}" /> 个，每个节点下滤至多下降 <MathFormula tex="k" />{' '}
              层，因此高度总和为：
            </p>
            <MathFormula
              display
              tex="S(n) = \sum_{k=1}^{h} k \cdot 2^{h-k} = 1\cdot 2^{h-1} + 2\cdot 2^{h-2} + \cdots + h\cdot 2^0"
            />
            <p>
              利用等比错位相减，令上式乘以 <MathFormula tex="2" /> 再减去原式：
            </p>
            <MathFormula
              display
              tex="2S(n) - S(n) = (2^h + 2^{h-1} + \cdots + 2^1) - h = (2^{h+1} - 2) - h = n - h - 1 = O(n)"
            />
            <p>反之，自顶向下上滤的深度总和为：</p>
            <MathFormula
              display
              tex="D(n) = \sum_{d=0}^{h} d \cdot 2^{d} = (h - 1)\,2^{h+1} + 2 = \Theta(n \log n)"
            />
          </div>
          <div className="lg:col-span-5 rounded-xl border border-[var(--color-line)] bg-white p-6 space-y-3">
            <h3 className="text-base font-semibold text-[var(--color-ink)]">不同满树高度下的精确对比</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm sm:text-base leading-7">
                <thead>
                  <tr className="border-b border-[var(--color-line)] text-[var(--color-ink-3)]">
                    <th className="py-2 pr-2 font-medium">高度 h</th>
                    <th className="py-2 px-2 font-medium">规模 n</th>
                    <th className="py-2 px-2 font-medium text-ink">Floyd S(n)</th>
                    <th className="py-2 pl-2 font-medium text-ink">朴素 D(n)</th>
                  </tr>
                </thead>
                <tbody className="font-mono">
                  {[2, 3, 4, 5, 6].map((hVal) => {
                    const nVal = (1 << (hVal + 1)) - 1
                    const sVal = nVal - hVal - 1
                    const dVal = (hVal - 1) * (1 << (hVal + 1)) + 2
                    const selected = hVal === proofH
                    return (
                      <tr
                        key={hVal}
                        onClick={() => setProofH(hVal)}
                        className={`border-b border-[var(--color-line)]/70 cursor-pointer transition ${
                          selected ? 'bg-surface-2 font-bold' : 'hover:bg-[var(--color-surface-2)]'
                        }`}
                      >
                        <td className="py-2 pr-2">{hVal}</td>
                        <td className="py-2 px-2">{nVal}</td>
                        <td className="py-2 px-2 text-ink">{sVal}</td>
                        <td className="py-2 pl-2 text-ink">{dVal}</td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
            <p className="text-sm leading-7 text-[var(--color-ink-3)]">
              点击表格任意行即可快速联动上方高度滑块。可见当 n = 127 时，朴素建堆最坏需要 642 步，而 Floyd 建堆仅需
              120 步。
            </p>
          </div>
        </div>
      </div>
      <details className="derivation">
        <summary>展开原理与推导</summary>
        <div className="space-y-4 leading-8">
          <p className="leading-8">
            很多应用场景只需要反复读取并取出当前优先级最高的元素，例如操作系统的任务调度、图算法中的最短路径松弛以及外部排序的多路归并。如果用平衡二叉搜索树（如
            AVL 树或红黑树）来实现优先级队列，虽然接口时间也是 <MathFormula tex="O(\log n)" />
            ，但平衡树额外维护了所有元素之间的全序关系，指针与旋转开销较高。优先级队列真正需要的仅仅是偏序关系：只要每个父节点都不小于它的孩子节点，全局最大值就必然稳居树根。
          </p>
          <p className="leading-8">
            完全二叉堆把这种偏序关系与<strong>完全二叉树</strong>
            结合起来。由于完全二叉树的节点按层次从左到右紧密排列、中间没有任何空缺，我们可以直接用一块连续数组存放所有元素，彻底省去左右孩子和父节点指针。对于任意下标{' '}
            <MathFormula tex="i" />
            ，它的父节点就是 <MathFormula tex="\lfloor (i-1)/2 \rfloor" />
            ，左右孩子分别是 <MathFormula tex="2i+1" /> 与 <MathFormula tex="2i+2" />
            ，不仅内存紧凑，而且对缓存非常友好。
          </p>
          <p className="leading-8">
            在维护堆序性时，<strong>上滤（siftUp）</strong>与<strong>下滤（siftDown）</strong>采用“
            <strong>挖空位 + 暂存备份 e</strong>
            ”的策略，而非常见的逐层两两交换（<code>swap</code>
            ）：若每上升或下降一层都做一次完整交换，需要 3 次赋值；先将待调整元素备份至局部变量 <code>e</code>
            、留出临时空位（图中标注为「空」），沿途只需单向将父节点或较大孩子填入空位（每层仅 1 次赋值），最后再把{' '}
            <code>e</code> 一次写回终点，可将元素移动次数压缩至原先的三分之一。其中上滤每层仅需 1
            次比较，下滤每层至多 2 次比较（先比较左右孩子，再与 <code>e</code> 比较）。
          </p>
          <p className="leading-8">
            基于这一结构即可构造最坏时间稳定为 <MathFormula tex="O(n\log n)" />
            、辅助空间仅 <MathFormula tex="O(1)" /> 的<strong>就地升序堆排序（heapSort）</strong>
            。初学者常疑惑“为什么升序排序反而要建<strong>大顶堆</strong>
            而非小顶堆”：因为我们要在原数组内部完成排序，大顶堆每次把当前最大元 <code>A[0]</code> 与堆尾{' '}
            <code>A[n-1]</code> 互换后，最大元素恰好直接就位于数组最右端的最终有序位置，随后将活跃堆前缀缩小为{' '}
            <code>[0, n-1)</code> 并下滤恢复堆序，有序后缀便从右向左自然生长，无需任何额外数组。
          </p>
          <p className="leading-8">
            批量建堆时，若按插入顺序自顶向下逐个上滤（朴素建堆），几何上宛如“
            <strong>倒堆</strong>
            ”——越靠近底部的节点数量越多，且它们到树根的深度也越大，最坏会退化到{' '}
            <MathFormula tex="\Theta(n\log n)" />
            。Robert Floyd 在 1964 年反其道而行之，改用“<strong>正堆</strong>
            ”思路：全树超过一半（
            <MathFormula tex="\lceil n/2 \rceil" /> 个）的节点都是高度为 0
            的叶节点，本身已是合法单节点堆，直接跳过无需处理；只需从最后一个内部节点{' '}
            <MathFormula tex="\lfloor n/2 \rfloor - 1" />{' '}
            开始自底向上逐个下滤。每个节点的代价由此从“正比于深度”翻转为“正比于高度”，人数最多的底层节点高度极低，整个建堆过程的总工作量便收束到了线性{' '}
            <MathFormula tex="O(n)" />。
          </p>
        </div>
      </details>
    </div>
  )
}
