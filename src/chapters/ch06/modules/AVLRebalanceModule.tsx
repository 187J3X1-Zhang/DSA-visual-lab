import { useMemo, useState } from 'react';
import {
  Plus,
  Trash2,
  GitCompareArrows,
  ArrowRight,
  Layers,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';
import { AlgorithmPageShell } from '../../../components/common/AlgorithmPageShell';
import { PlaybackBar } from '../../../components/common/PlaybackBar';
import { CodePanel } from '../../../components/common/CodePanel';
import { MathFormula } from '../../../components/common/MathFormula';
import { computeTreeLayout, trimSegment } from '../algorithms/treeLayout';
import {
  AVL_CODE,
  buildFibAvlNumeric,
  buildPresetAvlTree,
  generateAvlInsertTrace,
  generateAvlRemoveTrace,
  getAvlTreeHeight,
  getSubtreeIds,
  type AvlTraceResult,
  type AvlTreeSnapshot,
  type RotationCase,
  type RotationDetail,
} from '../algorithms/avlRebalanceTrace';
import { worstCaseFibRemoveRotations } from '../algorithms/avlFibTrace';
import { SvgBottomBadge, SvgPointerArrow } from '../components/TreeSvgPrimitives';

interface AvlPreset {
  id: string;
  label: string;
  hint: string;
  op: 'insert' | 'remove';
  defaultInput: string;
  build: () => AvlTraceResult;
}

const MULTI_ANCESTOR_TREE = [30, 15, 50, 10, 20, 40, 60, 35];
const FULL_T03_TREE = [30, 15, 55, 10, 20, 42, 65, 36, 48, 70];
const TIE_BREAK_TREE = [50, 30, 60, 15, 45, 55, 70, 10, 20];

const AVL_PRESETS: AvlPreset[] = [
  {
    id: 'insert-multi-lr',
    label: '插入一揽子复衡（LR，3 祖先同失衡）',
    hint: '插入 38 同时令 40、50、30 三个祖先失衡，一次 rotate(40) 使全树一揽子恢复平衡',
    op: 'insert',
    defaultInput: '38',
    build: () => generateAvlInsertTrace(buildPresetAvlTree(MULTI_ANCESTOR_TREE), 38),
  },
  {
    id: 'insert-rl-t03',
    label: '(3+4-2) 完整子树重构（RL，含 T0–T3）',
    hint: '插入 45 触发 RL 重构，直观观察 T1、T2 换挂与 T0、T3 保持不动',
    op: 'insert',
    defaultInput: '45',
    build: () => generateAvlInsertTrace(buildPresetAvlTree(FULL_T03_TREE), 45),
  },
  {
    id: 'insert-ll',
    label: '插入单旋复衡（LL，单次 zig）',
    hint: '插入 32 触发 00 型 LL 单旋，观察高度复原与 0 == BalFac(g) 提前终止',
    op: 'insert',
    defaultInput: '32',
    build: () => generateAvlInsertTrace(buildPresetAvlTree(MULTI_ANCESTOR_TREE), 32),
  },
  {
    id: 'remove-fib-cascade',
    label: '删除级联传播（fibAVL 删叶 2 次旋转至根）',
    hint: '从 12 节点的 fibAVL(4) 删除叶节点 12，触发连续两次重构一路传播至树根',
    op: 'remove',
    defaultInput: '12',
    build: () => generateAvlRemoveTrace(buildFibAvlNumeric(4), 12),
  },
  {
    id: 'remove-tie-break',
    label: '删除等高破平（TallerChild 同侧单旋即止）',
    hint: '删除 45 后节点 15 左右等高，TallerChild 取同侧 10 做单旋，新子树高度未降故提前终止',
    op: 'remove',
    defaultInput: '45',
    build: () => generateAvlRemoveTrace(buildPresetAvlTree(TIE_BREAK_TREE), 45),
  },
];

interface StaticCaseMeta {
  caseType: RotationCase;
  bitmask: string;
  turnP: 0 | 1;
  turnV: 0 | 1;
  conceptual: string;
  callText: string;
  abcOrder: [string, string, string];
  beforeNodes: { role: 'g' | 'p' | 'v'; x: number; y: number; labelDx: number }[];
  beforeEdges: [number, number][];
  beforeSubtrees: { label: string; parentIdx: number; side: 'lc' | 'rc'; moved: boolean }[];
}

const STATIC_342_CASES: Record<RotationCase, StaticCaseMeta> = {
  LL: {
    caseType: 'LL',
    bitmask: '00',
    turnP: 0,
    turnV: 0,
    conceptual: '单旋 zig(g)',
    callText: 'connect342(v, T1, p, T2, g)',
    abcOrder: ['v', 'p', 'g'],
    beforeNodes: [
      { role: 'g', x: 204, y: 42, labelDx: 30 },
      { role: 'p', x: 142, y: 100, labelDx: -30 },
      { role: 'v', x: 80, y: 158, labelDx: -30 },
    ],
    beforeEdges: [
      [0, 1],
      [1, 2],
    ],
    beforeSubtrees: [
      { label: 'T0', parentIdx: 2, side: 'lc', moved: false },
      { label: 'T1', parentIdx: 2, side: 'rc', moved: true },
      { label: 'T2', parentIdx: 1, side: 'rc', moved: true },
      { label: 'T3', parentIdx: 0, side: 'rc', moved: false },
    ],
  },
  LR: {
    caseType: 'LR',
    bitmask: '01',
    turnP: 0,
    turnV: 1,
    conceptual: '双旋 zag(p) → zig(g)',
    callText: 'connect342(p, T1, v, T2, g)',
    abcOrder: ['p', 'v', 'g'],
    beforeNodes: [
      { role: 'g', x: 204, y: 42, labelDx: 30 },
      { role: 'p', x: 92, y: 100, labelDx: -30 },
      { role: 'v', x: 148, y: 158, labelDx: 30 },
    ],
    beforeEdges: [
      [0, 1],
      [1, 2],
    ],
    beforeSubtrees: [
      { label: 'T0', parentIdx: 1, side: 'lc', moved: false },
      { label: 'T1', parentIdx: 2, side: 'lc', moved: true },
      { label: 'T2', parentIdx: 2, side: 'rc', moved: true },
      { label: 'T3', parentIdx: 0, side: 'rc', moved: false },
    ],
  },
  RL: {
    caseType: 'RL',
    bitmask: '10',
    turnP: 1,
    turnV: 0,
    conceptual: '双旋 zig(p) → zag(g)',
    callText: 'connect342(g, T1, v, T2, p)',
    abcOrder: ['g', 'v', 'p'],
    beforeNodes: [
      { role: 'g', x: 86, y: 42, labelDx: -30 },
      { role: 'p', x: 198, y: 100, labelDx: 30 },
      { role: 'v', x: 142, y: 158, labelDx: -30 },
    ],
    beforeEdges: [
      [0, 1],
      [1, 2],
    ],
    beforeSubtrees: [
      { label: 'T0', parentIdx: 0, side: 'lc', moved: false },
      { label: 'T1', parentIdx: 2, side: 'lc', moved: true },
      { label: 'T2', parentIdx: 2, side: 'rc', moved: true },
      { label: 'T3', parentIdx: 1, side: 'rc', moved: false },
    ],
  },
  RR: {
    caseType: 'RR',
    bitmask: '11',
    turnP: 1,
    turnV: 1,
    conceptual: '单旋 zag(g)',
    callText: 'connect342(g, T1, p, T2, v)',
    abcOrder: ['g', 'p', 'v'],
    beforeNodes: [
      { role: 'g', x: 86, y: 42, labelDx: -30 },
      { role: 'p', x: 148, y: 100, labelDx: 30 },
      { role: 'v', x: 210, y: 158, labelDx: 30 },
    ],
    beforeEdges: [
      [0, 1],
      [1, 2],
    ],
    beforeSubtrees: [
      { label: 'T0', parentIdx: 0, side: 'lc', moved: false },
      { label: 'T1', parentIdx: 1, side: 'lc', moved: true },
      { label: 'T2', parentIdx: 2, side: 'lc', moved: true },
      { label: 'T3', parentIdx: 2, side: 'rc', moved: false },
    ],
  },
};

function formatSubtreeHint(keys: number[]): string {
  if (keys.length === 0) return '空';
  if (keys.length <= 2) return keys.join(',');
  return `${keys[0]}..${keys[keys.length - 1]}`;
}

interface Connect342PanelProps {
  activeRotation: RotationDetail | null;
  operation: 'insert' | 'remove';
  selectedCase: RotationCase;
  onSelectCase: (c: RotationCase) => void;
}

function Connect342DiagramPanel({
  activeRotation,
  operation,
  selectedCase,
  onSelectCase,
}: Connect342PanelProps) {
  const displayCase: RotationCase = activeRotation ? activeRotation.caseType : selectedCase;
  const spec = STATIC_342_CASES[displayCase];

  const keyForRole = (role: 'g' | 'p' | 'v'): string => {
    if (!activeRotation) return role;
    if (role === 'g') return String(activeRotation.gKey);
    if (role === 'p') return String(activeRotation.pKey);
    return String(activeRotation.vKey);
  };

  const aDisplay = activeRotation ? `${activeRotation.aKey}` : spec.abcOrder[0];
  const bDisplay = activeRotation ? `${activeRotation.bKey}` : spec.abcOrder[1];
  const cDisplay = activeRotation ? `${activeRotation.cKey}` : spec.abcOrder[2];

  const subHint = (idx: 0 | 1 | 2 | 3): string | null => {
    if (!activeRotation) return null;
    const arr =
      idx === 0
        ? activeRotation.t0Keys
        : idx === 1
          ? activeRotation.t1Keys
          : idx === 2
            ? activeRotation.t2Keys
            : activeRotation.t3Keys;
    return formatSubtreeHint(arr);
  };

  // Determine whether subtree height dropped compared to pre-operation height
  const heightChanged = activeRotation
    ? operation === 'insert'
      ? {
          text: `重构前高 ${activeRotation.heightBefore} → 重构后 ${activeRotation.heightAfter}（已复原，可止）`,
          propagates: false,
        }
      : activeRotation.balFacAfter !== 0
        ? {
            text: `重构前高 ${activeRotation.heightBefore} → 重构后 ${activeRotation.heightAfter}（高度未降，可止）`,
            propagates: false,
          }
        : {
            text: `重构前高 ${activeRotation.heightBefore} → 重构后 ${activeRotation.heightAfter}（较删前降 1，需继续上溯）`,
            propagates: true,
          }
    : null;

  return (
    <div className="rounded-xl border border-blue-200/80 bg-white p-4 space-y-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <GitCompareArrows className="h-4 w-4 text-blue-700" />
          <span className="text-sm font-semibold text-[var(--ink-primary)]">
            {activeRotation
              ? `当前重构解析：编码 (${activeRotation.turnP} << 1) | ${activeRotation.turnV} = ${activeRotation.bitmask}（${activeRotation.caseType} 型）`
              : '(3+4-2) 统一重构与 2-bit 拐向编码速查（点击切换四种构型）'}
          </span>
        </div>

        <div className="inline-flex rounded-lg border border-[var(--border-soft)] bg-[var(--surface-subtle)] p-0.5">
          {(['LL', 'LR', 'RL', 'RR'] as RotationCase[]).map((c) => {
            const isSelected = displayCase === c;
            const meta = STATIC_342_CASES[c];
            return (
              <button
                key={c}
                type="button"
                disabled={Boolean(activeRotation)}
                onClick={() => onSelectCase(c)}
                className={`rounded-md px-2.5 py-1 font-mono text-xs transition ${
                  isSelected
                    ? 'bg-white text-blue-900 font-bold shadow-xs'
                    : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] disabled:opacity-45'
                }`}
              >
                {meta.bitmask} {c}
              </button>
            );
          })}
        </div>
      </div>

      {/* Bitmask & Live Height-Change Badge Strip */}
      <div className="flex flex-wrap items-center gap-2.5 rounded-lg border border-[var(--border-soft)] bg-[#f5f8fc] px-3.5 py-2.5 text-xs sm:text-sm font-mono">
        <span className="rounded bg-white border border-[var(--border-soft)] px-2 py-0.5 text-[var(--ink-secondary)]">
          TurnP = {spec.turnP} ({spec.turnP === 0 ? '左' : '右'})
        </span>
        <span className="rounded bg-white border border-[var(--border-soft)] px-2 py-0.5 text-[var(--ink-secondary)]">
          TurnV = {spec.turnV} ({spec.turnV === 0 ? '左' : '右'})
        </span>
        <span className="rounded bg-blue-50 border border-blue-200 px-2 py-0.5 font-semibold text-blue-900">
          概念旋转：{activeRotation ? activeRotation.conceptualOps : spec.conceptual}
        </span>
        <span className="rounded bg-white border border-blue-200 px-2 py-0.5 font-semibold text-blue-800">
          {activeRotation
            ? `connect342(${activeRotation.aKey}, T1, ${activeRotation.bKey}, T2, ${activeRotation.cKey})`
            : spec.callText}
        </span>
        {heightChanged && (
          <span
            className={`rounded border px-2.5 py-0.5 font-semibold ${
              heightChanged.propagates
                ? 'border-red-300 bg-red-50 text-red-800'
                : 'border-blue-300 bg-blue-100 text-blue-900'
            }`}
          >
            {heightChanged.text}
          </span>
        )}
        {activeRotation?.usedTieBreak && (
          <span className="rounded border border-red-300 bg-red-50 px-2.5 py-0.5 font-semibold text-red-800">
            BalFac(p)=0 · 同侧破平单旋保高
          </span>
        )}
      </div>

      {/* Side-by-side Before vs After SVG */}
      <div className="grid grid-cols-1 lg:grid-cols-11 gap-3 items-center">
        {/* Before SVG (290 x 250) */}
        <div className="lg:col-span-5 rounded-xl border border-[var(--border-soft)] bg-[#f5f8fc] p-2.5 overflow-x-auto">
          <div className="text-center text-xs font-medium text-[var(--ink-muted)] mb-1">
            重构前：沿更高孩子确定 g → p → v
          </div>
          <svg width="290" height="250" viewBox="0 0 290 250" className="mx-auto block max-w-full h-auto">
            <defs>
              <marker id="rot-arrow-red" markerWidth="7" markerHeight="7" refX="5" refY="3.5" orient="auto">
                <path d="M 0 0.5 L 6.5 3.5 L 0 6.5 z" fill="#dc2626" />
              </marker>
            </defs>

            {/* Subtree triangles T0..T3 */}
            {spec.beforeSubtrees.map((st, idx) => {
              const parent = spec.beforeNodes[st.parentIdx];
              const dx = st.side === 'lc' ? -36 : 36;
              const tx = parent.x + dx;
              const ty = parent.y + 44;
              const hint = subHint(idx as 0 | 1 | 2 | 3);
              return (
                <g key={st.label}>
                  <line
                    x1={parent.x}
                    y1={parent.y + 18}
                    x2={tx}
                    y2={ty - 12}
                    stroke={st.moved ? '#1d4ed8' : '#94a3b8'}
                    strokeWidth={st.moved ? 2.2 : 1.6}
                    strokeDasharray={st.moved ? '4 3' : undefined}
                  />
                  <polygon
                    points={`${tx},${ty - 12} ${tx - 20},${ty + 18} ${tx + 20},${ty + 18}`}
                    fill={st.moved ? '#dbeafe' : '#f1f5f9'}
                    stroke={st.moved ? '#1d4ed8' : '#94a3b8'}
                    strokeWidth={1.6}
                    strokeDasharray={st.moved ? undefined : '3 2'}
                  />
                  <text
                    x={tx}
                    y={ty + 13}
                    textAnchor="middle"
                    fontSize="14"
                    fontWeight="700"
                    fontFamily="Consolas, 'SimSun', monospace"
                    fill={st.moved ? '#1e3a8a' : '#475569'}
                  >
                    {st.label}
                  </text>
                  {hint && (
                    <text
                      x={tx}
                      y={ty + 35}
                      textAnchor="middle"
                      fontSize="13.5"
                      fontFamily="Consolas, 'SimSun', monospace"
                      fill="#475569"
                    >
                      {hint}
                    </text>
                  )}
                </g>
              );
            })}

            {/* g-p-v edges */}
            {spec.beforeEdges.map(([u, v]) => {
              const a = spec.beforeNodes[u];
              const b = spec.beforeNodes[v];
              return (
                <line
                  key={`${u}-${v}`}
                  x1={a.x}
                  y1={a.y}
                  x2={b.x}
                  y2={b.y}
                  stroke="#334866"
                  strokeWidth={2.4}
                />
              );
            })}

            {/* Curved conceptual zig/zag direction arc around g */}
            {displayCase === 'LL' && (
              <path
                d="M 164 24 Q 204 4 238 30"
                fill="none"
                stroke="#dc2626"
                strokeWidth={2.2}
                markerEnd="url(#rot-arrow-red)"
              />
            )}
            {displayCase === 'RR' && (
              <path
                d="M 126 24 Q 86 4 52 30"
                fill="none"
                stroke="#dc2626"
                strokeWidth={2.2}
                markerEnd="url(#rot-arrow-red)"
              />
            )}
            {displayCase === 'LR' && (
              <>
                <path
                  d="M 122 86 Q 92 66 64 90"
                  fill="none"
                  stroke="#dc2626"
                  strokeWidth={2}
                  markerEnd="url(#rot-arrow-red)"
                />
                <path
                  d="M 164 24 Q 204 4 238 30"
                  fill="none"
                  stroke="#dc2626"
                  strokeWidth={2}
                  markerEnd="url(#rot-arrow-red)"
                />
              </>
            )}
            {displayCase === 'RL' && (
              <>
                <path
                  d="M 168 86 Q 198 66 226 90"
                  fill="none"
                  stroke="#dc2626"
                  strokeWidth={2}
                  markerEnd="url(#rot-arrow-red)"
                />
                <path
                  d="M 126 24 Q 86 4 52 30"
                  fill="none"
                  stroke="#dc2626"
                  strokeWidth={2}
                  markerEnd="url(#rot-arrow-red)"
                />
              </>
            )}

            {/* Nodes g, p, v */}
            {spec.beforeNodes.map((nd) => {
              const fill = nd.role === 'g' ? '#fee2e2' : nd.role === 'p' ? '#fef2f2' : '#dbeafe';
              const stroke = nd.role === 'g' ? '#dc2626' : nd.role === 'p' ? '#b91c1c' : '#1d4ed8';
              const txt = nd.role === 'g' ? '#991b1b' : nd.role === 'p' ? '#7f1d1d' : '#1e3a8a';
              return (
                <g key={nd.role}>
                  <circle cx={nd.x} cy={nd.y} r={21} fill={fill} stroke={stroke} strokeWidth={2.4} />
                  <text x={nd.x} y={nd.y + 5.5} textAnchor="middle" fontSize="15" fontWeight="700" fill={txt}>
                    {keyForRole(nd.role)}
                  </text>
                  <text
                    x={nd.x + nd.labelDx}
                    y={nd.y + 5}
                    textAnchor="middle"
                    fontSize="14.5"
                    fontWeight="700"
                    fontFamily="Consolas, 'SimSun', monospace"
                    fill={stroke}
                  >
                    {nd.role}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        {/* Center transition arrow */}
        <div className="lg:col-span-1 flex flex-col items-center justify-center gap-1 py-1 text-blue-700">
          <ArrowRight className="h-6 w-6 hidden lg:block" />
          <span className="font-mono text-xs font-bold text-center leading-tight">
            3+4−2
          </span>
        </div>

        {/* After SVG (364 x 248) */}
        <div className="lg:col-span-5 rounded-xl border border-blue-200 bg-blue-50/25 p-2.5 overflow-x-auto">
          <div className="text-center text-xs font-medium text-blue-900 mb-1">
            重构后：中序 (a, b, c) 就位，仅改接 T1 与 T2
          </div>
          <svg width="364" height="248" viewBox="0 0 364 248" className="mx-auto block max-w-full h-auto">
            <defs>
              <marker id="rewire-blue" markerWidth="7" markerHeight="7" refX="5" refY="3.5" orient="auto">
                <path d="M 0 0.5 L 6.5 3.5 L 0 6.5 z" fill="#1d4ed8" />
              </marker>
            </defs>

            {/* Edges b->a, b->c */}
            <line x1={182} y1={52} x2={92} y2={114} stroke="#1d4ed8" strokeWidth={2.6} />
            <line x1={182} y1={52} x2={272} y2={114} stroke="#1d4ed8" strokeWidth={2.6} />

            {/* Subtrees T0, T1, T2, T3 */}
            {[
              { label: 'T0', x: 48, y: 184, px: 92, py: 114, moved: false, note: '不动', idx: 0 as const },
              { label: 'T1', x: 136, y: 184, px: 92, py: 114, moved: true, note: 'a→rc', idx: 1 as const },
              { label: 'T2', x: 228, y: 184, px: 272, py: 114, moved: true, note: 'c→lc', idx: 2 as const },
              { label: 'T3', x: 316, y: 184, px: 272, py: 114, moved: false, note: '不动', idx: 3 as const },
            ].map((st) => {
              const hint = subHint(st.idx);
              return (
                <g key={st.label}>
                  <line
                    x1={st.px}
                    y1={st.py + 20}
                    x2={st.x}
                    y2={st.y - 16}
                    stroke={st.moved ? '#1d4ed8' : '#94a3b8'}
                    strokeWidth={st.moved ? 2.4 : 1.6}
                    strokeDasharray={st.moved ? undefined : '4 3'}
                    markerEnd={st.moved ? 'url(#rewire-blue)' : undefined}
                  />
                  <polygon
                    points={`${st.x},${st.y - 14} ${st.x - 22},${st.y + 18} ${st.x + 22},${st.y + 18}`}
                    fill={st.moved ? '#dbeafe' : '#f1f5f9'}
                    stroke={st.moved ? '#1d4ed8' : '#94a3b8'}
                    strokeWidth={1.8}
                    strokeDasharray={st.moved ? undefined : '3 2'}
                  />
                  <text
                    x={st.x}
                    y={st.y + 12}
                    textAnchor="middle"
                    fontSize="14.5"
                    fontWeight="700"
                    fontFamily="Consolas, 'SimSun', monospace"
                    fill={st.moved ? '#1e3a8a' : '#475569'}
                  >
                    {st.label}
                  </text>
                  <text
                    x={st.x}
                    y={st.y + 38}
                    textAnchor="middle"
                    fontSize="13.5"
                    fontWeight={st.moved ? '700' : '500'}
                    fontFamily="Consolas, 'SimSun', monospace"
                    fill={st.moved ? '#1d4ed8' : '#475569'}
                  >
                    {hint ? `${st.note}(${hint})` : st.note}
                  </text>
                </g>
              );
            })}

            {/* Nodes a, b, c */}
            {[
              { role: 'b', disp: bDisplay, x: 182, y: 52, fill: '#1d4ed8', stroke: '#1e3a8a', txt: '#ffffff' },
              { role: 'a', disp: aDisplay, x: 92, y: 114, fill: '#ffffff', stroke: '#1d4ed8', txt: '#1e3a8a' },
              { role: 'c', disp: cDisplay, x: 272, y: 114, fill: '#ffffff', stroke: '#1d4ed8', txt: '#1e3a8a' },
            ].map((nd) => (
              <g key={nd.role}>
                <circle cx={nd.x} cy={nd.y} r={21} fill={nd.fill} stroke={nd.stroke} strokeWidth={2.5} />
                <text x={nd.x} y={nd.y + 5.5} textAnchor="middle" fontSize="15" fontWeight="700" fill={nd.txt}>
                  {nd.disp}
                </text>
                <text
                  x={nd.x}
                  y={nd.y - 28}
                  textAnchor="middle"
                  fontSize="14.5"
                  fontWeight="700"
                  fontFamily="Consolas, 'SimSun', monospace"
                  fill="#1d4ed8"
                >
                  {nd.role}
                </text>
              </g>
            ))}
          </svg>
        </div>
      </div>
    </div>
  );
}

export function AVLRebalanceModule() {
  const [activePresetId, setActivePresetId] = useState<string>(AVL_PRESETS[0].id);
  const [traceRes, setTraceRes] = useState<AvlTraceResult>(() => AVL_PRESETS[0].build());
  const [liveTree, setLiveTree] = useState<AvlTreeSnapshot>(() => traceRes.finalTree);
  const [keyInput, setKeyInput] = useState<string>(AVL_PRESETS[0].defaultInput);
  const [stepIndex, setStepIndex] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [speedMs, setSpeedMs] = useState<number>(950);

  const [codeTab, setCodeTab] = useState<'insert' | 'remove' | 'rotate'>('insert');
  const [lookupCase, setLookupCase] = useState<RotationCase>('RL');

  // Proof lab height slider for worst-case insert vs remove comparison
  const [labH, setLabH] = useState<number>(6);

  const steps = traceRes.steps;
  const safeIdx = Math.min(stepIndex, Math.max(0, steps.length - 1));
  const step = steps[safeIdx];

  const applyPreset = (preset: AvlPreset) => {
    setIsPlaying(false);
    const res = preset.build();
    setActivePresetId(preset.id);
    setTraceRes(res);
    setLiveTree(res.finalTree);
    setKeyInput(preset.defaultInput);
    setCodeTab(preset.op);
    setStepIndex(0);
  };

  const runLiveOp = (op: 'insert' | 'remove') => {
    const val = Number(keyInput.trim());
    if (!Number.isFinite(val) || !Number.isInteger(val)) return;
    if (op === 'insert' && liveTree.size >= 18) return;
    setIsPlaying(false);
    setActivePresetId('custom');
    const res =
      op === 'insert'
        ? generateAvlInsertTrace(liveTree, val)
        : generateAvlRemoveTrace(liveTree, val);
    setTraceRes(res);
    setLiveTree(res.finalTree);
    setCodeTab(op);
    setStepIndex(0);
  };

  const layout = useMemo(() => {
    if (!step) return null;
    return computeTreeLayout(step.tree.rootId, step.tree.nodes, {
      padTop: 92,
      padX: 104,
      padBottom: 72,
      rowGap: 110,
    });
  }, [step]);

  // Highlighted T1 & T2 subtrees on the main SVG during rotation
  const subtreeHighlights = useMemo(() => {
    const t1Set = new Set<number>();
    const t2Set = new Set<number>();
    if (step?.rotation) {
      for (const id of getSubtreeIds(step.tree, step.rotation.t1Id)) t1Set.add(id);
      for (const id of getSubtreeIds(step.tree, step.rotation.t2Id)) t2Set.add(id);
    }
    return { t1Set, t2Set };
  }, [step]);

  // Build pointer tags per node for current step
  const pointerMap = useMemo(() => {
    const map = new Map<number, { label: string; tone: 'teal' | 'blue' | 'amber' | 'rose' | 'emerald' }[]>();
    if (!step) return map;
    const add = (id: number | null, label: string, tone: 'teal' | 'blue' | 'amber' | 'rose' | 'emerald') => {
      if (id === null) return;
      const list = map.get(id) ?? [];
      list.push({ label, tone });
      map.set(id, list);
    };

    if (step.rotation) {
      if (step.rotation.phase === 'identify') {
        add(step.rotation.gId, 'g (失衡)', 'rose');
        add(step.rotation.pId, 'p', 'amber');
        add(step.rotation.vId, 'v', 'blue');
      } else {
        add(step.rotation.bId, 'b (新根)', 'teal');
        add(step.rotation.aId, 'a', 'emerald');
        add(step.rotation.cId, 'c', 'emerald');
      }
    } else {
      if (step.gId !== null) {
        add(step.gId, 'g', step.imbalancedIds.includes(step.gId) ? 'rose' : 'teal');
      } else if (step.pStartId !== null) {
        add(step.pStartId, '_p', 'blue');
      }
      if (step.xId !== null && step.xId !== step.gId && step.xId !== step.pStartId) {
        add(step.xId, step.operation === 'insert' ? '_x (新叶)' : '_r', 'emerald');
      }
    }
    return map;
  }, [step]);

  const worstRemoveStats = useMemo(() => worstCaseFibRemoveRotations(labH), [labH]);

  return (
    <AlgorithmPageShell
      sectionCode="06-C2 · D2–D5"
      title="AVL 复衡、(3+4-2) 重构与插删对比"
      subtitle="平衡因子 BalFac · zig/zag 等价旋转 · connect342 统一重构 · 插入 O(1) vs 删除 O(log n)"
      coreIdea="AVL 树放宽了理想平衡的严苛要求，只约束每个节点的左右子树高度差（平衡因子）在 −1、0、+1 之间。一旦插入或删除破坏了平衡，我们不必整体重建，而是定位最低失衡祖先 g 及其两代较高后代 p、v，利用中序等价的 (3+4-2) 重构将三个节点与四棵子树重新排布。插入复衡后子树高度必复原，至多旋转 1 次；而删除复衡后子树高度仍可能下降，失衡会沿祖先路径向上传播，最坏触发 O(log n) 次旋转。"
      complexityMetrics={[
        { label: '单次 (3+4-2) 重构', formula: 'O(1)', note: '仅调整 3 个节点与 2 棵子树 T1、T2 的联接', tone: 'good' },
        { label: '插入最大旋转次数', formula: '\\le 1', note: '高度立即复原，更高祖先一揽子复衡', tone: 'good' },
        { label: '删除最大旋转次数', formula: 'O(\\log n)', note: '子树高度下降时失衡可能一路传播至树根', tone: 'warn' },
        { label: '单次插删总时间', formula: 'O(\\log n)', note: '查找与逐层上溯更新高度各不超过树高', tone: 'good' },
      ]}
      visualization={
        <div className="space-y-5">
          {/* Curated presets */}
          <div className="flex flex-wrap items-center gap-2">
            {AVL_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                title={preset.hint}
                onClick={() => applyPreset(preset)}
                className={`rounded-lg border px-3 py-1.5 text-sm transition ${
                  activePresetId === preset.id
                    ? 'border-blue-500 bg-blue-50 text-blue-900 font-semibold'
                    : 'border-[var(--border-soft)] bg-white text-[var(--ink-secondary)] hover:border-blue-400 hover:text-blue-800'
                }`}
              >
                {preset.label}
              </button>
            ))}
          </div>

          {/* Interactive custom insert / remove bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border-soft)] bg-[var(--surface-subtle)]/65 px-4 py-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-medium text-[var(--ink-secondary)]">
                在当前 AVL 树上试验（可点击节点选取关键码）：
              </span>
              <input
                type="number"
                value={keyInput}
                onChange={(e) => setKeyInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') runLiveOp('insert');
                }}
                className="w-24 rounded-lg border border-[var(--border-soft)] bg-white px-3 py-1.5 font-mono text-sm font-semibold text-[var(--ink-primary)] focus:border-blue-500 focus:outline-none"
                aria-label="输入关键码"
              />
              <button
                type="button"
                onClick={() => runLiveOp('insert')}
                disabled={liveTree.size >= 18}
                className="inline-flex items-center gap-1.5 rounded-lg border border-blue-400 bg-blue-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-45 transition"
              >
                <Plus className="h-3.5 w-3.5" />
                AVL 插入
              </button>
              <button
                type="button"
                onClick={() => runLiveOp('remove')}
                className="inline-flex items-center gap-1.5 rounded-lg border border-red-300 bg-red-50 px-3 py-1.5 text-sm font-medium text-red-900 hover:bg-red-100 transition"
              >
                <Trash2 className="h-3.5 w-3.5" />
                AVL 删除
              </button>
            </div>

            {step && (
              <div className="flex flex-wrap items-center gap-3 font-mono text-sm text-[var(--ink-secondary)]">
                <span>
                  节点数 <strong className="text-[var(--ink-primary)]">{step.tree.size}</strong>
                </span>
                <span>
                  树高 <strong className="text-[var(--ink-primary)]">{getAvlTreeHeight(step.tree)}</strong>
                </span>
                <span>
                  累计旋转 <strong className="text-blue-800">{step.rotationsSoFar}</strong> 次
                </span>
              </div>
            )}
          </div>

          {/* Main SVG Stage */}
          {step && layout && (
            <div className="rounded-2xl border border-[var(--border-soft)] bg-[#f5f8fc] p-4 sm:p-5 space-y-4">
              {/* Legend */}
              <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                <div className="flex flex-wrap items-center gap-4">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-3.5 w-3.5 rounded-full border-2 border-red-600 bg-red-100" />
                    <span className="text-[var(--ink-secondary)]">失衡节点（|BalFac| = 2）</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-3.5 w-3.5 rounded-full bg-blue-700" />
                    <span className="text-[var(--ink-secondary)]">当前检查 / 重构新根 b</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-3.5 w-3.5 rounded bg-blue-100 border border-blue-400" />
                    <span className="text-[var(--ink-secondary)]">改接子树 T1 / T2</span>
                  </span>
                </div>
                <span className="font-mono text-xs text-[var(--ink-muted)]">
                  节点下方标签：h 树高 ｜ BalFac = Height(lc) − Height(rc)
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
                  {/* Edges */}
                  {layout.edges.map((edge) => {
                    const seg = trimSegment(
                      edge.x1,
                      edge.y1,
                      edge.x2,
                      edge.y2,
                      layout.nodeRadius,
                      layout.nodeRadius,
                    );
                    const isTripleEdge =
                      step.rotation &&
                      [step.rotation.aId, step.rotation.bId, step.rotation.cId].includes(edge.fromId) &&
                      [step.rotation.aId, step.rotation.bId, step.rotation.cId].includes(edge.toId);
                    const isRewiredSubtreeRoot =
                      step.rotation &&
                      (edge.toId === step.rotation.t1Id || edge.toId === step.rotation.t2Id);
                    const onPath =
                      step.pathIds.includes(edge.fromId) && step.pathIds.includes(edge.toId);

                    return (
                      <line
                        key={`${edge.fromId}-${edge.toId}`}
                        x1={seg.x1}
                        y1={seg.y1}
                        x2={seg.x2}
                        y2={seg.y2}
                        stroke={
                          isRewiredSubtreeRoot
                            ? '#dc2626'
                            : isTripleEdge
                              ? '#1d4ed8'
                              : onPath
                                ? '#3b82f6'
                                : '#cbd5e1'
                        }
                        strokeWidth={isTripleEdge || isRewiredSubtreeRoot ? 3 : onPath ? 2.4 : 2}
                        strokeDasharray={isRewiredSubtreeRoot ? '6 3' : undefined}
                      />
                    );
                  })}

                  {/* Nodes */}
                  {layout.nodes.map((pos) => {
                    const nd = step.tree.nodes[pos.id];
                    if (!nd) return null;
                    const isImb = step.imbalancedIds.includes(nd.id);
                    const isCurrentG = step.gId === nd.id;
                    const isNewX = step.xId === nd.id;
                    const isInT1 = subtreeHighlights.t1Set.has(nd.id);
                    const isInT2 = subtreeHighlights.t2Set.has(nd.id);
                    const isRotP = step.rotation?.phase === 'identify' && step.rotation.pId === nd.id;
                    const isRotV = step.rotation?.phase === 'identify' && step.rotation.vId === nd.id;
                    const isRotB = step.rotation?.phase === 'restructured' && step.rotation.bId === nd.id;
                    const isRotAC =
                      step.rotation?.phase === 'restructured' &&
                      (step.rotation.aId === nd.id || step.rotation.cId === nd.id);

                    let fill = '#ffffff';
                    let stroke = '#334866';
                    let textFill = '#0f172a';
                    let strokeWidth = 2;

                    if (isImb) {
                      fill = '#fee2e2';
                      stroke = '#dc2626';
                      textFill = '#991b1b';
                      strokeWidth = 3;
                    } else if (isRotB || isCurrentG) {
                      fill = '#1d4ed8';
                      stroke = '#1e3a8a';
                      textFill = '#ffffff';
                      strokeWidth = 2.8;
                    } else if (isRotP) {
                      fill = '#fef2f2';
                      stroke = '#b91c1c';
                      textFill = '#7f1d1d';
                      strokeWidth = 2.6;
                    } else if (isRotV) {
                      fill = '#dbeafe';
                      stroke = '#2563eb';
                      textFill = '#1e3a8a';
                      strokeWidth = 2.6;
                    } else if (isRotAC) {
                      fill = '#eff6ff';
                      stroke = '#2563eb';
                      textFill = '#1e3a8a';
                      strokeWidth = 2.5;
                    } else if (isInT1 || isInT2) {
                      fill = '#eff6ff';
                      stroke = '#3b82f6';
                      textFill = '#1e40af';
                      strokeWidth = 2.2;
                    } else if (isNewX) {
                      fill = '#dbeafe';
                      stroke = '#2563eb';
                      textFill = '#1e3a8a';
                      strokeWidth = 2.4;
                    }

                    const ptrs = pointerMap.get(nd.id) ?? [];

                    return (
                      <g
                        key={nd.id}
                        onClick={() => setKeyInput(String(nd.key))}
                        className="cursor-pointer"
                      >
                        {isImb && (
                          <circle
                            cx={pos.x}
                            cy={pos.y}
                            r={layout.nodeRadius + 5}
                            fill="none"
                            stroke="#fca5a5"
                            strokeWidth={2.5}
                            opacity={0.85}
                          />
                        )}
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
                          fontSize="17"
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

                        {ptrs.map((p, i) => (
                          <SvgPointerArrow
                            key={p.label}
                            x={pos.x}
                            y={pos.y}
                            radius={layout.nodeRadius}
                            side={pos.side}
                            label={p.label}
                            tone={p.tone}
                            stackIndex={i}
                          />
                        ))}
                      </g>
                    );
                  })}
                </svg>
              </div>

              {/* Dedicated (3+4-2) Unified Restructuring & zig/zag Diagram */}
              <Connect342DiagramPanel
                activeRotation={step.rotation}
                operation={step.operation}
                selectedCase={lookupCase}
                onSelectCase={setLookupCase}
              />

              {/* Live Invariant + Caption */}
              <div className="rounded-xl border border-[var(--border-soft)] bg-white p-4 space-y-2">
                <div className="text-sm font-medium text-blue-800">{step.invariantText}</div>
                <p className="text-base leading-8 text-[var(--ink-primary)]">{step.caption}</p>
              </div>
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

          {/* Code Panel Switcher: insert / remove / rotate */}
          <div className="space-y-2">
            <div className="inline-flex rounded-lg border border-[var(--border-soft)] bg-[var(--surface-subtle)] p-0.5 text-xs">
              {(
                [
                  { id: 'insert', label: 'AVL::insert' },
                  { id: 'remove', label: 'AVL::remove' },
                  { id: 'rotate', label: 'BST::rotate + connect342' },
                ] as { id: 'insert' | 'remove' | 'rotate'; label: string }[]
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setCodeTab(tab.id)}
                  className={`rounded-md px-3 py-1 font-mono transition ${
                    codeTab === tab.id
                      ? 'bg-white text-blue-900 font-semibold shadow-xs'
                      : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
            <CodePanel
              title={`参考代码：${codeTab === 'rotate' ? 'BST::rotate & connect342' : `AVL::${codeTab}`}（C++）`}
              lines={AVL_CODE[codeTab]}
              activeLines={
                step && codeTab === step.operation
                  ? step.codeLines
                  : step?.rotation && codeTab === 'rotate'
                    ? [2, 3, 6, 7, 8, 9, 10]
                    : []
              }
              defaultOpen={false}
            />
          </div>
        </div>
      }
      explanation={
        <div className="space-y-5 leading-8">
          <p className="leading-8">
            只要两棵 BST 拥有相同的中序遍历序列，它们在逻辑上就表示完全相同的有序集合，称为<strong>等价 BST</strong>。局部旋转 <code className="font-mono text-sm bg-[var(--surface-subtle)] px-1.5 py-0.5 rounded">zig</code>（顺时针右旋）与 <code className="font-mono text-sm bg-[var(--surface-subtle)] px-1.5 py-0.5 rounded">zag</code>（逆时针左旋）正是保持中序不变的局部等价变换：上下父子辈分可调换，左右先后顺序绝不乱。
          </p>

          <div className="space-y-3">
            <h3 className="text-lg font-semibold text-[var(--ink-primary)]">
              为什么用“(3+4-2) 重构”统一所有单旋与双旋？
            </h3>
            <p className="leading-8">
              如果把失衡分为 LL、LR、RL、RR 四种情况分别编写一次或两次旋转，不仅分支繁琐，在双旋时还容易写错指针顺序。观察发现，无论哪种失衡，本质上都只是把失衡祖先 <code className="font-mono text-sm bg-[var(--surface-subtle)] px-1.5 py-0.5 rounded">g</code>、其较高孩子 <code className="font-mono text-sm bg-[var(--surface-subtle)] px-1.5 py-0.5 rounded">p</code> 与孙子 <code className="font-mono text-sm bg-[var(--surface-subtle)] px-1.5 py-0.5 rounded">v</code> 按中序排成 <MathFormula tex="a < b < c" />，再将它们原本挂接的四棵子树 <code className="font-mono text-sm">T0</code>、<code className="font-mono text-sm">T1</code>、<code className="font-mono text-sm">T2</code>、<code className="font-mono text-sm">T3</code> 依中序挂回 <MathFormula tex="b" /> 作为新根的平衡结构下。
            </p>
            <p className="leading-8">
              更进一步地，最外侧的 <code className="font-mono text-sm">T0</code> 始终挂在 <MathFormula tex="a" /> 的左孩子处，最右侧的 <code className="font-mono text-sm">T3</code> 始终挂在 <MathFormula tex="c" /> 的右孩子处，两者联接关系根本无需改动。因此 <code className="font-mono text-sm bg-[var(--surface-subtle)] px-1.5 py-0.5 rounded">connect342(a, T1, b, T2, c)</code> 只需传入 3 个节点与中间 2 棵子树，配合 2 比特拐向编码 <MathFormula tex="(\text{TurnP} \ll 1) \mid \text{TurnV}" />，即可用统一、无特判的代码一次性完成所有旋转。
            </p>
          </div>

          <div className="rounded-xl border border-red-200 bg-red-50/40 p-4 space-y-2">
            <div className="font-semibold text-red-900">
              关键细节：删除失衡遇到 <MathFormula tex="\text{BalFac}(p) = 0" /> 时，为何必须选“同侧孩子”破平？
            </div>
            <p className="text-sm sm:text-base leading-7 text-[var(--ink-secondary)]">
              删除操作中可能出现较高孩子 <code className="font-mono text-xs">p</code> 的左右子树恰好等高（<MathFormula tex="\text{BalFac}(p) = 0" />）。此时若按同侧方向选取 <code className="font-mono text-xs">v</code> 做<strong>单旋</strong>（LL 或 RR），重构后新根 <code className="font-mono text-xs">b</code> 的高度与删除前保持一致（且 <MathFormula tex="\text{BalFac}(b) = \pm 1 \ne 0" />），失衡传播立即终止；反之，若选异侧孩子做双旋，不仅多绕弯路，还会导致重构后的子树高度比删除前下降 1，人为引发不必要的向上级联传播！
            </p>
          </div>
        </div>
      }
      complexityLab={
        <div className="space-y-5">
          {/* Side-by-side AVL::insert vs AVL::remove loop invariant comparison */}
          <div className="rounded-2xl border border-[var(--border-soft)] bg-white p-6 space-y-5">
            <div className="space-y-1.5">
              <h3 className="text-lg font-semibold text-[var(--ink-primary)]">
                核心对比：为何插入代码写 <code className="font-mono text-base text-blue-800">if (0 == BalFac(g)) break;</code>，删除却写 <code className="font-mono text-base text-red-800">if (0 != BalFac(g)) break;</code>？
              </h3>
              <p className="text-sm sm:text-base leading-8 text-[var(--ink-secondary)]">
                两段代码只有这一处判断符相反，背后却深刻反映了“插入复衡必保高度复原，删除复衡高度仍可能缩水”的结构差异。逐项对照两者的上溯状态转移：
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Insert column */}
              <div className="rounded-xl border border-blue-200 bg-blue-50/30 p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-base font-bold text-blue-900">
                    AVL::insert（一揽子复衡）
                  </span>
                  <span className="rounded-md bg-white border border-blue-200 px-2.5 py-0.5 font-mono text-xs font-semibold text-blue-800">
                    至多 1 次 rotate()
                  </span>
                </div>

                <ul className="space-y-2.5 text-sm sm:text-base leading-7 text-[var(--ink-secondary)]">
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="h-4 w-4 shrink-0 mt-1.5 text-blue-600" />
                    <span>
                      <strong>原 <MathFormula tex="\text{BalFac}(g) = \pm 1" /> 且较矮侧增高：</strong>更新后 <MathFormula tex="\text{BalFac}(g) = 0" />，子树高度未变，触发 <code className="font-mono text-xs">break</code> 立即停止。
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="h-4 w-4 shrink-0 mt-1.5 text-blue-600" />
                    <span>
                      <strong>原 <MathFormula tex="\text{BalFac}(g) = 0" />：</strong>更新后变为 <MathFormula tex="\pm 1" />，局部平衡但高度加 1，继续上溯检查父亲。
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="h-4 w-4 shrink-0 mt-1.5 text-blue-600" />
                    <span>
                      <strong>原 <MathFormula tex="\text{BalFac}(g) = \pm 1" /> 且较高侧增高（变为 <MathFormula tex="\pm 2" />）：</strong>执行 <code className="font-mono text-xs">rotate(g)</code> 后，无论是单旋还是双旋，新根高度严格复原为插入前的 <MathFormula tex="h" /> 且 <MathFormula tex="\text{BalFac}(b) = 0" />，触发 <code className="font-mono text-xs">break</code>。上方原本可能同时失衡的祖先全部自动恢复平衡。
                    </span>
                  </li>
                </ul>
              </div>

              {/* Remove column */}
              <div className="rounded-xl border border-red-200 bg-red-50/30 p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-base font-bold text-red-900">
                    AVL::remove（逐层传播）
                  </span>
                  <span className="rounded-md bg-white border border-red-200 px-2.5 py-0.5 font-mono text-xs font-semibold text-red-800">
                    最多 O(log n) 次 rotate()
                  </span>
                </div>

                <ul className="space-y-2.5 text-sm sm:text-base leading-7 text-[var(--ink-secondary)]">
                  <li className="flex items-start gap-2">
                    <AlertTriangle className="h-4 w-4 shrink-0 mt-1.5 text-red-600" />
                    <span>
                      <strong>原 <MathFormula tex="\text{BalFac}(g) = 0" />：</strong>一侧变矮后变为 <MathFormula tex="\pm 1 \ne 0" />，但子树总高度由另一侧撑住未下降，触发 <code className="font-mono text-xs">break</code>。
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <AlertTriangle className="h-4 w-4 shrink-0 mt-1.5 text-red-600" />
                    <span>
                      <strong>原 <MathFormula tex="\text{BalFac}(g) = \pm 1" /> 且较高侧变矮：</strong>变为 <MathFormula tex="0" />，但子树高度减少 1，必须继续上溯。
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <AlertTriangle className="h-4 w-4 shrink-0 mt-1.5 text-red-600" />
                    <span>
                      <strong>失衡（<MathFormula tex="\pm 2" />）且 <MathFormula tex="\text{BalFac}(p) = 0" />（等高破平）：</strong>同侧单旋后新根高度保持不变且 <MathFormula tex="\text{BalFac}(b) = \pm 1 \ne 0" />，触发 <code className="font-mono text-xs">break</code>。
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <AlertTriangle className="h-4 w-4 shrink-0 mt-1.5 text-red-600" />
                    <span>
                      <strong>失衡（<MathFormula tex="\pm 2" />）且 <MathFormula tex="\text{BalFac}(p) = \pm 1" />：</strong>重构后局部恢复平衡，但新子树高度比删除前少了 1 且 <MathFormula tex="\text{BalFac}(b) = 0" />，因此不能停止，失衡可能一路波及树根。
                    </span>
                  </li>
                </ul>
              </div>
            </div>
          </div>

          {/* Interactive Worst-case Rotation Counter on fibAVL(h) + Bridge to Red-Black Trees */}
          <div className="rounded-2xl border border-[var(--border-soft)] bg-white p-6 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="space-y-1.5">
                <h3 className="inline-flex items-center gap-2 text-lg font-semibold text-[var(--ink-primary)]">
                  <Layers className="h-5 w-5 text-[var(--algo-accent)]" />
                  实测对比：在高度为 <MathFormula tex="h" /> 的极瘦 AVL 树上，最坏旋转次数差多少？
                </h3>
                <p className="text-sm sm:text-base leading-8 text-[var(--ink-secondary)]">
                  拖动滑块改变 Fibonacci AVL 树的高度 <MathFormula tex="h" />，系统将在真实的 <code className="font-mono">fibAVL({labH})</code>（共 {worstRemoveStats.size} 个节点）上运行删叶测试并统计实际发生的重构次数。
                </p>
              </div>
              <span className="rounded-full border border-[var(--border-soft)] bg-[var(--surface-subtle)] px-3.5 py-1.5 font-mono text-sm font-semibold text-[var(--ink-primary)]">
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
                className="w-full h-2 accent-[var(--algo-accent)] cursor-pointer"
                aria-label="调整树高 h"
              />
              <div className="flex justify-between font-mono text-xs text-[var(--ink-muted)]">
                <span>h = 2 (n = 4)</span>
                <span>h = 6 (n = 33)</span>
                <span>h = 10 (n = 232)</span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="rounded-xl border border-blue-200 bg-blue-50/40 p-4 space-y-2">
                <div className="flex items-center justify-between font-mono text-sm">
                  <span className="font-semibold text-blue-900">AVL::insert 最坏重构</span>
                  <span className="text-lg font-bold text-blue-800">1 次</span>
                </div>
                <div className="h-3 w-full rounded-full bg-blue-100 overflow-hidden">
                  <div className="h-full bg-blue-600 rounded-full" style={{ width: '16%' }} />
                </div>
                <p className="text-sm leading-7 text-[var(--ink-secondary)]">
                  无论树有多高，插入后的拓扑结构修改量始终被限制在常数 <MathFormula tex="O(1)" />。
                </p>
              </div>

              <div className="rounded-xl border border-red-200 bg-red-50/40 p-4 space-y-2">
                <div className="flex items-center justify-between font-mono text-sm">
                  <span className="font-semibold text-red-900">AVL::remove 实测最坏重构</span>
                  <span className="text-lg font-bold text-red-800">
                    {worstRemoveStats.maxRotations} 次（删叶 {worstRemoveStats.worstKey}）
                  </span>
                </div>
                <div className="h-3 w-full rounded-full bg-red-100 overflow-hidden">
                  <div
                    className="h-full bg-red-600 rounded-full transition-all duration-300"
                    style={{ width: `${Math.min(100, (worstRemoveStats.maxRotations / 6) * 100)}%` }}
                  />
                </div>
                <p className="text-sm leading-7 text-[var(--ink-secondary)]">
                  在极瘦树上每上溯两层就可能触发一次重构，最坏达 <MathFormula tex="\lfloor h/2 \rfloor = \Omega(\log n)" /> 次。频繁删除会引发较多的局部拓扑变动，这也正是后续引入<strong>红黑树</strong>（使插入与删除的旋转次数均稳定在 <MathFormula tex="O(1)" />）的直接动机。
                </p>
              </div>
            </div>
          </div>
        </div>
      }
    />
  );
}
