import { useMemo, useState } from 'react';
import { GitCompare, Search, Plus, Trash2, RotateCcw, Sigma, TrendingDown } from 'lucide-react';
import { AlgorithmPageShell } from '../../../components/common/AlgorithmPageShell';
import { PlaybackBar } from '../../../components/common/PlaybackBar';
import { CodePanel } from '../../../components/common/CodePanel';
import { MathFormula } from '../../../components/common/MathFormula';
import {
  SPLAY_DOUBLE_CODE,
  SPLAY_SINGLE_CODE,
  buildBSTData,
  buildLeftChainData,
  generateSplayTrace,
  type SplayMode,
  type SplayNodeSnap,
  type SplayOp,
  type SplayRotationArrow,
  type SplayTreeData,
} from '../algorithms/splayTrace';

interface SplayPreset {
  id: string;
  label: string;
  buildTree: () => SplayTreeData;
  ops: SplayOp[];
}

const SPLAY_PRESETS: SplayPreset[] = [
  {
    id: 'chain-seq',
    label: '左偏链顺序访问 1, 2, ..., 7',
    buildTree: () => buildLeftChainData(7),
    ops: [1, 2, 3, 4, 5, 6, 7].map((key) => ({ type: 'search', key })),
  },
  {
    id: 'chain-single',
    label: '8 节点左偏链折叠 search(1)',
    buildTree: () => buildLeftChainData(8),
    ops: [{ type: 'search', key: 1 }],
  },
  {
    id: 'insert-graft',
    label: '之字伸展与插入嫁接 insert(28)',
    buildTree: () => buildBSTData([40, 20, 60, 10, 30, 50, 70, 25]),
    ops: [{ type: 'insert', key: 28 }],
  },
  {
    id: 'remove-merge',
    label: '删除树根与合并左右子树 remove(40)',
    buildTree: () => buildBSTData([40, 20, 60, 10, 30, 50, 70, 45, 55]),
    ops: [{ type: 'remove', key: 40 }],
  },
];

type ProofTab = 'dashboard' | 'cases';
type CaseKey = 'll' | 'lr' | 'single';

function renderSplayTreeSvg(
  nodes: SplayNodeSnap[],
  opts: {
    showPotential: boolean;
    focusV: number | null;
    focusP: number | null;
    focusG: number | null;
    visitedIds: number[];
    rotationArrow: SplayRotationArrow | null;
    compact?: boolean;
  },
) {
  if (nodes.length === 0) {
    return (
      <div className="flex h-48 items-center justify-center text-sm text-[var(--ink-muted)]">
        当前树为空
      </div>
    );
  }

  const nodeMap = new Map<number, SplayNodeSnap>();
  let maxDepth = 0;
  for (const nd of nodes) {
    nodeMap.set(nd.id, nd);
    if (nd.depth > maxDepth) maxDepth = nd.depth;
  }

  const r = opts.compact ? 20 : 24;
  const colSpacing = opts.compact ? 58 : opts.showPotential ? 86 : 74;
  const rowSpacing = opts.compact ? 68 : opts.showPotential ? 108 : maxDepth >= 6 ? 78 : 88;
  const padX = opts.compact ? 44 : 66;
  const padTop = opts.compact ? 44 : 62;
  const padBottom = opts.compact ? 42 : opts.showPotential ? 66 : 48;

  const pos = new Map<number, { x: number; y: number }>();
  for (const nd of nodes) {
    pos.set(nd.id, {
      x: padX + nd.inOrderRank * colSpacing,
      y: padTop + nd.depth * rowSpacing,
    });
  }

  const width = Math.max(opts.compact ? 220 : 540, padX * 2 + Math.max(0, nodes.length - 1) * colSpacing);
  const height = Math.max(opts.compact ? 180 : 280, padTop + maxDepth * rowSpacing + padBottom);
  const visitedSet = new Set(opts.visitedIds);

  const arrowDef = opts.rotationArrow
    ? (() => {
        const pFrom = pos.get(opts.rotationArrow.fromId);
        const pTo = pos.get(opts.rotationArrow.toId);
        if (!pFrom || !pTo) return null;
        const mx = (pFrom.x + pTo.x) / 2;
        const my = (pFrom.y + pTo.y) / 2;
        const dx = pTo.x - pFrom.x;
        const dy = pTo.y - pFrom.y;
        const len = Math.hypot(dx, dy) || 1;
        const nx = -dy / len;
        const ny = dx / len;
        const bend = opts.rotationArrow.direction === 'cw' ? -38 : 38;
        const cx = mx + nx * bend;
        const cy = my + ny * bend;
        const ux = dx / len;
        const uy = dy / len;
        const sx = pFrom.x + ux * (r + 4);
        const sy = pFrom.y + uy * (r + 4);
        const ex = pTo.x - ux * (r + 7);
        const ey = pTo.y - uy * (r + 7);
        const pillW = Math.max(108, opts.rotationArrow.label.length * 12 + 28);
        return {
          path: `M ${sx.toFixed(1)} ${sy.toFixed(1)} Q ${cx.toFixed(1)} ${cy.toFixed(1)} ${ex.toFixed(1)} ${ey.toFixed(1)}`,
          lx: cx + nx * (bend > 0 ? 14 : -14),
          ly: cy + ny * (bend > 0 ? 14 : -14),
          pillW,
          label: opts.rotationArrow.label,
        };
      })()
    : null;

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="w-full h-auto block select-none"
      style={{ maxHeight: opts.compact ? '300px' : '520px' }}
    >
      <defs>
        <marker
          id="splay-rot-arrow"
          viewBox="0 0 10 10"
          refX="8"
          refY="5"
          markerWidth="7"
          markerHeight="7"
          orient="auto-start-reverse"
        >
          <path d="M 0 1 L 10 5 L 0 9 z" fill="#dc2626" />
        </marker>
      </defs>

      {/* Edges */}
      {nodes.map((nd) => {
        const p1 = pos.get(nd.id);
        if (!p1) return null;
        return [nd.lcId, nd.rcId].map((cid, sideIdx) => {
          if (cid === null) return null;
          const p2 = pos.get(cid);
          if (!p2) return null;
          const onFocusPath =
            (visitedSet.has(nd.id) && visitedSet.has(cid)) ||
            ((nd.id === opts.focusG || nd.id === opts.focusP) &&
              (cid === opts.focusP || cid === opts.focusV));
          return (
            <line
              key={`${nd.id}-${cid}-${sideIdx}`}
              x1={p1.x}
              y1={p1.y}
              x2={p2.x}
              y2={p2.y}
              stroke={onFocusPath ? '#1d4ed8' : '#cbd5e1'}
              strokeWidth={onFocusPath ? 3 : 2.2}
              strokeLinecap="round"
            />
          );
        });
      })}

      {/* Curved rotation arrow */}
      {arrowDef && (
        <g>
          <path
            d={arrowDef.path}
            fill="none"
            stroke="#dc2626"
            strokeWidth="2.6"
            strokeDasharray="6 3"
            markerEnd="url(#splay-rot-arrow)"
          />
          <rect
            x={arrowDef.lx - arrowDef.pillW / 2}
            y={arrowDef.ly - 13}
            width={arrowDef.pillW}
            height="26"
            rx="13"
            fill="#fef2f2"
            stroke="#fca5a5"
            strokeWidth="1.4"
          />
          <text
            x={arrowDef.lx}
            y={arrowDef.ly + 5}
            textAnchor="middle"
            fontSize="14"
            fontWeight="700"
            fill="#b91c1c"
            fontFamily="Consolas, 'SimSun', monospace"
          >
            {arrowDef.label}
          </text>
        </g>
      )}

      {/* Nodes */}
      {nodes.map((nd) => {
        const p = pos.get(nd.id);
        if (!p) return null;
        const isV = nd.id === opts.focusV;
        const isP = nd.id === opts.focusP;
        const isG = nd.id === opts.focusG;
        const isVisited = visitedSet.has(nd.id);

        let fill = '#ffffff';
        let stroke = '#94a3b8';
        let textColor = '#0f172a';
        let strokeWidth = 2.2;

        if (isV) {
          fill = '#1d4ed8';
          stroke = '#1e3a8a';
          textColor = '#ffffff';
          strokeWidth = 3.2;
        } else if (isP) {
          fill = '#eff6ff';
          stroke = '#2563eb';
          textColor = '#1e40af';
          strokeWidth = 2.8;
        } else if (isG) {
          fill = '#fef2f2';
          stroke = '#dc2626';
          textColor = '#b91c1c';
          strokeWidth = 2.8;
        } else if (isVisited) {
          fill = '#eff6ff';
          stroke = '#60a5fa';
          textColor = '#1e3a8a';
          strokeWidth = 2.4;
        }

        const roleText = isV ? 'v' : isP ? 'p' : isG ? 'g' : null;

        return (
          <g key={nd.id}>
            <circle
              cx={p.x}
              cy={p.y}
              r={r}
              fill={fill}
              stroke={stroke}
              strokeWidth={strokeWidth}
            />
            <text
              x={p.x}
              y={p.y + 5.5}
              textAnchor="middle"
              fontSize={opts.compact ? 14.5 : 16.5}
              fontWeight="700"
              fill={textColor}
              fontFamily="Consolas, 'SimSun', monospace"
            >
              {nd.key}
            </text>

            {/* Role pill cleanly above circle */}
            {roleText && (
              <g transform={`translate(${p.x}, ${p.y - r - 15})`}>
                <rect
                  x="-16"
                  y="-12"
                  width="32"
                  height="24"
                  rx="7"
                  fill={isV ? '#1d4ed8' : isP ? '#2563eb' : '#dc2626'}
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
                  {roleText}
                </text>
              </g>
            )}

            {/* Potential & subtree size badge cleanly below circle */}
            {opts.showPotential && !opts.compact && (
              <g transform={`translate(${p.x}, ${p.y + r + 18})`}>
                <rect
                  x="-38"
                  y="-12"
                  width="76"
                  height="24"
                  rx="6"
                  fill="#f8fbff"
                  stroke="#cbd5e1"
                  strokeWidth="1.2"
                />
                <text
                  x="0"
                  y="5"
                  textAnchor="middle"
                  fontSize="14"
                  fill="#334866"
                  fontFamily="Consolas, 'SimSun', monospace"
                >
                  |{nd.subtreeSize}|·{nd.potential.toFixed(1)}
                </text>
              </g>
            )}
          </g>
        );
      })}
    </svg>
  );
}

export function SplayTreeModule() {
  const [activePresetId, setActivePresetId] = useState<string>(SPLAY_PRESETS[0].id);
  const [baseTree, setBaseTree] = useState<SplayTreeData>(() => SPLAY_PRESETS[0].buildTree());
  const [activeOps, setActiveOps] = useState<SplayOp[]>(SPLAY_PRESETS[0].ops);
  const [splayMode, setSplayMode] = useState<SplayMode>('double');
  const [showPotential, setShowPotential] = useState(true);
  const [inputKey, setInputKey] = useState('25');

  const [stepIndex, setStepIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [speedMs, setSpeedMs] = useState(900);

  // Proof Lab states
  const [proofTab, setProofTab] = useState<ProofTab>('dashboard');
  const [caseTab, setCaseTab] = useState<CaseKey>('ll');
  const [concavityRatio, setConcavityRatio] = useState(0.35);

  const traceResult = useMemo(
    () => generateSplayTrace(baseTree, activeOps, splayMode),
    [baseTree, activeOps, splayMode],
  );

  const counterResult = useMemo(
    () => generateSplayTrace(baseTree, activeOps, splayMode === 'double' ? 'single' : 'double'),
    [baseTree, activeOps, splayMode],
  );

  const steps = traceResult.steps;
  const safeIdx = Math.min(stepIndex, Math.max(0, steps.length - 1));
  const step = steps[safeIdx];

  const doubleFinal =
    splayMode === 'double'
      ? steps[steps.length - 1]
      : counterResult.steps[counterResult.steps.length - 1];
  const singleFinal =
    splayMode === 'single'
      ? steps[steps.length - 1]
      : counterResult.steps[counterResult.steps.length - 1];

  const handleSelectPreset = (preset: SplayPreset) => {
    setIsPlaying(false);
    setActivePresetId(preset.id);
    setBaseTree(preset.buildTree());
    setActiveOps(preset.ops);
    setStepIndex(0);
  };

  const handleLiveOp = (type: 'search' | 'insert' | 'remove') => {
    const parsed = Number.parseInt(inputKey.trim(), 10);
    if (Number.isNaN(parsed)) return;
    setIsPlaying(false);
    setActivePresetId('custom');
    setBaseTree(traceResult.finalData);
    setActiveOps([{ type, key: parsed }]);
    setStepIndex(0);
  };

  // Explicit sub-rotation order badge for LL/RR (zig-zig / zag-zag)
  const zigZigSubStepBadge = useMemo(() => {
    if (!step?.splayTag) return null;
    const isSameSide = step.splayTag.startsWith('LL') || step.splayTag.startsWith('RR');
    if (!isSameSide) return null;
    const lbl = step.rotationArrow?.label ?? '';
    if (lbl.includes('(g)')) return '第1旋：先旋祖父 g';
    if (lbl.includes('(p)')) return '第2旋：再旋父亲 p';
    return null;
  }, [step]);

  // Concavity lab math: a + b = c = 16
  const totalC = 16;
  const valA = Math.max(1, Math.min(totalC - 1, Math.round(totalC * concavityRatio)));
  const valB = totalC - valA;
  const lhsLog = Math.log2(valA) + Math.log2(valB);
  const rhsLog = 2 * Math.log2(totalC) - 2;

  // Telescoping summary for the current trace up to safeIdx
  const potSummary = useMemo(() => {
    const log = step?.potentialLog ?? [];
    const totalTk = log.reduce((acc, r) => acc + r.actualTk, 0);
    const totalDeltaPhi = log.reduce((acc, r) => acc + r.deltaPhiTree, 0);
    const totalAk = totalTk + totalDeltaPhi;
    const totalBound = log.reduce((acc, r) => acc + r.boundValue, 0);
    const n = Math.max(1, step?.nodes.length ?? 1);
    const theoreticalCeiling = 1 + 3 * Math.log2(n);
    return { log, totalTk, totalDeltaPhi, totalAk, totalBound, n, theoreticalCeiling };
  }, [step]);

  return (
    <AlgorithmPageShell
      sectionCode="08-A1 – A4"
      title="伸展树：双层伸展与势能摊还分析"
      subtitle="Splay Tree · 局部性原理 · 双层伸展 LL/RR 折叠 · 势能摊还 O(log n)"
      coreIdea="利用数据访问的局部性，伸展树每次查找、插入或删除后，都会把刚访问的节点一路旋转提升至树根。与单纯逐层旋转不同，双层伸展每次向上考察祖孙三代，遇到同侧链（LL 或 RR）时先旋转祖父再旋转父亲，从而在一次访问中将长链高度折半，借助势能函数可以严格证明其均摊时间复杂度为 O(log n)。"
      complexityMetrics={[
        { label: '单次均摊时间', formula: 'O(\\log n)', note: '查找、插入与删除均满足', tone: 'good' },
        { label: '最坏单次时间', formula: 'O(n)', note: '允许偶发长路径，随后立即折半', tone: 'warn' },
        { label: '附加平衡字段', formula: '0', note: '无需记录高度、平衡因子或颜色', tone: 'good' },
        { label: '高局部性 m 次访问', formula: 'O(m\\log k)', note: '工作集规模为 k 时自适应提速', tone: 'good' },
      ]}
      visualization={
        <div className="space-y-5">
          {/* Mode comparison switch + Presets */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex flex-wrap rounded-xl border border-[var(--border-soft)] bg-[var(--surface-subtle)] p-1">
              <button
                type="button"
                onClick={() => {
                  setIsPlaying(false);
                  setSplayMode('double');
                  setStepIndex(0);
                }}
                className={`rounded-lg px-3.5 py-2 text-sm font-medium transition ${
                  splayMode === 'double'
                    ? 'bg-white text-[var(--algo-accent)] shadow-xs font-semibold'
                    : 'text-[var(--ink-secondary)]'
                }`}
              >
                双层伸展（LL/RR 先旋祖父 g）
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsPlaying(false);
                  setSplayMode('single');
                  setStepIndex(0);
                }}
                className={`rounded-lg px-3.5 py-2 text-sm font-medium transition ${
                  splayMode === 'single'
                    ? 'bg-white text-red-700 shadow-xs font-semibold'
                    : 'text-[var(--ink-secondary)]'
                }`}
              >
                逐层伸展（仅与父节点 p 单旋）
              </button>
            </div>

            <div className="inline-flex flex-wrap items-center gap-3 rounded-lg border border-[var(--border-soft)] bg-[var(--surface-subtle)] px-3.5 py-1.5 font-mono text-sm">
              <span className="text-blue-800 font-semibold">
                双层：{doubleFinal?.cumulativeRotations ?? 0} 旋 · 终高 {doubleFinal?.treeHeight ?? 0}
              </span>
              <span className="text-[var(--border-strong)]">|</span>
              <span className="text-red-700 font-semibold">
                逐层：{singleFinal?.cumulativeRotations ?? 0} 旋 · 终高 {singleFinal?.treeHeight ?? 0}
              </span>
            </div>
          </div>

          {/* Preset pills */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm text-[var(--ink-secondary)]">典型算例：</span>
            {SPLAY_PRESETS.map((preset) => {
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

          {/* Live interactive operations */}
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
              <button
                type="button"
                onClick={() => handleSelectPreset(SPLAY_PRESETS[0])}
                className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-soft)] bg-white px-2.5 py-1.5 text-sm text-[var(--ink-secondary)] hover:border-[var(--border-strong)] transition"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                重置左偏链
              </button>
            </div>

            <label className="inline-flex items-center gap-2 text-sm text-[var(--ink-secondary)] cursor-pointer select-none">
              <input
                type="checkbox"
                checked={showPotential}
                onChange={(e) => setShowPotential(e.target.checked)}
                className="h-4 w-4 accent-[var(--algo-accent)] rounded"
              />
              <span>显示节点规模与势能（|v|·Φ）</span>
            </label>
          </div>

          {/* Main Tree Canvas */}
          {step && (
            <div className="rounded-2xl border border-[var(--border-soft)] bg-[#f5f8fc] p-4 sm:p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold text-[var(--ink-primary)]">
                    当前操作：{step.opLabel}
                  </span>
                  {step.splayTag && (
                    <span className="rounded-full bg-red-50 border border-red-200 px-3 py-0.5 font-mono text-xs font-bold text-red-700">
                      {step.splayTag}
                    </span>
                  )}
                  {zigZigSubStepBadge && (
                    <span
                      className={`rounded-full border px-3 py-0.5 font-mono text-xs font-bold ${
                        zigZigSubStepBadge.startsWith('第1旋')
                          ? 'bg-red-600 border-red-700 text-white'
                          : 'bg-blue-700 border-blue-800 text-white'
                      }`}
                    >
                      {zigZigSubStepBadge}
                    </span>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-4 font-mono text-sm text-[var(--ink-secondary)]">
                  <span>树高 h = <strong className="text-[var(--ink-primary)]">{step.treeHeight}</strong></span>
                  <span>
                    势能 <MathFormula tex="\Phi(S)" /> ={' '}
                    <strong className="text-blue-800">{step.totalPotential.toFixed(2)}</strong>
                  </span>
                  <span>累计旋转 <strong className="text-[var(--ink-primary)]">{step.cumulativeRotations}</strong> 次</span>
                </div>
              </div>

              <div className={`grid gap-4 ${step.detachedLeftNodes.length > 0 ? 'grid-cols-1 md:grid-cols-12' : 'grid-cols-1'}`}>
                {step.detachedLeftNodes.length > 0 && (
                  <div className="md:col-span-4 rounded-xl border border-dashed border-blue-400 bg-blue-50/40 p-3 flex flex-col">
                    <div className="text-xs font-semibold text-blue-900 mb-2">
                      暂存左子树 L（待接入 R 最小节点的空左孩子）
                    </div>
                    <div className="my-auto">
                      {renderSplayTreeSvg(step.detachedLeftNodes, {
                        showPotential: false,
                        focusV: null,
                        focusP: null,
                        focusG: null,
                        visitedIds: [],
                        rotationArrow: null,
                        compact: true,
                      })}
                    </div>
                  </div>
                )}

                <div className={step.detachedLeftNodes.length > 0 ? 'md:col-span-8 overflow-x-auto' : 'overflow-x-auto'}>
                  {renderSplayTreeSvg(step.nodes, {
                    showPotential,
                    focusV: step.focusV,
                    focusP: step.focusP,
                    focusG: step.focusG,
                    visitedIds: step.visitedIds,
                    rotationArrow: step.rotationArrow,
                  })}
                </div>
              </div>

              {/* Height history comparison bar when running multi-op sequence */}
              {activeOps.length > 1 && (
                <div className="pt-3 border-t border-[var(--border-soft)] space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--ink-muted)]">
                    <span className="inline-flex items-center gap-1.5 font-medium text-[var(--ink-secondary)]">
                      <TrendingDown className="h-3.5 w-3.5 text-blue-700" />
                      连续访问树高变化轨迹（当前模式 vs 对照模式）
                    </span>
                    <span>可见逐层伸展在顺序访问时树高始终居高不下，而双层伸展迅速将长链折叠压缩</span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {(doubleFinal?.heightHistory ?? []).map((pt, idx) => {
                      const singlePt = singleFinal?.heightHistory[idx];
                      const reached = idx < step.heightHistory.length;
                      return (
                        <div
                          key={`${pt.label}-${idx}`}
                          className={`rounded-lg border px-2.5 py-1.5 font-mono text-xs ${
                            reached
                              ? 'border-blue-200 bg-white text-[var(--ink-primary)]'
                              : 'border-[var(--border-soft)] bg-slate-50/70 text-[var(--ink-muted)] opacity-65'
                          }`}
                        >
                          <div className="font-semibold text-center">{pt.label}</div>
                          <div className="mt-0.5 flex items-center gap-1.5">
                            <span className="text-blue-700">双:{pt.height}</span>
                            <span className="text-slate-300">/</span>
                            <span className="text-red-700">逐:{singlePt?.height ?? '-'}</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Legend */}
              <div className="flex flex-wrap items-center gap-4 pt-2 border-t border-[var(--border-soft)] text-xs text-[var(--ink-muted)]">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-3 w-3 rounded-full bg-[#1d4ed8]" />
                  当前目标节点 v
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-3 w-3 rounded-full border-2 border-blue-600 bg-blue-50" />
                  父节点 p
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-3 w-3 rounded-full border-2 border-red-600 bg-red-50" />
                  祖父节点 g
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="rounded border border-slate-300 bg-white px-1.5 py-0.5 font-mono text-[var(--ink-secondary)]">
                    |v|·Φ
                  </span>
                  子树规模 |v| · 势能 <MathFormula tex="\log_2|v|" />
                </span>
              </div>
            </div>
          )}

          {/* Step Caption */}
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
            title={
              splayMode === 'double'
                ? '参考代码：双层伸展 Splay::splay（C++）'
                : '对照代码：逐层伸展 splaySingle（C++）'
            }
            lines={splayMode === 'double' ? SPLAY_DOUBLE_CODE : SPLAY_SINGLE_CODE}
            activeLines={step?.codeLines ?? []}
            defaultOpen={false}
          />
        </div>
      }
      explanation={
        <div className="space-y-6 leading-8">
          {/* Two key conceptual difficulties highlighted upfront */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="rounded-xl border border-red-200 bg-red-50/45 p-4 space-y-2">
              <div className="text-sm font-bold text-red-900">
                核心难点 1：同侧双旋（LL / RR）为何必须“先旋祖父 g，再旋父亲 p”？
              </div>
              <p className="text-sm leading-7 text-[var(--ink-secondary)]">
                若对同侧链先旋父亲 <code className="font-mono">p</code> 再旋祖父 <code className="font-mono">g</code>（等价于两次逐层单旋），沿途节点只是顺次平移挂到另一侧，整条长链仍保持原高度。反之，<strong>先旋祖父 g</strong> 会把 <code className="font-mono">p</code> 推到上方并将 <code className="font-mono">g</code> 折入侧枝，<strong>再旋父亲 p</strong> 把 <code className="font-mono">v</code> 提至顶层——每完成一组 zig-zig，路径上的节点两两结对折弯，一次访问即可把单链深度压缩为原先的一半。
              </p>
            </div>
            <div className="rounded-xl border border-blue-200 bg-blue-50/45 p-4 space-y-2">
              <div className="text-sm font-bold text-blue-900">
                核心难点 2：为什么单次 O(n) 长路径不会破坏 O(log n) 均摊界？
              </div>
              <p className="text-sm leading-7 text-[var(--ink-secondary)]">
                高瘦退化的长链本身蓄积了极高的势能 <MathFormula tex="\Phi(S)=\sum \log_2|u| = \Theta(n\log n)" />。当一次耗时较长的访问沿长链触发双层伸展并将其折半时，树势能发生大幅度<strong>负变化（<MathFormula tex="\Delta\Phi \ll 0" />）</strong>，释放出的势能恰好用来“支付”本次昂贵的实际旋转次数 <MathFormula tex="T_k" />，使得实际开销与势能变化相抵后始终被 <MathFormula tex="O(\log n)" /> 锁住。
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-4">
              <h3 className="text-lg font-semibold text-[var(--ink-primary)]">
                逐层伸展为何退化，双层伸展如何折叠长链？
              </h3>
              <p className="leading-8">
                在“左偏链顺序访问 1, 2, ..., n”的典型算例里，如果采用逐层伸展，每次把最小节点 1 一路右旋到树根，其余节点 2 到 n 只是顺着右侧链原封不动地挂下来，树高始终不低于 <MathFormula tex="n/2" />，连续访问一轮会以周期性的方式复原成单链，单次平均代价退化至 <MathFormula tex="\Omega(n)" />。
              </p>
              <p className="leading-8">
                双层伸展在同侧三代（LL 或 RR）中严格执行<strong>第 1 旋旋祖父 g、第 2 旋旋父亲 p</strong>。旋转次序的反转使长链像含羞草叶片一样逐对对折，使最坏形态在一次访问后立即瓦解。
              </p>
            </div>

            <div className="space-y-4">
              <h3 className="text-lg font-semibold text-[var(--ink-primary)]">
                插入切分嫁接与删除“右子树必败查找”如何工作？
              </h3>
              <p className="leading-8">
                <strong>插入 <code className="font-mono text-sm">insert(e)</code>（切分与嫁接）：</strong>
                先调用 <code className="font-mono text-sm">search(e)</code> 将最邻近节点 <code className="font-mono text-sm">t</code> 伸展至树根。由于 <code className="font-mono text-sm">t</code> 是 <code className="font-mono text-sm">e</code> 的直接前驱或直接后继，只需以 <code className="font-mono text-sm">e</code> 为新树根，从 <code className="font-mono text-sm">t</code> 处沿大小关系切开原树（若 <MathFormula tex="t < e" />，则 <code className="font-mono text-sm">t</code> 及其左子树作新左子树，<code className="font-mono text-sm">t</code> 的原右子树作新右子树；反之对称），即可一步完成嫁接。
              </p>
              <p className="leading-8">
                <strong>删除 <code className="font-mono text-sm">remove(e)</code>（右子树必败查找合并）：</strong>
                先经 <code className="font-mono text-sm">search(e)</code> 把目标 <code className="font-mono text-sm">e</code> 提至树根并摘除，分离出左子树 <MathFormula tex="L" />（所有键 <MathFormula tex="< e" />）与右子树 <MathFormula tex="R" />（所有键 <MathFormula tex="> e" />）。接着在 <MathFormula tex="R" /> 中以 <MathFormula tex="e" /> 执行一次查找：<strong>因为 <MathFormula tex="R" /> 中每个节点都严格大于 <MathFormula tex="e" />，本次查找必然一路向左失败并止步于 <MathFormula tex="\min(R)" /></strong>。随后伸展将 <MathFormula tex="\min(R)" /> 提为 <MathFormula tex="R" /> 的新根——作为最小元，它的左孩子必定为空，直接把暂存的 <MathFormula tex="L" /> 整体挂接为其左子树即可恢复完整的二叉搜索树！
              </p>
            </div>
          </div>
        </div>
      }
      complexityLab={
        <div className="rounded-2xl border border-[var(--border-soft)] bg-white p-6 space-y-6">
          <div className="flex flex-wrap gap-2 border-b border-[var(--border-soft)] pb-3.5">
            {(
              [
                { id: 'dashboard', label: '势能函数 Φ(S) 实时仪表盘', icon: Sigma },
                { id: 'cases', label: '三种情形放缩与对数凹性验证', icon: GitCompare },
              ] as const
            ).map((t) => {
              const Icon = t.icon;
              const active = proofTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setProofTab(t.id)}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-sm font-medium transition ${
                    active
                      ? 'bg-[var(--algo-accent)] text-white shadow-xs'
                      : 'bg-[var(--surface-subtle)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {t.label}
                </button>
              );
            })}
          </div>

          {proofTab === 'dashboard' && (
            <div className="space-y-5">
              <div className="text-sm sm:text-base leading-8 text-[var(--ink-secondary)] space-y-3">
                <p>
                  为伸展树 <MathFormula tex="S" /> 定义势能函数 <MathFormula tex="\Phi(S) = \sum_{u \in S} \log_2 |u|" />，其中 <MathFormula tex="|u|" /> 为以节点 <MathFormula tex="u" /> 为根的子树规模。越偏斜的树（如单链）势能越大，可达 <MathFormula tex="\Theta(n\log n)" />；越平衡的满树势能越小，仅为 <MathFormula tex="\Theta(n)" />。每一步伸展的摊还代价定义为：
                </p>
                <MathFormula
                  display
                  tex="A_k \;=\; T_k + \Delta\Phi_k \;=\; T_k + \bigl[\Phi(S_k) - \Phi(S_{k-1})\bigr]"
                />
              </div>

              {/* Telescoping summary cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <div className="rounded-xl border border-[var(--border-soft)] bg-[#f5f8fc] p-4">
                  <div className="text-xs text-[var(--ink-muted)]">截至当前步累计实际旋转</div>
                  <div className="mt-1 font-mono text-xl font-bold text-[var(--ink-primary)]">
                    <MathFormula tex={`\\sum T_k = ${potSummary.totalTk}`} />
                  </div>
                </div>
                <div className="rounded-xl border border-[var(--border-soft)] bg-[#f5f8fc] p-4">
                  <div className="text-xs text-[var(--ink-muted)]">截至当前步树势能净变化</div>
                  <div className="mt-1 font-mono text-xl font-bold text-blue-800">
                    {potSummary.totalDeltaPhi >= 0 ? '+' : ''}
                    {potSummary.totalDeltaPhi.toFixed(2)}
                  </div>
                </div>
                <div className="rounded-xl border border-[var(--border-soft)] bg-[#f5f8fc] p-4">
                  <div className="text-xs text-[var(--ink-muted)]">累计摊还代价 A = T + ΔΦ</div>
                  <div className="mt-1 font-mono text-xl font-bold text-blue-900">
                    {potSummary.totalAk.toFixed(2)}
                  </div>
                </div>
                <div className="rounded-xl border border-blue-200 bg-blue-50/50 p-4">
                  <div className="text-xs text-blue-900">单次伸展裂项上界 1 + 3 log₂ n</div>
                  <div className="mt-1 font-mono text-xl font-bold text-blue-900">
                    {potSummary.theoreticalCeiling.toFixed(2)}
                  </div>
                </div>
              </div>

              {/* Live per-step potential table */}
              <div className="overflow-x-auto rounded-xl border border-[var(--border-soft)]">
                <table className="w-full text-left text-sm sm:text-base leading-7 border-collapse">
                  <thead className="bg-[var(--surface-subtle)] text-[var(--ink-secondary)]">
                    <tr>
                      <th className="px-3.5 py-2.5 font-semibold">步骤 k</th>
                      <th className="px-3.5 py-2.5 font-semibold">操作与类型</th>
                      <th className="px-3.5 py-2.5 font-semibold text-right">
                        <MathFormula tex="T_k" />
                      </th>
                      <th className="px-3.5 py-2.5 font-semibold text-right">
                        <MathFormula tex="\Phi_{k-1}(v)\to\Phi_k(v)" />
                      </th>
                      <th className="px-3.5 py-2.5 font-semibold text-right">
                        <MathFormula tex="\Delta\Phi_k" />
                      </th>
                      <th className="px-3.5 py-2.5 font-semibold text-right">
                        <MathFormula tex="A_k = T_k+\Delta\Phi_k" />
                      </th>
                      <th className="px-3.5 py-2.5 font-semibold text-right">放缩上界</th>
                      <th className="px-3.5 py-2.5 font-semibold text-center">不等式校验</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-soft)]">
                    {potSummary.log.length === 0 ? (
                      <tr>
                        <td colSpan={8} className="px-4 py-6 text-center text-[var(--ink-muted)]">
                          向前单步播放或点击播放按钮，此处将实时记录每一步伸展的势能变化与摊还上界。
                        </td>
                      </tr>
                    ) : (
                      potSummary.log.map((row) => {
                        const holds = row.amortizedAk <= row.boundValue + 1e-6;
                        return (
                          <tr key={row.stepNo} className="hover:bg-[#f5f8fc]">
                            <td className="px-3.5 py-2 font-mono text-[var(--ink-muted)]">#{row.stepNo}</td>
                            <td className="px-3.5 py-2">
                              <span className="font-mono text-xs text-[var(--ink-muted)] mr-1.5">{row.opLabel}</span>
                              <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-xs font-semibold text-slate-800">
                                {row.tag}
                              </span>
                            </td>
                            <td className="px-3.5 py-2 font-mono text-right">{row.actualTk}</td>
                            <td className="px-3.5 py-2 font-mono text-right text-xs sm:text-sm">
                              {row.phiBeforeV.toFixed(2)} → {row.phiAfterV.toFixed(2)}
                            </td>
                            <td
                              className={`px-3.5 py-2 font-mono text-right ${
                                row.deltaPhiTree < 0 ? 'text-blue-700 font-semibold' : 'text-red-700'
                              }`}
                            >
                              {row.deltaPhiTree >= 0 ? '+' : ''}
                              {row.deltaPhiTree.toFixed(2)}
                            </td>
                            <td className="px-3.5 py-2 font-mono text-right font-semibold text-[var(--ink-primary)]">
                              {row.amortizedAk.toFixed(2)}
                            </td>
                            <td className="px-3.5 py-2 font-mono text-right text-blue-800">
                              {row.boundValue.toFixed(2)}
                            </td>
                            <td className="px-3.5 py-2 text-center">
                              <span
                                className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                                  holds
                                    ? 'bg-blue-50 text-blue-800 border border-blue-200'
                                    : 'bg-red-50 text-red-700 border border-red-200'
                                }`}
                              >
                                {holds ? '满足上界' : '超出上界'}
                              </span>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>

              <div className="rounded-xl border border-blue-200/80 bg-blue-50/45 p-4 text-sm sm:text-base leading-8 text-[var(--ink-secondary)]">
                <strong className="text-blue-900">裂项相消汇总：</strong>
                设单次伸展共经历 <MathFormula tex="m" /> 步（前 <MathFormula tex="m-1" /> 步均为双层伸展，末步至多一次单层伸展），把每一步的不等式相加，中间项 <MathFormula tex="\Phi_k(v)" /> 全部前后抵消，仅剩起点与终点：
                <MathFormula
                  display
                  tex="\sum_{k=1}^{m} A_k \;\le\; 1 + 3\bigl[\Phi_m(v) - \Phi_0(v)\bigr] \;=\; 1 + 3\bigl[\log_2 n - \log_2 |v_0|\bigr] \;\le\; 1 + 3\log_2 n \;=\; O(\log n)"
                />
                若切换到“逐层伸展”模式观察表格，可以发现某些单旋步的摊还代价会大于 <MathFormula tex="3[\Phi_k(v)-\Phi_{k-1}(v)]" />（每步都带有常数项 <MathFormula tex="+1" />，累加 <MathFormula tex="d" /> 步后无法消除线性项）。
              </div>
            </div>
          )}

          {proofTab === 'cases' && (
            <div className="space-y-5">
              <div className="flex flex-wrap gap-2">
                {(
                  [
                    { id: 'll', label: 'LL / RR（同侧双旋 · 关键证明）' },
                    { id: 'lr', label: 'LR / RL（异侧之字双旋）' },
                    { id: 'single', label: 'L / R（收尾单旋，至多一次）' },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setCaseTab(item.id)}
                    className={`rounded-lg border px-3.5 py-2 text-sm font-medium transition ${
                      caseTab === item.id
                        ? 'border-blue-600 bg-blue-50 text-blue-900 font-semibold'
                        : 'border-[var(--border-soft)] bg-white text-[var(--ink-secondary)]'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>

              <div className="rounded-xl border border-[var(--border-soft)] bg-[#f5f8fc] p-5 space-y-4 text-sm sm:text-base leading-8 text-[var(--ink-secondary)]">
                {caseTab === 'll' && (
                  <>
                    <div className="font-semibold text-[var(--ink-primary)]">
                      LL / RR 同侧双旋：为什么先旋祖父 g 能彻底消去常数代价 2？
                    </div>
                    <p>
                      旋转前后只有 <MathFormula tex="v, p, g" /> 三个节点的子树规模改变，且旋转后 <MathFormula tex="\Phi'(v) = \Phi(g)" />。实际旋转次数 <MathFormula tex="T_k = 2" />，因此：
                    </p>
                    <MathFormula
                      display
                      tex="A_k = 2 + \bigl[\Phi'(v) + \Phi'(p) + \Phi'(g)\bigr] - \bigl[\Phi(v) + \Phi(p) + \Phi(g)\bigr] = 2 + \Phi'(p) + \Phi'(g) - \Phi(v) - \Phi(p)"
                    />
                    <p>
                      观察旋转前的子树 <MathFormula tex="v" /> 与旋转后的子树 <MathFormula tex="g'" />：它们互不相交且均包含在旋转后的 <MathFormula tex="v'" /> 之内，满足 <MathFormula tex="|v| + |g'| < |v'|" />。利用 <MathFormula tex="\log_2 x" /> 的严格凹性，有：
                    </p>
                    <MathFormula
                      display
                      tex="\Phi(v) + \Phi'(g) = \log_2|v| + \log_2|g'| \;\le\; 2\log_2\frac{|v|+|g'|}{2} \;<\; 2\Phi'(v) - 2"
                    />
                    <p>
                      由此得到 <MathFormula tex="2 + \Phi'(g) < 2\Phi'(v) - \Phi(v)" />，再结合单调性 <MathFormula tex="\Phi'(p) \le \Phi'(v)" /> 与 <MathFormula tex="-\Phi(p) \le -\Phi(v)" />，常数 2 恰好抵消：
                    </p>
                    <MathFormula
                      display
                      tex="A_k \;\le\; \Phi'(v) + \bigl(2\Phi'(v) - \Phi(v)\bigr) - 2\Phi(v) \;=\; 3\bigl[\Phi'(v) - \Phi(v)\bigr]"
                    />
                  </>
                )}

                {caseTab === 'lr' && (
                  <>
                    <div className="font-semibold text-[var(--ink-primary)]">
                      LR / RL 异侧双旋：两棵孩子子树互不相交
                    </div>
                    <p>
                      旋转完成后 <MathFormula tex="p'" /> 与 <MathFormula tex="g'" /> 分别成为 <MathFormula tex="v'" /> 的左右子树，满足 <MathFormula tex="|p'| + |g'| < |v'|" />。直接应用对数凹性可得 <MathFormula tex="\Phi'(p) + \Phi'(g) \le 2\Phi'(v) - 2" />，因此：
                    </p>
                    <MathFormula
                      display
                      tex="A_k = 2 + \Phi'(p) + \Phi'(g) - \Phi(v) - \Phi(p) \;\le\; 2\Phi'(v) - 2\Phi(v) \;=\; 2\bigl[\Phi'(v) - \Phi(v)\bigr] \;\le\; 3\bigl[\Phi'(v) - \Phi(v)\bigr]"
                    />
                  </>
                )}

                {caseTab === 'single' && (
                  <>
                    <div className="font-semibold text-[var(--ink-primary)]">
                      L / R 收尾单旋：常数项 +1 在整趟伸展中至多出现一次
                    </div>
                    <p>
                      仅当 <MathFormula tex="v" /> 的初始深度为奇数时，最后一步需要与树根 <MathFormula tex="p" /> 做单次旋转。此时 <MathFormula tex="\Phi'(v) = \Phi(p)" /> 且 <MathFormula tex="\Phi'(p) \le \Phi'(v)" />：
                    </p>
                    <MathFormula
                      display
                      tex="A_k = 1 + \Phi'(p) - \Phi(v) \;\le\; 1 + \bigl[\Phi'(v) - \Phi(v)\bigr] \;\le\; 1 + 3\bigl[\Phi'(v) - \Phi(v)\bigr]"
                    />
                    <p>
                      因为这一常数项 <MathFormula tex="+1" /> 在整次伸展中最多只出现一次，所以不会破坏总体 <MathFormula tex="1 + 3\log_2 n" /> 的对数上界。
                    </p>
                  </>
                )}
              </div>

              {/* Interactive concavity visualizer */}
              <div className="rounded-xl border border-[var(--border-soft)] bg-white p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                  <span className="font-semibold text-[var(--ink-primary)]">
                    对数凹性直观检验（固定 <MathFormula tex="a + b = 16" />）
                  </span>
                  <span className="font-mono text-blue-800 font-semibold">
                    a = {valA}，b = {valB}
                  </span>
                </div>
                <input
                  type="range"
                  min={0.08}
                  max={0.92}
                  step={0.04}
                  value={concavityRatio}
                  onChange={(e) => setConcavityRatio(Number(e.target.value))}
                  className="w-full h-2 accent-[var(--algo-accent)] cursor-pointer"
                  aria-label="调整比例 a 与 b"
                />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm sm:text-base leading-7">
                  <div className="rounded-lg bg-[#f5f8fc] border border-[var(--border-soft)] px-4 py-2.5 font-mono">
                    左侧 <MathFormula tex="\log_2 a + \log_2 b" /> = <strong>{lhsLog.toFixed(3)}</strong>
                  </div>
                  <div className="rounded-lg bg-blue-50/50 border border-blue-200 px-4 py-2.5 font-mono text-blue-900">
                    上界 <MathFormula tex="2\log_2(a+b) - 2" /> = <strong>{rhsLog.toFixed(3)}</strong>
                    （差值 {(rhsLog - lhsLog).toFixed(3)} ≥ 0）
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      }
    />
  );
}
