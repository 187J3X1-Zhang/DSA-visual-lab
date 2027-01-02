import { useMemo, useState } from 'react'
import { HardDrive, Layers } from 'lucide-react'
import { MathFormula } from '../../../../ui/MathFormula'
export default function Experiment() {
  const [log10N, setLog10N] = useState(9)
  const [labOrderB, setLabOrderB] = useState(256)
  const labMetrics = useMemo(() => {
    const N = Math.round(Math.pow(10, log10N))
    const b = Math.max(3, labOrderB)
    const a = Math.ceil(b / 2)
    const hMinExact = Math.log(N + 1) / Math.log(b)
    const hMinInt = Math.ceil(hMinExact)
    const hMaxExact = Math.log((N + 1) / 2) / Math.log(a) + 1
    const hMaxInt = Math.floor(hMaxExact)
    const binaryH = Math.ceil(Math.log2(N + 1))
    const ratioMin = hMinExact / Math.log2(N + 1)
    const ratioMax = hMaxExact / Math.log2(N + 1)
    return { N, a, b, hMinExact, hMinInt, hMaxExact, hMaxInt, binaryH, ratioMin, ratioMax }
  }, [log10N, labOrderB])
  return (
    <div className="proof">
      <div className="rounded-xl border border-[var(--color-line)] bg-white p-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--color-line)] pb-3.5">
          <div className="inline-flex items-center gap-2 text-base font-semibold text-[var(--color-ink)]">
            <HardDrive className="h-5 w-5 text-[var(--color-ink)]" />
            B-树高度上下界与分级存储实验室
          </div>
          <span className="font-mono text-sm text-ink bg-surface-2 border border-line px-3 py-1 rounded-full">
            N = {labMetrics.N.toLocaleString()} · b = {labMetrics.b}（a = {labMetrics.a}）
          </span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="rounded-xl border border-[var(--color-line)] bg-[var(--color-surface-2)] p-4 space-y-3">
            <div className="flex items-center justify-between text-sm">
              <span className="font-semibold text-[var(--color-ink)]">关键码总数 N（对数刻度）</span>
              <span className="font-mono font-bold text-ink">
                10<sup>{log10N}</sup> = {labMetrics.N.toLocaleString()}
              </span>
            </div>
            <input
              type="range"
              min={2}
              max={9}
              step={1}
              value={log10N}
              onChange={(e) => setLog10N(Number(e.target.value))}
              className="w-full h-2 accent-[var(--color-ink)] cursor-pointer"
              aria-label="关键码规模 N"
            />
            <div className="flex flex-wrap gap-1.5">
              {[3, 5, 6, 8, 9].map((exp) => (
                <button
                  key={exp}
                  type="button"
                  onClick={() => setLog10N(exp)}
                  className={`rounded-md border px-2.5 py-1 font-mono text-xs transition ${
                    log10N === exp
                      ? 'bg-ink text-white border-line'
                      : 'bg-white text-[var(--color-ink-2)] border-[var(--color-line)]'
                  }`}
                >
                  10<sup>{exp}</sup>
                </button>
              ))}
            </div>
          </div>
          <div className="rounded-xl border border-[var(--color-line)] bg-[var(--color-surface-2)] p-4 space-y-3">
            <div className="flex items-center justify-between text-sm">
              <span className="font-semibold text-[var(--color-ink)]">B-树阶次 b（每页最大分支数）</span>
              <span className="font-mono font-bold text-ink">
                b = {labMetrics.b}，最小分支 a = {labMetrics.a}
              </span>
            </div>
            <input
              type="range"
              min={3}
              max={512}
              step={1}
              value={labOrderB}
              onChange={(e) => setLabOrderB(Number(e.target.value))}
              className="w-full h-2 accent-[var(--color-ink)] cursor-pointer"
              aria-label="B-树阶次 b"
            />
            <div className="flex flex-wrap gap-1.5">
              {[3, 4, 16, 64, 256, 512].map((bVal) => (
                <button
                  key={bVal}
                  type="button"
                  onClick={() => setLabOrderB(bVal)}
                  className={`rounded-md border px-2.5 py-1 font-mono text-xs transition ${
                    labOrderB === bVal
                      ? 'bg-ink text-white border-line'
                      : 'bg-white text-[var(--color-ink-2)] border-[var(--color-line)]'
                  }`}
                >
                  b={bVal}
                </button>
              ))}
            </div>
          </div>
        </div>
        <div className="rounded-xl border border-[var(--color-line)] bg-[var(--color-surface-2)] p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
            <span className="font-semibold text-[var(--color-ink)]">
              树高与最坏磁盘访问次数直观对比（越短代表外存 I/O 越少）
            </span>
            <span className="font-mono text-xs text-ink">
              相对二叉平衡树高度压缩比：{(labMetrics.ratioMin * 100).toFixed(1)}% ～{' '}
              {(labMetrics.ratioMax * 100).toFixed(1)}%
            </span>
          </div>
          {[
            {
              label: '常规二叉平衡树（AVL / RBT）',
              value: labMetrics.binaryH,
              detail: (
                <>
                  约 <MathFormula tex={`\\lceil\\log_2(N+1)\\rceil = ${labMetrics.binaryH}`} /> 层
                </>
              ),
              color: 'bg-ink',
            },
            {
              label: `${labMetrics.b} 阶 B-树最瘦上界（半载）`,
              value: labMetrics.hMaxInt,
              detail: (
                <>
                  <MathFormula
                    tex={`\\le \\log_{${labMetrics.a}}\\frac{N+1}{2} + 1 \\approx ${labMetrics.hMaxExact.toFixed(2)}`}
                  />
                  （至多 {labMetrics.hMaxInt} 层）
                </>
              ),
              color: 'bg-ink',
            },
            {
              label: `${labMetrics.b} 阶 B-树最胖下界（满载）`,
              value: labMetrics.hMinInt,
              detail: (
                <>
                  <MathFormula
                    tex={`\\ge \\log_{${labMetrics.b}}(N+1) \\approx ${labMetrics.hMinExact.toFixed(2)}`}
                  />
                  （至少 {labMetrics.hMinInt} 层）
                </>
              ),
              color: 'bg-ink',
            },
          ].map((bar) => {
            const pct = Math.max(8, Math.min(100, (bar.value / Math.max(1, labMetrics.binaryH)) * 100))
            return (
              <div key={bar.label} className="space-y-1.5">
                <div className="flex flex-wrap justify-between gap-2 text-sm">
                  <span className="font-medium text-[var(--color-ink)]">{bar.label}</span>
                  <span className="text-xs sm:text-sm text-[var(--color-ink-2)]">{bar.detail}</span>
                </div>
                <div className="h-7 w-full rounded-lg bg-surface-2 overflow-hidden">
                  <div
                    className={`h-full ${bar.color} text-white font-mono text-xs font-bold flex items-center px-3 transition-all duration-300`}
                    style={{ width: `${pct}%` }}
                  >
                    {bar.value} 层
                  </div>
                </div>
              </div>
            )
          })}
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="rounded-xl border border-[var(--color-line)] bg-white p-5 space-y-3 text-sm sm:text-base leading-8 text-[var(--color-ink-2)]">
            <div className="font-semibold text-[var(--color-ink)] inline-flex items-center gap-1.5">
              <Layers className="h-4 w-4 text-[var(--color-ink)]" />
              借助外部节点计数的树高推导
            </div>
            <p>
              含 <MathFormula tex="N" /> 个关键码的 B-树共有恰好 <MathFormula tex="N+1" /> 个处于最底层（深度为{' '}
              <MathFormula tex="h" />
              ）的外部节点。
            </p>
            <p>
              <strong>最矮（满载）：</strong>每层分支均达上限 <MathFormula tex="b" />
              ，故 <MathFormula tex="N + 1 \le b^h" />
              ，得下界：
            </p>
            <MathFormula display tex="h \;\ge\; \log_b(N + 1)" />
            <p>
              <strong>最高（半载）：</strong>树根至少 2 路分支，其余内部节点至少{' '}
              <MathFormula tex="a = \lceil b/2 \rceil" /> 路分支，故{' '}
              <MathFormula tex="N + 1 \ge 2 \cdot a^{h-1}" />
              ，得上界：
            </p>
            <MathFormula display tex="h \;\le\; \log_{\lceil b/2 \rceil}\frac{N + 1}{2} + 1" />
            <p>
              当 <MathFormula tex="b = 256, a = 128" /> 时，因为 <MathFormula tex="\log_2 256 = 8" /> 且{' '}
              <MathFormula tex="\log_2 128 = 7" />
              ，B-树高度被稳定夹在常规二叉平衡树的 <MathFormula tex="1/8" /> 到 <MathFormula tex="1/7" /> 之间。
            </p>
          </div>
          <div className="rounded-xl border border-[var(--color-line)] bg-white p-5 space-y-3 text-sm sm:text-base leading-8 text-[var(--color-ink-2)]">
            <div className="font-semibold text-[var(--color-ink)]">
              分级存储访问延迟参照（为何宁可多做千次内存比较）
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm leading-6 border-collapse">
                <thead className="bg-[var(--color-surface-2)] text-[var(--color-ink-2)]">
                  <tr>
                    <th className="px-3 py-2 font-semibold">存储层级</th>
                    <th className="px-3 py-2 font-semibold">典型延迟</th>
                    <th className="px-3 py-2 font-semibold">传输粒度</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--color-line)] font-mono">
                  <tr>
                    <td className="px-3 py-2 font-sans text-[var(--color-ink)]">CPU 寄存器</td>
                    <td className="px-3 py-2">~0.3 ns</td>
                    <td className="px-3 py-2">8 B</td>
                  </tr>
                  <tr>
                    <td className="px-3 py-2 font-sans text-[var(--color-ink)]">SRAM 高速缓存</td>
                    <td className="px-3 py-2">4 – 75 ns</td>
                    <td className="px-3 py-2">64 B（缓存行）</td>
                  </tr>
                  <tr>
                    <td className="px-3 py-2 font-sans text-[var(--color-ink)]">DRAM 主内存</td>
                    <td className="px-3 py-2">~100 ns</td>
                    <td className="px-3 py-2">64 B</td>
                  </tr>
                  <tr className="bg-surface-2">
                    <td className="px-3 py-2 font-sans font-semibold text-ink">外存磁盘（Disk）</td>
                    <td className="px-3 py-2 font-semibold text-ink">~10 ms（10⁷ ns）</td>
                    <td className="px-3 py-2 font-semibold text-ink">4 KB（页）</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <p>
              主存与磁盘的速度差距达到五个数量级（相当于 1 秒与数天之比）。对 <MathFormula tex="10^9" />{' '}
              规模的数据，256 阶 B-树将查找所需磁盘页访问从约 30 次压缩到 4 至 5
              次，且树根节点可常驻内存，进一步减少一次外存 I/O。
            </p>
          </div>
        </div>
      </div>
      <details className="derivation">
        <summary>展开原理与推导</summary>
        <div className="space-y-6 leading-8">
          <div className="rounded-xl border border-line bg-surface-2 p-4 space-y-2.5">
            <div className="text-sm font-bold text-ink">下溢修复情形代号速查（solveUnderflow）</div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 text-sm leading-6">
              <div className="rounded-lg border border-line bg-white px-3 py-2">
                <span className="font-mono font-bold text-ink">#1L</span>
                <span className="ml-1.5 text-[var(--color-ink-2)]">向左富裕兄弟借键（旋转即停）</span>
              </div>
              <div className="rounded-lg border border-line bg-white px-3 py-2">
                <span className="font-mono font-bold text-ink">#1R</span>
                <span className="ml-1.5 text-[var(--color-ink-2)]">向右富裕兄弟借键（旋转即停）</span>
              </div>
              <div className="rounded-lg border border-line bg-white px-3 py-2">
                <span className="font-mono font-bold text-ink">#2</span>
                <span className="ml-1.5 text-[var(--color-ink-2)]">兄弟皆紧绷，拉下父分隔键合并</span>
              </div>
              <div className="rounded-lg border border-line bg-white px-3 py-2">
                <span className="font-mono font-bold text-ink">#0</span>
                <span className="ml-1.5 text-[var(--color-ink-2)]">合并传播至空树根，摘根降高 1 层</span>
              </div>
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="rounded-xl border border-[var(--color-line)] bg-[var(--color-surface)] p-4 space-y-2">
              <div className="text-sm font-bold text-ink">难点 1：分支数与关键码数差 1 及树根例外</div>
              <p className="text-sm leading-7 text-[var(--color-ink-2)]">
                非根内部节点必须满足分支数在 <MathFormula tex="[\lceil b/2 \rceil,\, b]" />
                、关键码数在 <MathFormula tex="[\lceil b/2 \rceil - 1,\, b - 1]" />
                （永远少 1）。唯独<strong>树根例外</strong>：非空树根只需至少 <strong>1 个关键码、2 个分支</strong>
                （树仅 1 节点时可为 0 分支），否则空树无法起步生长。
              </p>
            </div>
            <div className="rounded-xl border border-[var(--color-line)] bg-[var(--color-surface)] p-4 space-y-2">
              <div className="text-sm font-bold text-ink">难点 2：树高只在树根处改变，保持外部节点等深</div>
              <p className="text-sm leading-7 text-[var(--color-ink-2)]">
                与二叉树在叶端加减深度不同，B-树只在<strong>树根上溢分裂</strong>时同步增高 1 层、只在
                <strong>树根被合并抽空（#0）</strong>时同步降高 1 层，因此全体外部节点{' '}
                <code className="font-mono">nullptr</code> 的深度在任意时刻都严格一致。
              </p>
            </div>
            <div className="rounded-xl border border-[var(--color-line)] bg-[var(--color-surface)] p-4 space-y-2">
              <div className="text-sm font-bold text-ink">借键时，父节点的分隔键也要跟着移动</div>
              <p className="text-sm leading-7 text-[var(--color-ink-2)]">
                假设父节点用 20 分隔左右两个孩子，左孩子里最大的键是 16。右孩子缺一个键时，先让 20 下移，再把 16
                提到父节点。现在左边的键都小于 16，右边刚补入的 20 也大于 16，查找仍能沿着正确的分支往下走。
              </p>
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-4">
              <h3 className="text-lg font-semibold text-[var(--color-ink)]">
                一个节点存放多个关键码，可以减少读取的页数
              </h3>
              <p className="leading-8">
                在现代计算机的存储层次中，访问主存约需百纳秒级，而一次磁盘页（典型大小 4
                KB）读写通常需要毫秒级，两者速度相差数个数量级。若把常规二叉平衡树存放在磁盘上，每沿树下降一层就可能触发一次外存
                I/O，查找十亿条记录需要约 30 次磁盘读取。
              </p>
              <p className="leading-8">
                B-树将每一节点设计为恰好装满一个磁盘页，一个非根节点内有序存放 <MathFormula tex="a-1" /> 到{' '}
                <MathFormula tex="b-1" /> 个关键码（其中 <MathFormula tex="a = \lceil b/2 \rceil" />
                ）。读入一整页后，页内顺序或二分查找全部在高速内存中完成，代价几乎可以忽略，真正决定运行速度的是沿树下降的页数（即树高{' '}
                <MathFormula tex="h" />
                ）。
              </p>
            </div>
            <div className="space-y-4">
              <h3 className="text-lg font-semibold text-[var(--color-ink)]">上溢分裂与下溢修复的完整流程</h3>
              <p className="leading-8">
                插入新键若使节点达到 <MathFormula tex="b" />{' '}
                个关键码（上溢），就从节点中位数处一分为二并把中位数推向父节点；若父节点随之满溢则继续上溯，直到某一层吸收成功或根节点分裂诞生新根。
              </p>
              <p className="leading-8">
                删除内部节点的关键码时，先用其右子树最左下方的直接后继替换它，统一转化为叶节点删除。若叶节点关键码数跌破{' '}
                <MathFormula tex="a-1" />
                （下溢），先检查左右兄弟是否有多余关键码可通过父分隔键借用（<strong>#1L / #1R</strong>
                ）；若均不富裕，则将父节点夹在中间的分隔键拉下来与相邻兄弟三者合并（<strong>#2</strong>
                ），直至满足下限或摘除空树根（<strong>#0</strong>）。
              </p>
            </div>
          </div>
        </div>
      </details>
    </div>
  )
}
