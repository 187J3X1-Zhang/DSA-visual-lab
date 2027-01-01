import { useMemo, useState } from 'react';
import { GitMerge, PlusCircle, Trash2, ShieldCheck, AlertTriangle } from 'lucide-react';
import { AlgorithmPageShell } from '../../../components/common/AlgorithmPageShell';
import { PlaybackBar } from '../../../components/common/PlaybackBar';
import { CodePanel } from '../../../components/common/CodePanel';
import { MathFormula } from '../../../components/common/MathFormula';
import {
  LEFTIST_DELMAX_CODE,
  LEFTIST_INSERT_CODE,
  LEFTIST_MELD_CODE,
  LEFTIST_MELD_PRESETS,
  computeFlipExperiment,
  generateLeftistDelMaxTrace,
  generateLeftistInsertTrace,
  generateLeftistMeldTrace,
  type LeftistMode,
  type LeftistNodeSnap,
} from '../algorithms/leftistHeapTrace';

// ============================================================================
// Proper Binary Tree Layout Engine (guarantees zero overlap with external nodes)
// ============================================================================

interface LayoutNode {
  kind: 'internal' | 'external';
  key: string;
  id?: string;
  val?: number;
  npl: number;
  origin?: 'A' | 'B' | 'new';
  x: number;
  y: number;
  depth: number;
  sideFromParent: 'root' | 'left' | 'right';
  parentX?: number;
  parentY?: number;
  parentId?: string;
  leftChildPos?: { x: number; y: number };
  rightChildPos?: { x: number; y: number };
}

const SLOT_W = 72;
const LEVEL_H = 94;
const TOP_PAD = 66;

function layoutProperTree(
  root: LeftistNodeSnap | null,
  xOffset: number,
  showExternal: boolean,
): { nodes: LayoutNode[]; width: number; maxDepth: number; rootPos: { x: number; y: number } | null } {
  if (!root) {
    return { nodes: [], width: 0, maxDepth: 0, rootPos: null };
  }

  let cursor = 0;
  let maxDepth = 0;
  const nodes: LayoutNode[] = [];

  const dfs = (
    node: LeftistNodeSnap | null,
    depth: number,
    side: 'root' | 'left' | 'right',
    pathKey: string,
    parentId?: string,
  ): { x: number; y: number; idx: number } => {
    const y = TOP_PAD + depth * LEVEL_H;
    if (!node) {
      const x = xOffset + (cursor + 0.5) * SLOT_W;
      cursor += 1;
      if (showExternal && depth > maxDepth) maxDepth = depth;
      const idx = nodes.length;
      if (showExternal) {
        nodes.push({
          kind: 'external',
          key: `ext-${pathKey}`,
          npl: 0,
          x,
          y,
          depth,
          sideFromParent: side,
          parentId,
        });
      }
      return { x, y, idx };
    }

    if (depth > maxDepth) maxDepth = depth;
    const myIdx = nodes.length;
    nodes.push({
      kind: 'internal',
      key: node.id,
      id: node.id,
      val: node.val,
      npl: node.npl,
      origin: node.origin,
      x: 0,
      y,
      depth,
      sideFromParent: side,
      parentId,
    });

    const leftRes = dfs(node.left, depth + 1, 'left', `${pathKey}L`, node.id);
    const rightRes = dfs(node.right, depth + 1, 'right', `${pathKey}R`, node.id);
    const myX = (leftRes.x + rightRes.x) / 2;

    nodes[myIdx].x = myX;
    nodes[myIdx].leftChildPos = { x: leftRes.x, y: leftRes.y };
    nodes[myIdx].rightChildPos = { x: rightRes.x, y: rightRes.y };

    for (const child of nodes) {
      if (child.parentId === node.id && child.parentX === undefined) {
        child.parentX = myX;
        child.parentY = y;
      }
    }

    return { x: myX, y, idx: myIdx };
  };

  const rootRes = dfs(root, 0, 'root', 'R');
  return {
    nodes,
    width: cursor * SLOT_W,
    maxDepth,
    rootPos: { x: rootRes.x, y: rootRes.y },
  };
}

function originColors(origin: 'A' | 'B' | 'new' | undefined) {
  if (origin === 'B') {
    return { fill: '#fef2f2', stroke: '#dc2626', text: '#991b1b' };
  }
  if (origin === 'new') {
    return { fill: '#dbeafe', stroke: '#1e40af', text: '#1e3a8a' };
  }
  return { fill: '#eff6ff', stroke: '#1d4ed8', text: '#1e3a8a' };
}

// ============================================================================
// Minimal-Size Leftist Tree SVG for Proof Lab (r in [1..4])
// ============================================================================

function MinimalLeftistProofSvg({ r }: { r: number }) {
  const leafCount = 1 << r; // 2^r external nodes at depth r
  const W = Math.max(580, leafCount * 58 + 60);
  const rootY = 74;
  const levelGap = 80;
  const H = rootY + r * levelGap + 44;
  const usableW = W - 60;

  const nodePos = (depth: number, posInLevel: number) => {
    const slots = 1 << depth;
    return {
      x: 30 + ((posInLevel + 0.5) / slots) * usableW,
      y: rootY + depth * levelGap,
    };
  };

  const internalNodes: { depth: number; pos: number; npl: number; x: number; y: number; onSpine: boolean }[] = [];
  for (let d = 0; d < r; d++) {
    const count = 1 << d;
    for (let k = 0; k < count; k++) {
      const pt = nodePos(d, k);
      internalNodes.push({
        depth: d,
        pos: k,
        npl: r - d,
        x: pt.x,
        y: pt.y,
        onSpine: k === count - 1,
      });
    }
  }

  const externalNodes = Array.from({ length: leafCount }, (_, k) => {
    const pt = nodePos(r, k);
    return { pos: k, x: pt.x, y: pt.y, onSpine: k === leafCount - 1 };
  });

  const bandTop = 8;
  const bandBottom = rootY + (r - 1) * levelGap + 30;

  return (
    <div className="overflow-x-auto rounded-xl border border-[var(--border-soft)] bg-[#f5f8fc] p-3">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="w-full min-w-[520px] h-auto max-w-[860px] mx-auto block select-none"
        role="img"
        aria-label={`右侧链长度为 ${r} 的极小左式堆`}
      >
        {/* Shaded full top r levels — title cleanly at y=26 well above root circle (y=74, top=53) */}
        <rect
          x={14}
          y={bandTop}
          width={W - 28}
          height={bandBottom - bandTop}
          rx={12}
          fill="#eff6ff"
          stroke="#93c5fd"
          strokeWidth={1.6}
          strokeDasharray="6 4"
        />
        <text x={28} y={26} fontSize={14.5} fontWeight={700} fill="#1d4ed8">
          前 r = {r} 层必为满二叉树（共 2^{r} − 1 = {(1 << r) - 1} 个内部节点）
        </text>

        {/* Edges between internal nodes and down to external nodes */}
        {internalNodes.map((nd) => {
          const leftChild = nodePos(nd.depth + 1, nd.pos * 2);
          const rightChild = nodePos(nd.depth + 1, nd.pos * 2 + 1);
          const isSpineRight = nd.onSpine;
          return (
            <g key={`pe-${nd.depth}-${nd.pos}`}>
              <line
                x1={nd.x}
                y1={nd.y}
                x2={leftChild.x}
                y2={leftChild.y}
                stroke="#b8c8dc"
                strokeWidth={2.2}
              />
              {isSpineRight && (
                <line
                  x1={nd.x}
                  y1={nd.y}
                  x2={rightChild.x}
                  y2={rightChild.y}
                  stroke="#fca5a5"
                  strokeWidth={9}
                  strokeLinecap="round"
                  opacity={0.55}
                />
              )}
              <line
                x1={nd.x}
                y1={nd.y}
                x2={rightChild.x}
                y2={rightChild.y}
                stroke={isSpineRight ? '#dc2626' : '#b8c8dc'}
                strokeWidth={isSpineRight ? 3.2 : 2.2}
              />
            </g>
          );
        })}

        {/* Internal circles showing their NPL */}
        {internalNodes.map((nd) => (
          <g key={`pn-${nd.depth}-${nd.pos}`}>
            <circle
              cx={nd.x}
              cy={nd.y}
              r={21}
              fill={nd.onSpine ? '#fef2f2' : '#ffffff'}
              stroke={nd.onSpine ? '#dc2626' : '#1d4ed8'}
              strokeWidth={nd.onSpine ? 2.8 : 2.2}
            />
            <text
              x={nd.x}
              y={nd.y}
              textAnchor="middle"
              dominantBaseline="central"
              fontSize={16}
              fontWeight={700}
              fill={nd.onSpine ? '#991b1b' : '#1e3a8a'}
              fontFamily="Consolas, 'SimSun', monospace"
            >
              {nd.npl}
            </text>
          </g>
        ))}

        {/* External 0-NPL triangles at depth r */}
        {externalNodes.map((ext) => (
          <g key={`px-${ext.pos}`}>
            <polygon
              points={`${ext.x},${ext.y - 16} ${ext.x - 15},${ext.y + 13} ${ext.x + 15},${ext.y + 13}`}
              fill={ext.onSpine ? '#fee2e2' : '#dbeafe'}
              stroke={ext.onSpine ? '#dc2626' : '#2563eb'}
              strokeWidth={ext.onSpine ? 2.2 : 1.7}
            />
            <text
              x={ext.x}
              y={ext.y + 3}
              textAnchor="middle"
              dominantBaseline="central"
              fontSize={14}
              fontWeight={700}
              fill={ext.onSpine ? '#991b1b' : '#1e3a8a'}
              fontFamily="Consolas, 'SimSun', monospace"
            >
              0
            </text>
          </g>
        ))}
      </svg>
    </div>
  );
}

// ============================================================================
// Main Module Component
// ============================================================================

const INSERT_CHOICES = [
  { label: '插入 20（成为新堆顶）', value: 20 },
  { label: '插入 14（并入右侧链中段）', value: 14 },
  { label: '插入 5（挂接藤尾触发翻转）', value: 5 },
];

export function LeftistHeapModule() {
  const [mode, setMode] = useState<LeftistMode>('meld');
  const [presetId, setPresetId] = useState<string>(LEFTIST_MELD_PRESETS[0].id);
  const [insertVal, setInsertVal] = useState<number>(14);
  const [showExternal, setShowExternal] = useState<boolean>(true);

  const [stepIndex, setStepIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [speedMs, setSpeedMs] = useState(1000);

  // Proof Lab state
  const [spineR, setSpineR] = useState<number>(3);
  const [flipRounds, setFlipRounds] = useState<number>(4);
  const [flipEnabled, setFlipEnabled] = useState<boolean>(true);

  const trace = useMemo(() => {
    switch (mode) {
      case 'meld':
        return generateLeftistMeldTrace(presetId);
      case 'insert':
        return generateLeftistInsertTrace(insertVal);
      case 'delMax':
        return generateLeftistDelMaxTrace();
    }
  }, [mode, presetId, insertVal]);

  const safeIdx = Math.min(stepIndex, Math.max(0, trace.length - 1));
  const step = trace[safeIdx];

  const codeInfo = useMemo(() => {
    if (mode === 'insert') return { title: '参考代码：insert 规约为 meld（C++）', lines: LEFTIST_INSERT_CODE };
    if (mode === 'delMax') return { title: '参考代码：delMax 规约为 meld（C++）', lines: LEFTIST_DELMAX_CODE };
    return { title: '参考代码：迭代版沿右侧链融合 meld（C++）', lines: LEFTIST_MELD_CODE };
  }, [mode]);

  const flipRows = useMemo(() => computeFlipExperiment(6), []);
  const activeFlipRow = flipRows[Math.min(flipRounds, flipRows.length - 1)];

  const layout = useMemo(() => {
    if (!step) return null;
    const padX = 56;
    const gapBetween = 104;
    const layA = layoutProperTree(step.treeA, padX, showExternal);
    const hasB = step.treeB !== null;
    const bOffset = padX + Math.max(layA.width, 190) + (hasB ? gapBetween : 0);
    const layB = layoutProperTree(step.treeB, bOffset, showExternal);

    const totalW = Math.max(
      720,
      hasB ? bOffset + layB.width + padX : padX + layA.width + padX,
    );
    const maxD = Math.max(layA.maxDepth, layB.maxDepth, 1);
    const totalH = TOP_PAD + maxD * LEVEL_H + 64;
    return { layA, layB, totalW, totalH, hasB, bOffset };
  }, [step, showExternal]);

  const switchMode = (nextMode: LeftistMode) => {
    setIsPlaying(false);
    setMode(nextMode);
    setStepIndex(0);
  };

  const renderTreeGroup = (
    nodes: LayoutNode[],
    spineIds: string[],
    label: string,
    treeLeftX: number,
    treeWidth: number,
  ) => {
    const spineSet = new Set(spineIds);
    const centerX = treeLeftX + Math.max(treeWidth, 140) / 2;

    return (
      <g>
        {label && (
          <text
            x={centerX}
            y={24}
            textAnchor="middle"
            fontSize={15}
            fontWeight={700}
            fill="#334866"
          >
            {label}
          </text>
        )}

        {/* Tree edges (glowing red on rightmost spine) */}
        {nodes.map((nd) => {
          if (nd.parentX === undefined || nd.parentY === undefined) return null;
          const onSpineEdge =
            nd.sideFromParent === 'right' &&
            nd.parentId !== undefined &&
            spineSet.has(nd.parentId) &&
            (nd.kind === 'external' || (nd.id !== undefined && spineSet.has(nd.id)));

          return (
            <g key={`le-${nd.key}`}>
              {onSpineEdge && (
                <line
                  x1={nd.parentX}
                  y1={nd.parentY}
                  x2={nd.x}
                  y2={nd.y}
                  stroke="#fca5a5"
                  strokeWidth={10}
                  strokeLinecap="round"
                  opacity={0.5}
                />
              )}
              <line
                x1={nd.parentX}
                y1={nd.parentY}
                x2={nd.x}
                y2={nd.y}
                stroke={
                  onSpineEdge
                    ? '#dc2626'
                    : nd.kind === 'external'
                      ? '#cbd5e1'
                      : '#94a3b8'
                }
                strokeWidth={onSpineEdge ? 3.2 : nd.kind === 'external' ? 1.8 : 2.3}
                strokeDasharray={nd.kind === 'external' && !onSpineEdge ? '4 3' : undefined}
              />
            </g>
          );
        })}

        {/* Flip curved dashed arc positioned cleanly at nd.y + 50 with zero parent-circle overlap */}
        {nodes.map((nd) => {
          if (nd.kind !== 'internal' || !step || nd.id !== step.flippedNodeId) return null;
          if (!nd.leftChildPos || !nd.rightChildPos) return null;
          const lx = nd.leftChildPos.x;
          const rx = nd.rightChildPos.x;
          const arcY = nd.y + 50;
          const midX = (lx + rx) / 2;
          return (
            <g key={`flip-${nd.key}`} className="pointer-events-none">
              <path
                d={`M ${(lx + 14).toFixed(1)} ${arcY} Q ${midX.toFixed(1)} ${arcY + 14} ${(rx - 14).toFixed(1)} ${arcY}`}
                fill="none"
                stroke="#dc2626"
                strokeWidth={2.6}
                strokeDasharray="5 3"
                markerStart="url(#lh-arrow-red)"
                markerEnd="url(#lh-arrow-red)"
              />
              <rect
                x={midX - 44}
                y={arcY - 5}
                width={88}
                height={26}
                rx={7}
                fill="#fef2f2"
                stroke="#dc2626"
                strokeWidth={1.4}
              />
              <text
                x={midX}
                y={arcY + 8}
                textAnchor="middle"
                dominantBaseline="central"
                fontSize={14}
                fontWeight={700}
                fill="#b91c1c"
              >
                flip 翻转
              </text>
            </g>
          );
        })}

        {/* Nodes: internal circles with NPL badge & external 0-NPL triangles */}
        {nodes.map((nd) => {
          if (nd.kind === 'external') {
            const onSpineTip =
              nd.sideFromParent === 'right' && nd.parentId !== undefined && spineSet.has(nd.parentId);
            return (
              <g key={`lx-${nd.key}`}>
                <polygon
                  points={`${nd.x},${nd.y - 16} ${nd.x - 16},${nd.y + 12} ${nd.x + 16},${nd.y + 12}`}
                  fill={onSpineTip ? '#fee2e2' : '#f1f5f9'}
                  stroke={onSpineTip ? '#dc2626' : '#94a3b8'}
                  strokeWidth={onSpineTip ? 2.2 : 1.6}
                />
                <text
                  x={nd.x}
                  y={nd.y + 3}
                  textAnchor="middle"
                  dominantBaseline="central"
                  fontSize={14}
                  fontWeight={700}
                  fill={onSpineTip ? '#991b1b' : '#475569'}
                  fontFamily="Consolas, 'SimSun', monospace"
                >
                  0
                </text>
              </g>
            );
          }

          const palette = originColors(nd.origin);
          const isSpine = nd.id !== undefined && spineSet.has(nd.id);
          const isActive = step && nd.id === step.activeNodeId;
          const isUpdated = step && nd.id === step.nplUpdatedNodeId;
          const badgeSide = nd.sideFromParent === 'left' ? -1 : 1;
          const badgeX = nd.x + badgeSide * 34;
          const badgeY = nd.y - 20;

          return (
            <g key={`ln-${nd.key}`}>
              {isSpine && (
                <circle
                  cx={nd.x}
                  cy={nd.y}
                  r={30}
                  fill="#fee2e2"
                  opacity={0.7}
                />
              )}
              {isActive && (
                <circle
                  cx={nd.x}
                  cy={nd.y}
                  r={31}
                  fill="none"
                  stroke="#dc2626"
                  strokeWidth={2.5}
                  strokeDasharray="5 3"
                />
              )}
              <circle
                cx={nd.x}
                cy={nd.y}
                r={25}
                fill={palette.fill}
                stroke={isActive ? '#dc2626' : palette.stroke}
                strokeWidth={isActive ? 3.2 : 2.5}
              />
              <text
                x={nd.x}
                y={nd.y}
                textAnchor="middle"
                dominantBaseline="central"
                fontSize={18}
                fontWeight={700}
                fill={palette.text}
                fontFamily="Consolas, 'SimSun', monospace"
              >
                {nd.val}
              </text>

              {/* Bold NPL badge in guaranteed clear outer quadrant */}
              <rect
                x={badgeX - 24}
                y={badgeY - 12}
                width={48}
                height={24}
                rx={6}
                fill={isUpdated ? '#fee2e2' : '#ffffff'}
                stroke={isUpdated ? '#dc2626' : isSpine ? '#ef4444' : '#cbd5e1'}
                strokeWidth={isUpdated ? 1.8 : 1.3}
              />
              <text
                x={badgeX}
                y={badgeY}
                textAnchor="middle"
                dominantBaseline="central"
                fontSize={14}
                fontWeight={700}
                fill={isUpdated ? '#b91c1c' : '#1e3a8a'}
                fontFamily="Consolas, 'SimSun', monospace"
              >
                n={nd.npl}
              </text>
            </g>
          );
        })}
      </g>
    );
  };

  return (
    <AlgorithmPageShell
      sectionCode="12-E1 – E4"
      title="左式堆：沿藤融合、NPL 与藤长上界"
      subtitle="Leftist Heap · 右侧链二路归并 · 空节点路径长度 · O(log n) 合并与翻转"
      coreIdea="完全二叉堆因为受限于数组结构，合并两棵堆至少需要 O(n) 时间。左式堆改用二叉树表示，并主动放宽左右平衡，只要求每个节点满足“左倾性”——左子堆的空节点路径长度（npl）不小于右子堆。这样整棵树的最右侧链长度必不超过 ⌊log₂(n+1)⌋，两堆融合只需沿右侧链做一次二路归并并自底向上回溯翻转，就能把 meld、insert 与 delMax 全部统一控制在 O(log n) 时间内。"
      complexityMetrics={[
        { label: '两堆融合 meld', formula: 'O(\\log n)', note: '仅沿两条最右侧链二路归并并回溯修正', tone: 'good' },
        { label: '插入 insert(e)', formula: 'O(\\log n)', note: '规约为单节点堆（npl=1）与原堆的一次融合', tone: 'good' },
        { label: '删除 delMax()', formula: 'O(\\log n)', note: '摘除树根后直接融合原左、右子堆', tone: 'good' },
        { label: '右侧链长度上界', formula: '\\text{npl}(r) \\le \\lfloor\\log_2(n+1)\\rfloor', note: '左倾性迫使树重偏左、右侧链始终保持极短', tone: 'good' },
      ]}
      visualization={
        <div className="space-y-5">
          {/* Mode selector */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex flex-wrap rounded-xl border border-[var(--border-soft)] bg-[var(--surface-subtle)] p-1 gap-1">
              <button
                type="button"
                onClick={() => switchMode('meld')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-sm font-medium transition ${
                  mode === 'meld'
                    ? 'bg-white text-[var(--algo-accent)] shadow-xs font-semibold'
                    : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                }`}
              >
                <GitMerge className="h-4 w-4" />
                1. 两堆融合 meld(A, B)
              </button>
              <button
                type="button"
                onClick={() => switchMode('insert')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-sm font-medium transition ${
                  mode === 'insert'
                    ? 'bg-white text-[var(--algo-accent)] shadow-xs font-semibold'
                    : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                }`}
              >
                <PlusCircle className="h-4 w-4" />
                2. 插入 insert(e)
              </button>
              <button
                type="button"
                onClick={() => switchMode('delMax')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-sm font-medium transition ${
                  mode === 'delMax'
                    ? 'bg-white text-[var(--algo-accent)] shadow-xs font-semibold'
                    : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                }`}
              >
                <Trash2 className="h-4 w-4" />
                3. 删除最大元 delMax()
              </button>
            </div>

            <label className="inline-flex items-center gap-2 rounded-lg border border-[var(--border-soft)] bg-white px-3 py-1.5 text-sm text-[var(--ink-secondary)] cursor-pointer select-none">
              <input
                type="checkbox"
                checked={showExternal}
                onChange={(e) => setShowExternal(e.target.checked)}
                className="h-4 w-4 accent-blue-600 rounded"
              />
              显示 0-NPL 外部三角节点
            </label>
          </div>

          {/* Mode-specific controls */}
          {mode === 'meld' && (
            <div className="flex flex-wrap items-center gap-2 rounded-xl border border-[var(--border-soft)] bg-[var(--surface-subtle)] px-4 py-3 text-sm">
              <span className="font-semibold text-[var(--ink-primary)]">融合预设：</span>
              {LEFTIST_MELD_PRESETS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => {
                    setIsPlaying(false);
                    setPresetId(p.id);
                    setStepIndex(0);
                  }}
                  className={`rounded-lg border px-3 py-1.5 text-xs sm:text-sm font-medium transition ${
                    presetId === p.id
                      ? 'bg-blue-600 text-white border-blue-600'
                      : 'bg-white text-[var(--ink-secondary)] border-[var(--border-soft)] hover:border-blue-400'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
          )}

          {mode === 'insert' && (
            <div className="flex flex-wrap items-center gap-2 rounded-xl border border-[var(--border-soft)] bg-[var(--surface-subtle)] px-4 py-3 text-sm">
              <span className="font-semibold text-[var(--ink-primary)]">选择新插入元素：</span>
              {INSERT_CHOICES.map((c) => (
                <button
                  key={c.value}
                  type="button"
                  onClick={() => {
                    setIsPlaying(false);
                    setInsertVal(c.value);
                    setStepIndex(0);
                  }}
                  className={`rounded-lg border px-3 py-1.5 text-xs sm:text-sm font-medium transition ${
                    insertVal === c.value
                      ? 'bg-blue-600 text-white border-blue-600'
                      : 'bg-white text-[var(--ink-secondary)] border-[var(--border-soft)] hover:border-blue-400'
                  }`}
                >
                  {c.label}
                </button>
              ))}
            </div>
          )}

          {/* Visual Stage */}
          {step && layout && (
            <div className="rounded-2xl border border-[var(--border-soft)] bg-[#f5f8fc] p-4 sm:p-5 space-y-4">
              {/* Phase banner + legend */}
              <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`rounded-full border px-3 py-0.5 font-medium ${
                      step.phase === 'phase1'
                        ? 'bg-blue-50 border-blue-200 text-blue-900'
                        : step.phase === 'phase2'
                          ? 'bg-red-50 border-red-300 text-red-900'
                          : 'bg-blue-100 border-blue-200 text-blue-900'
                    }`}
                  >
                    {step.phaseLabel}
                  </span>
                  {step.extractedMax !== null && (
                    <span className="rounded-full bg-blue-600 border border-blue-700 px-3 py-0.5 font-mono font-semibold text-white">
                      已取出最大元：{step.extractedMax}
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-3 text-xs text-[var(--ink-muted)]">
                  <span className="inline-flex items-center gap-1">
                    <span className="h-3 w-3 rounded-full bg-blue-50 border-2 border-blue-700" />
                    原堆 A 节点
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="h-3 w-3 rounded-full bg-red-50 border-2 border-red-600" />
                    原堆 B 节点
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="h-2.5 w-5 rounded bg-red-200 border border-red-600" />
                    高亮右侧链
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="font-mono font-bold text-slate-700">n=k</span>
                    节点 npl 值
                  </span>
                </div>
              </div>

              {/* Proper Binary Tree SVG Canvas */}
              <div className="overflow-x-auto rounded-xl border border-[var(--border-soft)] bg-white p-3">
                <svg
                  viewBox={`0 0 ${layout.totalW} ${layout.totalH}`}
                  className="w-full min-w-[620px] h-auto max-w-[960px] mx-auto block select-none"
                  role="img"
                  aria-label="左式堆真二叉树与右侧链融合可视化"
                >
                  <defs>
                    <marker
                      id="lh-arrow-red"
                      viewBox="0 0 10 10"
                      refX="8"
                      refY="5"
                      markerWidth="6.5"
                      markerHeight="6.5"
                      orient="auto-start-reverse"
                    >
                      <path d="M 1 1.5 L 9 5 L 1 8.5 z" fill="#dc2626" />
                    </marker>
                  </defs>

                  {/* Dashed workspace container around residual Heap B */}
                  {layout.hasB && (
                    <rect
                      x={layout.bOffset - 22}
                      y={34}
                      width={Math.max(layout.layB.width + 44, 170)}
                      height={layout.totalH - 50}
                      rx={14}
                      fill="#fef2f2"
                      fillOpacity={0.45}
                      stroke="#fca5a5"
                      strokeWidth={1.6}
                      strokeDasharray="6 4"
                    />
                  )}

                  {/* Tree A */}
                  {renderTreeGroup(
                    layout.layA.nodes,
                    step.spineAIds,
                    step.labelA,
                    56,
                    layout.layA.width,
                  )}

                  {/* Residual Tree B */}
                  {layout.hasB &&
                    renderTreeGroup(
                      layout.layB.nodes,
                      step.spineBIds,
                      step.labelB,
                      layout.bOffset,
                      layout.layB.width,
                    )}

                  {/* Swap arrow between active node right child in A and root of B */}
                  {step.mergeAction === 'swap-rc-b' &&
                    layout.hasB &&
                    layout.layB.rootPos && (() => {
                      const activeNd = layout.layA.nodes.find((n) => n.id === step.activeNodeId);
                      if (!activeNd || !activeNd.rightChildPos) return null;
                      const p1 = activeNd.rightChildPos;
                      const p2 = layout.layB.rootPos;
                      const midX = (p1.x + p2.x) / 2;
                      const midY = Math.min(p1.y, p2.y) - 34;
                      return (
                        <g className="pointer-events-none">
                          <path
                            d={`M ${(p1.x + 26).toFixed(1)} ${p1.y.toFixed(1)} Q ${midX.toFixed(1)} ${midY.toFixed(1)} ${(p2.x - 28).toFixed(1)} ${p2.y.toFixed(1)}`}
                            fill="none"
                            stroke="#dc2626"
                            strokeWidth={2.8}
                            strokeDasharray="6 3"
                            markerStart="url(#lh-arrow-red)"
                            markerEnd="url(#lh-arrow-red)"
                          />
                          <rect
                            x={midX - 72}
                            y={midY - 12}
                            width={144}
                            height={28}
                            rx={7}
                            fill="#ffffff"
                            stroke="#dc2626"
                            strokeWidth={1.4}
                          />
                          <text
                            x={midX}
                            y={midY + 2}
                            textAnchor="middle"
                            dominantBaseline="central"
                            fontSize={14}
                            fontWeight={700}
                            fill="#b91c1c"
                            fontFamily="Consolas, 'SimSun', monospace"
                          >
                            swap(a-&gt;rc, b)
                          </text>
                        </g>
                      );
                    })()}
                </svg>
              </div>

              {/* Two-stage progress indicator */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                <div
                  className={`rounded-xl border p-3.5 transition ${
                    step.phase === 'phase1'
                      ? 'border-blue-300 bg-blue-50/50'
                      : 'border-[var(--border-soft)] bg-white'
                  }`}
                >
                  <div className="font-semibold text-blue-900">阶段一：沿右侧链二路归并（下行）</div>
                  <p className="text-xs sm:text-sm text-[var(--ink-secondary)] leading-7 mt-1">
                    只比较两条最右侧链上的节点，把较大的留在链上；每个节点的<strong>左子堆整体跟随不动</strong>，完全不参与拆分。
                  </p>
                </div>
                <div
                  className={`rounded-xl border p-3.5 transition ${
                    step.phase === 'phase2'
                      ? 'border-red-300 bg-red-50/60'
                      : 'border-[var(--border-soft)] bg-white'
                  }`}
                >
                  <div className="font-semibold text-red-900">阶段二：回溯更新 npl 与必要翻转（上行）</div>
                  <p className="text-xs sm:text-sm text-[var(--ink-secondary)] leading-7 mt-1">
                    从挂接处自底向上回溯，一旦发现 <MathFormula tex="\text{npl}(lc) < \text{npl}(rc)" /> 即翻转左右子树，随后置 <MathFormula tex="\text{npl} = \text{npl}(rc) + 1" />。
                  </p>
                </div>
              </div>

              {/* Step caption */}
              <div className="rounded-xl border border-[var(--border-soft)] bg-white p-4 space-y-2">
                <div className="text-sm font-medium text-blue-800">{step.invariantText}</div>
                <p className="text-base leading-8 text-[var(--ink-primary)]">{step.caption}</p>
              </div>
            </div>
          )}

          <PlaybackBar
            stepIndex={safeIdx}
            totalSteps={trace.length}
            isPlaying={isPlaying}
            speedMs={speedMs}
            onStepChange={setStepIndex}
            onPlayingChange={setIsPlaying}
            onReset={() => setStepIndex(0)}
            onSpeedChange={setSpeedMs}
          />

          <CodePanel
            title={codeInfo.title}
            lines={codeInfo.lines}
            activeLines={step?.codeLines ?? []}
            defaultOpen={false}
          />
        </div>
      }
      explanation={
        <div className="space-y-4 leading-8">
          <p className="leading-8">
            当业务场景需要频繁把两个优先级队列合并为一个（<code>meld(A, B)</code>）时，基于连续数组的完全二叉堆就遇到了瓶颈：即使采用 Floyd 建堆把两个数组拼接起来重新调整，也至少需要 <MathFormula tex="O(|A| + |B|)" /> 线性时间。左式堆（Leftist Heap，C. A. Crane 1972）的核心构想是：<strong>放弃完全二叉树的结构刚性，改用指针二叉树，让合并操作仅仅沿着一条很短的路径进行</strong>。
          </p>
          <p className="leading-8">
            为了确保最右侧链永远足够短，我们补全所有空孩子作为外部节点，定义每个节点的<strong>空节点路径长度（Null Path Length，简称 npl）</strong>：外部节点的 <MathFormula tex="\text{npl} = 0" />，任意内部节点满足 <MathFormula tex="\text{npl}(x) = 1 + \min\{\text{npl}(\text{lc}(x)),\, \text{npl}(\text{rc}(x))\}" />，即到达最近外部节点的步数。特别注意 <strong><code>npl</code> 不等于树高 <code>height</code></strong>：左式堆只要求每个内部节点保持左倾（<MathFormula tex="\text{npl}(\text{lc}(x)) \ge \text{npl}(\text{rc}(x))" />），它的左侧链完全可能退化为 <MathFormula tex="\Theta(n)" /> 的细长链条；但因为右子堆的 <code>npl</code> 总不大于左子堆，整棵树前 <MathFormula tex="r = \text{npl}(\text{root})" /> 层必然被内部节点铺满（至少含 <MathFormula tex="2^r - 1" /> 个节点），从而把最右侧链长度严格锁死在 <MathFormula tex="\lfloor \log_2(n+1) \rfloor" /> 以内。
          </p>
          <p className="leading-8">
            在迭代版沿右侧链归并中，每次保证当前主链节点 <MathFormula tex="a" /> 的键值不小于待并入堆 <MathFormula tex="b" /> 的堆顶，随后只需一步 <code>swap(a-&gt;rc, b)</code> 即可推进归并：这步指针交换等价于“保留较大根 <MathFormula tex="a" /> 及其整个左子堆不动，把 <MathFormula tex="a" /> 原先的右子堆拆下来，转而将 <MathFormula tex="b" /> 挂到右侧链上，再把被拆下的原右子堆作为新的待并入堆继续与 <MathFormula tex="b" /> 的右侧链融合”。每一轮都有一个节点沿右侧链定型，全过程不触碰任何左子堆。
          </p>
          <p className="leading-8">
            融合结束后的二路归并链上，可能有若干节点的右侧变长而违背左倾性。好在互换左右子树（<code>flip</code>）完全不会破坏大顶堆的偏序关系，因此只需沿刚才走过的右侧链自底向上回溯一次，遇到 <MathFormula tex="\text{npl}(lc) < \text{npl}(rc)" /> 就翻转左右子树并更新 <MathFormula tex="\text{npl} = \text{npl}(rc) + 1" />。更简洁的是，插入元素只需把单节点包装为 <code>npl = 1</code> 的左式堆与原堆融合，删除最大元只需删掉树根后融合它的左右子堆——所有核心操作全部归约到同一个 <MathFormula tex="O(\log n)" /> 的 <code>meld</code> 算法。
          </p>
        </div>
      }
      complexityLab={
        <div className="space-y-5">
          {/* Proof 1: Minimal-size leftist tree of spine length r */}
          <div className="rounded-2xl border border-[var(--border-soft)] bg-white p-6 space-y-5">
            <div className="space-y-1">
              <h3 className="text-base font-semibold text-[var(--ink-primary)] inline-flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-[var(--algo-accent)]" />
                藤长上界证明实验室：<MathFormula tex="\text{npl}(\text{root}) \le \lfloor\log_2(n+1)\rfloor" />
              </h3>
              <p className="text-sm sm:text-base leading-7 text-[var(--ink-secondary)]">
                拖动右侧链长度 <MathFormula tex="r" />，观察拥有该右侧链长度的<strong>最少节点左式堆</strong>结构，直观验证为何前 <MathFormula tex="r" /> 层必然完全铺满。
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-4 rounded-xl border border-[var(--border-soft)] bg-[var(--surface-subtle)] px-4 py-3 text-sm sm:text-base">
              <span className="font-semibold text-[var(--ink-primary)]">
                设定右侧链长度 <MathFormula tex="r = \text{npl}(\text{root})" />：
              </span>
              <input
                type="range"
                min={1}
                max={4}
                value={spineR}
                onChange={(e) => setSpineR(Number(e.target.value))}
                className="flex-1 min-w-[160px] h-2 accent-blue-600 cursor-pointer"
                aria-label="右侧链长度 r"
              />
              <span className="rounded-lg bg-white border border-blue-200 px-3 py-1 font-mono font-bold text-blue-900">
                r = {spineR} → 至少需 {(1 << spineR) - 1} 个内部节点
              </span>
            </div>

            <MinimalLeftistProofSvg r={spineR} />

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-sm sm:text-base">
              <div className="rounded-xl border border-blue-200 bg-blue-50/50 p-4">
                <div className="text-xs text-[var(--ink-muted)]">前 r 层满内部节点数</div>
                <div className="font-mono text-lg font-bold text-blue-900 mt-1">
                  2^{spineR} − 1 = {(1 << spineR) - 1}
                </div>
                <div className="text-xs text-[var(--ink-secondary)] mt-0.5">
                  深度 0 到 {spineR - 1} 之间不能有空缺
                </div>
              </div>
              <div className="rounded-xl border border-red-200 bg-red-50/40 p-4">
                <div className="text-xs text-[var(--ink-muted)]">深度 ≥ r 的外部节点数</div>
                <div className="font-mono text-lg font-bold text-red-900 mt-1">
                  2^{spineR} = {1 << spineR}
                </div>
                <div className="text-xs text-[var(--ink-secondary)] mt-0.5">
                  每个外部三角节点的 npl 均为 0
                </div>
              </div>
              <div className="rounded-xl border border-[var(--border-soft)] bg-[var(--surface-subtle)] p-4">
                <div className="text-xs text-[var(--ink-muted)]">反推对数上界</div>
                <div className="font-mono text-lg font-bold text-[var(--ink-primary)] mt-1">
                  r ≤ ⌊log₂(n + 1)⌋ = {spineR}
                </div>
                <div className="text-xs text-[var(--ink-secondary)] mt-0.5">
                  当 n = {(1 << spineR) - 1} 时恰好取等号
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-[var(--border-soft)] bg-[var(--surface-subtle)]/60 p-4 text-sm sm:text-base leading-8 text-[var(--ink-secondary)] space-y-2">
              <p>
                <strong>归纳与反证要点：</strong>因为 <MathFormula tex="\text{npl}(\text{root}) = r" /> 表示根节点到<strong>最近</strong>外部节点的路径长度为 <MathFormula tex="r" />，所以在深度 <MathFormula tex="0, 1, \dots, r - 1" /> 的任何位置都不可能存在空指针（否则该空节点到根的距离小于 <MathFormula tex="r" />，矛盾）。因此这棵树的前 <MathFormula tex="r" /> 层必然构成一棵完整的满二叉树：
              </p>
              <MathFormula
                display
                tex="n \ge 2^r - 1 \;\Longleftrightarrow\; 2^r \le n + 1 \;\Longleftrightarrow\; r = \text{npl}(\text{root}) \le \lfloor \log_2(n + 1) \rfloor"
              />
            </div>
          </div>

          {/* Proof 2: Flip ON vs Flip OFF counter */}
          <div className="rounded-2xl border border-[var(--border-soft)] bg-white p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-1">
                <h3 className="text-base font-semibold text-[var(--ink-primary)] inline-flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 text-red-600" />
                  为什么必须执行回溯翻转：开启翻转 vs 关闭翻转对比实验
                </h3>
                <p className="text-sm sm:text-base leading-7 text-[var(--ink-secondary)]">
                  设每次将两棵同规模堆沿右侧链融合，切换下方开关并增加合并轮次，观察右侧链长度如何分化。
                </p>
              </div>

              <div className="inline-flex rounded-xl border border-[var(--border-soft)] bg-[var(--surface-subtle)] p-1">
                <button
                  type="button"
                  onClick={() => setFlipEnabled(true)}
                  className={`rounded-lg px-3.5 py-1.5 text-sm font-semibold transition ${
                    flipEnabled ? 'bg-white text-blue-800 shadow-xs' : 'text-[var(--ink-secondary)]'
                  }`}
                >
                  开启翻转（保持左倾）
                </button>
                <button
                  type="button"
                  onClick={() => setFlipEnabled(false)}
                  className={`rounded-lg px-3.5 py-1.5 text-sm font-semibold transition ${
                    !flipEnabled ? 'bg-white text-red-800 shadow-xs' : 'text-[var(--ink-secondary)]'
                  }`}
                >
                  关闭翻转（省略修正）
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-4 rounded-xl border border-[var(--border-soft)] bg-[var(--surface-subtle)] px-4 py-3 text-sm sm:text-base">
              <span className="font-semibold text-[var(--ink-primary)]">连续倍增融合轮次 k：</span>
              <input
                type="range"
                min={0}
                max={6}
                value={flipRounds}
                onChange={(e) => setFlipRounds(Number(e.target.value))}
                className="flex-1 min-w-[160px] h-2 accent-blue-600 cursor-pointer"
                aria-label="融合轮次"
              />
              <span className="rounded-lg bg-white border border-[var(--border-soft)] px-3 py-1 font-mono font-bold text-[var(--ink-primary)]">
                k = {activeFlipRow.merges} 轮 · 堆规模 n = {activeFlipRow.nodes}
              </span>
            </div>

            {/* Side-by-side live comparison bars */}
            <div className="space-y-3">
              <div
                className={`rounded-xl border p-4 transition ${
                  flipEnabled ? 'border-blue-300 bg-blue-50/50' : 'border-[var(--border-soft)] bg-white'
                }`}
              >
                <div className="flex items-center justify-between text-sm sm:text-base">
                  <span className="font-semibold text-blue-900">
                    开启翻转（左式堆）：右侧链长度上界 <MathFormula tex="\lfloor\log_2(n+1)\rfloor" />
                  </span>
                  <span className="font-mono font-bold text-blue-800">
                    {activeFlipRow.withFlipSpine} 个节点
                  </span>
                </div>
                <div className="mt-2 h-5 w-full rounded-md bg-white border border-blue-200 overflow-hidden">
                  <div
                    className="h-full bg-blue-600 transition-all"
                    style={{ width: `${Math.max(4, (activeFlipRow.withFlipSpine / 64) * 100)}%` }}
                  />
                </div>
              </div>

              <div
                className={`rounded-xl border p-4 transition ${
                  !flipEnabled ? 'border-red-300 bg-red-50/50' : 'border-[var(--border-soft)] bg-white'
                }`}
              >
                <div className="flex items-center justify-between text-sm sm:text-base">
                  <span className="font-semibold text-red-900">
                    关闭翻转（直接拼接右侧链）：每次融合右侧链翻倍
                  </span>
                  <span className="font-mono font-bold text-red-800">
                    {activeFlipRow.withoutFlipSpine} 个节点
                  </span>
                </div>
                <div className="mt-2 h-5 w-full rounded-md bg-white border border-red-200 overflow-hidden">
                  <div
                    className="h-full bg-red-500 transition-all"
                    style={{ width: `${Math.max(4, (activeFlipRow.withoutFlipSpine / 64) * 100)}%` }}
                  />
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-[var(--border-soft)] bg-[var(--surface-subtle)]/60 p-4 text-sm sm:text-base leading-8 text-[var(--ink-secondary)]">
              <p>
                {flipEnabled
                  ? `两棵规模为 n 的左式堆原本各有约 log₂ n 的右侧链。虽然沿右侧链二路归并后长度暂时翻倍到 2 log₂ n，但阶段二沿链回溯最多只需 O(log n) 次翻转，就把较长的子堆统统甩到左侧，使新右侧链重新被压回至多 1 + log₂ n。`
                  : `如果不做回溯翻转，两棵相同规模的堆每合并一次，右侧链就会把两条链直接拼在一起（log n + log n = 2 log n，远大于 1 + log n）。连续合并 ${activeFlipRow.merges} 轮后，规模为 ${activeFlipRow.nodes} 的堆其右侧链长度已经退化到 ${activeFlipRow.withoutFlipSpine}，彻底失去对数级合并效率。`}
              </p>
            </div>
          </div>
        </div>
      }
    />
  );
}
