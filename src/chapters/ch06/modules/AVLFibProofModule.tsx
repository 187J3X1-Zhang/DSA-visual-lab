import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  MousePointerClick,
  RotateCcw,
  Sigma,
  TrendingUp,
  Layers,
} from 'lucide-react';
import { AlgorithmPageShell } from '../../../components/common/AlgorithmPageShell';
import { PlaybackBar } from '../../../components/common/PlaybackBar';
import { MathFormula } from '../../../components/common/MathFormula';
import { computeTreeLayout, trimSegment } from '../algorithms/treeLayout';
import {
  FIB_TABLE_14,
  LOG_PHI_2,
  buildFibAvlBundle,
  maxAvlHeightForNodes,
  runFibDeleteProbe,
  verifyAllFibDeletions,
  type FibDeleteProbeResult,
} from '../algorithms/avlFibTrace';
import { getAvlTreeHeight } from '../algorithms/avlRebalanceTrace';
import { SvgBottomBadge, SvgPointerArrow } from '../components/TreeSvgPrimitives';

const DERIVATION_STEPS = [
  {
    step: 1,
    title: '构造最瘦 AVL 树的递推式',
    tex: 'S(0) = 1,\\quad S(1) = 2,\\quad S(h) = 1 + S(h-1) + S(h-2)',
    explanation:
      '借助对偶视角（“固定点数求最大树高”等价于“固定树高求最少点数”），我们考察高度为 h 时节点数最少的极瘦 AVL 树，记其规模为 S(h)。为了让节点尽可能少，根节点两棵子树的高度差应取允许的极限值 1，即一侧高度为 h − 1、另一侧高度为 h − 2，并且两棵子树自身也必须分别取最少节点数 S(h − 1) 与 S(h − 2)。',
  },
  {
    step: 2,
    title: '两边同加 1（外部空链数），消去常数项',
    tex: 'S(h) + 1 = \\bigl[S(h-1) + 1\\bigr] + \\bigl[S(h-2) + 1\\bigr]',
    explanation:
      '为什么要两边同时加 1？这并非凭空凑项，而是有清晰的树结构直觉：任何含 k 个内部节点的二叉树，恰好拥有 k + 1 条外部空指针（外部叶节点）。整棵树的外部空指针数直接等于左右子树的外部空指针数之和，不会多出根节点的 +1！因此令 T(h) = S(h) + 1，递推式立刻化为标准的齐次 Fibonacci 关系 T(h) = T(h − 1) + T(h − 2)。',
  },
  {
    step: 3,
    title: '对齐 Fibonacci 数列初值',
    tex: 'S(0)+1 = 2 = \\operatorname{fib}(3),\\quad S(1)+1 = 3 = \\operatorname{fib}(4) \\implies S(h) + 1 = \\operatorname{fib}(h + 3)',
    explanation:
      '按照约定 fib(0) = 0, fib(1) = 1, fib(2) = 1, fib(3) = 2, fib(4) = 3，可以逐项对照得出 S(h) + 1 恰好等于向后平移 3 项的 Fibonacci 数 fib(h + 3)，即 S(h) = fib(h + 3) − 1。',
  },
  {
    step: 4,
    title: '借助黄金比例给出指数级下界',
    tex: '\\operatorname{fib}(k) = \\frac{\\phi^k - \\hat{\\phi}^k}{\\sqrt{5}},\\quad \\phi = \\frac{1+\\sqrt{5}}{2} \\approx 1.618 \\implies n \\ge S(h) = \\Omega(\\phi^h)',
    explanation:
      '由 Fibonacci 数列的通项公式（Binet 公式），当 k 增大时共轭项迅速衰减趋于 0，因此高度为 h 的任意 AVL 树，其节点总数 n 必定不小于 S(h)，随高度 h 呈以黄金比例 φ 为底的指数级增长。',
  },
  {
    step: 5,
    title: '两边取对数，反解树高上界',
    tex: 'h < \\log_\\phi 2 \\cdot \\log_2(n + 2) - 0.328 \\approx 1.4404\\,\\log_2 n = O(\\log n)',
    explanation:
      '对指数关系两边取对数并利用换底公式，可得 AVL 树的树高严格不超过约 1.44 log₂ n，仅比理想平衡下界 ⌊log₂ n⌋ 高出约 44% 的常系数。由此严格证明：只要维持局部 |BalFac| ≤ 1，就能在全局保证渐近平衡 O(log n)。',
  },
];

export function AVLFibProofModule() {
  const [fibH, setFibH] = useState<number>(4);
  const [probe, setProbe] = useState<FibDeleteProbeResult | null>(null);
  const [stepIndex, setStepIndex] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [speedMs, setSpeedMs] = useState<number>(900);
  const [showAllCheck, setShowAllCheck] = useState<boolean>(false);

  // Proof Lab state
  const [activeDerivStep, setActiveDerivStep] = useState<number>(1);
  const [chartN, setChartN] = useState<number>(200);

  const bundle = useMemo(() => buildFibAvlBundle(fibH), [fibH]);
  const allChecks = useMemo(() => (fibH >= 1 ? verifyAllFibDeletions(fibH) : []), [fibH]);

  const handleHeightChange = (nextH: number) => {
    setIsPlaying(false);
    setFibH(nextH);
    setProbe(null);
    setStepIndex(0);
    setShowAllCheck(false);
  };

  const handleProbeNode = (nodeId: number) => {
    if (fibH < 1) return;
    setIsPlaying(false);
    const res = runFibDeleteProbe(fibH, nodeId);
    if (!res) return;
    setProbe(res);
    setStepIndex(0);
  };

  const probeSteps = probe?.steps ?? [];
  const safeProbeIdx = Math.min(stepIndex, Math.max(0, probeSteps.length - 1));
  const activeStep = probe ? probeSteps[safeProbeIdx] : null;

  const displayTree = activeStep ? activeStep.tree : bundle.tree;

  const layout = useMemo(() => {
    return computeTreeLayout(displayTree.rootId, displayTree.nodes, {
      padTop: 88,
      padBottom: 84,
      padX: 84,
      rowGap: 110,
      colGap: 68,
    });
  }, [displayTree]);

  // Bounding boxes for left fibAVL(h-1) and right fibAVL(h-2) subtrees when in static inspection mode
  const regionBoxes = useMemo(() => {
    if (activeStep || fibH < 1) return { left: null, right: null };
    const computeBox = (targetRole: 'left-sub' | 'right-sub') => {
      const pts = layout.nodes.filter((p) => bundle.roles[p.id] === targetRole);
      if (pts.length === 0) return null;
      const r = layout.nodeRadius;
      const minX = Math.min(...pts.map((p) => p.x)) - r - 24;
      const maxX = Math.max(...pts.map((p) => p.x)) + r + 24;
      const minY = Math.min(...pts.map((p) => p.y)) - r - 36;
      const maxY = Math.max(...pts.map((p) => p.y)) + r + 44;
      return { x: minX, y: minY, w: maxX - minX, h: maxY - minY };
    };
    return {
      left: computeBox('left-sub'),
      right: computeBox('right-sub'),
    };
  }, [activeStep, fibH, layout, bundle]);

  // Growth comparison chart over n in [1, 1000]
  const growthChart = useMemo(() => {
    const maxN = 1000;
    const maxY = 34;
    const W = 680;
    const H = 315;
    const padL = 62;
    const padR = 28;
    const padT = 36;
    const padB = 48;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;

    const xOf = (n: number) => padL + ((n - 1) / (maxN - 1)) * plotW;
    const yOf = (val: number) => padT + plotH - (Math.min(val, maxY) / maxY) * plotH;

    const sqrtPts: string[] = [];
    const upperPts: string[] = [];
    const idealPts: string[] = [];
    const stairPts: string[] = [];

    for (let n = 1; n <= maxN; n += 4) {
      sqrtPts.push(`${sqrtPts.length === 0 ? 'M' : 'L'} ${xOf(n).toFixed(1)} ${yOf(Math.sqrt(n)).toFixed(1)}`);
      upperPts.push(
        `${upperPts.length === 0 ? 'M' : 'L'} ${xOf(n).toFixed(1)} ${yOf(LOG_PHI_2 * Math.log2(n)).toFixed(1)}`,
      );
      idealPts.push(
        `${idealPts.length === 0 ? 'M' : 'L'} ${xOf(n).toFixed(1)} ${yOf(Math.floor(Math.log2(n))).toFixed(1)}`,
      );
    }

    let prevH = 0;
    stairPts.push(`M ${xOf(1).toFixed(1)} ${yOf(0).toFixed(1)}`);
    for (let n = 2; n <= maxN; n++) {
      const h = maxAvlHeightForNodes(n);
      if (h !== prevH) {
        stairPts.push(`L ${xOf(n).toFixed(1)} ${yOf(prevH).toFixed(1)}`);
        stairPts.push(`L ${xOf(n).toFixed(1)} ${yOf(h).toFixed(1)}`);
        prevH = h;
      }
    }
    stairPts.push(`L ${xOf(maxN).toFixed(1)} ${yOf(prevH).toFixed(1)}`);

    return {
      W,
      H,
      padL,
      padR,
      padT,
      padB,
      maxY,
      xOf,
      yOf,
      sqrtPath: sqrtPts.join(' '),
      upperPath: upperPts.join(' '),
      idealPath: idealPts.join(' '),
      stairPath: stairPts.join(' '),
      probe: {
        x: xOf(chartN),
        ideal: Math.floor(Math.log2(chartN)),
        fibMax: maxAvlHeightForNodes(chartN),
        upper144: LOG_PHI_2 * Math.log2(chartN),
        sqrtVal: Math.sqrt(chartN),
      },
    };
  }, [chartN]);

  const currentS = FIB_TABLE_14[fibH]?.minNodes ?? 1;
  const leftS = fibH >= 1 ? FIB_TABLE_14[fibH - 1].minNodes : 0;
  const rightS = fibH >= 2 ? FIB_TABLE_14[fibH - 2].minNodes : 0;

  return (
    <AlgorithmPageShell
      sectionCode="06-D1"
      title="AVL 树高 O(log n) 与 Fibonacci 树证明"
      subtitle="最少节点构造 fibAVL(h) · 删点必降高实验 · 1.44 log₂ n 树高上界推导"
      coreIdea="为什么只需约束每个节点的左右子树高度差不超过 1，整棵 AVL 树的高度就一定被压在 O(log n) 以内？思路是从反面切入：固定高度 h，构造节点数最少的极瘦 AVL 树 fibAVL(h)。由于每个内部节点都在平衡边缘取极值，它的节点数满足 S(h) = 1 + S(h − 1) + S(h − 2)，与 Fibonacci 数列同步呈指数增长，从而将任意 n 节点 AVL 树的高度封锁在约 1.44 log₂ n 之下。"
      complexityMetrics={[
        { label: '最少节点递推', formula: 'S(h) = \\operatorname{fib}(h+3) - 1', note: '高度每加 1，最少节点数约乘黄金比例 φ', tone: 'neutral' },
        { label: 'AVL 树高严格上界', formula: '< 1.44\\log_2 n', note: '常数系数 1 / log₂ φ ≈ 1.4404', tone: 'good' },
        { label: '理想平衡下界', formula: '\\lfloor \\log_2 n \\rfloor', note: 'AVL 最坏只比理想完全树高约 44%', tone: 'good' },
        { label: '最小性特征', formula: '\\text{BalFac} \\in \\{+1,-1\\}', note: '所有内部节点都在失衡边缘，删任一点高度必降', tone: 'warn' },
      ]}
      visualization={
        <div className="space-y-5">
          {/* Height selector + decomposition bar */}
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[var(--border-soft)] bg-[var(--surface-subtle)]/70 px-4 py-3.5">
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-sm font-semibold text-[var(--ink-primary)]">
                选择树高 h：
              </span>
              <div className="inline-flex rounded-lg border border-[var(--border-soft)] bg-white p-0.5">
                {[0, 1, 2, 3, 4, 5].map((h) => (
                  <button
                    key={h}
                    type="button"
                    onClick={() => handleHeightChange(h)}
                    className={`rounded-md px-3 py-1.5 font-mono text-sm transition ${
                      fibH === h
                        ? 'bg-[var(--algo-accent)] text-white font-bold shadow-xs'
                        : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                    }`}
                  >
                    h={h}
                  </button>
                ))}
              </div>
              <input
                type="range"
                min={0}
                max={5}
                step={1}
                value={fibH}
                onChange={(e) => handleHeightChange(Number(e.target.value))}
                className="w-28 h-2 accent-[var(--algo-accent)] cursor-pointer"
                aria-label="调整 fibAVL 高度 h"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2.5 text-sm font-mono">
              <span className="rounded-lg border border-blue-200 bg-white px-3 py-1 text-blue-900 font-semibold">
                {fibH === 0
                  ? 'S(0) = 1'
                  : fibH === 1
                    ? 'S(1) = 1 + S(0) = 2'
                    : `S(${fibH}) = 1 + S(${fibH - 1}) + S(${fibH - 2}) = 1 + ${leftS} + ${rightS} = ${currentS}`}
              </span>
              <span className="rounded-lg border border-[var(--border-soft)] bg-white px-3 py-1 text-[var(--ink-secondary)]">
                fib({fibH + 3}) − 1 = {currentS}
              </span>
            </div>
          </div>

          {/* Interactive probe bar */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex items-center gap-2 text-sm text-[var(--ink-secondary)]">
              <MousePointerClick className="h-4 w-4 text-blue-700 shrink-0" />
              <span>
                {fibH === 0
                  ? 'h = 0 仅含单个根节点；调高 h ≥ 1 后可点击树中任意节点试删，验证高度必定下降。'
                  : probe
                    ? `正在演示删除节点 ${probe.targetLabel}：树高由 ${probe.beforeHeight} 降至 ${probe.afterHeight}（共触发 ${probe.rotationCount} 次 AVL 旋转）`
                    : `点击下方 fibAVL(${fibH}) 中的任意节点，立即执行真实 AVL::remove 并观察高度变化。`}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {fibH >= 1 && (
                <button
                  type="button"
                  onClick={() => setShowAllCheck((v) => !v)}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-sm font-medium transition ${
                    showAllCheck
                      ? 'border-blue-400 bg-blue-50 text-blue-900'
                      : 'border-[var(--border-soft)] bg-white text-[var(--ink-secondary)] hover:border-blue-400 hover:text-blue-800'
                  }`}
                >
                  <CheckCircle2 className="h-4 w-4" />
                  {showAllCheck ? '收起全部节点验证表' : `一键验证全部 ${currentS} 个节点`}
                </button>
              )}

              {probe && (
                <button
                  type="button"
                  onClick={() => {
                    setIsPlaying(false);
                    setProbe(null);
                    setStepIndex(0);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-white px-3 py-1.5 text-sm font-medium text-[var(--ink-primary)] hover:bg-[var(--surface-subtle)] transition"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  恢复原 fibAVL({fibH})
                </button>
              )}
            </div>
          </div>

          {/* Exhaustive verification grid */}
          {showAllCheck && fibH >= 1 && (
            <div className="rounded-xl border border-blue-200 bg-blue-50/35 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                <span className="font-semibold text-blue-900">
                  全部 {allChecks.length} 个节点试删结果：100% 满足树高 {fibH} → {fibH - 1}（点击任一项回放旋转过程）
                </span>
                <span className="font-mono text-xs text-blue-800">
                  证明 fibAVL({fibH}) 是高度 {fibH} 下节点数最少的 AVL 树
                </span>
              </div>
              <div className="flex flex-wrap gap-2">
                {allChecks.map((item) => {
                  const isActive = probe?.targetId === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleProbeNode(item.id)}
                      className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 font-mono text-xs transition ${
                        isActive
                          ? 'border-blue-600 bg-blue-600 text-white font-bold'
                          : 'border-blue-200 bg-white text-[var(--ink-primary)] hover:border-blue-400'
                      }`}
                    >
                      <span>删 {item.label}</span>
                      <span className={isActive ? 'text-blue-100' : 'text-blue-700'}>
                        h:{item.beforeHeight}→{item.afterHeight}
                      </span>
                      <span className={isActive ? 'text-blue-100' : 'text-[var(--ink-muted)]'}>
                        ({item.rotationCount}旋)
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Main fibAVL SVG Stage */}
          <div className="rounded-2xl border border-[var(--border-soft)] bg-[#f5f8fc] p-4 sm:p-5 space-y-4">
            {/* Legend */}
            <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
              <div className="flex flex-wrap items-center gap-4">
                {!activeStep ? (
                  <>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-3.5 w-3.5 rounded-full bg-blue-800" />
                      <span className="text-[var(--ink-secondary)]">根节点（1 个）</span>
                    </span>
                    {fibH >= 1 && (
                      <span className="inline-flex items-center gap-1.5">
                        <span className="h-3.5 w-3.5 rounded border border-blue-400 bg-blue-50" />
                        <span className="text-[var(--ink-secondary)]">
                          左子树 fibAVL({fibH - 1})（{bundle.leftSubCount} 个）
                        </span>
                      </span>
                    )}
                    {fibH >= 2 && (
                      <span className="inline-flex items-center gap-1.5">
                        <span className="h-3.5 w-3.5 rounded border border-red-400 bg-red-50" />
                        <span className="text-[var(--ink-secondary)]">
                          右子树 fibAVL({fibH - 2})（{bundle.rightSubCount} 个）
                        </span>
                      </span>
                    )}
                  </>
                ) : (
                  <span className="font-mono text-sm font-semibold text-blue-900">
                    删除节点 {probe?.targetLabel} 复衡过程 · 当前树高 {getAvlTreeHeight(displayTree)} · 累计旋转 {activeStep.rotationsSoFar} 次
                  </span>
                )}
              </div>

              <span className="font-mono text-xs text-[var(--ink-muted)]">
                {activeStep ? '步骤演示中（可恢复原树重选节点）' : '本构造中所有内部节点 BalFac 均为 +1（一般极瘦树为 ±1）'}
              </span>
            </div>

            {/* Tree SVG */}
            <div className="overflow-x-auto rounded-xl border border-[var(--border-soft)] bg-white py-2">
              <svg
                width={layout.width}
                height={layout.height}
                viewBox={`0 0 ${layout.width} ${layout.height}`}
                className="mx-auto block"
              >
                {/* Recursive decomposition frames for fibAVL(h-1) and fibAVL(h-2) */}
                {regionBoxes.left && (
                  <g className="pointer-events-none">
                    <rect
                      x={regionBoxes.left.x}
                      y={regionBoxes.left.y}
                      width={regionBoxes.left.w}
                      height={regionBoxes.left.h}
                      rx={14}
                      fill="#eff6ff"
                      fillOpacity={0.62}
                      stroke="#60a5fa"
                      strokeWidth={1.8}
                      strokeDasharray="6 4"
                    />
                    <text
                      x={regionBoxes.left.x + 12}
                      y={regionBoxes.left.y + 21}
                      fontSize="14.5"
                      fontWeight="700"
                      fontFamily="Consolas, 'SimSun', monospace"
                      fill="#1d4ed8"
                    >
                      fibAVL({fibH - 1}) · {bundle.leftSubCount} 节点
                    </text>
                  </g>
                )}

                {regionBoxes.right && (
                  <g className="pointer-events-none">
                    <rect
                      x={regionBoxes.right.x}
                      y={regionBoxes.right.y}
                      width={regionBoxes.right.w}
                      height={regionBoxes.right.h}
                      rx={14}
                      fill="#fef2f2"
                      fillOpacity={0.62}
                      stroke="#f87171"
                      strokeWidth={1.8}
                      strokeDasharray="6 4"
                    />
                    <text
                      x={regionBoxes.right.x + 12}
                      y={regionBoxes.right.y + 21}
                      fontSize="14.5"
                      fontWeight="700"
                      fontFamily="Consolas, 'SimSun', monospace"
                      fill="#b91c1c"
                    >
                      fibAVL({fibH - 2}) · {bundle.rightSubCount} 节点
                    </text>
                  </g>
                )}

                {/* Tree edges */}
                {layout.edges.map((edge) => {
                  const seg = trimSegment(
                    edge.x1,
                    edge.y1,
                    edge.x2,
                    edge.y2,
                    layout.nodeRadius,
                    layout.nodeRadius,
                  );
                  return (
                    <line
                      key={`${edge.fromId}-${edge.toId}`}
                      x1={seg.x1}
                      y1={seg.y1}
                      x2={seg.x2}
                      y2={seg.y2}
                      stroke="#94a3b8"
                      strokeWidth={2}
                    />
                  );
                })}

                {/* Nodes */}
                {layout.nodes.map((pos) => {
                  const nd = displayTree.nodes[pos.id];
                  if (!nd) return null;

                  const isImb = activeStep?.imbalancedIds.includes(nd.id) ?? false;
                  const isCurrentG = activeStep?.gId === nd.id;
                  const role = bundle.roles[nd.id];

                  let fill = '#ffffff';
                  let stroke = '#334866';
                  let textFill = '#0f172a';
                  let strokeWidth = 2;

                  if (activeStep) {
                    if (isImb) {
                      fill = '#fee2e2';
                      stroke = '#dc2626';
                      textFill = '#991b1b';
                      strokeWidth = 3;
                    } else if (isCurrentG) {
                      fill = '#1d4ed8';
                      stroke = '#1e3a8a';
                      textFill = '#ffffff';
                      strokeWidth = 2.6;
                    }
                  } else if (role === 'root') {
                    fill = '#1e3a8a';
                    stroke = '#172554';
                    textFill = '#ffffff';
                    strokeWidth = 2.6;
                  } else if (role === 'left-sub') {
                    fill = '#ffffff';
                    stroke = '#1d4ed8';
                    textFill = '#1e3a8a';
                    strokeWidth = 2.3;
                  } else if (role === 'right-sub') {
                    fill = '#ffffff';
                    stroke = '#dc2626';
                    textFill = '#991b1b';
                    strokeWidth = 2.3;
                  }

                  const clickable = !activeStep && fibH >= 1;

                  return (
                    <g
                      key={nd.id}
                      onClick={() => clickable && handleProbeNode(nd.id)}
                      className={clickable ? 'cursor-pointer' : undefined}
                    >
                      <circle
                        cx={pos.x}
                        cy={pos.y}
                        r={layout.nodeRadius}
                        fill={fill}
                        stroke={stroke}
                        strokeWidth={strokeWidth}
                      />
                      <text
                        x={pos.x}
                        y={pos.y + 6}
                        textAnchor="middle"
                        fontSize="16.5"
                        fontWeight="700"
                        fill={textFill}
                      >
                        {nd.label ?? nd.key}
                      </text>

                      <SvgBottomBadge
                        x={pos.x}
                        y={pos.y}
                        radius={layout.nodeRadius}
                        heightVal={nd.height}
                        balFac={nd.balFac}
                        highlightImbalanced
                      />

                      {activeStep && isCurrentG && (
                        <SvgPointerArrow
                          x={pos.x}
                          y={pos.y}
                          radius={layout.nodeRadius}
                          side={pos.side}
                          label={isImb ? 'g (失衡)' : 'g'}
                          tone={isImb ? 'rose' : 'teal'}
                        />
                      )}
                    </g>
                  );
                })}
              </svg>
            </div>

            {/* Probe Verdict + Step Caption */}
            {probe && activeStep ? (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-blue-200 bg-blue-50/55 px-4 py-2.5 text-sm">
                  <span className="inline-flex items-center gap-2 font-semibold text-blue-900">
                    <CheckCircle2 className="h-4 w-4 text-blue-600" />
                    试删节点 {probe.targetLabel} 结论：树高从 {probe.beforeHeight} 严格降至 {probe.afterHeight}（剩余 {probe.finalSize} 个节点）
                  </span>
                  <span className="font-mono text-xs font-semibold text-blue-800">
                    累计触发 {probe.rotationCount} 次旋转
                  </span>
                </div>

                <div className="rounded-xl border border-[var(--border-soft)] bg-white p-4 space-y-2">
                  <div className="text-sm font-medium text-blue-800">{activeStep.invariantText}</div>
                  <p className="text-base leading-8 text-[var(--ink-primary)]">{activeStep.caption}</p>
                </div>
              </div>
            ) : (
              <div className="rounded-xl border border-[var(--border-soft)] bg-white p-4">
                <p className="text-base leading-8 text-[var(--ink-primary)]">
                  当前展示的是高度为 {fibH} 的极瘦 AVL 树 <code className="font-mono text-sm bg-[var(--surface-subtle)] px-1.5 py-0.5 rounded">fibAVL({fibH})</code>，共包含 {currentS} 个节点。观察可知，除了叶节点外，本构造中其余每个内部节点的平衡因子均处在临界值 +1 上，没有任何冗余节点。{fibH >= 1 ? '点击图中任意节点即可亲自验证：删去其中任何一点并复衡后，整棵树的高度都无法继续维持在 ' + fibH + '。' : ''}
                </p>
              </div>
            )}
          </div>

          {probe && (
            <PlaybackBar
              stepIndex={safeProbeIdx}
              totalSteps={probeSteps.length}
              isPlaying={isPlaying}
              speedMs={speedMs}
              onStepChange={setStepIndex}
              onPlayingChange={setIsPlaying}
              onReset={() => setStepIndex(0)}
              onSpeedChange={setSpeedMs}
            />
          )}
        </div>
      }
      explanation={
        <div className="space-y-5 leading-8">
          <p className="leading-8">
            为了避免普通 BST 退化为单向链表，我们希望树的高度始终控制在 <MathFormula tex="O(\log n)" />。然而，如果要求每一层都像完全二叉树那样严丝合缝（即“理想平衡”），几乎每次插入或删除都会破坏条件，维护代价过高。AVL 树采用了一个看似非常宽松的局部约束：对任意节点 <MathFormula tex="v" />，只要其左、右子树高度差 <MathFormula tex="|\text{BalFac}(v)| \le 1" /> 即可。
          </p>
          <p className="leading-8">
            这一局部条件看似只管了相邻两层的高度差，是否足以防止整棵树在长期演化后拉得很长？证明的关键在于一次<strong>对偶转换</strong>：直接讨论“固定 <MathFormula tex="n" /> 个节点时树高最多有多高”并不好下手，反过来考察“<strong>固定高度 <MathFormula tex="h" /> 时，至少需要多少个节点</strong>”则非常顺畅——只需让每个内部节点的左右子树高度差都顶格取 1，递归拼出的极瘦树就是 <code className="font-mono text-sm bg-[var(--surface-subtle)] px-1.5 py-0.5 rounded">fibAVL(h)</code>。
          </p>
          <p className="leading-8">
            因为 <code className="font-mono text-sm bg-[var(--surface-subtle)] px-1.5 py-0.5 rounded">fibAVL(h)</code> 已经是高度 <MathFormula tex="h" /> 下节点数最少的合法 AVL 树，所以删去其中任意一个节点后，剩余的 <MathFormula tex="S(h) - 1" /> 个节点绝不可能拼出高度仍为 <MathFormula tex="h" /> 的 AVL 树，高度必然回落至 <MathFormula tex="h - 1" />。上方交互实验正是这一最小性定理的直观见证。
          </p>
        </div>
      }
      complexityLab={
        <div className="space-y-5">
          {/* 5-Step Algebraic Derivation */}
          <div className="rounded-2xl border border-[var(--border-soft)] bg-white p-6 space-y-5">
            <div className="space-y-2">
              <h3 className="inline-flex items-center gap-2 text-lg font-semibold text-[var(--ink-primary)]">
                <Sigma className="h-5 w-5 text-[var(--algo-accent)]" />
                五步代数推导：从 <MathFormula tex="S(h)" /> 递推式到 <MathFormula tex="h < 1.44\log_2 n" />
              </h3>
              <p className="text-sm sm:text-base leading-8 text-[var(--ink-secondary)]">
                依次点击下方五个推导步骤，逐步跟踪如何通过“对偶转换”与“外部空链数 <MathFormula tex="S(h)+1" />”将最少节点下界反解为对数树高上界。
              </p>
            </div>

            {/* Duality + (+1) Intuition Callout */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm leading-7">
              <div className="rounded-xl border border-blue-200 bg-blue-50/40 px-4 py-3 text-[var(--ink-secondary)]">
                <strong className="text-blue-900">思路转换（对偶问题）：</strong>
                固定节点数 <MathFormula tex="n" /> 求最大树高 <MathFormula tex="h_{\max}(n)" /> ⇔ 固定树高 <MathFormula tex="h" /> 求最少节点数 <MathFormula tex="S(h)" />。只要证得 <MathFormula tex="S(h)" /> 随 <MathFormula tex="h" /> 指数增长，反过来 <MathFormula tex="h" /> 就必受 <MathFormula tex="O(\log n)" /> 限制。
              </div>
              <div className="rounded-xl border border-red-200 bg-red-50/40 px-4 py-3 text-[var(--ink-secondary)]">
                <strong className="text-red-900">“+1” 的直观含义：</strong>
                <MathFormula tex="S(h) + 1" /> 恰好等于这棵树的<strong>外部空指针数</strong>！外部空指针在左右子树合并时直接相加，天然消去了根节点的常数项 <MathFormula tex="+1" />。
              </div>
            </div>

            {/* Step pills */}
            <div className="flex flex-wrap gap-2">
              {DERIVATION_STEPS.map((item) => {
                const active = activeDerivStep === item.step;
                return (
                  <button
                    key={item.step}
                    type="button"
                    onClick={() => setActiveDerivStep(item.step)}
                    className={`rounded-lg border px-3 py-1.5 text-sm font-medium transition ${
                      active
                        ? 'border-blue-500 bg-blue-50 text-blue-900 font-semibold'
                        : 'border-[var(--border-soft)] bg-[#f5f8fc] text-[var(--ink-secondary)] hover:border-blue-300'
                    }`}
                  >
                    第 {item.step} 步：{item.title}
                  </button>
                );
              })}
            </div>

            {/* Active derivation step card */}
            {(() => {
              const cur = DERIVATION_STEPS[activeDerivStep - 1];
              return (
                <div className="rounded-xl border border-blue-200 bg-blue-50/25 p-5 space-y-3">
                  <div className="text-base font-semibold text-blue-900">
                    第 {cur.step} 步 · {cur.title}
                  </div>
                  <div className="rounded-lg border border-[var(--border-soft)] bg-white px-4 py-3 overflow-x-auto">
                    <MathFormula tex={cur.tex} display />
                  </div>
                  <p className="text-sm sm:text-base leading-8 text-[var(--ink-primary)]">
                    {cur.explanation}
                  </p>
                </div>
              );
            })()}
          </div>

          {/* Interactive Growth Chart */}
          <div className="rounded-2xl border border-[var(--border-soft)] bg-white p-6 space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="space-y-1.5">
                <h3 className="inline-flex items-center gap-2 text-lg font-semibold text-[var(--ink-primary)]">
                  <TrendingUp className="h-5 w-5 text-[var(--algo-accent)]" />
                  树高曲线对比：<MathFormula tex="\lfloor\log_2 n\rfloor" />、fibAVL 阶梯上界、<MathFormula tex="1.44\log_2 n" /> 与 <MathFormula tex="\sqrt{n}" />
                </h3>
                <p className="text-sm sm:text-base leading-8 text-[var(--ink-secondary)]">
                  拖动滑块移动规模探针 <MathFormula tex="n \in [1, 1000]" />，可以看到 AVL 树的真实最坏树高阶梯紧贴在理想下界与 <MathFormula tex="1.44\log_2 n" /> 之间，远低于根号级增长曲线。
                </p>
              </div>
              <span className="rounded-full border border-[var(--border-soft)] bg-[var(--surface-subtle)] px-3.5 py-1.5 font-mono text-sm font-semibold text-[var(--ink-primary)]">
                节点规模 n = {chartN}
              </span>
            </div>

            <div className="space-y-1.5">
              <input
                type="range"
                min={1}
                max={1000}
                step={1}
                value={chartN}
                onChange={(e) => setChartN(Number(e.target.value))}
                className="w-full h-2 accent-[var(--algo-accent)] cursor-pointer"
                aria-label="调整节点规模 n"
              />
              <div className="flex justify-between font-mono text-xs text-[var(--ink-muted)]">
                <span>n = 1</span>
                <span>n = 250</span>
                <span>n = 500</span>
                <span>n = 750</span>
                <span>n = 1000</span>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
              <div className="lg:col-span-8 overflow-x-auto rounded-xl border border-[var(--border-soft)] bg-[#f5f8fc] p-3">
                <svg
                  width={growthChart.W}
                  height={growthChart.H}
                  viewBox={`0 0 ${growthChart.W} ${growthChart.H}`}
                  className="mx-auto block max-w-full h-auto"
                >
                  {/* Horizontal grid */}
                  {[0, 8, 16, 24, 32].map((tick) => {
                    const y = growthChart.yOf(tick);
                    return (
                      <g key={tick}>
                        <line
                          x1={growthChart.padL}
                          y1={y}
                          x2={growthChart.W - growthChart.padR}
                          y2={y}
                          stroke="#d4e0f0"
                          strokeWidth={1}
                        />
                        <text
                          x={growthChart.padL - 10}
                          y={y + 5}
                          textAnchor="end"
                          fontSize="14"
                          fontFamily="Consolas, 'SimSun', monospace"
                          fill="#475569"
                        >
                          {tick}
                        </text>
                      </g>
                    );
                  })}

                  {[1, 250, 500, 750, 1000].map((nt) => {
                    const x = growthChart.xOf(nt);
                    return (
                      <text
                        key={nt}
                        x={x}
                        y={growthChart.H - 14}
                        textAnchor="middle"
                        fontSize="14"
                        fontFamily="Consolas, 'SimSun', monospace"
                        fill="#475569"
                      >
                        {nt}
                      </text>
                    );
                  })}

                  {/* Axes */}
                  <line
                    x1={growthChart.padL}
                    y1={growthChart.padT}
                    x2={growthChart.padL}
                    y2={growthChart.H - growthChart.padB}
                    stroke="#64748b"
                    strokeWidth={1.6}
                  />
                  <line
                    x1={growthChart.padL}
                    y1={growthChart.H - growthChart.padB}
                    x2={growthChart.W - growthChart.padR}
                    y2={growthChart.H - growthChart.padB}
                    stroke="#64748b"
                    strokeWidth={1.6}
                  />

                  {/* Curves (Red & Blue palette) */}
                  <path d={growthChart.sqrtPath} fill="none" stroke="#dc2626" strokeWidth={2.5} />
                  <path
                    d={growthChart.upperPath}
                    fill="none"
                    stroke="#b91c1c"
                    strokeWidth={2.4}
                    strokeDasharray="6 4"
                  />
                  <path d={growthChart.stairPath} fill="none" stroke="#1d4ed8" strokeWidth={2.7} />
                  <path
                    d={growthChart.idealPath}
                    fill="none"
                    stroke="#60a5fa"
                    strokeWidth={2.4}
                    strokeDasharray="4 3"
                  />

                  {/* Probe line */}
                  <line
                    x1={growthChart.probe.x}
                    y1={growthChart.padT}
                    x2={growthChart.probe.x}
                    y2={growthChart.H - growthChart.padB}
                    stroke="#334866"
                    strokeWidth={1.4}
                    strokeDasharray="4 4"
                  />

                  <circle cx={growthChart.probe.x} cy={growthChart.yOf(growthChart.probe.sqrtVal)} r={5} fill="#dc2626" />
                  <circle cx={growthChart.probe.x} cy={growthChart.yOf(growthChart.probe.upper144)} r={5} fill="#b91c1c" />
                  <circle cx={growthChart.probe.x} cy={growthChart.yOf(growthChart.probe.fibMax)} r={5} fill="#1d4ed8" />
                  <circle cx={growthChart.probe.x} cy={growthChart.yOf(growthChart.probe.ideal)} r={5} fill="#60a5fa" />

                  <text
                    x={growthChart.padL + 10}
                    y={growthChart.padT - 10}
                    fontSize="14"
                    fontFamily="Consolas, 'SimSun', monospace"
                    fill="#334866"
                  >
                    树高 h（纵轴）随节点规模 n（横轴）的变化
                  </text>
                </svg>
              </div>

              <div className="lg:col-span-4 space-y-2.5 text-sm">
                <div className="rounded-xl border border-red-300 bg-red-50/55 px-3.5 py-2.5 flex items-center justify-between">
                  <span className="font-medium text-red-900">根号参考 √n</span>
                  <span className="font-mono font-bold text-red-800">
                    {growthChart.probe.sqrtVal.toFixed(1)}
                  </span>
                </div>
                <div className="rounded-xl border border-red-200 bg-red-50/30 px-3.5 py-2.5 flex items-center justify-between">
                  <span className="font-medium text-red-800">理论渐近上界 1.44 log₂ n</span>
                  <span className="font-mono font-bold text-red-700">
                    {growthChart.probe.upper144.toFixed(2)}
                  </span>
                </div>
                <div className="rounded-xl border border-blue-300 bg-blue-50/55 px-3.5 py-2.5 flex items-center justify-between">
                  <span className="font-medium text-blue-900">fibAVL 实际最坏树高</span>
                  <span className="font-mono font-bold text-blue-800">{growthChart.probe.fibMax}</span>
                </div>
                <div className="rounded-xl border border-blue-200 bg-blue-50/25 px-3.5 py-2.5 flex items-center justify-between">
                  <span className="font-medium text-blue-800">理想平衡下界 ⌊log₂ n⌋</span>
                  <span className="font-mono font-bold text-blue-700">{growthChart.probe.ideal}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Exact Numerical Table h = 0 .. 14 */}
          <div className="rounded-2xl border border-[var(--border-soft)] bg-white p-6 space-y-4">
            <div className="space-y-1.5">
              <h3 className="inline-flex items-center gap-2 text-lg font-semibold text-[var(--ink-primary)]">
                <Layers className="h-5 w-5 text-[var(--algo-accent)]" />
                数值对照表：高度 <MathFormula tex="h = 0 \dots 14" /> 的最少节点规模 <MathFormula tex="S(h)" />
              </h3>
              <p className="text-sm sm:text-base leading-8 text-[var(--ink-secondary)]">
                点击表格中 <MathFormula tex="h \le 5" /> 的任意一行，可直接切换上方交互舞台中的 <code className="font-mono">fibAVL(h)</code> 结构。
              </p>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm sm:text-base leading-7 border-collapse font-mono">
                <thead>
                  <tr className="border-b border-[var(--border-soft)] text-[var(--ink-muted)] font-sans">
                    <th className="py-2 pr-4 font-semibold">树高 h</th>
                    <th className="py-2 pr-4 font-semibold">最少节点 S(h)</th>
                    <th className="py-2 pr-4 font-semibold">fib(h + 3) = S(h) + 1</th>
                    <th className="py-2 pr-4 font-semibold">理想下界 ⌊log₂ S(h)⌋</th>
                    <th className="py-2 font-semibold">1.44 log₂ S(h)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-soft)]">
                  {FIB_TABLE_14.map((row) => {
                    const selectable = row.h <= 5;
                    const isSelected = row.h === fibH;
                    return (
                      <tr
                        key={row.h}
                        onClick={() => selectable && handleHeightChange(row.h)}
                        className={`${
                          isSelected
                            ? 'bg-blue-50/75 text-blue-950 font-semibold'
                            : selectable
                              ? 'hover:bg-[var(--surface-subtle)] cursor-pointer'
                              : ''
                        }`}
                      >
                        <td className="py-2 pr-4">
                          {row.h}
                          {selectable && (
                            <span className="ml-2 font-sans text-xs text-blue-700">
                              {isSelected ? '当前展示' : '点击查看'}
                            </span>
                          )}
                        </td>
                        <td className="py-2 pr-4 font-bold text-[var(--ink-primary)]">
                          {row.minNodes.toLocaleString()}
                        </td>
                        <td className="py-2 pr-4 text-[var(--ink-secondary)]">
                          {row.fibShift.toLocaleString()}
                        </td>
                        <td className="py-2 pr-4 text-blue-700">{row.idealHeight}</td>
                        <td className="py-2 text-red-700">{row.upperBound.toFixed(2)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      }
    />
  );
}
