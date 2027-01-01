import { useMemo, useState } from 'react';
import { Shuffle, ArrowLeftRight, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { AlgorithmPageShell } from '../../../components/common/AlgorithmPageShell';
import { PlaybackBar } from '../../../components/common/PlaybackBar';
import { CodePanel } from '../../../components/common/CodePanel';
import { MathFormula } from '../../../components/common/MathFormula';
import { PointerArrow } from '../../../components/common/PointerArrow';
import {
  PARTITION_CODE,
  formatTagged,
  generatePartitionTrace,
  type PartitionVariant,
} from '../algorithms/partitionTrace';

const PRESETS: { id: string; label: string; values: number[]; hint: string }[] = [
  {
    id: 'slide8',
    label: '经典算例（含相同值 5a/5b）',
    values: [6, 3, 8, 2, 5, 9, 4, 5, 1, 7],
    hint: '适合观察轴点归位过程，以及相同元素 5a、5b 次序如何发生颠倒',
  },
  {
    id: 'allequal',
    label: '全相等数组（退化对比）',
    values: [5, 5, 5, 5, 5, 5, 5, 5],
    hint: '对比 LUG 与 DUP 在元素全部相等时的切分比例差异',
  },
  {
    id: 'lgu-slide',
    label: 'LGU 算例（含相同值 8a/8b）',
    values: [3, 8, 1, 5, 9, 8, 4, 5, 7, 2, 6],
    hint: '适合观察单向扫描指针 k 如何逐步把小于轴点的元素挪到左侧',
  },
  {
    id: 'sorted',
    label: '已升序数组',
    values: [1, 2, 3, 4, 5, 6, 7, 8],
    hint: '观察固定取首/末元素为轴点时的偏斜划分现象',
  },
];

function simulateQuicksortTreeStats(
  n: number,
  dupRatio: number,
  variant: 'LUG' | 'DUP',
): { totalComps: number; maxDepth: number } {
  const dupCount = Math.round(n * dupRatio);
  const arr: number[] = [];
  for (let i = 0; i < n; i++) {
    if (i < dupCount) arr.push(50);
    else arr.push(((i * 37 + 13) % 97) + 1);
  }
  const mixed = [...arr];
  for (let i = 0; i < n; i++) {
    const j = (i * 7 + 3) % n;
    const t = mixed[i];
    mixed[i] = mixed[j];
    mixed[j] = t;
  }

  let totalComps = 0;
  let maxDepth = 0;

  function run(lo: number, hi: number, depth: number) {
    if (hi - lo <= 1) return;
    maxDepth = Math.max(maxDepth, depth);
    const mid = Math.floor((lo + hi) / 2);
    const tmp = mixed[lo];
    mixed[lo] = mixed[mid];
    mixed[mid] = tmp;
    const pivot = mixed[lo];
    let l = lo;
    let r = hi;
    let G = true;
    while (l < r) {
      if (G) {
        r--;
        if (l === r) break;
        totalComps++;
        const cond = variant === 'LUG' ? pivot > mixed[r] : pivot >= mixed[r];
        if (cond) {
          mixed[l] = mixed[r];
          G = false;
        }
      } else {
        l++;
        if (l === r) break;
        totalComps++;
        const cond = variant === 'LUG' ? mixed[l] > pivot : mixed[l] >= pivot;
        if (cond) {
          mixed[r] = mixed[l];
          G = true;
        }
      }
    }
    mixed[l] = pivot;
    run(lo, l, depth + 1);
    run(l + 1, hi, depth + 1);
  }

  run(0, n, 1);
  return { totalComps, maxDepth };
}

export function PartitionModule() {
  const [variant, setVariant] = useState<PartitionVariant>('LUG');
  const [values, setValues] = useState<number[]>(PRESETS[0].values);
  const [customInput, setCustomInput] = useState(PRESETS[0].values.join(', '));
  const [stepIndex, setStepIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [speedMs, setSpeedMs] = useState(900);

  const [dupRatio, setDupRatio] = useState(1.0);

  const trace = useMemo(() => {
    const pIdx = variant === 'LGU' ? values.length - 1 : 0;
    return generatePartitionTrace(values, variant, pIdx);
  }, [values, variant]);

  const safeIdx = Math.min(stepIndex, Math.max(0, trace.length - 1));
  const step = trace[safeIdx];

  const applyValues = (next: number[]) => {
    const clean = next.slice(0, 12);
    if (clean.length < 2) return;
    setIsPlaying(false);
    setValues(clean);
    setCustomInput(clean.join(', '));
    setStepIndex(0);
  };

  const handleCustomApply = () => {
    const parsed = customInput
      .split(/[\s,，]+/)
      .map((s) => Number(s.trim()))
      .filter((x) => Number.isFinite(x));
    if (parsed.length >= 2) applyValues(parsed);
  };

  const handleRandom = () => {
    const len = 10;
    const arr = Array.from({ length: len }, () => Math.floor(Math.random() * 12) + 1);
    applyValues(arr);
  };

  const labStats = useMemo(() => {
    const n = 32;
    const lug = simulateQuicksortTreeStats(n, dupRatio, 'LUG');
    const dup = simulateQuicksortTreeStats(n, dupRatio, 'DUP');
    return { n, lug, dup };
  }, [dupRatio]);

  const finalInversionNote = useMemo(() => {
    if (!step || step.finalPivotIndex === undefined) return null;
    const seen = new Map<number, string[]>();
    for (const item of step.items) {
      if (!item || !item.tag) continue;
      const list = seen.get(item.value) ?? [];
      list.push(item.tag);
      seen.set(item.value, list);
    }
    const inverted: string[] = [];
    for (const [val, tags] of seen.entries()) {
      for (let i = 1; i < tags.length; i++) {
        if (tags[i - 1] > tags[i]) {
          inverted.push(`${val}(${tags.map((t) => `${val}${t}`).join(' → ')})`);
          break;
        }
      }
    }
    return inverted.length > 0 ? inverted.join('；') : null;
  }, [step]);

  const tileStyle = (region: 'L' | 'U' | 'G' | 'P' | 'HOLE', isActive: boolean, isMoved: boolean) => {
    const ring = isActive
      ? 'ring-3 ring-red-500 ring-offset-2 scale-[1.05]'
      : isMoved
        ? 'ring-3 ring-blue-600 ring-offset-1'
        : '';
    switch (region) {
      case 'L':
        return `bg-blue-50 text-blue-900 border-blue-300 ${ring}`;
      case 'G':
        return `bg-red-50 text-red-900 border-red-300 ${ring}`;
      case 'P':
        return `bg-red-600 text-white border-red-700 shadow-sm ${ring}`;
      case 'HOLE':
        return `bg-red-50/60 text-red-800 border-2 border-dashed border-red-400 ${ring}`;
      default:
        return `bg-slate-100 text-slate-600 border-slate-300 ${ring}`;
    }
  };

  // Compute transfer arc endpoints for SVG above the tiles
  const arcCoords = useMemo(() => {
    if (!step) return null;
    if (step.movedFrom !== undefined && step.movedTo !== undefined) {
      return { from: step.movedFrom, to: step.movedTo, kind: 'move' as const };
    }
    if (step.swappedPair) {
      return { from: step.swappedPair[0], to: step.swappedPair[1], kind: 'swap' as const };
    }
    return null;
  }, [step]);

  const tileCount = step?.items.length ?? 1;
  const colStep = 80; // 68px tile + 12px gap
  const svgWidth = tileCount * colStep;

  return (
    <AlgorithmPageShell
      sectionCode="14-A2 · A6 · A7"
      title="快速划分三版本对比：LUG / DUP / LGU"
      subtitle="Quicksort Partition · 选定轴点并一趟切分左右子区间"
      coreIdea="快速排序的核心是一趟就地划分：先选出一个轴点（pivot），将不大于轴点的元素归拢到左侧区域 L，不小于轴点的元素归拢到右侧区域 G，最终把轴点落位于两区交界处。本页同台对比三种实现：经典双端交替的 LUG、专治重复元素退化的 DUP，以及单指针从左向右推进的 LGU。"
      complexityMetrics={[
        { label: '单趟时间复杂度', formula: 'O(n)', note: '每个非轴点元素恰好与轴点比较 1 次', tone: 'good' },
        { label: '元素移动次数', formula: '\\le n - 1', note: '每个非轴点元素在单趟内至多被移动 1 次', tone: 'good' },
        { label: '额外辅助空间', formula: 'O(1)', note: '全部在原数组内部交换完成（就地算法）', tone: 'good' },
        { label: '排序稳定性', formula: '\\text{不稳定}', note: '跨距离填位可能颠倒相等元素的原始前后顺序', tone: 'warn' },
      ]}
      visualization={
        <div className="space-y-5">
          {/* Variant switcher & presets */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex flex-wrap rounded-xl border border-[var(--border-soft)] bg-[var(--surface-subtle)] p-1">
              {(
                [
                  { id: 'LUG', label: 'LUG（经典双端交替）' },
                  { id: 'DUP', label: 'DUP（应对重复元素）' },
                  { id: 'LGU', label: 'LGU（单向扫描）' },
                ] as { id: PartitionVariant; label: string }[]
              ).map((v) => (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => {
                    setIsPlaying(false);
                    setVariant(v.id);
                    setStepIndex(0);
                  }}
                  className={`rounded-lg px-3.5 py-2 text-sm font-medium transition ${
                    variant === v.id
                      ? 'bg-white text-[var(--algo-accent)] shadow-xs font-semibold'
                      : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                  }`}
                >
                  {v.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {PRESETS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  title={p.hint}
                  onClick={() => applyValues(p.values)}
                  className="rounded-lg border border-[var(--border-soft)] bg-white px-3 py-1.5 text-sm text-[var(--ink-secondary)] hover:border-blue-400 hover:text-blue-800 transition"
                >
                  {p.label}
                </button>
              ))}
              <button
                type="button"
                onClick={handleRandom}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-soft)] bg-white px-3 py-1.5 text-sm text-[var(--ink-secondary)] hover:border-blue-400 hover:text-blue-800 transition"
              >
                <Shuffle className="h-3.5 w-3.5" />
                随机生成
              </button>
            </div>
          </div>

          {/* Custom input row */}
          <div className="flex flex-wrap items-center gap-2.5 text-sm">
            <span className="text-[var(--ink-secondary)] shrink-0">自定义数组（2–12 个数字）：</span>
            <input
              type="text"
              value={customInput}
              onChange={(e) => setCustomInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleCustomApply()}
              className="flex-1 min-w-[200px] rounded-lg border border-[var(--border-soft)] bg-[var(--surface-subtle)] px-3 py-1.5 font-mono text-sm text-[var(--ink-primary)] focus:border-blue-500 focus:bg-white focus:outline-none"
            />
            <button
              type="button"
              onClick={handleCustomApply}
              className="rounded-lg border border-[var(--border-strong)] bg-white px-3.5 py-1.5 text-sm font-medium text-[var(--ink-primary)] hover:bg-[var(--surface-subtle)] transition"
            >
              应用输入
            </button>
          </div>

          {/* Legend & live counters */}
          {step && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border-soft)] bg-[#f8fbff] px-4 py-2.5 text-sm">
              <div className="flex flex-wrap items-center gap-4">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-3.5 w-3.5 rounded bg-blue-50 border border-blue-400" />
                  <span className="text-[var(--ink-secondary)]">L（较小区）</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-3.5 w-3.5 rounded bg-slate-100 border border-slate-300" />
                  <span className="text-[var(--ink-secondary)]">U（尚未检查）</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-3.5 w-3.5 rounded bg-red-50 border border-red-400" />
                  <span className="text-[var(--ink-secondary)]">G（较大区）</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-3.5 w-3.5 rounded bg-red-600" />
                  <span className="text-[var(--ink-secondary)]">轴点 Pivot</span>
                </span>
              </div>

              <div className="flex items-center gap-4 font-mono text-sm text-[var(--ink-secondary)]">
                <span>
                  比较：<strong className="text-[var(--ink-primary)]">{step.comparisons}</strong> 次
                </span>
                <span>
                  移动：<strong className="text-[var(--ink-primary)]">{step.moves}</strong> 次
                </span>
                {step.finalPivotIndex !== undefined && (
                  <span className="text-blue-800 font-semibold">
                    左区 {step.finalPivotIndex} : 右区 {step.items.length - 1 - step.finalPivotIndex}
                  </span>
                )}
              </div>
            </div>
          )}

          {/* Main Visual Stage */}
          {step && (
            <div className="rounded-2xl border border-[var(--border-soft)] bg-[#f5f8fc] px-4 sm:px-6 py-6 space-y-5">
              {/* Top status strip: Floating Pivot + Direction / Split Ratio Badge */}
              <div className="flex items-center justify-between flex-wrap gap-3">
                <div className="inline-flex items-center gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-2 text-sm">
                  <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-red-600 font-mono text-sm font-bold text-white">
                    {formatTagged(step.pivot)}
                  </span>
                  <span className="font-semibold text-red-900">
                    当前轴点 pivot = {formatTagged(step.pivot)}
                  </span>
                  {step.variant !== 'LGU' && step.finalPivotIndex === undefined && (
                    <span className="text-red-700">（暂存在数组之外，等待左右指针相遇后填回空位）</span>
                  )}
                </div>

                {step.finalPivotIndex !== undefined ? (
                  <div
                    className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 font-mono text-sm font-bold ${
                      step.finalPivotIndex === 0 || step.finalPivotIndex === step.items.length - 1
                        ? 'border-red-300 bg-red-100 text-red-900'
                        : 'border-blue-300 bg-blue-100 text-blue-950'
                    }`}
                  >
                    <span>
                      本趟切分比例：左区 {step.finalPivotIndex} : 右区 {step.items.length - 1 - step.finalPivotIndex}
                    </span>
                    {(step.finalPivotIndex === 0 || step.finalPivotIndex === step.items.length - 1) && (
                      <span className="rounded bg-red-600 px-2 py-0.5 text-xs text-white">极度偏斜</span>
                    )}
                  </div>
                ) : (
                  step.direction && (
                    <div
                      className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-medium ${
                        step.direction === 'G'
                          ? 'bg-red-50 text-red-900 border border-red-200'
                          : 'bg-blue-50 text-blue-900 border border-blue-200'
                      }`}
                    >
                      <ArrowLeftRight className="h-4 w-4" />
                      {step.direction === 'G'
                        ? '当前扫描方向：右指针 hi 向左推进'
                        : '当前扫描方向：左指针 lo 向右推进'}
                    </div>
                  )
                )}
              </div>

              {/* Array + Curved Transfer Arc + Real Pointer Arrows */}
              <div className="overflow-x-auto pb-2">
                <div className="mx-auto flex flex-col items-center" style={{ width: Math.max(svgWidth, 340) }}>
                  {/* Curved transfer/swap arc SVG above tiles */}
                  <div className="h-[58px] w-full">
                    {arcCoords && (
                      <svg width={svgWidth} height="58" viewBox={`0 0 ${svgWidth} 58`} className="overflow-visible">
                        <defs>
                          <marker id="arrow-blue" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto">
                            <path d="M 0 1 L 7 4 L 0 7 z" fill="#1d4ed8" />
                          </marker>
                          <marker id="arrow-red" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto">
                            <path d="M 0 1 L 7 4 L 0 7 z" fill="#dc2626" />
                          </marker>
                        </defs>
                        {(() => {
                          const x1 = arcCoords.from * colStep + colStep / 2;
                          const x2 = arcCoords.to * colStep + colStep / 2;
                          const midX = (x1 + x2) / 2;
                          const ctrlY = Math.max(12, 46 - Math.abs(x2 - x1) * 0.12);
                          const peakY = 26 + 0.5 * ctrlY;
                          const labelY = Math.max(16, peakY - 10);
                          const isSwap = arcCoords.kind === 'swap';
                          return (
                            <g>
                              <path
                                d={`M ${x1} 52 Q ${midX} ${ctrlY} ${x2} 52`}
                                fill="none"
                                stroke={isSwap ? '#dc2626' : '#1d4ed8'}
                                strokeWidth="2.6"
                                strokeDasharray={isSwap ? '5 3' : undefined}
                                markerEnd={isSwap ? 'url(#arrow-red)' : 'url(#arrow-blue)'}
                              />
                              <text
                                x={midX}
                                y={labelY}
                                textAnchor="middle"
                                fontSize="14.5"
                                fontWeight="700"
                                fill={isSwap ? '#b91c1c' : '#1e3a8a'}
                                stroke="#f5f8fc"
                                strokeWidth="4.5"
                                paintOrder="stroke"
                              >
                                {isSwap ? '互换位置' : '填补空位'}
                              </text>
                            </g>
                          );
                        })()}
                      </svg>
                    )}
                  </div>

                  {/* Tiles Row */}
                  <div className="flex items-start justify-center gap-3">
                    {step.items.map((item, idx) => {
                      const region = step.regions[idx];
                      const isActive = step.activeCompareIndex === idx;
                      const isMoved =
                        step.movedTo === idx ||
                        (step.swappedPair &&
                          (step.swappedPair[0] === idx || step.swappedPair[1] === idx));
                      const isLo = step.lo === idx;
                      const isHi = step.hi === idx;
                      const isK = step.k === idx;

                      return (
                        <div key={idx} className="flex flex-col items-center w-[68px] shrink-0">
                          {/* Index */}
                          <span className="mb-1.5 font-mono text-xs text-[var(--ink-muted)]">
                            [{idx}]
                          </span>

                          {/* Large Readable Tile */}
                          <div
                            className={`algo-tile flex h-[68px] w-[68px] items-center justify-center rounded-xl border text-xl font-bold select-none ${tileStyle(
                              region,
                              isActive,
                              Boolean(isMoved),
                            )}`}
                          >
                            {item ? (
                              <span className="inline-flex items-baseline">
                                {item.value}
                                {item.tag && (
                                  <sub className="ml-0.5 text-xs font-mono opacity-95">
                                    {item.tag}
                                  </sub>
                                )}
                              </span>
                            ) : (
                              <span className="text-sm font-semibold">空位</span>
                            )}
                          </div>

                          {/* Region badge */}
                          <span className="mt-1.5 font-mono text-xs font-medium text-[var(--ink-muted)]">
                            {region === 'HOLE' ? '空位' : region === 'P' ? '轴点' : region}
                          </span>

                          {/* Real SVG Pointer Arrows below tile */}
                          <div className="mt-1 flex flex-col items-center gap-1 min-h-[60px]">
                            {isLo && isHi && step.variant !== 'LGU' ? (
                              <PointerArrow label="lo = hi" tone="rose" />
                            ) : (
                              <>
                                {isLo && (
                                  <PointerArrow
                                    label={step.variant === 'LGU' ? 'lo' : 'lo →'}
                                    tone="blue"
                                  />
                                )}
                                {isHi && step.variant !== 'LGU' && (
                                  <PointerArrow label="← hi" tone="rose" />
                                )}
                                {isK && step.variant === 'LGU' && (
                                  <PointerArrow label="k →" tone="amber" />
                                )}
                              </>
                            )}
                          </div>
                        </div>
                      );
                    })}

                    {/* Right boundary sentinel hi == n, aligned with tile columns */}
                    {step.variant !== 'LGU' && step.hi === step.items.length && (
                      <div className="flex flex-col items-center w-[68px] shrink-0 self-stretch">
                        <span className="mb-1.5 font-mono text-xs text-slate-400">
                          [{step.hi}]
                        </span>
                        <div className="flex h-[68px] w-[68px] items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50/70 font-mono text-xs text-slate-400">
                          哨兵
                        </div>
                        <span className="mt-1.5 font-mono text-xs text-transparent select-none">
                          ·
                        </span>
                        <div className="mt-1 flex flex-col items-center gap-1 min-h-[60px]">
                          <PointerArrow label={`← hi=${step.hi}`} tone="rose" />
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Instability note when completed */}
              {finalInversionNote && (
                <div className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50/75 px-4 py-3 text-sm leading-7 text-red-950">
                  <AlertTriangle className="h-5 w-5 shrink-0 mt-0.5 text-red-600" />
                  <span>
                    <strong>留意排序的不稳定性：</strong>
                    原本键值相同且按字母顺序排列的元素，在本次划分后的相对次序变为{' '}
                    <code className="font-mono bg-white px-1.5 py-0.5 rounded border border-red-200">
                      {finalInversionNote}
                    </code>
                    。这是因为远距离的元素被直接搬运到了另一侧的空位中。
                  </span>
                </div>
              )}

              {/* Live Invariant & Step Caption */}
              <div className="rounded-xl border border-[var(--border-soft)] bg-white p-4 space-y-2">
                <div className="text-sm font-medium text-blue-800">
                  {step.invariantText}
                </div>
                <p className="text-base text-[var(--ink-primary)] leading-8">
                  {step.caption}
                </p>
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
            title={`参考代码：partition_${variant}（C++）`}
            lines={PARTITION_CODE[variant]}
            activeLines={step?.codeLines ?? []}
            defaultOpen={false}
          />
        </div>
      }
      explanation={
        <div className="space-y-5">
          <p className="leading-8">
            若另开辅助数组分别存放小于和大于轴点的元素，会额外消耗 <MathFormula tex="O(n)" /> 空间。快速划分的巧妙之处在于<strong>完全就地腾挪</strong>：随着扫描推进，尚未检查的未知区域 <MathFormula tex="U" /> 每比较一次便缩小一格，直至 <MathFormula tex="U" /> 为空，轴点顺理成章落位。
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="rounded-xl border border-blue-200 bg-blue-50/45 p-4 space-y-2">
              <h4 className="text-base font-semibold text-blue-950">
                难点一：双端空位（L | U | G）与单向扫描（L | G | U）
              </h4>
              <p className="text-sm leading-7 text-[var(--ink-secondary)]">
                <strong>LUG / DUP</strong> 维护 <MathFormula tex="L \mid U \mid G" /> 布局：先提出轴点留出一个“移动空位”，左右指针 <code className="font-mono">lo</code> 与 <code className="font-mono">hi</code> 从两端交替向中间夹逼，发现越界元素就直接填入对面空位。
                <strong>LGU</strong> 则维护 <MathFormula tex="L \mid G \mid U" /> 布局：把轴点固定在最右端，仅靠单个扫描指针 <code className="font-mono">k</code> 从左向右推进，每遇到小于轴点的元素就与 <code className="font-mono">G</code> 区首元素交换以扩张 <code className="font-mono">L</code> 区。
              </p>
            </div>
            <div className="rounded-xl border border-red-200 bg-red-50/45 p-4 space-y-2">
              <h4 className="text-base font-semibold text-red-950">
                难点二：为什么 DUP 在等于轴点时多做移动反而更快？
              </h4>
              <p className="text-sm leading-7 text-[var(--ink-secondary)]">
                面对大量重复键值（尤其是全相等数组），<strong>LUG</strong> 的严格不等号（<MathFormula tex=">" />）永远不触发换向，导致指针一路扫穿整个区间，把数组切成极度失衡的 <MathFormula tex="0 : (n-1)" />，整体退化为 <MathFormula tex="O(n^2)" />。
                <strong>DUP</strong> 改用 <MathFormula tex="\ge" /> 后，左右指针每走一步都交替吸收一个相等元素并换向，强行把最坏的 <MathFormula tex="0 : (n-1)" /> 切分拉回均衡的 <MathFormula tex="n/2 : n/2" />，以线性级额外移动保住了全局 <MathFormula tex="O(n\log n)" />。
              </p>
            </div>
          </div>

          <div className="space-y-3">
            <h3 className="text-lg font-semibold text-[var(--ink-primary)]">
              三种实现版本细节对照
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm leading-7 border-collapse">
                <thead>
                  <tr className="border-b border-[var(--border-soft)] text-[var(--ink-muted)]">
                    <th className="py-2.5 pr-4 font-semibold whitespace-nowrap">版本</th>
                    <th className="py-2.5 pr-4 font-semibold whitespace-nowrap">区间布局与指针</th>
                    <th className="py-2.5 pr-4 font-semibold whitespace-nowrap">遇到等于轴点的元素时</th>
                    <th className="py-2.5 font-semibold whitespace-nowrap">特点与适用场景</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-soft)]">
                  <tr>
                    <td className="py-3 pr-4 font-mono font-semibold text-blue-800 whitespace-nowrap">LUG 版</td>
                    <td className="py-3 pr-4">
                      <MathFormula tex="L \mid U \mid G" />；<code className="font-mono">lo</code> 与 <code className="font-mono">hi</code> 从两端交替填补移动空位。
                    </td>
                    <td className="py-3 pr-4">
                      只在严格不等（<MathFormula tex=">" />）时换向移动；遇到相等元素直接略过。
                    </td>
                    <td className="py-3">
                      数据互异时元素移动次数最少；但大量重复键会导致 <MathFormula tex="0 : (n-1)" /> 偏斜并退化为 <MathFormula tex="O(n^2)" />。
                    </td>
                  </tr>
                  <tr>
                    <td className="py-3 pr-4 font-mono font-semibold text-blue-950 whitespace-nowrap">DUP 版</td>
                    <td className="py-3 pr-4">
                      <MathFormula tex="L \mid U \mid G" />；指针框架与 LUG 相同，仍通过双端填位完成。
                    </td>
                    <td className="py-3 pr-4">
                      判断条件放宽为 <MathFormula tex="\ge" />，遇到相等元素同样停下填位并交换扫描方向。
                    </td>
                    <td className="py-3">
                      左右两区均匀分摊重复元素，即便全相等也能稳定切在正中央，保住 <MathFormula tex="O(n\log n)" />。
                    </td>
                  </tr>
                  <tr>
                    <td className="py-3 pr-4 font-mono font-semibold text-red-700 whitespace-nowrap">LGU 版</td>
                    <td className="py-3 pr-4">
                      <MathFormula tex="L \mid G \mid U" />；轴点留于末位，单指针 <code className="font-mono">k</code> 从左向右扫描。
                    </td>
                    <td className="py-3 pr-4">
                      仅在严格小于轴点时交换进 <MathFormula tex="L" />；相等元素留在 <MathFormula tex="G" /> 中。
                    </td>
                    <td className="py-3">
                      循环体极简直观，常用于快速选取（QuickSelect）；全相等时同样存在偏斜退化风险。
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      }
      complexityLab={
        <div className="rounded-2xl border border-[var(--border-soft)] bg-white p-6 space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-1.5">
              <h3 className="text-lg font-semibold text-[var(--ink-primary)]">
                交互实验：为什么仅把比较符从 &gt; 改成 ≥，就能避免重复数据退化？
              </h3>
              <p className="text-sm sm:text-base leading-8 text-[var(--ink-secondary)]">
                单趟划分的时间固定是 <MathFormula tex="O(n)" />，决定整个快速排序快慢的关键在于<strong>切分点是否靠近中间</strong>。拖动下方滑块调整数组（规模 <MathFormula tex="n = 32" />）中重复元素的比例，观察 LUG 与 DUP 在完整排序中的递归深度与总比较次数变化。
              </p>
            </div>
            <span className="rounded-full bg-[var(--surface-subtle)] border border-[var(--border-soft)] px-3.5 py-1.5 font-mono text-sm font-semibold text-[var(--ink-primary)]">
              重复占比：{Math.round(dupRatio * 100)}%
            </span>
          </div>

          <div className="space-y-2">
            <input
              type="range"
              min={0}
              max={100}
              step={5}
              value={Math.round(dupRatio * 100)}
              onChange={(e) => setDupRatio(Number(e.target.value) / 100)}
              className="w-full h-2 accent-[var(--algo-accent)] cursor-pointer"
            />
            <div className="flex justify-between font-mono text-xs text-[var(--ink-muted)]">
              <span>0%（元素基本互异）</span>
              <span>50%（一半元素相同）</span>
              <span>100%（全部元素相等）</span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* LUG card */}
            <div className="rounded-xl border border-red-200 bg-red-50/40 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono text-base font-bold text-red-900">LUG 版完整快排</span>
                <span className="rounded-md bg-white border border-red-200 px-2.5 py-1 font-mono text-sm text-red-800">
                  最大深度 {labStats.lug.maxDepth} · 比较 {labStats.lug.totalComps} 次
                </span>
              </div>
              <div className="h-3.5 w-full rounded-full bg-red-100 overflow-hidden">
                <div
                  className="h-full bg-red-600 transition-all duration-300"
                  style={{
                    width: `${Math.min(100, (labStats.lug.totalComps / ((labStats.n * (labStats.n - 1)) / 2)) * 100)}%`,
                  }}
                />
              </div>
              <p className="text-sm leading-7 text-[var(--ink-secondary)]">
                规模 32 的最坏比较次数上界为 <MathFormula tex="\frac{n(n-1)}{2} = 496" />。当重复比例升高到 100% 时，LUG 的严格不等号始终不触发换向，每次只能把规模缩小 1，递归深度退化为 <MathFormula tex="\Theta(n)" />，总时间退化为平方级。
              </p>
            </div>

            {/* DUP card */}
            <div className="rounded-xl border border-blue-200 bg-blue-50/40 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono text-base font-bold text-blue-950">DUP 版完整快排</span>
                <span className="rounded-md bg-white border border-blue-200 px-2.5 py-1 font-mono text-sm text-blue-800">
                  最大深度 {labStats.dup.maxDepth} · 比较 {labStats.dup.totalComps} 次
                </span>
              </div>
              <div className="h-3.5 w-full rounded-full bg-blue-100 overflow-hidden">
                <div
                  className="h-full bg-blue-600 transition-all duration-300"
                  style={{
                    width: `${Math.min(100, (labStats.dup.totalComps / ((labStats.n * (labStats.n - 1)) / 2)) * 100)}%`,
                  }}
                />
              </div>
              <p className="text-sm leading-7 text-[var(--ink-secondary)] flex items-start gap-2">
                <CheckCircle2 className="h-4 w-4 shrink-0 mt-1.5 text-blue-600" />
                <span>
                  改用 <MathFormula tex="\ge" /> 之后，面对重复元素时左右指针会你一步、我一步地交替向中间收拢，切分点自然落在区间正中，因此递归深度始终保持在 <MathFormula tex="O(\log n)" />，比较次数维持在 <MathFormula tex="O(n\log n)" /> 水平。
                </span>
              </p>
            </div>
          </div>
        </div>
      }
    />
  );
}
