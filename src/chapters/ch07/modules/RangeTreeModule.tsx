import { useMemo, useState } from 'react';
import { GitFork, Grid, Zap, Layers, Calculator } from 'lucide-react';
import { AlgorithmPageShell } from '../../../components/common/AlgorithmPageShell';
import { PlaybackBar } from '../../../components/common/PlaybackBar';
import { CodePanel } from '../../../components/common/CodePanel';
import { MathFormula } from '../../../components/common/MathFormula';
import {
  CASCADE_CODE,
  MLST_CODE,
  RANGE_2D_PRESETS,
  VINE_1D_CODE,
  buildRangeTree,
  generateCascadeTrace,
  generateMlstTrace,
  generateVine1DTrace,
  type RangeTreeModel,
  type RangeTreeNode,
} from '../algorithms/rangeTreeTrace';

type StageMode = 'stage1-1d' | 'stage2-mlst' | 'stage3-cascade';
type CountingPerspective = 'point-centric' | 'level-centric';

interface NodeXY {
  x: number;
  y: number;
}

function layoutCompleteTree(
  model: RangeTreeModel,
  width: number,
  topPad: number,
  rowGap: number,
  sidePad = 38,
): Record<number, NodeXY> {
  const pos: Record<number, NodeXY> = {};
  const leafCount = model.leafIds.length;
  const usableW = width - sidePad * 2;
  const stepX = leafCount > 1 ? usableW / (leafCount - 1) : 0;

  const place = (id: number): number => {
    const nd = model.nodes[id];
    const y = topPad + nd.depth * rowGap;
    if (nd.isLeaf) {
      const leafIdx = nd.leafLo;
      const x = sidePad + leafIdx * stepX;
      pos[id] = { x, y };
      return x;
    }
    const lx = place(nd.leftId!);
    const rx = place(nd.rightId!);
    const x = (lx + rx) / 2;
    pos[id] = { x, y };
    return x;
  };

  place(model.rootId);
  return pos;
}

export function RangeTreeModule() {
  const [stage, setStage] = useState<StageMode>('stage1-1d');
  const [presetId, setPresetId] = useState<string>(RANGE_2D_PRESETS[0].id);
  const [x1, setX1] = useState<number>(RANGE_2D_PRESETS[0].defaultRect.x1);
  const [x2, setX2] = useState<number>(RANGE_2D_PRESETS[0].defaultRect.x2);
  const [y1, setY1] = useState<number>(RANGE_2D_PRESETS[0].defaultRect.y1);
  const [y2, setY2] = useState<number>(RANGE_2D_PRESETS[0].defaultRect.y2);

  const [stepIndex, setStepIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [speedMs, setSpeedMs] = useState(1100);

  // Proof lab interactive controls
  const [countingView, setCountingView] = useState<CountingPerspective>('point-centric');
  const [selectedPointId, setSelectedPointId] = useState<string>('E');
  const [selectedDepth, setSelectedDepth] = useState<number>(2);
  const [dimD, setDimD] = useState<number>(3);

  const preset = useMemo(
    () => RANGE_2D_PRESETS.find((p) => p.id === presetId) ?? RANGE_2D_PRESETS[0],
    [presetId],
  );
  const model = useMemo(() => buildRangeTree(preset.points), [preset.points]);

  const queryRect = useMemo(
    () => ({
      x1: Math.min(x1, x2 - 1),
      x2: Math.max(x2, x1 + 1),
      y1: Math.min(y1, y2 - 1),
      y2: Math.max(y2, y1 + 1),
    }),
    [x1, x2, y1, y2],
  );

  // Traces
  const vineTrace = useMemo(
    () => generateVine1DTrace(model, queryRect.x1, queryRect.x2),
    [model, queryRect.x1, queryRect.x2],
  );
  const mlstTrace = useMemo(
    () => generateMlstTrace(model, queryRect),
    [model, queryRect],
  );
  const cascadeTrace = useMemo(
    () => generateCascadeTrace(model, queryRect),
    [model, queryRect],
  );

  const activeTraceLen =
    stage === 'stage1-1d'
      ? vineTrace.length
      : stage === 'stage2-mlst'
        ? mlstTrace.length
        : cascadeTrace.length;

  const safeIdx = Math.min(stepIndex, Math.max(0, activeTraceLen - 1));
  const vStep = vineTrace[Math.min(safeIdx, vineTrace.length - 1)];
  const mStep = mlstTrace[Math.min(safeIdx, mlstTrace.length - 1)];
  const cStep = cascadeTrace[Math.min(safeIdx, cascadeTrace.length - 1)];

  const treePos1D = useMemo(() => layoutCompleteTree(model, 980, 38, 76, 40), [model]);
  const miniTreePos = useMemo(() => layoutCompleteTree(model, 660, 34, 60, 32), [model]);

  const nodesByDepth = useMemo(() => {
    const levels: RangeTreeNode[][] = Array.from({ length: model.maxDepth + 1 }, () => []);
    for (const nd of model.nodes) levels[nd.depth].push(nd);
    for (const lv of levels) lv.sort((a, b) => a.leafLo - b.leafLo);
    return levels;
  }, [model]);

  const handlePresetChange = (id: string) => {
    const next = RANGE_2D_PRESETS.find((p) => p.id === id) ?? RANGE_2D_PRESETS[0];
    setIsPlaying(false);
    setPresetId(next.id);
    setX1(next.defaultRect.x1);
    setX2(next.defaultRect.x2);
    setY1(next.defaultRect.y1);
    setY2(next.defaultRect.y2);
    setStepIndex(0);
  };

  // Plane coordinate transforms for 2D SVG (450 x 355)
  const px2d = (val: number) => 52 + (val / 100) * 372;
  const py2d = (val: number) => 314 - (val / 100) * 282;

  const activeCaption =
    stage === 'stage1-1d'
      ? vStep?.caption ?? ''
      : stage === 'stage2-mlst'
        ? mStep?.caption ?? ''
        : cStep?.caption ?? '';

  const activeCode =
    stage === 'stage1-1d' ? VINE_1D_CODE : stage === 'stage2-mlst' ? MLST_CODE : CASCADE_CODE;
  const activeCodeTitle =
    stage === 'stage1-1d'
      ? '参考代码：1D 叶向 BBST 双藤蔓定位（C++）'
      : stage === 'stage2-mlst'
        ? '参考代码：2D 多层搜索树 MLST 查询（C++）'
        : '参考代码：分散级联范围树查询（C++）';
  const activeCodeLines =
    stage === 'stage1-1d'
      ? vStep?.codeLines ?? []
      : stage === 'stage2-mlst'
        ? mStep?.codeLines ?? []
        : cStep?.codeLines ?? [];

  // Double-counting proof lab data
  const nodesContainingSelectedPoint = useMemo(() => {
    const set = new Set<number>();
    for (const nd of model.nodes) {
      if (nd.yVec.some((e) => e.point.id === selectedPointId)) {
        set.add(nd.id);
      }
    }
    return set;
  }, [model, selectedPointId]);

  // Dimension scaling numeric estimator for n = 1,000,000 (log2 n ≈ 20)
  const scaleEstimate = useMemo(() => {
    const logN = 20;
    const nVal = 1_000_000;
    const mlstQuery = Math.pow(logN, dimD);
    const rtQuery = Math.pow(logN, dimD - 1);
    const kdQuery = Math.round(Math.pow(nVal, 1 - 1 / dimD));
    const spaceFactor = Math.pow(logN, dimD - 1);
    return { mlstQuery, rtQuery, kdQuery, spaceFactor };
  }, [dimD]);

  return (
    <AlgorithmPageShell
      sectionCode="07-C1 – C4"
      title="范围树：双藤蔓、多层搜索树与分散级联"
      subtitle="Range Tree · 1D 叶向 BBST → 2D MLST O(r + log² n) → 分散级联 O(r + log n)"
      coreIdea="面对二维矩形范围查询，若先按 x 轴把候选点全部找出来再逐个检查 y 坐标，一旦 x 命中很多点而 y 几乎全部落空，就会退化回线性时间。范围树分三步解决这一难题：先用叶向平衡搜索树的“双藤蔓”在 O(log n) 时间内把 x 范围内的点打包成 O(log n) 棵互不相交的规范子树而不展开叶子；接着为每棵子树关联按 y 排好序的有序向量，组成多层搜索树 MLST（耗时 O(r + log² n)）；最后在父子 y-向量之间架设 O(1) 捷径指针（分散级联），全过程只需在 LCA 做一次二分查找，将查询进一步提速到 O(r + log n)。"
      complexityMetrics={[
        {
          label: '2D 分散级联查询',
          formula: 'O(r + \\log n)',
          note: '仅在 LCA 二分一次，沿双藤蔓 O(1) 级联下行',
          tone: 'good',
        },
        {
          label: '2D MLST 对比查询',
          formula: 'O(r + \\log^2 n)',
          note: '对 O(log n) 棵规范子树各自独立二分',
          tone: 'neutral',
        },
        {
          label: '2D 存储与构造',
          formula: 'O(n \\log n)',
          note: '双重计数可得总空间与自底向上二路归并时间',
          tone: 'good',
        },
        {
          label: 'd 维范围树查询',
          formula: 'O(r + \\log^{d-1} n)',
          note: '分散级联可作用于最后一维，省去一个对数因子',
          tone: 'good',
        },
      ]}
      visualization={
        <div className="space-y-5">
          {/* 3-Stage Progression Switcher */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex flex-wrap rounded-xl border border-[var(--border-soft)] bg-[var(--surface-subtle)] p-1">
              {(
                [
                  { id: 'stage1-1d', label: '阶段 1 · 1D 叶向 BBST 双藤蔓', icon: GitFork },
                  { id: 'stage2-mlst', label: '阶段 2 · 2D 多层搜索树 MLST', icon: Grid },
                  { id: 'stage3-cascade', label: '阶段 3 · 分散级联 Range Tree', icon: Zap },
                ] as const
              ).map((tab) => {
                const Icon = tab.icon;
                const active = stage === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                      setIsPlaying(false);
                      setStage(tab.id);
                      setStepIndex(0);
                    }}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-sm font-medium transition ${
                      active
                        ? 'bg-white text-[var(--algo-accent)] shadow-xs font-semibold'
                        : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {RANGE_2D_PRESETS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => handlePresetChange(p.id)}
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

          {/* Query Range Controls */}
          <div className="rounded-xl border border-[var(--border-soft)] bg-[var(--surface-subtle)] px-4 py-3 space-y-2.5 text-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-semibold text-[var(--ink-primary)]">
                查询范围调节：
                {stage === 'stage1-1d' ? (
                  <MathFormula tex={`(x_1, x_2] = (${queryRect.x1},\\, ${queryRect.x2}]`} />
                ) : (
                  <MathFormula
                    tex={`(${queryRect.x1},\\, ${queryRect.x2}] \\times (${queryRect.y1},\\, ${queryRect.y2}]`}
                  />
                )}
              </span>
              <span className="text-xs text-[var(--ink-muted)]">
                左开右闭约定与静态叶向搜索树 search(x) 返回“不超过 x 的最大元素”相契合
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <label className="flex items-center gap-2 bg-white border border-[var(--border-soft)] rounded-lg px-3 py-1.5">
                <span className="font-mono text-xs font-semibold text-blue-800 w-12">
                  <MathFormula tex="x_1" />={queryRect.x1}
                </span>
                <input
                  type="range"
                  min={0}
                  max={Math.max(1, queryRect.x2 - 2)}
                  value={queryRect.x1}
                  onChange={(e) => {
                    setIsPlaying(false);
                    setX1(Number(e.target.value));
                    setStepIndex(0);
                  }}
                  className="flex-1 h-1.5 accent-blue-600 cursor-pointer"
                />
              </label>
              <label className="flex items-center gap-2 bg-white border border-[var(--border-soft)] rounded-lg px-3 py-1.5">
                <span className="font-mono text-xs font-semibold text-blue-900 w-12">
                  <MathFormula tex="x_2" />={queryRect.x2}
                </span>
                <input
                  type="range"
                  min={Math.min(98, queryRect.x1 + 2)}
                  max={95}
                  value={queryRect.x2}
                  onChange={(e) => {
                    setIsPlaying(false);
                    setX2(Number(e.target.value));
                    setStepIndex(0);
                  }}
                  className="flex-1 h-1.5 accent-blue-700 cursor-pointer"
                />
              </label>
              {stage !== 'stage1-1d' && (
                <>
                  <label className="flex items-center gap-2 bg-white border border-[var(--border-soft)] rounded-lg px-3 py-1.5">
                    <span className="font-mono text-xs font-semibold text-red-800 w-12">
                      <MathFormula tex="y_1" />={queryRect.y1}
                    </span>
                    <input
                      type="range"
                      min={0}
                      max={Math.max(1, queryRect.y2 - 2)}
                      value={queryRect.y1}
                      onChange={(e) => {
                        setIsPlaying(false);
                        setY1(Number(e.target.value));
                        setStepIndex(0);
                      }}
                      className="flex-1 h-1.5 accent-red-600 cursor-pointer"
                    />
                  </label>
                  <label className="flex items-center gap-2 bg-white border border-[var(--border-soft)] rounded-lg px-3 py-1.5">
                    <span className="font-mono text-xs font-semibold text-red-800 w-12">
                      <MathFormula tex="y_2" />={queryRect.y2}
                    </span>
                    <input
                      type="range"
                      min={Math.min(98, queryRect.y1 + 2)}
                      max={98}
                      value={queryRect.y2}
                      onChange={(e) => {
                        setIsPlaying(false);
                        setY2(Number(e.target.value));
                        setStepIndex(0);
                      }}
                      className="flex-1 h-1.5 accent-red-600 cursor-pointer"
                    />
                  </label>
                </>
              )}
            </div>
          </div>

          {/* ===================================================== */}
          {/* STAGE 1: 1D Leaf-Oriented BBST + Twin Vines + Cake    */}
          {/* ===================================================== */}
          {stage === 'stage1-1d' && vStep && (
            <div className="rounded-2xl border border-[var(--border-soft)] bg-[#f5f8fc] p-4 sm:p-5 space-y-5">
              {/* Dual-Vine Collection Mnemonic Strip */}
              <div className="rounded-xl border border-blue-200 bg-blue-50/55 px-4 py-2.5 text-sm text-blue-950 flex flex-wrap items-center justify-between gap-2">
                <span>
                  <strong>双藤蔓收拢口诀：</strong>
                  左藤蔓向左拐 → 收<strong>右子树</strong>；右藤蔓向右拐 → 收<strong>左子树</strong>（内侧整棵打包，外侧整体舍弃）。
                </span>
                <span className="font-mono text-xs font-semibold text-blue-800">
                  规范子树数 ≤ 2·h = O(log n)
                </span>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                <span className="font-semibold text-[var(--ink-primary)]">
                  静态叶向 BBST（内部节点键值 = 右子树最小值 · 底层含 <MathFormula tex="-\infty" /> 哨兵）
                </span>
                <div className="flex flex-wrap items-center gap-3 text-xs font-medium">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-3 w-3 rounded-full bg-red-600 inline-block" />
                    LCA 分叉点
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-3 w-3 rounded-full bg-blue-600 inline-block" />
                    左藤蔓 search(x1)
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-3 w-3 rounded-full bg-red-500 inline-block" />
                    右藤蔓 search(x2)
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-3 w-3 rounded-sm bg-blue-800 inline-block" />
                    已锁定规范子树（accepted）
                  </span>
                </div>
              </div>

              <div className="rounded-xl border border-[var(--border-soft)] bg-white p-3 overflow-x-auto">
                <svg viewBox="0 0 980 370" className="w-full min-w-[820px] h-[370px]">
                  <defs>
                    <marker
                      id="vine-arrow-l"
                      viewBox="0 0 10 10"
                      refX="8"
                      refY="5"
                      markerWidth="6"
                      markerHeight="6"
                      orient="auto"
                    >
                      <path d="M 0 1 L 10 5 L 0 9 z" fill="#2563eb" />
                    </marker>
                    <marker
                      id="vine-arrow-r"
                      viewBox="0 0 10 10"
                      refX="8"
                      refY="5"
                      markerWidth="6"
                      markerHeight="6"
                      orient="auto"
                    >
                      <path d="M 0 1 L 10 5 L 0 9 z" fill="#dc2626" />
                    </marker>
                  </defs>

                  {/* Highlight accepted canonical subtree regions */}
                  {vStep.acceptedIds.map((accId) => {
                    const nd = model.nodes[accId];
                    const leftLeafPos = treePos1D[model.leafIds[nd.leafLo]];
                    const rightLeafPos = treePos1D[model.leafIds[nd.leafHi - 1]];
                    const topPos = treePos1D[accId];
                    if (!leftLeafPos || !rightLeafPos || !topPos) return null;
                    return (
                      <rect
                        key={`acc-box-${accId}`}
                        x={leftLeafPos.x - 26}
                        y={topPos.y - 25}
                        width={rightLeafPos.x - leftLeafPos.x + 52}
                        height={358 - (topPos.y - 25)}
                        rx={12}
                        fill="#1d4ed8"
                        fillOpacity="0.1"
                        stroke="#1d4ed8"
                        strokeWidth="1.9"
                        strokeDasharray="5 3"
                      />
                    );
                  })}

                  {/* Tree Edges */}
                  {model.nodes.map((nd) => {
                    const pPos = treePos1D[nd.id];
                    if (!pPos) return null;
                    return [nd.leftId, nd.rightId].map((cid) => {
                      if (cid === null) return null;
                      const cPos = treePos1D[cid];
                      const onLeft =
                        vStep.leftPath.includes(nd.id) && vStep.leftPath.includes(cid);
                      const onRight =
                        vStep.rightPath.includes(nd.id) && vStep.rightPath.includes(cid);
                      const isRejected = vStep.nodeClass[cid] === 'rejected';
                      const stroke =
                        onLeft && onRight
                          ? '#b91c1c'
                          : onLeft
                            ? '#2563eb'
                            : onRight
                              ? '#dc2626'
                              : isRejected
                                ? '#e2e8f0'
                                : '#cbd5e1';
                      return (
                        <line
                          key={`e-${nd.id}-${cid}`}
                          x1={pPos.x}
                          y1={pPos.y + 20}
                          x2={cPos.x}
                          y2={cPos.y - 21}
                          stroke={stroke}
                          strokeWidth={onLeft || onRight ? 3.2 : 1.7}
                          markerEnd={
                            onLeft && !onRight
                              ? 'url(#vine-arrow-l)'
                              : onRight && !onLeft
                                ? 'url(#vine-arrow-r)'
                                : undefined
                          }
                        />
                      );
                    });
                  })}

                  {/* Tree Nodes */}
                  {model.nodes.map((nd) => {
                    const pos = treePos1D[nd.id];
                    const cls = vStep.nodeClass[nd.id];
                    const isLca = vStep.lcaId === nd.id;
                    const isActive = vStep.activeNodeId === nd.id;
                    const isCanonicalRoot = vStep.acceptedIds.includes(nd.id);

                    if (nd.isLeaf) {
                      const fill = nd.isSentinel
                        ? '#334866'
                        : cls === 'accepted'
                          ? '#1d4ed8'
                          : cls === 'rejected'
                            ? '#e2e8f0'
                            : '#3b82f6';
                      const txt = cls === 'rejected' && !nd.isSentinel ? '#94a3b8' : '#ffffff';
                      return (
                        <g key={nd.id}>
                          <rect
                            x={pos.x - 21}
                            y={pos.y - 16}
                            width={42}
                            height={32}
                            rx={7}
                            fill={fill}
                            stroke={isActive ? '#dc2626' : isCanonicalRoot ? '#1e3a8a' : 'none'}
                            strokeWidth={isActive ? 3 : 2}
                          />
                          <text
                            x={pos.x}
                            y={pos.y + 5.5}
                            textAnchor="middle"
                            fontSize="14.5"
                            fontWeight="700"
                            fontFamily="Consolas, 'SimSun', monospace"
                            fill={txt}
                          >
                            {nd.isSentinel ? '−∞' : nd.key}
                          </text>
                        </g>
                      );
                    }

                    const fill = isLca
                      ? '#dc2626'
                      : isCanonicalRoot
                        ? '#1d4ed8'
                        : cls === 'accepted'
                          ? '#dbeafe'
                          : cls === 'recurse'
                            ? '#fee2e2'
                            : cls === 'rejected'
                              ? '#f1f5f9'
                              : '#eff6ff';
                    const stroke = isLca
                      ? '#991b1b'
                      : isActive
                        ? '#dc2626'
                        : isCanonicalRoot
                          ? '#1e3a8a'
                          : cls === 'recurse'
                            ? '#dc2626'
                            : cls === 'rejected'
                              ? '#cbd5e1'
                              : '#3b82f6';
                    const textColor =
                      isLca || isCanonicalRoot
                        ? '#ffffff'
                        : cls === 'rejected'
                          ? '#94a3b8'
                          : '#0f172a';

                    return (
                      <g key={nd.id}>
                        <circle
                          cx={pos.x}
                          cy={pos.y}
                          r={isLca || isActive ? 22 : 20}
                          fill={fill}
                          stroke={stroke}
                          strokeWidth={isActive || isLca ? 3 : 1.9}
                        />
                        <text
                          x={pos.x}
                          y={pos.y + 5.5}
                          textAnchor="middle"
                          fontSize="15.5"
                          fontWeight="700"
                          fontFamily="Consolas, 'SimSun', monospace"
                          fill={textColor}
                        >
                          {nd.key}
                        </text>
                        {isLca && (
                          <text
                            x={pos.x + 28}
                            y={pos.y + 5}
                            fontSize="14.5"
                            fontWeight="700"
                            fontFamily="Consolas, 'SimSun', monospace"
                            fill="#b91c1c"
                          >
                            LCA
                          </text>
                        )}
                      </g>
                    );
                  })}
                </svg>
              </div>

              {/* "Hot Knife Cutting Chocolate Cake" 3-way classification strip */}
              <div className="rounded-xl border border-[var(--border-soft)] bg-white p-4 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                  <span className="font-semibold text-[var(--ink-primary)]">
                    “热刀切蛋糕”分层视图：双路径如两把热刀沿树切下，整棵树自然分为三类
                  </span>
                  <div className="flex flex-wrap gap-2.5 text-xs">
                    <span className="px-2 py-0.5 rounded bg-red-100 text-red-900 font-semibold">
                      recurse（刀锋切过，继续下切）
                    </span>
                    <span className="px-2 py-0.5 rounded bg-blue-700 text-white font-semibold">
                      accepted（夹在两刀间的完整规范子树）
                    </span>
                    <span className="px-2 py-0.5 rounded bg-slate-200 text-slate-700 font-semibold">
                      rejected（两刀外侧整体排除）
                    </span>
                  </div>
                </div>
                <div className="space-y-1.5">
                  {nodesByDepth.map((row, depth) => (
                    <div
                      key={depth}
                      className="grid gap-1 h-8"
                      style={{
                        gridTemplateColumns: `repeat(${model.leafIds.length}, minmax(0, 1fr))`,
                      }}
                    >
                      {row.map((nd) => {
                        const span = nd.leafHi - nd.leafLo;
                        const cls = vStep.nodeClass[nd.id];
                        const isCanonRoot = vStep.acceptedIds.includes(nd.id);
                        const style = isCanonRoot
                          ? 'bg-blue-700 text-white border-blue-800 font-bold'
                          : cls === 'accepted'
                            ? 'bg-blue-100 text-blue-900 border-blue-300'
                            : cls === 'recurse'
                              ? 'bg-red-100 text-red-900 border-red-400 font-semibold'
                              : cls === 'rejected'
                                ? 'bg-slate-100 text-slate-400 border-slate-200'
                                : 'bg-white text-slate-500 border-slate-200';
                        return (
                          <div
                            key={nd.id}
                            style={{ gridColumn: `span ${span} / span ${span}` }}
                            className={`rounded border flex items-center justify-center font-mono text-xs truncate px-1 ${style}`}
                          >
                            {isCanonRoot
                              ? 'accepted'
                              : cls === 'recurse' && span >= 2
                                ? 'recurse'
                                : nd.isLeaf
                                  ? nd.isSentinel
                                    ? '−∞'
                                    : nd.key
                                  : ''}
                          </div>
                        );
                      })}
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-xl border border-[var(--border-soft)] bg-white p-4">
                <p className="text-base leading-8 text-[var(--ink-primary)]">{activeCaption}</p>
              </div>
            </div>
          )}

          {/* ===================================================== */}
          {/* STAGE 2: 2D Multi-Level Search Tree (MLST)            */}
          {/* ===================================================== */}
          {stage === 'stage2-mlst' && mStep && (
            <div className="rounded-2xl border border-[var(--border-soft)] bg-[#f5f8fc] p-4 sm:p-5 space-y-4">
              {/* Naive 2-Phase Warning Callout */}
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-red-200 bg-red-50/60 px-4 py-2.5 text-sm">
                <span className="text-red-950">
                  <strong>为什么不能先输出全部 x 命中点再筛 y？</strong> 当前 <MathFormula tex="x" /> 范围涵盖{' '}
                  <strong className="font-mono">{mStep.xMatchCount}</strong> 个点，而二维矩形实际仅命中{' '}
                  <strong className="font-mono">
                    {mlstTrace[mlstTrace.length - 1]?.hitPoints.length ?? 0}
                  </strong>{' '}
                  个点。MLST 通过仅锁定{' '}
                  <strong className="font-mono text-blue-800">{mStep.canonicalIds.length}</strong>{' '}
                  棵规范子树避免逐一展开，在各关联 <MathFormula tex="y" />-向量中直接二分。
                </span>
                <span className="font-mono text-xs font-bold text-blue-900 bg-white border border-blue-200 rounded-md px-2.5 py-1">
                  累计二分比较：{mStep.totalBinaryComps} 次
                </span>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                {/* 2D Point Plane (450 x 355) */}
                <div className="lg:col-span-6 rounded-xl border border-[var(--border-soft)] bg-white p-3 space-y-2">
                  <div className="text-sm font-semibold text-[var(--ink-primary)]">
                    二维平面与当前规范子树的 x 覆盖带
                  </div>
                  <svg viewBox="0 0 450 355" className="w-full h-[340px]">
                    {/* Axes */}
                    <line x1={52} y1={314} x2={430} y2={314} stroke="#64748b" strokeWidth="1.7" />
                    <line x1={52} y1={24} x2={52} y2={314} stroke="#64748b" strokeWidth="1.7" />
                    <text x={436} y={319} fontSize="14.5" fontWeight="700" fontFamily="Consolas, 'SimSun', monospace" fill="#334866">x</text>
                    <text x={44} y={20} fontSize="14.5" fontWeight="700" fontFamily="Consolas, 'SimSun', monospace" fill="#334866">y</text>

                    {/* x strip & y strip */}
                    <rect
                      x={px2d(queryRect.x1)}
                      y={32}
                      width={px2d(queryRect.x2) - px2d(queryRect.x1)}
                      height={282}
                      fill="#1d4ed8"
                      fillOpacity="0.06"
                    />
                    <rect
                      x={52}
                      y={py2d(queryRect.y2)}
                      width={372}
                      height={py2d(queryRect.y1) - py2d(queryRect.y2)}
                      fill="#dc2626"
                      fillOpacity="0.05"
                    />

                    {/* Active canonical subtree x-band */}
                    {mStep.activeSubtreeId !== null && (() => {
                      const sub = model.nodes[mStep.activeSubtreeId];
                      if (sub.yVec.length === 0) return null;
                      const xs = sub.yVec.map((e) => e.point.x);
                      const minX = Math.min(...xs);
                      const maxX = Math.max(...xs);
                      return (
                        <rect
                          x={px2d(minX) - 8}
                          y={32}
                          width={Math.max(16, px2d(maxX) - px2d(minX) + 16)}
                          height={282}
                          fill="#2563eb"
                          fillOpacity="0.16"
                          stroke="#1d4ed8"
                          strokeWidth="1.6"
                          strokeDasharray="4 3"
                        />
                      );
                    })()}

                    {/* Query Rectangle R */}
                    <rect
                      x={px2d(queryRect.x1)}
                      y={py2d(queryRect.y2)}
                      width={px2d(queryRect.x2) - px2d(queryRect.x1)}
                      height={py2d(queryRect.y1) - py2d(queryRect.y2)}
                      fill="#dc2626"
                      fillOpacity="0.08"
                      stroke="#dc2626"
                      strokeWidth="2.5"
                      strokeDasharray="6 3"
                    />

                    {/* Points */}
                    {preset.points.map((pt) => {
                      const cx = px2d(pt.x);
                      const cy = py2d(pt.y);
                      const isHit = mStep.hitPoints.some((h) => h.id === pt.id);
                      const inActiveSub =
                        mStep.activeSubtreeId !== null &&
                        model.nodes[mStep.activeSubtreeId].yVec.some((e) => e.point.id === pt.id);
                      return (
                        <g key={pt.id}>
                          <circle
                            cx={cx}
                            cy={cy}
                            r={isHit ? 7.5 : inActiveSub ? 6.5 : 5.2}
                            fill={isHit ? '#1d4ed8' : inActiveSub ? '#dc2626' : '#64748b'}
                            stroke="#ffffff"
                            strokeWidth="1.8"
                          />
                          <text
                            x={cx + 9}
                            y={cy - 5}
                            fontSize="14"
                            fontWeight="700"
                            fontFamily="Consolas, 'SimSun', monospace"
                            fill={isHit ? '#1e3a8a' : inActiveSub ? '#b91c1c' : '#334866'}
                          >
                            {pt.id}
                          </text>
                        </g>
                      );
                    })}

                    {/* Axis ticks */}
                    {[0, 20, 40, 60, 80, 100].map((v) => (
                      <g key={`t-${v}`}>
                        <text x={px2d(v)} y={336} textAnchor="middle" fontSize="14" fontFamily="Consolas, 'SimSun', monospace" fill="#475569">
                          {v}
                        </text>
                        <text x={42} y={py2d(v) + 5} textAnchor="end" fontSize="14" fontFamily="Consolas, 'SimSun', monospace" fill="#475569">
                          {v}
                        </text>
                      </g>
                    ))}
                  </svg>
                </div>

                {/* Locked Canonical Subtrees & Active yVec Binary Search Panel */}
                <div className="lg:col-span-6 rounded-xl border border-[var(--border-soft)] bg-white p-4 flex flex-col justify-between gap-4">
                  <div className="space-y-3">
                    <div className="text-sm font-semibold text-[var(--ink-primary)]">
                      已锁定的 {mStep.canonicalIds.length} 棵规范子树与关联 y-有序向量
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {mStep.canonicalIds.map((cid, idx) => {
                        const nd = model.nodes[cid];
                        const isActive = mStep.activeSubtreeId === cid;
                        const isDone = mStep.completedSubtreeIds.includes(cid);
                        return (
                          <span
                            key={cid}
                            className={`rounded-lg border px-2.5 py-1.5 font-mono text-xs font-semibold ${
                              isActive
                                ? 'border-red-500 bg-red-100 text-red-950 ring-2 ring-red-200'
                                : isDone
                                  ? 'border-blue-300 bg-blue-50 text-blue-900'
                                  : 'border-[var(--border-soft)] bg-slate-50 text-slate-700'
                            }`}
                          >
                            子树 #{idx + 1}（{nd.yVec.length} 点）{isDone ? ' ✓' : ''}
                          </span>
                        );
                      })}
                    </div>

                    {/* Active yVec Inspector */}
                    {mStep.activeSubtreeId !== null ? (
                      <div className="rounded-xl border border-blue-200 bg-blue-50/35 p-3.5 space-y-2.5">
                        <div className="flex items-center justify-between text-xs font-semibold text-blue-950">
                          <span>当前关联向量 yVec（按 y 降序展示，查找 ({queryRect.y1}, {queryRect.y2}]）</span>
                          <span className="font-mono">
                            |V| = {model.nodes[mStep.activeSubtreeId].yVec.length}
                          </span>
                        </div>
                        <div className="space-y-1.5 max-h-[196px] overflow-y-auto pr-1">
                          {[...model.nodes[mStep.activeSubtreeId].yVec]
                            .map((entry, origIdx) => ({ entry, origIdx }))
                            .reverse()
                            .map(({ entry, origIdx }) => {
                              const inY =
                                entry.point.y > queryRect.y1 && entry.point.y <= queryRect.y2;
                              const isLanding = mStep.activeYIndex === origIdx;
                              return (
                                <div
                                  key={entry.point.id}
                                  className={`flex items-center justify-between rounded-lg border px-3 py-1.5 font-mono text-xs ${
                                    inY
                                      ? 'border-blue-400 bg-blue-100/80 text-blue-950 font-bold'
                                      : 'border-[var(--border-soft)] bg-white text-[var(--ink-secondary)]'
                                  } ${isLanding ? 'ring-2 ring-red-500' : ''}`}
                                >
                                  <span>
                                    [{origIdx}] 点 {entry.point.id} (x={entry.point.x}, y={entry.point.y})
                                  </span>
                                  <span>
                                    {isLanding && (
                                      <span className="rounded bg-red-600 text-white px-1.5 py-0.5 mr-1">
                                        ← search(y2)
                                      </span>
                                    )}
                                    {inY ? '命中输出' : entry.point.y > queryRect.y2 ? '高于 y2' : '低于 y1'}
                                  </span>
                                </div>
                              );
                            })}
                        </div>
                      </div>
                    ) : (
                      <div className="rounded-xl border border-dashed border-[var(--border-strong)] bg-[#f5f8fc] p-6 text-center text-sm text-[var(--ink-muted)]">
                        {mStep.phase === 'x-lock'
                          ? '下一步将依次进入各规范子树的关联 y-向量执行独立二分查找。'
                          : '全部规范子树的关联 y-向量查询完毕。'}
                      </div>
                    )}
                  </div>

                  <div className="rounded-lg bg-[var(--surface-subtle)] px-3.5 py-2.5 font-mono text-xs text-[var(--ink-secondary)]">
                    已报告二维命中点（共 {mStep.hitPoints.length} 个）：
                    <strong className="text-blue-800 ml-1">
                      {mStep.hitPoints.length > 0
                        ? mStep.hitPoints.map((p) => `${p.id}(${p.x},${p.y})`).join('、')
                        : '暂无'}
                    </strong>
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-[var(--border-soft)] bg-white p-4">
                <p className="text-base leading-8 text-[var(--ink-primary)]">{activeCaption}</p>
              </div>
            </div>
          )}

          {/* ===================================================== */}
          {/* STAGE 3: Fractional Cascading Range Tree              */}
          {/* ===================================================== */}
          {stage === 'stage3-cascade' && cStep && (
            <div className="rounded-2xl border border-[var(--border-soft)] bg-[#f5f8fc] p-4 sm:p-5 space-y-4">
              {/* Live Speedup Telemetry */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm">
                <div className="rounded-xl border border-blue-300 bg-blue-50/75 px-4 py-2.5 flex items-center justify-between">
                  <span className="text-blue-900 font-medium">分散级联二分次数</span>
                  <span className="font-mono text-base font-bold text-blue-900">
                    {cStep.binaryComps} 次（仅 LCA 1 次）
                  </span>
                </div>
                <div className="rounded-xl border border-red-200 bg-red-50/60 px-4 py-2.5 flex items-center justify-between">
                  <span className="text-red-900 font-medium">O(1) 捷径跳转步数</span>
                  <span className="font-mono text-base font-bold text-red-900">
                    {cStep.shortcutHops} 步
                  </span>
                </div>
                <div className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 flex items-center justify-between">
                  <span className="text-[var(--ink-secondary)]">对照普通 MLST 二分</span>
                  <span className="font-mono text-base font-bold text-slate-700">
                    {cStep.mlstBaselineComps} 次比较
                  </span>
                </div>
              </div>

              {/* Full-width Stacked Layout: Top Mini x-Tree (660 x 295) + Bottom Shortcut Graph (720w) */}
              <div className="space-y-4">
                {/* Top: Enlarged Mini x-Tree showing where we are cascading */}
                <div className="rounded-xl border border-[var(--border-soft)] bg-white p-4 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                    <span className="font-semibold text-[var(--ink-primary)]">
                      x-树当前级联位置（顺藤摸瓜）
                    </span>
                    <div className="flex flex-wrap items-center gap-3 text-xs text-[var(--ink-secondary)]">
                      <span className="font-semibold text-red-700">● 红点 V：当前父节点</span>
                      <span className="font-semibold text-blue-600">● 浅蓝：待处理规范子树</span>
                      <span className="font-semibold text-blue-900">● 深蓝：已通过捷径完成报告</span>
                    </div>
                  </div>
                  <div className="overflow-x-auto">
                    <svg
                      viewBox="0 0 660 295"
                      className="mx-auto block w-full max-w-[780px] min-w-[600px]"
                      style={{ height: '295px' }}
                    >
                      {model.nodes.map((nd) => {
                        const p = miniTreePos[nd.id];
                        return [nd.leftId, nd.rightId].map((cid) => {
                          if (cid === null) return null;
                          const cp = miniTreePos[cid];
                          const onVine =
                            (cStep.leftPath.includes(nd.id) && cStep.leftPath.includes(cid)) ||
                            (cStep.rightPath.includes(nd.id) && cStep.rightPath.includes(cid));
                          return (
                            <line
                              key={`me-${nd.id}-${cid}`}
                              x1={p.x}
                              y1={p.y + 15}
                              x2={cp.x}
                              y2={cp.y - 15}
                              stroke={onVine ? '#1d4ed8' : '#d4e0f0'}
                              strokeWidth={onVine ? 2.8 : 1.5}
                            />
                          );
                        });
                      })}
                      {model.nodes.map((nd) => {
                        const p = miniTreePos[nd.id];
                        const isParent = nd.id === cStep.parentNodeId;
                        const isLca = nd.id === cStep.lcaId;
                        const isCanon = cStep.canonicalIds.includes(nd.id);
                        const isDone = cStep.completedCanonIds.includes(nd.id);
                        const isReporting = nd.id === cStep.reportingNodeId;
                        const fill = isReporting
                          ? '#1e3a8a'
                          : isParent
                            ? '#dc2626'
                            : isDone
                              ? '#1d4ed8'
                              : isCanon
                                ? '#60a5fa'
                                : isLca
                                  ? '#ef4444'
                                  : '#f1f5f9';
                        const txt =
                          isReporting || isParent || isDone || isCanon || isLca
                            ? '#ffffff'
                            : '#475569';
                        return (
                          <g key={`mn-${nd.id}`}>
                            <circle
                              cx={p.x}
                              cy={p.y}
                              r={isParent || isReporting ? 17 : 15}
                              fill={fill}
                              stroke={isParent ? '#991b1b' : isReporting ? '#172554' : '#cbd5e1'}
                              strokeWidth={isParent || isReporting ? 2.5 : 1.3}
                            />
                            <text
                              x={p.x}
                              y={p.y + 5}
                              textAnchor="middle"
                              fontSize="14"
                              fontWeight="700"
                              fontFamily="Consolas, 'SimSun', monospace"
                              fill={txt}
                            >
                              {nd.isSentinel ? '−∞' : nd.key}
                            </text>
                          </g>
                        );
                      })}
                    </svg>
                  </div>
                </div>

                {/* Bottom: Live L.yVec <-- V.yVec --> R.yVec Shortcut Pointer Graph with y1/y2 boundary lines */}
                <div className="rounded-xl border border-[var(--border-soft)] bg-white p-4 space-y-2.5">
                  {(() => {
                    const vNode = model.nodes[cStep.parentNodeId];
                    const lNode = vNode.leftId !== null ? model.nodes[vNode.leftId] : null;
                    const rNode = vNode.rightId !== null ? model.nodes[vNode.rightId] : null;
                    const rows = Math.max(vNode.yVec.length, lNode?.yVec.length ?? 0, rNode?.yVec.length ?? 0, 1);
                    const rowStep = 36;
                    const topY = 62;
                    const svgW = 720;
                    const svgH = Math.max(290, topY + (rows + 1) * rowStep + 28);

                    const vRowY = (origIdx: number) =>
                      origIdx < 0
                        ? topY + vNode.yVec.length * rowStep
                        : topY + (vNode.yVec.length - 1 - origIdx) * rowStep;

                    const childRowY = (child: RangeTreeNode | null, origIdx: number) => {
                      if (!child) return topY;
                      if (origIdx < 0) return topY + vNode.yVec.length * rowStep;
                      const ptId = child.yVec[origIdx].point.id;
                      const matchInV = vNode.yVec.findIndex((e) => e.point.id === ptId);
                      if (matchInV !== -1) return vRowY(matchInV);
                      return topY + (child.yVec.length - 1 - origIdx) * rowStep;
                    };

                    // Compute exact horizontal dashed boundary lines for y2 and y1 across all 3 columns
                    const countAboveY2 = vNode.yVec.filter((e) => e.point.y > queryRect.y2).length;
                    const countAboveY1 = vNode.yVec.filter((e) => e.point.y > queryRect.y1).length;
                    const y2LineY = topY + (countAboveY2 - 0.5) * rowStep;
                    const y1LineY = topY + (countAboveY1 - 0.5) * rowStep;

                    const colL = 114;
                    const colV = 336;
                    const colR = 558;
                    const boxW = 148;
                    const boxH = 28;

                    return (
                      <>
                        <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                          <span className="font-semibold text-[var(--ink-primary)]">
                            捷径引用图：<code className="font-mono text-xs">L.yVec ← V.yVec → R.yVec</code>（水平虚线标出查询区间 <MathFormula tex={`(${queryRect.y1}, ${queryRect.y2}]`} /> 上下界）
                          </span>
                          <span className="font-mono text-xs text-red-700 font-semibold">
                            当前父节点 V（键值 {vNode.key} · {vNode.yVec.length} 项）
                          </span>
                        </div>
                        <div className="overflow-x-auto">
                          <svg
                            viewBox={`0 0 ${svgW} ${svgH}`}
                            className="mx-auto block w-full max-w-[780px] min-w-[660px]"
                            style={{ height: `${svgH}px` }}
                          >
                            <defs>
                              <marker
                                id="fc-arrow-muted"
                                viewBox="0 0 10 10"
                                refX="8"
                                refY="5"
                                markerWidth="5.5"
                                markerHeight="5.5"
                                orient="auto"
                              >
                                <path d="M 0 1.5 L 10 5 L 0 8.5 z" fill="#94a3b8" />
                              </marker>
                              <marker
                                id="fc-arrow-left"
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
                                id="fc-arrow-right"
                                viewBox="0 0 10 10"
                                refX="8"
                                refY="5"
                                markerWidth="6.5"
                                markerHeight="6.5"
                                orient="auto"
                              >
                                <path d="M 0 1 L 10 5 L 0 9 z" fill="#dc2626" />
                              </marker>
                            </defs>

                            {/* Query y-range shaded band (y1, y2] across all 3 columns */}
                            {y1LineY > y2LineY && (
                              <rect
                                x={24}
                                y={y2LineY}
                                width={616}
                                height={y1LineY - y2LineY}
                                fill="#eff6ff"
                                fillOpacity="0.65"
                                rx={6}
                              />
                            )}

                            {/* Horizontal dashed y2 and y1 query boundary lines */}
                            <line
                              x1={24}
                              y1={y2LineY}
                              x2={644}
                              y2={y2LineY}
                              stroke="#dc2626"
                              strokeWidth={2}
                              strokeDasharray="6 4"
                            />
                            <text
                              x={650}
                              y={y2LineY + 5}
                              fontSize="14"
                              fontWeight="700"
                              fontFamily="Consolas, 'SimSun', monospace"
                              fill="#dc2626"
                            >
                              y2={queryRect.y2}
                            </text>

                            <line
                              x1={24}
                              y1={y1LineY}
                              x2={644}
                              y2={y1LineY}
                              stroke="#1d4ed8"
                              strokeWidth={2}
                              strokeDasharray="6 4"
                            />
                            <text
                              x={650}
                              y={y1LineY + 5}
                              fontSize="14"
                              fontWeight="700"
                              fontFamily="Consolas, 'SimSun', monospace"
                              fill="#1d4ed8"
                            >
                              y1={queryRect.y1}
                            </text>

                            {/* Column headers */}
                            <text x={colL} y={26} textAnchor="middle" fontSize="15" fontWeight="700" fontFamily="Consolas, 'SimSun', monospace" fill="#1d4ed8">
                              L.yVec（左孩子）
                            </text>
                            <text x={colV} y={26} textAnchor="middle" fontSize="15" fontWeight="700" fontFamily="Consolas, 'SimSun', monospace" fill="#b91c1c">
                              V.yVec（当前父节点）
                            </text>
                            <text x={colR} y={26} textAnchor="middle" fontSize="15" fontWeight="700" fontFamily="Consolas, 'SimSun', monospace" fill="#1e3a8a">
                              R.yVec（右孩子）
                            </text>

                            {/* All precomputed shortcut edges */}
                            {vNode.yVec.map((entry, idx) => {
                              const sy = vRowY(idx);
                              const ly = childRowY(lNode, entry.leftPtr);
                              const ry = childRowY(rNode, entry.rightPtr);
                              const isActiveRow = cStep.parentYIdx === idx;
                              const activeLeft =
                                isActiveRow &&
                                (cStep.highlightDir === 'left' || cStep.highlightDir === 'both');
                              const activeRight =
                                isActiveRow &&
                                (cStep.highlightDir === 'right' || cStep.highlightDir === 'both');

                              return (
                                <g key={`fc-e-${idx}`}>
                                  {lNode && (
                                    <path
                                      d={`M ${colV - boxW / 2} ${sy} C ${colV - boxW / 2 - 34} ${sy}, ${colL + boxW / 2 + 34} ${ly}, ${colL + boxW / 2 + 2} ${ly}`}
                                      fill="none"
                                      stroke={activeLeft ? '#1d4ed8' : '#cbd5e1'}
                                      strokeWidth={activeLeft ? 3.2 : 1.3}
                                      strokeDasharray={activeLeft ? undefined : '4 3'}
                                      markerEnd={
                                        activeLeft ? 'url(#fc-arrow-left)' : 'url(#fc-arrow-muted)'
                                      }
                                    />
                                  )}
                                  {rNode && (
                                    <path
                                      d={`M ${colV + boxW / 2} ${sy} C ${colV + boxW / 2 + 34} ${sy}, ${colR - boxW / 2 - 34} ${ry}, ${colR - boxW / 2 - 2} ${ry}`}
                                      fill="none"
                                      stroke={activeRight ? '#dc2626' : '#cbd5e1'}
                                      strokeWidth={activeRight ? 3.2 : 1.3}
                                      strokeDasharray={activeRight ? undefined : '4 3'}
                                      markerEnd={
                                        activeRight ? 'url(#fc-arrow-right)' : 'url(#fc-arrow-muted)'
                                      }
                                    />
                                  )}
                                </g>
                              );
                            })}

                            {/* Render V.yVec rows */}
                            {vNode.yVec.map((entry, idx) => {
                              const cy = vRowY(idx);
                              const isActive = cStep.parentYIdx === idx;
                              return (
                                <g key={`v-${idx}`}>
                                  <rect
                                    x={colV - boxW / 2}
                                    y={cy - boxH / 2}
                                    width={boxW}
                                    height={boxH}
                                    rx={6}
                                    fill={isActive ? '#dc2626' : '#fef2f2'}
                                    stroke={isActive ? '#991b1b' : '#fca5a5'}
                                    strokeWidth={isActive ? 2.4 : 1.3}
                                  />
                                  <text
                                    x={colV}
                                    y={cy + 5}
                                    textAnchor="middle"
                                    fontSize="14.5"
                                    fontWeight="700"
                                    fontFamily="Consolas, 'SimSun', monospace"
                                    fill={isActive ? '#ffffff' : '#991b1b'}
                                  >
                                    {entry.point.id} · y={entry.point.y}
                                  </text>
                                </g>
                              );
                            })}

                            {/* Render L.yVec rows */}
                            {lNode?.yVec.map((entry, idx) => {
                              const cy = childRowY(lNode, idx);
                              const isTarget = cStep.leftYIdx === idx;
                              const isHit =
                                cStep.reportingNodeId === lNode.id &&
                                entry.point.y > queryRect.y1 &&
                                entry.point.y <= queryRect.y2;
                              return (
                                <g key={`l-${idx}`}>
                                  <rect
                                    x={colL - boxW / 2}
                                    y={cy - boxH / 2}
                                    width={boxW}
                                    height={boxH}
                                    rx={6}
                                    fill={isHit ? '#1d4ed8' : isTarget ? '#dbeafe' : '#ffffff'}
                                    stroke={isHit || isTarget ? '#1d4ed8' : '#cbd5e1'}
                                    strokeWidth={isTarget || isHit ? 2.4 : 1.3}
                                  />
                                  <text
                                    x={colL}
                                    y={cy + 5}
                                    textAnchor="middle"
                                    fontSize="14.5"
                                    fontWeight="700"
                                    fontFamily="Consolas, 'SimSun', monospace"
                                    fill={isHit ? '#ffffff' : '#1e3a8a'}
                                  >
                                    {entry.point.id} · y={entry.point.y}
                                  </text>
                                </g>
                              );
                            })}

                            {/* Render R.yVec rows */}
                            {rNode?.yVec.map((entry, idx) => {
                              const cy = childRowY(rNode, idx);
                              const isTarget = cStep.rightYIdx === idx;
                              const isHit =
                                cStep.reportingNodeId === rNode.id &&
                                entry.point.y > queryRect.y1 &&
                                entry.point.y <= queryRect.y2;
                              return (
                                <g key={`r-${idx}`}>
                                  <rect
                                    x={colR - boxW / 2}
                                    y={cy - boxH / 2}
                                    width={boxW}
                                    height={boxH}
                                    rx={6}
                                    fill={isHit ? '#1d4ed8' : isTarget ? '#fee2e2' : '#ffffff'}
                                    stroke={isHit ? '#1d4ed8' : isTarget ? '#dc2626' : '#cbd5e1'}
                                    strokeWidth={isTarget || isHit ? 2.4 : 1.3}
                                  />
                                  <text
                                    x={colR}
                                    y={cy + 5}
                                    textAnchor="middle"
                                    fontSize="14.5"
                                    fontWeight="700"
                                    fontFamily="Consolas, 'SimSun', monospace"
                                    fill={isHit ? '#ffffff' : isTarget ? '#991b1b' : '#1e3a8a'}
                                  >
                                    {entry.point.id} · y={entry.point.y}
                                  </text>
                                </g>
                              );
                            })}

                            {/* Bottom sentinel ⊥ boxes */}
                            {[
                              { cx: colL, active: cStep.leftYIdx === -1 },
                              { cx: colV, active: cStep.parentYIdx === -1 },
                              { cx: colR, active: cStep.rightYIdx === -1 },
                            ].map((sBox, sIdx) => {
                              const sy = topY + vNode.yVec.length * rowStep;
                              return (
                                <g key={`sent-${sIdx}`}>
                                  <rect
                                    x={sBox.cx - 34}
                                    y={sy - 13}
                                    width={68}
                                    height={26}
                                    rx={5}
                                    fill={sBox.active ? '#fee2e2' : '#f1f5f9'}
                                    stroke={sBox.active ? '#dc2626' : '#cbd5e1'}
                                    strokeWidth={sBox.active ? 2.2 : 1.2}
                                  />
                                  <text
                                    x={sBox.cx}
                                    y={sy + 5}
                                    textAnchor="middle"
                                    fontSize="14.5"
                                    fontWeight="700"
                                    fontFamily="Consolas, 'SimSun', monospace"
                                    fill={sBox.active ? '#991b1b' : '#475569'}
                                  >
                                    ⊥
                                  </text>
                                </g>
                              );
                            })}
                          </svg>
                        </div>
                      </>
                    );
                  })()}
                </div>
              </div>

              <div className="rounded-xl border border-[var(--border-soft)] bg-white p-4">
                <p className="text-base leading-8 text-[var(--ink-primary)]">{activeCaption}</p>
              </div>
            </div>
          )}

          <PlaybackBar
            stepIndex={safeIdx}
            totalSteps={activeTraceLen}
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
              一、为何要经过“1D 双藤蔓 → 2D MLST → 分散级联”三步演进？
            </h3>
            <p className="leading-8">
              如果只是做一维范围查询，排序数组配合二分查找再顺序遍历就能达到 <MathFormula tex="O(r + \log n)" />。但推广到二维平面后，如果先把 <MathFormula tex="x \in (x_1, x_2]" /> 命中的 <MathFormula tex="r_1" /> 个点全部展开输出，再逐个检验 <MathFormula tex="y \in (y_1, y_2]" />，最坏情况下 <MathFormula tex="r_1 = \Theta(n)" /> 而最终答案 <MathFormula tex="r = \Theta(1)" />，算法便失去了输出敏感性。
            </p>
            <p className="leading-8">
              静态叶向平衡搜索树化解了这个瓶颈：把输入点全部放在叶子层，并在最左端补上 <MathFormula tex="-\infty" /> 哨兵，令每个内部节点存放右子树的最小值。对 <MathFormula tex="x_1" /> 与 <MathFormula tex="x_2" /> 分别查找，两条路径如同两把热刀沿分层蛋糕切下，在最低共同祖先 <MathFormula tex="\text{LCA}" /> 处分叉。记住收拢口诀：<strong>左藤蔓向左拐时收下其右子树，右藤蔓向右拐时收下其左子树</strong>——夹在两条藤蔓之间的整块规范子树合起来至多只有 <MathFormula tex="O(\log n)" /> 棵，它们互不相交且正好覆盖所有 <MathFormula tex="x" /> 命中点。这样第一阶段<strong>无需输出任何叶子</strong>，就能在 <MathFormula tex="O(\log n)" /> 时间内把所有候选点打包成少量整棵子树。
            </p>
          </div>

          <div className="space-y-3">
            <h3 className="text-lg font-semibold text-[var(--ink-primary)]">
              二、分散级联如何省掉一个 <MathFormula tex="\log n" /> 因子？
            </h3>
            <p className="leading-8">
              在多层搜索树（MLST）中，我们对锁定的 <MathFormula tex="O(\log n)" /> 棵规范子树，分别去它们关联的 <MathFormula tex="y" />-有序向量里各做一次二分查找，总查询时间为 <MathFormula tex="O(r + \log^2 n)" />。但仔细观察会发现，这些二分查找的目标上界完全相同，都是同一个 <MathFormula tex="y_2" />。
            </p>
            <p className="leading-8">
              因为每个父节点的 <MathFormula tex="V.\text{yVec}" /> 本身就是由左右孩子的 <MathFormula tex="L.\text{yVec}" /> 与 <MathFormula tex="R.\text{yVec}" /> 经二路归并而成的，我们只需在归并时顺手给 <MathFormula tex="V.\text{yVec}" /> 的每一项记录两个下标指针，分别指向左右孩子中不超过当前 <MathFormula tex="y" /> 值的最大元素。此后每次查询只需在 <MathFormula tex="\text{LCA}" /> 做<strong>唯一一次</strong>二分查找，沿左、右藤蔓每下沉一层只需 <MathFormula tex="O(1)" /> 沿捷径跳步，便直接落到每棵规范子树中 <MathFormula tex="y \le y_2" /> 的起点，把总查询时间从 <MathFormula tex="O(r + \log^2 n)" /> 压低至 <MathFormula tex="O(r + \log n)" />。
            </p>
          </div>
        </div>
      }
      complexityLab={
        <div className="space-y-6">
          {/* Proof Lab 1: Double-Counting Space Proof */}
          <div className="rounded-2xl border border-[var(--border-soft)] bg-white p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="inline-flex items-center gap-2 text-lg font-semibold text-[var(--ink-primary)]">
                <Layers className="h-5 w-5 text-[var(--algo-accent)]" />
                证明 1 · 交互式双重计数空间证明：<MathFormula tex="O(n\log n)" />
              </h3>

              <div className="inline-flex rounded-xl border border-[var(--border-soft)] bg-[var(--surface-subtle)] p-1">
                <button
                  type="button"
                  onClick={() => setCountingView('point-centric')}
                  className={`rounded-lg px-3 py-1.5 text-sm font-medium transition ${
                    countingView === 'point-centric'
                      ? 'bg-white text-[var(--algo-accent)] shadow-2xs font-semibold'
                      : 'text-[var(--ink-secondary)]'
                  }`}
                >
                  视角 A · 以点为中心（<MathFormula tex="n \times O(\log n)" />）
                </button>
                <button
                  type="button"
                  onClick={() => setCountingView('level-centric')}
                  className={`rounded-lg px-3 py-1.5 text-sm font-medium transition ${
                    countingView === 'level-centric'
                      ? 'bg-white text-[var(--algo-accent)] shadow-2xs font-semibold'
                      : 'text-[var(--ink-secondary)]'
                  }`}
                >
                  视角 B · 以层为中心（<MathFormula tex="O(\log n) \times n" />）
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              <div className="lg:col-span-7 rounded-xl border border-[var(--border-soft)] bg-[#f5f8fc] p-4 space-y-3">
                {countingView === 'point-centric' ? (
                  <div className="flex flex-wrap items-center gap-1.5 text-xs">
                    <span className="font-semibold text-[var(--ink-primary)] mr-1">
                      点选任意一个数据点：
                    </span>
                    {preset.points.map((pt) => (
                      <button
                        key={pt.id}
                        type="button"
                        onClick={() => setSelectedPointId(pt.id)}
                        className={`rounded-md border px-2 py-1 font-mono font-bold transition ${
                          selectedPointId === pt.id
                            ? 'border-red-600 bg-red-600 text-white'
                            : 'border-[var(--border-soft)] bg-white text-[var(--ink-secondary)] hover:border-blue-400'
                        }`}
                      >
                        {pt.id}
                      </button>
                    ))}
                  </div>
                ) : (
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-semibold text-[var(--ink-primary)]">
                      点选任意一层深度 d：
                    </span>
                    {nodesByDepth.map((_, d) => (
                      <button
                        key={d}
                        type="button"
                        onClick={() => setSelectedDepth(d)}
                        className={`rounded-md border px-2.5 py-1 font-mono font-bold transition ${
                          selectedDepth === d
                            ? 'border-blue-600 bg-blue-600 text-white'
                            : 'border-[var(--border-soft)] bg-white text-[var(--ink-secondary)] hover:border-blue-400'
                        }`}
                      >
                        第 {d} 层
                      </button>
                    ))}
                  </div>
                )}

                {/* Layered yVec size blocks */}
                <div className="space-y-1.5">
                  {nodesByDepth.map((row, d) => {
                    const rowSum = row.reduce((acc, nd) => acc + nd.yVec.length, 0);
                    const isLevelSelected = countingView === 'level-centric' && selectedDepth === d;
                    return (
                      <div key={d} className="flex items-center gap-2">
                        <span className="w-11 shrink-0 font-mono text-xs text-[var(--ink-muted)]">
                          d={d}
                        </span>
                        <div
                          className="flex-1 grid gap-1 h-8"
                          style={{
                            gridTemplateColumns: `repeat(${model.leafIds.length}, minmax(0, 1fr))`,
                          }}
                        >
                          {row.map((nd) => {
                            const span = nd.leafHi - nd.leafLo;
                            const hasPt =
                              countingView === 'point-centric' &&
                              nodesContainingSelectedPoint.has(nd.id);
                            const cls = hasPt
                              ? 'bg-red-600 text-white border-red-700 font-bold'
                              : isLevelSelected && nd.yVec.length > 0
                                ? 'bg-blue-600 text-white border-blue-700 font-bold'
                                : nd.yVec.length === 0
                                  ? 'bg-slate-100 text-slate-400 border-slate-200'
                                  : 'bg-white text-[var(--ink-secondary)] border-[var(--border-soft)]';
                            return (
                              <div
                                key={nd.id}
                                style={{ gridColumn: `span ${span} / span ${span}` }}
                                className={`rounded border flex items-center justify-center font-mono text-xs ${cls}`}
                              >
                                {nd.yVec.length}
                              </div>
                            );
                          })}
                        </div>
                        <span
                          className={`w-16 shrink-0 text-right font-mono text-xs font-bold ${
                            isLevelSelected ? 'text-blue-800' : 'text-[var(--ink-muted)]'
                          }`}
                        >
                          和={rowSum}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="lg:col-span-5 rounded-xl border border-[var(--border-soft)] bg-[#f8fbff] p-5 space-y-3 text-sm sm:text-base leading-7 text-[var(--ink-secondary)]">
                {countingView === 'point-centric' ? (
                  <>
                    <div className="font-semibold text-red-900">
                      视角 A（以点为中心）：点 {selectedPointId} 共记录在{' '}
                      <span className="font-mono">{nodesContainingSelectedPoint.size}</span> 棵 y-树中
                    </div>
                    <p className="leading-7">
                      对任意一个数据点而言，它只出现在从自身叶节点通往树根的唯一祖先路径上，共 <MathFormula tex="h + 1 = O(\log n)" /> 个节点的 <MathFormula tex="\text{yVec}" /> 里。共有 <MathFormula tex={`n = ${preset.points.length}`} /> 个数据点，因此总条目数为：
                    </p>
                    <MathFormula
                      display
                      tex={`\\sum_{p \\in P} (\\text{depth}(p) + 1) = ${preset.points.length} \\times ${model.maxDepth + 1} = ${model.totalYEntries} = O(n\\log n)`}
                    />
                  </>
                ) : (
                  <>
                    <div className="font-semibold text-blue-900">
                      视角 B（以层为中心）：第 {selectedDepth} 层所有 y-树互不相交，合计恰为{' '}
                      <span className="font-mono">{preset.points.length}</span> 项
                    </div>
                    <p className="leading-7">
                      在 <MathFormula tex="x" />-树的同一深度层，各子树对应的叶节点集合彼此不重不漏，合起来恰好完整划分全部 <MathFormula tex="n" /> 个数据点。树共有 <MathFormula tex="h + 1 = O(\log n)" /> 层，逐层相加同样得出：
                    </p>
                    <MathFormula
                      display
                      tex={`\\sum_{d = 0}^{${model.maxDepth}} \\sum_{\\text{depth}(v)=d} |v.\\text{yVec}| = ${model.maxDepth + 1} \\times ${preset.points.length} = ${model.totalYEntries} = O(n\\log n)`}
                    />
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Proof Lab 2: d-Dimensional Scaling Table */}
          <div className="rounded-2xl border border-[var(--border-soft)] bg-white p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="inline-flex items-center gap-2 text-lg font-semibold text-[var(--ink-primary)]">
                <Calculator className="h-5 w-5 text-[var(--algo-accent)]" />
                证明 2 · <MathFormula tex="d" /> 维空间缩放与三大结构对照
              </h3>
              <div className="flex items-center gap-2 text-sm">
                <span className="text-[var(--ink-secondary)]">选择维度 <MathFormula tex="d" />：</span>
                {[2, 3, 4, 5].map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setDimD(d)}
                    className={`rounded-lg border px-3 py-1 font-mono text-sm font-semibold transition ${
                      dimD === d
                        ? 'border-blue-600 bg-blue-600 text-white'
                        : 'border-[var(--border-soft)] bg-white text-[var(--ink-secondary)]'
                    }`}
                  >
                    d = {d}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm">
              <div className="rounded-xl border border-[var(--border-soft)] bg-[#f5f8fc] p-4 space-y-1">
                <div className="text-xs text-[var(--ink-muted)]">
                  d = {dimD}, n = 10⁶ 时（取 log₂ n ≈ 20）
                </div>
                <div className="font-semibold text-[var(--ink-primary)]">多层搜索树 MLST 查询项</div>
                <div className="font-mono text-lg font-bold text-blue-800">
                  log^{dimD} n ≈ {scaleEstimate.mlstQuery.toLocaleString()}
                </div>
              </div>
              <div className="rounded-xl border border-blue-200 bg-blue-50/50 p-4 space-y-1">
                <div className="text-xs text-blue-800">
                  分散级联省去最后 1 维对数因子
                </div>
                <div className="font-semibold text-blue-950">范围树 Range Tree 查询项</div>
                <div className="font-mono text-lg font-bold text-blue-800">
                  log^{dimD - 1} n ≈ {scaleEstimate.rtQuery.toLocaleString()}
                </div>
              </div>
              <div className="rounded-xl border border-red-200 bg-red-50/50 p-4 space-y-1">
                <div className="text-xs text-red-800">
                  线性空间，但随维度升高加速退化
                </div>
                <div className="font-semibold text-red-950">kd-树查询项 n^(1−1/{dimD})</div>
                <div className="font-mono text-lg font-bold text-red-900">
                  ≈ {scaleEstimate.kdQuery.toLocaleString()}
                </div>
              </div>
            </div>

            <div className="overflow-x-auto rounded-xl border border-[var(--border-soft)]">
              <table className="w-full text-sm sm:text-base leading-7 border-collapse">
                <thead className="bg-[var(--surface-subtle)] text-left text-[var(--ink-primary)]">
                  <tr>
                    <th className="px-4 py-2.5 font-semibold">数据结构（<MathFormula tex="d \ge 2" />）</th>
                    <th className="px-4 py-2.5 font-semibold">预处理时间</th>
                    <th className="px-4 py-2.5 font-semibold">存储空间</th>
                    <th className="px-4 py-2.5 font-semibold">查询时间</th>
                    <th className="px-4 py-2.5 font-semibold">工程取舍特征</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-soft)] text-[var(--ink-secondary)]">
                  <tr>
                    <td className="px-4 py-2.5 font-medium text-[var(--ink-primary)]">多层搜索树（MLST）</td>
                    <td className="px-4 py-2.5"><MathFormula tex="O(n\log^{d-1} n)" /></td>
                    <td className="px-4 py-2.5"><MathFormula tex="O(n\log^{d-1} n)" /></td>
                    <td className="px-4 py-2.5"><MathFormula tex="O(r + \log^d n)" /></td>
                    <td className="px-4 py-2.5">逐维嵌套构建，每多一维在时间与空间上各乘以一个对数因子</td>
                  </tr>
                  <tr className="bg-blue-50/40">
                    <td className="px-4 py-2.5 font-medium text-[var(--ink-primary)]">范围树（分散级联）</td>
                    <td className="px-4 py-2.5"><MathFormula tex="O(n\log^{d-1} n)" /></td>
                    <td className="px-4 py-2.5"><MathFormula tex="O(n\log^{d-1} n)" /></td>
                    <td className="px-4 py-2.5 text-blue-800 font-semibold"><MathFormula tex="O(r + \log^{d-1} n)" /></td>
                    <td className="px-4 py-2.5">查询极快（低维近乎最优），但在高维时空间倍数 <MathFormula tex={`\\log^{${dimD - 1}} n \\approx ${scaleEstimate.spaceFactor.toLocaleString()}`} /> 偏大</td>
                  </tr>
                  <tr>
                    <td className="px-4 py-2.5 font-medium text-[var(--ink-primary)]">kd-树</td>
                    <td className="px-4 py-2.5"><MathFormula tex="O(n\log n)" /></td>
                    <td className="px-4 py-2.5 text-blue-800 font-semibold"><MathFormula tex="O(n)" /></td>
                    <td className="px-4 py-2.5 text-red-700 font-semibold"><MathFormula tex="O(r + n^{1 - 1/d})" /></td>
                    <td className="px-4 py-2.5">始终保持严格线性空间，适合内存受限的中低维几何检索</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      }
    />
  );
}
