import { elbow } from '../../../../viz/layout/elbow'
import { useMemo, useState } from 'react'
import { ShieldCheck, AlertTriangle } from 'lucide-react'
import { MathFormula } from '../../../../ui/MathFormula'
import { computeFlipExperiment } from '../trace'
function MinimalLeftistProofSvg({ r }: { r: number }) {
  const leafCount = 1 << r // 2^r external nodes at depth r
  const W = Math.max(580, leafCount * 58 + 60)
  const rootY = 74
  const levelGap = 80
  const H = rootY + r * levelGap + 44
  const usableW = W - 60
  const nodePos = (depth: number, posInLevel: number) => {
    const slots = 1 << depth
    return {
      x: 30 + ((posInLevel + 0.5) / slots) * usableW,
      y: rootY + depth * levelGap,
    }
  }
  const internalNodes: {
    depth: number
    pos: number
    npl: number
    x: number
    y: number
    onSpine: boolean
  }[] = []
  for (let d = 0; d < r; d++) {
    const count = 1 << d
    for (let k = 0; k < count; k++) {
      const pt = nodePos(d, k)
      internalNodes.push({
        depth: d,
        pos: k,
        npl: r - d,
        x: pt.x,
        y: pt.y,
        onSpine: k === count - 1,
      })
    }
  }
  const externalNodes = Array.from({ length: leafCount }, (_, k) => {
    const pt = nodePos(r, k)
    return { pos: k, x: pt.x, y: pt.y, onSpine: k === leafCount - 1 }
  })
  const bandTop = 8
  const bandBottom = rootY + (r - 1) * levelGap + 30
  return (
    <div className="overflow-x-auto rounded-xl border border-[var(--color-line)] bg-[var(--color-surface-2)] p-3">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="w-full min-w-[520px] h-auto max-w-[860px] mx-auto block select-none"
        role="img"
        aria-label={`右侧链长度为 ${r} 的极小左式堆`}
      >
        <rect
          x={14}
          y={bandTop}
          width={W - 28}
          height={bandBottom - bandTop}
          rx={12}
          fill="var(--color-surface-2)"
          stroke="var(--viz-a-stroke)"
          strokeWidth={1.6}
          strokeDasharray="6 4"
        />
        <text x={28} y={26} fontSize={14.5} fontWeight={700} fill="var(--viz-a-solid)">
          前 r = {r} 层必为满二叉树（共 2^{r} − 1 = {(1 << r) - 1} 个内部节点）
        </text>
        {internalNodes.map((nd) => {
          const leftChild = nodePos(nd.depth + 1, nd.pos * 2)
          const rightChild = nodePos(nd.depth + 1, nd.pos * 2 + 1)
          const isSpineRight = nd.onSpine
          return (
            <g key={`pe-${nd.depth}-${nd.pos}`}>
              <path
                data-tree-edge=""
                fill="none"
                d={elbow(nd.x, nd.y, leftChild.x, leftChild.y)}
                stroke="var(--edge)"
                strokeWidth={2.2}
              />
              {isSpineRight && (
                <path
                  data-tree-edge=""
                  fill="none"
                  d={elbow(nd.x, nd.y, rightChild.x, rightChild.y)}
                  stroke="var(--viz-error-stroke)"
                  strokeWidth={9}
                  strokeLinecap="round"
                  opacity={0.55}
                />
              )}
              <path
                data-tree-edge=""
                fill="none"
                d={elbow(nd.x, nd.y, rightChild.x, rightChild.y)}
                stroke={isSpineRight ? 'var(--viz-error-solid)' : 'var(--edge)'}
                strokeWidth={isSpineRight ? 3.2 : 2.2}
              />
            </g>
          )
        })}
        {internalNodes.map((nd) => (
          <g key={`pn-${nd.depth}-${nd.pos}`}>
            <circle
              cx={nd.x}
              cy={nd.y}
              r={21}
              fill={nd.onSpine ? 'var(--color-surface-2)' : 'var(--color-surface)'}
              stroke={nd.onSpine ? 'var(--viz-error-solid)' : 'var(--viz-a-solid)'}
              strokeWidth={nd.onSpine ? 2.8 : 2.2}
            />
            <text
              x={nd.x}
              y={nd.y}
              textAnchor="middle"
              dominantBaseline="central"
              fontSize={16}
              fontWeight={700}
              fill={nd.onSpine ? 'var(--viz-error-text)' : 'var(--viz-a-text)'}
              fontFamily="Consolas, 'SimSun', monospace"
            >
              {nd.npl}
            </text>
          </g>
        ))}
        {externalNodes.map((ext) => (
          <g key={`px-${ext.pos}`}>
            <polygon
              points={`${ext.x},${ext.y - 16} ${ext.x - 15},${ext.y + 13} ${ext.x + 15},${ext.y + 13}`}
              fill={ext.onSpine ? 'var(--color-surface-2)' : 'var(--color-surface-2)'}
              stroke={ext.onSpine ? 'var(--viz-error-solid)' : 'var(--viz-a-solid)'}
              strokeWidth={ext.onSpine ? 2.2 : 1.7}
            />
            <text
              x={ext.x}
              y={ext.y + 3}
              textAnchor="middle"
              dominantBaseline="central"
              fontSize={14}
              fontWeight={700}
              fill={ext.onSpine ? 'var(--viz-error-text)' : 'var(--viz-a-text)'}
              fontFamily="Consolas, 'SimSun', monospace"
            >
              0
            </text>
          </g>
        ))}
      </svg>
    </div>
  )
}
export default function Experiment() {
  const [spineR, setSpineR] = useState<number>(3)
  const [flipRounds, setFlipRounds] = useState<number>(4)
  const [flipEnabled, setFlipEnabled] = useState<boolean>(true)
  const flipRows = useMemo(() => computeFlipExperiment(6), [])
  const activeFlipRow = flipRows[Math.min(flipRounds, flipRows.length - 1)]
  return (
    <div className="proof">
      <div className="space-y-5">
        <div className="rounded-xl border border-[var(--color-line)] bg-white p-6 space-y-5">
          <div className="space-y-1">
            <h3 className="text-base font-semibold text-[var(--color-ink)] inline-flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-[var(--color-ink)]" />
              藤长上界证明实验室：
              <MathFormula tex="\text{npl}(\text{root}) \le \lfloor\log_2(n+1)\rfloor" />
            </h3>
            <p className="text-sm sm:text-base leading-7 text-[var(--color-ink-2)]">
              拖动右侧链长度 <MathFormula tex="r" />
              ，观察拥有该右侧链长度的<strong>最少节点左式堆</strong>
              结构，直观验证为何前 <MathFormula tex="r" /> 层必然完全铺满。
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-4 rounded-xl border border-[var(--color-line)] bg-[var(--color-surface-2)] px-4 py-3 text-sm sm:text-base">
            <span className="font-semibold text-[var(--color-ink)]">
              设定右侧链长度 <MathFormula tex="r = \text{npl}(\text{root})" />：
            </span>
            <input
              type="range"
              min={1}
              max={4}
              value={spineR}
              onChange={(e) => setSpineR(Number(e.target.value))}
              className="flex-1 min-w-[160px] h-2 accent-[var(--viz-a-solid)] cursor-pointer"
              aria-label="右侧链长度 r"
            />
            <span className="rounded-lg bg-white border border-line px-3 py-1 font-mono font-bold text-ink">
              r = {spineR} → 至少需 {(1 << spineR) - 1} 个内部节点
            </span>
          </div>
          <MinimalLeftistProofSvg r={spineR} />
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-sm sm:text-base">
            <div className="rounded-xl border border-line bg-surface-2 p-4">
              <div className="text-xs text-[var(--color-ink-3)]">前 r 层满内部节点数</div>
              <div className="font-mono text-lg font-bold text-ink mt-1">
                2^{spineR} − 1 = {(1 << spineR) - 1}
              </div>
              <div className="text-xs text-[var(--color-ink-2)] mt-0.5">深度 0 到 {spineR - 1} 之间不能有空缺</div>
            </div>
            <div className="rounded-xl border border-line bg-surface-2 p-4">
              <div className="text-xs text-[var(--color-ink-3)]">深度 ≥ r 的外部节点数</div>
              <div className="font-mono text-lg font-bold text-ink mt-1">
                2^{spineR} = {1 << spineR}
              </div>
              <div className="text-xs text-[var(--color-ink-2)] mt-0.5">每个外部三角节点的 npl 均为 0</div>
            </div>
            <div className="rounded-xl border border-[var(--color-line)] bg-[var(--color-surface-2)] p-4">
              <div className="text-xs text-[var(--color-ink-3)]">反推对数上界</div>
              <div className="font-mono text-lg font-bold text-[var(--color-ink)] mt-1">
                r ≤ ⌊log₂(n + 1)⌋ = {spineR}
              </div>
              <div className="text-xs text-[var(--color-ink-2)] mt-0.5">
                当 n = {(1 << spineR) - 1} 时恰好取等号
              </div>
            </div>
          </div>
          <div className="rounded-xl border border-[var(--color-line)] bg-[var(--color-surface-2)]/60 p-4 text-sm sm:text-base leading-8 text-[var(--color-ink-2)] space-y-2">
            <p>
              <strong>归纳与反证要点：</strong>因为 <MathFormula tex="\text{npl}(\text{root}) = r" /> 表示根节点到
              <strong>最近</strong>外部节点的路径长度为 <MathFormula tex="r" />
              ，所以在深度 <MathFormula tex="0, 1, \dots, r - 1" />{' '}
              的任何位置都不可能存在空指针（否则该空节点到根的距离小于 <MathFormula tex="r" />
              ，矛盾）。因此这棵树的前 <MathFormula tex="r" /> 层必然构成一棵完整的满二叉树：
            </p>
            <MathFormula
              display
              tex="n \ge 2^r - 1 \;\Longleftrightarrow\; 2^r \le n + 1 \;\Longleftrightarrow\; r = \text{npl}(\text{root}) \le \lfloor \log_2(n + 1) \rfloor"
            />
          </div>
        </div>
        <div className="rounded-xl border border-[var(--color-line)] bg-white p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-1">
              <h3 className="text-base font-semibold text-[var(--color-ink)] inline-flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 text-ink" />
                为什么必须执行回溯翻转：开启翻转 vs 关闭翻转对比实验
              </h3>
              <p className="text-sm sm:text-base leading-7 text-[var(--color-ink-2)]">
                设每次将两棵同规模堆沿右侧链融合，切换下方开关并增加合并轮次，观察右侧链长度如何分化。
              </p>
            </div>
            <div className="inline-flex rounded-xl border border-[var(--color-line)] bg-[var(--color-surface-2)] p-1">
              <button
                type="button"
                onClick={() => setFlipEnabled(true)}
                className={`rounded-lg px-3.5 py-1.5 text-sm font-semibold transition ${
                  flipEnabled ? 'bg-white text-ink ' : 'text-[var(--color-ink-2)]'
                }`}
              >
                开启翻转（保持左倾）
              </button>
              <button
                type="button"
                onClick={() => setFlipEnabled(false)}
                className={`rounded-lg px-3.5 py-1.5 text-sm font-semibold transition ${
                  !flipEnabled ? 'bg-white text-ink ' : 'text-[var(--color-ink-2)]'
                }`}
              >
                关闭翻转（省略修正）
              </button>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-4 rounded-xl border border-[var(--color-line)] bg-[var(--color-surface-2)] px-4 py-3 text-sm sm:text-base">
            <span className="font-semibold text-[var(--color-ink)]">连续倍增融合轮次 k：</span>
            <input
              type="range"
              min={0}
              max={6}
              value={flipRounds}
              onChange={(e) => setFlipRounds(Number(e.target.value))}
              className="flex-1 min-w-[160px] h-2 accent-[var(--viz-a-solid)] cursor-pointer"
              aria-label="融合轮次"
            />
            <span className="rounded-lg bg-white border border-[var(--color-line)] px-3 py-1 font-mono font-bold text-[var(--color-ink)]">
              k = {activeFlipRow.merges} 轮 · 堆规模 n = {activeFlipRow.nodes}
            </span>
          </div>
          <div className="space-y-3">
            <div
              className={`rounded-xl border p-4 transition ${
                flipEnabled ? 'border-line bg-surface-2' : 'border-[var(--color-line)] bg-white'
              }`}
            >
              <div className="flex items-center justify-between text-sm sm:text-base">
                <span className="font-semibold text-ink">
                  开启翻转（左式堆）：右侧链长度上界 <MathFormula tex="\lfloor\log_2(n+1)\rfloor" />
                </span>
                <span className="font-mono font-bold text-ink">{activeFlipRow.withFlipSpine} 个节点</span>
              </div>
              <div className="mt-2 h-5 w-full rounded-md bg-white border border-line overflow-hidden">
                <div
                  className="h-full bg-ink transition-all"
                  style={{
                    width: `${Math.max(4, (activeFlipRow.withFlipSpine / 64) * 100)}%`,
                  }}
                />
              </div>
            </div>
            <div
              className={`rounded-xl border p-4 transition ${
                !flipEnabled ? 'border-line bg-surface-2' : 'border-[var(--color-line)] bg-white'
              }`}
            >
              <div className="flex items-center justify-between text-sm sm:text-base">
                <span className="font-semibold text-ink">关闭翻转（直接拼接右侧链）：每次融合右侧链翻倍</span>
                <span className="font-mono font-bold text-ink">{activeFlipRow.withoutFlipSpine} 个节点</span>
              </div>
              <div className="mt-2 h-5 w-full rounded-md bg-white border border-line overflow-hidden">
                <div
                  className="h-full bg-ink transition-all"
                  style={{
                    width: `${Math.max(4, (activeFlipRow.withoutFlipSpine / 64) * 100)}%`,
                  }}
                />
              </div>
            </div>
          </div>
          <div className="rounded-xl border border-[var(--color-line)] bg-[var(--color-surface-2)]/60 p-4 text-sm sm:text-base leading-8 text-[var(--color-ink-2)]">
            <p>
              {flipEnabled
                ? `两棵规模为 n 的左式堆原本各有约 log₂ n 的右侧链。虽然沿右侧链二路归并后长度暂时翻倍到 2 log₂ n，但阶段二沿链回溯最多只需 O(log n) 次翻转，就把较长的子堆统统甩到左侧，使新右侧链重新被压回至多 1 + log₂ n。`
                : `如果不做回溯翻转，两棵相同规模的堆每合并一次，右侧链就会把两条链直接拼在一起（log n + log n = 2 log n，远大于 1 + log n）。连续合并 ${activeFlipRow.merges} 轮后，规模为 ${activeFlipRow.nodes} 的堆其右侧链长度已经退化到 ${activeFlipRow.withoutFlipSpine}，彻底失去对数级合并效率。`}
            </p>
          </div>
        </div>
      </div>
      <details className="derivation">
        <summary>展开原理与推导</summary>
        <div className="space-y-4 leading-8">
          <p className="leading-8">
            当业务场景需要频繁把两个优先级队列合并为一个（
            <code>meld(A, B)</code>
            ）时，基于连续数组的完全二叉堆就遇到了瓶颈：即使采用 Floyd 建堆把两个数组拼接起来重新调整，也至少需要{' '}
            <MathFormula tex="O(|A| + |B|)" /> 线性时间。左式堆（Leftist Heap，C. A. Crane 1972）的核心构想是：
            <strong>放弃完全二叉树的结构刚性，改用指针二叉树，让合并操作仅仅沿着一条很短的路径进行</strong>。
          </p>
          <p className="leading-8">
            为了确保最右侧链永远足够短，我们补全所有空孩子作为外部节点，定义每个节点的
            <strong>空节点路径长度（Null Path Length，简称 npl）</strong>
            ：外部节点的 <MathFormula tex="\text{npl} = 0" />
            ，任意内部节点满足{' '}
            <MathFormula tex="\text{npl}(x) = 1 + \min\{\text{npl}(\text{lc}(x)),\, \text{npl}(\text{rc}(x))\}" />
            ，即到达最近外部节点的步数。树高要看最长的路径，空路径长则看最近的空链接。即使左边是一条长链，只要右孩子为空，根的空路径长就是
            1。
          </p>
          <p className="leading-8">
            左式性保证右孩子的空路径长不超过左孩子。因此每向右走一步，空路径长就减少 1。设根的空路径长为
            r，那么走完右链恰好要 r 步。既然走不到 r 步就碰不到空链接，前 r 层都要填满，至少有{' '}
            <MathFormula tex="2^r-1" /> 个节点。反过来，总共 n 个节点的堆，右链长度就会在{' '}
            <MathFormula tex="\lfloor \log_2(n+1) \rfloor" /> 以内。
          </p>
          <p className="leading-8">
            在迭代版沿右侧链归并中，每次保证当前主链节点 <MathFormula tex="a" /> 的键值不小于待并入堆{' '}
            <MathFormula tex="b" /> 的堆顶，随后只需一步 <code>swap(a-&gt;rc, b)</code>{' '}
            即可推进归并：这步指针交换等价于“保留较大根 <MathFormula tex="a" /> 及其整个左子堆不动，把{' '}
            <MathFormula tex="a" /> 原先的右子堆拆下来，转而将 <MathFormula tex="b" />{' '}
            挂到右侧链上，再把被拆下的原右子堆作为新的待并入堆继续与 <MathFormula tex="b" />{' '}
            的右侧链融合”。每一轮都有一个节点沿右侧链定型，全过程不触碰任何左子堆。
          </p>
          <p className="leading-8">
            融合结束后的二路归并链上，可能有若干节点的右侧变长而违背左倾性。好在互换左右子树（
            <code>flip</code>
            ）完全不会破坏大顶堆的偏序关系，因此只需沿刚才走过的右侧链自底向上回溯一次，遇到{' '}
            <MathFormula tex="\text{npl}(lc) < \text{npl}(rc)" /> 就翻转左右子树并更新{' '}
            <MathFormula tex="\text{npl} = \text{npl}(rc) + 1" />
            。更简洁的是，插入元素只需把单节点包装为 <code>npl = 1</code>{' '}
            的左式堆与原堆融合，删除最大元只需删掉树根后融合它的左右子堆——所有核心操作全部归约到同一个{' '}
            <MathFormula tex="O(\log n)" /> 的 <code>meld</code> 算法。
          </p>
        </div>
      </details>
    </div>
  )
}
