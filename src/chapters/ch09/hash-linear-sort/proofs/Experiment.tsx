import type { ProofProps } from '../../../../lesson/types'
import { useMemo, useState } from 'react'
import { MathFormula } from '../../../../ui/MathFormula'
import { MAXGAP_PRESETS, generateMaxGapTrace } from '../trace'
export default function Experiment({ mode, values }: ProofProps) {
  const mgValues = mode === 'gap' ? values.values! : MAXGAP_PRESETS[0].values
  const [baseNPower, setBaseNPower] = useState(4)
  const [densityD, setDensityD] = useState(3)
  const mgTrace = useMemo(() => generateMaxGapTrace(mgValues), [mgValues])
  const mgFinal = mgTrace[mgTrace.length - 1]
  const baseNValue = Math.pow(10, baseNPower)
  return (
    <div className="proof">
      <div className="space-y-6">
        <div className="rounded-xl border border-[var(--color-line)] bg-white p-6 space-y-4">
          <h3 className="text-lg font-semibold text-[var(--color-ink)]">
            证明一：鸽巢原理说明为何 MaxGap 不在桶内，以及为何 MinGap 无法沿用此法
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm sm:text-base leading-8 text-[var(--color-ink-2)]">
            <div className="rounded-xl border border-line bg-surface-2 p-4 space-y-2">
              <div className="font-semibold text-ink">
                MaxGap 的鸽巢下界（线性 <MathFormula tex="O(n)" /> 可解）
              </div>
              <p>
                <MathFormula tex="n" /> 个点把总长 <MathFormula tex="\text{hi}-\text{lo}" /> 切出{' '}
                <MathFormula tex="n-1" /> 个相邻间隔，这 <MathFormula tex="n-1" /> 个间隔的算术平均值为{' '}
                <MathFormula tex="w = \frac{\text{hi}-\text{lo}}{n-1}" />
                。因为最大值绝不小于平均值，必有 <MathFormula tex="\text{MaxGap} \ge w" />。
              </p>
              <p>
                而任意同一桶内的两点都落在半开区间 <MathFormula tex="[a, a+w)" /> 内，间距严格小于{' '}
                <MathFormula tex="w" />
                。因此最大缝隙<strong>绝不可能藏在同一个桶里</strong>
                ，必然横跨两个相邻非空桶的边界。
              </p>
              {mgFinal.bestGap && (
                <div className="rounded-lg border border-line bg-white px-3 py-2 font-mono text-xs text-ink">
                  当前算例校验：平均间隔 w = {mgFinal.width.toFixed(2)}，实测 MaxGap = {mgFinal.bestGap.size} ≥{' '}
                  {mgFinal.width.toFixed(2)}
                </div>
              )}
            </div>
            <div className="rounded-xl border border-line bg-surface-2 p-4 space-y-2">
              <div className="font-semibold text-ink">最小缝隙与判断元素是否互异的关系</div>
              <p>
                最小间隔满足 <MathFormula tex="\text{MinGap} \le w" />
                ——这与最大间隔的方向恰好相反。最接近的一对点完全可能同时落进同一个桶内，仅保存桶端点无法发现桶内部隐藏的更近点对。
              </p>
              <p>
                从归约角度看，判定数组中是否存在重复元素（Element Uniqueness）等价于判断{' '}
                <MathFormula tex="\text{MinGap} = 0" />
                。在代数决策树模型下，元素唯一性问题具有严格的 <MathFormula tex="\Omega(n\log n)" /> 下界，故
                MinGap 无法靠分桶降到线性时间。
              </p>
            </div>
          </div>
        </div>
        <div className="rounded-xl border border-[var(--color-line)] bg-white p-6 space-y-5">
          <h3 className="text-lg font-semibold text-[var(--color-ink)]">
            证明二：基数排序数学归纳法与常对数密度 <MathFormula tex="[0, n^d)" /> 整数排序
          </h3>
          <div className="rounded-xl border border-[var(--color-line)] bg-[var(--color-surface)] p-4 text-sm sm:text-base leading-8 text-[var(--color-ink-2)] space-y-2">
            <p>
              <strong>归纳假设</strong>：完成第 <MathFormula tex="i" /> 趟（处理完最低 <MathFormula tex="i" />{' '}
              位）后，全体词条已按最低 <MathFormula tex="i" /> 位严格有序。
            </p>
            <p>
              <strong>归纳递推</strong>：考查第 <MathFormula tex="i+1" /> 趟结束后的任意两个词条{' '}
              <MathFormula tex="x, y" />
              。若二者在第 <MathFormula tex="i+1" /> 位取值不同，本趟桶排序已按该位将较小者排在前面；若二者在第{' '}
              <MathFormula tex="i+1" /> 位取值相同，由于本趟分桶保持
              <strong>稳定性</strong>
              （例如计数排序的逆向扫描），它们的先后次序与进入本趟前完全一致——而由归纳假设，此前二者已按最低{' '}
              <MathFormula tex="i" /> 位排好序。综上，全部元素现已按最低 <MathFormula tex="i+1" /> 位有序。
            </p>
          </div>
          <div className="rounded-xl border border-line bg-surface-2 p-5 space-y-4">
            <div className="space-y-1">
              <div className="font-semibold text-ink text-base">
                交互换算：把 <MathFormula tex="[0, n^d)" /> 内的整数转为 <MathFormula tex="n" /> 进制做基数排序
              </div>
              <p className="text-sm sm:text-base leading-8 text-[var(--color-ink-2)]">
                若 <MathFormula tex="n" /> 个待排整数的取值范围满足常对数密度 <MathFormula tex="U = n^d" />
                （即 <MathFormula tex="\log_n U = d" /> 为常数），不必按十进制拆分，而是直接转换为{' '}
                <MathFormula tex="n" /> 进制：每个整数仅有 <MathFormula tex="d" /> 个数位，每位取值都在{' '}
                <MathFormula tex="[0, n)" /> 内。调用 <MathFormula tex="d" /> 趟基数排序（每趟{' '}
                <MathFormula tex="n" /> 个桶），总耗时为{' '}
                <MathFormula tex="O(d \cdot (n + n)) = O(d \cdot n) = O(n)" />。
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <div className="flex justify-between text-sm">
                  <span className="text-[var(--color-ink-2)]">
                    元素规模 <MathFormula tex="n = 10^k" />
                  </span>
                  <span className="font-mono font-semibold text-ink">n = {baseNValue.toLocaleString()}</span>
                </div>
                <input
                  type="range"
                  min={2}
                  max={6}
                  step={1}
                  value={baseNPower}
                  onChange={(e) => setBaseNPower(Number(e.target.value))}
                  className="w-full h-2 accent-[var(--color-ink)] cursor-pointer"
                />
              </div>
              <div className="space-y-1.5">
                <div className="flex justify-between text-sm">
                  <span className="text-[var(--color-ink-2)]">
                    常数指数 <MathFormula tex="d" />（<MathFormula tex="n" /> 进制位数）
                  </span>
                  <span className="font-mono font-semibold text-ink">d = {densityD} 趟</span>
                </div>
                <input
                  type="range"
                  min={2}
                  max={5}
                  step={1}
                  value={densityD}
                  onChange={(e) => setDensityD(Number(e.target.value))}
                  className="w-full h-2 accent-[var(--color-ink)] cursor-pointer"
                />
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm">
              <div className="rounded-lg border border-line bg-white p-3">
                <div className="text-xs text-[var(--color-ink-3)]">
                  可覆盖整数值域 <MathFormula tex="[0, n^d)" />
                </div>
                <div className="mt-1 font-mono text-base font-bold text-ink">
                  <MathFormula tex={`[0,\\; 10^{${baseNPower * densityD}})`} />
                </div>
              </div>
              <div className="rounded-lg border border-line bg-white p-3">
                <div className="text-xs text-[var(--color-ink-3)]">
                  <MathFormula tex="n" /> 进制基数排序操作量
                </div>
                <div className="mt-1 font-mono text-base font-bold text-ink">
                  {densityD} 趟 × 2n = {(2 * densityD * baseNValue).toLocaleString()}
                </div>
              </div>
              <div className="rounded-lg border border-line bg-white p-3">
                <div className="text-xs text-[var(--color-ink-3)]">
                  对比比较排序 <MathFormula tex="n\log_2 n" />
                </div>
                <div className="mt-1 font-mono text-base font-bold text-[var(--color-ink-2)]">
                  ≈ {Math.round(baseNValue * Math.log2(baseNValue)).toLocaleString()} 次比较
                </div>
              </div>
            </div>
            <p className="text-sm leading-7 text-[var(--color-ink-2)]">
              工程实例：即使是 64 位无符号整数（值域 <MathFormula tex="2^{64}" />
              ），只要待排规模达到 <MathFormula tex="n = 2^{16} = 65536" />
              ，按每 16 位一段拆成 <MathFormula tex="d = 4" /> 个数位做 4 趟计数排序，即可在线性时间内排完。
            </p>
          </div>
        </div>
        <div className="rounded-xl border border-[var(--color-line)] bg-white p-6 space-y-3">
          <h3 className="text-lg font-semibold text-[var(--color-ink)]">线性排序家族与比较排序速查对比</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm sm:text-base leading-7 border-collapse">
              <thead>
                <tr className="border-b border-[var(--color-line)] text-[var(--color-ink-3)]">
                  <th className="py-2 pr-4 font-semibold">算法</th>
                  <th className="py-2 pr-4 font-semibold">时间复杂度</th>
                  <th className="py-2 pr-4 font-semibold">辅助空间</th>
                  <th className="py-2 pr-4 font-semibold">稳定性</th>
                  <th className="py-2 font-semibold">前提条件</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--color-line)]">
                <tr>
                  <td className="py-2.5 pr-4 font-semibold text-ink">桶排序（独立链）</td>
                  <td className="py-2.5 pr-4">
                    <MathFormula tex="O(n + M)" />
                  </td>
                  <td className="py-2.5 pr-4">
                    <MathFormula tex="O(n + M)" />
                  </td>
                  <td className="py-2.5 pr-4 text-ink font-medium">稳定</td>
                  <td className="py-2.5">
                    关键码取自较小区间 <MathFormula tex="[0, M)" />
                  </td>
                </tr>
                <tr>
                  <td className="py-2.5 pr-4 font-semibold text-ink">计数排序</td>
                  <td className="py-2.5 pr-4">
                    <MathFormula tex="O(n + M)" />
                  </td>
                  <td className="py-2.5 pr-4">
                    <MathFormula tex="O(n + M)" />
                  </td>
                  <td className="py-2.5 pr-4 text-ink font-medium">稳定（逆向扫描）</td>
                  <td className="py-2.5">
                    有限整数键 <MathFormula tex="[0, M)" />
                    ，无需链表节点
                  </td>
                </tr>
                <tr>
                  <td className="py-2.5 pr-4 font-semibold text-ink">LSD 基数排序</td>
                  <td className="py-2.5 pr-4">
                    <MathFormula tex="O(d(n + R))" />
                  </td>
                  <td className="py-2.5 pr-4">
                    <MathFormula tex="O(n + R)" />
                  </td>
                  <td className="py-2.5 pr-4 text-ink font-medium">稳定</td>
                  <td className="py-2.5">
                    关键码可拆为 <MathFormula tex="d" /> 个基数为 <MathFormula tex="R" /> 的数位
                  </td>
                </tr>
                <tr>
                  <td className="py-2.5 pr-4 font-semibold text-ink-2">比较排序下界</td>
                  <td className="py-2.5 pr-4">
                    <MathFormula tex="\Omega(n\log n)" />
                  </td>
                  <td className="py-2.5 pr-4">
                    <MathFormula tex="O(1)\text{–}O(n)" />
                  </td>
                  <td className="py-2.5 pr-4">视实现而定</td>
                  <td className="py-2.5">仅需支持元素间全序比较，通用性最强</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
      <details className="derivation">
        <summary>展开原理与推导</summary>
        <div className="space-y-6 leading-8">
          <p className="leading-8">
            在这几个实验里，桶的编号本身就带着顺序。先想清楚每个桶要保留哪些信息，再决定怎样读出答案。求最大缝隙时，每个非空桶只需保留最小值和最大值。做稳定排序时，还要保留同一桶里各条记录的先后次序。
          </p>
          <div className="space-y-3">
            <h3 className="text-lg font-semibold text-[var(--color-ink)]">相邻的非空桶给出了最大缝隙的两个端点</h3>
            <p className="leading-8">
              给定 <MathFormula tex="n" /> 个无序实数，常规做法是先用 <MathFormula tex="O(n\log n)" />{' '}
              排好序再顺次求相邻差值。借助桶散列，我们只需先花 <MathFormula tex="O(n)" /> 扫出最小值{' '}
              <MathFormula tex="\text{lo}" /> 与最大值 <MathFormula tex="\text{hi}" />
              。如果最小值和最大值相等，所有数都一样，最大缝隙就是 0。否则，把区间{' '}
              <MathFormula tex="[\text{lo}, \text{hi})" /> 均匀切成 <MathFormula tex="n-1" /> 个宽为{' '}
              <MathFormula tex="w = \frac{\text{hi} - \text{lo}}{n-1}" /> 的桶（外加承接{' '}
              <MathFormula tex="\text{hi}" /> 的末尾桶）。
            </p>
            <p className="leading-8">
              从最小值到最大值，一共有 n − 1 段相邻间隔。它们加起来正好是最大值减最小值，至少有一段不小于平均间隔{' '}
              <MathFormula tex="w" />
              （即 <MathFormula tex="w \le \text{MaxGap}" />
              ），而同一半开桶内的两点距离严格小于 <MathFormula tex="w" />
              。所以最大缝隙的两个端点一定分属相邻的非空桶。每个桶只需维护{' '}
              <code className="font-mono text-sm">{'{min, max}'}</code> 两个端点，顺次比较相邻非空桶的{' '}
              <code className="font-mono text-sm">curr.min - prev.max</code> 即可在 <MathFormula tex="O(n)" />{' '}
              内求得最大缝隙。最小缝隙 <MathFormula tex="\text{MinGap} \le w" />{' '}
              的两个端点却可能落在同一桶内，单看桶的两端就可能漏掉答案。
            </p>
          </div>
          <div className="space-y-3">
            <h3 className="text-lg font-semibold text-[var(--color-ink)]">从桶尾回填时，逆序扫描可以保持稳定</h3>
            <p className="leading-8">
              计数排序把桶排序里的动态链表简化为一个定长整数数组{' '}
              <code className="font-mono text-sm bg-[var(--color-surface-2)] px-1.5 py-0.5 rounded">
                C[0..M-1]
              </code>
              。阶段 1 统计各键出现次数；阶段 2 求前缀和后，
              <MathFormula tex="C[k]" /> 恰好等于所有不大于 <MathFormula tex="k" /> 的元素总数，也就是说键值{' '}
              <MathFormula tex="k" /> 的元素最终应占据半开区间 <MathFormula tex="[C[k-1], C[k])" />
              。阶段 3 每次将 <MathFormula tex="C[k]" /> 减一再填入 <code className="font-mono">B[--C[k]]</code>
              ，相当于从该区间的<strong>最右端向左</strong>逐格填充。只有
              <strong>自后向前</strong>
              扫描输入数组，才能保证靠后出现的相同键先占据右侧位置、靠前出现的占据左侧位置，从而严格维持稳定性。
            </p>
          </div>
          <div className="space-y-3">
            <h3 className="text-lg font-semibold text-[var(--color-ink)]">逐位排序时保留低位已经确定的先后顺序</h3>
            <p className="leading-8">
              当关键码由多个数位组成（如十进制整数的个、十、百位，或扑克牌的花色与点数）时，低位优先基数排序从最低位开始，逐位做一趟
              <strong>稳定</strong>
              的桶排序或逆向计数排序。每一趟都会保留此前所有更低位已经排好的相对次序，因此只需走完{' '}
              <MathFormula tex="d" /> 趟即可由归纳法得到整体词典序。
            </p>
          </div>
        </div>
      </details>
    </div>
  )
}
