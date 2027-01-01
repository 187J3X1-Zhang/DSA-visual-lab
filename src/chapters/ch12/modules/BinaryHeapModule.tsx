import { useMemo, useState } from 'react';
import { Shuffle, Layers, ArrowUpDown, Scale } from 'lucide-react';
import { AlgorithmPageShell } from '../../../components/common/AlgorithmPageShell';
import { PlaybackBar } from '../../../components/common/PlaybackBar';
import { CodePanel } from '../../../components/common/CodePanel';
import { MathFormula } from '../../../components/common/MathFormula';
import { PointerArrow } from '../../../components/common/PointerArrow';
import {
  DEFAULT_DELMAX_HEAP,
  DEFAULT_INSERT_HEAP,
  DEL_MAX_CODE,
  FLOYD_HEAPIFY_CODE,
  HEAPIFY_PRESETS,
  HEAPSORT_CODE,
  LC,
  NAIVE_HEAPIFY_CODE,
  PARENT,
  RC,
  SIFT_UP_CODE,
  computeHeapifyStats,
  generateDelMaxTrace,
  generateHeapSortTrace,
  generateHeapifyTrace,
  generateInsertTrace,
  type BinaryHeapMode,
  type HeapifyStrategy,
} from '../algorithms/binaryHeapTrace';

interface TreePos {
  x: number;
  y: number;
  depth: number;
}

const TREE_W = 960;
const TREE_H = 385;
const LEVEL_Y = [54, 146, 238, 330];

function getNodePos(idx: number): TreePos {
  const depth = Math.floor(Math.log2(idx + 1));
  const levelStart = (1 << depth) - 1;
  const posInLevel = idx - levelStart;
  const slots = 1 << depth;
  const x = 40 + ((posInLevel + 0.5) / slots) * (TREE_W - 80);
  const y = LEVEL_Y[Math.min(depth, LEVEL_Y.length - 1)];
  return { x, y, depth };
}

function buildCurvedArrowPath(from: TreePos, to: TreePos): { d: string; midX: number; midY: number } {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const dist = Math.hypot(dx, dy) || 1;
  const ux = dx / dist;
  const uy = dy / dist;
  const rOffset = 29;
  const sx = from.x + ux * rOffset;
  const sy = from.y + uy * rOffset;
  const ex = to.x - ux * (rOffset + 3);
  const ey = to.y - uy * (rOffset + 3);
  // Perpendicular normal bent slightly outward
  const nx = -uy;
  const ny = ux;
  const bend = dist > 200 ? 38 : 28;
  const cx = (sx + ex) / 2 + nx * bend;
  const cy = (sy + ey) / 2 + ny * bend;
  const midX = 0.25 * sx + 0.5 * cx + 0.25 * ex;
  const midY = 0.25 * sy + 0.5 * cy + 0.25 * ey;
  return {
    d: `M ${sx.toFixed(1)} ${sy.toFixed(1)} Q ${cx.toFixed(1)} ${cy.toFixed(1)} ${ex.toFixed(1)} ${ey.toFixed(1)}`,
    midX,
    midY,
  };
}

const ARROW_STROKE = {
  amber: '#dc2626',
  teal: '#1d4ed8',
  rose: '#b91c1c',
  blue: '#2563eb',
};

const INSERT_VALUE_PRESETS = [
  { label: '95（登顶）', value: 95 },
  { label: '80（爬两层）', value: 80 },
  { label: '62（爬一层）', value: 62 },
  { label: '25（不移动）', value: 25 },
];

export function BinaryHeapModule() {
  const [mode, setMode] = useState<BinaryHeapMode>('heapify-compare');
  const [insertVal, setInsertVal] = useState<number>(80);
  const [delMaxHeap, setDelMaxHeap] = useState<number[]>(DEFAULT_DELMAX_HEAP);
  const [heapifyInput, setHeapifyInput] = useState<number[]>(HEAPIFY_PRESETS[0].values);
  const [heapifyStrategy, setHeapifyStrategy] = useState<HeapifyStrategy>('floyd');
  const [sortInput, setSortInput] = useState<number[]>(HEAPIFY_PRESETS[0].values);
  const [manualInspect, setManualInspect] = useState<number | null>(null);

  const [stepIndex, setStepIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [speedMs, setSpeedMs] = useState(900);

  // Proof Lab state
  const [proofH, setProofH] = useState<number>(4);
  const [proofView, setProofView] = useState<'floyd' | 'naive'>('floyd');

  const trace = useMemo(() => {
    switch (mode) {
      case 'insert':
        return generateInsertTrace(DEFAULT_INSERT_HEAP, insertVal);
      case 'delMax':
        return generateDelMaxTrace(delMaxHeap);
      case 'heapify-compare':
        return generateHeapifyTrace(heapifyInput, heapifyStrategy);
      case 'heapSort':
        return generateHeapSortTrace(sortInput);
    }
  }, [mode, insertVal, delMaxHeap, heapifyInput, heapifyStrategy, sortInput]);

  const compareStats = useMemo(() => computeHeapifyStats(heapifyInput), [heapifyInput]);

  const safeIdx = Math.min(stepIndex, Math.max(0, trace.length - 1));
  const step = trace[safeIdx];

  const inspectedIdx = useMemo(() => {
    if (!step) return null;
    if (manualInspect !== null && manualInspect < step.array.length) return manualInspect;
    return step.focusIndex;
  }, [manualInspect, step]);

  const codeInfo = useMemo(() => {
    switch (mode) {
      case 'insert':
        return { title: '参考代码：insert 与 siftUp（C++）', lines: SIFT_UP_CODE };
      case 'delMax':
        return { title: '参考代码：delMax 与 siftDown（C++）', lines: DEL_MAX_CODE };
      case 'heapify-compare':
        return heapifyStrategy === 'floyd'
          ? { title: '参考代码：Floyd 自底向上建堆（C++）', lines: FLOYD_HEAPIFY_CODE }
          : { title: '参考代码：朴素自顶向下建堆（C++）', lines: NAIVE_HEAPIFY_CODE };
      case 'heapSort':
        return { title: '参考代码：就地堆排序 heapSort（C++）', lines: HEAPSORT_CODE };
    }
  }, [mode, heapifyStrategy]);

  // Proof lab per-level calculations for full binary tree of height proofH (n = 2^(h+1) - 1)
  const proofData = useMemo(() => {
    const n = (1 << (proofH + 1)) - 1;
    const rows = Array.from({ length: proofH + 1 }, (_, d) => {
      const count = 1 << d;
      const height = proofH - d;
      const floydWork = count * height;
      const naiveWork = count * d;
      return { depth: d, count, height, floydWork, naiveWork };
    });
    const floydTotal = rows.reduce((acc, r) => acc + r.floydWork, 0);
    const naiveTotal = rows.reduce((acc, r) => acc + r.naiveWork, 0);
    const maxRowWork = Math.max(
      1,
      ...rows.map((r) => (proofView === 'floyd' ? r.floydWork : r.naiveWork)),
    );
    return { n, rows, floydTotal, naiveTotal, maxRowWork };
  }, [proofH, proofView]);

  const switchMode = (nextMode: BinaryHeapMode) => {
    setIsPlaying(false);
    setMode(nextMode);
    setManualInspect(null);
    setStepIndex(0);
  };

  const renderIndexRelations = () => {
    if (!step || inspectedIdx === null) {
      return (
        <div className="rounded-xl border border-[var(--border-soft)] bg-white px-4 py-3 text-sm text-[var(--ink-muted)]">
          点击树中任意节点或数组单元格，即可同步查看父子节点下标换算关系。
        </div>
      );
    }
    const p = inspectedIdx > 0 ? PARENT(inspectedIdx) : null;
    const l = LC(inspectedIdx) < step.heapSize ? LC(inspectedIdx) : null;
    const r = RC(inspectedIdx) < step.heapSize ? RC(inspectedIdx) : null;

    return (
      <div className="rounded-xl border border-[var(--border-soft)] bg-white px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-sm">
        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center rounded-lg bg-blue-50 border border-blue-200 px-2.5 py-1 font-mono font-semibold text-blue-900">
            焦点 i = {inspectedIdx}（值 {step.holeIndex === inspectedIdx ? '空位' : step.array[inspectedIdx]}）
          </span>
          <span className="text-[var(--ink-secondary)]">
            <MathFormula tex="\text{PARENT}(i)=\lfloor(i-1)/2\rfloor" />
            <span className="ml-1.5 font-mono font-semibold text-[var(--ink-primary)]">
              = {p !== null ? `${p}（值 ${step.array[p]}）` : '无（根节点）'}
            </span>
          </span>
          <span className="text-[var(--ink-secondary)]">
            <MathFormula tex="\text{LC}(i)=2i+1" />
            <span className="ml-1.5 font-mono font-semibold text-[var(--ink-primary)]">
              = {l !== null ? `${l}（值 ${step.array[l]}）` : '越界'}
            </span>
          </span>
          <span className="text-[var(--ink-secondary)]">
            <MathFormula tex="\text{RC}(i)=2i+2" />
            <span className="ml-1.5 font-mono font-semibold text-[var(--ink-primary)]">
              = {r !== null ? `${r}（值 ${step.array[r]}）` : '越界'}
            </span>
          </span>
        </div>
        {manualInspect !== null && (
          <button
            type="button"
            onClick={() => setManualInspect(null)}
            className="text-xs font-medium text-blue-700 hover:underline"
          >
            恢复跟随当前步骤
          </button>
        )}
      </div>
    );
  };

  return (
    <AlgorithmPageShell
      sectionCode="12-A · B1–B5"
      title="完全二叉堆、Floyd 建堆与就地堆排序"
      subtitle="Complete Binary Heap · 向量映射 · 上滤与下滤 · 自底向上建堆与堆排序"
      coreIdea="优先级队列只关心当前最大元素，不需要维护所有元素之间的全序关系。完全二叉堆在逻辑上是一棵完全二叉树、在物理上直接紧凑存放在连续向量中，通过简单的算术下标即可在父子节点间跳转；插入靠沿父链上滤、删除靠末位补顶后下滤，而批量建堆只要改为自底向上逐个下滤（Floyd 算法），时间复杂度便能从 O(n log n) 降至线性 O(n)。"
      complexityMetrics={[
        { label: '读取极值 getMax', formula: 'O(1)', note: '全局最大值恒位于向量首项 A[0]', tone: 'good' },
        { label: '插入与删除', formula: 'O(\\log n)', note: '上滤每层 1 次比较，下滤每层至多 2 次比较', tone: 'good' },
        { label: 'Floyd 批量建堆', formula: 'O(n)', note: '自底向上按节点高度求和，远优于朴素 O(n log n)', tone: 'good' },
        { label: '就地堆排序', formula: 'O(n\\log n)', note: 'O(1) 额外空间，最坏时间依然稳定为 O(n log n)', tone: 'neutral' },
      ]}
      visualization={
        <div className="space-y-5">
          {/* Mode selector */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex flex-wrap rounded-xl border border-[var(--border-soft)] bg-[var(--surface-subtle)] p-1 gap-1">
              {(
                [
                  { id: 'insert', label: '1. insert(e) 上滤' },
                  { id: 'delMax', label: '2. delMax() 下滤' },
                  { id: 'heapify-compare', label: '3. 建堆对比（Floyd vs 朴素）' },
                  { id: 'heapSort', label: '4. 就地堆排序 heapSort' },
                ] as { id: BinaryHeapMode; label: string }[]
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => switchMode(m.id)}
                  className={`rounded-lg px-3.5 py-2 text-sm font-medium transition ${
                    mode === m.id
                      ? 'bg-white text-[var(--algo-accent)] shadow-xs font-semibold'
                      : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          {/* Mode-specific controls */}
          {mode === 'insert' && (
            <div className="flex flex-wrap items-center gap-3 rounded-xl border border-[var(--border-soft)] bg-[var(--surface-subtle)] px-4 py-3 text-sm">
              <span className="font-semibold text-[var(--ink-primary)]">待插入元素 e：</span>
              <div className="flex flex-wrap items-center gap-1.5">
                {INSERT_VALUE_PRESETS.map((p) => (
                  <button
                    key={p.value}
                    type="button"
                    onClick={() => {
                      setIsPlaying(false);
                      setInsertVal(p.value);
                      setStepIndex(0);
                    }}
                    className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition ${
                      insertVal === p.value
                        ? 'bg-blue-600 text-white border-blue-600'
                        : 'bg-white text-[var(--ink-secondary)] border-[var(--border-soft)] hover:border-blue-400'
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-2 ml-auto">
                <input
                  type="range"
                  min={5}
                  max={99}
                  value={insertVal}
                  onChange={(e) => {
                    setIsPlaying(false);
                    setInsertVal(Number(e.target.value));
                    setStepIndex(0);
                  }}
                  className="w-28 h-2 accent-blue-600 cursor-pointer"
                  aria-label="自定义插入数值"
                />
                <span className="rounded-md bg-white border border-blue-200 px-2.5 py-0.5 font-mono font-bold text-blue-800">
                  e = {insertVal}
                </span>
              </div>
            </div>
          )}

          {mode === 'delMax' && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border-soft)] bg-[var(--surface-subtle)] px-4 py-3 text-sm">
              <span className="text-[var(--ink-secondary)]">
                观察堆顶最大元摘除、末节点补顶以及逐层挑选较大孩子上移的过程（挖空位暂存备份 e，每层至多 2 次比较与 1 次移动）。
              </span>
              <button
                type="button"
                onClick={() => {
                  setIsPlaying(false);
                  const raw = Array.from({ length: 11 }, () => Math.floor(Math.random() * 88) + 10);
                  const built = computeHeapifyStats(raw).floyd.finalArray;
                  setDelMaxHeap(built);
                  setStepIndex(0);
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-soft)] bg-white px-3 py-1.5 text-sm text-[var(--ink-secondary)] hover:border-blue-400 transition"
              >
                <Shuffle className="h-4 w-4" />
                生成新大顶堆
              </button>
            </div>
          )}

          {mode === 'heapify-compare' && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border-soft)] bg-[var(--surface-subtle)] px-4 py-3 text-sm">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold text-[var(--ink-primary)]">输入序列：</span>
                  {HEAPIFY_PRESETS.map((p) => {
                    const active = heapifyInput.join(',') === p.values.join(',');
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => {
                          setIsPlaying(false);
                          setHeapifyInput(p.values);
                          setStepIndex(0);
                        }}
                        className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition ${
                          active
                            ? 'bg-blue-600 text-white border-blue-600'
                            : 'bg-white text-[var(--ink-secondary)] border-[var(--border-soft)] hover:border-blue-400'
                        }`}
                      >
                        {p.label}
                      </button>
                    );
                  })}
                  <button
                    type="button"
                    onClick={() => {
                      setIsPlaying(false);
                      const next = Array.from({ length: 11 }, () => Math.floor(Math.random() * 45) + 3);
                      setHeapifyInput(next);
                      setStepIndex(0);
                    }}
                    className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-soft)] bg-white px-2.5 py-1 text-xs text-[var(--ink-secondary)] hover:border-blue-400 transition"
                  >
                    <Shuffle className="h-3.5 w-3.5" />
                    随机 11 元素
                  </button>
                </div>

                <div className="inline-flex rounded-lg border border-[var(--border-soft)] bg-white p-0.5">
                  <button
                    type="button"
                    onClick={() => {
                      setIsPlaying(false);
                      setHeapifyStrategy('floyd');
                      setStepIndex(0);
                    }}
                    className={`rounded-md px-3 py-1 text-xs font-semibold transition ${
                      heapifyStrategy === 'floyd'
                        ? 'bg-blue-600 text-white'
                        : 'text-[var(--ink-secondary)]'
                    }`}
                  >
                    演示：Floyd 自底向上
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsPlaying(false);
                      setHeapifyStrategy('naive');
                      setStepIndex(0);
                    }}
                    className={`rounded-md px-3 py-1 text-xs font-semibold transition ${
                      heapifyStrategy === 'naive'
                        ? 'bg-red-600 text-white'
                        : 'text-[var(--ink-secondary)]'
                    }`}
                  >
                    演示：朴素自顶向下
                  </button>
                </div>
              </div>

              {/* Side-by-side live comparison banner on identical input */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                <div
                  className={`rounded-xl border p-3.5 transition ${
                    heapifyStrategy === 'floyd'
                      ? 'border-blue-300 bg-blue-50/60'
                      : 'border-[var(--border-soft)] bg-white'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-blue-900">Floyd 自底向上（按高度下滤）</span>
                    <span className="rounded-full bg-blue-100 px-2 py-0.5 font-mono text-xs font-semibold text-blue-800">
                      O(n)
                    </span>
                  </div>
                  <div className="mt-1.5 flex items-center gap-4 font-mono text-sm text-[var(--ink-primary)]">
                    <span>总比较：<strong>{compareStats.floyd.comparisons}</strong> 次</span>
                    <span>总移动：<strong>{compareStats.floyd.moves}</strong> 次</span>
                  </div>
                </div>
                <div
                  className={`rounded-xl border p-3.5 transition ${
                    heapifyStrategy === 'naive'
                      ? 'border-red-300 bg-red-50/60'
                      : 'border-[var(--border-soft)] bg-white'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-red-900">朴素自顶向下（按深度上滤）</span>
                    <span className="rounded-full bg-red-100 px-2 py-0.5 font-mono text-xs font-semibold text-red-800">
                      最坏 O(n log n)
                    </span>
                  </div>
                  <div className="mt-1.5 flex items-center gap-4 font-mono text-sm text-[var(--ink-primary)]">
                    <span>总比较：<strong>{compareStats.naive.comparisons}</strong> 次</span>
                    <span>总移动：<strong>{compareStats.naive.moves}</strong> 次</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {mode === 'heapSort' && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border-soft)] bg-[var(--surface-subtle)] px-4 py-3 text-sm">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-semibold text-[var(--ink-primary)]">待排序序列：</span>
                {[HEAPIFY_PRESETS[0], HEAPIFY_PRESETS[2]].map((p) => {
                  const active = sortInput.join(',') === p.values.join(',');
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => {
                        setIsPlaying(false);
                        setSortInput(p.values);
                        setStepIndex(0);
                      }}
                      className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition ${
                        active
                          ? 'bg-blue-600 text-white border-blue-600'
                          : 'bg-white text-[var(--ink-secondary)] border-[var(--border-soft)] hover:border-blue-400'
                      }`}
                    >
                      {p.label}
                    </button>
                  );
                })}
              </div>
              <button
                type="button"
                onClick={() => {
                  setIsPlaying(false);
                  const next = Array.from({ length: 10 }, () => Math.floor(Math.random() * 48) + 2);
                  setSortInput(next);
                  setStepIndex(0);
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-soft)] bg-white px-3 py-1.5 text-xs text-[var(--ink-secondary)] hover:border-blue-400 transition"
              >
                <Shuffle className="h-3.5 w-3.5" />
                随机 10 元素
              </button>
            </div>
          )}

          {/* Main Visual Stage */}
          {step && (
            <div className="rounded-2xl border border-[var(--border-soft)] bg-[#f5f8fc] p-4 sm:p-6 space-y-5">
              {/* Top status strip */}
              <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center rounded-full bg-blue-100 border border-blue-200 px-3 py-0.5 font-medium text-blue-900">
                    {step.phaseLabel}
                  </span>
                  {step.backupValue !== null && (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-red-100 border border-red-300 px-3 py-0.5 font-mono font-semibold text-red-950">
                      暂存备份 e = {step.backupValue}（空位在下标 {step.holeIndex}）
                    </span>
                  )}
                  {step.extractedMax !== null && (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-600 border border-blue-700 px-3 py-0.5 font-mono font-semibold text-white">
                      已摘除最大元：{step.extractedMax}
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-4 font-mono text-sm text-[var(--ink-secondary)]">
                  <span>当前累计比较：<strong className="text-[var(--ink-primary)]">{step.comparisons}</strong></span>
                  <span>累计移动：<strong className="text-[var(--ink-primary)]">{step.moves}</strong></span>
                </div>
              </div>

              {/* Complete Binary Tree SVG */}
              <div className="overflow-x-auto rounded-xl border border-[var(--border-soft)] bg-white p-2">
                <svg
                  viewBox={`0 0 ${TREE_W} ${TREE_H}`}
                  className="w-full min-w-[680px] h-auto max-w-[960px] mx-auto block select-none"
                  role="img"
                  aria-label="完全二叉堆逻辑树视图"
                >
                  <defs>
                    {(['amber', 'teal', 'rose', 'blue'] as const).map((tone) => (
                      <marker
                        key={tone}
                        id={`bh-arrow-${tone}`}
                        viewBox="0 0 10 10"
                        refX="8"
                        refY="5"
                        markerWidth="7"
                        markerHeight="7"
                        orient="auto-start-reverse"
                      >
                        <path d="M 1 1.5 L 9 5 L 1 8.5 z" fill={ARROW_STROKE[tone]} />
                      </marker>
                    ))}
                  </defs>

                  {/* Tree edges */}
                  {step.array.map((_, idx) => {
                    if (idx === 0) return null;
                    const pIdx = PARENT(idx);
                    const from = getNodePos(pIdx);
                    const to = getNodePos(idx);
                    const inHeap = idx < step.heapSize;
                    const isRelationEdge =
                      inspectedIdx !== null &&
                      ((pIdx === inspectedIdx && inHeap) || (idx === inspectedIdx && inHeap));

                    return (
                      <line
                        key={`edge-${pIdx}-${idx}`}
                        x1={from.x}
                        y1={from.y}
                        x2={to.x}
                        y2={to.y}
                        stroke={
                          !inHeap
                            ? '#cbd5e1'
                            : isRelationEdge
                              ? '#1d4ed8'
                              : '#b8c8dc'
                        }
                        strokeWidth={isRelationEdge ? 2.8 : 2}
                        strokeDasharray={inHeap ? undefined : '5 4'}
                      />
                    );
                  })}

                  {/* Tree nodes */}
                  {step.array.map((val, idx) => {
                    const pos = getNodePos(idx);
                    const inHeap = idx < step.heapSize;
                    const isHole = step.holeIndex === idx;
                    const isSorted = step.sortedIndices.includes(idx);
                    const isComparing = step.comparingIndices.includes(idx);
                    const isReady = step.heapReadyIndices.includes(idx);
                    const isInspected = inspectedIdx === idx;

                    let fill = '#eff6ff';
                    let stroke = '#2563eb';
                    let textFill = '#1e3a8a';

                    if (isSorted) {
                      fill = '#1d4ed8';
                      stroke = '#1e3a8a';
                      textFill = '#ffffff';
                    } else if (!inHeap) {
                      fill = '#f1f5f9';
                      stroke = '#94a3b8';
                      textFill = '#64748b';
                    } else if (isHole) {
                      fill = '#fef2f2';
                      stroke = '#dc2626';
                      textFill = '#991b1b';
                    } else if (isComparing) {
                      fill = '#fee2e2';
                      stroke = '#b91c1c';
                      textFill = '#991b1b';
                    } else if (mode === 'heapSort') {
                      fill = '#eff6ff';
                      stroke = '#2563eb';
                      textFill = '#1e3a8a';
                    } else if (isReady) {
                      fill = '#dbeafe';
                      stroke = '#1d4ed8';
                      textFill = '#1e3a8a';
                    }

                    // Place index tag in guaranteed edge-free upper-outer quadrant
                    const badgeDx = idx === 0 ? 30 : idx % 2 === 1 ? -30 : 30;
                    const badgeDy = -19;

                    return (
                      <g
                        key={`node-${idx}`}
                        onClick={() => setManualInspect(idx)}
                        className="cursor-pointer"
                      >
                        {isInspected && inHeap && (
                          <circle
                            cx={pos.x}
                            cy={pos.y}
                            r={30}
                            fill="none"
                            stroke="#1d4ed8"
                            strokeWidth={2.2}
                            strokeDasharray="4 3"
                            opacity={0.75}
                          />
                        )}
                        <circle
                          cx={pos.x}
                          cy={pos.y}
                          r={24}
                          fill={fill}
                          stroke={stroke}
                          strokeWidth={isComparing || isHole ? 3 : 2.3}
                          strokeDasharray={isHole ? '6 3' : undefined}
                        />
                        <text
                          x={pos.x}
                          y={pos.y}
                          textAnchor="middle"
                          dominantBaseline="central"
                          fontSize={17}
                          fontWeight={700}
                          fill={textFill}
                          fontFamily="Consolas, 'SimSun', monospace"
                        >
                          {isHole ? '空' : val}
                        </text>

                        {/* Index pill */}
                        <rect
                          x={pos.x + badgeDx - 15}
                          y={pos.y + badgeDy - 11}
                          width={30}
                          height={22}
                          rx={6}
                          fill="#ffffff"
                          stroke={isInspected ? '#1d4ed8' : '#cbd5e1'}
                          strokeWidth={1.3}
                        />
                        <text
                          x={pos.x + badgeDx}
                          y={pos.y + badgeDy}
                          textAnchor="middle"
                          dominantBaseline="central"
                          fontSize={14}
                          fontWeight={600}
                          fill={isInspected ? '#1d4ed8' : '#475569'}
                          fontFamily="Consolas, 'SimSun', monospace"
                        >
                          {idx}
                        </text>
                      </g>
                    );
                  })}

                  {/* Movement arrows */}
                  {step.arrows.map((arrow, aIdx) => {
                    const from = getNodePos(arrow.from);
                    const to = getNodePos(arrow.to);
                    const { d, midX, midY } = buildCurvedArrowPath(from, to);
                    const color = ARROW_STROKE[arrow.tone];
                    const labelWidth = arrow.label ? Math.max(86, arrow.label.length * 14 + 20) : 0;
                    return (
                      <g key={`arrow-${aIdx}`} className="pointer-events-none">
                        <path
                          d={d}
                          fill="none"
                          stroke={color}
                          strokeWidth={2.8}
                          strokeDasharray="6 3"
                          markerEnd={`url(#bh-arrow-${arrow.tone})`}
                        />
                        {arrow.label && (
                          <g>
                            <rect
                              x={midX - labelWidth / 2}
                              y={midY - 13}
                              width={labelWidth}
                              height={26}
                              rx={7}
                              fill="#ffffff"
                              stroke={color}
                              strokeWidth={1.4}
                            />
                            <text
                              x={midX}
                              y={midY}
                              textAnchor="middle"
                              dominantBaseline="central"
                              fontSize={14.5}
                              fontWeight={700}
                              fill={color}
                            >
                              {arrow.label}
                            </text>
                          </g>
                        )}
                      </g>
                    );
                  })}
                </svg>
              </div>

              {/* Live parent / child index formula bar */}
              {renderIndexRelations()}

              {/* Synchronized Contiguous Array */}
              <div className="rounded-xl border border-[var(--border-soft)] bg-white p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                  <span className="font-semibold text-[var(--ink-primary)] inline-flex items-center gap-1.5">
                    <Layers className="h-4 w-4 text-[var(--algo-accent)]" />
                    同步物理存储：连续向量 <code className="font-mono text-xs bg-[var(--surface-subtle)] px-1.5 py-0.5 rounded">_elem[0..{step.array.length - 1}]</code>
                  </span>
                  <div className="flex flex-wrap items-center gap-3 text-xs text-[var(--ink-muted)]">
                    <span className="inline-flex items-center gap-1">
                      <span className="h-3 w-3 rounded bg-blue-100 border border-blue-500" />
                      活跃堆前缀 [0, {step.heapSize})
                    </span>
                    {step.sortedIndices.length > 0 && (
                      <span className="inline-flex items-center gap-1">
                        <span className="h-3 w-3 rounded bg-blue-600 border border-blue-800" />
                        有序后缀 [{step.heapSize}, {step.array.length})
                      </span>
                    )}
                    <span className="inline-flex items-center gap-1">
                      <span className="h-3 w-3 rounded bg-red-50 border border-dashed border-red-500" />
                      临时空位
                    </span>
                  </div>
                </div>

                <div className="overflow-x-auto pb-1">
                  <div className="inline-flex flex-col min-w-full items-center">
                    {/* Optional arc arrow above array — exact 56px pitch with zero horizontal shift */}
                    {step.arrayMove && (
                      <svg
                        width={step.array.length * 56 - 4}
                        height={36}
                        viewBox={`0 0 ${step.array.length * 56 - 4} 36`}
                        className="block overflow-visible"
                        aria-hidden="true"
                      >
                        <defs>
                          <marker
                            id="bh-arr-move"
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
                        {(() => {
                          const x1 = step.arrayMove.from * 56 + 26;
                          const x2 = step.arrayMove.to * 56 + 26;
                          const midX = (x1 + x2) / 2;
                          return (
                            <path
                              d={`M ${x1} 32 Q ${midX} 2 ${x2} 30`}
                              fill="none"
                              stroke="#dc2626"
                              strokeWidth={2.4}
                              strokeDasharray="5 3"
                              markerEnd="url(#bh-arr-move)"
                            />
                          );
                        })()}
                      </svg>
                    )}

                    {/* Array tiles: 52px tile + 4px gap = 56px fixed pitch (no ml/pl offset on boundary) */}
                    <div className="inline-flex items-start gap-1">
                      {step.array.map((val, idx) => {
                        const inHeap = idx < step.heapSize;
                        const isHole = step.holeIndex === idx;
                        const isSorted = step.sortedIndices.includes(idx);
                        const isComparing = step.comparingIndices.includes(idx);
                        const isInspected = inspectedIdx === idx;
                        const isBoundary =
                          mode === 'heapSort' && idx === step.heapSize && step.heapSize > 0;

                        let tileClass = 'bg-blue-50 border-blue-400 text-blue-950';
                        if (isSorted) {
                          tileClass = 'bg-blue-600 border-blue-800 text-white';
                        } else if (!inHeap) {
                          tileClass = 'bg-slate-100 border-slate-300 text-slate-400';
                        } else if (isHole) {
                          tileClass = 'bg-red-50 border-red-500 border-dashed text-red-900';
                        } else if (isComparing) {
                          tileClass = 'bg-red-100 border-red-600 text-red-950';
                        } else if (mode !== 'heapSort' && step.heapReadyIndices.includes(idx)) {
                          tileClass = 'bg-blue-100 border-blue-600 text-blue-950';
                        }

                        return (
                          <div
                            key={`cell-${idx}`}
                            onClick={() => setManualInspect(idx)}
                            className="relative flex flex-col items-center cursor-pointer"
                          >
                            {isBoundary && (
                              <span
                                aria-hidden="true"
                                className="pointer-events-none absolute -left-[3px] -top-1 h-14 border-l-2 border-dashed border-red-500"
                              />
                            )}
                            <div
                              className={`algo-tile flex h-12 w-[52px] shrink-0 items-center justify-center rounded-lg border-2 font-mono text-base font-bold ${tileClass} ${
                                isInspected ? 'ring-2 ring-blue-600 ring-offset-1' : ''
                              }`}
                            >
                              {isHole ? '空' : val}
                            </div>
                            <span className="mt-1 font-mono text-xs text-[var(--ink-muted)]">
                              {idx}
                            </span>
                            <div className="min-h-[40px] flex items-start justify-center mt-0.5">
                              {isHole ? (
                                <PointerArrow label="hole" tone="amber" />
                              ) : isComparing && step.comparingIndices[0] === idx ? (
                                <PointerArrow label="cmp" tone="rose" />
                              ) : mode === 'heapSort' && idx === step.heapSize - 1 && step.heapSize > 0 ? (
                                <PointerArrow label="n-1" tone="blue" />
                              ) : null}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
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
            很多应用场景只需要反复读取并取出当前优先级最高的元素，例如操作系统的任务调度、图算法中的最短路径松弛以及外部排序的多路归并。如果用平衡二叉搜索树（如 AVL 树或红黑树）来实现优先级队列，虽然接口时间也是 <MathFormula tex="O(\log n)" />，但平衡树额外维护了所有元素之间的全序关系，指针与旋转开销较高。优先级队列真正需要的仅仅是偏序关系：只要每个父节点都不小于它的孩子节点，全局最大值就必然稳居树根。
          </p>
          <p className="leading-8">
            完全二叉堆把这种偏序关系与<strong>完全二叉树</strong>结合起来。由于完全二叉树的节点按层次从左到右紧密排列、中间没有任何空缺，我们可以直接用一块连续数组存放所有元素，彻底省去左右孩子和父节点指针。对于任意下标 <MathFormula tex="i" />，它的父节点就是 <MathFormula tex="\lfloor (i-1)/2 \rfloor" />，左右孩子分别是 <MathFormula tex="2i+1" /> 与 <MathFormula tex="2i+2" />，不仅内存紧凑，而且对缓存非常友好。
          </p>
          <p className="leading-8">
            在维护堆序性时，<strong>上滤（siftUp）</strong>与<strong>下滤（siftDown）</strong>采用“<strong>挖空位 + 暂存备份 e</strong>”的策略，而非常见的逐层两两交换（<code>swap</code>）：若每上升或下降一层都做一次完整交换，需要 3 次赋值；先将待调整元素备份至局部变量 <code>e</code>、留出临时空位（图中标注为「空」），沿途只需单向将父节点或较大孩子填入空位（每层仅 1 次赋值），最后再把 <code>e</code> 一次写回终点，可将元素移动次数压缩至原先的三分之一。其中上滤每层仅需 1 次比较，下滤每层至多 2 次比较（先比较左右孩子，再与 <code>e</code> 比较）。
          </p>
          <p className="leading-8">
            基于这一结构即可构造最坏时间稳定为 <MathFormula tex="O(n\log n)" />、辅助空间仅 <MathFormula tex="O(1)" /> 的<strong>就地升序堆排序（heapSort）</strong>。初学者常疑惑“为什么升序排序反而要建<strong>大顶堆</strong>而非小顶堆”：因为我们要在原数组内部完成排序，大顶堆每次把当前最大元 <code>A[0]</code> 与堆尾 <code>A[n-1]</code> 互换后，最大元素恰好直接就位于数组最右端的最终有序位置，随后将活跃堆前缀缩小为 <code>[0, n-1)</code> 并下滤恢复堆序，有序后缀便从右向左自然生长，无需任何额外数组。
          </p>
          <p className="leading-8">
            批量建堆时，若按插入顺序自顶向下逐个上滤（朴素建堆），几何上宛如“<strong>倒堆</strong>”——越靠近底部的节点数量越多，且它们到树根的深度也越大，最坏会退化到 <MathFormula tex="\Theta(n\log n)" />。Robert Floyd 在 1964 年反其道而行之，改用“<strong>正堆</strong>”思路：全树超过一半（<MathFormula tex="\lceil n/2 \rceil" /> 个）的节点都是高度为 0 的叶节点，本身已是合法单节点堆，直接跳过无需处理；只需从最后一个内部节点 <MathFormula tex="\lfloor n/2 \rfloor - 1" /> 开始自底向上逐个下滤。每个节点的代价由此从“正比于深度”翻转为“正比于高度”，人数最多的底层节点高度极低，整个建堆过程的总工作量便收束到了线性 <MathFormula tex="O(n)" />。
          </p>
        </div>
      }
      complexityLab={
        <div className="space-y-5">
          {/* Interactive height & mode controller */}
          <div className="rounded-2xl border border-[var(--border-soft)] bg-white p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="space-y-1">
                <h3 className="text-base font-semibold text-[var(--ink-primary)] inline-flex items-center gap-2">
                  <Scale className="h-4 w-4 text-[var(--algo-accent)]" />
                  Floyd 建堆 <MathFormula tex="O(n)" /> 与朴素建堆 <MathFormula tex="\Theta(n\log n)" /> 对比实验室（“正堆 vs 倒堆”）
                </h3>
                <p className="text-sm sm:text-base leading-7 text-[var(--ink-secondary)]">
                  拖动满二叉树高度 <MathFormula tex="h" /> 并切换两种建堆方向，观察每一层的节点数与最大位移步数如何相乘。
                </p>
              </div>

              <div className="inline-flex rounded-xl border border-[var(--border-soft)] bg-[var(--surface-subtle)] p-1">
                <button
                  type="button"
                  onClick={() => setProofView('floyd')}
                  className={`rounded-lg px-3.5 py-1.5 text-sm font-semibold transition ${
                    proofView === 'floyd'
                      ? 'bg-white text-blue-800 shadow-xs'
                      : 'text-[var(--ink-secondary)]'
                  }`}
                >
                  自底向上 Floyd（按高度）
                </button>
                <button
                  type="button"
                  onClick={() => setProofView('naive')}
                  className={`rounded-lg px-3.5 py-1.5 text-sm font-semibold transition ${
                    proofView === 'naive'
                      ? 'bg-white text-red-800 shadow-xs'
                      : 'text-[var(--ink-secondary)]'
                  }`}
                >
                  自顶向下朴素（按深度）
                </button>
              </div>
            </div>

            {/* Height slider */}
            <div className="flex flex-wrap items-center gap-4 rounded-xl border border-[var(--border-soft)] bg-[var(--surface-subtle)] px-4 py-3 text-sm sm:text-base">
              <span className="font-semibold text-[var(--ink-primary)]">
                满二叉树高度 <MathFormula tex="h" />：
              </span>
              <input
                type="range"
                min={2}
                max={6}
                value={proofH}
                onChange={(e) => setProofH(Number(e.target.value))}
                className="flex-1 min-w-[160px] h-2 accent-blue-600 cursor-pointer"
                aria-label="满二叉树高度"
              />
              <span className="rounded-lg bg-white border border-blue-200 px-3 py-1 font-mono font-bold text-blue-900">
                h = {proofH}，节点总数 n = {proofData.n}
              </span>
            </div>

            {/* Summary KPIs */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm sm:text-base">
              <div className="rounded-xl border border-blue-200 bg-blue-50/50 p-4">
                <div className="text-xs text-[var(--ink-muted)]">Floyd 高度总和 S(n)</div>
                <div className="font-mono text-xl font-bold text-blue-800 mt-1">
                  {proofData.floydTotal} 次下移
                </div>
                <div className="text-xs text-[var(--ink-secondary)] mt-0.5">
                  精确等于 n − h − 1 = {proofData.n} − {proofH} − 1
                </div>
              </div>
              <div className="rounded-xl border border-red-200 bg-red-50/50 p-4">
                <div className="text-xs text-[var(--ink-muted)]">朴素深度总和 D(n)</div>
                <div className="font-mono text-xl font-bold text-red-800 mt-1">
                  {proofData.naiveTotal} 次上移
                </div>
                <div className="text-xs text-[var(--ink-secondary)] mt-0.5">
                  精确等于 (h − 1)·2^(h+1) + 2
                </div>
              </div>
              <div className="rounded-xl border border-[var(--border-soft)] bg-[var(--surface-subtle)] p-4">
                <div className="text-xs text-[var(--ink-muted)]">最坏工作量差距 D(n) / S(n)</div>
                <div className="font-mono text-xl font-bold text-[var(--ink-primary)] mt-1">
                  {(proofData.naiveTotal / Math.max(1, proofData.floydTotal)).toFixed(2)} 倍
                </div>
                <div className="text-xs text-[var(--ink-secondary)] mt-0.5">
                  树越高，底部一半节点带来的差距越明显
                </div>
              </div>
            </div>

            {/* Per-level bars + Upright vs Inverted Heap visual */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              <div className="lg:col-span-7 space-y-2.5">
                <div className="text-sm font-semibold text-[var(--ink-primary)]">
                  各层工作量分解（{proofView === 'floyd' ? '节点数 × 节点高度 k' : '节点数 × 节点深度 d'}）
                </div>
                <div className="space-y-2">
                  {proofData.rows.map((r) => {
                    const mult = proofView === 'floyd' ? r.height : r.depth;
                    const work = proofView === 'floyd' ? r.floydWork : r.naiveWork;
                    const pct = (work / proofData.maxRowWork) * 100;
                    return (
                      <div key={r.depth} className="space-y-1">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                          <span className="font-mono text-[var(--ink-secondary)]">
                            第 {r.depth} 层（{r.count} 个节点，{proofView === 'floyd' ? `高度 k=${r.height}` : `深度 d=${r.depth}`}）
                          </span>
                          <span className="font-mono font-semibold text-[var(--ink-primary)]">
                            {r.count} × {mult} = {work}
                          </span>
                        </div>
                        <div className="h-5 w-full rounded-md bg-[var(--surface-subtle)] overflow-hidden">
                          <div
                            className={`h-full rounded-md transition-all ${
                              proofView === 'floyd' ? 'bg-blue-600' : 'bg-red-500'
                            }`}
                            style={{ width: `${work === 0 ? 0 : Math.max(4, pct)}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
                <p className="text-sm sm:text-base leading-7 text-[var(--ink-secondary)] pt-1">
                  {proofView === 'floyd'
                    ? `在自底向上建堆中，最底层共有 ${1 << proofH} 个叶节点（超过全树半数），它们的高度 k = 0，完全不需要下滤；倒数第二层的 ${1 << (proofH - 1)} 个节点最多也只下移 1 步。绝大多数节点只做极少工作，因此总和严格保持在 O(n)。`
                    : `在自顶向下建堆中，最底层 ${1 << proofH} 个叶节点的深度 d = ${proofH}，最坏情况下每个都要一路爬升 ${proofH} 层，单单这一层就贡献了 ${(1 << proofH) * proofH} 次上移，使总体代价膨胀至 Θ(n log n)。`}
                </p>
              </div>

              {/* Upright vs Inverted schematic */}
              <div className="lg:col-span-5 rounded-xl border border-[var(--border-soft)] bg-[#f5f8fc] p-4 space-y-3">
                <div className="text-sm font-semibold text-[var(--ink-primary)] inline-flex items-center gap-1.5">
                  <ArrowUpDown className="h-4 w-4 text-[var(--algo-accent)]" />
                  几何直觉：正堆与倒堆
                </div>
                <svg viewBox="0 0 430 225" className="w-full h-auto block" role="img" aria-label="正堆与倒堆对比示意图">
                  {/* Upright triangle (Floyd) */}
                  <polygon
                    points="108,22 24,166 192,166"
                    fill={proofView === 'floyd' ? '#dbeafe' : '#f1f5f9'}
                    stroke={proofView === 'floyd' ? '#1d4ed8' : '#94a3b8'}
                    strokeWidth={2.4}
                  />
                  <text x="108" y="106" textAnchor="middle" fontSize="16" fontWeight="700" fill="#1d4ed8">
                    Floyd 正堆
                  </text>
                  <text x="108" y="132" textAnchor="middle" fontSize="14" fill="#334866">
                    底层宽，位移短
                  </text>
                  <text
                    x="108"
                    y="204"
                    textAnchor="middle"
                    fontSize="14.5"
                    fontWeight="700"
                    fill="#1d4ed8"
                    fontFamily="Consolas, 'SimSun', monospace"
                  >
                    S(n) = O(n)
                  </text>

                  {/* Inverted triangle (Naive) */}
                  <polygon
                    points="238,22 406,22 322,166"
                    fill={proofView === 'naive' ? '#fee2e2' : '#f1f5f9'}
                    stroke={proofView === 'naive' ? '#dc2626' : '#94a3b8'}
                    strokeWidth={2.4}
                  />
                  <text x="322" y="68" textAnchor="middle" fontSize="16" fontWeight="700" fill="#b91c1c">
                    朴素倒堆
                  </text>
                  <text x="322" y="94" textAnchor="middle" fontSize="14" fill="#334866">
                    底层宽，位移长
                  </text>
                  <text
                    x="322"
                    y="204"
                    textAnchor="middle"
                    fontSize="14.5"
                    fontWeight="700"
                    fill="#b91c1c"
                    fontFamily="Consolas, 'SimSun', monospace"
                  >
                    D(n) = Θ(n log n)
                  </text>
                </svg>
                <p className="text-sm leading-7 text-[var(--ink-secondary)]">
                  把建堆顺序颠倒后，单节点代价从“正比于深度”变为“正比于高度”，人数最多的底层节点恰巧只需要最短路径。
                </p>
              </div>
            </div>
          </div>

          {/* Formal algebraic derivation + table */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-7 rounded-2xl border border-[var(--border-soft)] bg-white p-6 space-y-3 text-sm sm:text-base leading-8 text-[var(--ink-secondary)]">
              <h3 className="text-base font-semibold text-[var(--ink-primary)]">
                代数推导：为何所有内部节点高度之和不超过 n
              </h3>
              <p>
                不失一般性，考查高度为 <MathFormula tex="h" />、总规模为 <MathFormula tex="n = 2^{h+1} - 1" /> 的满二叉树。高度为 <MathFormula tex="k" />（<MathFormula tex="1 \le k \le h" />）的内部节点共有 <MathFormula tex="2^{h-k}" /> 个，每个节点下滤至多下降 <MathFormula tex="k" /> 层，因此高度总和为：
              </p>
              <MathFormula
                display
                tex="S(n) = \sum_{k=1}^{h} k \cdot 2^{h-k} = 1\cdot 2^{h-1} + 2\cdot 2^{h-2} + \cdots + h\cdot 2^0"
              />
              <p>
                利用等比错位相减，令上式乘以 <MathFormula tex="2" /> 再减去原式：
              </p>
              <MathFormula
                display
                tex="2S(n) - S(n) = (2^h + 2^{h-1} + \cdots + 2^1) - h = (2^{h+1} - 2) - h = n - h - 1 = O(n)"
              />
              <p>
                反之，自顶向下上滤的深度总和为：
              </p>
              <MathFormula
                display
                tex="D(n) = \sum_{d=0}^{h} d \cdot 2^{d} = (h - 1)\,2^{h+1} + 2 = \Theta(n \log n)"
              />
            </div>

            <div className="lg:col-span-5 rounded-2xl border border-[var(--border-soft)] bg-white p-6 space-y-3">
              <h3 className="text-base font-semibold text-[var(--ink-primary)]">
                不同满树高度下的精确对比
              </h3>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm sm:text-base leading-7">
                  <thead>
                    <tr className="border-b border-[var(--border-soft)] text-[var(--ink-muted)]">
                      <th className="py-2 pr-2 font-medium">高度 h</th>
                      <th className="py-2 px-2 font-medium">规模 n</th>
                      <th className="py-2 px-2 font-medium text-blue-800">Floyd S(n)</th>
                      <th className="py-2 pl-2 font-medium text-red-800">朴素 D(n)</th>
                    </tr>
                  </thead>
                  <tbody className="font-mono">
                    {[2, 3, 4, 5, 6].map((hVal) => {
                      const nVal = (1 << (hVal + 1)) - 1;
                      const sVal = nVal - hVal - 1;
                      const dVal = (hVal - 1) * (1 << (hVal + 1)) + 2;
                      const selected = hVal === proofH;
                      return (
                        <tr
                          key={hVal}
                          onClick={() => setProofH(hVal)}
                          className={`border-b border-[var(--border-soft)]/70 cursor-pointer transition ${
                            selected ? 'bg-blue-50/70 font-bold' : 'hover:bg-[var(--surface-subtle)]'
                          }`}
                        >
                          <td className="py-2 pr-2">{hVal}</td>
                          <td className="py-2 px-2">{nVal}</td>
                          <td className="py-2 px-2 text-blue-800">{sVal}</td>
                          <td className="py-2 pl-2 text-red-800">{dVal}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <p className="text-sm leading-7 text-[var(--ink-muted)]">
                点击表格任意行即可快速联动上方高度滑块。可见当 n = 127 时，朴素建堆最坏需要 642 步，而 Floyd 建堆仅需 120 步。
              </p>
            </div>
          </div>
        </div>
      }
    />
  );
}
