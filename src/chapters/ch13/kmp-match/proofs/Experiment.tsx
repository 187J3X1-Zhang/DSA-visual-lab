import type { ProofProps } from '../../../../lesson/types'
import { useMemo, useState } from 'react'
import { Layers, Scale } from 'lucide-react'
import { MathFormula } from '../../../../ui/MathFormula'
import { generateKmpMatchTrace, type KmpVariant } from '../trace'
import { Accounting } from './Accounting'

type StageMode = 'match' | 'build-next'
type ProofView = 'aggregate' | 'accounting'
export default function Experiment({
  values,
  mode,
  index: stepIndex,
  seek: setStepIndex,
  variant: chosen,
}: ProofProps) {
  const stageMode: StageMode = mode === 'match' ? 'match' : 'build-next'
  const variant: KmpVariant =
    stageMode === 'match' ? (chosen as KmpVariant) : chosen === 'improved' ? 'kmp-improved' : 'kmp'
  const textStr = values.text ?? values.pattern!,
    patternStr = values.pattern!
  const [proofView, setProofView] = useState<ProofView>('aggregate')
  const [proofUseImproved, setProofUseImproved] = useState(false)
  const [accountingShifted, setAccountingShifted] = useState(true)
  const matchTrace = useMemo(
    () => generateKmpMatchTrace(textStr, patternStr, variant),
    [textStr, patternStr, variant],
  )
  const safeMatchIdx = Math.min(stepIndex, Math.max(0, matchTrace.length - 1))
  const proofVariant: KmpVariant =
    variant === 'kmp' || variant === 'kmp-improved' ? variant : proofUseImproved ? 'kmp-improved' : 'kmp'
  const proofTrace = useMemo(
    () => generateKmpMatchTrace(textStr, patternStr, proofVariant),
    [textStr, patternStr, proofVariant],
  )
  const proofActiveStepIdx =
    stageMode === 'match' && variant === proofVariant
      ? Math.min(safeMatchIdx, Math.max(0, proofTrace.length - 1))
      : Math.max(0, proofTrace.length - 1)
  const proofStep = proofTrace[proofActiveStepIdx]
  const aggChart = useMemo(() => {
    const n = Array.from(textStr).length
    const bound = Math.max(2, 2 * n - 1)
    const W = 720
    const H = 285
    const padL = 64
    const padR = 28
    const padT = 32
    const padB = 48
    const plotW = W - padL - padR
    const plotH = H - padT - padB
    const count = Math.max(1, proofTrace.length)
    const yMin = -1
    const yMax = Math.max(bound + 1, ...proofTrace.map((s) => s.kAfter + 1))
    const toX = (idx: number) => (count <= 1 ? padL : padL + (idx / (count - 1)) * plotW)
    const toY = (val: number) => padT + ((yMax - val) / Math.max(1, yMax - yMin)) * plotH
    const lineI = proofTrace.map((s, idx) => `${toX(idx)},${toY(s.i)}`).join(' ')
    const lineJ = proofTrace.map((s, idx) => `${toX(idx)},${toY(s.j)}`).join(' ')
    const lineK = proofTrace.map((s, idx) => `${toX(idx)},${toY(s.kAfter)}`).join(' ')
    return {
      W,
      H,
      padL,
      padR,
      padT,
      padB,
      bound,
      yMin,
      yMax,
      toX,
      toY,
      lineI,
      lineJ,
      lineK,
    }
  }, [proofTrace, textStr])
  const accountingData = useMemo(() => {
    const finalStep = proofTrace[proofTrace.length - 1]
    const rows = (finalStep?.accountingRows ?? []).filter(
      (r) => r.matchedCols.length > 0 || r.failCol !== undefined || r.reusedLen > 0,
    )
    const n = Array.from(textStr).length
    const matchCountByCol = new Array<number>(n).fill(0)
    const failCountRawByCol = new Array<number>(n).fill(0)
    const failCountShiftedByCol = new Array<number>(n).fill(0)
    for (const r of rows) {
      for (const col of r.matchedCols) {
        if (col >= 0 && col < n) matchCountByCol[col]++
      }
      if (r.failCol !== undefined) {
        if (r.failCol >= 0 && r.failCol < n) failCountRawByCol[r.failCol]++
        if (r.alignStart >= 0 && r.alignStart < n) failCountShiftedByCol[r.alignStart]++
      }
    }
    return {
      rows,
      n,
      matchCountByCol,
      failCountRawByCol,
      failCountShiftedByCol,
      maxRawFailInOneCol: Math.max(0, ...failCountRawByCol),
      maxShiftedFailInOneCol: Math.max(0, ...failCountShiftedByCol),
    }
  }, [proofTrace, textStr])
  return (
    <div className="proof">
      <div className="rounded-xl border border-[var(--color-line)] bg-white p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1.5">
            <h3 className="text-lg font-semibold text-[var(--color-ink)]">KMP 均摊上界 ≤ 2n 双视角证明实验室</h3>
            <p className="text-sm sm:text-base leading-7 text-[var(--color-ink-2)]">
              单看某一个主串位置 <MathFormula tex="T[i]" />
              ，它确实可能在原地连续遭遇多次失配。但从全局来看，KMP 的总迭代步数绝不会退化为{' '}
              <MathFormula tex="O(nm)" />
              。下面用总计分析与记账法两种视角，结合当前输入串{' '}
              <code className="font-mono text-sm">T = &quot;{textStr}&quot;</code>、
              <code className="font-mono text-sm">P = &quot;{patternStr}&quot;</code> 实时验证这一上界。
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {variant === 'bf' && (
              <button
                type="button"
                onClick={() => setProofUseImproved((v) => !v)}
                className="rounded-lg border border-[var(--color-line)] bg-[var(--color-surface-2)] px-3 py-1.5 text-xs font-medium text-[var(--color-ink-2)] hover:text-[var(--color-ink)] transition"
              >
                当前验算：{proofUseImproved ? '改进 KMP' : '基础 KMP'}
                （点击切换）
              </button>
            )}
            <div className="inline-flex rounded-xl border border-[var(--color-line)] bg-[var(--color-surface-2)] p-1">
              <button
                type="button"
                onClick={() => setProofView('aggregate')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition ${
                  proofView === 'aggregate'
                    ? 'bg-white text-[var(--color-ink)]  font-semibold'
                    : 'text-[var(--color-ink-2)]'
                }`}
              >
                <Scale className="h-4 w-4" />
                视角 A · 势能计数器 2i − j
              </button>
              <button
                type="button"
                onClick={() => setProofView('accounting')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition ${
                  proofView === 'accounting'
                    ? 'bg-white text-[var(--color-ink)]  font-semibold'
                    : 'text-[var(--color-ink-2)]'
                }`}
              >
                <Layers className="h-4 w-4" />
                视角 B · 记账法左移落桶
              </button>
            </div>
          </div>
        </div>
        {proofView === 'aggregate' ? (
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-sm sm:text-base leading-7">
              <div className="rounded-xl border border-line bg-surface-2 p-3.5">
                <div className="font-semibold text-ink">匹配 / 通配符分支</div>
                <div className="mt-1 text-[var(--color-ink-2)]">
                  <MathFormula tex="i \leftarrow i+1,\; j \leftarrow j+1" />
                  <div className="font-semibold text-ink">
                    <MathFormula tex="\Delta k = 2(1) - 1 = +1" />
                  </div>
                </div>
              </div>
              <div className="rounded-xl border border-line bg-surface-2 p-3.5">
                <div className="font-semibold text-ink">失配右移分支</div>
                <div className="mt-1 text-[var(--color-ink-2)]">
                  <MathFormula tex="i \text{ 不变},\; j \leftarrow \text{next}[j] < j" />
                  <div className="font-semibold text-ink">
                    <MathFormula tex="\Delta k = j - \text{next}[j] \ge +1" />
                  </div>
                </div>
              </div>
              <div className="rounded-xl border border-line bg-surface-2 p-3.5">
                <div className="font-semibold text-ink">全程上下界</div>
                <div className="mt-1 text-[var(--color-ink-2)]">
                  初值 <MathFormula tex="k_0 = 0" />
                  ，终值满足
                  <div className="font-semibold text-ink">
                    <MathFormula tex="k \le 2(n-1) - (-1) = 2n - 1" />
                  </div>
                </div>
              </div>
            </div>
            <div className="rounded-xl border border-[var(--color-line)] bg-[var(--color-surface-2)] p-4 overflow-x-auto">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3 text-sm">
                <div className="flex flex-wrap items-center gap-4">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-3 w-3 rounded-full bg-[var(--viz-a-solid)]" />
                    <span className="font-medium text-[var(--color-ink)]">计数器 k = 2i − j（严格递增）</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-3 w-3 rounded-full bg-[var(--viz-key-solid)]" />
                    <span className="text-[var(--color-ink-2)]">主串指针 i</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-3 w-3 rounded-full bg-[var(--viz-b-solid)]" />
                    <span className="text-[var(--color-ink-2)]">模式指针 j</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-0.5 w-4 bg-[var(--viz-error-solid)] inline-block" />
                    <span className="text-ink">理论天花板 2n − 1 = {aggChart.bound}</span>
                  </span>
                </div>
                {proofStep && (
                  <span className="font-mono text-xs text-ink font-semibold">
                    当前步 #{proofActiveStepIdx + 1}：i = {proofStep.i}，j = {proofStep.j}，k = {proofStep.kAfter}
                    {proofStep.deltaK > 0 ? `（Δk = +${proofStep.deltaK}）` : ''}
                  </span>
                )}
              </div>
              <svg
                width={aggChart.W}
                height={aggChart.H}
                viewBox={`0 0 ${aggChart.W} ${aggChart.H}`}
                className="mx-auto max-w-full"
              >
                {[0, Math.round(aggChart.bound / 2), aggChart.bound].map((val) => {
                  const y = aggChart.toY(val)
                  return (
                    <g key={val}>
                      <line
                        x1={aggChart.padL}
                        y1={y}
                        x2={aggChart.W - aggChart.padR}
                        y2={y}
                        stroke={val === aggChart.bound ? 'var(--viz-error-solid)' : 'var(--color-line)'}
                        strokeWidth={val === aggChart.bound ? 2 : 1.1}
                        strokeDasharray={val === aggChart.bound ? '6 4' : undefined}
                      />
                      <text
                        x={aggChart.padL - 10}
                        y={y + 5}
                        textAnchor="end"
                        fontSize="15"
                        fontWeight={val === aggChart.bound ? '700' : '500'}
                        fill={val === aggChart.bound ? 'var(--viz-error-text)' : 'var(--color-ink-2)'}
                        fontFamily="Consolas, 'SimSun', monospace"
                      >
                        {val}
                      </text>
                    </g>
                  )
                })}
                <line
                  x1={aggChart.padL}
                  y1={aggChart.H - aggChart.padB}
                  x2={aggChart.W - aggChart.padR}
                  y2={aggChart.H - aggChart.padB}
                  stroke="var(--viz-a-solid)"
                  strokeWidth="1.4"
                />
                {proofStep && (
                  <line
                    x1={aggChart.toX(proofActiveStepIdx)}
                    y1={aggChart.padT}
                    x2={aggChart.toX(proofActiveStepIdx)}
                    y2={aggChart.H - aggChart.padB}
                    stroke="var(--viz-a-solid)"
                    strokeWidth="1.6"
                    strokeDasharray="4 3"
                    opacity={0.6}
                  />
                )}
                <polyline points={aggChart.lineI} fill="none" stroke="var(--viz-key-solid)" strokeWidth="2.4" />
                <polyline
                  points={aggChart.lineJ}
                  fill="none"
                  stroke="var(--viz-b-solid)"
                  strokeWidth="2.2"
                  strokeDasharray="5 3"
                />
                <polyline points={aggChart.lineK} fill="none" stroke="var(--viz-a-solid)" strokeWidth="3.4" />
                {proofTrace.map((s, idx) => {
                  const cx = aggChart.toX(idx)
                  const cy = aggChart.toY(s.kAfter)
                  const isCur = idx === proofActiveStepIdx
                  return (
                    <circle
                      key={idx}
                      cx={cx}
                      cy={cy}
                      r={isCur ? 6.5 : 4}
                      fill={isCur ? 'var(--viz-error-solid)' : 'var(--color-surface)'}
                      stroke={isCur ? 'var(--viz-error-text)' : 'var(--viz-a-solid)'}
                      strokeWidth={isCur ? 2.5 : 2}
                      className="cursor-pointer"
                      onClick={() => {
                        if (stageMode === 'match' && variant === proofVariant) {
                          setStepIndex(idx)
                        }
                      }}
                    />
                  )
                })}
                <text
                  x={(aggChart.padL + aggChart.W - aggChart.padR) / 2}
                  y={aggChart.H - 12}
                  textAnchor="middle"
                  fontSize="15"
                  fontWeight="600"
                  fill="var(--viz-a-text)"
                >
                  迭代步骤（共 {proofTrace[proofTrace.length - 1]?.iterations ?? 0} 轮循环，满足{' '}
                  {proofTrace[proofTrace.length - 1]?.iterations ?? 0} ≤{' '}
                  {proofTrace[proofTrace.length - 1]?.kAfter ?? 0} ≤ {aggChart.bound}）
                </text>
              </svg>
            </div>
          </div>
        ) : (
          /* View B: Accounting / Geometric Left-Shift Bucket Proof */
          <Accounting
            setAccountingShifted={setAccountingShifted}
            accountingShifted={accountingShifted}
            accountingData={accountingData}
            textStr={textStr}
          />
        )}
      </div>
      <details className="derivation">
        <summary>展开原理与推导</summary>
        <div className="space-y-5 leading-8">
          <p className="leading-8">
            当模式串在位置 <MathFormula tex="P[j] \neq T[i]" /> 失配时，说明此前紧邻的 <MathFormula tex="j" />{' '}
            个字符已经完全一致，即 <MathFormula tex="T[i-j,\, i) = P[0,\, j)" />。
            蛮力算法忽视了这份刚花代价换来的信息，把主串指针 <MathFormula tex="i" /> 倒退回{' '}
            <MathFormula tex="i - j + 1" /> 重新逐个试探。 KMP
            算法的出发点非常朴素：既然已经知道主串刚刚读过的那段子串就是 <MathFormula tex="P[0,\, j)" />
            ，我们不妨让 <MathFormula tex="i" />{' '}
            原地不动，直接找出模式串向右滑动后既能保留已匹配前缀、又不会漏掉任何合法匹配的最靠左位置。
          </p>
          <div className="space-y-2.5">
            <h3 className="text-lg font-semibold text-[var(--color-ink)]">
              一、假想通配符 P[-1] 与自匹配递推 buildNext
            </h3>
            <p className="leading-8">
              若滑动后让 <MathFormula tex="P[t]" /> 对齐到失配位 <MathFormula tex="T[i]" />
              ，前提是真前缀 <MathFormula tex="P[0,\, t)" /> 等于真后缀 <MathFormula tex="P[j-t,\, j)" />
              ，取其中最大长度记为 <MathFormula tex="\text{next}[j]" />。 首项引入<strong>假想通配符哨兵</strong>{' '}
              <MathFormula tex="P[-1] = *" />
              （令 <MathFormula tex="\text{next}[0] = -1" />
              ），它能与任何文本字符匹配——由此把“首字符失配后 <MathFormula tex="i" />{' '}
              右移一格、模式串从头比对”与“常规字符匹配成功、双指针同步前进”巧妙统一进同一条分支{' '}
              <code>if (j &lt; 0 || T[i] == P[j]) {'{ i++; j++; }'}</code>。 构造查询表 <code>buildNext</code>{' '}
              本质上就是
              <strong>模式串与自身的 KMP 自匹配</strong>：已知 <MathFormula tex="t = \text{next}[j]" /> 后，若{' '}
              <MathFormula tex="P[j] = P[t]" /> 则立刻延伸出 <MathFormula tex="\text{next}[j+1] = t+1" />
              ；若不等，则反复执行 <code>t = next[t]</code>
              ，它按长度严格递减的顺序不重不漏地枚举出 <MathFormula tex="P[0,\, j)" />{' '}
              的所有合法真前后缀边界，直至找到可延伸的次长边界或退至通配符 <MathFormula tex="-1" />。
            </p>
          </div>
          <div className="space-y-2.5">
            <h3 className="text-lg font-semibold text-[var(--color-ink)]">
              用失配信息改进 next 表，再估计总比较次数
            </h3>
            <p className="leading-8">
              在 000100001 中查找 00001。读到主串下标 3 的那个 1 时，模式串前面三个 0 已经匹配。基础表会让这个 1
              依次和模式串下标 3、2、1、0 的字符比较。这四个位置都是 0，第一次比较过后，其余三次的结果也就知道了。
            </p>
            <p className="leading-8">
              构造改进表时，先按原来的方法找到回退位置 t。若 <MathFormula tex="P[t] \ne P[j]" />
              ，换个字符再试还有机会，就记下 t。若两者相同，直接沿用 <MathFormula tex="\text{next}[t]" />
              。因为 t 在 j 的左边，这个值早已算好。这样，查表一次就能跳过连续几个相同的字符。
            </p>
            <p className="leading-8">
              把主串指针 i 和这一轮的对齐起点 i − j 加起来，记作 <MathFormula tex="k = 2i - j" />
              。匹配成功时，两根指针都向右走一步，对齐起点不变，k 增加 1。失配时，i 留在原处，j
              至少退一步，对齐起点便向右移，k 也至少增加 1。遇到 j = −1 时，两根指针一起向右走一步，k 仍会增加 1。
            </p>
            <p className="leading-8">
              开始时 k 是 0。主串指针和对齐起点都不会越过长度 n，所以 k 最多到
              2n。每一轮都要用掉其中至少一个单位，每轮至多比较一对字符，因此整个匹配阶段最多比较 2n 次。
            </p>
          </div>
        </div>
      </details>
    </div>
  )
}
