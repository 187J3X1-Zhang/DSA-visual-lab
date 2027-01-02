import { Heatmap } from '../../../../viz/primitives/Chart'
import { useMemo, useState } from 'react'
import { CheckCircle2, SlidersHorizontal } from 'lucide-react'
import { MathFormula } from '../../../../ui/MathFormula'
import { runLambdaPhaseBenchmark } from '../trace'
import { ComparisonChart } from './ComparisonChart'
const ALPHABET_OPTIONS = [
  { s: 128, label: 'ASCII（s = 128）', domain: '英文与代码文本' },
  { s: 26, label: '英文字母（s = 26）', domain: '纯字母文本' },
  { s: 10, label: '十进制（s = 10）', domain: '数字序列' },
  { s: 4, label: 'DNA（s = 4）', domain: '基因碱基串' },
  { s: 2, label: '二进制（s = 2）', domain: '位图与比特流' },
]
export default function Experiment() {
  const [selectedAlphabet, setSelectedAlphabet] = useState<number>(26)
  const [benchPatternLen, setBenchPatternLen] = useState<number>(10)
  const lambdaBench = useMemo(() => runLambdaPhaseBenchmark(benchPatternLen), [benchPatternLen])
  const selectedPoint = useMemo(
    () => lambdaBench.find((pt) => pt.alphabetSize === selectedAlphabet) ?? lambdaBench[1],
    [lambdaBench, selectedAlphabet],
  )
  const phaseChart = useMemo(() => {
    const W = 780
    const H = 360
    const padL = 94
    const padR = 130
    const padT = 40
    const padB = 56
    const plotW = W - padL - padR
    const plotH = H - padT - padB
    const minVal = Math.max(0.04, 0.7 / benchPatternLen)
    const maxVal = Math.max(
      benchPatternLen * 1.15,
      ...lambdaBench.map((d) => Math.max(d.bfPerChar, d.bmBcPerChar) * 1.1),
    )
    const logMin = Math.log10(minVal)
    const logMax = Math.log10(maxVal)
    const toX = (lambda: number) => padL + Math.min(1, Math.max(0, lambda)) * plotW
    const toY = (val: number) => {
      const clamped = Math.max(minVal, Math.min(maxVal, val))
      const ratio = (Math.log10(clamped) - logMin) / Math.max(0.1, logMax - logMin)
      return padT + (1 - ratio) * plotH
    }
    const makePath = (getter: (pt: (typeof lambdaBench)[number]) => number) =>
      lambdaBench.map((pt) => `${toX(pt.lambda).toFixed(1)},${toY(getter(pt)).toFixed(1)}`).join(' ')
    return {
      W,
      H,
      padL,
      padR,
      padT,
      padB,
      plotW,
      plotH,
      toX,
      toY,
      pathBF: makePath((p) => p.bfPerChar),
      pathKMP: makePath((p) => p.kmpPerChar),
      pathBC: makePath((p) => p.bmBcPerChar),
      pathBCGS: makePath((p) => p.bmBcGsPerChar),
      sublinearY: toY(1 / benchPatternLen),
      linearY: toY(1.0),
      quadY: toY(benchPatternLen * 0.85),
    }
  }, [lambdaBench, benchPatternLen])
  return (
    <div className="proof">
      <div className="rounded-xl border border-[var(--color-line)] bg-white p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1.5">
            <h3 className="text-lg font-semibold text-[var(--color-ink)]">
              交互实验：字符集规模与匹配概率 λ = 1/s 性能相图
            </h3>
            <p className="text-sm sm:text-base leading-7 text-[var(--color-ink-2)]">
              不同串匹配算法谁更快，核心取决于单次字符比对碰巧相等的概率{' '}
              <MathFormula tex="\lambda = 1 / |\Sigma|" />
              。下方曲线由四种算法在长度为 900
              的测试串上实测生成（纵轴为对数刻度的「平均每文本字符比对次数」），切换字母表规模{' '}
              <MathFormula tex="s" /> 与模式串长度 <MathFormula tex="m" />
              ，观察 BM-BC 如何从 <MathFormula tex="O(n/m)" /> 攀升至 <MathFormula tex="O(nm)" />
              ，而 BM-BC+GS 全程稳居最优。
            </p>
          </div>
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-[1.5fr_1fr] gap-4 rounded-xl border border-[var(--color-line)] bg-[var(--color-surface-2)] p-4">
          <div className="space-y-2">
            <div className="text-sm font-semibold text-[var(--color-ink)]">
              选择字母表规模 <MathFormula tex="s = |\Sigma|" />
              （高亮对应垂直相区）
            </div>
            <div className="flex flex-wrap gap-2">
              {ALPHABET_OPTIONS.map((opt) => (
                <button
                  key={opt.s}
                  type="button"
                  onClick={() => setSelectedAlphabet(opt.s)}
                  className={`rounded-lg border px-3 py-1.5 text-sm transition ${
                    selectedAlphabet === opt.s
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
              <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--color-ink)]">
                <SlidersHorizontal className="h-4 w-4 text-[var(--color-ink)]" />
                模式串长度 <MathFormula tex={`m = ${benchPatternLen}`} />
              </span>
              <span className="font-mono text-xs text-ink">
                理论亚线性下界 1/m = {(1 / benchPatternLen).toFixed(2)}
              </span>
            </div>
            <input
              type="range"
              min={4}
              max={24}
              step={2}
              value={benchPatternLen}
              onChange={(e) => setBenchPatternLen(Number(e.target.value))}
              className="w-full h-2 accent-[var(--viz-a-solid)] cursor-pointer"
            />
            <div className="flex justify-between font-mono text-xs text-[var(--color-ink-3)]">
              <span>m = 4</span>
              <span>m = 12</span>
              <span>m = 24</span>
            </div>
          </div>
        </div>
        <figure>
          <figcaption>单位字符比较次数，依次为 BF、KMP、BC、BC + GS。各列字母表大小同下图。</figcaption>
          <Heatmap
            values={(['bfPerChar', 'kmpPerChar', 'bmBcPerChar', 'bmBcGsPerChar'] as const).map((k) =>
              lambdaBench.map((p) => p[k]),
            )}
          />
        </figure>
        <ComparisonChart
          phaseChart={phaseChart}
          selectedPoint={selectedPoint}
          selectedAlphabet={selectedAlphabet}
          lambdaBench={lambdaBench}
        />
        {selectedPoint && (
          <div className="space-y-3">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm sm:text-base leading-7 border-collapse">
                <thead>
                  <tr className="border-b border-[var(--color-line)] text-[var(--color-ink-3)]">
                    <th className="py-2 pr-4 font-semibold">当前参数</th>
                    <th className="py-2 pr-4 font-semibold">BF 蛮力</th>
                    <th className="py-2 pr-4 font-semibold">改进 KMP</th>
                    <th className="py-2 pr-4 font-semibold">BM-BC</th>
                    <th className="py-2 font-semibold text-ink">BM-BC+GS</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td className="py-2.5 pr-4 font-mono text-sm">
                      s = {selectedAlphabet}（λ = {selectedPoint.lambda.toFixed(3)}），m = {benchPatternLen}
                    </td>
                    <td className="py-2.5 pr-4 font-mono">{selectedPoint.bfPerChar.toFixed(2)} 次/字符</td>
                    <td className="py-2.5 pr-4 font-mono text-ink">
                      {selectedPoint.kmpPerChar.toFixed(2)} 次/字符
                    </td>
                    <td className="py-2.5 pr-4 font-mono text-ink">
                      {selectedPoint.bmBcPerChar.toFixed(2)} 次/字符
                    </td>
                    <td className="py-2.5 font-mono font-bold text-ink">
                      {selectedPoint.bmBcGsPerChar.toFixed(2)} 次/字符
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
            <div className="flex items-start gap-2.5 rounded-xl border border-line bg-surface-2 px-4 py-3 text-sm sm:text-base leading-7 text-ink">
              <CheckCircle2 className="h-5 w-5 shrink-0 mt-1 text-ink" />
              <span>
                {selectedAlphabet >= 10
                  ? `在较大字母表（s = ${selectedAlphabet}）下，单次比对碰巧相等的概率仅 ${(selectedPoint.lambda * 100).toFixed(1)}%，BM-BC 与 BM-BC+GS 的每字符平均比对数均显著低于 1（接近 1/m = ${(1 / benchPatternLen).toFixed(2)}），且模式串越长跳过越多。`
                  : `当字母表缩小到 s = ${selectedAlphabet}（λ = ${selectedPoint.lambda.toFixed(2)}）时，相同字符频繁出现，仅靠坏字符表已经很难跨出长步；继续向右端趋近 λ → 1 时，BM-BC 会越过 KMP 曲线向 O(nm) 恶化，而结合好后缀的 BM-BC+GS 始终保持在线性安全区下方。`}
              </span>
            </div>
          </div>
        )}
      </div>
      <details className="derivation">
        <summary>展开原理与推导</summary>
        <div className="space-y-5 leading-8">
          <p className="leading-8">
            在日常文本检索中，绝大多数对齐位置都会在比对第一个字符时就失配。Boyer-Moore
            算法抓住了这一现象，提出「以终为始」的扫描方向：对每一个对齐位置，
            <strong>从模式串的最右端自后向前逐个比对</strong>
            。这样做的好处在于，一旦最右侧的字符失配且该文本字符根本没有出现在模式串里，就可以一次性把整个模式串整体向右推进{' '}
            <MathFormula tex="m" /> 格，连中间的 <MathFormula tex="m - 1" /> 个文本字符都不必查看。
          </p>
          <div className="space-y-2.5">
            <h3 className="text-lg font-semibold text-[var(--color-ink)]">坏字符表记录每个字符最靠右的出现位置</h3>
            <p className="leading-8">
              预处理阶段用“画家算法”从左到右扫一遍模式串，把每个字符在 <MathFormula tex="P" /> 中
              <strong>最靠右的出现下标</strong>
              记录在一维表{' '}
              <code className="font-mono text-sm bg-[var(--color-surface-2)] px-1.5 py-0.5 rounded">
                bc[]
              </code>{' '}
              中（未出现者记为 <MathFormula tex="-1" />
              ）。之所以不记录“每个位置 <MathFormula tex="j" /> 左侧最近的同名字符”，是为了把表空间从二维{' '}
              <MathFormula tex="O(m \cdot |\Sigma|)" /> 压缩至一维 <MathFormula tex="O(|\Sigma|)" />
              。这一空间权衡带来的副作用是：当坏字符 <MathFormula tex="T[i]" /> 的最靠右位置恰巧落在{' '}
              <MathFormula tex="j" /> 的右侧（
              <MathFormula tex="\text{bc}[T[i]] > j" />
              ）时，位移差 <MathFormula tex="j - \text{bc}[T[i]]" />{' '}
              会变成负数或零（若照搬将导致模式串倒退）。因此在仅用 BC 时必须取{' '}
              <MathFormula tex="\max(1,\, j - \text{bc}[T[i]])" /> 保底右移 1 格；在完整 BM 中则与好后缀位移取大值{' '}
              <MathFormula tex="\max(j - \text{bc}[T[i]],\, \text{gs}[j])" />
              ，由好后缀兜底接管。
            </p>
          </div>
          <div className="space-y-2.5">
            <h3 className="text-lg font-semibold text-[var(--color-ink)]">
              二、极长匹配后缀表 ss[] 与好后缀策略（GS）的两类情形
            </h3>
            <p className="leading-8">
              为了在 <MathFormula tex="O(m)" /> 时间内构造好后缀位移表{' '}
              <code className="font-mono text-sm bg-[var(--color-surface-2)] px-1.5 py-0.5 rounded">gs[]</code>
              ，先定义辅助数组 <MathFormula tex="\text{ss}[j]" />
              ：它表示
              <strong>
                以 <MathFormula tex="P[j]" /> 结尾的子串与整个模式串 <MathFormula tex="P" /> 后缀的最长公共后缀长度
              </strong>
              （即满足 <MathFormula tex="P(j-s,\, j] = P(m-1-s,\, m-1]" /> 的最大 <MathFormula tex="s" />
              ）。 当失配发生在 <MathFormula tex="P[j]" /> 时，其右侧的 <MathFormula tex="U = P(j,\, m)" />{' '}
              是已经验证匹配的“好后缀”，
              <code className="font-mono text-sm bg-[var(--color-surface-2)] px-1.5 py-0.5 rounded">
                gs[j]
              </code>{' '}
              按优先级覆盖两类合法对齐：
            </p>
            <ul className="list-disc pl-6 space-y-2 text-[var(--color-ink-2)]">
              <li>
                <strong>情形 1（完整匹配好后缀 U 且前导字符相异）：</strong>
                在模式串内部找到某个位置 <MathFormula tex="k" />
                ，使得以 <MathFormula tex="P[k]" /> 结尾的极长匹配后缀恰好等于好后缀长度（即{' '}
                <MathFormula tex="\text{ss}[k] = m - 1 - j" /> 且前导字符{' '}
                <MathFormula tex="P[k - \text{ss}[k]] \neq P[j]" />
                ），直接把该子串右移 <MathFormula tex="m - 1 - k" /> 格对齐到 <MathFormula tex="U" />
                ，同时避免同一字符再次失配。
              </li>
              <li>
                <strong>情形 2（退而求其次，用模式串真前缀对齐好后缀的后缀）：</strong>若 <MathFormula tex="P" />{' '}
                中不存在满足情形 1 的完整副本，则寻找最长的真前缀（满足 <MathFormula tex="\text{ss}[k] = k + 1" />
                ）来匹配好后缀 <MathFormula tex="U" /> 的一段后缀，向右滑动 <MathFormula tex="m - 1 - k" />{' '}
                格；若连这样的前缀也没有，则可安全跨越整个模式串长度 <MathFormula tex="m" />。
              </li>
            </ul>
          </div>
        </div>
      </details>
    </div>
  )
}
