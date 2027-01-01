import { useMemo, useState } from 'react';
import { Boxes, GitFork, Grid2X2, Search, TrendingUp, SlidersHorizontal } from 'lucide-react';
import { AlgorithmPageShell } from '../../../components/common/AlgorithmPageShell';
import { PlaybackBar } from '../../../components/common/PlaybackBar';
import { CodePanel } from '../../../components/common/CodePanel';
import { MathFormula } from '../../../components/common/MathFormula';
import {
  KD_BUILD_CODE,
  KD_PRESETS,
  KD_QUERY_CODE,
  buildKdTree,
  buildQuadtreeComparison,
  generateKdBuildTrace,
  generateKdQueryTrace,
  type KdNode,
  type KdTreeModel,
  type Rect2D,
} from '../algorithms/kdTreeTrace';

type KdMode = 'query' | 'build';
type ProofTab = 'grandparent' | 'grid-dim';

interface TreeXY {
  x: number;
  y: number;
}

function layoutKdTree(
  model: KdTreeModel,
  width: number,
  topPad: number,
  rowGap: number,
): Record<number, TreeXY> {
  const pos: Record<number, TreeXY> = {};
  const leafCount = model.leafOrder.length;
  const sidePad = 30;
  const stepX = leafCount > 1 ? (width - sidePad * 2) / (leafCount - 1) : 0;
  const leafIdxMap: Record<number, number> = {};
  model.leafOrder.forEach((id, idx) => {
    leafIdxMap[id] = idx;
  });

  const place = (id: number): number => {
    const nd = model.nodes[id];
    const y = topPad + nd.depth * rowGap;
    if (nd.isLeaf) {
      const x = sidePad + (leafIdxMap[id] ?? 0) * stepX;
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

const QUERY_SHORTCUTS: { label: string; rect: Rect2D }[] = [
  { label: '经典查询矩形', rect: { x1: 11, x2: 76, y1: 15, y2: 68 } },
  { label: '右下角区域', rect: { x1: 54, x2: 90, y1: 4, y2: 50 } },
  { label: '左上窄带', rect: { x1: 5, x2: 46, y1: 54, y2: 90 } },
];

export function KdTreeModule() {
  const [mode, setMode] = useState<KdMode>('query');
  const [presetId, setPresetId] = useState<string>(KD_PRESETS[0].id);
  const [useBBox, setUseBBox] = useState<boolean>(false);
  const [showQuadtree, setShowQuadtree] = useState<boolean>(false);

  const [qx1, setQx1] = useState<number>(KD_PRESETS[0].defaultQuery.x1);
  const [qx2, setQx2] = useState<number>(KD_PRESETS[0].defaultQuery.x2);
  const [qy1, setQy1] = useState<number>(KD_PRESETS[0].defaultQuery.y1);
  const [qy2, setQy2] = useState<number>(KD_PRESETS[0].defaultQuery.y2);

  const [inspectedNodeId, setInspectedNodeId] = useState<number | null>(null);
  const [stepIndex, setStepIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [speedMs, setSpeedMs] = useState(950);

  // Proof Lab States
  const [proofTab, setProofTab] = useState<ProofTab>('grandparent');
  const [lineY, setLineY] = useState<number>(62);
  const [leftCutY, setLeftCutY] = useState<number>(42);
  const [rightCutY, setRightCutY] = useState<number>(70);
  const [gridK, setGridK] = useState<number>(8);
  const [gridInset, setGridInset] = useState<number>(1);

  const preset = useMemo(
    () => KD_PRESETS.find((p) => p.id === presetId) ?? KD_PRESETS[0],
    [presetId],
  );
  const model = useMemo(() => buildKdTree(preset.points), [preset.points]);
  const quadSummary = useMemo(() => buildQuadtreeComparison(preset.points), [preset.points]);

  const queryRect: Rect2D = useMemo(
    () => ({
      x1: Math.min(qx1, qx2 - 2),
      x2: Math.max(qx2, qx1 + 2),
      y1: Math.min(qy1, qy2 - 2),
      y2: Math.max(qy2, qy1 + 2),
    }),
    [qx1, qx2, qy1, qy2],
  );

  // Traces
  const buildTrace = useMemo(() => generateKdBuildTrace(model), [model]);
  const regionQueryTrace = useMemo(
    () => generateKdQueryTrace(model, queryRect, false),
    [model, queryRect],
  );
  const bboxQueryTrace = useMemo(
    () => generateKdQueryTrace(model, queryRect, true),
    [model, queryRect],
  );

  const activeQueryTrace = useBBox ? bboxQueryTrace : regionQueryTrace;
  const activeTraceLen = mode === 'build' ? buildTrace.length : activeQueryTrace.length;
  const safeIdx = Math.min(stepIndex, Math.max(0, activeTraceLen - 1));

  const bStep = buildTrace[Math.min(safeIdx, buildTrace.length - 1)];
  const qStep = activeQueryTrace[Math.min(safeIdx, activeQueryTrace.length - 1)];

  const regionTotalVisits = regionQueryTrace[regionQueryTrace.length - 1]?.visitedCount ?? 0;
  const bboxTotalVisits = bboxQueryTrace[bboxQueryTrace.length - 1]?.visitedCount ?? 0;

  // Enlarged kd-tree SVG dimensions (per-leaf width 48, rowGap 70, no shrink clamp!)
  const treeSvgW = Math.max(540, preset.points.length * 48);
  const treeSvgH = 72 + (model.maxDepth + 1) * 70;
  const treePos = useMemo(
    () => layoutKdTree(model, treeSvgW, 36, 70),
    [model, treeSvgW],
  );

  // Coordinate mapping for 2D spatial canvas (460 x 460, pad = 46)
  const mapX = (v: number) => 46 + (v / 100) * 390;
  const mapY = (v: number) => 414 - (v / 100) * 390;

  const handlePresetSwitch = (id: string) => {
    const next = KD_PRESETS.find((p) => p.id === id) ?? KD_PRESETS[0];
    setIsPlaying(false);
    setPresetId(next.id);
    setQx1(next.defaultQuery.x1);
    setQx2(next.defaultQuery.x2);
    setQy1(next.defaultQuery.y1);
    setQy2(next.defaultQuery.y2);
    setInspectedNodeId(null);
    setStepIndex(0);
  };

  // Grandparent-to-grandchildren live proof metrics
  const grandProof = useMemo(() => {
    const hitLeftBottom = lineY < leftCutY;
    const hitLeftTop = lineY >= leftCutY;
    const hitRightBottom = lineY < rightCutY;
    const hitRightTop = lineY >= rightCutY;
    const hitCount =
      (hitLeftBottom ? 1 : 0) +
      (hitLeftTop ? 1 : 0) +
      (hitRightBottom ? 1 : 0) +
      (hitRightTop ? 1 : 0);
    return { hitLeftBottom, hitLeftTop, hitRightBottom, hitRightTop, hitCount };
  }, [lineY, leftCutY, rightCutY]);

  // Worst-case sqrt(n) x sqrt(n) grid metrics
  const gridStats = useMemo(() => {
    const clampedInset = Math.min(gridInset, Math.floor((gridK - 2) / 2));
    const innerSpan = Math.max(0, gridK - 2 * clampedInset - 2);
    const totalCells = gridK * gridK;
    const interiorCount = innerSpan * innerSpan;
    const boundaryCount =
      gridK - 2 * clampedInset >= 2
        ? (gridK - 2 * clampedInset) * (gridK - 2 * clampedInset) - interiorCount
        : 0;
    const exteriorCount = totalCells - interiorCount - boundaryCount;
    return { clampedInset, totalCells, interiorCount, boundaryCount, exteriorCount };
  }, [gridK, gridInset]);

  const activeCaption = mode === 'build' ? bStep?.caption ?? '' : qStep?.caption ?? '';
  const activeCode = mode === 'build' ? KD_BUILD_CODE : KD_QUERY_CODE;
  const activeCodeLines = mode === 'build' ? bStep?.codeLines ?? [] : qStep?.codeLines ?? [];

  return (
    <AlgorithmPageShell
      sectionCode="07-D1 – D3"
      title="kd-树：交替剖分、包围盒优化与 O(√n) 证明"
      subtitle="kd-Tree · 严格线性空间 O(n) · 紧致包围盒早停剪枝 · 由祖及孙 O(√n) 递推"
      coreIdea="范围树虽然查询极快，但高维下 O(n log^(d-1) n) 的空间开销会迅速膨胀。kd-树回到最朴素的几何直觉：直接用垂直与水平交替的中位线递归切分平面，将整幅点集组织成一棵只占 O(n) 空间的二叉树。查询矩形 R 时，借助三种递归基（叶子单判 #0、整棵子树整体输出 #1、整棵子树整体排除 #2）并结合紧致包围盒提前剪枝，最坏查询时间严格为 O(r + √n)。"
      complexityMetrics={[
        {
          label: '存储空间（任意维度）',
          formula: 'O(n)',
          note: '每个输入点对应唯一叶节点，严格线性空间',
          tone: 'good',
        },
        {
          label: '构造预处理时间',
          formula: 'O(n \\log n)',
          note: '每层 O(n) 中位数划分，递归深度 O(log n)',
          tone: 'good',
        },
        {
          label: '2D 最坏查询时间',
          formula: 'O(r + \\sqrt{n})',
          note: '由祖及孙递推 Q(n) = 2Q(n/4) + O(1)',
          tone: 'neutral',
        },
        {
          label: 'd 维最坏查询时间',
          formula: 'O(r + n^{1 - 1/d})',
          note: '高维时 1 − 1/d 趋近于 1，呈现维度退化',
          tone: 'warn',
        },
      ]}
      visualization={
        <div className="space-y-5">
          {/* Mode Switcher + Presets */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex flex-wrap rounded-xl border border-[var(--border-soft)] bg-[var(--surface-subtle)] p-1">
              <button
                type="button"
                onClick={() => {
                  setIsPlaying(false);
                  setMode('build');
                  setStepIndex(0);
                }}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-sm font-medium transition ${
                  mode === 'build'
                    ? 'bg-white text-[var(--algo-accent)] shadow-xs font-semibold'
                    : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                }`}
              >
                <GitFork className="h-4 w-4" />
                构造与四叉树对比
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsPlaying(false);
                  setMode('query');
                  setStepIndex(0);
                }}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-sm font-medium transition ${
                  mode === 'query'
                    ? 'bg-white text-[var(--algo-accent)] shadow-xs font-semibold'
                    : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                }`}
              >
                <Search className="h-4 w-4" />
                范围查询与包围盒优化
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {KD_PRESETS.map((p) => (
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

          {/* Mode-Specific Controls */}
          {mode === 'build' ? (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border-soft)] bg-[var(--surface-subtle)] px-4 py-3 text-sm">
              <span className="text-[var(--ink-secondary)]">
                偶数深度按 <strong className="text-blue-800">蓝色垂直线（x 中位数）</strong> 剖分，奇数深度按 <strong className="text-red-700">红色水平线（y 中位数）</strong> 剖分，采用左闭右开、下闭上开约定。
              </span>
              <label className="inline-flex items-center gap-2 cursor-pointer select-none font-medium text-[var(--ink-primary)]">
                <input
                  type="checkbox"
                  checked={showQuadtree}
                  onChange={(e) => setShowQuadtree(e.target.checked)}
                  className="h-4 w-4 accent-[var(--algo-accent)] rounded"
                />
                <span>同时对比四叉树（Quadtree）等分剖分</span>
              </label>
            </div>
          ) : (
            <div className="rounded-xl border border-[var(--border-soft)] bg-[var(--surface-subtle)] px-4 py-3 space-y-3 text-sm">
              {/* Region vs Bounding Box Switch + Live Comparison */}
              <div className="flex flex-wrap items-center justify-between gap-3 pb-2.5 border-b border-[var(--border-soft)]">
                <div className="inline-flex flex-wrap rounded-lg border border-[var(--border-soft)] bg-white p-0.5">
                  <button
                    type="button"
                    onClick={() => {
                      setIsPlaying(false);
                      setUseBBox(false);
                      setStepIndex(0);
                    }}
                    className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition ${
                      !useBBox
                        ? 'bg-blue-600 text-white font-semibold'
                        : 'text-[var(--ink-secondary)]'
                    }`}
                  >
                    <Grid2X2 className="h-3.5 w-3.5" />
                    普通剖分区域 Region(v)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsPlaying(false);
                      setUseBBox(true);
                      setStepIndex(0);
                    }}
                    className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition ${
                      useBBox
                        ? 'bg-[var(--algo-accent)] text-white font-semibold'
                        : 'text-[var(--ink-secondary)]'
                    }`}
                  >
                    <Boxes className="h-3.5 w-3.5" />
                    紧致包围盒 Bounding Box
                  </button>
                </div>

                <div className="inline-flex flex-wrap items-center gap-2 rounded-lg border border-[var(--border-soft)] bg-white px-3 py-1.5 font-mono text-xs">
                  <span className="text-slate-700">普通区域：{regionTotalVisits} 节点</span>
                  <span className="text-[var(--border-strong)]">|</span>
                  <span className="text-blue-800 font-bold">
                    紧致包围盒：{bboxTotalVisits} 节点
                  </span>
                  {regionTotalVisits > bboxTotalVisits && (
                    <span className="rounded bg-blue-100 px-1.5 py-0.5 text-blue-900 font-bold">
                      节省 {regionTotalVisits - bboxTotalVisits} 次访问
                    </span>
                  )}
                </div>
              </div>

              {/* Query Rectangle Sliders + Shortcuts */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-semibold text-[var(--ink-primary)]">
                  查询矩形 <MathFormula tex={`R = [${queryRect.x1},\\, ${queryRect.x2}] \\times [${queryRect.y1},\\, ${queryRect.y2}]`} />
                </span>
                {presetId === 'slide-20' && (
                  <div className="flex flex-wrap gap-1.5">
                    {QUERY_SHORTCUTS.map((sc) => (
                      <button
                        key={sc.label}
                        type="button"
                        onClick={() => {
                          setIsPlaying(false);
                          setQx1(sc.rect.x1);
                          setQx2(sc.rect.x2);
                          setQy1(sc.rect.y1);
                          setQy2(sc.rect.y2);
                          setStepIndex(0);
                        }}
                        className="rounded-md border border-[var(--border-soft)] bg-white px-2.5 py-1 text-xs text-[var(--ink-secondary)] hover:border-blue-400"
                      >
                        {sc.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                {[
                  {
                    lbl: 'x_1',
                    val: queryRect.x1,
                    min: 0,
                    max: Math.max(2, queryRect.x2 - 4),
                    set: setQx1,
                  },
                  {
                    lbl: 'x_2',
                    val: queryRect.x2,
                    min: Math.min(98, queryRect.x1 + 4),
                    max: 100,
                    set: setQx2,
                  },
                  {
                    lbl: 'y_1',
                    val: queryRect.y1,
                    min: 0,
                    max: Math.max(2, queryRect.y2 - 4),
                    set: setQy1,
                  },
                  {
                    lbl: 'y_2',
                    val: queryRect.y2,
                    min: Math.min(98, queryRect.y1 + 4),
                    max: 100,
                    set: setQy2,
                  },
                ].map((ctl) => (
                  <label
                    key={ctl.lbl}
                    className="flex items-center gap-2 rounded-lg border border-[var(--border-soft)] bg-white px-3 py-1.5"
                  >
                    <span className="font-mono text-xs font-semibold text-red-800 w-14">
                      <MathFormula tex={ctl.lbl} />={ctl.val}
                    </span>
                    <input
                      type="range"
                      min={ctl.min}
                      max={ctl.max}
                      value={ctl.val}
                      onChange={(e) => {
                        setIsPlaying(false);
                        ctl.set(Number(e.target.value));
                        setStepIndex(0);
                      }}
                      className="flex-1 h-1.5 accent-red-600 cursor-pointer"
                    />
                  </label>
                ))}
              </div>
            </div>
          )}

          {/* Synchronized 2D Spatial Partition Canvas + kd-Tree Structure View */}
          <div className="rounded-2xl border border-[var(--border-soft)] bg-[#f5f8fc] p-4 sm:p-5 space-y-4">
            {/* Legend Bar */}
            {mode === 'query' && (
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-medium">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-3 w-3 rounded-full bg-blue-400 inline-block" />
                    向下递归
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-3 w-3 rounded-sm bg-blue-700 inline-block" />
                    递归基 #1（子树整体输出）
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-3 w-3 rounded-sm bg-red-300 border border-red-500 inline-block" />
                    递归基 #2（整体排除剪枝）
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-3 w-3 rounded-sm bg-blue-900 inline-block" />
                    递归基 #0（叶子单判命中）
                  </span>
                  {useBBox && (
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-3 w-4 rounded-xs border border-dashed border-slate-500 bg-white inline-block" />
                      原 Region(v) 空白边缘
                    </span>
                  )}
                </div>
                {qStep && (
                  <span className="font-mono text-blue-800 font-bold">
                    已命中：{qStep.hitPoints.map((p) => p.id).join('、') || '暂无'}
                  </span>
                )}
              </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
              {/* Left: 2D Spatial Partition / Bounding Box Canvas (460 x 460) */}
              <div className="lg:col-span-6 rounded-xl border border-[var(--border-soft)] bg-white p-3 space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span className="font-semibold text-[var(--ink-primary)]">
                    {mode === 'build'
                      ? '二维空间交替剖分平面'
                      : useBBox
                        ? '紧致包围盒视图（虚线框为原 Region(v)）'
                        : '剖分单元格视图（Region 覆盖区域）'}
                  </span>
                  <span className="font-mono text-xs text-[var(--ink-muted)]">
                    [0, 100] × [0, 100]
                  </span>
                </div>

                <svg viewBox="0 0 460 460" className="w-full max-w-[460px] mx-auto aspect-square">
                  {/* Plot Frame */}
                  <rect
                    x={46}
                    y={24}
                    width={390}
                    height={390}
                    fill="#f8fbff"
                    stroke="#cbd5e1"
                    strokeWidth="1.6"
                  />

                  {/* Query Mode: Painted Regions OR Tight Bounding Boxes */}
                  {mode === 'query' && qStep && (
                    <>
                      {model.nodes.map((nd) => {
                        const st = qStep.nodeStatus[nd.id];
                        if (st === 'unvisited') return null;
                        if (nd.isLeaf && useBBox) return null;
                        const box = useBBox ? nd.bbox : nd.region;

                        const shouldDraw =
                          st === 'report-subtree' ||
                          st === 'prune' ||
                          (nd.isLeaf && !useBBox) ||
                          nd.id === qStep.activeNodeId ||
                          (st === 'recurse' && !useBBox && nd.depth >= model.maxDepth - 2);
                        if (!shouldDraw) return null;

                        const rx = mapX(box.x1);
                        const ry = mapY(box.y2);
                        const rw = Math.max(10, mapX(box.x2) - mapX(box.x1));
                        const rh = Math.max(10, mapY(box.y1) - mapY(box.y2));

                        let fill = 'none';
                        let fillOpacity = 0.22;
                        let stroke = '#94a3b8';
                        let strokeW = 1.3;

                        if (st === 'report-subtree') {
                          fill = '#1d4ed8';
                          fillOpacity = useBBox ? 0.32 : 0.26;
                          stroke = '#1e3a8a';
                          strokeW = 2.2;
                        } else if (st === 'prune') {
                          fill = '#dc2626';
                          fillOpacity = useBBox ? 0.16 : 0.13;
                          stroke = '#dc2626';
                          strokeW = 1.7;
                        } else if (st === 'recurse') {
                          fill = '#3b82f6';
                          fillOpacity = nd.id === qStep.activeNodeId ? 0.22 : 0.09;
                          stroke = '#2563eb';
                          strokeW = nd.id === qStep.activeNodeId ? 2.4 : 1.1;
                        } else if (st === 'leaf-hit') {
                          fill = '#2563eb';
                          fillOpacity = 0.22;
                          stroke = '#1d4ed8';
                        } else if (st === 'leaf-miss') {
                          fill = '#cbd5e1';
                          fillOpacity = 0.24;
                          stroke = '#94a3b8';
                        }

                        return (
                          <rect
                            key={`box-${nd.id}`}
                            x={rx}
                            y={ry}
                            width={rw}
                            height={rh}
                            rx={useBBox ? 4 : 0}
                            fill={fill}
                            fillOpacity={fillOpacity}
                            stroke={stroke}
                            strokeWidth={strokeW}
                          />
                        );
                      })}

                      {/* In BBox mode, also draw active node's original Region(v) with a light dashed border so the pruned empty margin is immediately visible */}
                      {useBBox && qStep.activeNodeId !== null && (() => {
                        const activeNd = model.nodes[qStep.activeNodeId];
                        if (!activeNd || activeNd.isLeaf) return null;
                        const reg = activeNd.region;
                        return (
                          <rect
                            x={mapX(reg.x1)}
                            y={mapY(reg.y2)}
                            width={Math.max(8, mapX(reg.x2) - mapX(reg.x1))}
                            height={Math.max(8, mapY(reg.y1) - mapY(reg.y2))}
                            fill="none"
                            stroke="#475569"
                            strokeWidth={2}
                            strokeDasharray="6 4"
                            opacity={0.75}
                          />
                        );
                      })()}
                    </>
                  )}

                  {/* Partition Split Lines (kept faintly visible in Bounding Box mode too!) */}
                  {model.nodes.map((nd) => {
                    if (nd.isLeaf || nd.splitCoord === null || nd.splitDir === null) return null;
                    if (mode === 'build' && bStep && !bStep.splitNodeIds.includes(nd.id)) return null;

                    const isActiveSplit =
                      (mode === 'build' && bStep?.activeNodeId === nd.id) ||
                      (mode === 'query' && qStep?.activeNodeId === nd.id);
                    const isFaintBBox = mode === 'query' && useBBox;
                    const strokeColor = isFaintBBox
                      ? '#94a3b8'
                      : isActiveSplit
                        ? '#b91c1c'
                        : nd.splitDir === 'vertical'
                          ? '#1d4ed8'
                          : '#dc2626';

                    const sw = isFaintBBox
                      ? 1.1
                      : isActiveSplit
                        ? 3.2
                        : Math.max(1.3, 2.6 - nd.depth * 0.35);
                    const op = isFaintBBox ? 0.32 : mode === 'query' ? 0.5 : 0.9;

                    if (nd.splitDir === 'vertical') {
                      const sx = mapX(nd.splitCoord);
                      return (
                        <line
                          key={`sp-${nd.id}`}
                          x1={sx}
                          y1={mapY(nd.region.y2)}
                          x2={sx}
                          y2={mapY(nd.region.y1)}
                          stroke={strokeColor}
                          strokeWidth={sw}
                          strokeDasharray={isFaintBBox ? '4 4' : undefined}
                          opacity={op}
                        />
                      );
                    }
                    const sy = mapY(nd.splitCoord);
                    return (
                      <line
                        key={`sp-${nd.id}`}
                        x1={mapX(nd.region.x1)}
                        y1={sy}
                        x2={mapX(nd.region.x2)}
                        y2={sy}
                        stroke={strokeColor}
                        strokeWidth={sw}
                        strokeDasharray={isFaintBBox ? '4 4' : undefined}
                        opacity={op}
                      />
                    );
                  })}

                  {/* Active node cell tint in Build Mode */}
                  {mode === 'build' && bStep?.activeNodeId !== null && (() => {
                    const nd = model.nodes[bStep.activeNodeId];
                    return (
                      <rect
                        x={mapX(nd.region.x1)}
                        y={mapY(nd.region.y2)}
                        width={mapX(nd.region.x2) - mapX(nd.region.x1)}
                        height={mapY(nd.region.y1) - mapY(nd.region.y2)}
                        fill="#2563eb"
                        fillOpacity="0.12"
                        stroke="#1d4ed8"
                        strokeWidth="2.2"
                        strokeDasharray="5 3"
                      />
                    );
                  })()}

                  {/* Query Rectangle R */}
                  {mode === 'query' && (
                    <rect
                      x={mapX(queryRect.x1)}
                      y={mapY(queryRect.y2)}
                      width={mapX(queryRect.x2) - mapX(queryRect.x1)}
                      height={mapY(queryRect.y1) - mapY(queryRect.y2)}
                      fill="none"
                      stroke="#dc2626"
                      strokeWidth="3"
                      strokeDasharray="7 4"
                    />
                  )}

                  {/* Points A..T (r = 11.5, font = 14px) */}
                  {preset.points.map((pt) => {
                    const cx = mapX(pt.x);
                    const cy = mapY(pt.y);
                    const isHit =
                      mode === 'query' && qStep?.hitPoints.some((h) => h.id === pt.id);
                    const isLeafActive =
                      (mode === 'query' &&
                        qStep?.activeNodeId !== null &&
                        model.nodes[qStep.activeNodeId].isLeaf &&
                        model.nodes[qStep.activeNodeId].points[0].id === pt.id) ||
                      (mode === 'build' &&
                        bStep?.activeNodeId !== null &&
                        model.nodes[bStep.activeNodeId].isLeaf &&
                        model.nodes[bStep.activeNodeId].points[0].id === pt.id);

                    const fill = isLeafActive
                      ? '#dc2626'
                      : isHit
                        ? '#1d4ed8'
                        : '#334866';
                    return (
                      <g key={pt.id}>
                        <circle
                          cx={cx}
                          cy={cy}
                          r={isLeafActive ? 13 : 11.5}
                          fill={fill}
                          stroke="#ffffff"
                          strokeWidth="2"
                        />
                        <text
                          x={cx}
                          y={cy + 5}
                          textAnchor="middle"
                          fontSize="14"
                          fontWeight="700"
                          fontFamily="Consolas, 'SimSun', monospace"
                          fill="#ffffff"
                        >
                          {pt.id}
                        </text>
                      </g>
                    );
                  })}

                  {/* Axis Ticks */}
                  {[0, 20, 40, 60, 80, 100].map((v) => (
                    <g key={`kdt-${v}`}>
                      <text x={mapX(v)} y={438} textAnchor="middle" fontSize="14" fontFamily="Consolas, 'SimSun', monospace" fill="#475569">
                        {v}
                      </text>
                      <text x={36} y={mapY(v) + 5} textAnchor="end" fontSize="14" fontFamily="Consolas, 'SimSun', monospace" fill="#475569">
                        {v}
                      </text>
                    </g>
                  ))}
                </svg>
              </div>

              {/* Right: kd-Tree Structure SVG */}
              <div className="lg:col-span-6 rounded-xl border border-[var(--border-soft)] bg-white p-3 flex flex-col justify-between gap-3">
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                    <span className="font-semibold text-[var(--ink-primary)]">
                      kd-树结构视图（<code className="font-mono text-xs">|</code> 垂直切分 · <code className="font-mono text-xs">—</code> 水平切分 · 点击节点查详情）
                    </span>
                    <span className="font-mono text-xs text-[var(--ink-muted)]">
                      树高 {model.maxDepth} · {model.nodes.length} 节点
                    </span>
                  </div>

                  <div className="overflow-x-auto">
                    <svg
                      viewBox={`0 0 ${treeSvgW} ${treeSvgH}`}
                      className="w-full"
                      style={{ minWidth: `${treeSvgW}px`, height: `${treeSvgH}px` }}
                    >
                      {/* Edges */}
                      {model.nodes.map((nd) => {
                        const pPos = treePos[nd.id];
                        return [nd.leftId, nd.rightId].map((cid) => {
                          if (cid === null) return null;
                          if (mode === 'build' && bStep && !bStep.createdNodeIds.includes(cid)) {
                            return null;
                          }
                          const cPos = treePos[cid];
                          const cSt = mode === 'query' && qStep ? qStep.nodeStatus[cid] : 'unvisited';
                          const visitedEdge = mode === 'query' && cSt !== 'unvisited';
                          return (
                            <line
                              key={`ke-${nd.id}-${cid}`}
                              x1={pPos.x}
                              y1={pPos.y + 16}
                              x2={cPos.x}
                              y2={cPos.y - 16}
                              stroke={visitedEdge ? '#1d4ed8' : '#cbd5e1'}
                              strokeWidth={visitedEdge ? 2.4 : 1.5}
                            />
                          );
                        });
                      })}

                      {/* Nodes (leaf 30x30, internal r=16, font 15px) */}
                      {model.nodes.map((nd: KdNode) => {
                        if (mode === 'build' && bStep && !bStep.createdNodeIds.includes(nd.id)) {
                          return null;
                        }
                        const p = treePos[nd.id];
                        const isActive =
                          (mode === 'build' && bStep?.activeNodeId === nd.id) ||
                          (mode === 'query' && qStep?.activeNodeId === nd.id);
                        const isInspected = inspectedNodeId === nd.id;

                        let fill = '#ffffff';
                        let stroke = '#94a3b8';
                        let textColor = '#0f172a';

                        if (mode === 'build') {
                          fill = nd.isLeaf
                            ? '#eff6ff'
                            : nd.splitDir === 'vertical'
                              ? '#dbeafe'
                              : '#fee2e2';
                          stroke = nd.isLeaf
                            ? '#2563eb'
                            : nd.splitDir === 'vertical'
                              ? '#1d4ed8'
                              : '#dc2626';
                          textColor = nd.splitDir === 'horizontal' && !nd.isLeaf ? '#991b1b' : '#1e3a8a';
                        } else if (qStep) {
                          const st = qStep.nodeStatus[nd.id];
                          if (st === 'recurse') {
                            fill = '#60a5fa';
                            stroke = '#1d4ed8';
                            textColor = '#ffffff';
                          } else if (st === 'report-subtree') {
                            fill = '#1d4ed8';
                            stroke = '#1e3a8a';
                            textColor = '#ffffff';
                          } else if (st === 'prune') {
                            fill = '#fee2e2';
                            stroke = '#dc2626';
                            textColor = '#991b1b';
                          } else if (st === 'leaf-hit') {
                            fill = '#1e3a8a';
                            stroke = '#172554';
                            textColor = '#ffffff';
                          } else if (st === 'leaf-miss') {
                            fill = '#e2e8f0';
                            stroke = '#64748b';
                            textColor = '#475569';
                          }
                        }

                        return (
                          <g
                            key={`kn-${nd.id}`}
                            className="cursor-pointer"
                            onClick={() => setInspectedNodeId(nd.id)}
                          >
                            {nd.isLeaf ? (
                              <rect
                                x={p.x - 15}
                                y={p.y - 15}
                                width={30}
                                height={30}
                                rx={6}
                                fill={fill}
                                stroke={isActive ? '#dc2626' : isInspected ? '#1d4ed8' : stroke}
                                strokeWidth={isActive || isInspected ? 3 : 1.7}
                              />
                            ) : (
                              <circle
                                cx={p.x}
                                cy={p.y}
                                r={16}
                                fill={fill}
                                stroke={isActive ? '#dc2626' : isInspected ? '#1d4ed8' : stroke}
                                strokeWidth={isActive || isInspected ? 3 : 1.8}
                              />
                            )}
                            <text
                              x={p.x}
                              y={p.y + 5.5}
                              textAnchor="middle"
                              fontSize="15"
                              fontWeight="700"
                              fontFamily="Consolas, 'SimSun', monospace"
                              fill={textColor}
                            >
                              {nd.isLeaf ? nd.label : nd.splitDir === 'vertical' ? '|' : '—'}
                            </text>
                          </g>
                        );
                      })}
                    </svg>
                  </div>
                </div>

                {/* Inspected Node Strip or Live Visit Counter */}
                <div className="rounded-lg border border-[var(--border-soft)] bg-[var(--surface-subtle)] px-3.5 py-2.5 text-xs font-mono text-[var(--ink-secondary)]">
                  {inspectedNodeId !== null && model.nodes[inspectedNodeId] ? (
                    (() => {
                      const nd = model.nodes[inspectedNodeId];
                      return (
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span>
                            节点 <strong>{nd.label}</strong>（{nd.points.length} 点）
                          </span>
                          <span>
                            Region:[{nd.region.x1},{nd.region.x2}]×[{nd.region.y1},{nd.region.y2}] · BBox:[
                            {nd.bbox.x1},{nd.bbox.x2}]×[{nd.bbox.y1},{nd.bbox.y2}]
                          </span>
                        </div>
                      );
                    })()
                  ) : mode === 'query' && qStep ? (
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span>已访问：{qStep.visitedCount} 节点</span>
                      <span>向下递归：{qStep.recurseCount}</span>
                      <span className="text-blue-800 font-semibold">整体输出 #1：{qStep.reportSubtreeCount}</span>
                      <span className="text-red-700 font-semibold">整体排除 #2：{qStep.pruneCount}</span>
                      <span className="text-blue-950 font-semibold">叶子单判 #0：{qStep.leafCheckCount}</span>
                    </div>
                  ) : (
                    <span>点击上方任意树节点，可查看它对应的完整剖分区域与紧致包围盒范围。</span>
                  )}
                </div>
              </div>
            </div>

            {/* Optional Quadtree Comparison Strip in Build Mode */}
            {mode === 'build' && showQuadtree && (
              <div className="rounded-xl border border-blue-200 bg-blue-50/40 p-4 grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
                <div className="md:col-span-5">
                  <svg viewBox="0 0 240 240" className="w-full max-w-[240px] mx-auto bg-white rounded-lg border border-blue-200">
                    {quadSummary.lines.map((ln, idx) => (
                      <line
                        key={idx}
                        x1={16 + (ln.x1 / 100) * 208}
                        y1={224 - (ln.y1 / 100) * 208}
                        x2={16 + (ln.x2 / 100) * 208}
                        y2={224 - (ln.y2 / 100) * 208}
                        stroke="#dc2626"
                        strokeWidth={Math.max(0.9, 2 - ln.depth * 0.3)}
                        opacity={0.72}
                      />
                    ))}
                    {preset.points.map((pt) => (
                      <circle
                        key={`qt-${pt.id}`}
                        cx={16 + (pt.x / 100) * 208}
                        cy={224 - (pt.y / 100) * 208}
                        r="4.6"
                        fill="#1d4ed8"
                        stroke="#ffffff"
                        strokeWidth="1.3"
                      />
                    ))}
                  </svg>
                </div>
                <div className="md:col-span-7 space-y-2 text-sm sm:text-base leading-7 text-[var(--ink-secondary)]">
                  <div className="font-semibold text-blue-950">
                    对比特例：四叉树（Quadtree）几何等分剖分
                  </div>
                  <p className="leading-7">
                    四叉树每次都固定沿矩形几何中点切出四个等大象限，实现简单，但一旦数据点呈局部聚集分布（可切换上方“偏斜聚集示例”观察），就会产生大量空象限并被迫连续细分。
                  </p>
                  <div className="flex flex-wrap gap-3 font-mono text-xs pt-1">
                    <span className="rounded-md bg-white border border-blue-200 px-2.5 py-1 text-blue-900">
                      kd-树深度：{model.maxDepth} · 节点数：{model.nodes.length}
                    </span>
                    <span className="rounded-md bg-white border border-red-200 px-2.5 py-1 text-red-900">
                      四叉树深度：{quadSummary.maxDepth} · 节点数：{quadSummary.totalNodes}（空象限 {quadSummary.emptyLeaves}）
                    </span>
                  </div>
                </div>
              </div>
            )}

            {/* Step Caption */}
            <div className="rounded-xl border border-[var(--border-soft)] bg-white p-4">
              <p className="text-base leading-8 text-[var(--ink-primary)]">{activeCaption}</p>
            </div>
          </div>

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
            title={
              mode === 'build'
                ? '参考代码：buildKdTree（交替中位数剖分 · C++）'
                : '参考代码：kdSearch / kdCheck（含紧致包围盒优化 · C++）'
            }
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
              一、由粗而细的交替中位数剖分
            </h3>
            <p className="leading-8">
              为了在只占用 <MathFormula tex="O(n)" /> 空间的前提下支持二维范围查询，kd-树把一维二叉搜索树的“一分为二”推广到二维平面：偶数层用竖直线按 <MathFormula tex="x" /> 坐标中位数切分，奇数层用水平线按 <MathFormula tex="y" /> 坐标中位数切分，并约定每个子区域均为左闭右开、下闭上开。
            </p>
            <p className="leading-8">
              因为每一步都按点数的中位数均分，无论点集多么偏斜聚集，树高始终严格控制在 <MathFormula tex="O(\log n)" />；且同一层的所有子区域无缝铺满整个平面、彼此互不相交。预处理每一层用线性时间选出中位数并划分，总构造时间为 <MathFormula tex="T(n) = 2T(n/2) + O(n) = O(n\log n)" />。
            </p>
          </div>

          <div className="space-y-3">
            <h3 className="text-lg font-semibold text-[var(--ink-primary)]">
              二、三种递归基与紧致包围盒优化
            </h3>
            <p className="leading-8">
              查询矩形 <MathFormula tex="R" /> 时，算法从根出发逐层试探：如果某个节点对应的区域完全落入 <MathFormula tex="R" /> 内部（<strong>递归基 #1</strong>），就直接把整棵子树打包报告；如果区域与 <MathFormula tex="R" /> 毫无交集（<strong>递归基 #2</strong>），便整棵剪除；只有当区域被 <MathFormula tex="R" /> 的边界切开时才继续向下递归，直至叶节点做单点判别（<strong>递归基 #0</strong>）。
            </p>
            <p className="leading-8">
              在工程上有一个非常实用的改进：每个节点原有的剖分区域往往包含大片不含任何数据点的空白边缘。若为每个节点额外记录其内部实际数据点的<strong>最小紧致包围盒（Bounding Box）</strong>，原本仅仅因为空白边缘碰上 <MathFormula tex="R" /> 而被迫展开的子树会立刻触发递归基 #2 提前剪枝，而原本边缘伸出 <MathFormula tex="R" /> 外、实则内部点全在 <MathFormula tex="R" /> 里的子树也能立刻触发递归基 #1 整批输出，在保持线性空间的同时显著减少实际访问节点数。
            </p>
          </div>
        </div>
      }
      complexityLab={
        <div className="rounded-2xl border border-[var(--border-soft)] bg-white p-6 space-y-6">
          {/* Sub-tabs for Proof Lab */}
          <div className="flex flex-wrap gap-2 border-b border-[var(--border-soft)] pb-3.5">
            <button
              type="button"
              onClick={() => setProofTab('grandparent')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-sm font-medium transition ${
                proofTab === 'grandparent'
                  ? 'bg-[var(--algo-accent)] text-white shadow-xs'
                  : 'bg-[var(--surface-subtle)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
              }`}
            >
              <SlidersHorizontal className="h-4 w-4" />
              证明 1 · “由祖及孙” Q(n) = 2Q(n/4) + O(1) 交互沙盒
            </button>
            <button
              type="button"
              onClick={() => setProofTab('grid-dim')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-sm font-medium transition ${
                proofTab === 'grid-dim'
                  ? 'bg-[var(--algo-accent)] text-white shadow-xs'
                  : 'bg-[var(--surface-subtle)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
              }`}
            >
              <TrendingUp className="h-4 w-4" />
              证明 2 · 最坏情况 √n×√n 网格与 d 维退化曲线
            </button>
          </div>

          {/* PROOF LAB 1: Grandparent-to-Grandchildren Interactive Sandbox */}
          {proofTab === 'grandparent' && (
            <div className="space-y-5">
              <p className="text-sm sm:text-base leading-8 text-[var(--ink-secondary)]">
                查询耗时由与矩形 <MathFormula tex="R" /> 四条边相交（从而不得不向下递归）的节点总数决定。放大到单条无限长水平直线 <MathFormula tex="L" /> 来分析递归次数上界 <MathFormula tex="Q(n)" />：拖动下方滑块上下移动红色水平边界线 <MathFormula tex="L" />，甚至随意错开左、右孩子的水平分割线高度，观察为什么<strong>“由父及子”行不通，必须“由祖及孙”跨两层分析</strong>。
              </p>

              {/* Controls */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 rounded-xl border border-[var(--border-soft)] bg-[var(--surface-subtle)] p-4 text-sm">
                <label className="space-y-1">
                  <div className="flex justify-between font-medium text-red-800">
                    <span>拖动水平查询直线 L 高度</span>
                    <span className="font-mono font-bold">y = {lineY}</span>
                  </div>
                  <input
                    type="range"
                    min={6}
                    max={94}
                    value={lineY}
                    onChange={(e) => setLineY(Number(e.target.value))}
                    className="w-full h-2 accent-red-600 cursor-pointer"
                  />
                </label>
                <label className="space-y-1">
                  <div className="flex justify-between text-[var(--ink-secondary)]">
                    <span>左孩子的水平切线</span>
                    <span className="font-mono">yL = {leftCutY}</span>
                  </div>
                  <input
                    type="range"
                    min={24}
                    max={76}
                    value={leftCutY}
                    onChange={(e) => setLeftCutY(Number(e.target.value))}
                    className="w-full h-2 accent-blue-600 cursor-pointer"
                  />
                </label>
                <label className="space-y-1">
                  <div className="flex justify-between text-[var(--ink-secondary)]">
                    <span>右孩子的水平切线</span>
                    <span className="font-mono">yR = {rightCutY}</span>
                  </div>
                  <input
                    type="range"
                    min={24}
                    max={76}
                    value={rightCutY}
                    onChange={(e) => setRightCutY(Number(e.target.value))}
                    className="w-full h-2 accent-blue-600 cursor-pointer"
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
                {/* Interactive 2-level Split SVG (580 x 345) */}
                <div className="lg:col-span-7 rounded-xl border border-[var(--border-soft)] bg-[#f5f8fc] p-4 overflow-x-auto">
                  <svg viewBox="0 0 580 345" className="w-full min-w-[500px] h-[335px]">
                    <defs>
                      <pattern
                        id="kd-hatch"
                        width="8"
                        height="8"
                        patternTransform="rotate(45 0 0)"
                        patternUnits="userSpaceOnUse"
                      >
                        <line x1="0" y1="0" x2="0" y2="8" stroke="#94a3b8" strokeWidth="2" />
                      </pattern>
                      <marker
                        id="line-l-arrow"
                        viewBox="0 0 10 10"
                        refX="6"
                        refY="5"
                        markerWidth="6.5"
                        markerHeight="6.5"
                        orient="auto-start-reverse"
                      >
                        <path d="M 0 1.5 L 10 5 L 0 8.5 z" fill="#dc2626" />
                      </marker>
                    </defs>

                    {(() => {
                      const gx = 68;
                      const gy = 38;
                      const gw = 444;
                      const gh = 266;
                      const midX = gx + gw * 0.46;
                      const sy = (val: number) => gy + gh - (val / 100) * gh;
                      const ly = sy(leftCutY);
                      const ry = sy(rightCutY);
                      const qy = sy(lineY);
                      const pillY = lineY > 82 ? qy + 8 : qy - 30;
                      const pillTextY = lineY > 82 ? qy + 25 : qy - 13;

                      const quads = [
                        {
                          key: 'LL',
                          title: '左上孙子 (n/4)',
                          x: gx,
                          y: gy,
                          w: midX - gx,
                          h: ly - gy,
                          hit: grandProof.hitLeftTop,
                        },
                        {
                          key: 'LD',
                          title: '左下孙子 (n/4)',
                          x: gx,
                          y: ly,
                          w: midX - gx,
                          h: gy + gh - ly,
                          hit: grandProof.hitLeftBottom,
                        },
                        {
                          key: 'RL',
                          title: '右上孙子 (n/4)',
                          x: midX,
                          y: gy,
                          w: gx + gw - midX,
                          h: ry - gy,
                          hit: grandProof.hitRightTop,
                        },
                        {
                          key: 'RD',
                          title: '右下孙子 (n/4)',
                          x: midX,
                          y: ry,
                          w: gx + gw - midX,
                          h: gy + gh - ry,
                          hit: grandProof.hitRightBottom,
                        },
                      ];

                      return (
                        <>
                          {quads.map((q) => (
                            <g key={q.key}>
                              <rect
                                x={q.x}
                                y={q.y}
                                width={q.w}
                                height={q.h}
                                fill={q.hit ? '#2563eb' : 'url(#kd-hatch)'}
                                fillOpacity={q.hit ? 0.2 : 0.3}
                                stroke={q.hit ? '#1d4ed8' : '#cbd5e1'}
                                strokeWidth={q.hit ? 2.2 : 1.3}
                              />
                              <text
                                x={q.x + q.w / 2}
                                y={q.y + q.h / 2 - 4}
                                textAnchor="middle"
                                fontSize="15"
                                fontWeight="700"
                                fontFamily="Consolas, 'SimSun', monospace"
                                fill={q.hit ? '#1e3a8a' : '#475569'}
                              >
                                {q.title}
                              </text>
                              <text
                                x={q.x + q.w / 2}
                                y={q.y + q.h / 2 + 18}
                                textAnchor="middle"
                                fontSize="14"
                                fontWeight="600"
                                fontFamily="Consolas, 'SimSun', monospace"
                                fill={q.hit ? '#1d4ed8' : '#64748b'}
                              >
                                {q.hit ? '与 L 相交（递归）' : '无交（免递归）'}
                              </text>
                            </g>
                          ))}

                          {/* Grandparent vertical split */}
                          <line
                            x1={midX}
                            y1={gy - 6}
                            x2={midX}
                            y2={gy + gh + 6}
                            stroke="#1d4ed8"
                            strokeWidth="3.2"
                          />
                          <text
                            x={midX}
                            y={gy - 14}
                            textAnchor="middle"
                            fontSize="14.5"
                            fontWeight="700"
                            fontFamily="Consolas, 'SimSun', monospace"
                            fill="#1d4ed8"
                          >
                            第 1 刀：祖父垂直切分（左右各 n/2）
                          </text>

                          {/* Children horizontal splits */}
                          <line x1={gx} y1={ly} x2={midX} y2={ly} stroke="#1e40af" strokeWidth="2.8" />
                          <line x1={midX} y1={ry} x2={gx + gw} y2={ry} stroke="#1e40af" strokeWidth="2.8" />

                          {/* Outer frame */}
                          <rect
                            x={gx}
                            y={gy}
                            width={gw}
                            height={gh}
                            fill="none"
                            stroke="#334866"
                            strokeWidth="2"
                          />

                          {/* Query Horizontal Line L */}
                          <line
                            x1={22}
                            y1={qy}
                            x2={558}
                            y2={qy}
                            stroke="#dc2626"
                            strokeWidth="3.4"
                            markerStart="url(#line-l-arrow)"
                            markerEnd="url(#line-l-arrow)"
                          />
                          <rect x={16} y={pillY} width={76} height={24} rx={6} fill="#dc2626" />
                          <text
                            x={54}
                            y={pillTextY}
                            textAnchor="middle"
                            fontSize="14"
                            fontWeight="700"
                            fontFamily="Consolas, 'SimSun', monospace"
                            fill="#ffffff"
                          >
                            直线 L
                          </text>

                          <text x={gx + (midX - gx) / 2} y={330} textAnchor="middle" fontSize="14" fontFamily="Consolas, 'SimSun', monospace" fill="#334866">
                            左孩子（含上下 2 孙子）
                          </text>
                          <text x={midX + (gx + gw - midX) / 2} y={330} textAnchor="middle" fontSize="14" fontFamily="Consolas, 'SimSun', monospace" fill="#334866">
                            右孩子（含上下 2 孙子）
                          </text>
                        </>
                      );
                    })()}
                  </svg>
                </div>

                {/* Live Derivation Panel */}
                <div className="lg:col-span-5 space-y-3.5 text-sm sm:text-base leading-7">
                  <div className="rounded-xl border border-red-200 bg-red-50/55 p-4 space-y-1.5">
                    <div className="font-semibold text-red-950">
                      若只看一层（由父及子）：结论太松
                    </div>
                    <p className="text-[var(--ink-secondary)] leading-7">
                      水平线 <MathFormula tex="L" /> 横穿了祖父的垂直切线，因此同时与左、右 <strong>2 个孩子</strong>相交，只能写出 <MathFormula tex="Q(n) = 2Q(n/2) + O(1) = O(n)" />，无法区分于蛮力扫描。
                    </p>
                  </div>

                  <div className="rounded-xl border border-blue-200 bg-blue-50/55 p-4 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-blue-950">
                        跨看两层（由祖及孙）：恒至多 2 个孙子
                      </span>
                      <span className="rounded-full bg-blue-700 text-white px-2.5 py-0.5 font-mono text-xs font-bold">
                        当前相交 {grandProof.hitCount} / 4
                      </span>
                    </div>
                    <p className="text-[var(--ink-secondary)] leading-7">
                      下一层两个孩子都沿<strong>水平方向</strong>切分。无论直线 <MathFormula tex="L" /> 移到任何高度，它在左侧至多命中上下两孙子之一，在右侧也至多命中上下两孙子之一，合计<strong>至多 2 个</strong>（各含 <MathFormula tex="n/4" /> 点）：
                    </p>
                    <MathFormula
                      display
                      tex="Q(n) = 2\,Q(n/4) + O(1) = O\!\left(2^{\log_4 n}\right) = O(\sqrt{n})"
                    />
                    <p className="text-[var(--ink-primary)] font-medium leading-7 pt-1 border-t border-blue-200/80">
                      由于查询矩形 <MathFormula tex="R" /> 共有 4 条边界线段，每条边最多穿过 <MathFormula tex="Q(n)" /> 个区域，因此整体递归访问量不超过 <MathFormula tex="4 \cdot Q(n) = O(\sqrt{n})" />。
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* PROOF LAB 2: Worst-Case sqrt(n) x sqrt(n) Grid + d-Dim Curve */}
          {proofTab === 'grid-dim' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              {/* Left: sqrt(n) x sqrt(n) Grid Counter */}
              <div className="lg:col-span-6 rounded-xl border border-[var(--border-soft)] bg-[#f5f8fc] p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-sm sm:text-base font-semibold text-[var(--ink-primary)]">
                    最坏情况 <MathFormula tex="\sqrt{n} \times \sqrt{n}" /> 网格计数器
                  </span>
                  <div className="flex gap-1.5">
                    {[4, 6, 8, 10].map((k) => (
                      <button
                        key={k}
                        type="button"
                        onClick={() => {
                          setGridK(k);
                          setGridInset(Math.min(gridInset, Math.max(0, Math.floor((k - 2) / 2))));
                        }}
                        className={`rounded-md border px-2.5 py-1 font-mono text-xs font-semibold ${
                          gridK === k
                            ? 'border-blue-600 bg-blue-600 text-white'
                            : 'border-[var(--border-soft)] bg-white text-[var(--ink-secondary)]'
                        }`}
                      >
                        {k}×{k}
                      </button>
                    ))}
                  </div>
                </div>

                <label className="flex items-center gap-3 text-xs text-[var(--ink-secondary)]">
                  <span>调整查询框边距：</span>
                  <input
                    type="range"
                    min={0}
                    max={Math.max(0, Math.floor((gridK - 2) / 2))}
                    value={gridStats.clampedInset}
                    onChange={(e) => setGridInset(Number(e.target.value))}
                    className="flex-1 h-1.5 accent-[var(--algo-accent)] cursor-pointer"
                  />
                  <span className="font-mono">总格数 n = {gridStats.totalCells}</span>
                </label>

                <div className="max-w-[260px] mx-auto">
                  <svg viewBox="0 0 240 240" className="w-full aspect-square">
                    {(() => {
                      const cell = 220 / gridK;
                      const pad = 10;
                      const lo = gridStats.clampedInset;
                      const hi = gridK - 1 - gridStats.clampedInset;
                      const cells = [];
                      for (let r = 0; r < gridK; r++) {
                        for (let c = 0; c < gridK; c++) {
                          const insideBox = r >= lo && r <= hi && c >= lo && c <= hi;
                          const strictlyInside = r > lo && r < hi && c > lo && c < hi;
                          const fill = strictlyInside
                            ? '#1d4ed8'
                            : insideBox
                              ? '#ef4444'
                              : '#e2e8f0';
                          cells.push(
                            <rect
                              key={`${r}-${c}`}
                              x={pad + c * cell}
                              y={pad + r * cell}
                              width={cell - 1.5}
                              height={cell - 1.5}
                              fill={fill}
                              rx={2}
                            />,
                          );
                        }
                      }
                      const rectX = pad + (lo + 0.45) * cell;
                      const rectW = Math.max(0, (hi - lo + 0.1) * cell);
                      return (
                        <>
                          {cells}
                          <rect
                            x={rectX}
                            y={rectX}
                            width={rectW}
                            height={rectW}
                            fill="none"
                            stroke="#ffffff"
                            strokeWidth="2.8"
                            strokeDasharray="5 3"
                          />
                        </>
                      );
                    })()}
                  </svg>
                </div>

                <div className="grid grid-cols-3 gap-2 text-center font-mono text-xs">
                  <div className="rounded-lg bg-red-50 border border-red-200 p-2">
                    <div className="text-red-800">边界穿过（递归）</div>
                    <div className="text-base font-bold text-red-900">{gridStats.boundaryCount}</div>
                  </div>
                  <div className="rounded-lg bg-blue-100 border border-blue-300 p-2">
                    <div className="text-blue-900">内部打包 (#1)</div>
                    <div className="text-base font-bold text-blue-950">{gridStats.interiorCount}</div>
                  </div>
                  <div className="rounded-lg bg-slate-200 border border-slate-300 p-2">
                    <div className="text-slate-700">外部排除 (#2)</div>
                    <div className="text-base font-bold text-slate-900">{gridStats.exteriorCount}</div>
                  </div>
                </div>
                <p className="text-sm leading-7 text-[var(--ink-secondary)]">
                  即使把内部整块打包输出，查询框四条边依然会切过 <MathFormula tex="\Theta(\sqrt{n})" /> 个边缘单元格，这说明 <MathFormula tex="O(\sqrt{n})" /> 上界在二维情形下是紧的。
                </p>
              </div>

              {/* Right: d-Dimensional n^(1 - 1/d) Degradation Curves (440 x 255, right pad 64) */}
              <div className="lg:col-span-6 rounded-xl border border-[var(--border-soft)] bg-[#f5f8fc] p-5 space-y-4">
                <div className="text-sm sm:text-base font-semibold text-[var(--ink-primary)]">
                  高维退化曲线：<MathFormula tex="O(n^{1 - 1/d})" />（<MathFormula tex="d = 2, 3, 4" /> 对比线性扫描）
                </div>

                <div className="rounded-lg border border-[var(--border-soft)] bg-white p-3 space-y-2">
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-mono font-semibold">
                    <span className="text-slate-500">--- 线性 O(n)</span>
                    <span className="text-red-700">━━ d=4: n^(3/4)</span>
                    <span className="text-red-500">━━ d=3: n^(2/3)</span>
                    <span className="text-blue-700">━━ d=2: n^(1/2)</span>
                  </div>
                  <svg viewBox="0 0 440 255" className="w-full h-[245px]">
                    {/* Axes (left pad 54, right pad 64 => plotX [54..376]) */}
                    <line x1={54} y1={212} x2={384} y2={212} stroke="#64748b" strokeWidth="1.6" />
                    <line x1={54} y1={22} x2={54} y2={212} stroke="#64748b" strokeWidth="1.6" />

                    {[
                      { d: 99, label: 'n', color: '#64748b', dash: '5 4', exp: 1 },
                      { d: 4, label: 'd=4', color: '#b91c1c', dash: undefined, exp: 0.75 },
                      { d: 3, label: 'd=3', color: '#ef4444', dash: undefined, exp: 2 / 3 },
                      { d: 2, label: 'd=2', color: '#1d4ed8', dash: undefined, exp: 0.5 },
                    ].map((curve) => {
                      const pts = Array.from({ length: 41 }, (_, i) => {
                        const t = i / 40;
                        const nVal = 1 + t * 99;
                        const yRatio = Math.pow(nVal, curve.exp) / 100;
                        const sx = 54 + t * 322;
                        const sy = 212 - yRatio * 182;
                        return `${i === 0 ? 'M' : 'L'} ${sx.toFixed(1)} ${sy.toFixed(1)}`;
                      }).join(' ');
                      const endY = 212 - (Math.pow(100, curve.exp) / 100) * 182;
                      return (
                        <g key={curve.label}>
                          <path
                            d={pts}
                            fill="none"
                            stroke={curve.color}
                            strokeWidth={curve.d === 99 ? 2 : 2.8}
                            strokeDasharray={curve.dash}
                          />
                          <text
                            x={384}
                            y={endY + 5}
                            fontSize="14"
                            fontWeight="700"
                            fontFamily="Consolas, 'SimSun', monospace"
                            fill={curve.color}
                          >
                            {curve.label}
                          </text>
                        </g>
                      );
                    })}

                    <text x={46} y={32} textAnchor="end" fontSize="14" fontFamily="Consolas, 'SimSun', monospace" fill="#475569">100</text>
                    <text x={46} y={122} textAnchor="end" fontSize="14" fontFamily="Consolas, 'SimSun', monospace" fill="#475569">50</text>
                    <text x={46} y={216} textAnchor="end" fontSize="14" fontFamily="Consolas, 'SimSun', monospace" fill="#475569">0</text>
                    <text x={215} y={240} textAnchor="middle" fontSize="14" fontFamily="Consolas, 'SimSun', monospace" fill="#334866">
                      数据规模 n（1 → 100）
                    </text>
                  </svg>
                </div>

                <div className="overflow-x-auto rounded-lg border border-[var(--border-soft)] bg-white">
                  <table className="w-full text-sm leading-7 border-collapse">
                    <thead className="bg-[var(--surface-subtle)] text-left text-xs text-[var(--ink-muted)]">
                      <tr>
                        <th className="px-3 py-1.5">维度 d</th>
                        <th className="px-3 py-1.5">递推式</th>
                        <th className="px-3 py-1.5">查询复杂度</th>
                        <th className="px-3 py-1.5 text-right">n = 10⁶ 时估算</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border-soft)] font-mono text-xs text-[var(--ink-secondary)]">
                      <tr>
                        <td className="px-3 py-1.5 font-bold text-blue-800">d = 2</td>
                        <td className="px-3 py-1.5">2·Q(n/4) + O(1)</td>
                        <td className="px-3 py-1.5">O(n¹/²)</td>
                        <td className="px-3 py-1.5 text-right font-semibold">1,000</td>
                      </tr>
                      <tr>
                        <td className="px-3 py-1.5 font-bold text-red-700">d = 3</td>
                        <td className="px-3 py-1.5">4·Q(n/8) + O(1)</td>
                        <td className="px-3 py-1.5">O(n²/³)</td>
                        <td className="px-3 py-1.5 text-right font-semibold">10,000</td>
                      </tr>
                      <tr>
                        <td className="px-3 py-1.5 font-bold text-red-800">d = 4</td>
                        <td className="px-3 py-1.5">8·Q(n/16) + O(1)</td>
                        <td className="px-3 py-1.5">O(n³/⁴)</td>
                        <td className="px-3 py-1.5 text-right font-semibold">31,623</td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                <p className="text-sm leading-7 text-[var(--ink-secondary)]">
                  在 <MathFormula tex="d" /> 维空间中，连续沿 <MathFormula tex="d" /> 个坐标轴各切一刀得到 <MathFormula tex="2^d" /> 个子区域，一条超平面边界至多穿透其中 <MathFormula tex="2^{d-1}" /> 个，故递推式为 <MathFormula tex="Q(n) = 2^{d-1} Q(n/2^d) + O(1) = O(n^{1 - 1/d})" />。随着维度升高，线性空间优势虽仍在，但剪枝效率会迅速逼近全表扫描。
                </p>
              </div>
            </div>
          )}
        </div>
      }
    />
  );
}
