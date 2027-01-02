import { useState } from 'react'
import { GitBranch, ShieldCheck } from 'lucide-react'
import { MathFormula } from '../../../../ui/MathFormula'
import { RepairStates } from './RepairStates'
type ProofTab = 'fsm' | 'height'
export type FsmCase = 'RR-1' | 'RR-2' | 'BB-1' | 'BB-2R' | 'BB-2B' | 'BB-3'
const FSM_DETAILS: Record<
  FsmCase,
  {
    title: string
    condition: string
    rotations: string
    recolors: string
    next: string
    b24Meaning: string
  }
> = {
  'RR-1': {
    title: 'RR-1（插入 · 黑叔父）',
    condition: '父 p 为红，叔父 u 为黑（含 nullptr）',
    rotations: '1～2 次（3+4 重构）',
    recolors: '2 次',
    next: '立即终止',
    b24Meaning: '同一 3 键超级节点内部居中键非黑，调整局部顺序并让居中键转黑即可',
  },
  'RR-2': {
    title: 'RR-2（插入 · 红叔父）',
    condition: '父 p 为红，叔父 u 为红',
    rotations: '0 次',
    recolors: '3 次',
    next: 'x 上移两层至 g，可能再次双红或抵达树根染黑',
    b24Meaning: '4 键超级节点发生上溢分裂：p 与 u 独立成两个黑节点，g 上交并转红',
  },
  'BB-1': {
    title: 'BB-1（删除 · 黑兄有红子）',
    condition: '兄弟 s 为黑，且 s 至少有一个红孩子 t',
    rotations: '1～2 次（3+4 重构）',
    recolors: '2～3 次',
    next: '立即终止',
    b24Meaning: '等价于 B-树向富裕兄弟借一个关键码，局部旋转即可恢复平衡',
  },
  'BB-2R': {
    title: 'BB-2R（删除 · 黑兄无红子，红父）',
    condition: '兄弟 s 为黑且无红孩子，父 p 为红',
    rotations: '0 次',
    recolors: '2 次',
    next: '立即终止',
    b24Meaning: '下溢节点与兄弟合并；父 p 为红说明其所在超级节点仍有黑键留守，不会级联下溢',
  },
  'BB-2B': {
    title: 'BB-2B（删除 · 黑兄无红子，黑父）',
    condition: '兄弟 s 为黑且无红孩子，父 p 为黑',
    rotations: '0 次',
    recolors: '1 次（s 转红）',
    next: '双黑缺陷上移一层至 p，继续循环直至根或遇到其他分支',
    b24Meaning: '合并后单键黑父 p 也变空下溢，将合并需求继续向上一层传递',
  },
  'BB-3': {
    title: 'BB-3（删除 · 红兄）',
    condition: '兄弟 s 为红（其两子必为黑，父 p 必为黑）',
    rotations: '1 次单旋',
    recolors: '2 次（s 黑、p 红）',
    next: '下一轮必定进入 BB-1 或 BB-2R 并在常数步内终止',
    b24Meaning: '同一 2 键超级节点内交换黑红角色，让双黑节点直面黑兄与红父',
  },
}
export default function Experiment() {
  const [proofTab, setProofTab] = useState<ProofTab>('fsm')
  const [selectedFsm, setSelectedFsm] = useState<FsmCase>('BB-3')
  const [blackH, setBlackH] = useState(4)
  const minNodesForBH = Math.pow(2, blackH) - 1
  const maxNodesPath = 2 * blackH
  const maxEdgesHeight = 2 * blackH - 1
  const logBound = 2 * Math.log2(minNodesForBH + 1)
  return (
    <div className="proof">
      <div className="rounded-xl border border-[var(--color-line)] bg-white p-6 space-y-6">
        <div className="flex flex-wrap gap-2 border-b border-[var(--color-line)] pb-3.5">
          {(
            [
              { id: 'fsm', label: '证明 1 · O(1) 旋转有限状态机与持久化对照', icon: GitBranch },
              { id: 'height', label: '证明 2 · h < 2 log₂(n+1) 高度上界实验室', icon: ShieldCheck },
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
        {proofTab === 'fsm' && (
          <div className="space-y-5">
            <p className="text-sm sm:text-base leading-8 text-[var(--color-ink-2)]">
              观察下方插入与删除两张有限状态机：凡是包含<strong>循环自环（虚线蓝框）</strong>、可能执行{' '}
              <MathFormula tex="O(\log n)" /> 次的状态——即插入的 <strong>RR-2</strong> 与删除的{' '}
              <strong>BB-2B</strong>——其旋转次数都严格为 <strong>0</strong>；而实线蓝框（
              <strong>RR-1 / BB-1 / BB-2R</strong>）执行后立刻终止，<strong>BB-3</strong> 执行 1 次单旋后必定转入{' '}
              <strong>BB-1 或 BB-2R</strong>。点击任意状态查看详细转移与 B-树对应含义。
            </p>
            <RepairStates setSelectedFsm={setSelectedFsm} selectedFsm={selectedFsm} />
            <div className="rounded-xl border border-line bg-surface-2 p-4 text-sm sm:text-base leading-8 space-y-1.5">
              <div className="font-semibold text-ink">{FSM_DETAILS[selectedFsm].title}</div>
              <div className="text-[var(--color-ink-2)]">
                <strong>触发条件：</strong>
                {FSM_DETAILS[selectedFsm].condition}　｜　
                <strong>旋转：</strong>
                {FSM_DETAILS[selectedFsm].rotations}　｜　
                <strong>染色：</strong>
                {FSM_DETAILS[selectedFsm].recolors}
              </div>
              <div className="text-[var(--color-ink-2)]">
                <strong>后续走向：</strong>
                {FSM_DETAILS[selectedFsm].next}
              </div>
              <div className="text-[var(--color-ink-2)]">
                <strong>(2,4) B-树视角：</strong>
                {FSM_DETAILS[selectedFsm].b24Meaning}
              </div>
            </div>
            <div className="overflow-x-auto rounded-xl border border-[var(--color-line)]">
              <table className="w-full text-left text-sm sm:text-base leading-7 border-collapse">
                <thead className="bg-[var(--color-surface-2)] text-[var(--color-ink-2)]">
                  <tr>
                    <th className="px-4 py-2.5 font-semibold">数据结构</th>
                    <th className="px-4 py-2.5 font-semibold">插入旋转次数</th>
                    <th className="px-4 py-2.5 font-semibold">删除旋转次数</th>
                    <th className="px-4 py-2.5 font-semibold">持久化版本拓扑增量</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--color-line)]">
                  <tr className="bg-surface-2 font-medium">
                    <td className="px-4 py-2.5 text-ink font-semibold">红黑树（Red-Black）</td>
                    <td className="px-4 py-2.5 font-mono">O(1)（至多 2 次）</td>
                    <td className="px-4 py-2.5 font-mono">O(1)（至多 3 次）</td>
                    <td className="px-4 py-2.5 text-ink">O(1) 旋转，适合多版本持久化与细粒度加锁</td>
                  </tr>
                  <tr>
                    <td className="px-4 py-2.5 text-[var(--color-ink)]">AVL 树</td>
                    <td className="px-4 py-2.5 font-mono">O(1)（至多 2 次）</td>
                    <td className="px-4 py-2.5 font-mono text-ink">Ω(log n)</td>
                    <td className="px-4 py-2.5 text-[var(--color-ink-2)]">删除可能沿路径连锁重构</td>
                  </tr>
                  <tr>
                    <td className="px-4 py-2.5 text-[var(--color-ink)]">伸展树（Splay）</td>
                    <td className="px-4 py-2.5 font-mono">均摊 O(log n)</td>
                    <td className="px-4 py-2.5 font-mono">均摊 O(log n)</td>
                    <td className="px-4 py-2.5 text-[var(--color-ink-2)]">连查找都会改写拓扑，不宜持久化</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        )}
        {proofTab === 'height' && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm sm:text-base leading-8 text-[var(--color-ink-2)]">
                设红黑树的黑高度为 <MathFormula tex="b" />
                （即从树根到任一外部节点 <code className="font-mono text-sm">nullptr</code> 沿途恰含{' '}
                <MathFormula tex="b" /> 个黑色内部节点）。拖动滑块调整 <MathFormula tex="b" />
                ，对比同一棵树中最短的全黑路径与最长的黑红交替路径。
              </p>
              <span className="font-mono text-sm font-bold text-ink bg-surface-2 border border-line px-3 py-1 rounded-full">
                黑高度 b = {blackH}
              </span>
            </div>
            <input
              type="range"
              min={2}
              max={6}
              step={1}
              value={blackH}
              onChange={(e) => setBlackH(Number(e.target.value))}
              className="w-full h-2 accent-[var(--color-ink)] cursor-pointer"
              aria-label="黑高度 b"
            />
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="rounded-xl border border-[var(--color-line)] bg-[var(--color-surface-2)] p-4 space-y-3">
                <div className="text-sm font-semibold text-[var(--color-ink)]">
                  最短路径（全黑路径：恰含 b = {blackH} 个黑节点）
                </div>
                <div className="flex flex-wrap items-center gap-2 py-2">
                  {Array.from({ length: blackH }, (_, i) => (
                    <div key={i} className="inline-flex items-center gap-1.5">
                      <span className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-ink text-white font-mono text-xs font-bold">
                        B{i + 1}
                      </span>
                      <span className="text-ink-3 font-mono">→</span>
                    </div>
                  ))}
                  <span className="inline-flex h-8 px-2 items-center justify-center rounded border border-dashed border-line bg-surface-2 font-mono text-xs text-ink-2">
                    null
                  </span>
                </div>
                <p className="text-sm text-[var(--color-ink-2)] leading-7">
                  即使整棵树完全不含红节点，所有分支深度也至少为 <MathFormula tex="b" />
                  ，故内部节点总数至少构成一棵满黑骨架：
                  <MathFormula tex={`n \\ge 2^{${blackH}} - 1 = ${minNodesForBH}`} />
                  ，因此 <MathFormula tex="b \le \log_2(n + 1)" />。
                </p>
              </div>
              <div className="rounded-xl border border-[var(--color-line)] bg-[var(--color-surface-2)] p-4 space-y-3">
                <div className="text-sm font-semibold text-[var(--color-ink)]">
                  最长路径（黑红交替：至多 2b = {maxNodesPath} 个内部节点）
                </div>
                <div className="flex flex-wrap items-center gap-1.5 py-2">
                  {Array.from({ length: blackH }, (_, i) => (
                    <div key={i} className="inline-flex items-center gap-1">
                      <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-ink text-white font-mono text-xs font-bold">
                        B
                      </span>
                      <span className="text-ink-3 font-mono text-xs">→</span>
                      <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-ink text-white font-mono text-xs font-bold">
                        R
                      </span>
                      <span className="text-ink-3 font-mono text-xs">→</span>
                    </div>
                  ))}
                  <span className="inline-flex h-7 px-2 items-center justify-center rounded border border-dashed border-line bg-surface-2 font-mono text-xs text-ink-2">
                    null
                  </span>
                </div>
                <p className="text-sm text-[var(--color-ink-2)] leading-7">
                  因为树根必为黑色且任意两个红节点不能相邻，在 <MathFormula tex="b" />{' '}
                  个黑节点之间及末尾至多插空放入 <MathFormula tex="b" />{' '}
                  个红节点（若存在红节点，总节点数必然严格大于 <MathFormula tex="2^b - 1" />
                  ）。
                </p>
              </div>
            </div>
            <div className="rounded-xl border border-line bg-surface-2 p-5 text-sm sm:text-base leading-8 text-[var(--color-ink-2)] space-y-2">
              <div className="font-semibold text-ink">
                严格高度上界推导（当前 b = {blackH}，最小节点数 n = {minNodesForBH}）
              </div>
              <MathFormula display tex="h \;\le\; 2b - 1 \;<\; 2b \;\le\; 2\log_2(n + 1)" />
              <p>
                代入当前数值：最长路径边高 <MathFormula tex={`h_{\\max} = ${maxEdgesHeight}`} />
                ，而对数上界 <MathFormula tex={`2\\log_2(${minNodesForBH} + 1) = ${logBound.toFixed(2)}`} />
                。即使按节点层数计算（含末尾红叶达 <MathFormula tex="2b" /> 层），只要树中至少有一个红节点就有{' '}
                <MathFormula tex="n \ge 2^b" />
                ，依然严格满足 <MathFormula tex="2b \le 2\log_2 n < 2\log_2(n + 1)" />
                。因此红黑树始终保持 <MathFormula tex="O(\log n)" /> 的对数高度。
              </p>
            </div>
          </div>
        )}
      </div>
      <details className="derivation">
        <summary>展开原理与推导</summary>
        <div className="space-y-6 leading-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="rounded-xl border border-line bg-surface-2 p-4 space-y-2">
              <div className="text-sm font-bold text-ink">从 (2,4) 树理解六种修复过程</div>
              <p className="text-sm leading-7 text-[var(--color-ink-2)]">
                将每个红节点提升与黑父等高后，插入 <strong>RR-1</strong> 是 3 键超级节点内重排居中黑键，
                <strong>RR-2</strong> 是 4 键超级节点上溢分裂；删除 <strong>BB-1</strong> 是向富裕兄弟借键，
                <strong>BB-2R / BB-2B</strong> 是与兄弟合并，<strong>BB-3</strong>{' '}
                则是在同一超级节点内交换黑红角色以便转化。
              </p>
            </div>
            <div className="rounded-xl border border-line bg-surface-2 p-4 space-y-2">
              <div className="text-sm font-bold text-ink-2">用空链接标出缺少一层黑色的位置</div>
              <p className="text-sm leading-7 text-[var(--color-ink-2)]">
                删除单分支黑叶节点后，接替其位置的往往是外部空节点 <code className="font-mono">nullptr</code>
                。它本身已是黑色，加上被删节点留下的黑高度缺口
                1，等价于这个虚拟空节点背负了一层“额外黑色”（记作双黑 <code className="font-mono">r</code>
                ），必须通过兄弟 <code className="font-mono">s</code> 与父节点 <code className="font-mono">p</code>{' '}
                消解。
              </p>
            </div>
            <div className="rounded-xl border border-line bg-surface-2 p-4 space-y-2">
              <div className="text-sm font-bold text-ink">沿路径染色与局部旋转的次数分别计算</div>
              <p className="text-sm leading-7 text-[var(--color-ink-2)]">
                唯一可能沿树根向上循环 <MathFormula tex="O(\log n)" /> 轮的两个分支——插入的 <strong>RR-2</strong>{' '}
                与删除的 <strong>BB-2B</strong>——都<strong>执行 0 次旋转</strong>
                ，只改颜色位。一旦触发旋转（RR-1、BB-1 或 BB-3→BB-1/2R），修复便会在常数步内彻底终止。
              </p>
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-4">
              <h3 className="text-lg font-semibold text-[var(--color-ink)]">将红节点与黑色父节点合到同一层</h3>
              <p className="leading-8">
                红黑树的四条定义（根黑、外部节点黑、红子必黑、黑高度一致）如果孤立背诵容易显得琐碎。但只要将每个红节点向上提升到与黑色父节点同一水平线，所有黑色节点与其直系红孩子恰好组成
                4 阶 B-树的四类合法节点：<code className="font-mono text-sm">[B]</code>、
                <code className="font-mono text-sm">[R B]</code>、<code className="font-mono text-sm">[B R]</code>{' '}
                与 <code className="font-mono text-sm">[R B R]</code>。
              </p>
              <p className="leading-8">
                在这个等价视图中，“所有外部节点黑深度一致”就是 B-树“所有外部节点等深”；每个 (2,4)
                超级节点恰好包含唯一一个黑色关键码作为骨架，红节点则充当附着其左右的弹性缓冲键。
              </p>
            </div>
            <div className="space-y-4">
              <h3 className="text-lg font-semibold text-[var(--color-ink)]">更新一棵树时，旋转和染色带来的改动</h3>
              <p className="leading-8">
                AVL 树在插入时至多修复一处失衡。删除后，子树高度可能逐层下降，沿途多个祖先都可能需要旋转。
              </p>
              <p className="leading-8">
                在本节的红黑树实现中，一次插入最多旋转两次，一次删除最多旋转三次。旋转会改变节点之间的链接，染色只改变颜色。若要保存多个历史版本，或让多个线程共同更新一棵树，估算代价时还要分别考虑复制节点和同步访问的开销。
              </p>
            </div>
          </div>
        </div>
      </details>
    </div>
  )
}
