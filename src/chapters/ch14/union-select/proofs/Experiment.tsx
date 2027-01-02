import type { ProofProps } from '../../../../lesson/types'
import { useMemo } from 'react'
import { CheckCircle2 } from 'lucide-react'
import { MathFormula } from '../../../../ui/MathFormula'
import { generateUnionSelectTrace } from '../trace'
export default function Experiment({ values, variant }: ProofProps) {
  const arrA = values.A!,
    arrB = values.B!,
    k = values.k!,
    autoSwap = variant === 'short'
  const totalLen = arrA.length + arrB.length
  const clampedK = Math.max(0, Math.min(totalLen - 1, k))
  const trace = useMemo(
    () => generateUnionSelectTrace(arrA, arrB, clampedK, autoSwap),
    [arrA, arrB, clampedK, autoSwap],
  )
  return (
    <div className="proof">
      <div className="rounded-xl border border-[var(--color-line)] bg-white p-6 space-y-5">
        <h3 className="text-lg font-semibold text-[var(--color-ink)]">本次搜索窗口的折半收敛轨迹与方案对比</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="rounded-xl border border-[var(--color-line)] bg-[var(--color-surface-2)] p-5 space-y-3">
            <div className="text-sm font-semibold text-[var(--color-ink)]">
              本次查找的搜索区间收缩过程（共 {trace.length} 轮）
            </div>
            <div className="space-y-2">
              {trace.map((st) => {
                const initWidth = Math.max(1, trace[0].hi - trace[0].lo + 1)
                const curWidth = st.hi - st.lo + 1
                return (
                  <div key={st.iteration} className="flex items-center gap-2.5 font-mono text-sm">
                    <span className="w-16 text-[var(--color-ink-3)]">第 {st.iteration} 轮</span>
                    <div className="flex-1 h-5 rounded bg-surface-2 overflow-hidden">
                      <div
                        className={`h-full rounded transition-all ${
                          st.relation === 'intersect' ? 'bg-ink' : 'bg-ink'
                        }`}
                        style={{ width: `${Math.max(10, (curWidth / initWidth) * 100)}%` }}
                      />
                    </div>
                    <span className="w-32 text-right text-[var(--color-ink-2)]">
                      [{st.lo},{st.hi}] 宽 {curWidth}
                    </span>
                  </div>
                )
              })}
            </div>
            <p className="text-sm leading-7 text-[var(--color-ink-2)] pt-1">
              <strong>初始搜索范围的直观来源：</strong>因为 <MathFormula tex="k_b = k - k_a" /> 必须落在合法范围{' '}
              <MathFormula tex="[0, n_b]" /> 内，故 <MathFormula tex="k - n_b \le k_a \le k" />
              ；再与 <MathFormula tex="0 \le k_a \le n_a" /> 取交集，立即得到{' '}
              <MathFormula tex="k_a \in [\max(k, n_b) - n_b,\, \min(k, n_a)]" />
              。其宽度不超过 <MathFormula tex="n_a + 1" />
              ，每轮折半，因此以较短数组为主时总耗时严格为 <MathFormula tex="O(\log\min(n_a, n_b))" />。
            </p>
          </div>
          <div className="rounded-xl border border-[var(--color-line)] bg-[var(--color-surface)] p-5 space-y-3 text-sm leading-7">
            <div className="font-semibold text-[var(--color-ink)]">不同思路的复杂度演进对照</div>
            <ul className="space-y-3 text-[var(--color-ink-2)]">
              <li className="flex items-start gap-2">
                <span className="shrink-0 rounded bg-surface-2 px-1.5 py-0.5 font-mono text-xs font-bold text-ink-2">
                  原数组无序
                </span>
                <span>
                  直接整体排序再取下标 <MathFormula tex="k" />
                  ：耗时 <MathFormula tex="O(n\log n)" />
                  ，做了大量多余排序。
                </span>
              </li>
              <li className="flex items-start gap-2">
                <span className="shrink-0 rounded bg-surface-2 px-1.5 py-0.5 font-mono text-xs font-bold text-ink-2">
                  原数组无序
                </span>
                <span>
                  利用二叉堆反复弹出或维护大小为 <MathFormula tex="k" /> 的堆：耗时{' '}
                  <MathFormula tex="O(n + k\log n)" /> 或 <MathFormula tex="O(n\log k)" />
                  ，查中位数（
                  <MathFormula tex="k \approx n/2" />
                  ）时仍退化为 <MathFormula tex="O(n\log n)" />。
                </span>
              </li>
              <li className="flex items-start gap-2">
                <span className="shrink-0 rounded bg-surface-2 px-1.5 py-0.5 font-mono text-xs font-bold text-ink">
                  两数组已有序
                </span>
                <span>
                  双指针依次归并到第 <MathFormula tex="k" /> 步：耗时 <MathFormula tex="O(n_A + n_B)" />
                  ，每步只能推进 1 个元素。
                </span>
              </li>
              <li className="flex items-start gap-2 text-ink font-medium">
                <CheckCircle2 className="h-4 w-4 shrink-0 mt-1.5 text-ink" />
                <span>
                  <span className="mr-1.5 rounded bg-surface-2 px-1.5 py-0.5 font-mono text-xs font-bold text-ink">
                    两数组已有序
                  </span>
                  <strong>数轴双缝隙二分（unionSelect）：</strong>每次直接排除一半候选切分点，耗时{' '}
                  <MathFormula tex="O(\log\min(n_A, n_B))" />
                  。哪怕数组有上百万元素，也只需二十步左右。
                </span>
              </li>
            </ul>
          </div>
        </div>
      </div>
      <details className="derivation">
        <summary>展开原理与推导</summary>
        <div className="space-y-4">
          <p className="leading-8">
            在有序数组 <MathFormula tex="S" /> 两端补上 <MathFormula tex="-\infty" /> 与{' '}
            <MathFormula tex="+\infty" /> 两个哨兵后，每个切分位置 <MathFormula tex="i" /> 都对应数轴上一段闭区间{' '}
            <MathFormula tex="[S[i-1],\, S[i]]" />
            ，称为第 <MathFormula tex="i" /> 个<strong>缝隙</strong>。同时在 <MathFormula tex="A" /> 中切在{' '}
            <MathFormula tex="k_a" />
            、在 <MathFormula tex="B" /> 中切在 <MathFormula tex="k_b = k - k_a" />
            ，左侧蓝色元素合计恰好 <MathFormula tex="k" /> 个。
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="rounded-xl border border-line bg-surface-2 p-4 space-y-2">
              <h4 className="text-base font-semibold text-ink">两道切口相容时，右侧较小的端点就是答案</h4>
              <p className="text-sm leading-7 text-[var(--color-ink-2)]">
                两缝隙 <MathFormula tex="[s_a, t_a]" /> 与 <MathFormula tex="[s_b, t_b]" /> 相交，等价于{' '}
                <MathFormula tex="\max(s_a, s_b) \le \min(t_a, t_b)" />
                。结合两数组各自有序，意味着左侧全部 <MathFormula tex="k" />{' '}
                个数都小于等于右侧所有数。于是排序后的前 <MathFormula tex="k" /> 个位置（下标{' '}
                <MathFormula tex="0 \dots k-1" />
                ）恰好就是左侧这 <MathFormula tex="k" /> 个数，紧接其后的 0-indexed 第 <MathFormula tex="k" />{' '}
                号元素自然是右侧最小的那个边界 <MathFormula tex="\min(t_a, t_b)" />。
              </p>
            </div>
            <div className="rounded-xl border border-line bg-surface-2 p-4 space-y-2">
              <h4 className="text-base font-semibold text-ink">用正负无穷统一处理数组首尾的切口</h4>
              <p className="text-sm leading-7 text-[var(--color-ink-2)]">
                当 <MathFormula tex="k_a = 0" />
                （左侧全取自 <MathFormula tex="B" />
                ）时，左侧边界 <MathFormula tex="s_a = -\infty" /> 自动满足 <MathFormula tex="s_a \le t_b" />
                ；当 <MathFormula tex="k_a = n_a" />（<MathFormula tex="A" /> 全部落入左侧）时，右侧边界{' '}
                <MathFormula tex="t_a = +\infty" /> 自动满足 <MathFormula tex="s_b \le t_a" />
                。借助哨兵，无需写任何越界分支，所有位置统一用同一套缝隙相交公式即可处理。
              </p>
            </div>
          </div>
          <p className="leading-8">
            若缝隙 <MathFormula tex="A" /> 整体落在缝隙 <MathFormula tex="B" /> 的右侧（
            <MathFormula tex="t_b < s_a" />
            ），说明 <MathFormula tex="A" /> 的切口偏右，下一轮在左侧折半查找；反之（
            <MathFormula tex="t_a < s_b" />
            ）则在右侧折半查找。
          </p>
        </div>
      </details>
    </div>
  )
}
