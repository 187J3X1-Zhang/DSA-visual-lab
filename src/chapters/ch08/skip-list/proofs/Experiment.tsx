import { useMemo, useState } from 'react'
import { Dice5, BarChart3, ArrowUpLeft, ShieldAlert } from 'lucide-react'
import { MathFormula } from '../../../../ui/MathFormula'
import { DEFAULT_SKIPLIST_DATA, simulateSkipListTowers } from '../trace'
import { BackwardSearch } from './BackwardSearch'
type ProofTab = 'space' | 'height' | 'backward'
export default function Experiment() {
  const [proofTab, setProofTab] = useState<ProofTab>('space')
  const [probP, setProbP] = useState<0.25 | 0.5 | 0.67>(0.5)
  const [simSeed, setSimSeed] = useState(101)
  const [boundN, setBoundN] = useState(10000)
  const [boundC, setBoundC] = useState(3)
  const [backwardTargetIdx, setBackwardTargetIdx] = useState(5)
  const simResult = useMemo(() => simulateSkipListTowers(500, probP, simSeed), [probP, simSeed])
  const heightBoundStats = useMemo(() => {
    const logBase = Math.log(boundN) / Math.log(1 / probP)
    const threshold = boundC * logBase
    const singleProb = Math.pow(probP, threshold)
    const unionProb = boundN * singleProb
    return { logBase, threshold, unionProb }
  }, [boundN, boundC, probP])
  const backwardDemo = useMemo(() => {
    const entries = DEFAULT_SKIPLIST_DATA.entries
    const maxH = Math.max(...entries.map((e) => e.height))
    const clampedIdx = Math.max(0, Math.min(entries.length - 1, backwardTargetIdx))
    const towers = [
      { col: 0, label: '-∞', height: maxH, isSentinel: true },
      ...entries.map((e, i) => ({
        col: i + 1,
        label: String(e.key),
        height: e.height,
        isSentinel: false,
      })),
    ]
    const climbMoves: {
      fromCol: number
      fromLv: number
      toCol: number
      toLv: number
      kind: 'up' | 'left'
    }[] = []
    let curCol = clampedIdx + 1
    let curLv = 0
    let leftSteps = 0
    let upSteps = 0
    while (curCol > 0 && curLv < maxH) {
      if (towers[curCol].height > curLv + 1) {
        climbMoves.push({
          fromCol: curCol,
          fromLv: curLv,
          toCol: curCol,
          toLv: curLv + 1,
          kind: 'up',
        })
        curLv += 1
        upSteps += 1
      } else {
        let prevCol = curCol - 1
        while (prevCol > 0 && towers[prevCol].height <= curLv) {
          prevCol -= 1
        }
        climbMoves.push({
          fromCol: curCol,
          fromLv: curLv,
          toCol: prevCol,
          toLv: curLv,
          kind: 'left',
        })
        curCol = prevCol
        leftSteps += 1
      }
    }
    return {
      towers,
      maxH,
      targetCol: clampedIdx + 1,
      targetKey: entries[clampedIdx].key,
      climbMoves,
      leftSteps,
      upSteps,
    }
  }, [backwardTargetIdx])
  return (
    <div className="proof">
      <div className="rounded-xl border border-[var(--color-line)] bg-white p-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--color-line)] pb-3.5">
          <div className="flex flex-wrap gap-2">
            {(
              [
                { id: 'space', label: '证明 1 · 期望空间与 500 塔模拟', icon: BarChart3 },
                { id: 'height', label: '证明 2 · 高概率树高界', icon: ShieldAlert },
                { id: 'backward', label: '证明 3 · 相邻塔顶 / 倒推爬楼', icon: ArrowUpLeft },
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
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <span className="text-[var(--color-ink-2)]">晋升概率 p：</span>
            {([0.25, 0.5, 0.67] as const).map((pv) => (
              <button
                key={pv}
                type="button"
                onClick={() => setProbP(pv)}
                className={`rounded-md border px-2.5 py-1 font-mono text-xs font-bold transition ${
                  probP === pv
                    ? 'bg-ink text-white border-line'
                    : 'bg-white text-[var(--color-ink-2)] border-[var(--color-line)]'
                }`}
              >
                p = {pv}
              </button>
            ))}
          </div>
        </div>
        {proofTab === 'space' && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm sm:text-base leading-8 text-[var(--color-ink-2)]">
                每座塔先拥有 1 层基础砖块，之后每抛一次正面（概率 <MathFormula tex="p" />
                ）就长高 1 层，直到抛出反面（概率 <MathFormula tex="1-p" />
                ）停止。单座塔高服从几何分布 <MathFormula tex="P(H = k) = (1-p)p^{k-1}" />
                ，所有 <MathFormula tex="n" /> 座塔在第 <MathFormula tex="k" /> 层的期望砖块数为{' '}
                <MathFormula tex="n p^k" />
                ，求和得到总空间期望：
              </p>
              <button
                type="button"
                onClick={() => setSimSeed((s) => s + 37)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-surface-2 px-3.5 py-1.5 text-sm font-medium text-ink bg-surface-2 transition shrink-0"
              >
                <Dice5 className="h-4 w-4" />
                重新随机抽样 500 座塔
              </button>
            </div>
            <MathFormula
              display
              tex="\mathbb{E}[\text{总砖块数}] \;=\; \sum_{k=0}^{\infty} n p^k \;=\; \frac{n}{1 - p} \qquad \Bigl(\text{当 } p = \tfrac{1}{2} \text{ 时恰好为 } 2n\Bigr)"
            />
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="rounded-xl border border-[var(--color-line)] bg-[var(--color-surface-2)] p-4">
                <div className="text-xs text-[var(--color-ink-3)]">500 座塔实测总砖块数</div>
                <div className="mt-1 font-mono text-xl font-bold text-ink">
                  {simResult.totalBricks} 块（均高 {simResult.avgHeight.toFixed(2)}）
                </div>
              </div>
              <div className="rounded-xl border border-[var(--color-line)] bg-[var(--color-surface-2)] p-4">
                <div className="text-xs text-[var(--color-ink-3)]">理论期望 n / (1 − p)</div>
                <div className="mt-1 font-mono text-xl font-bold text-[var(--color-ink)]">
                  {simResult.expectedBricks.toFixed(1)} 块（均高 {(1 / (1 - probP)).toFixed(2)}）
                </div>
              </div>
              <div className="rounded-xl border border-[var(--color-line)] bg-[var(--color-surface-2)] p-4">
                <div className="text-xs text-[var(--color-ink-3)]">本次 500 塔最高塔高</div>
                <div className="mt-1 font-mono text-xl font-bold text-ink">{simResult.maxHeight} 层</div>
              </div>
            </div>
            <div className="rounded-xl border border-[var(--color-line)] bg-[var(--color-surface-2)] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--color-ink-2)] mb-2">
                <span className="font-semibold">
                  500 座随机塔高度分布：实测柱形（蓝色）vs 几何分布理论期望（红色折线）
                </span>
                <span className="font-mono">p = {probP}</span>
              </div>
              <svg viewBox="0 0 660 240" className="w-full h-60 block select-none">
                <line x1="50" y1="196" x2="640" y2="196" stroke="var(--color-line)" strokeWidth="1.8" />
                <line x1="50" y1="22" x2="50" y2="196" stroke="var(--color-line)" strokeWidth="1.8" />
                {(() => {
                  const maxVal = Math.max(1, ...simResult.histogram.map((d) => Math.max(d.count, d.expected)))
                  const stepW = (640 - 62) / simResult.histogram.length
                  const barW = Math.min(40, stepW * 0.62)
                  const linePts = simResult.histogram
                    .map((d, idx) => {
                      const cx = 62 + idx * stepW + stepW / 2
                      const cy = 196 - (d.expected / maxVal) * 154
                      return `${idx === 0 ? 'M' : 'L'} ${cx.toFixed(1)} ${cy.toFixed(1)}`
                    })
                    .join(' ')
                  return (
                    <>
                      {simResult.histogram.map((d, idx) => {
                        const cx = 62 + idx * stepW + stepW / 2
                        const bh = (d.count / maxVal) * 154
                        return (
                          <g key={d.level}>
                            <rect
                              x={cx - barW / 2}
                              y={196 - bh}
                              width={barW}
                              height={bh}
                              rx="4"
                              fill="var(--viz-a-solid)"
                              opacity="0.82"
                            />
                            <text
                              x={cx}
                              y={190 - bh}
                              textAnchor="middle"
                              fontSize="14"
                              fontWeight="600"
                              fill="var(--viz-a-solid)"
                              fontFamily="Consolas, 'SimSun', monospace"
                            >
                              {d.count}
                            </text>
                            <text
                              x={cx}
                              y="220"
                              textAnchor="middle"
                              fontSize="14"
                              fill="var(--viz-a-text)"
                              fontFamily="Consolas, 'SimSun', monospace"
                            >
                              h={d.level}
                            </text>
                          </g>
                        )
                      })}
                      <path d={linePts} fill="none" stroke="var(--viz-error-solid)" strokeWidth="2.8" />
                      {simResult.histogram.map((d, idx) => {
                        const cx = 62 + idx * stepW + stepW / 2
                        const cy = 196 - (d.expected / maxVal) * 154
                        return (
                          <circle key={`pt-${d.level}`} cx={cx} cy={cy} r="4.8" fill="var(--viz-error-solid)" />
                        )
                      })}
                    </>
                  )
                })()}
              </svg>
            </div>
          </div>
        )}
        {proofTab === 'height' && (
          <div className="space-y-5 text-sm sm:text-base leading-8 text-[var(--color-ink-2)]">
            <p>
              单座塔高度达到或超过 <MathFormula tex="k" /> 的概率为 <MathFormula tex="p^{k-1}" />
              （向上攀升至少 <MathFormula tex="k-1" /> 次）。取阈值 <MathFormula tex="k = c\log_{1/p} n" />
              ，由并集界（Union Bound），全表 <MathFormula tex="n" /> 座塔中至少有一座超过该高度的概率满足：
            </p>
            <MathFormula
              display
              tex="P\bigl(h > c\log_{1/p} n\bigr) \;\le\; n \cdot p^{c\log_{1/p} n} \;=\; n \cdot n^{-c} \;=\; \frac{1}{n^{c-1}}"
            />
            <p>
              当取 <MathFormula tex="c = 3" /> 时，就有经典的高概率结论{' '}
              <MathFormula tex="P(h \ge 3\log_{1/p} n) \le 1/n^2" />
              。调整下方规模 <MathFormula tex="n" /> 与倍数 <MathFormula tex="c" />
              ，观察超界概率如何迅速趋近于零：
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="rounded-xl border border-[var(--color-line)] bg-[var(--color-surface-2)] p-4 space-y-2.5">
                <div className="font-semibold text-[var(--color-ink)] text-sm">数据规模 n</div>
                <div className="flex flex-wrap gap-2">
                  {[100, 1000, 10000, 1000000].map((nv) => (
                    <button
                      key={nv}
                      type="button"
                      onClick={() => setBoundN(nv)}
                      className={`rounded-lg border px-3 py-1 font-mono text-xs font-bold ${
                        boundN === nv
                          ? 'bg-ink text-white border-line'
                          : 'bg-white text-[var(--color-ink-2)] border-[var(--color-line)]'
                      }`}
                    >
                      {nv.toLocaleString()}
                    </button>
                  ))}
                </div>
              </div>
              <div className="rounded-xl border border-[var(--color-line)] bg-[var(--color-surface-2)] p-4 space-y-2.5">
                <div className="font-semibold text-[var(--color-ink)] text-sm">对数倍数 c</div>
                <div className="flex flex-wrap gap-2">
                  {[2, 3, 4].map((cv) => (
                    <button
                      key={cv}
                      type="button"
                      onClick={() => setBoundC(cv)}
                      className={`rounded-lg border px-3 py-1 font-mono text-xs font-bold ${
                        boundC === cv
                          ? 'bg-ink text-white border-line'
                          : 'bg-white text-[var(--color-ink-2)] border-[var(--color-line)]'
                      }`}
                    >
                      c = {cv}（上界 1/n<sup>{cv - 1}</sup>）
                    </button>
                  ))}
                </div>
              </div>
            </div>
            <div className="rounded-xl border border-line bg-surface-2 p-5 grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <div className="text-xs text-ink">
                  基准对数 <MathFormula tex="\log_{1/p} n" />
                </div>
                <div className="mt-1 font-mono text-lg font-bold text-ink">
                  {heightBoundStats.logBase.toFixed(2)} 层
                </div>
              </div>
              <div>
                <div className="text-xs text-ink">
                  高度阈值 <MathFormula tex="c\log_{1/p} n" />
                </div>
                <div className="mt-1 font-mono text-lg font-bold text-ink">
                  {heightBoundStats.threshold.toFixed(1)} 层
                </div>
              </div>
              <div>
                <div className="text-xs text-ink">超过该高度的概率上界</div>
                <div className="mt-1 font-mono text-lg font-bold text-ink">
                  ≤ {heightBoundStats.unionProb.toExponential(2)}
                </div>
              </div>
            </div>
          </div>
        )}
        {proofTab === 'backward' && (
          <BackwardSearch
            backwardDemo={backwardDemo}
            probP={probP}
            setBackwardTargetIdx={setBackwardTargetIdx}
            backwardTargetIdx={backwardTargetIdx}
          />
        )}
      </div>
      <details className="derivation">
        <summary>展开原理与推导</summary>
        <div className="space-y-6 leading-8">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="rounded-xl border border-line bg-surface-2 p-4 space-y-2">
              <div className="text-sm font-bold text-ink">沿查找路径反向走，数一数遇到几次提升</div>
              <p className="text-sm leading-7 text-[var(--color-ink-2)]">
                正向从顶层往下走时，各层跨越长度看似彼此依赖。若把完整查找路径<strong>从底层终点倒着回溯</strong>
                ：每次站在当前砖块上，只要脚下这座塔还会向上长高（概率 <MathFormula tex="p" />
                ），就必然直接向上爬一层；只有碰见塔顶（概率 <MathFormula tex="1-p" />
                ）才被迫向左退一步。每一层的左退步数因此化作相互独立的几何分布试验，期望恰为{' '}
                <MathFormula tex="1/p" />！
              </p>
            </div>
            <div className="rounded-xl border border-line bg-surface-2 p-4 space-y-2">
              <div className="text-sm font-bold text-ink">把同一座塔的各层存在一起，用下标切换层次</div>
              <p className="text-sm leading-7 text-[var(--color-ink-2)]">
                不同于四联表需要为每个节点维护上下左右四条链，<strong>Tower / Brick</strong>{' '}
                将同一关键码的所有层级收拢进一座连续的数组（Vector），下标 <code className="font-mono">h</code>{' '}
                即代表层号。纵向下落一步只需执行 <code className="font-mono">h--</code>
                ，无需任何纵向指针解引用，既省空间又提升缓存命中率。
              </p>
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-4">
              <h3 className="text-lg font-semibold text-[var(--color-ink)]">
                用列表连接各座塔，用向量保存塔内的各层
              </h3>
              <p className="leading-8">
                在 <strong>Tower / Brick</strong>{' '}
                设计中，整张跳转表本身只是一条按关键码有序排列的底层链表，每个链表节点是一座 <strong>Tower</strong>
                ，塔内用一个连续数组（Vector）自底向上存放若干块 <strong>Brick</strong>。
              </p>
              <p className="leading-8">
                每块砖只需保存同层前驱 <code className="font-mono text-sm">pred</code> 与后继{' '}
                <code className="font-mono text-sm">succ</code> 两个引用；纵向下落只需将数组下标{' '}
                <code className="font-mono text-sm">h</code> 减 1，彻底省去了额外的上下指针与重复存放关键码的开销。
              </p>
            </div>
            <div className="space-y-4">
              <h3 className="text-lg font-semibold text-[var(--color-ink)]">
                随机决定塔高，插入时只更新经过的几层
              </h3>
              <p className="leading-8">
                如果硬性规定第 <MathFormula tex="k" /> 层严格每隔 <MathFormula tex="2^k" />{' '}
                个元素抽取一个节点，那么哪怕只插入或删除一个元素，后续所有塔的高度都可能需要连锁重排，维护成本退化回{' '}
                <MathFormula tex="O(n)" />。
              </p>
              <p className="leading-8">
                改用独立随机抛硬币后，每座新塔的高度仅由它自己的随机试验决定，与相邻塔完全解耦：插入只需顺着前驱和后继逐层连线，删除只需自顶而下逐砖摘除并顺手清理掉变空的顶层哨兵表，代码简洁直观且天然易于并发化。
              </p>
            </div>
          </div>
        </div>
      </details>
    </div>
  )
}
