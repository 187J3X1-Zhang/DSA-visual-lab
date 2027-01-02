import { useMemo, useState } from 'react'
import { Layers, CheckCircle2, AlertTriangle } from 'lucide-react'
import { MathFormula } from '../../../../ui/MathFormula'
import { worstCaseFibRemoveRotations } from '../../avl-fib-proof/trace'
export default function Experiment() {
  const [labH, setLabH] = useState<number>(6)
  const worstRemoveStats = useMemo(() => worstCaseFibRemoveRotations(labH), [labH])
  return (
    <div className="proof">
      <div className="space-y-5">
        <div className="rounded-xl border border-[var(--color-line)] bg-white p-6 space-y-5">
          <div className="space-y-1.5">
            <h3 className="text-lg font-semibold text-[var(--color-ink)]">插入和删除在不同的平衡因子下停止回溯</h3>
            <p className="text-sm sm:text-base leading-8 text-[var(--color-ink-2)]">
              沿更新路径向上看，先考虑仍然平衡的节点。插入后，两侧刚好等高意味着原来较矮的一侧补齐了，父节点看到的高度没有变化。删除后，原来等高的两侧有一侧变矮，另一侧仍然支撑着原来的高度。此时平衡因子的绝对值变为
              1，也可以停止回溯。
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="rounded-xl border border-line bg-surface-2 p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-base font-bold text-ink">AVL::insert（同时复衡）</span>
                <span className="rounded-md bg-white border border-line px-2.5 py-0.5 font-mono text-xs font-semibold text-ink">
                  至多 1 次局部重构
                </span>
              </div>
              <ul className="space-y-2.5 text-sm sm:text-base leading-7 text-[var(--color-ink-2)]">
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="h-4 w-4 shrink-0 mt-1.5 text-ink" />
                  <span>
                    <strong>
                      原 <MathFormula tex="\text{BalFac}(g) = \pm 1" /> 且较矮侧增高：
                    </strong>
                    更新后 <MathFormula tex="\text{BalFac}(g) = 0" />
                    ，子树高度未变，触发 <code className="font-mono text-xs">break</code> 立即停止。
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="h-4 w-4 shrink-0 mt-1.5 text-ink" />
                  <span>
                    <strong>
                      原 <MathFormula tex="\text{BalFac}(g) = 0" />：
                    </strong>
                    更新后变为 <MathFormula tex="\pm 1" />
                    ，局部平衡但高度加 1，继续上溯检查父亲。
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="h-4 w-4 shrink-0 mt-1.5 text-ink" />
                  <span>
                    <strong>
                      原 <MathFormula tex="\text{BalFac}(g) = \pm 1" /> 且较高侧增高（变为{' '}
                      <MathFormula tex="\pm 2" />
                      ）：
                    </strong>
                    执行 <code className="font-mono text-xs">rotate(g)</code>{' '}
                    后，无论是单旋还是双旋，新根高度严格复原为插入前的 <MathFormula tex="h" /> 且{' '}
                    <MathFormula tex="\text{BalFac}(b) = 0" />
                    ，触发 <code className="font-mono text-xs">break</code>
                    。上方原本可能同时失衡的祖先全部自动恢复平衡。
                  </span>
                </li>
              </ul>
            </div>
            <div className="rounded-xl border border-line bg-surface-2 p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-base font-bold text-ink">AVL::remove（逐层传播）</span>
                <span className="rounded-md bg-white border border-line px-2.5 py-0.5 font-mono text-xs font-semibold text-ink">
                  最多 O(log n) 次 rotate()
                </span>
              </div>
              <ul className="space-y-2.5 text-sm sm:text-base leading-7 text-[var(--color-ink-2)]">
                <li className="flex items-start gap-2">
                  <AlertTriangle className="h-4 w-4 shrink-0 mt-1.5 text-ink" />
                  <span>
                    <strong>
                      原 <MathFormula tex="\text{BalFac}(g) = 0" />：
                    </strong>
                    一侧变矮后变为 <MathFormula tex="\pm 1 \ne 0" />
                    ，但子树总高度由另一侧撑住未下降，触发 <code className="font-mono text-xs">break</code>。
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <AlertTriangle className="h-4 w-4 shrink-0 mt-1.5 text-ink" />
                  <span>
                    <strong>
                      原 <MathFormula tex="\text{BalFac}(g) = \pm 1" /> 且较高侧变矮：
                    </strong>
                    变为 <MathFormula tex="0" />
                    ，但子树高度减少 1，必须继续上溯。
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <AlertTriangle className="h-4 w-4 shrink-0 mt-1.5 text-ink" />
                  <span>
                    <strong>
                      失衡（
                      <MathFormula tex="\pm 2" />
                      ）且 <MathFormula tex="\text{BalFac}(p) = 0" />
                      （等高破平）：
                    </strong>
                    同侧单旋后新根高度保持不变且 <MathFormula tex="\text{BalFac}(b) = \pm 1 \ne 0" />
                    ，触发 <code className="font-mono text-xs">break</code>。
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <AlertTriangle className="h-4 w-4 shrink-0 mt-1.5 text-ink" />
                  <span>
                    <strong>
                      失衡（
                      <MathFormula tex="\pm 2" />
                      ）且 <MathFormula tex="\text{BalFac}(p) = \pm 1" />：
                    </strong>
                    重构后局部恢复平衡，但新子树高度比删除前少了 1 且 <MathFormula tex="\text{BalFac}(b) = 0" />
                    ，因此不能停止，失衡可能一路波及树根。
                  </span>
                </li>
              </ul>
            </div>
          </div>
        </div>
        <div className="rounded-xl border border-[var(--color-line)] bg-white p-6 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-1.5">
              <h3 className="inline-flex items-center gap-2 text-lg font-semibold text-[var(--color-ink)]">
                <Layers className="h-5 w-5 text-[var(--color-ink)]" />
                在同一棵最少节点的 AVL 树上比较插入和删除的旋转次数
              </h3>
              <p className="text-sm sm:text-base leading-8 text-[var(--color-ink-2)]">
                拖动滑块改变 Fibonacci AVL 树的高度 <MathFormula tex="h" />
                ，系统将在真实的 <code className="font-mono">fibAVL({labH})</code>（共 {worstRemoveStats.size}{' '}
                个节点）上运行删叶测试并统计实际发生的重构次数。
              </p>
            </div>
            <span className="rounded-full border border-[var(--color-line)] bg-[var(--color-surface-2)] px-3.5 py-1.5 font-mono text-sm font-semibold text-[var(--color-ink)]">
              h = {labH} · n = {worstRemoveStats.size}
            </span>
          </div>
          <div className="space-y-1.5">
            <input
              type="range"
              min={2}
              max={10}
              step={1}
              value={labH}
              onChange={(e) => setLabH(Number(e.target.value))}
              className="w-full h-2 accent-[var(--color-ink)] cursor-pointer"
              aria-label="调整树高 h"
            />
            <div className="flex justify-between font-mono text-xs text-[var(--color-ink-3)]">
              <span>h = 2 (n = 4)</span>
              <span>h = 6 (n = 33)</span>
              <span>h = 10 (n = 232)</span>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="rounded-xl border border-line bg-surface-2 p-4 space-y-2">
              <div className="flex items-center justify-between font-mono text-sm">
                <span className="font-semibold text-ink">AVL::insert 最坏重构</span>
                <span className="text-lg font-bold text-ink">1 次</span>
              </div>
              <div className="h-3 w-full rounded-full bg-surface-2 overflow-hidden">
                <div className="h-full bg-ink rounded-full" style={{ width: '16%' }} />
              </div>
              <p className="text-sm leading-7 text-[var(--color-ink-2)]">
                无论树有多高，插入后的拓扑结构修改量始终被限制在常数 <MathFormula tex="O(1)" />。
              </p>
            </div>
            <div className="rounded-xl border border-line bg-surface-2 p-4 space-y-2">
              <div className="flex items-center justify-between font-mono text-sm">
                <span className="font-semibold text-ink">AVL::remove 实测最坏重构</span>
                <span className="text-lg font-bold text-ink">
                  {worstRemoveStats.maxRotations} 次（删叶 {worstRemoveStats.worstKey}）
                </span>
              </div>
              <div className="h-3 w-full rounded-full bg-surface-2 overflow-hidden">
                <div
                  className="h-full bg-ink rounded-full transition-all duration-300"
                  style={{
                    width: `${Math.min(100, (worstRemoveStats.maxRotations / 6) * 100)}%`,
                  }}
                />
              </div>
              <p className="text-sm leading-7 text-[var(--color-ink-2)]">
                在极瘦树上每上溯两层就可能触发一次重构，最坏达{' '}
                <MathFormula tex="\lfloor h/2 \rfloor = \Omega(\log n)" />{' '}
                次。频繁删除会引发较多的局部拓扑变动，这也正是后续引入
                <strong>红黑树</strong>
                （使插入与删除的旋转次数均稳定在 <MathFormula tex="O(1)" />
                ）的直接动机。
              </p>
            </div>
          </div>
        </div>
      </div>
      <details className="derivation">
        <summary>展开原理与推导</summary>
        <div className="space-y-5 leading-8">
          <p className="leading-8">
            只要两棵 BST 拥有相同的中序遍历序列，它们在逻辑上就表示完全相同的有序集合，称为
            <strong>等价 BST</strong>。局部旋转{' '}
            <code className="font-mono text-sm bg-[var(--color-surface-2)] px-1.5 py-0.5 rounded">zig</code>
            （顺时针右旋）与{' '}
            <code className="font-mono text-sm bg-[var(--color-surface-2)] px-1.5 py-0.5 rounded">zag</code>
            （逆时针左旋）正是保持中序不变的局部等价变换：上下父子辈分可调换，左右先后顺序绝不乱。
          </p>
          <div className="space-y-3">
            <h3 className="text-lg font-semibold text-[var(--color-ink)]">把四种旋转放到同一张图中理解</h3>
            <p className="leading-8">
              如果把失衡分为 LL、LR、RL、RR
              四种情况分别编写一次或两次旋转，不仅分支繁琐，在双旋时还容易写错指针顺序。观察发现，无论哪种失衡，本质上都只是把失衡祖先{' '}
              <code className="font-mono text-sm bg-[var(--color-surface-2)] px-1.5 py-0.5 rounded">g</code>
              、其较高孩子{' '}
              <code className="font-mono text-sm bg-[var(--color-surface-2)] px-1.5 py-0.5 rounded">
                p
              </code> 与孙子{' '}
              <code className="font-mono text-sm bg-[var(--color-surface-2)] px-1.5 py-0.5 rounded">v</code>{' '}
              按中序排成 <MathFormula tex="a < b < c" />
              ，再将它们原本挂接的四棵子树 <code className="font-mono text-sm">T0</code>、
              <code className="font-mono text-sm">T1</code>、<code className="font-mono text-sm">T2</code>、
              <code className="font-mono text-sm">T3</code> 依中序挂回 <MathFormula tex="b" />{' '}
              作为新根的平衡结构下。
            </p>
            <p className="leading-8">
              更进一步地，最外侧的 <code className="font-mono text-sm">T0</code> 始终挂在 <MathFormula tex="a" />{' '}
              的左孩子处，最右侧的 <code className="font-mono text-sm">T3</code> 始终挂在 <MathFormula tex="c" />{' '}
              的右孩子处，两者联接关系根本无需改动。因此{' '}
              <code className="font-mono text-sm bg-[var(--color-surface-2)] px-1.5 py-0.5 rounded">
                connect342(a, T1, b, T2, c)
              </code>{' '}
              只需传入 3 个节点与中间 2 棵子树，配合 2 比特拐向编码{' '}
              <MathFormula tex="(\text{TurnP} \ll 1) \mid \text{TurnV}" />
              ，即可用统一、无特判的代码一次性完成所有旋转。
            </p>
          </div>
          <div className="rounded-xl border border-line bg-surface-2 p-4 space-y-2">
            <div className="font-semibold text-ink">删除后两个孩子等高时，选择同侧孩子的理由</div>
            <p className="text-sm sm:text-base leading-7 text-[var(--color-ink-2)]">
              删除操作中可能出现较高孩子 <code className="font-mono text-xs">p</code> 的左右子树恰好等高（
              <MathFormula tex="\text{BalFac}(p) = 0" />
              ）。此时若按同侧方向选取 <code className="font-mono text-xs">v</code> 做<strong>单旋</strong>（LL 或
              RR），重构后新根 <code className="font-mono text-xs">b</code> 的高度与删除前保持一致（且{' '}
              <MathFormula tex="\text{BalFac}(b) = \pm 1 \ne 0" />
              ），失衡传播立即终止；反之，若选异侧孩子做双旋，不仅多绕弯路，还会导致重构后的子树高度比删除前下降
              1，人为引发不必要的向上级联传播！
            </p>
          </div>
        </div>
      </details>
    </div>
  )
}
