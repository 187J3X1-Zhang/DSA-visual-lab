import { useMemo, useState } from 'react';
import { HardDrive, Search, Plus, Trash2, Layers } from 'lucide-react';
import { AlgorithmPageShell } from '../../../components/common/AlgorithmPageShell';
import { PlaybackBar } from '../../../components/common/PlaybackBar';
import { CodePanel } from '../../../components/common/CodePanel';
import { MathFormula } from '../../../components/common/MathFormula';
import {
  BTREE_INSERT_CODE,
  BTREE_REMOVE_CODE,
  BTREE_SEARCH_CODE,
  buildBTreeFromKeys,
  generateBTreeTrace,
  type BTreeArrowHint,
  type BTreeData,
  type BTreeNodeSnap,
  type BTreeOrder,
} from '../algorithms/btreeTrace';

interface BTreePreset {
  id: string;
  label: string;
  order: BTreeOrder;
  initKeys: number[];
  op: { type: 'search' | 'insert' | 'remove'; key: number };
}

const BTREE_PRESETS: BTreePreset[] = [
  {
    id: 'cascade-overflow',
    label: '级联上溢分裂与树根增高（3 阶）',
    order: 3,
    initKeys: [10, 20, 30, 40, 50, 60],
    op: { type: 'insert', key: 70 },
  },
  {
    id: 'underflow-left',
    label: '下溢向左兄弟借键 #1L（4 阶）',
    order: 4,
    initKeys: [10, 20, 30, 40, 5, 15, 25],
    op: { type: 'remove', key: 40 },
  },
  {
    id: 'underflow-right',
    label: '下溢向右兄弟借键 #1R（4 阶）',
    order: 4,
    initKeys: [10, 20, 30, 40, 50, 60],
    op: { type: 'remove', key: 10 },
  },
  {
    id: 'cascade-merge-root',
    label: '级联下溢合并与树根坍塌 #2→#0（3 阶）',
    order: 3,
    initKeys: [10, 20, 30, 40, 50, 60, 70],
    op: { type: 'remove', key: 10 },
  },
  {
    id: 'internal-remove',
    label: '5 阶内部节点删除与后继替换',
    order: 5,
    initKeys: [10, 20, 30, 40, 50, 60, 70, 80, 90, 25, 35, 45, 55, 65],
    op: { type: 'remove', key: 40 },
  },
];

const KEY_CELL_W = 50;
const EMPTY_NODE_W = 86;
const NODE_H = 46;
const ROW_GAP = 122;
const SIBLING_GAP = 30;

interface NodeLayout {
  x: number;
  y: number;
  w: number;
  cx: number;
  cy: number;
}

function layoutBTree(nodes: BTreeNodeSnap[], rootId: number): {
  positions: Map<number, NodeLayout>;
  width: number;
  height: number;
  maxDepth: number;
} {
  const nodeMap = new Map<number, BTreeNodeSnap>();
  let maxDepth = 0;
  for (const nd of nodes) {
    nodeMap.set(nd.id, nd);
    if (nd.depth > maxDepth) maxDepth = nd.depth;
  }

  const boxWidth = (nd: BTreeNodeSnap) =>
    nd.keys.length === 0 ? EMPTY_NODE_W : nd.keys.length * KEY_CELL_W;
  const subW = new Map<number, number>();

  const measure = (id: number): number => {
    const nd = nodeMap.get(id);
    if (!nd) return 0;
    const ownW = boxWidth(nd);
    const nonNullChildren = nd.childIds.filter((c): c is number => c !== null);
    if (nonNullChildren.length === 0) {
      subW.set(id, ownW);
      return ownW;
    }
    let childrenSum = 0;
    for (let i = 0; i < nonNullChildren.length; i++) {
      childrenSum += measure(nonNullChildren[i]);
      if (i > 0) childrenSum += SIBLING_GAP;
    }
    const total = Math.max(ownW, childrenSum);
    subW.set(id, total);
    return total;
  };

  const rootWidth = measure(rootId);
  const padX = 56;
  const padTop = 62;
  const padBottom = 64;
  const positions = new Map<number, NodeLayout>();

  const place = (id: number, leftX: number, depth: number) => {
    const nd = nodeMap.get(id);
    if (!nd) return;
    const w = boxWidth(nd);
    const sw = subW.get(id) ?? w;
    const x = leftX + (sw - w) / 2;
    const y = padTop + depth * ROW_GAP;
    positions.set(id, { x, y, w, cx: x + w / 2, cy: y + NODE_H / 2 });

    const nonNullChildren = nd.childIds.filter((c): c is number => c !== null);
    if (nonNullChildren.length === 0) return;

    let childrenSum = 0;
    for (let i = 0; i < nonNullChildren.length; i++) {
      childrenSum += subW.get(nonNullChildren[i]) ?? KEY_CELL_W;
      if (i > 0) childrenSum += SIBLING_GAP;
    }
    let curX = leftX + (sw - childrenSum) / 2;
    for (const cid of nonNullChildren) {
      const cw = subW.get(cid) ?? KEY_CELL_W;
      place(cid, curX, depth + 1);
      curX += cw + SIBLING_GAP;
    }
  };

  place(rootId, padX, 0);

  return {
    positions,
    width: Math.max(580, rootWidth + padX * 2),
    height: Math.max(250, padTop + maxDepth * ROW_GAP + NODE_H + padBottom),
    maxDepth,
  };
}

function renderBTreeSvg(
  nodes: BTreeNodeSnap[],
  rootId: number,
  arrowHints: BTreeArrowHint[],
  showExternals: boolean,
) {
  const { positions, width, height } = layoutBTree(nodes, rootId);
  const nodeMap = new Map<number, BTreeNodeSnap>();
  for (const nd of nodes) nodeMap.set(nd.id, nd);

  const arrowColorMap: Record<BTreeArrowHint['tone'], { stroke: string; bg: string; text: string }> = {
    teal: { stroke: '#1d4ed8', bg: '#eff6ff', text: '#1e3a8a' },
    amber: { stroke: '#dc2626', bg: '#fef2f2', text: '#b91c1c' },
    emerald: { stroke: '#2563eb', bg: '#eff6ff', text: '#1e40af' },
    blue: { stroke: '#1e40af', bg: '#dbeafe', text: '#1e3a8a' },
    rose: { stroke: '#dc2626', bg: '#fef2f2', text: '#b91c1c' },
  };

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="w-full h-auto block select-none"
      style={{ maxHeight: '480px' }}
    >
      <defs>
        {(['teal', 'amber', 'emerald', 'blue', 'rose'] as const).map((tone) => (
          <marker
            key={tone}
            id={`btree-arr-${tone}`}
            viewBox="0 0 10 10"
            refX="8"
            refY="5"
            markerWidth="7"
            markerHeight="7"
            orient="auto-start-reverse"
          >
            <path d="M 0 1 L 10 5 L 0 9 z" fill={arrowColorMap[tone].stroke} />
          </marker>
        ))}
      </defs>

      {/* Parent-to-child edges from exact branch socket */}
      {nodes.map((nd) => {
        const lay = positions.get(nd.id);
        if (!lay) return null;
        const numKeys = Math.max(1, nd.keys.length);
        return nd.childIds.map((cid, idx) => {
          const anchorX =
            nd.keys.length === 0
              ? lay.cx
              : lay.x + (idx / numKeys) * lay.w;
          const anchorY = lay.y + NODE_H;

          if (cid === null) {
            if (!showExternals) return null;
            const extY = anchorY + 28;
            return (
              <g key={`ext-${nd.id}-${idx}`}>
                <line
                  x1={anchorX}
                  y1={anchorY}
                  x2={anchorX}
                  y2={extY - 5}
                  stroke="#cbd5e1"
                  strokeWidth="1.6"
                  strokeDasharray="3 2"
                />
                <rect
                  x={anchorX - 5}
                  y={extY - 5}
                  width="10"
                  height="10"
                  rx="2"
                  fill="#e2e8f0"
                  stroke="#94a3b8"
                  strokeWidth="1.2"
                />
              </g>
            );
          }

          const cLay = positions.get(cid);
          if (!cLay) return null;
          return (
            <line
              key={`edge-${nd.id}-${cid}-${idx}`}
              x1={anchorX}
              y1={anchorY}
              x2={cLay.cx}
              y2={cLay.y}
              stroke="#94a3b8"
              strokeWidth="2.2"
              strokeLinecap="round"
            />
          );
        });
      })}

      {/* Action curved arrows */}
      {arrowHints.map((ah, idx) => {
        const pFrom = positions.get(ah.fromNodeId);
        const pTo = positions.get(ah.toNodeId);
        if (!pFrom || !pTo) return null;
        const c = arrowColorMap[ah.tone];
        const sx = pFrom.cx;
        const sy = pFrom.y < pTo.y ? pFrom.y + NODE_H + 2 : pFrom.y - 2;
        const ex = pTo.cx;
        const ey = pFrom.y < pTo.y ? pTo.y - 4 : pTo.y + NODE_H + 4;
        const mx = (sx + ex) / 2;
        const my = (sy + ey) / 2;
        const bendX = Math.abs(sx - ex) < 16 ? 44 : (sx < ex ? -26 : 26);
        const bendY = pFrom.y === pTo.y ? -40 : 0;
        const cx = mx + bendX;
        const cy = my + bendY;
        const labelW = Math.max(82, ah.label.length * 13 + 22);

        return (
          <g key={`hint-${idx}`}>
            <path
              d={`M ${sx.toFixed(1)} ${sy.toFixed(1)} Q ${cx.toFixed(1)} ${cy.toFixed(1)} ${ex.toFixed(1)} ${ey.toFixed(1)}`}
              fill="none"
              stroke={c.stroke}
              strokeWidth="2.6"
              strokeDasharray="6 3"
              markerEnd={`url(#btree-arr-${ah.tone})`}
            />
            <rect
              x={cx - labelW / 2}
              y={cy - 13}
              width={labelW}
              height="26"
              rx="13"
              fill={c.bg}
              stroke={c.stroke}
              strokeWidth="1.4"
            />
            <text
              x={cx}
              y={cy + 5}
              textAnchor="middle"
              fontSize="14"
              fontWeight="700"
              fill={c.text}
              fontFamily="Consolas, 'SimSun', monospace"
            >
              {ah.label}
            </text>
          </g>
        );
      })}

      {/* Multi-way B-Tree nodes */}
      {nodes.map((nd) => {
        const lay = positions.get(nd.id);
        if (!lay) return null;

        let border = '#64748b';
        let bg = '#ffffff';
        let dash: string | undefined;
        let badgeBg = '#1d4ed8';

        if (nd.status === 'visiting') {
          border = '#1d4ed8';
          bg = '#eff6ff';
          badgeBg = '#1d4ed8';
        } else if (nd.status === 'found') {
          border = '#2563eb';
          bg = '#eff6ff';
          badgeBg = '#2563eb';
        } else if (nd.status === 'overflow') {
          border = '#dc2626';
          bg = '#fef2f2';
          badgeBg = '#dc2626';
        } else if (nd.status === 'underflow') {
          border = '#dc2626';
          bg = '#fef2f2';
          dash = '6 3';
          badgeBg = '#b91c1c';
        } else if (nd.status === 'sibling-donor') {
          border = '#2563eb';
          bg = '#dbeafe';
          badgeBg = '#1e40af';
        } else if (nd.status === 'merged' || nd.status === 'new-node') {
          border = '#1e40af';
          bg = '#eff6ff';
          badgeBg = '#1e3a8a';
        }

        const keysToShow = nd.keys.length > 0 ? nd.keys : [null];
        const tagWidth = nd.tagText ? Math.max(82, nd.tagText.length * 13 + 22) : 0;

        return (
          <g key={nd.id}>
            {/* Tag pill above node */}
            {nd.tagText && (
              <g transform={`translate(${lay.cx}, ${lay.y - 19})`}>
                <rect
                  x={-tagWidth / 2}
                  y="-13"
                  width={tagWidth}
                  height="26"
                  rx="7"
                  fill={badgeBg}
                />
                <text
                  x="0"
                  y="5"
                  textAnchor="middle"
                  fontSize="14"
                  fontWeight="700"
                  fill="#ffffff"
                  fontFamily="Consolas, 'SimSun', monospace"
                >
                  {nd.tagText}
                </text>
              </g>
            )}

            {/* Node outer box */}
            <rect
              x={lay.x}
              y={lay.y}
              width={lay.w}
              height={NODE_H}
              rx="9"
              fill={bg}
              stroke={border}
              strokeWidth={nd.status === 'normal' ? 2.2 : 3}
              strokeDasharray={dash}
            />

            {/* Individual key cells */}
            {keysToShow.map((k, kIdx) => {
              const cellW = nd.keys.length === 0 ? lay.w : KEY_CELL_W;
              const cellX = lay.x + kIdx * cellW;
              const isHi = nd.highlightKeyIndex === kIdx && k !== null;
              return (
                <g key={kIdx}>
                  {isHi && (
                    <rect
                      x={cellX + 2.5}
                      y={lay.y + 2.5}
                      width={cellW - 5}
                      height={NODE_H - 5}
                      rx="6"
                      fill={
                        nd.status === 'overflow'
                          ? '#fecaca'
                          : nd.status === 'sibling-donor'
                            ? '#bfdbfe'
                            : '#dbeafe'
                      }
                    />
                  )}
                  {kIdx > 0 && (
                    <line
                      x1={cellX}
                      y1={lay.y + 5}
                      x2={cellX}
                      y2={lay.y + NODE_H - 5}
                      stroke="#cbd5e1"
                      strokeWidth="1.6"
                    />
                  )}
                  <text
                    x={cellX + cellW / 2}
                    y={lay.y + NODE_H / 2 + 5.5}
                    textAnchor="middle"
                    fontSize={k === null ? '14' : '16.5'}
                    fontWeight="700"
                    fill={k === null ? '#b91c1c' : '#0f172a'}
                    fontFamily="Consolas, 'SimSun', monospace"
                  >
                    {k === null ? '缺键(0)' : k}
                  </text>
                </g>
              );
            })}

            {/* Downward branch socket dots */}
            {nd.keys.length > 0 &&
              Array.from({ length: nd.keys.length + 1 }, (_, sIdx) => {
                const sx = lay.x + sIdx * KEY_CELL_W;
                return (
                  <circle
                    key={`sock-${sIdx}`}
                    cx={sx}
                    cy={lay.y + NODE_H}
                    r="3.5"
                    fill="#ffffff"
                    stroke={border}
                    strokeWidth="1.8"
                  />
                );
              })}
          </g>
        );
      })}
    </svg>
  );
}

export function BTreeModule() {
  const [order, setOrder] = useState<BTreeOrder>(BTREE_PRESETS[0].order);
  const [activePresetId, setActivePresetId] = useState<string>(BTREE_PRESETS[0].id);
  const [baseTree, setBaseTree] = useState<BTreeData>(() =>
    buildBTreeFromKeys(BTREE_PRESETS[0].order, BTREE_PRESETS[0].initKeys),
  );
  const [activeOp, setActiveOp] = useState<{ type: 'search' | 'insert' | 'remove'; key: number }>(
    BTREE_PRESETS[0].op,
  );
  const [inputKey, setInputKey] = useState('35');
  const [showExternals, setShowExternals] = useState(true);

  const [stepIndex, setStepIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [speedMs, setSpeedMs] = useState(950);

  // Proof Lab states: N (log10 exponent 2..9) and b (3..512)
  const [log10N, setLog10N] = useState(9);
  const [labOrderB, setLabOrderB] = useState(256);

  const traceResult = useMemo(
    () => generateBTreeTrace(baseTree, activeOp),
    [baseTree, activeOp],
  );

  const steps = traceResult.steps;
  const safeIdx = Math.min(stepIndex, Math.max(0, steps.length - 1));
  const step = steps[safeIdx];

  const minWays = Math.ceil(order / 2);

  const handleSelectPreset = (preset: BTreePreset) => {
    setIsPlaying(false);
    setOrder(preset.order);
    setActivePresetId(preset.id);
    setBaseTree(buildBTreeFromKeys(preset.order, preset.initKeys));
    setActiveOp(preset.op);
    setStepIndex(0);
  };

  const handleOrderChange = (nextOrder: BTreeOrder) => {
    setIsPlaying(false);
    setOrder(nextOrder);
    setActivePresetId('custom-order');
    const seedKeys =
      nextOrder === 3
        ? [10, 20, 30, 40, 50, 60]
        : nextOrder === 4
          ? [10, 20, 30, 40, 50, 60, 70]
          : [10, 20, 30, 40, 50, 60, 70, 80, 90, 25];
    setBaseTree(buildBTreeFromKeys(nextOrder, seedKeys));
    setActiveOp({ type: 'search', key: 30 });
    setStepIndex(0);
  };

  const handleLiveOp = (type: 'search' | 'insert' | 'remove') => {
    const parsed = Number.parseInt(inputKey.trim(), 10);
    if (Number.isNaN(parsed)) return;
    setIsPlaying(false);
    setActivePresetId('custom');
    setBaseTree(traceResult.finalData);
    setActiveOp({ type, key: parsed });
    setStepIndex(0);
  };

  // Proof Lab calculations
  const labMetrics = useMemo(() => {
    const N = Math.round(Math.pow(10, log10N));
    const b = Math.max(3, labOrderB);
    const a = Math.ceil(b / 2);
    const hMinExact = Math.log(N + 1) / Math.log(b);
    const hMinInt = Math.ceil(hMinExact);
    const hMaxExact = Math.log((N + 1) / 2) / Math.log(a) + 1;
    const hMaxInt = Math.floor(hMaxExact);
    const binaryH = Math.ceil(Math.log2(N + 1));
    const ratioMin = hMinExact / Math.log2(N + 1);
    const ratioMax = hMaxExact / Math.log2(N + 1);
    return { N, a, b, hMinExact, hMinInt, hMaxExact, hMaxInt, binaryH, ratioMin, ratioMax };
  }, [log10N, labOrderB]);

  const codeLinesSource =
    step?.codeSection === 'search'
      ? BTREE_SEARCH_CODE
      : step?.codeSection === 'remove'
        ? BTREE_REMOVE_CODE
        : BTREE_INSERT_CODE;
  const codeTitle =
    step?.codeSection === 'search'
      ? '参考代码：BTree::search（C++）'
      : step?.codeSection === 'remove'
        ? '参考代码：BTree::solveUnderflow（C++）'
        : '参考代码：BTree::solveOverflow（C++）';

  return (
    <AlgorithmPageShell
      sectionCode="08-B1 – B5"
      title="B-树：多路平衡、上溢分裂与下溢合并"
      subtitle="B-Tree · 分级存储与磁盘页 · (a, b)-树约束 · 上溢分裂 / 下溢借键与合并"
      coreIdea="在外存（磁盘）与内存的分级存储体系中，一次磁盘读页的耗时远高于数千次内存比较。B-树通过把多个关键码紧凑地放进同一个多路节点，大幅压低树高以减少磁盘 I/O；插入导致节点越界时以中位数分裂上交，删除导致节点过空时优先向富裕兄弟借键、否则与兄弟合并，从而始终保持全部外部节点等深。"
      complexityMetrics={[
        { label: '最小树高下界', formula: '\\log_b(N+1)', note: '所有节点满载时的理想高度', tone: 'good' },
        { label: '最大树高上界', formula: '\\log_{\\lceil b/2\\rceil}\\frac{N+1}{2}+1', note: '所有节点半载时的最坏高度', tone: 'good' },
        { label: '查找磁盘 I/O', formula: 'O(\\log_b N)', note: 'b=256 时仅为二叉平衡树的 1/8~1/7', tone: 'good' },
        { label: '最坏分裂 / 合并', formula: 'O(\\log_b N)', note: '仅树根分裂增高、仅树根坍塌降高', tone: 'neutral' },
      ]}
      visualization={
        <div className="space-y-5">
          {/* Order selector + Bounds badge */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-medium text-[var(--ink-secondary)]">选择阶次 b：</span>
              {([3, 4, 5] as BTreeOrder[]).map((ord) => (
                <button
                  key={ord}
                  type="button"
                  onClick={() => handleOrderChange(ord)}
                  className={`rounded-lg border px-3.5 py-1.5 font-mono text-sm font-semibold transition ${
                    order === ord
                      ? 'border-blue-600 bg-blue-50 text-blue-900'
                      : 'border-[var(--border-soft)] bg-white text-[var(--ink-secondary)] hover:border-blue-400'
                  }`}
                >
                  {ord} 阶（({Math.ceil(ord / 2)}, {ord})-树）
                </button>
              ))}
            </div>

            <div className="inline-flex flex-wrap items-center gap-3 rounded-lg border border-[var(--border-soft)] bg-[var(--surface-subtle)] px-3.5 py-1.5 text-sm">
              <span className="text-[var(--ink-secondary)]">
                非根关键码数范围：
                <strong className="font-mono text-blue-900 ml-1">
                  [{minWays - 1}, {order - 1}]
                </strong>
              </span>
              <span className="text-[var(--border-strong)]">|</span>
              <span className="text-[var(--ink-secondary)]">
                分支数范围：
                <strong className="font-mono text-blue-900 ml-1">
                  [{minWays}, {order}]
                </strong>
              </span>
            </div>
          </div>

          {/* Curated Presets */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm text-[var(--ink-secondary)]">典型算例：</span>
            {BTREE_PRESETS.map((preset) => {
              const active = activePresetId === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => handleSelectPreset(preset)}
                  className={`rounded-lg border px-3 py-1.5 text-sm transition ${
                    active
                      ? 'border-blue-500 bg-blue-50 text-blue-900 font-semibold'
                      : 'border-[var(--border-soft)] bg-white text-[var(--ink-secondary)] hover:border-blue-400'
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>

          {/* Live interactive bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border-soft)] bg-[var(--surface-subtle)] px-4 py-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-medium text-[var(--ink-secondary)]">交互操作（基于当前终态树）：</span>
              <input
                type="number"
                value={inputKey}
                onChange={(e) => setInputKey(e.target.value)}
                className="w-20 rounded-lg border border-[var(--border-strong)] bg-white px-2.5 py-1.5 font-mono text-sm text-[var(--ink-primary)] focus:border-blue-600 focus:outline-none"
                aria-label="目标关键码"
              />
              <button
                type="button"
                onClick={() => handleLiveOp('search')}
                className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-3 py-1.5 text-sm font-medium text-white hover:brightness-110 transition"
              >
                <Search className="h-3.5 w-3.5" />
                查找 search
              </button>
              <button
                type="button"
                onClick={() => handleLiveOp('insert')}
                className="inline-flex items-center gap-1.5 rounded-lg border border-blue-600 bg-blue-50 px-3 py-1.5 text-sm font-medium text-blue-900 hover:bg-blue-100 transition"
              >
                <Plus className="h-3.5 w-3.5" />
                插入 insert
              </button>
              <button
                type="button"
                onClick={() => handleLiveOp('remove')}
                className="inline-flex items-center gap-1.5 rounded-lg border border-red-500 bg-red-50 px-3 py-1.5 text-sm font-medium text-red-900 hover:bg-red-100 transition"
              >
                <Trash2 className="h-3.5 w-3.5" />
                删除 remove
              </button>
            </div>

            <label className="inline-flex items-center gap-2 text-sm text-[var(--ink-secondary)] cursor-pointer select-none">
              <input
                type="checkbox"
                checked={showExternals}
                onChange={(e) => setShowExternals(e.target.checked)}
                className="h-4 w-4 accent-[var(--algo-accent)] rounded"
              />
              <span>显示等深外部节点（nullptr）</span>
            </label>
          </div>

          {/* Main SVG Stage */}
          {step && (
            <div className="rounded-2xl border border-[var(--border-soft)] bg-[#f5f8fc] p-4 sm:p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold text-[var(--ink-primary)]">
                    当前操作：{activeOp.type}({activeOp.key})
                  </span>
                  {step.caseTag && (
                    <span className="rounded-full bg-blue-50 border border-blue-200 px-3 py-0.5 font-mono text-xs font-bold text-blue-800">
                      {step.caseTag}
                    </span>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-4 font-mono text-sm text-[var(--ink-secondary)]">
                  <span>树高 h = <strong className="text-[var(--ink-primary)]">{step.height}</strong></span>
                  <span>节点页访问 <strong className="text-blue-800">{step.diskIOs}</strong> 次</span>
                  <span>页内 RAM 比较 <strong className="text-[var(--ink-primary)]">{step.ramComparisons}</strong> 次</span>
                </div>
              </div>

              <div className="overflow-x-auto">
                {renderBTreeSvg(step.nodes, step.rootId, step.arrowHints, showExternals)}
              </div>

              <div className="flex flex-wrap items-center gap-4 pt-2 border-t border-[var(--border-soft)] text-xs text-[var(--ink-muted)]">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-3 w-3 rounded border-2 border-blue-600 bg-blue-50" />
                  当前访问 / 页内扫描
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-3 w-3 rounded border-2 border-red-600 bg-red-50" />
                  上溢 / 下溢违例节点
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-3 w-3 rounded border-2 border-blue-700 bg-blue-100" />
                  富裕借键兄弟
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-3 w-3 rounded border-2 border-blue-900 bg-blue-50" />
                  分裂新节点 / 合并节点
                </span>
              </div>
            </div>
          )}

          {/* Step caption */}
          {step && (
            <div className="rounded-xl border border-[var(--border-soft)] bg-white p-4 text-base leading-8 text-[var(--ink-primary)]">
              {step.caption}
            </div>
          )}

          <PlaybackBar
            stepIndex={safeIdx}
            totalSteps={steps.length}
            isPlaying={isPlaying}
            speedMs={speedMs}
            onStepChange={setStepIndex}
            onPlayingChange={setIsPlaying}
            onReset={() => setStepIndex(0)}
            onSpeedChange={setSpeedMs}
          />

          <CodePanel
            title={codeTitle}
            lines={codeLinesSource}
            activeLines={step?.codeLines ?? []}
            defaultOpen={false}
          />
        </div>
      }
      explanation={
        <div className="space-y-6 leading-8">
          {/* Concise legend for #1L / #1R / #2 / #0 */}
          <div className="rounded-xl border border-blue-200 bg-blue-50/45 p-4 space-y-2.5">
            <div className="text-sm font-bold text-blue-950">
              下溢修复情形代号速查（solveUnderflow）
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 text-sm leading-6">
              <div className="rounded-lg border border-blue-200/80 bg-white px-3 py-2">
                <span className="font-mono font-bold text-blue-800">#1L</span>
                <span className="ml-1.5 text-[var(--ink-secondary)]">向左富裕兄弟借键（旋转即停）</span>
              </div>
              <div className="rounded-lg border border-blue-200/80 bg-white px-3 py-2">
                <span className="font-mono font-bold text-blue-800">#1R</span>
                <span className="ml-1.5 text-[var(--ink-secondary)]">向右富裕兄弟借键（旋转即停）</span>
              </div>
              <div className="rounded-lg border border-red-200/80 bg-white px-3 py-2">
                <span className="font-mono font-bold text-red-700">#2</span>
                <span className="ml-1.5 text-[var(--ink-secondary)]">兄弟皆紧绷，拉下父分隔键合并</span>
              </div>
              <div className="rounded-lg border border-red-200/80 bg-white px-3 py-2">
                <span className="font-mono font-bold text-red-700">#0</span>
                <span className="ml-1.5 text-[var(--ink-secondary)]">合并传播至空树根，摘根降高 1 层</span>
              </div>
            </div>
          </div>

          {/* 3 Key Conceptual Difficulties */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="rounded-xl border border-[var(--border-soft)] bg-[#f8fbff] p-4 space-y-2">
              <div className="text-sm font-bold text-blue-900">
                难点 1：分支数与关键码数差 1 及树根例外
              </div>
              <p className="text-sm leading-7 text-[var(--ink-secondary)]">
                非根内部节点必须满足分支数在 <MathFormula tex="[\lceil b/2 \rceil,\, b]" />、关键码数在 <MathFormula tex="[\lceil b/2 \rceil - 1,\, b - 1]" />（永远少 1）。唯独<strong>树根例外</strong>：非空树根只需至少 <strong>1 个关键码、2 个分支</strong>（树仅 1 节点时可为 0 分支），否则空树无法起步生长。
              </p>
            </div>
            <div className="rounded-xl border border-[var(--border-soft)] bg-[#f8fbff] p-4 space-y-2">
              <div className="text-sm font-bold text-blue-900">
                难点 2：树高只在树根处改变，保持外部节点等深
              </div>
              <p className="text-sm leading-7 text-[var(--ink-secondary)]">
                与二叉树在叶端加减深度不同，B-树只在<strong>树根上溢分裂</strong>时同步增高 1 层、只在<strong>树根被合并抽空（#0）</strong>时同步降高 1 层，因此全体外部节点 <code className="font-mono">nullptr</code> 的深度在任意时刻都严格一致。
              </p>
            </div>
            <div className="rounded-xl border border-[var(--border-soft)] bg-[#f8fbff] p-4 space-y-2">
              <div className="text-sm font-bold text-red-800">
                难点 3：借键（#1L/#1R）为何必须绕道父分隔键？
              </div>
              <p className="text-sm leading-7 text-[var(--ink-secondary)]">
                不能直接把兄弟的键搬进下溢节点，否则会破坏多路搜索树的中序大小关系！正确做法是<strong>两步旋转</strong>：先将父节点夹在二者之间的分隔键下移补位，再把富裕兄弟最靠近这侧的边界键上提填回父节点。
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-4">
              <h3 className="text-lg font-semibold text-[var(--ink-primary)]">
                为什么 B-树要把“瘦高二叉树”合并为“矮胖多路树”？
              </h3>
              <p className="leading-8">
                在现代计算机的存储层次中，访问主存约需百纳秒级，而一次磁盘页（典型大小 4 KB）读写通常需要毫秒级，两者速度相差数个数量级。若把常规二叉平衡树存放在磁盘上，每沿树下降一层就可能触发一次外存 I/O，查找十亿条记录需要约 30 次磁盘读取。
              </p>
              <p className="leading-8">
                B-树将每一节点设计为恰好装满一个磁盘页，一个非根节点内有序存放 <MathFormula tex="a-1" /> 到 <MathFormula tex="b-1" /> 个关键码（其中 <MathFormula tex="a = \lceil b/2 \rceil" />）。读入一整页后，页内顺序或二分查找全部在高速内存中完成，代价几乎可以忽略，真正决定运行速度的是沿树下降的页数（即树高 <MathFormula tex="h" />）。
              </p>
            </div>
            <div className="space-y-4">
              <h3 className="text-lg font-semibold text-[var(--ink-primary)]">
                上溢分裂与下溢修复的完整流程
              </h3>
              <p className="leading-8">
                插入新键若使节点达到 <MathFormula tex="b" /> 个关键码（上溢），就从节点中位数处一分为二并把中位数推向父节点；若父节点随之满溢则继续上溯，直到某一层吸收成功或根节点分裂诞生新根。
              </p>
              <p className="leading-8">
                删除内部节点的关键码时，先用其右子树最左下方的直接后继替换它，统一转化为叶节点删除。若叶节点关键码数跌破 <MathFormula tex="a-1" />（下溢），先检查左右兄弟是否有多余关键码可通过父分隔键借用（<strong>#1L / #1R</strong>）；若均不富裕，则将父节点夹在中间的分隔键拉下来与相邻兄弟三者合并（<strong>#2</strong>），直至满足下限或摘除空树根（<strong>#0</strong>）。
              </p>
            </div>
          </div>
        </div>
      }
      complexityLab={
        <div className="rounded-2xl border border-[var(--border-soft)] bg-white p-6 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-soft)] pb-3.5">
            <div className="inline-flex items-center gap-2 text-base font-semibold text-[var(--ink-primary)]">
              <HardDrive className="h-5 w-5 text-[var(--algo-accent)]" />
              B-树高度上下界与分级存储实验室
            </div>
            <span className="font-mono text-sm text-blue-800 bg-blue-50 border border-blue-200 px-3 py-1 rounded-full">
              N = {labMetrics.N.toLocaleString()} · b = {labMetrics.b}（a = {labMetrics.a}）
            </span>
          </div>

          {/* Sliders */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="rounded-xl border border-[var(--border-soft)] bg-[#f5f8fc] p-4 space-y-3">
              <div className="flex items-center justify-between text-sm">
                <span className="font-semibold text-[var(--ink-primary)]">关键码总数 N（对数刻度）</span>
                <span className="font-mono font-bold text-blue-800">
                  10<sup>{log10N}</sup> = {labMetrics.N.toLocaleString()}
                </span>
              </div>
              <input
                type="range"
                min={2}
                max={9}
                step={1}
                value={log10N}
                onChange={(e) => setLog10N(Number(e.target.value))}
                className="w-full h-2 accent-[var(--algo-accent)] cursor-pointer"
                aria-label="关键码规模 N"
              />
              <div className="flex flex-wrap gap-1.5">
                {[3, 5, 6, 8, 9].map((exp) => (
                  <button
                    key={exp}
                    type="button"
                    onClick={() => setLog10N(exp)}
                    className={`rounded-md border px-2.5 py-1 font-mono text-xs transition ${
                      log10N === exp
                        ? 'bg-blue-700 text-white border-blue-700'
                        : 'bg-white text-[var(--ink-secondary)] border-[var(--border-soft)]'
                    }`}
                  >
                    10<sup>{exp}</sup>
                  </button>
                ))}
              </div>
            </div>

            <div className="rounded-xl border border-[var(--border-soft)] bg-[#f5f8fc] p-4 space-y-3">
              <div className="flex items-center justify-between text-sm">
                <span className="font-semibold text-[var(--ink-primary)]">B-树阶次 b（每页最大分支数）</span>
                <span className="font-mono font-bold text-blue-800">
                  b = {labMetrics.b}，最小分支 a = {labMetrics.a}
                </span>
              </div>
              <input
                type="range"
                min={3}
                max={512}
                step={1}
                value={labOrderB}
                onChange={(e) => setLabOrderB(Number(e.target.value))}
                className="w-full h-2 accent-[var(--algo-accent)] cursor-pointer"
                aria-label="B-树阶次 b"
              />
              <div className="flex flex-wrap gap-1.5">
                {[3, 4, 16, 64, 256, 512].map((bVal) => (
                  <button
                    key={bVal}
                    type="button"
                    onClick={() => setLabOrderB(bVal)}
                    className={`rounded-md border px-2.5 py-1 font-mono text-xs transition ${
                      labOrderB === bVal
                        ? 'bg-blue-700 text-white border-blue-700'
                        : 'bg-white text-[var(--ink-secondary)] border-[var(--border-soft)]'
                    }`}
                  >
                    b={bVal}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Visual Height Comparison Bars */}
          <div className="rounded-xl border border-[var(--border-soft)] bg-[#f5f8fc] p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
              <span className="font-semibold text-[var(--ink-primary)]">
                树高与最坏磁盘访问次数直观对比（越短代表外存 I/O 越少）
              </span>
              <span className="font-mono text-xs text-blue-800">
                相对二叉平衡树高度压缩比：{(labMetrics.ratioMin * 100).toFixed(1)}% ～ {(labMetrics.ratioMax * 100).toFixed(1)}%
              </span>
            </div>

            {[
              {
                label: '常规二叉平衡树（AVL / RBT）',
                value: labMetrics.binaryH,
                detail: (
                  <>
                    约 <MathFormula tex={`\\lceil\\log_2(N+1)\\rceil = ${labMetrics.binaryH}`} /> 层
                  </>
                ),
                color: 'bg-slate-600',
              },
              {
                label: `${labMetrics.b} 阶 B-树最瘦上界（半载）`,
                value: labMetrics.hMaxInt,
                detail: (
                  <>
                    <MathFormula tex={`\\le \\log_{${labMetrics.a}}\\frac{N+1}{2} + 1 \\approx ${labMetrics.hMaxExact.toFixed(2)}`} />
                    （至多 {labMetrics.hMaxInt} 层）
                  </>
                ),
                color: 'bg-red-600',
              },
              {
                label: `${labMetrics.b} 阶 B-树最胖下界（满载）`,
                value: labMetrics.hMinInt,
                detail: (
                  <>
                    <MathFormula tex={`\\ge \\log_{${labMetrics.b}}(N+1) \\approx ${labMetrics.hMinExact.toFixed(2)}`} />
                    （至少 {labMetrics.hMinInt} 层）
                  </>
                ),
                color: 'bg-blue-600',
              },
            ].map((bar) => {
              const pct = Math.max(8, Math.min(100, (bar.value / Math.max(1, labMetrics.binaryH)) * 100));
              return (
                <div key={bar.label} className="space-y-1.5">
                  <div className="flex flex-wrap justify-between gap-2 text-sm">
                    <span className="font-medium text-[var(--ink-primary)]">{bar.label}</span>
                    <span className="text-xs sm:text-sm text-[var(--ink-secondary)]">
                      {bar.detail}
                    </span>
                  </div>
                  <div className="h-7 w-full rounded-lg bg-slate-200/70 overflow-hidden">
                    <div
                      className={`h-full ${bar.color} text-white font-mono text-xs font-bold flex items-center px-3 transition-all duration-300`}
                      style={{ width: `${pct}%` }}
                    >
                      {bar.value} 层
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Mathematical derivation + Storage hierarchy table */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="rounded-xl border border-[var(--border-soft)] bg-white p-5 space-y-3 text-sm sm:text-base leading-8 text-[var(--ink-secondary)]">
              <div className="font-semibold text-[var(--ink-primary)] inline-flex items-center gap-1.5">
                <Layers className="h-4 w-4 text-[var(--algo-accent)]" />
                借助外部节点计数的树高推导
              </div>
              <p>
                含 <MathFormula tex="N" /> 个关键码的 B-树共有恰好 <MathFormula tex="N+1" /> 个处于最底层（深度为 <MathFormula tex="h" />）的外部节点。
              </p>
              <p>
                <strong>最矮（满载）：</strong>每层分支均达上限 <MathFormula tex="b" />，故 <MathFormula tex="N + 1 \le b^h" />，得下界：
              </p>
              <MathFormula display tex="h \;\ge\; \log_b(N + 1)" />
              <p>
                <strong>最高（半载）：</strong>树根至少 2 路分支，其余内部节点至少 <MathFormula tex="a = \lceil b/2 \rceil" /> 路分支，故 <MathFormula tex="N + 1 \ge 2 \cdot a^{h-1}" />，得上界：
              </p>
              <MathFormula display tex="h \;\le\; \log_{\lceil b/2 \rceil}\frac{N + 1}{2} + 1" />
              <p>
                当 <MathFormula tex="b = 256, a = 128" /> 时，因为 <MathFormula tex="\log_2 256 = 8" /> 且 <MathFormula tex="\log_2 128 = 7" />，B-树高度被稳定夹在常规二叉平衡树的 <MathFormula tex="1/8" /> 到 <MathFormula tex="1/7" /> 之间。
              </p>
            </div>

            <div className="rounded-xl border border-[var(--border-soft)] bg-white p-5 space-y-3 text-sm sm:text-base leading-8 text-[var(--ink-secondary)]">
              <div className="font-semibold text-[var(--ink-primary)]">
                分级存储访问延迟参照（为何宁可多做千次内存比较）
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm leading-6 border-collapse">
                  <thead className="bg-[var(--surface-subtle)] text-[var(--ink-secondary)]">
                    <tr>
                      <th className="px-3 py-2 font-semibold">存储层级</th>
                      <th className="px-3 py-2 font-semibold">典型延迟</th>
                      <th className="px-3 py-2 font-semibold">传输粒度</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-soft)] font-mono">
                    <tr>
                      <td className="px-3 py-2 font-sans text-[var(--ink-primary)]">CPU 寄存器</td>
                      <td className="px-3 py-2">~0.3 ns</td>
                      <td className="px-3 py-2">8 B</td>
                    </tr>
                    <tr>
                      <td className="px-3 py-2 font-sans text-[var(--ink-primary)]">SRAM 高速缓存</td>
                      <td className="px-3 py-2">4 – 75 ns</td>
                      <td className="px-3 py-2">64 B（缓存行）</td>
                    </tr>
                    <tr>
                      <td className="px-3 py-2 font-sans text-[var(--ink-primary)]">DRAM 主内存</td>
                      <td className="px-3 py-2">~100 ns</td>
                      <td className="px-3 py-2">64 B</td>
                    </tr>
                    <tr className="bg-red-50/50">
                      <td className="px-3 py-2 font-sans font-semibold text-red-900">外存磁盘（Disk）</td>
                      <td className="px-3 py-2 font-semibold text-red-900">~10 ms（10⁷ ns）</td>
                      <td className="px-3 py-2 font-semibold text-red-900">4 KB（页）</td>
                    </tr>
                  </tbody>
                </table>
              </div>
              <p>
                主存与磁盘的速度差距达到五个数量级（相当于 1 秒与数天之比）。对 <MathFormula tex="10^9" /> 规模的数据，256 阶 B-树将查找所需磁盘页访问从约 30 次压缩到 4 至 5 次，且树根节点可常驻内存，进一步减少一次外存 I/O。
              </p>
            </div>
          </div>
        </div>
      }
    />
  );
}
