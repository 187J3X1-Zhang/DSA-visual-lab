import type { Dispatch, SetStateAction } from 'react'
import { Sparkles } from 'lucide-react'
import { MathFormula } from '../../../../ui/MathFormula'
export function RankPairs({
  setBwN,
  setBwPair,
  bwN,
  bwPair,
  bwSummary,
}: {
  setBwN: Dispatch<SetStateAction<number>>
  setBwPair: Dispatch<SetStateAction<[number, number]>>
  bwN: number
  bwPair: [number, number]
  bwSummary: { exact: number; approx: number }
}) {
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm sm:text-base leading-8 text-[var(--color-ink-2)]">
          直接列递推式求解快排的期望比较次数较为繁琐，<strong>后向分析（Backward Analysis）</strong>
          提供了一种更直观的思路：先假想数组已经排好序，记作 <MathFormula tex="\{a_0, a_1, \dots, a_{n-1}\}" />
          。由于每一对元素在整个排序过程中<strong>最多只会直接比较一次</strong>
          ，总比较次数的期望就等于所有元素对发生比较的概率之和。点击下方矩阵中的任意一格，观察{' '}
          <MathFormula tex="(a_i, a_j)" /> 发生比较的条件。
        </p>
        <div className="flex items-center gap-2 text-sm">
          <span className="text-[var(--color-ink-2)]">矩阵规模 n：</span>
          {[6, 8, 10].map((sz) => (
            <button
              key={sz}
              type="button"
              onClick={() => {
                setBwN(sz)
                setBwPair([1, Math.min(sz - 2, 5)])
              }}
              className={`rounded-md px-2.5 py-1 font-mono border ${
                bwN === sz
                  ? 'bg-ink text-white border-line'
                  : 'bg-white text-[var(--color-ink-2)] border-[var(--color-line)]'
              }`}
            >
              {sz}
            </button>
          ))}
        </div>
      </div>
      <div className="rounded-xl border border-[var(--color-line)] bg-[var(--color-surface-2)] p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
          <span className="font-semibold text-[var(--color-ink)]">
            当前考察的元素对：
            <span className="text-ink font-mono">
              {' '}
              (a<sub>{bwPair[0]}</sub>, a<sub>{bwPair[1]}</sub>)
            </span>
            ，闭区间内共有 <MathFormula tex={`j - i + 1 = ${bwPair[1] - bwPair[0] + 1}`} /> 个元素
          </span>
          <span className="rounded-full bg-surface-2 border border-line px-3 py-1 font-mono font-bold text-ink">
            发生比较的概率 P({bwPair[0]}, {bwPair[1]}) = 2 / {bwPair[1] - bwPair[0] + 1} ≈{' '}
            {((2 / (bwPair[1] - bwPair[0] + 1)) * 100).toFixed(1)}%
          </span>
        </div>
        <div className="rounded-lg border border-line bg-surface-2 px-4 py-2.5 text-sm leading-7 text-ink">
          <strong>核心条件化一步：</strong>在 <MathFormula tex={`[a_{${bwPair[0]}}, \\dots, a_{${bwPair[1]}}]`} />{' '}
          之外选出的任何轴点，都会把两者一起分进同一侧子区间，丝毫不影响它们的命运；
          <strong>
            唯有第一个落入闭区间 <MathFormula tex={`[a_{${bwPair[0]}}..a_{${bwPair[1]}}]`} /> 内的轴点
          </strong>
          ，才一锤定音决定它们是立刻比较，还是从此永不相见。
        </div>
        <div className="flex flex-wrap gap-2">
          {Array.from({ length: bwN }, (_, idx) => {
            const [i, j] = bwPair
            const isEnd = idx === i || idx === j
            const isMid = idx > i && idx < j
            return (
              <div
                key={idx}
                className={`flex flex-col items-center rounded-lg border px-3 py-2 font-mono text-sm ${
                  isEnd
                    ? 'bg-ink text-white border-line font-bold '
                    : isMid
                      ? 'bg-surface-2 text-ink border-line font-semibold'
                      : 'bg-white text-[var(--color-ink-3)] border-[var(--color-line)]'
                }`}
              >
                <span>
                  a<sub>{idx}</sub>
                </span>
                <span className="text-xs mt-0.5">{isEnd ? '先选中→比较' : isMid ? '先选中→分开' : '不影响'}</span>
              </div>
            )
          })}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm leading-7">
          <div className="rounded-lg bg-white border border-[var(--color-line)] p-3">
            <span className="font-semibold text-ink-2">1. 选到区间之外的元素：</span>
            <MathFormula tex="a_i" /> 与 <MathFormula tex="a_j" /> 会一起被分到同一侧子数组里，后续命运不受影响。
          </div>
          <div className="rounded-lg bg-surface-2 border border-line p-3">
            <span className="font-semibold text-ink">2. 先选到两者之间的元素：</span>
            该轴点会立刻把 <MathFormula tex="a_i" /> 分到左边、把 <MathFormula tex="a_j" />{' '}
            分到右边，之后两者各自排序，再也不会发生比较。
          </div>
          <div className="rounded-lg bg-surface-2 border border-line p-3">
            <span className="font-semibold text-ink">
              3. 先选到端点 a<sub>{bwPair[0]}</sub> 或 a<sub>{bwPair[1]}</sub>：
            </span>
            另一个元素会立刻与该轴点比较。在闭区间 {bwPair[1] - bwPair[0] + 1} 个等概率候选中恰有 2
            个有利情形，故概率为 <MathFormula tex={`\\frac{2}{${bwPair[1] - bwPair[0] + 1}}`} />。
          </div>
        </div>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-7 overflow-x-auto pb-1">
          <div
            className="inline-grid gap-1.5"
            style={{ gridTemplateColumns: `repeat(${bwN + 1}, minmax(54px, 1fr))` }}
          >
            <div className="text-xs font-mono text-[var(--color-ink-3)] flex items-center justify-center">
              i \ j
            </div>
            {Array.from({ length: bwN }, (_, j) => (
              <div key={j} className="text-xs font-mono font-bold text-center text-[var(--color-ink-3)]">
                a<sub>{j}</sub>
              </div>
            ))}
            {Array.from({ length: bwN }, (_, i) => (
              <div key={`row-${i}`} className="contents">
                <div className="text-xs font-mono font-bold flex items-center justify-center text-[var(--color-ink-3)]">
                  a<sub>{i}</sub>
                </div>
                {Array.from({ length: bwN }, (_, j) => {
                  if (j <= i) {
                    return (
                      <div key={`${i}-${j}`} className="h-11 rounded bg-[var(--color-surface-2)] opacity-45" />
                    )
                  }
                  const p = 2 / (j - i + 1)
                  const selected = bwPair[0] === i && bwPair[1] === j
                  return (
                    <button
                      key={`${i}-${j}`}
                      type="button"
                      onClick={() => setBwPair([i, j])}
                      className={`h-11 rounded font-mono text-xs transition ${
                        selected
                          ? 'bg-ink text-white font-bold ring-2 ring-[var(--viz-error-solid)]'
                          : 'text-ink hover:ring-1 hover:ring-[var(--viz-a-solid)]'
                      }`}
                      style={
                        selected
                          ? undefined
                          : {
                              backgroundColor: `color-mix(in srgb,var(--viz-a-solid) ${10 + p * 42}%, white)`,
                            }
                      }
                    >
                      2/{j - i + 1}
                    </button>
                  )
                })}
              </div>
            ))}
          </div>
        </div>
        <div className="lg:col-span-5 rounded-xl border border-[var(--color-line)] bg-[var(--color-surface)] p-4 space-y-3 text-sm leading-7">
          <div className="inline-flex items-center gap-1.5 font-semibold text-[var(--color-ink)]">
            <Sparkles className="h-4 w-4 text-[var(--color-ink)]" />
            对矩阵上三角直接求和
          </div>
          <MathFormula
            display
            tex="E[\text{comp}] = \sum_{j=1}^{n-1}\sum_{i=0}^{j-1} \frac{2}{j-i+1} \approx 2n\ln n \approx 1.386\,n\log_2 n"
          />
          <div className="font-mono text-sm text-[var(--color-ink-2)] space-y-1">
            <div>
              当 n = {bwN} 时矩阵精确求和：<strong>{bwSummary.exact.toFixed(2)}</strong> 次
            </div>
            <div>
              渐近近似值 2n ln n：<strong>{bwSummary.approx.toFixed(2)}</strong> 次
            </div>
          </div>
          <div className="pt-2.5 border-t border-[var(--color-line)] text-sm text-[var(--color-ink-2)] leading-7 space-y-1.5">
            <div>
              <strong>关于移动次数为何仅约为比较次数的 1/3：</strong>
            </div>
            <p>
              设单趟划分选出的轴点最终排名为 <MathFormula tex="k" />
              ，则数组左侧共 <MathFormula tex="k" /> 个槽位，而比轴点大的元素共有 <MathFormula tex="n-1-k" />{' '}
              个。由于随机排列下每个大元素落入左侧的概率为 <MathFormula tex="\frac{k}{n-1}" />
              ，期望有 <MathFormula tex="\frac{k(n-1-k)}{n-1}" />{' '}
              个“错位大元素”必须搬到右侧，右侧错位小元素同理（双向对称，单向搬运即配对交换）。对{' '}
              <MathFormula tex="k=0\dots n-1" /> 等概率求平均，单趟期望移动次数恰好为{' '}
              <MathFormula tex="\frac{1}{n}\sum_{k=0}^{n-1}\frac{2k(n-1-k)}{n-1} = \frac{n-2}{3}" />
              （相比每趟 <MathFormula tex="n-1" /> 次比较，恰为 <MathFormula tex="\frac{1}{3}" />
              ），故全程期望移动次数约 <MathFormula tex="0.462\,n\log_2 n" />。
            </p>
          </div>
        </div>
      </div>
      <div className="pt-4 border-t border-[var(--color-line)] space-y-3">
        <div className="text-base font-semibold text-[var(--color-ink)]">五种常见排序算法的综合性能对照</div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm leading-7 border-collapse">
            <thead>
              <tr className="border-b border-[var(--color-line)] text-[var(--color-ink-3)]">
                <th className="py-2.5 pr-4 whitespace-nowrap">算法</th>
                <th className="py-2.5 pr-4 whitespace-nowrap">比较次数</th>
                <th className="py-2.5 pr-4 whitespace-nowrap">移动次数</th>
                <th className="py-2.5 whitespace-nowrap">缓存局部性</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--color-line)] text-sm">
              <tr>
                <td className="py-2.5 pr-4 font-mono font-semibold">insertionSort</td>
                <td className="py-2.5 pr-4 font-mono">O(n) ~ O(n²)，期望 O(n²)</td>
                <td className="py-2.5 pr-4 font-mono">O(n) ~ O(n²)，期望 O(n²)</td>
                <td className="py-2.5 text-[var(--color-ink-2)]">顺序扫描，小规模或近乎有序时表现突出</td>
              </tr>
              <tr>
                <td className="py-2.5 pr-4 font-mono font-semibold">selectionSort</td>
                <td className="py-2.5 pr-4 font-mono">Θ(n²)</td>
                <td className="py-2.5 pr-4 font-mono">O(n)</td>
                <td className="py-2.5 text-[var(--color-ink-2)]">写内存次数极少</td>
              </tr>
              <tr>
                <td className="py-2.5 pr-4 font-mono font-semibold">heapSort</td>
                <td className="py-2.5 pr-4 font-mono">2.0 · n log₂ n</td>
                <td className="py-2.5 pr-4 font-mono">[1.0 ~ 3.0] · n log₂ n</td>
                <td className="py-2.5 text-ink">较弱：下滤过程在 [i] 与 [2i+1] 间跨步跳跃</td>
              </tr>
              <tr>
                <td className="py-2.5 pr-4 font-mono font-semibold">mergeSort</td>
                <td className="py-2.5 pr-4 font-mono">1.0 · n log₂ n</td>
                <td className="py-2.5 pr-4 font-mono">[1.0 ~ 2.0] · n log₂ n</td>
                <td className="py-2.5 text-ink">良好：三指针连续顺序扫描（但需 O(n) 额外空间）</td>
              </tr>
              <tr className="bg-surface-2">
                <td className="py-2.5 pr-4 font-mono font-bold text-ink">quickSort</td>
                <td className="py-2.5 pr-4 font-mono font-bold text-ink">期望 1.386 · n log₂ n</td>
                <td className="py-2.5 pr-4 font-mono font-bold text-ink">期望 0.462 · n log₂ n</td>
                <td className="py-2.5 text-ink font-semibold">极佳：轴点驻留寄存器，双端连续线性扫描</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
