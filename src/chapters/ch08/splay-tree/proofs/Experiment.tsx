import type { ProofProps } from '../../../../lesson/types'
import { Chart } from '../../../../viz/primitives/Chart'
import { useMemo, useState } from 'react'
import { GitCompare, Sigma } from 'lucide-react'
import { MathFormula } from '../../../../ui/MathFormula'
import { buildBSTData, generateSplayTrace } from '../trace'
import { operations } from '../../../../lesson/operations'
type ProofTab = 'dashboard' | 'cases'
type CaseKey = 'll' | 'lr' | 'single'
export default function Experiment({ values, index: stepIndex, variant }: ProofProps) {
  const baseTree = useMemo(() => buildBSTData(values.values!), [values])
  const activeOps = useMemo(() => operations(values.ops!), [values])
  const splayMode = variant === 'single' ? 'single' : 'double'
  const [proofTab, setProofTab] = useState<ProofTab>('dashboard')
  const [caseTab, setCaseTab] = useState<CaseKey>('ll')
  const [concavityRatio, setConcavityRatio] = useState(0.35)
  const traceResult = useMemo(
    () => generateSplayTrace(baseTree, activeOps, splayMode),
    [baseTree, activeOps, splayMode],
  )
  const steps = traceResult.steps
  const safeIdx = Math.min(stepIndex, Math.max(0, steps.length - 1))
  const step = steps[safeIdx]
  const totalC = 16
  const valA = Math.max(1, Math.min(totalC - 1, Math.round(totalC * concavityRatio)))
  const valB = totalC - valA
  const lhsLog = Math.log2(valA) + Math.log2(valB)
  const rhsLog = 2 * Math.log2(totalC) - 2
  const potSummary = useMemo(() => {
    const log = step?.potentialLog ?? []
    const totalTk = log.reduce((acc, r) => acc + r.actualTk, 0)
    const totalDeltaPhi = log.reduce((acc, r) => acc + r.deltaPhiTree, 0)
    const totalAk = totalTk + totalDeltaPhi
    const totalBound = log.reduce((acc, r) => acc + r.boundValue, 0)
    const n = Math.max(1, step?.nodes.length ?? 1)
    const theoreticalCeiling = 1 + 3 * Math.log2(n)
    return { log, totalTk, totalDeltaPhi, totalAk, totalBound, n, theoreticalCeiling }
  }, [step])
  return (
    <div className="proof">
      <Chart
        x={steps.map((_, i) => i + 1)}
        marker={safeIdx}
        series={[{ label: '势能 Φ', tone: 'a', values: steps.map((s) => s.totalPotential) }]}
        label="演示步号"
      />
      <div className="rounded-xl border border-[var(--color-line)] bg-white p-6 space-y-6">
        <div className="flex flex-wrap gap-2 border-b border-[var(--color-line)] pb-3.5">
          {(
            [
              { id: 'dashboard', label: '势能函数 Φ(S) 实时仪表盘', icon: Sigma },
              { id: 'cases', label: '三种情形放缩与对数凹性验证', icon: GitCompare },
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
        {proofTab === 'dashboard' && (
          <div className="space-y-5">
            <div className="text-sm sm:text-base leading-8 text-[var(--color-ink-2)] space-y-3">
              <p>
                为伸展树 <MathFormula tex="S" /> 定义势能函数{' '}
                <MathFormula tex="\Phi(S) = \sum_{u \in S} \log_2 |u|" />
                ，其中 <MathFormula tex="|u|" /> 为以节点 <MathFormula tex="u" />{' '}
                为根的子树规模。越偏斜的树（如单链）势能越大，可达 <MathFormula tex="\Theta(n\log n)" />
                ；越平衡的满树势能越小，仅为 <MathFormula tex="\Theta(n)" />
                。每一步伸展的摊还代价定义为：
              </p>
              <MathFormula
                display
                tex="A_k \;=\; T_k + \Delta\Phi_k \;=\; T_k + \bigl[\Phi(S_k) - \Phi(S_{k-1})\bigr]"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="rounded-xl border border-[var(--color-line)] bg-[var(--color-surface-2)] p-4">
                <div className="text-xs text-[var(--color-ink-3)]">截至当前步累计实际旋转</div>
                <div className="mt-1 font-mono text-xl font-bold text-[var(--color-ink)]">
                  <MathFormula tex={`\\sum T_k = ${potSummary.totalTk}`} />
                </div>
              </div>
              <div className="rounded-xl border border-[var(--color-line)] bg-[var(--color-surface-2)] p-4">
                <div className="text-xs text-[var(--color-ink-3)]">截至当前步树势能净变化</div>
                <div className="mt-1 font-mono text-xl font-bold text-ink">
                  {potSummary.totalDeltaPhi >= 0 ? '+' : ''}
                  {potSummary.totalDeltaPhi.toFixed(2)}
                </div>
              </div>
              <div className="rounded-xl border border-[var(--color-line)] bg-[var(--color-surface-2)] p-4">
                <div className="text-xs text-[var(--color-ink-3)]">累计摊还代价 A = T + ΔΦ</div>
                <div className="mt-1 font-mono text-xl font-bold text-ink">{potSummary.totalAk.toFixed(2)}</div>
              </div>
              <div className="rounded-xl border border-line bg-surface-2 p-4">
                <div className="text-xs text-ink">单次伸展裂项上界 1 + 3 log₂ n</div>
                <div className="mt-1 font-mono text-xl font-bold text-ink">
                  {potSummary.theoreticalCeiling.toFixed(2)}
                </div>
              </div>
            </div>
            <div className="overflow-x-auto rounded-xl border border-[var(--color-line)]">
              <table className="w-full text-left text-sm sm:text-base leading-7 border-collapse">
                <thead className="bg-[var(--color-surface-2)] text-[var(--color-ink-2)]">
                  <tr>
                    <th className="px-3.5 py-2.5 font-semibold">步骤 k</th>
                    <th className="px-3.5 py-2.5 font-semibold">操作与类型</th>
                    <th className="px-3.5 py-2.5 font-semibold text-right">
                      <MathFormula tex="T_k" />
                    </th>
                    <th className="px-3.5 py-2.5 font-semibold text-right">
                      <MathFormula tex="\Phi_{k-1}(v)\to\Phi_k(v)" />
                    </th>
                    <th className="px-3.5 py-2.5 font-semibold text-right">
                      <MathFormula tex="\Delta\Phi_k" />
                    </th>
                    <th className="px-3.5 py-2.5 font-semibold text-right">
                      <MathFormula tex="A_k = T_k+\Delta\Phi_k" />
                    </th>
                    <th className="px-3.5 py-2.5 font-semibold text-right">放缩上界</th>
                    <th className="px-3.5 py-2.5 font-semibold text-center">不等式校验</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--color-line)]">
                  {potSummary.log.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="px-4 py-6 text-center text-[var(--color-ink-3)]">
                        向前单步播放或点击播放按钮，此处将实时记录每一步伸展的势能变化与摊还上界。
                      </td>
                    </tr>
                  ) : (
                    potSummary.log.map((row) => {
                      const holds = row.amortizedAk <= row.boundValue + 1e-6
                      return (
                        <tr key={row.stepNo} className="hover:bg-[var(--color-surface-2)]">
                          <td className="px-3.5 py-2 font-mono text-[var(--color-ink-3)]">#{row.stepNo}</td>
                          <td className="px-3.5 py-2">
                            <span className="font-mono text-xs text-[var(--color-ink-3)] mr-1.5">
                              {row.opLabel}
                            </span>
                            <span className="rounded bg-surface-2 px-2 py-0.5 font-mono text-xs font-semibold text-ink-2">
                              {row.tag}
                            </span>
                          </td>
                          <td className="px-3.5 py-2 font-mono text-right">{row.actualTk}</td>
                          <td className="px-3.5 py-2 font-mono text-right text-xs sm:text-sm">
                            {row.phiBeforeV.toFixed(2)} → {row.phiAfterV.toFixed(2)}
                          </td>
                          <td
                            className={`px-3.5 py-2 font-mono text-right ${
                              row.deltaPhiTree < 0 ? 'text-ink font-semibold' : 'text-ink'
                            }`}
                          >
                            {row.deltaPhiTree >= 0 ? '+' : ''}
                            {row.deltaPhiTree.toFixed(2)}
                          </td>
                          <td className="px-3.5 py-2 font-mono text-right font-semibold text-[var(--color-ink)]">
                            {row.amortizedAk.toFixed(2)}
                          </td>
                          <td className="px-3.5 py-2 font-mono text-right text-ink">
                            {row.boundValue.toFixed(2)}
                          </td>
                          <td className="px-3.5 py-2 text-center">
                            <span
                              className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                                holds
                                  ? 'bg-surface-2 text-ink border border-line'
                                  : 'bg-surface-2 text-ink border border-line'
                              }`}
                            >
                              {holds ? '满足上界' : '超出上界'}
                            </span>
                          </td>
                        </tr>
                      )
                    })
                  )}
                </tbody>
              </table>
            </div>
            <div className="rounded-xl border border-line bg-surface-2 p-4 text-sm sm:text-base leading-8 text-[var(--color-ink-2)]">
              <strong className="text-ink">裂项相消汇总：</strong>
              设单次伸展共经历 <MathFormula tex="m" /> 步（前 <MathFormula tex="m-1" />{' '}
              步均为双层伸展，末步至多一次单层伸展），把每一步的不等式相加，中间项 <MathFormula tex="\Phi_k(v)" />{' '}
              全部前后抵消，仅剩起点与终点：
              <MathFormula
                display
                tex="\sum_{k=1}^{m} A_k \;\le\; 1 + 3\bigl[\Phi_m(v) - \Phi_0(v)\bigr] \;=\; 1 + 3\bigl[\log_2 n - \log_2 |v_0|\bigr] \;\le\; 1 + 3\log_2 n \;=\; O(\log n)"
              />
              若切换到“逐层伸展”模式观察表格，可以发现某些单旋步的摊还代价会大于{' '}
              <MathFormula tex="3[\Phi_k(v)-\Phi_{k-1}(v)]" />
              （每步都带有常数项 <MathFormula tex="+1" />
              ，累加 <MathFormula tex="d" /> 步后无法消除线性项）。
            </div>
          </div>
        )}
        {proofTab === 'cases' && (
          <div className="space-y-5">
            <div className="flex flex-wrap gap-2">
              {(
                [
                  { id: 'll', label: 'LL / RR（同侧双旋 · 关键证明）' },
                  { id: 'lr', label: 'LR / RL（异侧之字双旋）' },
                  { id: 'single', label: 'L / R（收尾单旋，至多一次）' },
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setCaseTab(item.id)}
                  className={`rounded-lg border px-3.5 py-2 text-sm font-medium transition ${
                    caseTab === item.id
                      ? 'border-line bg-surface-2 text-ink font-semibold'
                      : 'border-[var(--color-line)] bg-white text-[var(--color-ink-2)]'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
            <div className="rounded-xl border border-[var(--color-line)] bg-[var(--color-surface-2)] p-5 space-y-4 text-sm sm:text-base leading-8 text-[var(--color-ink-2)]">
              {caseTab === 'll' && (
                <>
                  <div className="font-semibold text-[var(--color-ink)]">
                    同向双旋中，势能的变化怎样抵消两次旋转的代价
                  </div>
                  <p>
                    旋转前后只有 <MathFormula tex="v, p, g" /> 三个节点的子树规模改变，且旋转后{' '}
                    <MathFormula tex="\Phi'(v) = \Phi(g)" />
                    。实际旋转次数 <MathFormula tex="T_k = 2" />
                    ，因此：
                  </p>
                  <MathFormula
                    display
                    tex="A_k = 2 + \bigl[\Phi'(v) + \Phi'(p) + \Phi'(g)\bigr] - \bigl[\Phi(v) + \Phi(p) + \Phi(g)\bigr] = 2 + \Phi'(p) + \Phi'(g) - \Phi(v) - \Phi(p)"
                  />
                  <p>
                    观察旋转前的子树 <MathFormula tex="v" /> 与旋转后的子树 <MathFormula tex="g'" />
                    ：它们互不相交且均包含在旋转后的 <MathFormula tex="v'" /> 之内，满足{' '}
                    <MathFormula tex="|v| + |g'| < |v'|" />
                    。利用 <MathFormula tex="\log_2 x" /> 的严格凹性，有：
                  </p>
                  <MathFormula
                    display
                    tex="\Phi(v) + \Phi'(g) = \log_2|v| + \log_2|g'| \;\le\; 2\log_2\frac{|v|+|g'|}{2} \;<\; 2\Phi'(v) - 2"
                  />
                  <p>
                    由此得到 <MathFormula tex="2 + \Phi'(g) < 2\Phi'(v) - \Phi(v)" />
                    ，再结合单调性 <MathFormula tex="\Phi'(p) \le \Phi'(v)" /> 与{' '}
                    <MathFormula tex="-\Phi(p) \le -\Phi(v)" />
                    ，常数 2 恰好抵消：
                  </p>
                  <MathFormula
                    display
                    tex="A_k \;\le\; \Phi'(v) + \bigl(2\Phi'(v) - \Phi(v)\bigr) - 2\Phi(v) \;=\; 3\bigl[\Phi'(v) - \Phi(v)\bigr]"
                  />
                </>
              )}
              {caseTab === 'lr' && (
                <>
                  <div className="font-semibold text-[var(--color-ink)]">
                    LR / RL 异侧双旋：两棵孩子子树互不相交
                  </div>
                  <p>
                    旋转完成后 <MathFormula tex="p'" /> 与 <MathFormula tex="g'" /> 分别成为{' '}
                    <MathFormula tex="v'" /> 的左右子树，满足 <MathFormula tex="|p'| + |g'| < |v'|" />
                    。直接应用对数凹性可得 <MathFormula tex="\Phi'(p) + \Phi'(g) \le 2\Phi'(v) - 2" />
                    ，因此：
                  </p>
                  <MathFormula
                    display
                    tex="A_k = 2 + \Phi'(p) + \Phi'(g) - \Phi(v) - \Phi(p) \;\le\; 2\Phi'(v) - 2\Phi(v) \;=\; 2\bigl[\Phi'(v) - \Phi(v)\bigr] \;\le\; 3\bigl[\Phi'(v) - \Phi(v)\bigr]"
                  />
                </>
              )}
              {caseTab === 'single' && (
                <>
                  <div className="font-semibold text-[var(--color-ink)]">
                    L / R 收尾单旋：常数项 +1 在整趟伸展中至多出现一次
                  </div>
                  <p>
                    仅当 <MathFormula tex="v" /> 的初始深度为奇数时，最后一步需要与树根 <MathFormula tex="p" />{' '}
                    做单次旋转。此时 <MathFormula tex="\Phi'(v) = \Phi(p)" /> 且{' '}
                    <MathFormula tex="\Phi'(p) \le \Phi'(v)" />：
                  </p>
                  <MathFormula
                    display
                    tex="A_k = 1 + \Phi'(p) - \Phi(v) \;\le\; 1 + \bigl[\Phi'(v) - \Phi(v)\bigr] \;\le\; 1 + 3\bigl[\Phi'(v) - \Phi(v)\bigr]"
                  />
                  <p>
                    因为这一常数项 <MathFormula tex="+1" /> 在整次伸展中最多只出现一次，所以不会破坏总体{' '}
                    <MathFormula tex="1 + 3\log_2 n" /> 的对数上界。
                  </p>
                </>
              )}
            </div>
            <div className="rounded-xl border border-[var(--color-line)] bg-white p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                <span className="font-semibold text-[var(--color-ink)]">
                  对数凹性直观检验（固定 <MathFormula tex="a + b = 16" />）
                </span>
                <span className="font-mono text-ink font-semibold">
                  a = {valA}，b = {valB}
                </span>
              </div>
              <input
                type="range"
                min={0.08}
                max={0.92}
                step={0.04}
                value={concavityRatio}
                onChange={(e) => setConcavityRatio(Number(e.target.value))}
                className="w-full h-2 accent-[var(--color-ink)] cursor-pointer"
                aria-label="调整比例 a 与 b"
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm sm:text-base leading-7">
                <div className="rounded-lg bg-[var(--color-surface-2)] border border-[var(--color-line)] px-4 py-2.5 font-mono">
                  左侧 <MathFormula tex="\log_2 a + \log_2 b" /> = <strong>{lhsLog.toFixed(3)}</strong>
                </div>
                <div className="rounded-lg bg-surface-2 border border-line px-4 py-2.5 font-mono text-ink">
                  上界 <MathFormula tex="2\log_2(a+b) - 2" /> = <strong>{rhsLog.toFixed(3)}</strong>
                  （差值 {(rhsLog - lhsLog).toFixed(3)} ≥ 0）
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
      <details className="derivation">
        <summary>展开原理与推导</summary>
        <div className="space-y-6 leading-8">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="rounded-xl border border-line bg-surface-2 p-4 space-y-2">
              <div className="text-sm font-bold text-ink">同向双旋时，先让父节点越过祖父</div>
              <p className="text-sm leading-7 text-[var(--color-ink-2)]">
                若对同侧链先旋父亲 <code className="font-mono">p</code> 再旋祖父{' '}
                <code className="font-mono">g</code>
                （等价于两次逐层单旋），沿途节点只是顺次平移挂到另一侧，整条长链仍保持原高度。反之，
                <strong>先旋祖父 g</strong> 会把 <code className="font-mono">p</code> 推到上方并将{' '}
                <code className="font-mono">g</code> 折入侧枝，<strong>再旋父亲 p</strong> 把{' '}
                <code className="font-mono">v</code> 提至顶层——每完成一组
                zig-zig，路径上的节点两两结对折弯，一次访问即可把单链深度压缩为原先的一半。
              </p>
            </div>
            <div className="rounded-xl border border-line bg-surface-2 p-4 space-y-2">
              <div className="text-sm font-bold text-ink">把一次长路径的代价放回整串访问中考察</div>
              <p className="text-sm leading-7 text-[var(--color-ink-2)]">
                高瘦退化的长链本身蓄积了极高的势能 <MathFormula tex="\Phi(S)=\sum \log_2|u| = \Theta(n\log n)" />
                。当一次耗时较长的访问沿长链触发双层伸展并将其折半时，树势能发生大幅度
                <strong>
                  负变化（
                  <MathFormula tex="\Delta\Phi \ll 0" />）
                </strong>
                ，释放出的势能恰好用来“支付”本次昂贵的实际旋转次数 <MathFormula tex="T_k" />
                ，使得实际开销与势能变化相抵后始终被 <MathFormula tex="O(\log n)" /> 锁住。
              </p>
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-4">
              <h3 className="text-lg font-semibold text-[var(--color-ink)]">
                在同一条长链上比较逐层伸展与双层伸展
              </h3>
              <p className="leading-8">
                在“左偏链顺序访问 1, 2, ..., n”的典型算例里，如果采用逐层伸展，每次把最小节点 1
                一路右旋到树根，其余节点 2 到 n 只是顺着右侧链原封不动地挂下来，树高始终不低于{' '}
                <MathFormula tex="n/2" />
                ，连续访问一轮会以周期性的方式复原成单链，单次平均代价退化至 <MathFormula tex="\Omega(n)" />。
              </p>
              <p className="leading-8">
                双层伸展在同侧三代（LL 或 RR）中严格执行<strong>第 1 旋旋祖父 g、第 2 旋旋父亲 p</strong>
                。旋转次序的反转使长链像含羞草叶片一样逐对对折，使最坏形态在一次访问后立即瓦解。
              </p>
            </div>
            <div className="space-y-4">
              <h3 className="text-lg font-semibold text-[var(--color-ink)]">插入时拆开两边，删除后重新接合</h3>
              <p className="leading-8">
                <strong>
                  插入 <code className="font-mono text-sm">insert(e)</code>（切分与嫁接）：
                </strong>
                先调用 <code className="font-mono text-sm">search(e)</code> 将最邻近节点{' '}
                <code className="font-mono text-sm">t</code> 伸展至树根。由于{' '}
                <code className="font-mono text-sm">t</code> 是 <code className="font-mono text-sm">e</code>{' '}
                的直接前驱或直接后继，只需以 <code className="font-mono text-sm">e</code> 为新树根，从{' '}
                <code className="font-mono text-sm">t</code> 处沿大小关系切开原树（若 <MathFormula tex="t < e" />
                ，则 <code className="font-mono text-sm">t</code> 及其左子树作新左子树，
                <code className="font-mono text-sm">t</code> 的原右子树作新右子树；反之对称），即可一步完成嫁接。
              </p>
              <p className="leading-8">
                <strong>
                  删除 <code className="font-mono text-sm">remove(e)</code>（右子树必败查找合并）：
                </strong>
                先经 <code className="font-mono text-sm">search(e)</code> 把目标{' '}
                <code className="font-mono text-sm">e</code> 提至树根并摘除，分离出左子树 <MathFormula tex="L" />
                （所有键 <MathFormula tex="< e" />
                ）与右子树 <MathFormula tex="R" />
                （所有键 <MathFormula tex="> e" />
                ）。接着在 <MathFormula tex="R" /> 中以 <MathFormula tex="e" /> 执行一次查找：
                <strong>
                  因为 <MathFormula tex="R" /> 中每个节点都严格大于 <MathFormula tex="e" />
                  ，本次查找必然一路向左失败并止步于 <MathFormula tex="\min(R)" />
                </strong>
                。随后伸展将 <MathFormula tex="\min(R)" /> 提为 <MathFormula tex="R" />{' '}
                的新根——作为最小元，它的左孩子必定为空，直接把暂存的 <MathFormula tex="L" />{' '}
                整体挂接为其左子树即可恢复完整的二叉搜索树！
              </p>
            </div>
          </div>
        </div>
      </details>
    </div>
  )
}
