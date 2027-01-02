import { useMemo, useState } from 'react'
import { Grid, Layers, Coins } from 'lucide-react'
import { MathFormula } from '../../../../ui/MathFormula'
import { computeFrobeniusReachable } from '../trace'
import { Frobenius } from './Frobenius'
type ShellProofTab = 'theoremK' | 'frobenius' | 'sequences'
export default function Experiment() {
  const [proofTab, setProofTab] = useState<ShellProofTab>('frobenius')
  const [lemmaSorted, setLemmaSorted] = useState(false)
  const [frobG, setFrobG] = useState(3)
  const [frobH, setFrobH] = useState(7)
  const [psPhase, setPsPhase] = useState<'wide' | 'narrow'>('wide')
  const frob = useMemo(() => computeFrobeniusReachable(frobG, frobH, 39), [frobG, frobH])
  const lemmaX = lemmaSorted ? [2, 3, 4, 5, 8] : [4, 3, 5, 8, 2]
  const lemmaY = lemmaSorted ? [0, 2, 3, 5, 6, 8, 9] : [5, 0, 9, 2, 8, 3, 6]
  return (
    <div className="proof">
      <div className="rounded-xl border border-[var(--color-line)] bg-white p-6 space-y-6">
        <div className="flex flex-wrap gap-2 border-b border-[var(--color-line)] pb-3.5">
          {(
            [
              { id: 'frobenius', label: '证明 1 · 邮票问题 x(g,h) = gh−g−h', icon: Coins },
              { id: 'theoremK', label: '证明 2 · 引理 L 与 Knuth 定理 K', icon: Layers },
              { id: 'sequences', label: '证明 3 · PS 序列 O(n^3/2) 与 Pratt / Sedgewick', icon: Grid },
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
        {proofTab === 'frobenius' && (
          <Frobenius setFrobG={setFrobG} setFrobH={setFrobH} frobG={frobG} frobH={frobH} frob={frob} />
        )}
        {proofTab === 'theoremK' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm sm:text-base leading-8 text-[var(--color-ink-2)]">
                <strong>定理 K（Knuth）：</strong>一个已经 <MathFormula tex="g" />
                -有序的序列，在经过 <MathFormula tex="h" />
                -排序之后，仍然保持 <MathFormula tex="g" />
                -有序。 为了理解这个看似违背直觉的结论，可以先看下面的<strong>引理 L</strong>：把{' '}
                <MathFormula tex="h" />
                -排序矩阵中 <code className="font-mono">[i]</code> 与 <code className="font-mono">[i+g]</code>{' '}
                所在的两列对齐，原本重叠区逐位满足 <MathFormula tex="X \le Y" />
                ；现在点击按钮分别对两列独立排序，看看不等关系是否依然成立。
              </p>
              <button
                type="button"
                onClick={() => setLemmaSorted((v) => !v)}
                className="rounded-lg bg-[var(--color-ink)] px-4 py-2 text-sm font-semibold text-white  hover:brightness-110 transition"
              >
                {lemmaSorted ? '恢复排序前状态（X, Y）' : '分别对 X 和 Y 独立排序 → 验证 X′ ≤ Y′'}
              </button>
            </div>
            <div className="rounded-xl border border-[var(--color-line)] bg-[var(--color-surface-2)] p-5 space-y-5 overflow-x-auto">
              <div className="flex flex-col items-center gap-2.5 min-w-[640px]">
                <div className="flex items-center gap-2">
                  <span className="w-10 font-mono text-sm font-bold text-ink text-right">
                    {lemmaSorted ? "X'" : 'X'}
                  </span>
                  {[0, 1, 2, 3].map((pad) => (
                    <div key={pad} className="w-14 h-14" />
                  ))}
                  {lemmaX.map((val, idx) => {
                    const inOverlap = idx < 3
                    return (
                      <div
                        key={idx}
                        className={`algo-tile flex h-14 w-14 items-center justify-center rounded-xl border font-mono text-base font-bold ${
                          inOverlap
                            ? 'bg-ink text-white border-line ring-2 ring-[var(--viz-error-solid)]'
                            : 'bg-surface-2 text-ink border-line'
                        }`}
                      >
                        {val}
                      </div>
                    )
                  })}
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-10" />
                  {[0, 1, 2, 3].map((pad) => (
                    <div key={pad} className="w-14" />
                  ))}
                  {[0, 1, 2].map((k) => (
                    <div key={k} className="w-14 text-center font-mono text-lg font-bold text-ink">
                      ≤
                    </div>
                  ))}
                  {[3, 4].map((pad) => (
                    <div key={pad} className="w-14" />
                  ))}
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-10 font-mono text-sm font-bold text-ink text-right">
                    {lemmaSorted ? "Y'" : 'Y'}
                  </span>
                  {lemmaY.map((val, idx) => {
                    const inOverlap = idx >= 4
                    return (
                      <div
                        key={idx}
                        className={`algo-tile flex h-14 w-14 items-center justify-center rounded-xl border font-mono text-base font-bold ${
                          inOverlap
                            ? 'bg-ink text-white border-line ring-2 ring-[var(--viz-a-solid)]'
                            : 'bg-surface-2 text-ink border-line'
                        }`}
                      >
                        {val}
                      </div>
                    )
                  })}
                  {[0, 1].map((pad) => (
                    <div key={pad} className="w-14 h-14" />
                  ))}
                </div>
              </div>
              <div className="rounded-xl bg-white border border-line p-4 text-sm sm:text-base text-[var(--color-ink-2)] leading-8 space-y-2">
                <div className="font-semibold text-ink">引理 L 的两行反证法（鸽巢隔离）→ 直推定理 K：</div>
                <p>
                  <strong>1. 反证假设：</strong>假设分别排序后，重叠区第 <MathFormula tex="k" /> 位出现反超{' '}
                  <MathFormula tex="X'[k] > Y'[k]" />
                  。则 <MathFormula tex="X" /> 中至少有 <MathFormula tex="m - k" /> 个元素{' '}
                  <MathFormula tex="\ge X'[k] > Y'[k]" />
                  ，同时 <MathFormula tex="Y" /> 中至少有 <MathFormula tex="k + 1" /> 个元素{' '}
                  <MathFormula tex="\le Y'[k]" />。
                </p>
                <p>
                  <strong>2. 鸽巢矛盾并导出定理 K：</strong>上述两组元素无法错开配对，必存在某一原配对{' '}
                  <MathFormula tex="x \le y" /> 同时落在两边，导出 <MathFormula tex="x \ge X'[k] > Y'[k] \ge y" />
                  ，矛盾！将引理 L 逐一应用到 <MathFormula tex="h" />
                  -排序矩阵中任意相距 <MathFormula tex="g" /> 的两列，即直接证明 <strong>定理 K</strong>：
                  <MathFormula tex="h" />
                  -排序绝不破坏既有的 <MathFormula tex="g" />
                  -有序性。
                </p>
              </div>
            </div>
          </div>
        )}
        {proofTab === 'sequences' && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h4 className="text-base font-semibold text-[var(--color-ink)]">
                PS（Hibbard）序列 <MathFormula tex="O(n^{3/2})" /> 的两阶段夹逼证明
              </h4>
              <div className="inline-flex rounded-lg border border-[var(--color-line)] bg-[var(--color-surface-2)] p-1">
                <button
                  type="button"
                  onClick={() => setPsPhase('wide')}
                  className={`rounded-md px-3.5 py-1.5 text-sm font-medium transition ${
                    psPhase === 'wide' ? 'bg-white text-ink  font-semibold' : 'text-[var(--color-ink-2)]'
                  }`}
                >
                  前阶段：宽而扁（hₖ &gt; √n）
                </button>
                <button
                  type="button"
                  onClick={() => setPsPhase('narrow')}
                  className={`rounded-md px-3.5 py-1.5 text-sm font-medium transition ${
                    psPhase === 'narrow' ? 'bg-white text-ink  font-semibold' : 'text-[var(--color-ink-2)]'
                  }`}
                >
                  后阶段：窄而高（hₖ ≤ √n）
                </button>
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-center rounded-xl border border-[var(--color-line)] bg-[var(--color-surface-2)] p-5">
              <div className="md:col-span-5 flex items-center justify-center">
                <svg viewBox="0 0 380 260" className="w-full max-w-[380px] h-64">
                  <rect
                    x="14"
                    y="170"
                    width="352"
                    height="54"
                    rx="7"
                    fill={psPhase === 'wide' ? 'var(--viz-a-solid)' : 'var(--color-surface-2)'}
                    stroke={psPhase === 'wide' ? 'var(--viz-a-solid)' : 'var(--viz-a-stroke)'}
                    strokeWidth="1.6"
                  />
                  <rect
                    x="194"
                    y="104"
                    width="172"
                    height="120"
                    rx="7"
                    fill="var(--viz-error-solid)"
                    fillOpacity="0.82"
                    stroke="var(--viz-error-text)"
                    strokeWidth="1.6"
                  />
                  <rect
                    x="280"
                    y="14"
                    width="86"
                    height="210"
                    rx="7"
                    fill={psPhase === 'narrow' ? 'var(--viz-a-text)' : 'var(--viz-a-fill)'}
                    fillOpacity={psPhase === 'narrow' ? '0.96' : '0.92'}
                    stroke={psPhase === 'narrow' ? 'var(--viz-a-text)' : 'var(--viz-a-stroke)'}
                    strokeWidth="1.6"
                  />
                  <text
                    x="104"
                    y="202"
                    fontSize="14.5"
                    fontWeight="700"
                    textAnchor="middle"
                    fill={psPhase === 'wide' ? 'var(--color-surface)' : 'var(--viz-a-text)'}
                    fontFamily="Consolas, 'SimSun', monospace"
                  >
                    宽而扁 hₖ &gt; √n
                  </text>
                  <text
                    x="236"
                    y="134"
                    fontSize="14"
                    fontWeight="700"
                    textAnchor="middle"
                    fill="var(--color-surface)"
                    fontFamily="Consolas, 'SimSun', monospace"
                  >
                    分界
                  </text>
                  <text
                    x="236"
                    y="156"
                    fontSize="14"
                    fontWeight="700"
                    textAnchor="middle"
                    fill="var(--color-surface)"
                    fontFamily="Consolas, 'SimSun', monospace"
                  >
                    √n×√n
                  </text>
                  <text
                    x="323"
                    y="56"
                    fontSize="14.5"
                    fontWeight="700"
                    textAnchor="middle"
                    fill={psPhase === 'narrow' ? 'var(--color-surface)' : 'var(--viz-a-text)'}
                    fontFamily="Consolas, 'SimSun', monospace"
                  >
                    窄而高
                  </text>
                  <text
                    x="323"
                    y="80"
                    fontSize="14"
                    fontWeight="700"
                    textAnchor="middle"
                    fill={psPhase === 'narrow' ? 'var(--color-surface)' : 'var(--viz-a-text)'}
                    fontFamily="Consolas, 'SimSun', monospace"
                  >
                    hₖ≤√n
                  </text>
                  <text x="190" y="248" fontSize="14" textAnchor="middle" fill="var(--viz-a-text)">
                    ← 宽度 hₖ 增大 ｜ 高度 n/hₖ 向上增大 ↑
                  </text>
                </svg>
              </div>
              <div className="md:col-span-7 rounded-xl bg-white border border-[var(--color-line)] p-5 text-sm sm:text-base leading-8 space-y-2.5">
                {psPhase === 'wide' ? (
                  <>
                    <div className="font-semibold text-ink">
                      前阶段（
                      <MathFormula tex="h_k > \sqrt{n}" />
                      ，矩阵宽而扁）：
                    </div>
                    <p className="text-[var(--color-ink-2)]">
                      这个阶段还不需要用到邮票问题，哪怕对每一列直接按最坏情况的插入排序来估计也足够快。因为列数{' '}
                      <MathFormula tex="h_k" /> 很大，每一列的高度 <MathFormula tex="n / h_k" />{' '}
                      非常矮，单列最多耗时 <MathFormula tex="O((n/h_k)^2)" />
                      ，乘以 <MathFormula tex="h_k" /> 列合计 <MathFormula tex="O(n^2 / h_k)" />
                      。由于 <MathFormula tex="h_k" /> 近似以 2
                      为公比递减，所有趟次加起来是一个等比数列，由最大的那一项主导：
                    </p>
                    <MathFormula
                      display
                      tex="\sum_{k > t/2} O\!\left(\frac{n^2}{h_k}\right) = O\!\left(\frac{n^2}{h_{t/2+1}}\right) = O\!\left(\frac{n^2}{\sqrt{n}}\right) = O(n^{3/2})"
                    />
                  </>
                ) : (
                  <>
                    <div className="font-semibold text-ink">
                      后阶段（
                      <MathFormula tex="h_k \le \sqrt{n}" />
                      ，矩阵窄而高）：
                    </div>
                    <p className="text-[var(--color-ink-2)]">
                      进入后阶段时，数组已经做过前面相邻且互素的 <MathFormula tex="h_{k+2}" /> 与{' '}
                      <MathFormula tex="h_{k+1}" /> 两趟排序。因 PS 序列近似翻倍，有{' '}
                      <MathFormula tex="h_{k+2} \approx 4h_k,\; h_{k+1} \approx 2h_k \implies x(h_{k+2}, h_{k+1}) \approx 8h_k^2" />
                      ；再除以当前列步长 <MathFormula tex="h_k" />
                      ，每列内每个元素账上的逆序对至多 <MathFormula tex="\le 8h_k" /> 个。于是本趟总耗时不超过{' '}
                      <MathFormula tex="O(n \cdot h_k)" />
                      ，按等比数列求和依然由分界处的最大项主导：
                    </p>
                    <MathFormula
                      display
                      tex="\sum_{k \le t/2} O(n \cdot h_k) = O(n \cdot h_{t/2}) = O(n \cdot \sqrt{n}) = O(n^{3/2})"
                    />
                  </>
                )}
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm sm:text-base leading-8">
              <div className="rounded-xl border border-line bg-surface-2 p-5 space-y-2">
                <div className="font-semibold text-ink">Pratt 序列的每一趟都只需线性时间</div>
                <p className="text-[var(--color-ink-2)]">
                  做间距为 <MathFormula tex="d" /> 的一趟插入排序时，先看较大的两个间距
                  <MathFormula tex="3d" /> 和 <MathFormula tex="2d" />
                  。小于数组长度的间距已经处理过，超过或等于数组长度的间距则没有需要比较的数对。因此每列都同时满足
                  3-有序和 2-有序。套用邮票公式 <MathFormula tex="x(2, 3) = 2\times 3 - 2 - 3 = 1" />
                  。也可以直接从下标看出来，列内相距至少两格的距离都能写成若干个 2 和 3
                  相加。因此只有相邻元素可能颠倒，每个数向前最多移动一格，每趟耗时 <MathFormula tex="O(n)" />
                  。两种因子 2 和 3 的指数各有对数级的取值个数，因此总时间为 <MathFormula tex="O(n\log^2 n)" />。
                </p>
              </div>
              <div className="rounded-xl border border-line bg-surface-2 p-5 space-y-2">
                <div className="font-semibold text-ink">Sedgewick 序列（1986）：兼顾趟数与逆序抑制</div>
                <p className="text-[var(--color-ink-2)]">
                  由 <MathFormula tex="\{9\cdot 4^k - 9\cdot 2^k + 1\} \cup \{4^k - 3\cdot 2^k + 1\}" />{' '}
                  两组数交错合并而成（<code className="font-mono text-sm">1, 5, 19, 41, 109, 209, ...</code>
                  ）。它既保持了像 PS 序列那样只有 <MathFormula tex="O(\log n)" /> 趟的精简趟数，又具备接近 Pratt
                  序列的逆序消除能力，最坏情况达到 <MathFormula tex="O(n^{4/3})" />
                  ，平均情况约为 <MathFormula tex="O(n^{7/6})" />。
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
      <details className="derivation">
        <summary>展开原理与推导</summary>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-3">
            <h3 className="text-lg font-semibold text-[var(--color-ink)]">理解希尔排序的两个关键问题</h3>
            <ul className="list-disc pl-5 space-y-3 leading-8">
              <li>
                <strong>列内使用插入排序，可以利用已经形成的次序</strong>
                因为插入排序具有很好的<strong>输入敏感性</strong>：如果数组里有 <MathFormula tex="I" />{' '}
                个逆序对，插入排序的耗时恰好是 <MathFormula tex="O(n + I)" />
                。前面几趟大间距排序已经把大部分逆序对消除掉了，后续每一列其实几乎有序，插入排序就能接近线性时间快速收尾。
              </li>
              <li>
                <strong>前几趟的远距离移动会减少最后一趟的工作</strong>
                直接执行 1-排序时，相邻元素交换一次最多只能消除 1 个逆序对；而前期按较大间距{' '}
                <MathFormula tex="d" /> 排序时，元素一次跨步跳过 <MathFormula tex="d" /> 个位置，可以同时消除多达{' '}
                <MathFormula tex="2d - 1" /> 个逆序对，从而大幅降低总工作量。
              </li>
            </ul>
          </div>
          <div className="space-y-3">
            <h3 className="text-lg font-semibold text-[var(--color-ink)]">原始折半序列在交错输入上留下的逆序</h3>
            <p className="leading-8">
              可以点击上方的“<strong>经典交错用例</strong>”并切换为 <strong>Shell 原始序列</strong>{' '}
              来亲自观察。因为序列 <MathFormula tex="\{1, 2, 4, 8, \dots\}" /> 中除 1 以外全是偶数，所以在{' '}
              <MathFormula tex="d = 8, 4, 2" />{' '}
              这几趟排序中，偶数下标的元素只和偶数下标比较，奇数下标的元素只和奇数下标比较，两组元素始终互不接触。
            </p>
            <p className="leading-8">
              于是直到最后一趟 <MathFormula tex="d = 1" />{' '}
              开始前，所有较大的数仍整齐地待在偶数位，较小的数仍待在奇数位，留下了{' '}
              <MathFormula tex="1 + 2 + \cdots + n/2 = \Omega(n^2/4)" />{' '}
              个逆序对。问题的根源就在于：序列中相邻两项不互素。
            </p>
          </div>
        </div>
      </details>
    </div>
  )
}
