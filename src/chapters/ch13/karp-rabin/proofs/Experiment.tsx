import { Chart } from '../../../../viz/primitives/Chart'
import type { ProofProps } from '../../../../lesson/types'
import { useState } from 'react'
import { AlertTriangle, Cpu } from 'lucide-react'
import { ModulusExperiment } from './ModulusExperiment'
import { MathFormula } from '../../../../ui/MathFormula'
const BIT_ALPHABETS = [
  { size: 2, label: '二进制 (2)', bits: 1 },
  { size: 4, label: 'DNA (4)', bits: 2 },
  { size: 10, label: '数字 (10)', bits: Math.log2(10) },
  { size: 26, label: '字母 (26)', bits: Math.log2(26) },
  { size: 128, label: 'ASCII (128)', bits: 7 },
  { size: 256, label: '字节 (256)', bits: 8 },
]
export default function Experiment({ values }: ProofProps) {
  const modulus = values.modulus!
  const [bitAlphabetSize, setBitAlphabetSize] = useState<number>(128)
  const [bitPatternLen, setBitPatternLen] = useState<number>(10)
  const bitsPerChar = Math.log2(bitAlphabetSize)
  const lengths = Array.from({ length: 31 }, (_, i) => i + 2)
  const exactBits = bitPatternLen * bitsPerChar
  const exactWords64 = Math.ceil(exactBits / 64)
  const exceedsWord = exactBits > 64
  const maxSafeM = Math.floor(64 / bitsPerChar)
  const modularBits = Math.ceil(Math.log2(Math.max(2, modulus)))
  return (
    <div className="proof">
      <div className="space-y-5">
        <ModulusExperiment />
        <div className="rounded-xl border border-[var(--color-line)] bg-white p-6 space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-1.5">
              <h3 className="text-lg font-semibold text-[var(--color-ink)] inline-flex items-center gap-2">
                <Cpu className="h-5 w-5 text-[var(--color-ink)]" />
                实验 B　窗口变长时，存下它需要多少位
              </h3>
              <p className="text-sm sm:text-base leading-7 text-[var(--color-ink-2)]">
                把一个字符看成一位数字。以 ASCII 为例，每个位置有 128 种选择，恰好需要 7 个二进制位。把滑块从 9
                移到 10，完整编码就从 63 位增加到 70 位。用 64
                位的机器字来存，原来一个字就够，现在需要两个。下图把它和取模后的指纹放在一起，方便比较两者随窗口长度的变化。
              </p>
            </div>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 rounded-xl border border-[var(--color-line)] bg-[var(--color-surface-2)] p-4">
            <div className="space-y-2">
              <div className="text-sm font-semibold text-[var(--color-ink)]">
                字符集规模 <MathFormula tex={`|\\Sigma| = ${bitAlphabetSize}`} />
                （每字符占 {bitsPerChar.toFixed(2)} 位）
              </div>
              <div className="flex flex-wrap gap-2">
                {BIT_ALPHABETS.map((opt) => (
                  <button
                    key={opt.size}
                    type="button"
                    onClick={() => setBitAlphabetSize(opt.size)}
                    className={`rounded-lg border px-2.5 py-1 text-xs font-mono transition ${
                      bitAlphabetSize === opt.size
                        ? 'border-line bg-ink text-white font-semibold'
                        : 'border-[var(--color-line)] bg-white text-[var(--color-ink-2)] hover:border-line'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between text-sm">
                <span className="font-semibold text-[var(--color-ink)]">
                  模式串长度 <MathFormula tex={`m = ${bitPatternLen}`} />
                </span>
                <span className="font-mono text-xs text-[var(--color-ink-2)]">
                  64 位字长安全上限：m ≤ {maxSafeM}
                </span>
              </div>
              <Chart
                label="模式串长度 m"
                x={lengths}
                marker={bitPatternLen - 2}
                series={[
                  {
                    label: '编码位数',
                    values: lengths.map((m) => Math.ceil(m * bitsPerChar)),
                    tone: 'a',
                  },
                  {
                    label: '64 位上限',
                    tone: 'b',
                    values: lengths.map(() => 64),
                    dashed: true,
                  },
                ]}
              />
              <input
                type="range"
                min={2}
                max={32}
                step={1}
                value={bitPatternLen}
                onChange={(e) => setBitPatternLen(Number(e.target.value))}
                className="w-full h-2 accent-[var(--viz-a-solid)] cursor-pointer"
              />
              <div className="flex justify-between font-mono text-xs text-[var(--color-ink-3)]">
                <span>m = 2</span>
                <span>m = 10（ASCII 临界 70 位）</span>
                <span>m = 32</span>
              </div>
            </div>
          </div>
          <div className="rounded-xl border border-[var(--color-line)] bg-[var(--color-surface-2)] p-4 overflow-x-auto">
            {(() => {
              const W = 760
              const H = 205
              const padL = 172
              const padR = 30
              const barW = W - padL - padR
              const barH = 32
              const maxScaleBits = Math.max(128, Math.ceil(exactBits / 32) * 32)
              const x64 = padL + (64 / maxScaleBits) * barW
              const exactBarW = Math.min(barW, (exactBits / maxScaleBits) * barW)
              const modBarW = Math.max(12, (modularBits / maxScaleBits) * barW)
              const label64X = Math.max(padL + 85, Math.min(W - padR - 85, x64))
              const track1Y = 38
              const track2Y = 122
              return (
                <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} className="mx-auto max-w-full">
                  <text
                    x={padL - 14}
                    y={track1Y + barH / 2}
                    textAnchor="end"
                    dominantBaseline="central"
                    fontSize="15"
                    fontWeight="700"
                    fill="var(--color-ink)"
                  >
                    不取模精确指纹
                  </text>
                  <rect x={padL} y={track1Y} width={barW} height={barH} rx={7} fill="var(--color-line)" />
                  <rect
                    x={padL}
                    y={track1Y}
                    width={exactBarW}
                    height={barH}
                    rx={7}
                    fill={exceedsWord ? 'var(--viz-error-solid)' : 'var(--viz-a-solid)'}
                  />
                  <text
                    x={padL - 14}
                    y={track2Y + barH / 2}
                    textAnchor="end"
                    dominantBaseline="central"
                    fontSize="15"
                    fontWeight="700"
                    fill="var(--viz-a-solid)"
                  >
                    取模压缩指纹
                  </text>
                  <rect x={padL} y={track2Y} width={barW} height={barH} rx={7} fill="var(--color-line)" />
                  <rect x={padL} y={track2Y} width={modBarW} height={barH} rx={7} fill="var(--viz-a-solid)" />
                  <line
                    x1={x64}
                    y1={34}
                    x2={x64}
                    y2={166}
                    stroke="var(--viz-error-text)"
                    strokeWidth="2.4"
                    strokeDasharray="6 4"
                  />
                  <text
                    x={padL}
                    y={24}
                    textAnchor="start"
                    fontSize="15"
                    fontWeight="700"
                    fontFamily="Consolas, 'SimSun', monospace"
                    fill={exceedsWord ? 'var(--viz-error-text)' : 'var(--viz-a-solid)'}
                  >
                    {exactBits.toFixed(1)} bits（需 {exactWords64} 个 64 位字）
                  </text>
                  <rect x={padL - 2} y={90} width={430} height={24} rx={4} fill="var(--color-surface-2)" />
                  <text
                    x={padL}
                    y={107}
                    textAnchor="start"
                    fontSize="15"
                    fontWeight="700"
                    fontFamily="Consolas, 'SimSun', monospace"
                    fill="var(--viz-a-solid)"
                  >
                    {modularBits} bits（M = {modulus}，恒定落入单字长内）
                  </text>
                  <text
                    x={label64X}
                    y={186}
                    textAnchor="middle"
                    fontSize="15"
                    fontWeight="700"
                    fill="var(--viz-error-text)"
                  >
                    64 位机器字长上限
                  </text>
                </svg>
              )
            })()}
          </div>
          {exceedsWord && (
            <div className="flex items-start gap-2.5 rounded-xl border border-line bg-surface-2 px-4 py-3 text-sm sm:text-base leading-7 text-ink">
              <AlertTriangle className="h-5 w-5 shrink-0 mt-1 text-ink" />
              <span>
                存下所有可能的窗口编码需要 <strong>{Math.ceil(exactBits)} 位</strong>，要用 {exactWords64} 个 64
                位机器字。比较两个很接近的数时，可能要一直比到最后一个字，才能分出大小。
              </span>
            </div>
          )}
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm sm:text-base leading-7 border-collapse">
              <thead>
                <tr className="border-b border-[var(--color-line)] text-[var(--color-ink-3)]">
                  <th className="py-2.5 pr-4 font-semibold whitespace-nowrap">算法 / 场景</th>
                  <th className="py-2.5 pr-4 font-semibold whitespace-nowrap">一致代价准则（Uniform）</th>
                  <th className="py-2.5 pr-4 font-semibold whitespace-nowrap">对数代价准则（Logarithmic）</th>
                  <th className="py-2.5 font-semibold">核心结论</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--color-line)]">
                <tr>
                  <td className="py-3 pr-4 font-semibold text-[var(--color-ink)] whitespace-nowrap">
                    不取模精确指纹
                  </td>
                  <td className="py-3 pr-4">
                    <MathFormula tex="O(n + m)" />
                    （假设字长无限）
                  </td>
                  <td className="py-3 pr-4 text-ink font-semibold">
                    <MathFormula tex="\Theta(n \cdot m \log |\Sigma|)" />
                  </td>
                  <td className="py-3 text-[var(--color-ink-2)]">
                    完整编码随窗口变长。滚动时要处理多位数字，比较时也可能要读到最后一位。
                  </td>
                </tr>
                <tr>
                  <td className="py-3 pr-4 font-semibold text-ink whitespace-nowrap">取模 Karp-Rabin</td>
                  <td className="py-3 pr-4">
                    期望 <MathFormula tex="O(n + m)" />
                  </td>
                  <td className="py-3 pr-4 text-ink font-semibold">
                    期望 <MathFormula tex="O((n + m) \log M)" />
                  </td>
                  <td className="py-3 text-[var(--color-ink-2)]">
                    滚动更新只处理固定宽度的数。若逐字核对的期望总开销也是线性的，整个查找就能在线性时间内完成。
                  </td>
                </tr>
                <tr>
                  <td className="py-3 pr-4 font-semibold text-[var(--color-ink)] whitespace-nowrap">
                    快速幂 <code className="font-mono text-sm">power(a, n)</code>
                  </td>
                  <td className="py-3 pr-4">
                    <MathFormula tex="O(\log n)" /> 次乘法
                  </td>
                  <td className="py-3 pr-4 text-ink font-semibold">
                    输出位宽达 <MathFormula tex="\Theta(n \log a)" />
                  </td>
                  <td className="py-3 text-[var(--color-ink-2)]">
                    以整数 a ≥ 2 为例。即使乘法次数很少，仅写出完整的 <MathFormula tex="a^n" /> 就需要{' '}
                    <MathFormula tex="\Omega(n)" /> 时间。
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
      <details className="derivation">
        <summary>展开原理与推导</summary>
        <div className="space-y-5 leading-8">
          <p className="leading-8">
            先给每个字符编一个号。若共有 <MathFormula tex="R" /> 个字符，编号就从 0 到 <MathFormula tex="R - 1" />
            。把一个窗口里的编号依次写成 <MathFormula tex="R" />{' '}
            进制的各位数字，就得到了这个窗口的整数编码。窗口的长度固定，即使开头有零，也能从编码还原原串。比如十进制串{' '}
            <code className="font-mono text-sm bg-[var(--color-surface-2)] px-1.5 py-0.5 rounded">
              &quot;18284&quot;
            </code>{' '}
            就是整数 18284，26 进制字母串{' '}
            <code className="font-mono text-sm bg-[var(--color-surface-2)] px-1.5 py-0.5 rounded">
              &quot;CAT&quot;
            </code>{' '}
            对应 <MathFormula tex="2 \times 26^2 + 0 \times 26 + 19 = 1371" />。
          </p>
          <div className="space-y-2.5">
            <h3 className="text-lg font-semibold text-[var(--color-ink)]">
              用取模控制指纹位数，再用原串核对候选窗口
            </h3>
            <p className="leading-8">
              设窗口长为 <MathFormula tex="m" />
              。完整编码有 <MathFormula tex="R^m" /> 种可能，存下它需要{' '}
              <MathFormula tex="\lceil m \log_2 R \rceil" /> 位。窗口越长，要处理的位数就越多。这里选一个模数{' '}
              <MathFormula tex="M" />
              ，只保留编码除以它的余数，作为窗口的指纹。
            </p>
            <p className="leading-8">
              以窗口 71828 为例。向右滑一格，先减去最左边的 7 所占的 70000，留下 1828。接着乘
              10，把位置空出来，再添上新读到的 1，得到
              18281。用余数也能完成这三步。把最高位的权重预先算好，下面的式子就只需固定次数的乘、加、减和取模。
            </p>
            <MathFormula
              display
              tex="\text{hash}(T_{i+1}) = \Big(\big(\text{hash}(T_i) - \text{digit}(T[i]) \cdot S\big)\cdot R + \text{digit}(T[i+m])\Big) \bmod M,\quad S = R^{m-1} \bmod M"
            />
            <p className="leading-8">
              再看 71828 和 18284。它们除以 97 的余数都是 48，可是第一个字符就不同。这就是一次
              <strong>伪命中</strong>
              。因此，指纹相同时还要逐字核对，全部相同才报告匹配。指纹不同时可以直接跳过，因为相同的字符串一定会算出相同的余数。
            </p>
          </div>
          <div className="space-y-2.5">
            <h3 className="text-lg font-semibold text-[var(--color-ink)]">
              让高位参与筛选，并把余数统一到同一范围
            </h3>
            <ul className="list-disc pl-6 space-y-2 text-[var(--color-ink-2)]">
              <li>
                <strong>模数会影响筛选效果。</strong>十进制数除以 100，只剩最后两位。例如 18284 和 71284 都会得到
                84，改变前三位也不会影响余数。改用和 10 互素的 97，各位的权重对 97
                取模后都不为零，改动一位数字就能改变指纹。若同时改动几位，它们的影响仍可能相互抵消。
              </li>
              <li>
                <strong>减法可能产生负数。</strong>在 C++ 和 JavaScript 里，<code>-3 % 97</code> 的结果是
                −3，而我们要把它和同余的 94 当作同一个指纹。可以先求余，若结果为负就加上模数。统一写成{' '}
                <code>((val % M) + M) % M</code>，结果就落在 0 到 M − 1 之间。
              </li>
            </ul>
          </div>
        </div>
      </details>
    </div>
  )
}
