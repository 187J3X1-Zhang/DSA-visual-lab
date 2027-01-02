import { useEffect, useMemo, useState } from 'react'
import { AlertTriangle, CheckCircle2 } from 'lucide-react'
import { MathFormula } from '../../../../ui/MathFormula'
export default function Experiment({ variant }: { variant: string }) {
  const [proofQ, setProofQ] = useState(Number(variant))
  useEffect(() => setProofQ(Number(variant)), [variant])
  const proofData = useMemo(() => {
    const alpha = 1 / proofQ + 0.75
    const converges = alpha < 1
    const prefactor = proofQ + 1 / proofQ + 3
    const totalCoeff = converges ? prefactor / (1 - alpha) : Infinity
    const exactElim = (proofQ + 1) / (4 * proofQ)
    const exactAlpha = 1 / proofQ + (1 - exactElim)
    const layers = Array.from({ length: 8 }, (_, d) => ({
      depth: d,
      ratio: Math.pow(alpha, d),
    }))
    return { alpha, converges, prefactor, totalCoeff, exactElim, exactAlpha, layers }
  }, [proofQ])
  return (
    <div className="proof">
      <div className="rounded-xl border border-[var(--color-line)] bg-white p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1.5">
            <h3 className="text-lg font-semibold text-[var(--color-ink)]">比较三元组、五元组与七元组的时间上界</h3>
            <p className="text-sm sm:text-base leading-8 text-[var(--color-ink-2)]">
              以下仅比较渐近系数，忽略尾组及取整造成的常数项。结合每一层的两次递归调用（一次求中位数的中位数，规模{' '}
              <MathFormula tex="n/Q" />
              ；一次在剩余侧继续查找，采用教材简化的 <MathFormula tex="3n/4" /> 上界），总时间满足递推式：
              <MathFormula tex="T(n) = (Q + \tfrac{1}{Q} + 3)n + T(\tfrac{n}{Q}) + T(\tfrac{3n}{4})" />。
              点击下方按钮切换 <MathFormula tex="Q" />
              ，观察递归树每层总工作量的公比 <MathFormula tex="\alpha(Q) = \frac{1}{Q} + \frac{3}{4}" />{' '}
              是逐层衰减还是逐层膨胀。
            </p>
          </div>
          <div className="inline-flex rounded-xl border border-[var(--color-line)] bg-[var(--color-surface-2)] p-1">
            {[3, 5, 7, 9].map((qv) => (
              <button
                key={qv}
                type="button"
                onClick={() => setProofQ(qv)}
                className={`rounded-lg px-3.5 py-1.5 font-mono text-sm font-semibold transition ${
                  proofQ === qv
                    ? qv === 3
                      ? 'bg-ink text-white '
                      : 'bg-ink text-white '
                    : 'text-[var(--color-ink-2)] hover:text-[var(--color-ink)]'
                }`}
              >
                Q = {qv}
              </button>
            ))}
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
          <div className="md:col-span-5 space-y-3">
            <div
              className={`rounded-xl border p-4 space-y-2.5 text-sm leading-7 ${
                proofData.converges ? 'border-line bg-surface-2 text-ink' : 'border-line bg-surface-2 text-ink'
              }`}
            >
              <div className="flex items-center gap-2 font-bold text-base">
                {proofData.converges ? (
                  <CheckCircle2 className="h-5 w-5 text-ink" />
                ) : (
                  <AlertTriangle className="h-5 w-5 text-ink" />
                )}
                <span>{proofData.converges ? '级数收敛：最坏时间严格为 O(n)' : '当前估计无法证明线性上界'}</span>
              </div>
              <div className="font-mono text-sm">
                教材简化公比 α({proofQ}) = 1/{proofQ} + 3/4 = <strong>{proofData.alpha.toFixed(4)}</strong>{' '}
                {proofData.converges ? '< 1' : '> 1'}
              </div>
              <p>
                {proofQ === 3 &&
                  '三元组的简化公比为 13/12。用更紧的估计，选轴和继续选取两次递归的规模上界分别为 n/3 和 2n/3 加常数，比例之和为 1。这一递推给出 O(n log n) 上界，单靠它不能断言算法必然比线性慢。'}
                {proofQ === 5 &&
                  'Q = 5 是让 1/Q + 3/4 < 1 成立的最小奇数。每一层工作量按 0.95 倍等比缩小，无穷等比级数之和收敛到 1/(1 − 0.95) = 20，故总时间严格保持线性 O(n)。'}
                {proofQ > 5 &&
                  `当 Q = ${proofQ} 时，虽然每层衰减更快（公比 ${proofData.alpha.toFixed(3)}，级数倍数为 ${(1 / (1 - proofData.alpha)).toFixed(1)}），但单层组内排序的线性系数 (${proofData.prefactor.toFixed(1)}) 也同步变大。综合估算总系数约为 ${proofData.totalCoeff.toFixed(0)}n。`}
              </p>
            </div>
            <div className="rounded-xl border border-[var(--color-line)] bg-[var(--color-surface)] p-4 text-sm text-[var(--color-ink-2)] leading-7 space-y-1.5">
              <div className="font-mono">
                单层线性系数 (Q + 1/Q + 3) = <strong>{proofData.prefactor.toFixed(2)}</strong>
                <br />
                {proofData.converges
                  ? `级数总放大倍数 1/(1−α) = ${(1 / (1 - proofData.alpha)).toFixed(2)}，总上界约 ${proofData.totalCoeff.toFixed(0)}·n`
                  : '简化级数不收敛，需另行估计上界'}
              </div>
              <div className="pt-2 border-t border-[var(--color-line)] text-xs leading-6">
                <strong>注（教材简化界 vs 精确网格计数）：</strong>
                教材为书写简洁取下界 <MathFormula tex="n/4 = 25\%" />
                ；若按完整组统计每列中位数及以下 <MathFormula tex="\frac{Q+1}{2}" /> 格，渐近占比为{' '}
                <MathFormula tex="\frac{Q+1}{4Q}" />
                （当前 Q={proofQ} 为 {(proofData.exactElim * 100).toFixed(1)}%，5 个完整五元组能保证至少 9/25 = 36%
                的元素不大于轴点；而 Q=3 时精确公比{' '}
                <MathFormula tex="\frac{1}{3}+\frac{2}{3}=1 \Rightarrow O(n\log n)" />
                ，因此 Q=5 仍是临界阈值）。
              </div>
            </div>
          </div>
          <div className="md:col-span-7 rounded-xl border border-[var(--color-line)] bg-[var(--color-surface-2)] p-5 space-y-3">
            <div className="flex items-center justify-between text-sm">
              <span className="font-semibold text-[var(--color-ink)]">
                递归树各层总工作量比例 α(Q)^d（第 0 层记为 1.00n）
              </span>
              <span className="font-mono text-sm text-[var(--color-ink-3)]">α = {proofData.alpha.toFixed(3)}</span>
            </div>
            <div className="space-y-2.5">
              {proofData.layers.map((layer) => {
                const maxScale = proofData.converges ? 1.05 : Math.pow(proofData.alpha, 7)
                const wPct = Math.min(100, (layer.ratio / maxScale) * 100)
                return (
                  <div key={layer.depth} className="flex items-center gap-3 font-mono text-sm">
                    <span className="w-20 shrink-0 text-[var(--color-ink-3)]">第 {layer.depth} 层</span>
                    <div className="flex-1 h-6 rounded bg-surface-2 overflow-hidden">
                      <div
                        className={`h-full rounded transition-all duration-300 ${
                          proofData.converges ? 'bg-ink' : 'bg-ink'
                        }`}
                        style={{ width: `${wPct}%` }}
                      />
                    </div>
                    <span
                      className={`w-26 shrink-0 text-right font-semibold ${
                        proofData.converges ? 'text-ink' : 'text-ink'
                      }`}
                    >
                      {layer.ratio.toFixed(3)}n
                    </span>
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      </div>
      <details className="derivation">
        <summary>展开原理与推导</summary>
        <div className="space-y-4">
          <p className="leading-8">
            为了彻底消除快速选取在最坏情况下的退化风险，我们需要找到一种办法，用线性时间挑出一个
            <strong>保证不会太偏</strong>的轴点。BFPRT
            算法的设计思路十分自然：既然直接求整个数组的中位数就是原问题本身，那我们就先做一次“粗略抽样”：
          </p>
          <ol className="list-decimal pl-5 space-y-3 leading-8">
            <li>
              <strong>分组并各自排序：</strong>把数组按每组 <MathFormula tex="Q" /> 个元素（通常取
              5）排成若干列。每一列只有 5 个数，排序只需常数次比较，因此把所有列都排好序总共只需要{' '}
              <MathFormula tex="O(n)" /> 时间。
            </li>
            <li>
              <strong>收集局部中位数并递归求解：</strong>取出每一列正中间的元素，组成一个长度为{' '}
              <MathFormula tex="n/Q" /> 的新数组 <MathFormula tex="X" />
              ，然后递归调用算法本身，找出 <MathFormula tex="X" /> 的中位数 <MathFormula tex="M" />
              （即“中位数的中位数”）。
            </li>
            <li>
              当 Q = 5 时，每侧至少有约一半的组贡献 3 个元素。扣去不完整尾组和取整的常数误差，每侧下界为 3n/10 −
              O(1)。因此递归规模至多为 ⌈n/5⌉ 和 7n/10 + O(1)，两者的线性项系数之和小于 1。
            </li>
          </ol>
        </div>
      </details>
    </div>
  )
}
