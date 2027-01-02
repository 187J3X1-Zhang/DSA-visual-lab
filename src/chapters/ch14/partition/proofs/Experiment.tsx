import { Chart } from '../../../../viz/primitives/Chart'
import { useMemo, useState } from 'react'
import { CheckCircle2 } from 'lucide-react'
import { MathFormula } from '../../../../ui/MathFormula'
function simulateQuicksortTreeStats(
  n: number,
  dupRatio: number,
  variant: 'LUG' | 'DUP',
): { totalComps: number; maxDepth: number } {
  const dupCount = Math.round(n * dupRatio)
  const arr: number[] = []
  for (let i = 0; i < n; i++) {
    if (i < dupCount) arr.push(50)
    else arr.push(((i * 37 + 13) % 97) + 1)
  }
  const mixed = [...arr]
  for (let i = 0; i < n; i++) {
    const j = (i * 7 + 3) % n
    const t = mixed[i]
    mixed[i] = mixed[j]
    mixed[j] = t
  }
  let totalComps = 0
  let maxDepth = 0
  function run(lo: number, hi: number, depth: number) {
    if (hi - lo <= 1) return
    maxDepth = Math.max(maxDepth, depth)
    const mid = Math.floor((lo + hi) / 2)
    const tmp = mixed[lo]
    mixed[lo] = mixed[mid]
    mixed[mid] = tmp
    const pivot = mixed[lo]
    let l = lo
    let r = hi
    let G = true
    while (l < r) {
      if (G) {
        r--
        if (l === r) break
        totalComps++
        const cond = variant === 'LUG' ? pivot > mixed[r] : pivot >= mixed[r]
        if (cond) {
          mixed[l] = mixed[r]
          G = false
        }
      } else {
        l++
        if (l === r) break
        totalComps++
        const cond = variant === 'LUG' ? mixed[l] > pivot : mixed[l] >= pivot
        if (cond) {
          mixed[r] = mixed[l]
          G = true
        }
      }
    }
    mixed[l] = pivot
    run(lo, l, depth + 1)
    run(l + 1, hi, depth + 1)
  }
  run(0, n, 1)
  return { totalComps, maxDepth }
}
const ratios = Array.from({ length: 21 }, (_, i) => i * 5)
const comparisons = (v: 'DUP' | 'LUG') => ratios.map((r) => simulateQuicksortTreeStats(32, r / 100, v).totalComps)
const lugCounts = comparisons('LUG'),
  dupCounts = comparisons('DUP')
export default function Experiment() {
  const [dupRatio, setDupRatio] = useState(1.0)
  const labStats = useMemo(() => {
    const n = 32
    const lug = simulateQuicksortTreeStats(n, dupRatio, 'LUG')
    const dup = simulateQuicksortTreeStats(n, dupRatio, 'DUP')
    return { n, lug, dup }
  }, [dupRatio])
  return (
    <div className="proof">
      <div className="rounded-xl border border-[var(--color-line)] bg-white p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1.5">
            <h3 className="text-lg font-semibold text-[var(--color-ink)]">
              用全相等的数组观察两种比较条件怎样影响划分位置
            </h3>
            <p className="text-sm sm:text-base leading-8 text-[var(--color-ink-2)]">
              单趟划分的时间固定是 <MathFormula tex="O(n)" />
              ，决定整个快速排序快慢的关键在于<strong>切分点是否靠近中间</strong>。拖动下方滑块调整数组（规模{' '}
              <MathFormula tex="n = 32" />
              ）中重复元素的比例，观察 LUG 与 DUP 在完整排序中的递归深度与总比较次数变化。
            </p>
          </div>
          <span className="rounded-full bg-[var(--color-surface-2)] border border-[var(--color-line)] px-3.5 py-1.5 font-mono text-sm font-semibold text-[var(--color-ink)]">
            重复占比：{Math.round(dupRatio * 100)}%
          </span>
        </div>
        <div className="space-y-2">
          <input
            type="range"
            min={0}
            max={100}
            step={5}
            value={Math.round(dupRatio * 100)}
            onChange={(e) => setDupRatio(Number(e.target.value) / 100)}
            className="w-full h-2 accent-[var(--color-ink)] cursor-pointer"
          />
          <div className="flex justify-between font-mono text-xs text-[var(--color-ink-3)]">
            <span>0%（元素基本互异）</span>
            <span>50%（一半元素相同）</span>
            <span>100%（全部元素相等）</span>
          </div>
        </div>
        <Chart
          x={ratios}
          marker={20 * dupRatio}
          label="相等元素比例（%） · n = 32，每轮选中间位置的元素"
          series={[
            { label: 'LUG 比较次数', tone: 'a', values: lugCounts },
            { label: 'DUP 比较次数', tone: 'b', values: dupCounts },
          ]}
        />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="rounded-xl border border-line bg-surface-2 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-mono text-base font-bold text-ink">LUG 版完整快排</span>
              <span className="rounded-md bg-white border border-line px-2.5 py-1 font-mono text-sm text-ink">
                最大深度 {labStats.lug.maxDepth} · 比较 {labStats.lug.totalComps} 次
              </span>
            </div>
            <p className="text-sm leading-7 text-[var(--color-ink-2)]">
              规模 32 的最坏比较次数上界为 <MathFormula tex="\frac{n(n-1)}{2} = 496" />
              。当重复比例升高到 100% 时，LUG 的严格不等号始终不触发换向，每次只能把规模缩小 1，递归深度退化为{' '}
              <MathFormula tex="\Theta(n)" />
              ，总时间退化为平方级。
            </p>
          </div>
          <div className="rounded-xl border border-line bg-surface-2 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-mono text-base font-bold text-ink">DUP 版完整快排</span>
              <span className="rounded-md bg-white border border-line px-2.5 py-1 font-mono text-sm text-ink">
                最大深度 {labStats.dup.maxDepth} · 比较 {labStats.dup.totalComps} 次
              </span>
            </div>
            <p className="text-sm leading-7 text-[var(--color-ink-2)] flex items-start gap-2">
              <CheckCircle2 className="h-4 w-4 shrink-0 mt-1.5 text-ink" />
              <span>
                改用 <MathFormula tex="\ge" />{' '}
                之后，当全部元素相等时左右指针会你一步、我一步地交替向中间收拢，切分点自然落在区间正中，因此递归深度始终保持在{' '}
                <MathFormula tex="O(\log n)" />
                ，一般输入仍可能出现不平衡切分。此全相等示例的比较次数维持在 <MathFormula tex="O(n\log n)" />{' '}
                水平。
              </span>
            </p>
          </div>
        </div>
      </div>
      <details className="derivation">
        <summary>展开原理与推导</summary>
        <div className="space-y-5">
          <p className="leading-8">
            若另开辅助数组分别存放小于和大于轴点的元素，会额外消耗 <MathFormula tex="O(n)" />{' '}
            空间。快速划分的巧妙之处在于<strong>完全就地腾挪</strong>：随着扫描推进，尚未检查的未知区域{' '}
            <MathFormula tex="U" /> 每比较一次便缩小一格，直至 <MathFormula tex="U" /> 为空，轴点顺理成章落位。
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="rounded-xl border border-line bg-surface-2 p-4 space-y-2">
              <h4 className="text-base font-semibold text-ink">
                难点一：双端空位（L | U | G）与单向扫描（L | G | U）
              </h4>
              <p className="text-sm leading-7 text-[var(--color-ink-2)]">
                <strong>LUG / DUP</strong> 维护 <MathFormula tex="L \mid U \mid G" />{' '}
                布局：先提出轴点留出一个“移动空位”，左右指针 <code className="font-mono">lo</code> 与{' '}
                <code className="font-mono">hi</code> 从两端交替向中间夹逼，发现越界元素就直接填入对面空位。
                <strong>LGU</strong> 则维护 <MathFormula tex="L \mid G \mid U" />{' '}
                布局：把轴点固定在最右端，仅靠单个扫描指针 <code className="font-mono">k</code>{' '}
                从左向右推进，每遇到小于轴点的元素就与 <code className="font-mono">G</code> 区首元素交换以扩张{' '}
                <code className="font-mono">L</code> 区。
              </p>
            </div>
            <div className="rounded-xl border border-line bg-surface-2 p-4 space-y-2">
              <h4 className="text-base font-semibold text-ink">
                多移动几次相等元素，可能让后续两边的工作量更接近
              </h4>
              <p className="text-sm leading-7 text-[var(--color-ink-2)]">
                面对大量重复键值（尤其是全相等数组），<strong>LUG</strong> 的严格不等号（
                <MathFormula tex=">" />
                ）永远不触发换向，导致指针一路扫穿整个区间，把数组切成极度失衡的 <MathFormula tex="0 : (n-1)" />
                ，整体退化为 <MathFormula tex="O(n^2)" />。<strong>DUP</strong> 改用 <MathFormula tex="\ge" />{' '}
                后，左右指针每走一步都交替吸收一个相等元素并换向，强行把最坏的 <MathFormula tex="0 : (n-1)" />{' '}
                切分拉回均衡的 <MathFormula tex="n/2 : n/2" />
                ，在全相等的输入下将总时间降为 <MathFormula tex="O(n\log n)" />。
              </p>
            </div>
          </div>
          <div className="space-y-3">
            <h3 className="text-lg font-semibold text-[var(--color-ink)]">三种实现版本细节对照</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm leading-7 border-collapse">
                <thead>
                  <tr className="border-b border-[var(--color-line)] text-[var(--color-ink-3)]">
                    <th className="py-2.5 pr-4 font-semibold whitespace-nowrap">版本</th>
                    <th className="py-2.5 pr-4 font-semibold whitespace-nowrap">区间布局与指针</th>
                    <th className="py-2.5 pr-4 font-semibold whitespace-nowrap">遇到等于轴点的元素时</th>
                    <th className="py-2.5 font-semibold whitespace-nowrap">特点与适用场景</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--color-line)]">
                  <tr>
                    <td className="py-3 pr-4 font-mono font-semibold text-ink whitespace-nowrap">LUG 版</td>
                    <td className="py-3 pr-4">
                      <MathFormula tex="L \mid U \mid G" />；<code className="font-mono">lo</code> 与{' '}
                      <code className="font-mono">hi</code> 从两端交替填补移动空位。
                    </td>
                    <td className="py-3 pr-4">
                      只在严格不等（
                      <MathFormula tex=">" />
                      ）时换向移动；遇到相等元素直接略过。
                    </td>
                    <td className="py-3">
                      数据互异时元素移动次数最少；但大量重复键会导致 <MathFormula tex="0 : (n-1)" /> 偏斜并退化为{' '}
                      <MathFormula tex="O(n^2)" />。
                    </td>
                  </tr>
                  <tr>
                    <td className="py-3 pr-4 font-mono font-semibold text-ink whitespace-nowrap">DUP 版</td>
                    <td className="py-3 pr-4">
                      <MathFormula tex="L \mid U \mid G" />
                      ；指针框架与 LUG 相同，仍通过双端填位完成。
                    </td>
                    <td className="py-3 pr-4">
                      判断条件放宽为 <MathFormula tex="\ge" />
                      ，遇到相等元素同样停下填位并交换扫描方向。
                    </td>
                    <td className="py-3">
                      左右两区均匀分摊重复元素，即便全相等也能稳定切在正中央，保住 <MathFormula tex="O(n\log n)" />
                      。
                    </td>
                  </tr>
                  <tr>
                    <td className="py-3 pr-4 font-mono font-semibold text-ink whitespace-nowrap">LGU 版</td>
                    <td className="py-3 pr-4">
                      <MathFormula tex="L \mid G \mid U" />
                      ；轴点留于末位，单指针 <code className="font-mono">k</code> 从左向右扫描。
                    </td>
                    <td className="py-3 pr-4">
                      仅在严格小于轴点时交换进 <MathFormula tex="L" />
                      ；相等元素留在 <MathFormula tex="G" /> 中。
                    </td>
                    <td className="py-3">
                      循环体极简直观，常用于快速选取（QuickSelect）；全相等时同样存在偏斜退化风险。
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </details>
    </div>
  )
}
