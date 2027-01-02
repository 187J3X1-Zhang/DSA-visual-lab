import { useMemo, useState } from 'react'
import { BarChart3 } from 'lucide-react'
import { MathFormula } from '../../../../ui/MathFormula'
import { runQuickSelectMonteCarlo } from '../trace'
export default function Experiment() {
  const [mcN, setMcN] = useState(200)
  const mcStats = useMemo(() => runQuickSelectMonteCarlo(mcN, 400), [mcN])
  const maxBucketPct = useMemo(() => Math.max(1, ...mcStats.buckets.map((b) => (b.count / 400) * 100)), [mcStats])
  return (
    <div className="proof">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-6 rounded-xl border border-[var(--color-line)] bg-white p-6 space-y-3.5">
          <h3 className="text-base font-semibold text-[var(--color-ink)]">
            期望线性时间的归纳证明：“先猜测、再验证”
          </h3>
          <div className="text-sm sm:text-base text-[var(--color-ink-2)] leading-8 space-y-2.5">
            <p>
              为了给平均时间找一个严格上界，我们做最保守的估计：假设每一轮目标 <MathFormula tex="k" /> 总是落在
              <strong>较长</strong>的那一侧（长度为 <MathFormula tex="\max\{j, n - j - 1\}" />
              ）。因为轴点等概率落在 <MathFormula tex="n" /> 个位置上，由左右对称性可得：
            </p>
            <MathFormula display tex="T(n) \le (n - 1) + \frac{2}{n}\sum_{j=n/2}^{n-1} T(j)" />
            <p>
              <strong className="text-ink">第一步（提出猜想）：</strong>
              我们猜想存在常数 <MathFormula tex="c = 4" />
              ，使得对任意规模都有 <MathFormula tex="T(n) < 4n" />。
            </p>
            <p>
              <strong className="text-ink">第二步（代入归纳假设验证）：</strong>将 <MathFormula tex="T(j) < 4j" />{' '}
              代入右端求和式，利用等差数列求和公式{' '}
              <MathFormula tex="\sum_{j=n/2}^{n-1} j \approx \frac{3n^2}{8}" />：
            </p>
            <MathFormula
              display
              tex="T(n) \le (n - 1) + \frac{2}{n}\sum_{j=n/2}^{n-1} 4j \;\approx\; (n - 1) + 3n < 4n"
            />
            <p className="text-sm leading-7 text-[var(--color-ink-3)]">
              常数 <MathFormula tex="c = 4" /> 的来源十分透明：右端递归项贡献了约{' '}
              <MathFormula tex="\frac{3}{4}cn" />
              ，加上本轮划分的 <MathFormula tex="n" />
              ，解不等式 <MathFormula tex="n + \frac{3}{4}cn \le cn" /> 恰好得到 <MathFormula tex="c \ge 4" />。
            </p>
          </div>
        </div>
        <div className="lg:col-span-6 rounded-xl border border-[var(--color-line)] bg-white p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-base font-semibold text-[var(--color-ink)] inline-flex items-center gap-2">
              <BarChart3 className="h-4 w-4 text-[var(--color-ink)]" />
              实时随机实验（400 次独立运行统计）
            </h3>
            <div className="flex items-center gap-1.5 text-sm">
              {[50, 200, 1000].map((sz) => (
                <button
                  key={sz}
                  type="button"
                  onClick={() => setMcN(sz)}
                  className={`rounded-md px-2.5 py-1 font-mono border ${
                    mcN === sz
                      ? 'bg-ink text-white border-line'
                      : 'bg-white text-[var(--color-ink-2)] border-[var(--color-line)]'
                  }`}
                >
                  n={sz}
                </button>
              ))}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3 text-sm">
            <div className="rounded-xl border border-line bg-surface-2 p-3.5">
              <div className="text-xs text-[var(--color-ink-3)]">400 次平均比较次数</div>
              <div className="font-mono text-lg font-bold text-ink mt-0.5">{mcStats.avgRatio.toFixed(2)} · n</div>
            </div>
            <div className="rounded-xl border border-line bg-surface-2 p-3.5">
              <div className="text-xs text-[var(--color-ink-3)]">理论上界 / 实验最差值</div>
              <div className="font-mono text-lg font-bold text-ink mt-0.5">
                &lt; 4.00n / {mcStats.maxRatio.toFixed(2)}n
              </div>
            </div>
          </div>
          <div className="space-y-2.5 pt-1">
            {mcStats.buckets.map((b) => {
              const pct = (b.count / 400) * 100
              const barW = pct > 0 ? Math.max(4, Math.min(100, (pct / maxBucketPct) * 100)) : 0
              return (
                <div key={b.label} className="flex items-center gap-2.5 font-mono text-sm">
                  <span className="w-20 shrink-0 text-[var(--color-ink-3)]">{b.label}</span>
                  <div className="flex-1 h-5 rounded bg-[var(--color-surface-2)] overflow-hidden">
                    <div className="h-full rounded bg-ink transition-all" style={{ width: `${barW}%` }} />
                  </div>
                  <span className="w-16 shrink-0 text-right text-[var(--color-ink-2)]">{pct.toFixed(0)}%</span>
                </div>
              )
            })}
          </div>
          <p className="text-sm leading-7 text-[var(--color-ink-2)]">
            切换不同的数组规模 n = 50、200、1000 可以观察到，平均比较次数与 n 的比值始终稳定在 2.8 到 3.4
            之间（近似 3n），直观印证了快速选取的线性期望复杂度。
          </p>
        </div>
      </div>
      <details className="derivation">
        <summary>展开原理与推导</summary>
        <div className="space-y-4">
          <p className="leading-8">
            对比快速排序与快速选取，可以一眼看出复杂度从 <MathFormula tex="O(n\log n)" /> 降到{' '}
            <MathFormula tex="O(n)" /> 的根源：快速排序每趟划分后<strong>左右两侧都要递归</strong>，每层总规模恒为{' '}
            <MathFormula tex="n" />
            ，共 <MathFormula tex="O(\log n)" /> 层；而快速选取每趟只沿包含目标 <MathFormula tex="k" /> 的
            <strong>单侧深入</strong>，子问题规模呈等比数列衰减，首项主导了整个级数之和。
          </p>
          <p className="leading-8">
            <strong>三种估计中 2n、3n 和 4n 分别来自哪里</strong>
            若每轮轴点都理想地正好切在正中间，工作量是等比数列{' '}
            <MathFormula tex="n + \frac{n}{2} + \frac{n}{4} + \cdots \le 2n" />
            ；在真实的随机轴点下，寻找中位数的精确期望比较次数约为 <MathFormula tex="\approx 3n" />
            （右侧实验可见实测稳定在 <MathFormula tex="2.8n \sim 3.4n" />
            ）；而在下方理论证明中，为了消除对目标位置 <MathFormula tex="k" />{' '}
            的依赖，我们保守地假设每次都必须走较长的那一侧，由此解不等式{' '}
            <MathFormula tex="n + \frac{3}{4}cn \le cn" /> 得到干净严格的理论常数上界 <MathFormula tex="c = 4" />
            （即 <MathFormula tex="T(n) < 4n" />
            ）。
          </p>
          <p className="leading-8">
            不过，由于轴点是随机猜测出来的，如果运气极端不好，每一轮都恰好挑中当前区间的极值，每次就只能排除 1
            个元素，最坏情况下依然会退化到 <MathFormula tex="\Omega(n^2)" />
            。为了从理论上消除这种最坏情况，下一节会引入确定性的线性选取算法（BFPRT）。
          </p>
        </div>
      </details>
    </div>
  )
}
