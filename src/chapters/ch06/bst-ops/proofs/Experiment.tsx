import { elbow } from '../../../../viz/layout/elbow'
import { useMemo, useState } from 'react'
import { MathFormula } from '../../../../ui/MathFormula'
import { HeightChart } from './HeightChart'
interface MiniShapeSpec {
  id: string
  label: string
  height: number
  perms: string[]
  nodes: { key: number; x: number; y: number }[]
  edges: [number, number][]
}
const N3_CATALAN_SHAPES: MiniShapeSpec[] = [
  {
    id: 'rr',
    label: '右斜链',
    height: 2,
    perms: ['1, 2, 3'],
    nodes: [
      { key: 1, x: 28, y: 24 },
      { key: 2, x: 67, y: 57 },
      { key: 3, x: 96, y: 90 },
    ],
    edges: [
      [0, 1],
      [1, 2],
    ],
  },
  {
    id: 'rl',
    label: '右左折链',
    height: 2,
    perms: ['1, 3, 2'],
    nodes: [
      { key: 1, x: 30, y: 24 },
      { key: 3, x: 92, y: 57 },
      { key: 2, x: 56, y: 90 },
    ],
    edges: [
      [0, 1],
      [1, 2],
    ],
  },
  {
    id: 'bal',
    label: '理想平衡',
    height: 1,
    perms: ['2, 1, 3', '2, 3, 1'],
    nodes: [
      { key: 2, x: 62, y: 28 },
      { key: 1, x: 28, y: 78 },
      { key: 3, x: 96, y: 78 },
    ],
    edges: [
      [0, 1],
      [0, 2],
    ],
  },
  {
    id: 'lr',
    label: '左右折链',
    height: 2,
    perms: ['3, 1, 2'],
    nodes: [
      { key: 3, x: 94, y: 24 },
      { key: 1, x: 32, y: 57 },
      { key: 2, x: 68, y: 90 },
    ],
    edges: [
      [0, 1],
      [1, 2],
    ],
  },
  {
    id: 'll',
    label: '左斜链',
    height: 2,
    perms: ['3, 2, 1'],
    nodes: [
      { key: 3, x: 96, y: 24 },
      { key: 2, x: 57, y: 57 },
      { key: 1, x: 28, y: 90 },
    ],
    edges: [
      [0, 1],
      [1, 2],
    ],
  },
]
export default function Experiment() {
  const [labN, setLabN] = useState<number>(64)
  const chartData = useMemo(() => {
    const maxN = 256
    const maxH = 60
    const W = 660
    const H = 295
    const padL = 60
    const padR = 26
    const padT = 34
    const padB = 46
    const plotW = W - padL - padR
    const plotH = H - padT - padB
    const xOf = (n: number) => padL + ((n - 2) / (maxN - 2)) * plotW
    const yOf = (h: number) => padT + plotH - (Math.min(h, maxH) / maxH) * plotH
    const sampleNs: number[] = []
    for (let n = 2; n <= maxN; n += 2) sampleNs.push(n)
    const pathOf = (fn: (n: number) => number, stopAtMax = false) => {
      const pts: string[] = []
      for (const n of sampleNs) {
        const val = fn(n)
        if (stopAtMax && val > maxH + 2) break
        pts.push(`${pts.length === 0 ? 'M' : 'L'} ${xOf(n).toFixed(1)} ${yOf(val).toFixed(1)}`)
      }
      return pts.join(' ')
    }
    const worstFn = (n: number) => n - 1
    const catalanFn = (n: number) => Math.max(0, 2 * Math.sqrt(n) - 2)
    const randPermFn = (n: number) => Math.max(0, 2.07 * Math.log2(n) - 1.2)
    const idealFn = (n: number) => Math.floor(Math.log2(n))
    return {
      W,
      H,
      padL,
      padR,
      padT,
      padB,
      plotW,
      plotH,
      maxH,
      xOf,
      yOf,
      worstPath: pathOf(worstFn, true),
      catalanPath: pathOf(catalanFn),
      randPermPath: pathOf(randPermFn),
      idealPath: pathOf(idealFn),
      probe: {
        x: xOf(labN),
        worst: worstFn(labN),
        catalan: catalanFn(labN),
        randPerm: randPermFn(labN),
        ideal: idealFn(labN),
      },
    }
  }, [labN])
  return (
    <div className="proof">
      <div className="space-y-5">
        <div className="rounded-xl border border-[var(--color-line)] bg-white p-6 space-y-5">
          <div className="space-y-2">
            <h3 className="text-lg font-semibold text-[var(--color-ink)]">两种随机模型下的平均树高</h3>
            <p className="text-sm sm:text-base leading-8 text-[var(--color-ink-2)]">
              以 <MathFormula tex="n = 3" />
              （关键码 1, 2, 3）为例，满足 BST 顺序性的不同二叉树形态共有 Catalan 数{' '}
              <MathFormula tex="S(3) = \frac{6!}{4!\,3!} = 5" /> 种，但 3 个元素的插入排列共有{' '}
              <MathFormula tex="3! = 6" /> 种。观察下方 5 棵形态树对应的排列数量：
            </p>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            {N3_CATALAN_SHAPES.map((shape) => {
              const isBalanced = shape.height === 1
              return (
                <div
                  key={shape.id}
                  className={`rounded-xl border p-3 flex flex-col items-center gap-2 ${
                    isBalanced
                      ? 'border-line bg-surface-2 '
                      : 'border-[var(--color-line)] bg-[var(--color-surface-2)]'
                  }`}
                >
                  <svg width="124" height="114" viewBox="0 0 124 114" className="overflow-visible">
                    {shape.edges.map(([u, v]) => {
                      const a = shape.nodes[u]
                      const b = shape.nodes[v]
                      return (
                        <path
                          key={`${u}-${v}`}
                          data-tree-edge=""
                          d={elbow(a.x, a.y, b.x, b.y, 0, 4)}
                          fill="none"
                          stroke={isBalanced ? 'var(--viz-a-solid)' : 'var(--color-ink-4)'}
                          strokeWidth={2.2}
                        />
                      )
                    })}
                    {shape.nodes.map((nd) => (
                      <g key={nd.key}>
                        <circle
                          cx={nd.x}
                          cy={nd.y}
                          r={16}
                          fill={isBalanced ? 'var(--viz-a-solid)' : 'var(--color-surface)'}
                          stroke={isBalanced ? 'var(--viz-a-text)' : 'var(--viz-a-text)'}
                          strokeWidth={2}
                        />
                        <text
                          x={nd.x}
                          y={nd.y + 5}
                          textAnchor="middle"
                          fontSize="14.5"
                          fontWeight="700"
                          fill={isBalanced ? 'var(--color-surface)' : 'var(--color-ink)'}
                        >
                          {nd.key}
                        </text>
                      </g>
                    ))}
                  </svg>
                  <div className="text-center space-y-1">
                    <div className="text-xs font-semibold text-[var(--color-ink)]">
                      {shape.label}（h = {shape.height}）
                    </div>
                    <div className="flex flex-wrap justify-center gap-1">
                      {shape.perms.map((p) => (
                        <span
                          key={p}
                          className="rounded bg-white border border-[var(--color-line)] px-1.5 py-0.5 font-mono text-xs text-[var(--color-ink-2)]"
                        >
                          {p}
                        </span>
                      ))}
                    </div>
                    <div className="pt-1 font-mono text-xs leading-5">
                      <div className={isBalanced ? 'text-ink font-bold' : 'text-[var(--color-ink-2)]'}>
                        随机生成：{shape.perms.length}/6
                      </div>
                      <div className="text-ink">随机组成：1/5</div>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm sm:text-base leading-7">
            <div className="rounded-xl border border-line bg-surface-2 p-4 space-y-2">
              <div className="font-semibold text-ink">
                口径一：随机生成（
                <MathFormula tex="n!" /> 种插入排列等概率）
              </div>
              <p className="text-[var(--color-ink-2)] leading-7">
                较平衡的树对应多种合法插入顺序（例如 <MathFormula tex="n=3" /> 时平衡形态由{' '}
                <code className="font-mono">2,1,3</code> 和 <code className="font-mono">2,3,1</code>{' '}
                共同生成，权重为 <MathFormula tex="2/6" />
                ，是每条斜链 <MathFormula tex="1/6" /> 的两倍）。越矮的树在排列空间中占比越大，因此期望树高仅为{' '}
                <MathFormula tex="\Theta(\log n)" />。
              </p>
            </div>
            <div className="rounded-xl border border-line bg-surface-2 p-4 space-y-2">
              <div className="font-semibold text-ink">口径二：随机组成（Catalan 拓扑等概率）</div>
              <p className="text-[var(--color-ink-2)] leading-7">
                由 <MathFormula tex="n" /> 个互异关键码组成的合法 BST 共有{' '}
                <MathFormula tex="S(n) = \frac{(2n)!}{(n+1)!\,n!}" /> 棵（
                <MathFormula tex="n=3" /> 时 <MathFormula tex="S(3)=5" />，
                <MathFormula tex="n=6" /> 时 <MathFormula tex="S(6)=132" />
                ）。若令每种形态概率相等，则大量细长形态拉高了平均值，期望树高达{' '}
                <MathFormula tex="\Theta(\sqrt{n})" />。
              </p>
            </div>
          </div>
        </div>
        <HeightChart labN={labN} setLabN={setLabN} chartData={chartData} />
      </div>
      <details className="derivation">
        <summary>展开原理与推导</summary>
        <div className="space-y-5 leading-8">
          <p className="leading-8">
            有序向量支持 <MathFormula tex="O(\log n)" /> 二分查找，但插入和删除需要成片搬移元素；无序列表支持{' '}
            <MathFormula tex="O(1)" />{' '}
            动态修改，却只能顺序查找。二叉搜索树（BST）采用“循关键码访问”的方式，把有序序列折叠成一棵二叉树：对任意节点{' '}
            <MathFormula tex="v" />
            ，其左子树中所有节点都不大于 <MathFormula tex="v" />
            ，右子树中所有节点都不小于 <MathFormula tex="v" />
            。这一性质等价于：<strong>整棵树的中序遍历序列必然单调非降</strong>。
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="rounded-xl border border-line bg-surface-2 p-4 space-y-2">
              <div className="font-semibold text-ink">易错点一：局部有序 ≠ 全局有序</div>
              <p className="text-sm sm:text-base leading-7 text-[var(--color-ink-2)]">
                仅满足“左孩子 &lt; 父亲 &lt; 右孩子”并不能保证整棵树是
                BST。每经过一位祖先向左下沉，合法上界都会进一步收紧；每向右下沉，合法下界也会同步抬高。只有当每个节点都落在所有祖先共同限定的开区间{' '}
                <MathFormula tex="(\min, \max)" /> 内时，全局顺序性才成立。
              </p>
            </div>
            <div className="rounded-xl border border-line bg-surface-2 p-4 space-y-2">
              <div className="font-semibold text-ink">删除有两个孩子的节点时，用后继把问题简化</div>
              <p className="text-sm sm:text-base leading-7 text-[var(--color-ink-2)]">
                当待删节点 <code className="font-mono text-xs bg-white px-1 py-0.5 rounded">_x</code>{' '}
                同时拥有左右孩子时，算法沿右子树一路向左到底找到直接后继{' '}
                <code className="font-mono text-xs bg-white px-1 py-0.5 rounded">s = eov(_x-&gt;rc)</code>
                。正因为 <code className="font-mono text-xs">s</code> 是右子树中最左侧的节点，
                <strong>
                  <code className="font-mono text-xs">s</code> 必然没有左孩子
                </strong>
                （至多只有一个右孩子），因此交换键值后将删除焦点移交给 <code className="font-mono text-xs">s</code>
                ，即可无损化归为单分支（或叶节点）删除。
              </p>
            </div>
          </div>
          <div className="space-y-3">
            <h3 className="text-lg font-semibold text-[var(--color-ink)]">三个核心接口如何共享记忆指针</h3>
            <p className="leading-8">
              在 BST 的实现中，算法借助三个内部记忆指针{' '}
              <code className="font-mono text-sm bg-[var(--color-surface-2)] px-1.5 py-0.5 rounded">_x</code>、
              <code className="font-mono text-sm bg-[var(--color-surface-2)] px-1.5 py-0.5 rounded">_p</code> 与{' '}
              <code className="font-mono text-sm bg-[var(--color-surface-2)] px-1.5 py-0.5 rounded">_r</code>{' '}
              将查找、插入与删除衔接成统一流程：
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm sm:text-base leading-7 border-collapse">
              <thead>
                <tr className="border-b border-[var(--color-line)] text-[var(--color-ink-3)]">
                  <th className="py-2.5 pr-4 font-semibold whitespace-nowrap">操作</th>
                  <th className="py-2.5 pr-4 font-semibold whitespace-nowrap">核心策略</th>
                  <th className="py-2.5 font-semibold">指针分工与时间开销</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--color-line)]">
                <tr>
                  <td className="py-3 pr-4 font-mono font-semibold text-ink whitespace-nowrap">search(e)</td>
                  <td className="py-3 pr-4">减而治之</td>
                  <td className="py-3">
                    从树根出发，每步将目标与当前节点比较一次，转向左子树或右子树。循环结束时，
                    <code className="font-mono">_x</code> 指向命中节点（失败时为{' '}
                    <code className="font-mono">nullptr</code>），
                    <code className="font-mono">_p</code> 紧随其后停在父亲位置，耗时 <MathFormula tex="O(h)" />。
                  </td>
                </tr>
                <tr>
                  <td className="py-3 pr-4 font-mono font-semibold text-ink whitespace-nowrap">insert(e)</td>
                  <td className="py-3 pr-4">叶端挂接</td>
                  <td className="py-3">
                    先调用 <code className="font-mono">search(e)</code>
                    。若未命中，直接在空位创建新叶节点 <code className="font-mono">_x</code>，挂作{' '}
                    <code className="font-mono">_p</code> 的左或右孩子，再沿{' '}
                    <code className="font-mono">_p-&gt;updateHeightAbove()</code> 逐层更新祖先高度。
                  </td>
                </tr>
                <tr>
                  <td className="py-3 pr-4 font-mono font-semibold text-ink whitespace-nowrap">remove(e)</td>
                  <td className="py-3 pr-4">子承父业 + 李代桃僵</td>
                  <td className="py-3">
                    若 <code className="font-mono">_x</code> 最多只有一个孩子，令该孩子{' '}
                    <code className="font-mono">_r</code> 直接接替 <code className="font-mono">_x</code>
                    （叶节点视为 <code className="font-mono">_r = nullptr</code>
                    ）。若左右孩子均存在，则用 <code className="font-mono">eov(_x-&gt;rc)</code>{' '}
                    找到右子树最左侧的直接后继 <code className="font-mono">s</code>
                    ，交换两者关键码后把删除焦点转移给 <code className="font-mono">s</code>，因为{' '}
                    <code className="font-mono">s</code> 必然没有左孩子，问题随即退化为单分支情形。
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </details>
    </div>
  )
}
