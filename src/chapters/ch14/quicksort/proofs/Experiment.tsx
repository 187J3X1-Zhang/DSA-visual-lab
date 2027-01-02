import { useMemo, useState } from 'react'
import { Layers, TrendingUp, Grid3X3 } from 'lucide-react'
import { MathFormula } from '../../../../ui/MathFormula'
import { RankPairs } from './RankPairs'
type ProofTab = 'stack' | 'depth' | 'backward'
export default function Experiment() {
  const [proofTab, setProofTab] = useState<ProofTab>('stack')
  const [indStage, setIndStage] = useState<0 | 1 | 2>(0)
  const [lambda, setLambda] = useState(0.5)
  const [bwN, setBwN] = useState(8)
  const [bwPair, setBwPair] = useState<[number, number]>([2, 6])
  const bwSummary = useMemo(() => {
    let sum = 0
    for (let i = 0; i < bwN; i++) {
      for (let j = i + 1; j < bwN; j++) {
        sum += 2 / (j - i + 1)
      }
    }
    const approx = 2 * bwN * Math.log(bwN)
    return { exact: sum, approx }
  }, [bwN])
  const depthMetrics = useMemo(() => {
    const pSingle = lambda
    const pMed3 = (lambda * (3 - lambda * lambda)) / 2
    const factor = 1 / Math.log2(2 / (1 + lambda))
    const expDepthSingle = factor / pSingle
    const expDepthMed3 = factor / pMed3
    return { pSingle, pMed3, factor, expDepthSingle, expDepthMed3 }
  }, [lambda])
  return (
    <div className="proof">
      <div className="rounded-xl border border-[var(--color-line)] bg-white p-6 space-y-6">
        <div className="flex flex-wrap gap-2 border-b border-[var(--color-line)] pb-3.5">
          {(
            [
              { id: 'stack', label: '证明 1 · 栈空间 O(log n) 归纳分析', icon: Layers },
              { id: 'depth', label: '证明 2 · 递归深度与三者取中曲线', icon: TrendingUp },
              { id: 'backward', label: '证明 3 · 后向分析与五大排序对照', icon: Grid3X3 },
            ] as const
          ).map((t) => {
            const Icon = t.icon
            const active = proofTab === t.id
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setProofTab(t.id)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-sm font-medium transition ${
                  active
                    ? 'bg-[var(--color-ink)] text-white '
                    : 'bg-[var(--color-surface-2)] text-[var(--color-ink-2)] hover:text-[var(--color-ink)]'
                }`}
              >
                <Icon className="h-4 w-4" />
                {t.label}
              </button>
            )
          })}
        </div>
        {proofTab === 'stack' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm sm:text-base leading-8 text-[var(--color-ink-2)]">
                用数学归纳法来证明这一性质非常简洁：假设对任意长度 <MathFormula tex="m < n" />{' '}
                的序列，算法所需栈空间都不超过 <MathFormula tex="\log_2 m" />
                。现在考察长度为 <MathFormula tex="n" /> 的序列，按执行顺序分三个阶段来查看栈的占用情况：
              </p>
              <div className="inline-flex flex-wrap rounded-lg border border-[var(--color-line)] bg-[var(--color-surface-2)] p-1">
                {(['阶段 X · 完成首次划分', '阶段 V · 先处理较短的 V', '阶段 U · 再处理较长的 U'] as const).map(
                  (lbl, i) => (
                    <button
                      key={lbl}
                      type="button"
                      onClick={() => setIndStage(i as 0 | 1 | 2)}
                      className={`rounded-md px-3 py-1.5 text-sm font-medium transition ${
                        indStage === i
                          ? 'bg-white text-[var(--color-ink)]  font-semibold'
                          : 'text-[var(--color-ink-2)]'
                      }`}
                    >
                      {lbl}
                    </button>
                  ),
                )}
              </div>
            </div>
            <div className="rounded-xl border border-[var(--color-line)] bg-[var(--color-surface-2)] p-5 space-y-5">
              <div className="flex h-11 w-full rounded-lg overflow-hidden font-mono text-sm font-bold text-white">
                <div
                  className={`flex items-center justify-center transition-all ${
                    indStage === 2 ? 'bg-ink ring-2 ring-[var(--viz-a-solid)]' : 'bg-ink'
                  }`}
                  style={{ width: '64%' }}
                >
                  较长子任务 U（u ≤ n − 1）
                </div>
                <div className="flex items-center justify-center bg-ink w-10 shrink-0">p</div>
                <div
                  className={`flex items-center justify-center transition-all ${
                    indStage === 1
                      ? 'bg-ink ring-2 ring-[var(--viz-a-solid)]'
                      : indStage === 2
                        ? 'bg-surface-2 text-ink'
                        : 'bg-ink'
                  }`}
                  style={{ width: '32%' }}
                >
                  {indStage === 2 ? 'V 已全部完成' : '较短子任务 V（v ≤ ⌊n/2⌋）'}
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-center">
                <div className="rounded-xl bg-white border border-[var(--color-line)] p-5 space-y-2.5 text-sm sm:text-base leading-8">
                  {indStage === 0 && (
                    <>
                      <div className="font-semibold text-[var(--color-ink)]">
                        阶段 X：首次划分把数组拆成 <MathFormula tex="n = u + 1 + v" />
                      </div>
                      <ul className="list-disc pl-5 space-y-1.5 text-[var(--color-ink-2)]">
                        <li>
                          放在栈顶、准备优先处理的子任务 <strong className="text-ink">V 一定是较轻的那一半</strong>
                          ：长度满足 <MathFormula tex="v \le \lfloor n/2 \rfloor" />。
                        </li>
                        <li>
                          压在栈底等待的子任务 <strong className="text-ink">U 至少减少了一个轴点</strong>：长度满足{' '}
                          <MathFormula tex="u \le n - 1 < n" />。
                        </li>
                      </ul>
                    </>
                  )}
                  {indStage === 1 && (
                    <>
                      <div className="font-semibold text-ink">
                        阶段 V：先完整排好较短的 V（此时 U 只在栈底占 1 格）
                      </div>
                      <p className="text-[var(--color-ink-2)]">
                        根据归纳假设，单独排完长度为 <MathFormula tex="v" /> 的序列最多需要{' '}
                        <MathFormula tex="\log_2 v" /> 的栈空间。再加上栈底一直躺着的那 1 个任务
                        U，这一阶段的峰值空间不会超过：
                      </p>
                      <MathFormula display tex="1 + \log_2 v \;\le\; 1 + \log_2(n/2) \;=\; \log_2 n" />
                    </>
                  )}
                  {indStage === 2 && (
                    <>
                      <div className="font-semibold text-ink">阶段 U：V 排完后栈帧全部释放，再取出 U 开始排序</div>
                      <p className="text-[var(--color-ink-2)]">
                        此时与 V 有关的栈帧已经全部弹出，栈里只剩下 U 自己。再次应用归纳假设，排完长度为{' '}
                        <MathFormula tex="u \le n - 1" /> 的 U 最多需要：
                      </p>
                      <MathFormula display tex="\log_2 u \;\le\; \log_2(n - 1) \;<\; \log_2 n" />
                    </>
                  )}
                </div>
                <div className="rounded-xl bg-white border border-[var(--color-line)] p-5 space-y-3">
                  <div className="text-sm font-medium text-[var(--color-ink-2)]">该阶段的栈空间占用示意</div>
                  <div className="flex items-end gap-4 h-46 pt-2">
                    <div className="flex-1 flex flex-col justify-end h-full">
                      <div
                        className="rounded-t-lg bg-ink text-white font-mono text-sm font-semibold flex items-center justify-center transition-all duration-300"
                        style={{ height: indStage === 1 ? '75%' : indStage === 0 ? '28%' : '0%' }}
                      >
                        {indStage === 1 ? 'log₂(n/2)' : indStage === 0 ? 'V（栈顶）' : ''}
                      </div>
                      <div
                        className="rounded-b-lg bg-ink text-white font-mono text-sm font-semibold flex items-center justify-center transition-all duration-300"
                        style={{ height: indStage === 2 ? '92%' : '25%' }}
                      >
                        {indStage === 2 ? 'log₂(n − 1)' : '1 格（U 暂存）'}
                      </div>
                    </div>
                    <div className="w-36 text-sm font-mono text-[var(--color-ink-2)] border-l-2 border-dashed border-line pl-3 h-full flex flex-col justify-between">
                      <span className="text-ink font-bold">上界 log₂ n</span>
                      <span>
                        {indStage === 0 && '当前：2 格'}
                        {indStage === 1 && '峰值 ≤ log₂ n'}
                        {indStage === 2 && '峰值 < log₂ n'}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
        {proofTab === 'depth' && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm sm:text-base leading-8 text-[var(--color-ink-2)]">
                快速排序并不要求每次都恰好切在正中间。只要轴点落在中间宽度占总长比例为{' '}
                <MathFormula tex="\lambda" /> 的区域内（称为<strong>好轴点</strong>
                ），子问题规模就会按固定比例缩小。拖动滑块调节 <MathFormula tex="\lambda" />
                ，可以看到从“随机选 1 个”升级为“任选 3 个取中位数（三者取中）”后，命中好轴点的概率提升有多显著。
              </p>
              <span className="font-mono text-sm font-bold text-ink bg-surface-2 border border-line px-3 py-1 rounded-full">
                居中带宽度 λ = {lambda.toFixed(2)}
              </span>
            </div>
            <input
              type="range"
              min={0.1}
              max={0.95}
              step={0.05}
              value={lambda}
              onChange={(e) => setLambda(Number(e.target.value))}
              className="w-full h-2 accent-[var(--color-ink)] cursor-pointer"
            />
            <div className="flex h-12 w-full rounded-xl overflow-hidden font-mono text-sm font-semibold text-white">
              <div
                className="bg-ink flex items-center justify-center transition-all"
                style={{ width: `${((1 - lambda) / 2) * 100}%` }}
              >
                {(1 - lambda) / 2 >= 0.16 && `偏侧 (${(((1 - lambda) / 2) * 100).toFixed(0)}%)`}
              </div>
              <div
                className="bg-ink flex items-center justify-center transition-all"
                style={{ width: `${lambda * 100}%` }}
              >
                好轴点区域：宽 λ = {(lambda * 100).toFixed(0)}%
              </div>
              <div
                className="bg-ink flex items-center justify-center transition-all"
                style={{ width: `${((1 - lambda) / 2) * 100}%` }}
              >
                {(1 - lambda) / 2 >= 0.16 && `偏侧 (${(((1 - lambda) / 2) * 100).toFixed(0)}%)`}
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 items-center">
              <div className="rounded-xl border border-[var(--color-line)] bg-[var(--color-surface-2)] p-4">
                <div className="text-sm font-medium text-[var(--color-ink-2)] mb-2">
                  好轴点命中率：<span className="text-ink font-semibold">三者取中 P(λ) = λ(3−λ²)/2</span> 对比{' '}
                  <span className="text-ink-2">单次随机 P = λ</span>
                </div>
                <svg viewBox="0 0 350 240" className="w-full h-60">
                  <line x1="56" y1="194" x2="334" y2="194" stroke="var(--color-line)" strokeWidth="1.6" />
                  <line x1="56" y1="20" x2="56" y2="194" stroke="var(--color-line)" strokeWidth="1.6" />
                  <line
                    x1="56"
                    y1="194"
                    x2="330"
                    y2="24"
                    stroke="var(--color-ink-4)"
                    strokeWidth="2.2"
                    strokeDasharray="6 4"
                  />
                  <path
                    d={Array.from({ length: 41 }, (_, idx) => {
                      const x = idx / 40
                      const y = (x * (3 - x * x)) / 2
                      const sx = 56 + x * 274
                      const sy = 194 - y * 170
                      return `${idx === 0 ? 'M' : 'L'} ${sx.toFixed(1)} ${sy.toFixed(1)}`
                    }).join(' ')}
                    fill="none"
                    stroke="var(--viz-error-solid)"
                    strokeWidth="3.2"
                  />
                  <line
                    x1={56 + lambda * 274}
                    y1="194"
                    x2={56 + lambda * 274}
                    y2={194 - depthMetrics.pMed3 * 170}
                    stroke="var(--viz-a-solid)"
                    strokeDasharray="4 3"
                    strokeWidth="1.8"
                  />
                  <circle
                    cx={56 + lambda * 274}
                    cy={194 - depthMetrics.pSingle * 170}
                    r="5.5"
                    fill="var(--viz-a-solid)"
                  />
                  <circle
                    cx={56 + lambda * 274}
                    cy={194 - depthMetrics.pMed3 * 170}
                    r="6.5"
                    fill="var(--viz-error-solid)"
                  />
                  <text
                    x="46"
                    y="29"
                    fontSize="14"
                    textAnchor="end"
                    fill="var(--viz-a-text)"
                    fontFamily="Consolas, 'SimSun', monospace"
                  >
                    1.0
                  </text>
                  <text
                    x="46"
                    y="114"
                    fontSize="14"
                    textAnchor="end"
                    fill="var(--viz-a-text)"
                    fontFamily="Consolas, 'SimSun', monospace"
                  >
                    0.5
                  </text>
                  <text
                    x="46"
                    y="199"
                    fontSize="14"
                    textAnchor="end"
                    fill="var(--viz-a-text)"
                    fontFamily="Consolas, 'SimSun', monospace"
                  >
                    0
                  </text>
                  <text
                    x="193"
                    y="220"
                    fontSize="14.5"
                    textAnchor="middle"
                    fill="var(--viz-a-text)"
                    fontFamily="Consolas, 'SimSun', monospace"
                  >
                    λ = 0.5
                  </text>
                  <text
                    x="330"
                    y="220"
                    fontSize="14.5"
                    textAnchor="end"
                    fill="var(--viz-a-text)"
                    fontFamily="Consolas, 'SimSun', monospace"
                  >
                    1.0
                  </text>
                </svg>
              </div>
              <div className="space-y-3 text-sm leading-7">
                <div className="rounded-xl border border-[var(--color-line)] bg-[var(--color-surface)] p-4 space-y-2">
                  <div className="flex justify-between">
                    <span className="text-[var(--color-ink-2)]">单次随机命中好轴点概率：</span>
                    <strong className="font-mono">{(depthMetrics.pSingle * 100).toFixed(1)}%</strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-ink font-medium">三者取中命中好轴点概率：</span>
                    <strong className="font-mono text-ink">{(depthMetrics.pMed3 * 100).toFixed(2)}%</strong>
                  </div>
                  <div className="flex justify-between pt-2 border-t border-[var(--color-line)]">
                    <span className="text-[var(--color-ink-2)]">
                      任意路径上好轴点上限 <MathFormula tex="d(n,\lambda)" />：
                    </span>
                    <strong className="font-mono">{depthMetrics.factor.toFixed(2)} · log₂ n</strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[var(--color-ink-2)]">期望递归深度（单随机 / 三者取中）：</span>
                    <strong className="font-mono text-ink">
                      {depthMetrics.expDepthSingle.toFixed(2)} / {depthMetrics.expDepthMed3.toFixed(2)} log₂ n
                    </strong>
                  </div>
                </div>
                <div className="rounded-xl border border-line bg-surface-2 p-4 leading-7 text-[var(--color-ink-2)] space-y-2">
                  <div className="font-semibold text-ink">高概率结论与 Chernoff 尾界直觉（取 λ = 0.5）：</div>
                  <p>
                    每命中 1 次好轴点，子区间至多缩为原来的 <MathFormula tex="3/4" />
                    ，因此任何路径只需收集 <MathFormula tex="d(n)=\log_{4/3} n \approx 2.41\log_2 n" />{' '}
                    个好轴点即可触底。 若走了 <MathFormula tex="D(n)=4d(n)\approx 9.64\log_2 n" /> 步（每次命中率{' '}
                    <MathFormula tex="1/2" />
                    ，期望命中 <MathFormula tex="2d(n)" /> 次）却连一半都未达到（少于 <MathFormula tex="d(n)" />{' '}
                    次），由 <strong>Chernoff 尾界</strong>，这种大幅偏离期望的坏事件概率呈指数衰减至{' '}
                    <MathFormula tex="\le n^{-1.343}" />
                    ；再对全部 <MathFormula tex="n" /> 个叶子取联合上界，整棵树深度不超过{' '}
                    <MathFormula tex="D(n)" /> 的概率至少为{' '}
                    <MathFormula tex="1 - n\cdot n^{-1.343} = 1 - n^{-0.343}" />（<MathFormula tex="n=10^6" /> 时超
                    99.1%）。
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}
        {proofTab === 'backward' && (
          <RankPairs setBwN={setBwN} setBwPair={setBwPair} bwN={bwN} bwPair={bwPair} bwSummary={bwSummary} />
        )}
      </div>
      <details className="derivation">
        <summary>展开原理与推导</summary>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-3">
            <h3 className="text-lg font-semibold text-[var(--color-ink)]">
              优先处理短区间，限制同时等待的任务数量
            </h3>
            <p className="leading-8">
              <strong>递归树高度</strong>
              衡量的是“划分链条的最长路径”，它只取决于轴点选得好不好；如果每次划分都极度偏斜，树高依然会达到{' '}
              <MathFormula tex="\Theta(n)" />
              （运行时间退化为 <MathFormula tex="O(n^2)" />
              ）。
            </p>
            <p className="leading-8">
              而<strong>任务栈深度</strong>衡量的是“同一时刻挂在内存里尚未开始处理的子区间个数”。采用 Sedgewick
              顺序——<strong>较大子区间先入栈，较小子区间立即处理</strong>
              ——后，栈里每多压一层待办任务，当前处理规模至少减半（
              <MathFormula tex="\le \lfloor n/2 \rfloor" />
              ）。因此哪怕递归树高达 <MathFormula tex="n" /> 层，栈中同时驻留的任务帧也绝不超过{' '}
              <MathFormula tex="\log_2 n" />。
            </p>
          </div>
          <div className="space-y-3">
            <h3 className="text-lg font-semibold text-[var(--color-ink)]">
              从元素移动和内存访问理解排序的实际耗时
            </h3>
            <p className="leading-8">
              比较次数只反映了排序工作的一部分。以数组为例，相邻元素通常会一起被读入缓存，因此读写位置是否连续也会影响运行时间。
            </p>
            <p className="leading-8">
              快速排序的一趟划分通常沿连续的数组位置扫描。堆排序下滤时，需要从父节点跳到它的孩子，例如从位置 i 跳到
              2i+1。越靠近底层，这两个位置隔得越远。比较这两种方法时，除了统计比较次数，还可以记录每一步读写的位置。
            </p>
          </div>
        </div>
      </details>
    </div>
  )
}
