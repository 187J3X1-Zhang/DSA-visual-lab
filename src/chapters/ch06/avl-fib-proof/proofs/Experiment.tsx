import type { ProofProps } from '../../../../lesson/types'
import { useMemo, useState } from 'react'
import { Sigma, Layers } from 'lucide-react'
import { MathFormula } from '../../../../ui/MathFormula'
import { FIB_TABLE_14, LOG_PHI_2, maxAvlHeightForNodes, verifyAllFibDeletions } from '../trace'
import { GrowthChart } from './GrowthChart'
const DERIVATION_STEPS = [
  {
    step: 1,
    title: '固定高度，数出最少需要的节点',
    tex: 'S(0) = 1,\\quad S(1) = 2,\\quad S(h) = 1 + S(h-1) + S(h-2)',
    explanation:
      '先把树高固定在 h，记最少需要的节点数为 S(h)。要达到这个高度，至少一侧的子树要高达 h − 1。另一侧可以矮一些，最多只能矮一层，否则根就会失衡。取两侧的高度分别为 h − 1 和 h − 2，再让它们各自只用刚够的节点。把两边的数量相加，最后别忘了算上根。',
  },
  {
    step: 2,
    title: '两边同加 1（外部空链数），消去常数项',
    tex: 'S(h) + 1 = \\bigl[S(h-1) + 1\\bigr] + \\bigl[S(h-2) + 1\\bigr]',
    explanation:
      '把每项加 1 有一个直观的解释。设一棵二叉树有 k 个实节点，它们一共提供 2k 个孩子位置。其中 k−1 个位置连向根以外的节点，余下 k+1 个就是空链接。把左右子树连在根下，它们的空链接合起来正好是整棵树的空链接。记 T(h) = S(h) + 1，便得到 T(h) = T(h−1) + T(h−2)。',
  },
  {
    step: 3,
    title: '对齐 Fibonacci 数列初值',
    tex: 'S(0)+1 = 2 = \\operatorname{fib}(3),\\quad S(1)+1 = 3 = \\operatorname{fib}(4) \\implies S(h) + 1 = \\operatorname{fib}(h + 3)',
    explanation:
      '从 0、1 开始，把相邻两项加起来，就依次得到 1、2、3、5、8。我们刚算出的 T(0) 和 T(1) 是 2 和 3，恰好接上了这列数的第 3 和第 4 项（从 0 数起）。往后用的又是同一个加法规则，所以 T(h) = fib(h + 3)。最后减去刚才加上的 1，就得到 S(h)。',
  },
  {
    step: 4,
    title: '借助黄金比例给出指数级下界',
    tex: '\\phi = (1+\\sqrt{5})/2,\\quad \\phi^2=\\phi+1,\\quad S(h)\\ge \\phi^{h-1}+\\phi^{h-2}=\\phi^h \\quad (h\\ge 2)',
    explanation:
      '要估计树高，只需知道节点数增长得有多快。黄金比例 φ 约为 1.618，它满足 φ² = φ + 1，所以相邻两个幂相加恰好是下一个幂。先看起点，S(0) = 1，S(1) = 2，分别不小于 1 和 φ。往后每一项都等于前两项之和再加 1，因此始终有 S(h) ≥ φʰ。',
  },
  {
    step: 5,
    title: '两边取对数，反解树高上界',
    tex: 'n \\ge S(h) \\ge \\phi^h \\implies h \\le \\log_\\phi n = (\\log_\\phi 2)\\log_2 n = O(\\log n)',
    explanation:
      '一棵有 n 个节点的非空 AVL 树，至少要有 S(h) 个节点才能长到高度 h。用上一步的下界，得到 n ≥ φʰ。因为 φ 大于 1，两边取以 φ 为底的对数，不等号方向保持不变。换成以 2 为底，前面的系数约为 1.4404。这样就从每个节点的局部平衡条件推得了整棵树的高度上界。',
  },
]
export default function Experiment({ values, apply }: ProofProps) {
  const fibH = values.h!
  const [check, show] = useState(false)
  const [activeDerivStep, setActiveDerivStep] = useState<number>(1)
  const [chartN, setChartN] = useState<number>(200)
  const handleHeightChange = (h: number, focus = true) => apply({ h, key: FIB_TABLE_14[h].minNodes }, focus)
  const growthChart = useMemo(() => {
    const maxN = 1000
    const maxY = 34
    const W = 680
    const H = 315
    const padL = 62
    const padR = 28
    const padT = 36
    const padB = 48
    const plotW = W - padL - padR
    const plotH = H - padT - padB
    const xOf = (n: number) => padL + ((n - 1) / (maxN - 1)) * plotW
    const yOf = (val: number) => padT + plotH - (Math.min(val, maxY) / maxY) * plotH
    const sqrtPts: string[] = []
    const upperPts: string[] = []
    const idealPts: string[] = []
    const stairPts: string[] = []
    for (let n = 1; n <= maxN; n += 4) {
      sqrtPts.push(`${sqrtPts.length === 0 ? 'M' : 'L'} ${xOf(n).toFixed(1)} ${yOf(Math.sqrt(n)).toFixed(1)}`)
      upperPts.push(
        `${upperPts.length === 0 ? 'M' : 'L'} ${xOf(n).toFixed(1)} ${yOf(LOG_PHI_2 * Math.log2(n)).toFixed(1)}`,
      )
      idealPts.push(
        `${idealPts.length === 0 ? 'M' : 'L'} ${xOf(n).toFixed(1)} ${yOf(Math.floor(Math.log2(n))).toFixed(1)}`,
      )
    }
    let prevH = 0
    stairPts.push(`M ${xOf(1).toFixed(1)} ${yOf(0).toFixed(1)}`)
    for (let n = 2; n <= maxN; n++) {
      const h = maxAvlHeightForNodes(n)
      if (h !== prevH) {
        stairPts.push(`L ${xOf(n).toFixed(1)} ${yOf(prevH).toFixed(1)}`)
        stairPts.push(`L ${xOf(n).toFixed(1)} ${yOf(h).toFixed(1)}`)
        prevH = h
      }
    }
    stairPts.push(`L ${xOf(maxN).toFixed(1)} ${yOf(prevH).toFixed(1)}`)
    return {
      W,
      H,
      padL,
      padR,
      padT,
      padB,
      maxY,
      xOf,
      yOf,
      sqrtPath: sqrtPts.join(' '),
      upperPath: upperPts.join(' '),
      idealPath: idealPts.join(' '),
      stairPath: stairPts.join(' '),
      probe: {
        x: xOf(chartN),
        ideal: Math.floor(Math.log2(chartN)),
        fibMax: maxAvlHeightForNodes(chartN),
        upper144: LOG_PHI_2 * Math.log2(chartN),
        sqrtVal: Math.sqrt(chartN),
      },
    }
  }, [chartN])
  return (
    <div className="proof">
      <div className="space-y-3">
        <label>
          树高 h = {fibH}　
          <input
            type="range"
            min={0}
            max={5}
            value={fibH}
            onChange={(e) => handleHeightChange(+e.currentTarget.value, false)}
          />
        </label>
        <button className="secondary" aria-expanded={check} onClick={() => show(!check)}>
          逐个验证高度 {fibH} 的最小树删点后是否降高
        </button>
        {check && (
          <div className="flex flex-wrap gap-2">
            {verifyAllFibDeletions(fibH).map((v) => (
              <button key={v.key} className="secondary" onClick={() => apply({ h: fibH, key: v.key })}>
                删 {v.key} · 高 {v.beforeHeight} → {v.afterHeight} {v.droppedByOne ? '✓' : '×'}
              </button>
            ))}
          </div>
        )}
      </div>
      <div className="space-y-5">
        <div className="rounded-xl border border-[var(--color-line)] bg-white p-6 space-y-5">
          <div className="space-y-2">
            <h3 className="inline-flex items-center gap-2 text-lg font-semibold text-[var(--color-ink)]">
              <Sigma className="h-5 w-5 text-[var(--color-ink)]" />从 <MathFormula tex="S(h)" /> 递推式到{' '}
              <MathFormula tex="h = O(\log n)" />
            </h3>
            <p className="text-sm sm:text-base leading-8 text-[var(--color-ink-2)]">
              用 12 个节点能搭出高度为 4 的 AVL 树。若想再高一层，至少需要 20
              个节点。下面分五步来算这些数，再用它们估计一棵树最高能长到哪里。
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm leading-7">
            <div className="rounded-xl border border-line bg-surface-2 px-4 py-3 text-[var(--color-ink-2)]">
              <strong className="text-ink">先固定高度。</strong>用 S(h) 记下高度为 h
              时最少需要的节点数。如果手上只有 19 个节点，而 S(5) = 20，那么高度就到不了
              5。按同样的办法，找到第一个超过节点总数的 S(h)，就能排除这个高度和更高的树。
            </div>
            <div className="rounded-xl border border-line bg-surface-2 px-4 py-3 text-[var(--color-ink-2)]">
              <strong className="text-ink">再数一遍空链接。</strong>
              一棵只有根的树有两个空链接。每添一个节点，就用掉一个空链接，又带来两个新的，合起来多出一个。因此有
              S(h) 个节点的树，恰好有 S(h) + 1 个空链接。
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {DERIVATION_STEPS.map((item) => {
              const active = activeDerivStep === item.step
              return (
                <button
                  key={item.step}
                  type="button"
                  onClick={() => setActiveDerivStep(item.step)}
                  className={`rounded-lg border px-3 py-1.5 text-sm font-medium transition ${
                    active
                      ? 'border-line bg-surface-2 text-ink font-semibold'
                      : 'border-[var(--color-line)] bg-[var(--color-surface-2)] text-[var(--color-ink-2)] hover:border-line'
                  }`}
                >
                  第 {item.step} 步：{item.title}
                </button>
              )
            })}
          </div>
          {(() => {
            const cur = DERIVATION_STEPS[activeDerivStep - 1]
            return (
              <div className="rounded-xl border border-line bg-surface-2 p-5 space-y-3">
                <div className="text-base font-semibold text-ink">
                  第 {cur.step} 步 · {cur.title}
                </div>
                <div className="rounded-lg border border-[var(--color-line)] bg-white px-4 py-3 overflow-x-auto">
                  <MathFormula tex={cur.tex} display />
                </div>
                <p className="text-sm sm:text-base leading-8 text-[var(--color-ink)]">{cur.explanation}</p>
              </div>
            )
          })()}
        </div>
        <GrowthChart chartN={chartN} setChartN={setChartN} growthChart={growthChart} />
        <div className="rounded-xl border border-[var(--color-line)] bg-white p-6 space-y-4">
          <div className="space-y-1.5">
            <h3 className="inline-flex items-center gap-2 text-lg font-semibold text-[var(--color-ink)]">
              <Layers className="h-5 w-5 text-[var(--color-ink)]" />
              数值对照表：高度 <MathFormula tex="h = 0 \dots 14" /> 的最少节点规模 <MathFormula tex="S(h)" />
            </h3>
            <p className="text-sm sm:text-base leading-8 text-[var(--color-ink-2)]">
              点击表格中 <MathFormula tex="h \le 5" /> 的任意一行，可直接切换上方交互舞台中的{' '}
              <code className="font-mono">fibAVL(h)</code> 结构。
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm sm:text-base leading-7 border-collapse font-mono">
              <thead>
                <tr className="border-b border-[var(--color-line)] text-[var(--color-ink-3)] font-sans">
                  <th className="py-2 pr-4 font-semibold">树高 h</th>
                  <th className="py-2 pr-4 font-semibold">最少节点 S(h)</th>
                  <th className="py-2 pr-4 font-semibold">fib(h + 3) = S(h) + 1</th>
                  <th className="py-2 pr-4 font-semibold">理想下界 ⌊log₂ S(h)⌋</th>
                  <th className="py-2 font-semibold">1.44 log₂ S(h)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--color-line)]">
                {FIB_TABLE_14.map((row) => {
                  const selectable = row.h <= 5
                  const isSelected = row.h === fibH
                  return (
                    <tr
                      key={row.h}
                      onClick={() => selectable && handleHeightChange(row.h)}
                      className={`${
                        isSelected
                          ? 'bg-surface-2 text-ink font-semibold'
                          : selectable
                            ? 'hover:bg-[var(--color-surface-2)] cursor-pointer'
                            : ''
                      }`}
                    >
                      <td className="py-2 pr-4">
                        {row.h}
                        {selectable && (
                          <span className="ml-2 font-sans text-xs text-ink">
                            {isSelected ? '当前展示' : '点击查看'}
                          </span>
                        )}
                      </td>
                      <td className="py-2 pr-4 font-bold text-[var(--color-ink)]">
                        {row.minNodes.toLocaleString()}
                      </td>
                      <td className="py-2 pr-4 text-[var(--color-ink-2)]">{row.fibShift.toLocaleString()}</td>
                      <td className="py-2 pr-4 text-ink">{row.idealHeight}</td>
                      <td className="py-2 text-ink">{row.upperBound.toFixed(2)}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
      <details className="derivation">
        <summary>展开原理与推导</summary>
        <div className="space-y-5 leading-8">
          <p className="leading-8">
            按升序把 1 到 7 插入普通二叉搜索树，会得到一条高度为 6 的右链。AVL
            树在每个节点都检查左右子树的高度差。这个差的绝对值至多为
            1，因此一侧向下延伸时，另一侧也要有足够的节点支撑相近的高度。
          </p>
          <p className="leading-8">
            把局部的平衡条件用到每一层，就能估计整棵树的高度。 先固定高度
            h，再算出达到这个高度至少需要的节点数。让较高的子树达到高度 h−1，较矮的子树只取允许的最低高度
            h−2，对它们继续使用相同的方法，就得到图中的
            <code className="font-mono text-sm bg-[var(--color-surface-2)] px-1.5 py-0.5 rounded">fibAVL(h)</code>
            。
          </p>
          <p className="leading-8">
            因为{' '}
            <code className="font-mono text-sm bg-[var(--color-surface-2)] px-1.5 py-0.5 rounded">fibAVL(h)</code>{' '}
            已经是高度 <MathFormula tex="h" /> 下节点数最少的合法 AVL 树，所以删去其中任意一个节点后，剩余的{' '}
            <MathFormula tex="S(h) - 1" />{' '}
            个节点已不足以支撑原来的高度。这只能说明树一定会变矮。再看删除过程，摘下一个节点至多使所在子树矮一层。往上回溯时，局部旋转会让该层恢复原高，或比删除前矮一层。把这两个条件合起来，才能确定高度恰好从
            h 降到 h − 1。
          </p>
        </div>
      </details>
    </div>
  )
}
