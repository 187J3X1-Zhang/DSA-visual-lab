import { useMemo, useState } from 'react';
import { Crosshair, GitBranch, Layers, BarChart3 } from 'lucide-react';
import { AlgorithmPageShell } from '../../../components/common/AlgorithmPageShell';
import { PlaybackBar } from '../../../components/common/PlaybackBar';
import { CodePanel } from '../../../components/common/CodePanel';
import { MathFormula } from '../../../components/common/MathFormula';
import {
  INTERVAL_PRESETS,
  INTERVAL_QUERY_CODE,
  SEG_INSERT_CODE,
  SEG_QUERY_CODE,
  buildIntervalTree,
  buildSegmentTree,
  generateIntervalQueryTrace,
  generateSegInsertTrace,
  generateSegQueryTrace,
  type IntervalItem,
  type IntervalTreeModel,
  type IntervalTreeNode,
} from '../algorithms/stabbingTrace';

type MainMode = 'interval-tree' | 'segment-tree';
type SegSubMode = 'query' | 'insert';

interface TreeNodePos {
  x: number;
  y: number;
  slotW: number;
}

function layoutIntervalTree(model: IntervalTreeModel, width: number, topPad: number, rowGap: number) {
  const positions: Record<string, TreeNodePos> = {};
  if (!model.rootId) return positions;

  const place = (id: string | null, xMin: number, xMax: number, depth: number) => {
    if (!id) return;
    const midX = (xMin + xMax) / 2;
    positions[id] = { x: midX, y: topPad + depth * rowGap, slotW: xMax - xMin };
    const nd = model.nodeMap[id];
    place(nd.leftId, xMin, midX, depth + 1);
    place(nd.rightId, midX, xMax, depth + 1);
  };

  place(model.rootId, 28, width - 28, 0);
  return positions;
}

function buildNestedIntervals(n: number): IntervalItem[] {
  const palette = ['#1e3a8a', '#1d4ed8', '#2563eb', '#3b82f6', '#dc2626', '#b91c1c', '#ef4444'];
  return Array.from({ length: n }, (_, i) => {
    const gap = Math.max(2, Math.floor(44 / n));
    const l = 4 + i * gap;
    const r = 96 - i * gap;
    return {
      id: `I${i + 1}`,
      l,
      r: Math.max(l + 2, r),
      color: palette[i % palette.length],
    };
  });
}

export function IntervalSegmentModule() {
  const [presetId, setPresetId] = useState<string>(INTERVAL_PRESETS[0].id);
  const [mainMode, setMainMode] = useState<MainMode>('interval-tree');
  const [segSubMode, setSegSubMode] = useState<SegSubMode>('query');
  const [qx, setQx] = useState<number>(INTERVAL_PRESETS[0].defaultQx);
  const [selectedSegId, setSelectedSegId] = useState<string>(INTERVAL_PRESETS[0].defaultSegId);
  const [inspectedSegNodeId, setInspectedSegNodeId] = useState<number | null>(null);

  const [stepIndex, setStepIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [speedMs, setSpeedMs] = useState(1100);

  // Proof lab interactive nested scale slider
  const [labNestedN, setLabNestedN] = useState(8);

  const preset = useMemo(
    () => INTERVAL_PRESETS.find((p) => p.id === presetId) ?? INTERVAL_PRESETS[0],
    [presetId],
  );
  const intervals = preset.intervals;

  const intervalTree = useMemo(() => buildIntervalTree(intervals), [intervals]);
  const segmentTree = useMemo(() => buildSegmentTree(intervals), [intervals]);

  const activeSegInterval = useMemo(
    () => intervals.find((s) => s.id === selectedSegId) ?? intervals[0],
    [intervals, selectedSegId],
  );

  // Traces
  const itTrace = useMemo(
    () => generateIntervalQueryTrace(intervalTree, qx),
    [intervalTree, qx],
  );
  const segQueryTrace = useMemo(
    () => generateSegQueryTrace(segmentTree, qx),
    [segmentTree, qx],
  );
  const segInsertTrace = useMemo(
    () => generateSegInsertTrace(segmentTree, activeSegInterval),
    [segmentTree, activeSegInterval],
  );

  const activeTraceLength =
    mainMode === 'interval-tree'
      ? itTrace.length
      : segSubMode === 'query'
        ? segQueryTrace.length
        : segInsertTrace.length;

  const safeIdx = Math.min(stepIndex, Math.max(0, activeTraceLength - 1));
  const itStep = itTrace[Math.min(safeIdx, itTrace.length - 1)];
  const segQStep = segQueryTrace[Math.min(safeIdx, segQueryTrace.length - 1)];
  const segIStep = segInsertTrace[Math.min(safeIdx, segInsertTrace.length - 1)];

  // Instant same-dataset final query comparison metrics
  const itFinal = itTrace[itTrace.length - 1];
  const segQFinal = segQueryTrace[segQueryTrace.length - 1];
  const itTotalScans = (itFinal?.scannedHits ?? 0) + (itFinal?.scannedMisses ?? 0);
  const segPathCount = segQFinal?.pathNodeIds.length ?? 0;

  // Dynamic Interval Tree SVG width so even deep levels never collide
  const itSvgWidth = Math.max(1060, Math.pow(2, intervalTree.maxDepth) * 240);
  const itRowGap = 132;
  const itCardH = 96;
  const itTopPad = 64;
  const itSvgHeight = Math.max(250, itTopPad + (intervalTree.maxDepth + 1) * itRowGap + 18);

  const itPositions = useMemo(
    () => layoutIntervalTree(intervalTree, itSvgWidth, itTopPad, itRowGap),
    [intervalTree, itSvgWidth],
  );

  // Synthetic nested-n stress test for Proof Lab
  const labNestedModel = useMemo(() => {
    const items = buildNestedIntervals(labNestedN);
    const st = buildSegmentTree(items);
    const it = buildIntervalTree(items);
    return {
      n: labNestedN,
      naiveLeafEntries: st.naiveLeafEntries,
      segEntries: st.totalStoredEntries,
      itEntries: it.totalListEntries,
    };
  }, [labNestedN]);

  // 1D Plane geometry (width 940, padX 86, row spacing 32)
  const planeW = 940;
  const planePadX = 86;
  const planeX = (val: number) => planePadX + (val / 100) * (planeW - planePadX * 2);
  const planeStartY = 82;
  const planeRowGap = 32;
  const planeHeight = planeStartY + intervals.length * planeRowGap + 38;

  // Segment tree horizontal layout helpers (width 1020, h 32, rowH 64)
  const segSvgW = 1020;
  const eiCount = Math.max(1, segmentTree.elementaryIntervals.length);
  const segLeftPad = 66;
  const segTotalW = segSvgW - segLeftPad - 24;
  const eiWidth = segTotalW / eiCount;
  const segRowH = 64;
  const segTopOffset = 52;
  const segNodeH = 32;
  const segSvgHeight = segTopOffset + (segmentTree.maxDepth + 1) * segRowH + 24;

  const currentHitSet = useMemo(() => {
    if (mainMode === 'interval-tree') return new Set(itStep?.hitIds ?? []);
    if (segSubMode === 'query') return new Set(segQStep?.hitIds ?? []);
    return new Set([activeSegInterval.id]);
  }, [mainMode, segSubMode, itStep, segQStep, activeSegInterval]);

  const activeCaption =
    mainMode === 'interval-tree'
      ? itStep?.caption ?? ''
      : segSubMode === 'query'
        ? segQStep?.caption ?? ''
        : segIStep?.caption ?? '';

  const activeCodeLines =
    mainMode === 'interval-tree'
      ? itStep?.codeLines ?? []
      : segSubMode === 'query'
        ? segQStep?.codeLines ?? []
        : segIStep?.codeLines ?? [];

  const activeCodeTitle =
    mainMode === 'interval-tree'
      ? '参考代码：queryIntTree（区间树查询 · C++）'
      : segSubMode === 'query'
        ? '参考代码：querySegTree（线段树查询 · C++）'
        : '参考代码：insertSeg（线段树贪心插入 · C++）';

  const activeCode =
    mainMode === 'interval-tree'
      ? INTERVAL_QUERY_CODE
      : segSubMode === 'query'
        ? SEG_QUERY_CODE
        : SEG_INSERT_CODE;

  const selectedIntervalStats = segmentTree.perIntervalStats[activeSegInterval.id];

  const handlePresetSwitch = (nextId: string) => {
    const p = INTERVAL_PRESETS.find((item) => item.id === nextId) ?? INTERVAL_PRESETS[0];
    setIsPlaying(false);
    setPresetId(p.id);
    setQx(p.defaultQx);
    setSelectedSegId(p.defaultSegId);
    setInspectedSegNodeId(null);
    setStepIndex(0);
  };

  return (
    <AlgorithmPageShell
      sectionCode="07-A · B"
      title="区间树与线段树：一维穿刺查询"
      subtitle="Interval Tree & Segment Tree · 输出敏感 O(r + log n) · 空间 O(n) 对比 O(n log n)"
      coreIdea="在数轴上预先给定一组相对固定的区间，每当给出一个查询坐标 qx 时，需要找出所有覆盖它的区间。若每次都逐一扫描全部区间，即便只有极少数命中也要花费 O(n) 时间。区间树以端点中位线将区间分成三类，把跨越中位线的区间分别按左、右端点由外向内排序，查询时遇首个失配即可停步并剪去另一侧子树；线段树则把所有端点离散化为初级区间，并将每段区间贪心地存放在少数高层节点中，使查询只需沿根到叶走一条路径即可收集全部答案。"
      complexityMetrics={[
        {
          label: '穿刺查询时间',
          formula: 'O(r + \\log n)',
          note: '两者均为输出敏感算法，r 为命中区间数',
          tone: 'good',
        },
        {
          label: '区间树存储空间',
          formula: 'O(n)',
          note: '每段区间在 L、R 列表中各存 1 份，严格 2n 项',
          tone: 'good',
        },
        {
          label: '线段树存储空间',
          formula: 'O(n \\log n)',
          note: '经贪心向上合并，每段区间在每层至多存 2 份',
          tone: 'neutral',
        },
        {
          label: '构造预处理时间',
          formula: 'O(n \\log n)',
          note: '一次预处理后可反复支持在线查询',
          tone: 'good',
        },
      ]}
      visualization={
        <div className="space-y-5">
          {/* Top Mode Switcher + Presets */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex flex-wrap rounded-xl border border-[var(--border-soft)] bg-[var(--surface-subtle)] p-1">
              <button
                type="button"
                onClick={() => {
                  setIsPlaying(false);
                  setMainMode('interval-tree');
                  setStepIndex(0);
                }}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-sm font-medium transition ${
                  mainMode === 'interval-tree'
                    ? 'bg-white text-[var(--algo-accent)] shadow-xs font-semibold'
                    : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                }`}
              >
                <GitBranch className="h-4 w-4" />
                区间树（Interval Tree）
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsPlaying(false);
                  setMainMode('segment-tree');
                  setStepIndex(0);
                }}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-sm font-medium transition ${
                  mainMode === 'segment-tree'
                    ? 'bg-white text-[var(--algo-accent)] shadow-xs font-semibold'
                    : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                }`}
              >
                <Layers className="h-4 w-4" />
                线段树（Segment Tree）
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {INTERVAL_PRESETS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => handlePresetSwitch(p.id)}
                  className={`rounded-lg border px-3 py-1.5 text-sm transition ${
                    presetId === p.id
                      ? 'border-blue-500 bg-blue-50 text-blue-900 font-semibold'
                      : 'border-[var(--border-soft)] bg-white text-[var(--ink-secondary)] hover:border-blue-400'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          {/* Instant Same-Dataset Side-by-Side Comparison Strip */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
            <div
              className={`rounded-xl border px-4 py-3 flex flex-wrap items-center justify-between gap-2 transition ${
                mainMode === 'interval-tree'
                  ? 'border-blue-400 bg-blue-50/60'
                  : 'border-[var(--border-soft)] bg-white'
              }`}
            >
              <div className="font-semibold text-blue-950">
                区间树（当前数据集 · qx={qx}）
              </div>
              <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
                <span className="rounded bg-white border border-blue-200 px-2 py-0.5 text-blue-900 font-semibold">
                  表项 2n = {intervalTree.totalListEntries}
                </span>
                <span className="rounded bg-white border border-blue-200 px-2 py-0.5 text-blue-800">
                  本次扫描 {itTotalScans} 项（命中 {itFinal?.scannedHits ?? 0} + 停步 {itFinal?.scannedMisses ?? 0}）
                </span>
              </div>
            </div>

            <div
              className={`rounded-xl border px-4 py-3 flex flex-wrap items-center justify-between gap-2 transition ${
                mainMode === 'segment-tree'
                  ? 'border-red-400 bg-red-50/50'
                  : 'border-[var(--border-soft)] bg-white'
              }`}
            >
              <div className="font-semibold text-red-950">
                线段树（同数据集 · qx={qx}）
              </div>
              <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
                <span className="rounded bg-white border border-red-200 px-2 py-0.5 text-red-900 font-semibold">
                  预存总副本 = {segmentTree.totalStoredEntries}
                </span>
                <span className="rounded bg-white border border-red-200 px-2 py-0.5 text-red-800">
                  单路径节点 = {segPathCount} 个（命中 {segQFinal?.hitIds.length ?? 0}）
                </span>
              </div>
            </div>
          </div>

          {/* Sub-controls: Query line qx or Segment Tree Insert Selector */}
          <div className="rounded-xl border border-[var(--border-soft)] bg-[var(--surface-subtle)] px-4 py-3 space-y-3">
            {mainMode === 'segment-tree' && (
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[var(--border-soft)]">
                <div className="inline-flex rounded-lg border border-[var(--border-soft)] bg-white p-0.5">
                  <button
                    type="button"
                    onClick={() => {
                      setIsPlaying(false);
                      setSegSubMode('query');
                      setStepIndex(0);
                    }}
                    className={`rounded-md px-3 py-1.5 text-sm font-medium transition ${
                      segSubMode === 'query'
                        ? 'bg-[var(--algo-accent)] text-white'
                        : 'text-[var(--ink-secondary)]'
                    }`}
                  >
                    穿刺查询 querySegTree
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsPlaying(false);
                      setSegSubMode('insert');
                      setStepIndex(0);
                    }}
                    className={`rounded-md px-3 py-1.5 text-sm font-medium transition ${
                      segSubMode === 'insert'
                        ? 'bg-[var(--algo-accent)] text-white'
                        : 'text-[var(--ink-secondary)]'
                    }`}
                  >
                    贪心插入 insertSeg（展示向上合并）
                  </button>
                </div>

                {segSubMode === 'insert' && (
                  <div className="flex flex-wrap items-center gap-1.5 text-sm">
                    <span className="text-[var(--ink-secondary)]">选择要插入演示的区间：</span>
                    {intervals.map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => {
                          setIsPlaying(false);
                          setSelectedSegId(s.id);
                          setStepIndex(0);
                        }}
                        className={`rounded-md border px-2.5 py-1 font-mono text-xs font-semibold transition ${
                          activeSegInterval.id === s.id
                            ? 'border-blue-600 bg-blue-600 text-white'
                            : 'border-[var(--border-soft)] bg-white text-[var(--ink-secondary)] hover:border-blue-400'
                        }`}
                      >
                        {s.id} [{s.l},{s.r}]
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {(mainMode === 'interval-tree' || segSubMode === 'query') && (
              <div className="flex flex-wrap items-center gap-3 text-sm">
                <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--ink-primary)] shrink-0">
                  <Crosshair className="h-4 w-4 text-red-600" />
                  穿刺查询位置 <MathFormula tex="q_x" />：
                </span>
                <input
                  type="range"
                  min={0.5}
                  max={99.5}
                  step={1}
                  value={qx}
                  onChange={(e) => {
                    setIsPlaying(false);
                    setQx(Number(e.target.value));
                    setStepIndex(0);
                  }}
                  className="flex-1 min-w-[160px] h-2 accent-red-600 cursor-pointer"
                  aria-label="调整穿刺查询位置"
                />
                <span className="font-mono font-bold text-red-700 bg-white border border-red-200 rounded-lg px-3 py-1">
                  <MathFormula tex={`q_x = ${qx}`} />
                </span>
                {mainMode === 'interval-tree' && intervalTree.rootId && (
                  <button
                    type="button"
                    onClick={() => {
                      const rootMid = intervalTree.nodeMap[intervalTree.rootId!].xMid;
                      setIsPlaying(false);
                      setQx(rootMid);
                      setStepIndex(0);
                    }}
                    className="rounded-lg border border-blue-300 bg-blue-50 px-2.5 py-1 text-xs font-medium text-blue-900 hover:bg-blue-100 transition"
                  >
                    试试正中根中位线（{intervalTree.nodeMap[intervalTree.rootId].xMid}）
                  </button>
                )}
              </div>
            )}
          </div>

          {/* 1. Shared 1D Horizontal Interval Plane */}
          <div className="rounded-2xl border border-[var(--border-soft)] bg-[#f5f8fc] p-4 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
              <span className="font-semibold text-[var(--ink-primary)]">
                一维区间分布平面（共 {intervals.length} 段区间）
              </span>
              <span className="text-xs text-[var(--ink-muted)]">
                {mainMode === 'interval-tree'
                  ? '蓝色竖直虚线标出各树节点的中位分割线，红色箭头线为当前穿刺查询位置'
                  : '竖直浅灰虚线标出全部排序端点，将数轴切分为初级区间（EI）'}
              </span>
            </div>

            <div className="rounded-xl border border-[var(--border-soft)] bg-white p-3 overflow-x-auto">
              <svg
                viewBox={`0 0 ${planeW} ${planeHeight}`}
                className="w-full min-w-[780px]"
                style={{ height: `${planeHeight}px` }}
              >
                <defs>
                  <marker
                    id="stab-arrow-red"
                    viewBox="0 0 10 10"
                    refX="5"
                    refY="5"
                    markerWidth="6.5"
                    markerHeight="6.5"
                    orient="auto-start-reverse"
                  >
                    <path d="M 0 1.5 L 10 5 L 0 8.5 z" fill="#dc2626" />
                  </marker>
                </defs>

                {/* Background split guides — median-line badges strictly occupy y = 36..62 lane */}
                {mainMode === 'interval-tree'
                  ? intervalTree.nodes.map((nd) => {
                      const sx = planeX(nd.xMid);
                      const isActive = itStep?.currentNodeId === nd.id;
                      const isPruned = itStep?.nodeStates[nd.id] === 'pruned';
                      const badgeW = 64;
                      const badgeX = Math.max(12, Math.min(planeW - badgeW - 12, sx - badgeW / 2));
                      return (
                        <g key={nd.id} opacity={isPruned ? 0.25 : 1}>
                          <line
                            x1={sx}
                            y1={62}
                            x2={sx}
                            y2={planeHeight - 34}
                            stroke={isActive ? '#1d4ed8' : '#60a5fa'}
                            strokeWidth={isActive ? 2.6 : 1.6}
                            strokeDasharray={isActive ? '6 3' : '4 4'}
                          />
                          <rect
                            x={badgeX}
                            y={36}
                            width={badgeW}
                            height={24}
                            rx={6}
                            fill={isActive ? '#1d4ed8' : '#eff6ff'}
                            stroke={isActive ? '#1e3a8a' : '#93c5fd'}
                            strokeWidth={1.3}
                          />
                          <text
                            x={badgeX + badgeW / 2}
                            y={53}
                            textAnchor="middle"
                            fontSize="14"
                            fontWeight="700"
                            fontFamily="Consolas, 'SimSun', monospace"
                            fill={isActive ? '#ffffff' : '#1e3a8a'}
                          >
                            {nd.label}:{nd.xMid}
                          </text>
                        </g>
                      );
                    })
                  : segmentTree.endpoints.map((ep) => {
                      const sx = planeX(ep);
                      return (
                        <g key={ep}>
                          <line
                            x1={sx}
                            y1={42}
                            x2={sx}
                            y2={planeHeight - 34}
                            stroke="#cbd5e1"
                            strokeWidth="1.3"
                            strokeDasharray="3 3"
                          />
                        </g>
                      );
                    })}

                {/* Horizontal intervals on individual non-overlapping lanes */}
                {intervals.map((s, rowIdx) => {
                  const y = planeStartY + rowIdx * planeRowGap;
                  const x1 = planeX(s.l);
                  const x2 = planeX(s.r);
                  const isHit = currentHitSet.has(s.id);
                  const isScanning =
                    mainMode === 'interval-tree' && itStep?.activeIntervalId === s.id;
                  const isDimmed =
                    mainMode === 'segment-tree' &&
                    segSubMode === 'insert' &&
                    s.id !== activeSegInterval.id;

                  const strokeColor = isScanning
                    ? '#dc2626'
                    : isHit
                      ? '#1d4ed8'
                      : s.color;

                  const labelRight = x2 < planeW - 135;
                  const labelX = labelRight ? x2 + 12 : x1 - 12;
                  const labelAnchor = labelRight ? 'start' : 'end';

                  return (
                    <g key={s.id} opacity={isDimmed ? 0.25 : 1}>
                      {isScanning && (
                        <line
                          x1={x1}
                          y1={y}
                          x2={x2}
                          y2={y}
                          stroke="#fca5a5"
                          strokeWidth="16"
                          strokeLinecap="round"
                          opacity="0.55"
                        />
                      )}
                      <line
                        x1={x1}
                        y1={y}
                        x2={x2}
                        y2={y}
                        stroke={strokeColor}
                        strokeWidth={isHit || isScanning ? 7.5 : 5.5}
                        strokeLinecap="round"
                      />
                      <circle cx={x1} cy={y} r="6" fill="#ffffff" stroke={strokeColor} strokeWidth="2.5" />
                      <circle cx={x2} cy={y} r="6" fill={strokeColor} stroke="#ffffff" strokeWidth="1.8" />
                      <text
                        x={labelX}
                        y={y + 5}
                        textAnchor={labelAnchor}
                        fontSize="14.5"
                        fontWeight="700"
                        fontFamily="Consolas, 'SimSun', monospace"
                        fill={isScanning ? '#b91c1c' : isHit ? '#1e3a8a' : '#334866'}
                      >
                        {s.id} [{s.l},{s.r}]
                      </text>
                    </g>
                  );
                })}

                {/* Axis baseline */}
                <line
                  x1={planePadX - 10}
                  y1={planeHeight - 32}
                  x2={planeW - planePadX + 10}
                  y2={planeHeight - 32}
                  stroke="#64748b"
                  strokeWidth="1.8"
                />
                {[0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100].map((tick) => {
                  const tx = planeX(tick);
                  return (
                    <g key={tick}>
                      <line
                        x1={tx}
                        y1={planeHeight - 32}
                        x2={tx}
                        y2={planeHeight - 25}
                        stroke="#64748b"
                        strokeWidth="1.6"
                      />
                      <text
                        x={tx}
                        y={planeHeight - 8}
                        textAnchor="middle"
                        fontSize="14"
                        fontFamily="Consolas, 'SimSun', monospace"
                        fill="#475569"
                      >
                        {tick}
                      </text>
                    </g>
                  );
                })}

                {/* Stabbing query line qx — badge strictly occupies y = 4..28 lane */}
                {(mainMode === 'interval-tree' || segSubMode === 'query') && (
                  <g>
                    <line
                      x1={planeX(qx)}
                      y1={28}
                      x2={planeX(qx)}
                      y2={planeHeight - 34}
                      stroke="#dc2626"
                      strokeWidth="3"
                      markerEnd="url(#stab-arrow-red)"
                    />
                    <rect
                      x={Math.max(24, Math.min(planeW - 108, planeX(qx) - 42))}
                      y={4}
                      width={84}
                      height={24}
                      rx={6}
                      fill="#dc2626"
                    />
                    <text
                      x={Math.max(66, Math.min(planeW - 66, planeX(qx)))}
                      y={21}
                      textAnchor="middle"
                      fontSize="14.5"
                      fontWeight="700"
                      fontFamily="Consolas, 'SimSun', monospace"
                      fill="#ffffff"
                    >
                      qx={qx}
                    </text>
                  </g>
                )}
              </svg>
            </div>

            {/* 2A. Interval Tree Structure View */}
            {mainMode === 'interval-tree' && itStep && (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                  <span className="font-semibold text-[var(--ink-primary)]">
                    区间树结构与关联有序表（<MathFormula tex="\mathcal{L}" /> 按左端点升序 · <MathFormula tex="\mathcal{R}" /> 按右端点降序）
                  </span>
                  <div className="flex flex-wrap items-center gap-3 font-mono text-xs text-[var(--ink-secondary)]">
                    <span>命中扫描：{itStep.scannedHits} 次</span>
                    <span>失配停步：{itStep.scannedMisses} 次</span>
                    <span className="text-blue-800 font-bold">
                      已报告：{itStep.hitIds.length > 0 ? itStep.hitIds.join('、') : '暂无'}
                    </span>
                  </div>
                </div>

                <div className="rounded-xl border border-[var(--border-soft)] bg-white p-3 overflow-x-auto">
                  <svg
                    viewBox={`0 0 ${itSvgWidth} ${itSvgHeight}`}
                    className="w-full"
                    style={{ minWidth: `${itSvgWidth}px`, height: `${itSvgHeight}px` }}
                  >
                    <defs>
                      <marker
                        id="it-edge-active"
                        viewBox="0 0 10 10"
                        refX="8"
                        refY="5"
                        markerWidth="6.5"
                        markerHeight="6.5"
                        orient="auto"
                      >
                        <path d="M 0 1 L 10 5 L 0 9 z" fill="#1d4ed8" />
                      </marker>
                      <marker
                        id="it-edge-normal"
                        viewBox="0 0 10 10"
                        refX="8"
                        refY="5"
                        markerWidth="6"
                        markerHeight="6"
                        orient="auto"
                      >
                        <path d="M 0 1.5 L 10 5 L 0 8.5 z" fill="#94a3b8" />
                      </marker>
                    </defs>

                    {/* Edges */}
                    {intervalTree.nodes.map((nd) => {
                      const pPos = itPositions[nd.id];
                      if (!pPos) return null;
                      return (
                        <g key={`edges-${nd.id}`}>
                          {[
                            { cid: nd.leftId, tag: 'L' },
                            { cid: nd.rightId, tag: 'R' },
                          ].map(({ cid, tag }) => {
                            if (!cid) return null;
                            const cPos = itPositions[cid];
                            if (!cPos) return null;
                            const cState = itStep.nodeStates[cid];
                            const onPath =
                              itStep.pathNodeIds.includes(nd.id) &&
                              itStep.pathNodeIds.includes(cid);
                            const pruned = cState === 'pruned';
                            return (
                              <g key={`${nd.id}-${cid}`}>
                                <line
                                  x1={pPos.x}
                                  y1={pPos.y + itCardH / 2}
                                  x2={cPos.x}
                                  y2={cPos.y - itCardH / 2 - 2}
                                  stroke={onPath ? '#1d4ed8' : pruned ? '#fca5a5' : '#94a3b8'}
                                  strokeWidth={onPath ? 3 : 1.8}
                                  strokeDasharray={pruned ? '5 4' : undefined}
                                  markerEnd={
                                    onPath
                                      ? 'url(#it-edge-active)'
                                      : pruned
                                        ? undefined
                                        : 'url(#it-edge-normal)'
                                  }
                                />
                                {pruned && (
                                  <text
                                    x={(pPos.x + cPos.x) / 2 + (tag === 'L' ? -24 : 24)}
                                    y={(pPos.y + cPos.y) / 2 + 4}
                                    textAnchor="middle"
                                    fontSize="14"
                                    fontWeight="700"
                                    fontFamily="Consolas, 'SimSun', monospace"
                                    fill="#dc2626"
                                  >
                                    已剪枝
                                  </text>
                                )}
                              </g>
                            );
                          })}
                        </g>
                      );
                    })}

                    {/* Tree Node Cards */}
                    {intervalTree.nodes.map((nd: IntervalTreeNode) => {
                      const pos = itPositions[nd.id];
                      if (!pos) return null;
                      const st = itStep.nodeStates[nd.id];
                      const isActive = itStep.currentNodeId === nd.id;
                      const isPruned = st === 'pruned';
                      const isVisited = st === 'visited';

                      const desiredW = Math.max(220, 96 + nd.leftList.length * 28);
                      const maxSlotW = Math.max(150, pos.slotW - 12);
                      const cardW = Math.min(maxSlotW, Math.min(340, desiredW));
                      const leftX = pos.x - cardW / 2;
                      const topY = pos.y - itCardH / 2;

                      const borderStroke = isActive
                        ? '#1d4ed8'
                        : isVisited
                          ? '#2563eb'
                          : isPruned
                            ? '#fca5a5'
                            : '#94a3b8';
                      const fillBg = isActive
                        ? '#eff6ff'
                        : isVisited
                          ? '#dbeafe'
                          : isPruned
                            ? '#fef2f2'
                            : '#ffffff';

                      const lText = nd.leftList.map((x) => x.id).join(' ');
                      const rText = nd.rightList.map((x) => x.id).join(' ');

                      return (
                        <g key={nd.id} opacity={isPruned ? 0.45 : 1}>
                          <rect
                            x={leftX}
                            y={topY}
                            width={cardW}
                            height={itCardH}
                            rx={10}
                            fill={fillBg}
                            stroke={borderStroke}
                            strokeWidth={isActive ? 2.8 : 1.7}
                          />
                          <text
                            x={pos.x}
                            y={topY + 26}
                            textAnchor="middle"
                            fontSize="15.5"
                            fontWeight="700"
                            fontFamily="Consolas, 'SimSun', monospace"
                            fill={isActive ? '#1d4ed8' : '#0f172a'}
                          >
                            节点 {nd.label} · xmid = {nd.xMid}
                          </text>
                          <text
                            x={pos.x}
                            y={topY + 54}
                            textAnchor="middle"
                            fontSize="14.5"
                            fontWeight={isActive && itStep.activeList === 'L' ? '700' : '500'}
                            fontFamily="Consolas, 'SimSun', monospace"
                            fill={isActive && itStep.activeList === 'L' ? '#1d4ed8' : '#334866'}
                          >
                            L: [{lText}]
                          </text>
                          <text
                            x={pos.x}
                            y={topY + 80}
                            textAnchor="middle"
                            fontSize="14.5"
                            fontWeight={isActive && itStep.activeList === 'R' ? '700' : '500'}
                            fontFamily="Consolas, 'SimSun', monospace"
                            fill={isActive && itStep.activeList === 'R' ? '#dc2626' : '#334866'}
                          >
                            R: [{rText}]
                          </text>
                        </g>
                      );
                    })}
                  </svg>
                </div>

                {/* Focused Active Node L/R List Detail Strip */}
                {itStep.currentNodeId && intervalTree.nodeMap[itStep.currentNodeId] && (
                  <div className="rounded-xl border border-blue-200 bg-blue-50/40 p-4 space-y-2.5">
                    {(() => {
                      const nd = intervalTree.nodeMap[itStep.currentNodeId];
                      return (
                        <>
                          <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                            <span className="font-semibold text-blue-950">
                              当前检查节点 {nd.label}（中位线 <MathFormula tex={`x_{\\text{mid}} = ${nd.xMid}`} />）
                            </span>
                            <span className="text-xs text-blue-800">
                              {itStep.activeList === 'L' && '因 qx < xmid，按左端点升序扫描 L（由外向内），遇首个 l > qx 立即早停'}
                              {itStep.activeList === 'R' && '因 qx > xmid，按右端点降序扫描 R（由外向内），遇首个 r < qx 立即早停'}
                              {itStep.activeList === 'BOTH' && '恰好落在中位线上，全部跨越区间均命中'}
                              {itStep.activeList === null && '准备比较 qx 与中位线位置'}
                            </span>
                          </div>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                            {/* L List */}
                            <div
                              className={`rounded-lg border p-2.5 bg-white ${
                                itStep.activeList === 'L' ? 'border-blue-400 ring-1 ring-blue-200' : 'border-[var(--border-soft)] opacity-70'
                              }`}
                            >
                              <div className="text-xs font-semibold text-blue-900 mb-1.5">
                                列表 <MathFormula tex="\mathcal{L}" />（左端点升序，从外向内 → 首个 l &gt; qx 必停）
                              </div>
                              <div className="flex flex-wrap gap-1.5">
                                {nd.leftList.map((item, idx) => {
                                  const isCur =
                                    itStep.activeList === 'L' && itStep.activeEntryIndex === idx;
                                  const isHit = itStep.hitIds.includes(item.id);
                                  const isMiss = isCur && itStep.phase === 'scan-miss';
                                  return (
                                    <span
                                      key={item.id}
                                      className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 font-mono text-xs font-semibold ${
                                        isMiss
                                          ? 'border-red-500 bg-red-100 text-red-900'
                                          : isCur
                                            ? 'border-blue-600 bg-blue-600 text-white'
                                            : isHit
                                              ? 'border-blue-300 bg-blue-50 text-blue-900'
                                              : 'border-slate-200 bg-slate-50 text-slate-700'
                                      }`}
                                    >
                                      {item.id}(l={item.l})
                                      {isMiss && ' ✕ 停'}
                                    </span>
                                  );
                                })}
                              </div>
                            </div>

                            {/* R List */}
                            <div
                              className={`rounded-lg border p-2.5 bg-white ${
                                itStep.activeList === 'R' ? 'border-red-400 ring-1 ring-red-200' : 'border-[var(--border-soft)] opacity-70'
                              }`}
                            >
                              <div className="text-xs font-semibold text-red-900 mb-1.5">
                                列表 <MathFormula tex="\mathcal{R}" />（右端点降序，从外向内 → 首个 r &lt; qx 必停）
                              </div>
                              <div className="flex flex-wrap gap-1.5">
                                {nd.rightList.map((item, idx) => {
                                  const isCur =
                                    itStep.activeList === 'R' && itStep.activeEntryIndex === idx;
                                  const isHit = itStep.hitIds.includes(item.id);
                                  const isMiss = isCur && itStep.phase === 'scan-miss';
                                  return (
                                    <span
                                      key={item.id}
                                      className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 font-mono text-xs font-semibold ${
                                        isMiss
                                          ? 'border-red-500 bg-red-100 text-red-900'
                                          : isCur
                                            ? 'border-blue-600 bg-blue-600 text-white'
                                            : isHit
                                              ? 'border-blue-300 bg-blue-50 text-blue-900'
                                              : 'border-slate-200 bg-slate-50 text-slate-700'
                                      }`}
                                    >
                                      {item.id}(r={item.r})
                                      {isMiss && ' ✕ 停'}
                                    </span>
                                  );
                                })}
                              </div>
                            </div>
                          </div>
                        </>
                      );
                    })()}
                  </div>
                )}
              </div>
            )}

            {/* 2B. Segment Tree Structure View (Aligned Horizontal Span Bars) */}
            {mainMode === 'segment-tree' && (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                  <span className="font-semibold text-[var(--ink-primary)]">
                    线段树作用域分层视图（共 {eiCount} 段初级区间 · 树高 {segmentTree.maxDepth} · 点击任意节点可查看详情）
                  </span>
                  <div className="flex flex-wrap items-center gap-3 text-xs font-mono">
                    {segSubMode === 'query' && segQStep && (
                      <>
                        <span>路径节点数：{segQStep.pathNodeIds.length}</span>
                        <span className="text-blue-800 font-bold">
                          已报告：{segQStep.hitIds.length > 0 ? segQStep.hitIds.join('、') : '暂无'}
                        </span>
                      </>
                    )}
                    {segSubMode === 'insert' && segIStep && (
                      <>
                        <span className="text-blue-800 font-semibold">
                          贪心存入：{segIStep.storedNodeIds.length} 节点
                        </span>
                        <span className="text-red-800 font-semibold">
                          跨界递归：{segIStep.recursedNodeIds.length} 节点
                        </span>
                      </>
                    )}
                  </div>
                </div>

                <div className="rounded-xl border border-[var(--border-soft)] bg-white p-3 overflow-x-auto">
                  <svg
                    viewBox={`0 0 ${segSvgW} ${segSvgHeight}`}
                    className="w-full min-w-[820px]"
                    style={{ height: `${segSvgHeight}px` }}
                  >
                    {/* In insert mode, highlight the target interval's EI span band */}
                    {segSubMode === 'insert' && (() => {
                      const firstEi = segmentTree.elementaryIntervals.findIndex(
                        (ei) => activeSegInterval.l <= ei.l,
                      );
                      let lastEi = -1;
                      for (let k = segmentTree.elementaryIntervals.length - 1; k >= 0; k--) {
                        if (segmentTree.elementaryIntervals[k].r <= activeSegInterval.r) {
                          lastEi = k;
                          break;
                        }
                      }
                      if (firstEi === -1 || lastEi < firstEi) return null;
                      const bx = segLeftPad + firstEi * eiWidth;
                      const bw = (lastEi - firstEi + 1) * eiWidth;
                      return (
                        <g>
                          <rect
                            x={bx}
                            y={24}
                            width={bw}
                            height={segSvgHeight - 34}
                            fill="#dc2626"
                            fillOpacity="0.07"
                            stroke="#dc2626"
                            strokeWidth="1.6"
                            strokeDasharray="5 4"
                            rx={6}
                          />
                          <text
                            x={bx + bw / 2}
                            y={18}
                            textAnchor="middle"
                            fontSize="14"
                            fontWeight="700"
                            fill="#b91c1c"
                            fontFamily="Consolas, 'SimSun', monospace"
                          >
                            待插入区间 {activeSegInterval.id} [{activeSegInterval.l}, {activeSegInterval.r}]
                          </text>
                        </g>
                      );
                    })()}

                    {/* Depth row labels */}
                    {Array.from({ length: segmentTree.maxDepth + 1 }, (_, d) => (
                      <text
                        key={`dl-${d}`}
                        x={32}
                        y={segTopOffset + d * segRowH + 21}
                        textAnchor="middle"
                        fontSize="14"
                        fontWeight="600"
                        fontFamily="Consolas, 'SimSun', monospace"
                        fill="#475569"
                      >
                        d={d}
                      </text>
                    ))}

                    {/* Parent-Child connectors */}
                    {segmentTree.nodes.map((nd) => {
                      const px = segLeftPad + ((nd.eiLo + nd.eiHi) / 2) * eiWidth;
                      const py = segTopOffset + nd.depth * segRowH + segNodeH;
                      return (
                        <g key={`se-${nd.id}`}>
                          {[nd.leftId, nd.rightId].map((cid) => {
                            if (cid === null) return null;
                            const cnd = segmentTree.nodes[cid];
                            const cx = segLeftPad + ((cnd.eiLo + cnd.eiHi) / 2) * eiWidth;
                            const cy = segTopOffset + cnd.depth * segRowH;
                            const onQPath =
                              segSubMode === 'query' &&
                              segQStep?.pathNodeIds.includes(nd.id) &&
                              segQStep?.pathNodeIds.includes(cid);
                            return (
                              <path
                                key={`${nd.id}-${cid}`}
                                d={`M ${px} ${py} C ${px} ${(py + cy) / 2}, ${cx} ${(py + cy) / 2}, ${cx} ${cy}`}
                                fill="none"
                                stroke={onQPath ? '#dc2626' : '#cbd5e1'}
                                strokeWidth={onQPath ? 2.8 : 1.4}
                              />
                            );
                          })}
                        </g>
                      );
                    })}

                    {/* Span bar nodes */}
                    {segmentTree.nodes.map((nd) => {
                      const x = segLeftPad + nd.eiLo * eiWidth + 2;
                      const w = Math.max(14, (nd.eiHi - nd.eiLo) * eiWidth - 4);
                      const y = segTopOffset + nd.depth * segRowH;

                      let fill = '#f1f5f9';
                      let stroke = '#94a3b8';
                      let textColor = '#334866';
                      let strokeW = 1.5;

                      if (segSubMode === 'insert' && segIStep) {
                        const st = segIStep.nodeStates[nd.id];
                        if (st === 'stored') {
                          fill = '#1d4ed8';
                          stroke = '#1e3a8a';
                          textColor = '#ffffff';
                          strokeW = 2.2;
                        } else if (st === 'active') {
                          fill = '#fee2e2';
                          stroke = '#dc2626';
                          textColor = '#991b1b';
                          strokeW = 2.6;
                        } else if (st === 'recursed') {
                          fill = '#fef2f2';
                          stroke = '#ef4444';
                          textColor = '#991b1b';
                          strokeW = 2;
                        } else if (st === 'disjoint') {
                          fill = '#f8fafc';
                          stroke = '#d4e0f0';
                          textColor = '#94a3b8';
                        }
                      } else if (segSubMode === 'query' && segQStep) {
                        const st = segQStep.nodeStates[nd.id];
                        if (st === 'active') {
                          fill = '#dc2626';
                          stroke = '#991b1b';
                          textColor = '#ffffff';
                          strokeW = 2.6;
                        } else if (st === 'visited') {
                          fill = '#1d4ed8';
                          stroke = '#1e3a8a';
                          textColor = '#ffffff';
                          strokeW = 2.2;
                        } else if (st === 'pruned') {
                          fill = '#f8fafc';
                          stroke = '#d4e0f0';
                          textColor = '#94a3b8';
                        } else if (nd.storedIds.length > 0) {
                          fill = '#dbeafe';
                          stroke = '#60a5fa';
                          textColor = '#1e3a8a';
                        }
                      }

                      const isInspected = inspectedSegNodeId === nd.id;
                      const labelStr =
                        segSubMode === 'insert'
                          ? segIStep?.nodeStates[nd.id] === 'stored'
                            ? `存入 ${activeSegInterval.id}`
                            : w > 72
                              ? `[${nd.l},${nd.r}]`
                              : ''
                          : nd.storedIds.length > 0
                            ? w > 58
                              ? nd.storedIds.join(',')
                              : `${nd.storedIds.length}`
                            : w > 82
                              ? `[${nd.l},${nd.r}]`
                              : '';

                      return (
                        <g
                          key={nd.id}
                          className="cursor-pointer"
                          onClick={() => setInspectedSegNodeId(nd.id)}
                        >
                          <rect
                            x={x}
                            y={y}
                            width={w}
                            height={segNodeH}
                            rx={6}
                            fill={fill}
                            stroke={isInspected ? '#2563eb' : stroke}
                            strokeWidth={isInspected ? 3 : strokeW}
                          />
                          {labelStr && (
                            <text
                              x={x + w / 2}
                              y={y + 21}
                              textAnchor="middle"
                              fontSize="14"
                              fontWeight="700"
                              fontFamily="Consolas, 'SimSun', monospace"
                              fill={textColor}
                            >
                              {labelStr.length > Math.floor(w / 9.5)
                                ? `${nd.storedIds.length}段`
                                : labelStr}
                            </text>
                          )}
                        </g>
                      );
                    })}

                    {/* Query stabbing line projected into Segment Tree EI column */}
                    {segSubMode === 'query' && (() => {
                      const eiIdx = segmentTree.elementaryIntervals.findIndex(
                        (ei) => qx >= ei.l && qx <= ei.r,
                      );
                      if (eiIdx === -1) return null;
                      const ei = segmentTree.elementaryIntervals[eiIdx];
                      const frac = ei.r > ei.l ? (qx - ei.l) / (ei.r - ei.l) : 0.5;
                      const lineX = segLeftPad + (eiIdx + frac) * eiWidth;
                      return (
                        <g pointerEvents="none">
                          <line
                            x1={lineX}
                            y1={24}
                            x2={lineX}
                            y2={segSvgHeight - 10}
                            stroke="#dc2626"
                            strokeWidth="2.4"
                            strokeDasharray="5 3"
                          />
                          <text
                            x={Math.max(120, Math.min(segSvgW - 120, lineX))}
                            y={18}
                            textAnchor="middle"
                            fontSize="14"
                            fontWeight="700"
                            fill="#b91c1c"
                            fontFamily="Consolas, 'SimSun', monospace"
                          >
                            qx = {qx} 落入 EI#{eiIdx + 1} [{ei.l},{ei.r}]
                          </text>
                        </g>
                      );
                    })()}
                  </svg>
                </div>

                {/* Clicked Node Inspector */}
                {inspectedSegNodeId !== null && segmentTree.nodes[inspectedSegNodeId] && (
                  <div className="rounded-lg border border-blue-200 bg-blue-50/50 px-4 py-2.5 text-sm flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-blue-950">
                      选中节点（深度 d = {segmentTree.nodes[inspectedSegNodeId].depth}）：作用域{' '}
                      <strong>
                        [{segmentTree.nodes[inspectedSegNodeId].l}, {segmentTree.nodes[inspectedSegNodeId].r}]
                      </strong>
                    </span>
                    <span className="font-mono text-blue-900">
                      预存集合 Int(v) ={' '}
                      {segmentTree.nodes[inspectedSegNodeId].storedIds.length > 0
                        ? `{ ${segmentTree.nodes[inspectedSegNodeId].storedIds.join(', ')} }`
                        : '∅（空）'}
                    </span>
                  </div>
                )}
              </div>
            )}

            {/* Step Caption */}
            <div className="rounded-xl border border-[var(--border-soft)] bg-white p-4">
              <p className="text-base leading-8 text-[var(--ink-primary)]">{activeCaption}</p>
            </div>
          </div>

          <PlaybackBar
            stepIndex={safeIdx}
            totalSteps={activeTraceLength}
            isPlaying={isPlaying}
            speedMs={speedMs}
            onStepChange={setStepIndex}
            onPlayingChange={setIsPlaying}
            onReset={() => setStepIndex(0)}
            onSpeedChange={setSpeedMs}
          />

          <CodePanel
            title={activeCodeTitle}
            lines={activeCode}
            activeLines={activeCodeLines}
            defaultOpen={false}
          />
        </div>
      }
      explanation={
        <div className="space-y-5 leading-8">
          <div className="space-y-3">
            <h3 className="text-lg font-semibold text-[var(--ink-primary)]">
              一、区间树：先解决“有公共点”的特例，再分而治之
            </h3>
            <p className="leading-8">
              面对一组相互交叠的区间，直接按左端点排序并不能快速筛出包含 <MathFormula tex="q_x" /> 的所有区间，因为左端点很小的长区间可能早就结束了。区间树换了一个切入点：先考虑所有区间都穿过同一个点 <MathFormula tex="m" /> 的简单情形。当 <MathFormula tex="q_x > m" /> 时，所有区间的左端点都已在 <MathFormula tex="q_x" /> 左侧，一段区间能否被刺中，只取决于它的右端点是否够远（<MathFormula tex="r_i \ge q_x" />）。只要提前把所有区间按<strong>由外向内</strong>的顺序分别排成两份列表——左端点升序 <MathFormula tex="\mathcal{L}" /> 与右端点降序 <MathFormula tex="\mathcal{R}" />，查询时顺次扫描，<strong>一旦遇到第一个失配区间即可立刻早停</strong>（后面的区间只会更靠内，绝无可能够到 <MathFormula tex="q_x" />）。
            </p>
            <p className="leading-8">
              对于一般区间集，我们取所有端点的中位点 <MathFormula tex="x_{\text{mid}}" />，将区间划分为严格在左的 <MathFormula tex="S_{\text{left}}" />、跨越中位线的 <MathFormula tex="S_{\text{mid}}" /> 与严格在右的 <MathFormula tex="S_{\text{right}}" />。根节点用 <MathFormula tex="\mathcal{L}" /> 与 <MathFormula tex="\mathcal{R}" /> 两份列表存好 <MathFormula tex="S_{\text{mid}}" />，其余两类递归交给左右子树。因为 <MathFormula tex="\max(|S_{\text{left}}|, |S_{\text{right}}|) \le n/2" />，树高严格为 <MathFormula tex="O(\log n)" />；且每段区间只归属于唯一节点，总空间严格是 <MathFormula tex="O(n)" />。
            </p>
          </div>

          <div className="space-y-3">
            <h3 className="text-lg font-semibold text-[var(--ink-primary)]">
              二、线段树：从端点离散化到贪心向上合并
            </h3>
            <p className="leading-8">
              线段树走的是另一条思路：先把所有区间的端点排序，把整条数轴切成至多 <MathFormula tex="2n - 1" /> 段相邻端点之间的<strong>初级区间（Elementary Interval，简称 EI）</strong>。落在同一段初级区间内的任意查询点，答案集合完全相同。
            </p>
            <p className="leading-8">
              如果直接把每个初级区间命中的所有区间都存在叶子上，查询虽然只需 <MathFormula tex="O(r + \log n)" />，但当许多长区间层层叠加时，单个区间可能横跨 <MathFormula tex="\Omega(n)" /> 个叶子，总空间会膨胀到 <MathFormula tex="\Omega(n^2)" />。线段树的巧妙之处在于：以所有初级区间为叶子建一棵平衡二叉树，令每个内部节点的作用域 <MathFormula tex="R(v)" /> 等于其子孙初级区间之并；插入区间 <MathFormula tex="s" /> 时，只要发现某高层节点满足 <MathFormula tex="R(v) \subseteq s" />，就<strong>贪心地直接把 <MathFormula tex="s" /> 存入节点 <MathFormula tex="v" /></strong> 而不再拆到更下层。这样一来，查询依然只需沿一条根到叶的路径输出沿途节点的预存列表，而每层至多存入 2 个节点（否则必有亲兄弟被同时覆盖，按贪心原则早就合并存进父节点了），总空间骤降到 <MathFormula tex="O(n\log n)" />。
            </p>
          </div>
        </div>
      }
      complexityLab={
        <div className="rounded-2xl border border-[var(--border-soft)] bg-white p-6 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="inline-flex items-center gap-2 text-lg font-semibold text-[var(--ink-primary)]">
              <BarChart3 className="h-5 w-5 text-[var(--algo-accent)]" />
              空间复杂度与“每层至多访问 4 个节点”交互实验室
            </h3>
            <span className="font-mono text-xs rounded-full bg-blue-50 border border-blue-200 px-3 py-1 text-blue-900">
              当前数据集：{preset.label}
            </span>
          </div>

          {/* Live 3-Way Space Comparison */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div className="rounded-xl border border-[var(--border-soft)] bg-[#f5f8fc] p-5 space-y-4">
              <div className="text-sm sm:text-base font-semibold text-[var(--ink-primary)]">
                1. 当前数据集的实测存储条目数对比（<MathFormula tex={`n = ${intervals.length}`} />）
              </div>
              {[
                {
                  name: '朴素初级区间表（仅存叶子）',
                  formula: '\\Omega(n^2)',
                  count: segmentTree.naiveLeafEntries,
                  barClass: 'bg-red-600',
                  note: '每段区间在所跨全部叶子各留一份复本',
                },
                {
                  name: '线段树（贪心向上合并）',
                  formula: 'O(n \\log n)',
                  count: segmentTree.totalStoredEntries,
                  barClass: 'bg-blue-500',
                  note: '合并到高层作用域，大幅削减冗余条目',
                },
                {
                  name: '区间树（L 与 R 关联表）',
                  formula: 'O(n)',
                  count: intervalTree.totalListEntries,
                  barClass: 'bg-blue-700',
                  note: `每段区间只在唯一节点存 2 份，精确等于 2n = ${2 * intervals.length}`,
                },
              ].map((row) => {
                const maxVal = Math.max(
                  segmentTree.naiveLeafEntries,
                  segmentTree.totalStoredEntries,
                  intervalTree.totalListEntries,
                  1,
                );
                return (
                  <div key={row.name} className="space-y-1">
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-medium text-[var(--ink-primary)]">
                        {row.name}（<MathFormula tex={row.formula} />）
                      </span>
                      <span className="font-mono font-bold text-[var(--ink-primary)]">
                        {row.count} 条
                      </span>
                    </div>
                    <div className="h-4 w-full rounded-full bg-slate-200/80 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${row.barClass}`}
                        style={{ width: `${Math.max(8, (row.count / maxVal) * 100)}%` }}
                      />
                    </div>
                    <div className="text-xs text-[var(--ink-muted)]">{row.note}</div>
                  </div>
                );
              })}

              {/* Interactive worst-case nested growth slider */}
              <div className="pt-3 border-t border-[var(--border-soft)] space-y-2.5">
                <div className="flex items-center justify-between text-sm">
                  <span className="font-medium text-[var(--ink-primary)]">
                    嵌套最坏规模实验（拖动调节 <MathFormula tex="n" />）
                  </span>
                  <span className="font-mono font-bold text-blue-800">n = {labNestedN}</span>
                </div>
                <input
                  type="range"
                  min={4}
                  max={18}
                  value={labNestedN}
                  onChange={(e) => setLabNestedN(Number(e.target.value))}
                  className="w-full h-2 accent-[var(--algo-accent)] cursor-pointer"
                />
                <div className="grid grid-cols-3 gap-2 text-center font-mono text-xs">
                  <div className="rounded-lg bg-red-50 border border-red-200 p-2">
                    <div className="text-red-700">朴素 EI</div>
                    <div className="text-base font-bold text-red-900">{labNestedModel.naiveLeafEntries}</div>
                  </div>
                  <div className="rounded-lg bg-blue-50 border border-blue-200 p-2">
                    <div className="text-blue-700">线段树</div>
                    <div className="text-base font-bold text-blue-900">{labNestedModel.segEntries}</div>
                  </div>
                  <div className="rounded-lg bg-blue-100/70 border border-blue-300 p-2">
                    <div className="text-blue-800">区间树 (2n)</div>
                    <div className="text-base font-bold text-blue-950">{labNestedModel.itEntries}</div>
                  </div>
                </div>
              </div>
            </div>

            {/* Per-Level <= 4 Nodes Verification */}
            <div className="rounded-xl border border-[var(--border-soft)] bg-[#f5f8fc] p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-sm sm:text-base font-semibold text-[var(--ink-primary)]">
                  2. 线段树每层访问上限核验（区间 {activeSegInterval.id}）
                </span>
                <select
                  value={activeSegInterval.id}
                  onChange={(e) => {
                    setSelectedSegId(e.target.value);
                    setStepIndex(0);
                  }}
                  className="rounded-lg border border-[var(--border-soft)] bg-white px-2.5 py-1 font-mono text-xs text-[var(--ink-primary)]"
                >
                  {intervals.map((s) => (
                    <option key={s.id} value={s.id}>
                      区间 {s.id} [{s.l}, {s.r}]
                    </option>
                  ))}
                </select>
              </div>

              {selectedIntervalStats && (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm sm:text-base leading-7 border-collapse">
                    <thead>
                      <tr className="border-b border-[var(--border-soft)] text-left text-xs text-[var(--ink-muted)]">
                        <th className="py-1.5 pr-2">深度 d</th>
                        <th className="py-1.5 px-2">存入节点 (≤2)</th>
                        <th className="py-1.5 px-2">跨界递归 (≤2)</th>
                        <th className="py-1.5 pl-2 text-right">本层合计 (≤4)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border-soft)] font-mono text-sm">
                      {selectedIntervalStats.levelCounts.map((lv) => {
                        const total = lv.stored + lv.recursed;
                        return (
                          <tr key={lv.depth}>
                            <td className="py-1.5 pr-2 text-[var(--ink-secondary)]">第 {lv.depth} 层</td>
                            <td className="py-1.5 px-2 text-blue-700 font-semibold">{lv.stored}</td>
                            <td className="py-1.5 px-2 text-red-700 font-semibold">{lv.recursed}</td>
                            <td className="py-1.5 pl-2 text-right">
                              <span
                                className={`inline-flex items-center rounded-md px-2 py-0.5 text-xs font-bold ${
                                  total <= 4
                                    ? 'bg-blue-100 text-blue-900'
                                    : 'bg-red-100 text-red-900'
                                }`}
                              >
                                {total} ≤ 4
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}

              <p className="text-sm sm:text-base leading-7 text-[var(--ink-secondary)]">
                <strong>为什么每一层绝不会超过 4 个节点（至多存 2、递归 2）？</strong>同一层所有节点的作用域彼此不相交：区间 <MathFormula tex="s" /> 只有左、右两个端点，因此至多令 <strong>2 个节点</strong>被端点切开而不得不继续向下递归；另一方面，若同层有 3 个或更多节点被存入 <MathFormula tex="s" />，其中必然有一对左右亲兄弟，这意味着它们的父亲也完全被 <MathFormula tex="s" /> 覆盖，按贪心原则早就应该合并存在父亲处而不会下沉。由此可得单次插入严格为 <MathFormula tex="O(\log n)" />，总空间为 <MathFormula tex="O(n\log n)" />。
              </p>
            </div>
          </div>

          {/* Summary Comparison Table */}
          <div className="overflow-x-auto rounded-xl border border-[var(--border-soft)]">
            <table className="w-full text-sm sm:text-base leading-7 border-collapse">
              <thead className="bg-[var(--surface-subtle)] text-left text-[var(--ink-primary)]">
                <tr>
                  <th className="px-4 py-2.5 font-semibold">数据结构</th>
                  <th className="px-4 py-2.5 font-semibold">预处理时间</th>
                  <th className="px-4 py-2.5 font-semibold">存储空间</th>
                  <th className="px-4 py-2.5 font-semibold">穿刺查询时间</th>
                  <th className="px-4 py-2.5 font-semibold">核心机制</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-soft)] text-[var(--ink-secondary)]">
                <tr>
                  <td className="px-4 py-2.5 font-medium text-[var(--ink-primary)]">朴素初级区间表</td>
                  <td className="px-4 py-2.5"><MathFormula tex="O(n^2)" /></td>
                  <td className="px-4 py-2.5 text-red-700 font-semibold"><MathFormula tex="\Omega(n^2)" /></td>
                  <td className="px-4 py-2.5"><MathFormula tex="O(r + \log n)" /></td>
                  <td className="px-4 py-2.5">仅在底层初级区间记录命中列表，长区间造成严重冗余</td>
                </tr>
                <tr>
                  <td className="px-4 py-2.5 font-medium text-[var(--ink-primary)]">线段树</td>
                  <td className="px-4 py-2.5"><MathFormula tex="O(n\log n)" /></td>
                  <td className="px-4 py-2.5 text-blue-700 font-semibold"><MathFormula tex="O(n\log n)" /></td>
                  <td className="px-4 py-2.5 text-blue-800 font-semibold"><MathFormula tex="O(r + \log n)" /></td>
                  <td className="px-4 py-2.5">高层贪心合并，查询只走单条路径且便于维护区间统计量</td>
                </tr>
                <tr className="bg-blue-50/40">
                  <td className="px-4 py-2.5 font-medium text-[var(--ink-primary)]">区间树</td>
                  <td className="px-4 py-2.5"><MathFormula tex="O(n\log n)" /></td>
                  <td className="px-4 py-2.5 text-blue-800 font-semibold"><MathFormula tex="O(n)" /></td>
                  <td className="px-4 py-2.5 text-blue-800 font-semibold"><MathFormula tex="O(r + \log n)" /></td>
                  <td className="px-4 py-2.5">中位线三分 + 外向内有序列表，线性空间且首个失配即停</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      }
    />
  );
}
