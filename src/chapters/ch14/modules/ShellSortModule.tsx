import { useMemo, useState } from 'react';
import { Shuffle, CheckCircle2, AlertTriangle, Grid, Layers, Coins } from 'lucide-react';
import { AlgorithmPageShell } from '../../../components/common/AlgorithmPageShell';
import { PlaybackBar } from '../../../components/common/PlaybackBar';
import { CodePanel } from '../../../components/common/CodePanel';
import { MathFormula } from '../../../components/common/MathFormula';
import { PointerArrow } from '../../../components/common/PointerArrow';
import {
  SHELLSORT_CODE,
  SHELL_SEQ_META,
  computeFrobeniusReachable,
  countInversions,
  generateShellSortTrace,
  type ShellSeqId,
} from '../algorithms/shellSortTrace';

const SHELL_PRESETS = [
  {
    id: 'shell-worst',
    label: '经典交错用例（暴露 Shell 序列退化）',
    values: [11, 4, 14, 3, 10, 0, 15, 1, 9, 6, 8, 7, 13, 2, 12, 5],
  },
  {
    id: 'reversed',
    label: '完全逆序（16 元素）',
    values: [16, 15, 14, 13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1],
  },
  {
    id: 'nearly',
    label: '常规乱序（15 元素）',
    values: [14, 6, 11, 2, 15, 8, 3, 12, 5, 9, 1, 13, 7, 4, 10],
  },
];

type ShellProofTab = 'theoremK' | 'frobenius' | 'sequences';

export function ShellSortModule() {
  const [values, setValues] = useState<number[]>(SHELL_PRESETS[0].values);
  const [seqId, setSeqId] = useState<ShellSeqId>('ps');
  const [stepIndex, setStepIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [speedMs, setSpeedMs] = useState(720);

  const [proofTab, setProofTab] = useState<ShellProofTab>('frobenius');
  const [lemmaSorted, setLemmaSorted] = useState(false);
  const [frobG, setFrobG] = useState(3);
  const [frobH, setFrobH] = useState(7);
  const [psPhase, setPsPhase] = useState<'wide' | 'narrow'>('wide');

  const trace = useMemo(() => generateShellSortTrace(values, seqId), [values, seqId]);
  const safeIdx = Math.min(stepIndex, Math.max(0, trace.length - 1));
  const step = trace[safeIdx];
  const initInversions = useMemo(() => Math.max(1, countInversions(values)), [values]);

  const seqRace = useMemo(() => {
    return (['shell', 'ps', 'pratt', 'sedgewick'] as ShellSeqId[]).map((id) => {
      const tr = generateShellSortTrace(values, id);
      const last = tr[tr.length - 1];
      return {
        id,
        name: SHELL_SEQ_META[id].name.split(' ')[0],
        comparisons: last?.comparisons ?? 0,
        moves: last?.moves ?? 0,
        passes: last?.sequence.length ?? 0,
      };
    });
  }, [values]);

  const frob = useMemo(() => computeFrobeniusReachable(frobG, frobH, 39), [frobG, frobH]);

  const matrixRows = useMemo(() => {
    if (!step) return [];
    const d = Math.max(1, step.d);
    const rows: { index: number; value: number; col: number }[][] = [];
    for (let i = 0; i < step.array.length; i += d) {
      const row = [];
      for (let c = 0; c < d && i + c < step.array.length; c++) {
        row.push({ index: i + c, value: step.array[i + c], col: c });
      }
      rows.push(row);
    }
    return rows;
  }, [step]);

  const lemmaX = lemmaSorted ? [2, 3, 4, 5, 8] : [4, 3, 5, 8, 2];
  const lemmaY = lemmaSorted ? [0, 2, 3, 5, 6, 8, 9] : [5, 0, 9, 2, 8, 3, 6];

  return (
    <AlgorithmPageShell
      sectionCode="14-C1 · C2 · C3"
      title="希尔排序：矩阵逐列排序、定理 K 与增量序列"
      subtitle="Shellsort · 递减间隔 · 输入敏感性 · 邮票问题 gh − g − h"
      coreIdea="普通插入排序每次只能让元素挪动一格，遇到远距离逆序对时效率很低。希尔排序的做法是先设一个较大的间隔 d，把一维数组逻辑上排成宽度为 d 的矩阵，对每一列单独做插入排序，让元素先大步跨到大致位置；随后逐步缩小 d 直到 d = 1。真正让这一策略奏效的数学基础是 Knuth 定理 K：做完后续间距的排序后，此前各趟建立起来的有序性不会遭到破坏，而是层层叠加。"
      complexityMetrics={[
        { label: 'Shell 序列 2^k', formula: '\\Omega(n^2)', note: '各项皆为偶数互不互素，交错输入下退化', tone: 'bad' },
        { label: 'PS 序列 2^k − 1', formula: 'O(n^{3/2})', note: '相邻项互素，平均约 O(n^1.25)', tone: 'good' },
        { label: 'Pratt 序列 2^p 3^q', formula: 'O(n\\log^2 n)', note: '每趟耗时均为线性 O(n)，共约 log²n 趟', tone: 'good' },
        { label: 'Sedgewick 序列', formula: 'O(n^{4/3})', note: '平均约 O(n^7/6)，实际综合表现优良', tone: 'good' },
      ]}
      visualization={
        <div className="space-y-5">
          {/* Sequence switcher + presets */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex flex-wrap rounded-xl border border-[var(--border-soft)] bg-[var(--surface-subtle)] p-1">
              {(['ps', 'shell', 'pratt', 'sedgewick'] as ShellSeqId[]).map((id) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    setIsPlaying(false);
                    setSeqId(id);
                    setStepIndex(0);
                  }}
                  className={`rounded-lg px-3 py-2 text-sm font-medium transition ${
                    seqId === id
                      ? 'bg-white text-[var(--algo-accent)] shadow-xs font-semibold'
                      : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                  }`}
                >
                  {SHELL_SEQ_META[id].name}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {SHELL_PRESETS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => {
                    setIsPlaying(false);
                    setValues(p.values);
                    setStepIndex(0);
                  }}
                  className="rounded-lg border border-[var(--border-soft)] bg-white px-3 py-1.5 text-sm text-[var(--ink-secondary)] hover:border-blue-400 hover:text-blue-800 transition"
                >
                  {p.label}
                </button>
              ))}
              <button
                type="button"
                onClick={() => {
                  setIsPlaying(false);
                  const arr = Array.from({ length: 16 }, (_, i) => i).sort(
                    () => Math.random() - 0.5,
                  );
                  setValues(arr);
                  setStepIndex(0);
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-soft)] bg-white px-3 py-1.5 text-sm text-[var(--ink-secondary)] hover:border-blue-400 hover:text-blue-800 transition"
              >
                <Shuffle className="h-3.5 w-3.5" />
                随机数组
              </button>
            </div>
          </div>

          {/* 4-Sequence comparison strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {seqRace.map((r) => {
              const active = r.id === seqId;
              return (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => {
                    setIsPlaying(false);
                    setSeqId(r.id);
                    setStepIndex(0);
                  }}
                  className={`rounded-xl border px-3.5 py-2.5 text-left transition ${
                    active
                      ? 'border-blue-500 bg-blue-50/70'
                      : 'border-[var(--border-soft)] bg-[#f8fbff] hover:border-[var(--border-strong)]'
                  }`}
                >
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-semibold text-[var(--ink-primary)]">{r.name}</span>
                    <span className="font-mono text-xs text-[var(--ink-muted)]">
                      {r.passes} 趟
                    </span>
                  </div>
                  <div className="mt-1 font-mono text-sm text-[var(--ink-secondary)]">
                    比较 <strong className="text-[var(--ink-primary)]">{r.comparisons}</strong> · 移动 {r.moves}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Main Stage */}
          {step && (
            <div className="rounded-2xl border border-[var(--border-soft)] bg-[#f5f8fc] p-5 sm:p-6 space-y-5">
              {/* Increment sequence & Theorem K tracker */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2 text-sm">
                  <span className="text-[var(--ink-secondary)] font-medium">增量序列：</span>
                  {step.sequence.map((inc, idx) => {
                    const isCur = idx === step.passIndex && step.phase !== 'done';
                    const isDone = idx < step.passIndex || step.phase === 'done';
                    return (
                      <span
                        key={inc}
                        className={`rounded-lg px-2.5 py-1 font-mono text-sm border ${
                          isCur
                            ? 'bg-red-600 text-white border-red-700 font-bold shadow-xs'
                            : isDone
                              ? 'bg-blue-100 text-blue-950 border-blue-300 font-semibold'
                              : 'bg-white text-[var(--ink-muted)] border-[var(--border-soft)]'
                        }`}
                      >
                        d={inc}
                      </span>
                    );
                  })}
                </div>

                <div className="flex flex-wrap items-center gap-2 text-sm">
                  <span className="text-[var(--ink-secondary)]">当前同时保持：</span>
                  {step.satisfiedG.length === 0 ? (
                    <span className="text-[var(--ink-muted)] font-mono">尚未完成第一趟</span>
                  ) : (
                    step.satisfiedG.map((g) => (
                      <span
                        key={g}
                        className="inline-flex items-center gap-1 rounded-full bg-blue-50 border border-blue-300 px-2.5 py-0.5 font-mono text-xs font-semibold text-blue-900"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5 text-blue-600" />
                        {g}-有序
                      </span>
                    ))
                  )}
                </div>
              </div>

              {/* Inversion Progress Bar */}
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                  <span className="text-[var(--ink-secondary)]">
                    全局逆序对剩余（插入排序耗时与逆序对数量直接成正比）
                  </span>
                  <span className="font-mono font-bold text-blue-900">
                    {step.inversions} / {initInversions}（比较 {step.comparisons} · 移动 {step.moves}）
                  </span>
                </div>
                <div className="h-3 w-full rounded-full bg-slate-200 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-blue-600 to-red-600 transition-all duration-300"
                    style={{ width: `${(step.inversions / initInversions) * 100}%` }}
                  />
                </div>
              </div>

              {/* Width-d Dynamic Matrix with column pointer arrow */}
              <div className="rounded-xl border border-[var(--border-soft)] bg-white p-4 sm:p-5 space-y-3 overflow-x-auto">
                <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                  <span className="font-semibold text-[var(--ink-primary)] inline-flex items-center gap-2">
                    <Grid className="h-4 w-4 text-[var(--algo-accent)]" />
                    当前逻辑矩阵视图：宽度 d = {step.d} 列（每列高约 {Math.ceil(step.array.length / step.d)}）
                  </span>
                  {step.activeCol !== undefined && (
                    <span className="rounded-lg bg-blue-50 border border-blue-200 px-3 py-1 font-mono text-xs font-semibold text-blue-950">
                      正在对第 {step.activeCol} 列执行插入排序
                    </span>
                  )}
                </div>

                {step.d === 1 ? (
                  <div className="flex flex-wrap gap-2 justify-center py-3">
                    {step.array.map((val, idx) => {
                      const isInserted = step.insertedIndex === idx;
                      const isMoved = step.movedIndices?.includes(idx);
                      return (
                        <div key={idx} className="flex flex-col items-center">
                          <div
                            className={`algo-tile flex h-14 w-14 items-center justify-center rounded-xl border font-mono text-base font-bold ${
                              step.phase === 'done'
                                ? 'bg-blue-600 text-white border-blue-700'
                                : isInserted
                                  ? 'bg-red-600 text-white border-red-700 ring-2 ring-red-300 scale-105'
                                  : isMoved
                                    ? 'bg-red-50 text-red-900 border-red-300'
                                    : 'bg-blue-50 text-blue-900 border-blue-200'
                            }`}
                          >
                            {val}
                          </div>
                          <span className="mt-1 font-mono text-xs text-[var(--ink-muted)]">
                            [{idx}]
                          </span>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="flex flex-col items-center gap-2 py-2">
                    {/* Column header + downward arrow on active column */}
                    <div
                      className="grid gap-2 items-end"
                      style={{ gridTemplateColumns: `repeat(${step.d}, minmax(64px, 72px))` }}
                    >
                      {Array.from({ length: step.d }, (_, col) => (
                        <div key={col} className="flex flex-col items-center">
                          {step.activeCol === col ? (
                            <PointerArrow label={`列 ${col}`} direction="down" tone="blue" />
                          ) : (
                            <span className="font-mono text-xs text-[var(--ink-muted)] py-1">
                              列 {col}
                            </span>
                          )}
                        </div>
                      ))}
                    </div>

                    {/* Matrix rows */}
                    {matrixRows.map((row, rIdx) => (
                      <div
                        key={rIdx}
                        className="grid gap-2"
                        style={{ gridTemplateColumns: `repeat(${step.d}, minmax(64px, 72px))` }}
                      >
                        {row.map((cell) => {
                          const isActiveCol = step.activeCol === cell.col;
                          const isInserted = step.insertedIndex === cell.index;
                          const isMoved = step.movedIndices?.includes(cell.index);

                          let cls = 'bg-slate-50 border-slate-200 text-[var(--ink-primary)]';
                          if (isInserted) {
                            cls =
                              'bg-red-600 text-white border-red-700 ring-2 ring-red-300 scale-105 shadow-xs';
                          } else if (isMoved) {
                            cls = 'bg-red-100 text-red-950 border-red-300';
                          } else if (isActiveCol) {
                            cls = 'bg-blue-600 text-white border-blue-700';
                          } else if (step.phase === 'pass-end') {
                            cls = 'bg-blue-50 text-blue-900 border-blue-300';
                          }

                          return (
                            <div
                              key={cell.index}
                              className={`algo-tile flex flex-col items-center justify-center h-15 rounded-xl border font-mono ${cls}`}
                            >
                              <span className="text-base font-bold leading-none">{cell.value}</span>
                              <span className="text-xs opacity-75 mt-1">[{cell.index}]</span>
                            </div>
                          );
                        })}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Caption */}
              <div className="rounded-xl border border-[var(--border-soft)] bg-white p-4 space-y-2">
                <div className="text-sm font-medium text-blue-800">{step.invariantText}</div>
                <p className="text-base text-[var(--ink-primary)] leading-8">{step.caption}</p>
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
            title="参考代码：shellSort（C++）"
            lines={SHELLSORT_CODE}
            activeLines={step?.codeLines ?? []}
            defaultOpen={false}
          />
        </div>
      }
      explanation={
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-3">
            <h3 className="text-lg font-semibold text-[var(--ink-primary)]">
              理解希尔排序的两个关键问题
            </h3>
            <ul className="list-disc pl-5 space-y-3 leading-8">
              <li>
                <strong>为什么每一列内部选用插入排序，而不是归并或快速排序？</strong>
                因为插入排序具有很好的<strong>输入敏感性</strong>：如果数组里有 <MathFormula tex="I" /> 个逆序对，插入排序的耗时恰好是 <MathFormula tex="O(n + I)" />。前面几趟大间距排序已经把大部分逆序对消除掉了，后续每一列其实几乎有序，插入排序就能接近线性时间快速收尾。
              </li>
              <li>
                <strong>既然最后一趟总要做 1-排序，为什么不一开始就直接做？</strong>
                直接执行 1-排序时，相邻元素交换一次最多只能消除 1 个逆序对；而前期按较大间距 <MathFormula tex="d" /> 排序时，元素一次跨步跳过 <MathFormula tex="d" /> 个位置，可以同时消除多达 <MathFormula tex="2d - 1" /> 个逆序对，从而大幅降低总工作量。
              </li>
            </ul>
          </div>
          <div className="space-y-3">
            <h3 className="text-lg font-semibold text-[var(--ink-primary)]">
              为什么最早的 Shell 序列（2^k）在交错输入下会退化？
            </h3>
            <p className="leading-8">
              可以点击上方的“<strong>经典交错用例</strong>”并切换为 <strong>Shell 原始序列</strong> 来亲自观察。因为序列 <MathFormula tex="\{1, 2, 4, 8, \dots\}" /> 中除 1 以外全是偶数，所以在 <MathFormula tex="d = 8, 4, 2" /> 这几趟排序中，偶数下标的元素只和偶数下标比较，奇数下标的元素只和奇数下标比较，两组元素始终互不接触。
            </p>
            <p className="leading-8">
              于是直到最后一趟 <MathFormula tex="d = 1" /> 开始前，所有较大的数仍整齐地待在偶数位，较小的数仍待在奇数位，留下了 <MathFormula tex="1 + 2 + \cdots + n/2 = \Omega(n^2/4)" /> 个逆序对。问题的根源就在于：序列中相邻两项不互素。
            </p>
          </div>
        </div>
      }
      complexityLab={
        <div className="rounded-2xl border border-[var(--border-soft)] bg-white p-6 space-y-6">
          {/* Sub-tabs */}
          <div className="flex flex-wrap gap-2 border-b border-[var(--border-soft)] pb-3.5">
            {(
              [
                { id: 'frobenius', label: '证明 1 · 邮票问题 x(g,h) = gh−g−h', icon: Coins },
                { id: 'theoremK', label: '证明 2 · 引理 L 与 Knuth 定理 K', icon: Layers },
                { id: 'sequences', label: '证明 3 · PS 序列 O(n^3/2) 与 Pratt / Sedgewick', icon: Grid },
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

          {/* PROOF LAB 1: Frobenius Coin Problem */}
          {proofTab === 'frobenius' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-sm sm:text-base leading-8 text-[var(--ink-secondary)]">
                  根据定理 K，数组在依次做完 <MathFormula tex="g" />-排序与 <MathFormula tex="h" />-排序后，会同时保持 <MathFormula tex="g" />-有序与 <MathFormula tex="h" />-有序。由不等式的传递性，凡是能用非负整数拼出的距离 <MathFormula tex="\Delta = ag + bh" />，相距 <MathFormula tex="\Delta" /> 的两个元素也必然已经有序（绝不可能再构成逆序对）。试着切换下方 <MathFormula tex="(g, h)" /> 组合，观察哪些距离已经彻底没有逆序。
                </p>
                <div className="flex flex-wrap items-center gap-2 text-sm">
                  <button
                    type="button"
                    onClick={() => {
                      setFrobG(2);
                      setFrobH(3);
                    }}
                    className="rounded-lg border border-blue-300 bg-blue-50 px-3 py-1 font-mono text-blue-950 hover:bg-blue-100"
                  >
                    Pratt (2, 3) → x = 1
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setFrobG(3);
                      setFrobH(7);
                    }}
                    className="rounded-lg border border-blue-300 bg-blue-50 px-3 py-1 font-mono text-blue-900 hover:bg-blue-100"
                  >
                    PS (3, 7) → x = 11
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setFrobG(2);
                      setFrobH(4);
                    }}
                    className="rounded-lg border border-red-300 bg-red-50 px-3 py-1 font-mono text-red-900 hover:bg-red-100"
                  >
                    Shell (2, 4) → 不互素
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                <label className="flex items-center gap-3 rounded-xl border border-[var(--border-soft)] bg-[#f8fbff] px-4 py-2.5">
                  <span className="font-mono font-bold text-blue-700 w-14">g = {frobG}</span>
                  <input
                    type="range"
                    min={2}
                    max={9}
                    value={frobG}
                    onChange={(e) => setFrobG(Number(e.target.value))}
                    className="flex-1 h-2 accent-blue-600 cursor-pointer"
                  />
                </label>
                <label className="flex items-center gap-3 rounded-xl border border-[var(--border-soft)] bg-[#f8fbff] px-4 py-2.5">
                  <span className="font-mono font-bold text-red-700 w-14">h = {frobH}</span>
                  <input
                    type="range"
                    min={2}
                    max={9}
                    value={frobH}
                    onChange={(e) => setFrobH(Number(e.target.value))}
                    className="flex-1 h-2 accent-red-600 cursor-pointer"
                  />
                </label>
              </div>

              <div
                className={`rounded-xl border px-4 py-3.5 text-sm sm:text-base leading-8 flex items-start gap-2.5 ${
                  frob.gcd === 1
                    ? 'border-blue-200 bg-blue-50/55 text-blue-950'
                    : 'border-red-200 bg-red-50/60 text-red-950'
                }`}
              >
                {frob.gcd === 1 ? (
                  <CheckCircle2 className="h-5 w-5 shrink-0 mt-1.5 text-blue-600" />
                ) : (
                  <AlertTriangle className="h-5 w-5 shrink-0 mt-1.5 text-red-600" />
                )}
                <div className="space-y-1.5">
                  {frob.gcd === 1 ? (
                    <>
                      <div>
                        <strong>gcd({frobG}, {frobH}) = 1（两者互素）：</strong>
                        根据数论中的邮票问题（Frobenius 数），不能写成 <MathFormula tex={`a\\cdot ${frobG} + b\\cdot ${frobH}`} /> 的最大正整数是{' '}
                        <MathFormula tex={`x(${frobG},${frobH}) = ${frobG}\\times ${frobH} - ${frobG} - ${frobH} = ${frob.frobenius}`} />。
                        这意味着对于任意元素 <code className="font-mono">[i]</code>，它左边距离超过 <strong>{frob.frobenius}</strong> 的所有位置都不可能比它大，因此它账上的逆序对最多只有 {frob.frobenius} 个。
                      </div>
                      <div className="text-sm text-[var(--ink-secondary)]">
                        <strong>直通两大序列复杂度：</strong>
                        在 <strong>Pratt 序列</strong>中，每一趟 <MathFormula tex="d" /> 之前已完成 <MathFormula tex="2d, 3d" /> 排序，列内套用 <MathFormula tex="x(2,3)=1" /> 立即锁定每趟严格线性 <MathFormula tex="O(n)" />；在 <strong>PS 序列</strong>中，正是因为后阶段（<MathFormula tex="h_k \le \sqrt{n}" />）利用相邻互素项的邮票上界 <MathFormula tex="x(h_{k+2}, h_{k+1}) \approx 8h_k^2" />，才能在 <MathFormula tex="\sqrt{n}" /> 处与前阶段精准夹逼出 <MathFormula tex="O(n^{3/2})" />。
                      </div>
                    </>
                  ) : (
                    <>
                      <strong>gcd({frobG}, {frobH}) = {frob.gcd} ≠ 1（两者不互素）：</strong>
                      任何非 {frob.gcd} 倍数的距离都永远无法通过线性组合拼出，所以图上会不断交替出现红色格子（可能存在逆序对），无法给逆序对数量封顶——这正是原始 Shell 序列（2^k）在交错输入下退化为 <MathFormula tex="\Omega(n^2)" /> 的直接原因。
                    </>
                  )}
                </div>
              </div>

              <div className="space-y-2">
                <div className="text-sm text-[var(--ink-secondary)]">
                  距离偏移 Δ = 1..39 覆盖情况（蓝色表示可由 ag + bh 拼出、一定无逆序；红色表示不可拼出、可能存在逆序）
                </div>
                <div className="grid grid-cols-5 sm:grid-cols-10 gap-2">
                  {frob.reachable.slice(1).map((ok, i) => {
                    const dist = i + 1;
                    const isFrobNum = frob.frobenius === dist;
                    return (
                      <div
                        key={dist}
                        className={`flex flex-col items-center justify-center h-13 rounded-lg border font-mono text-sm font-bold ${
                          isFrobNum
                            ? 'bg-red-600 text-white border-red-700 ring-2 ring-red-300'
                            : ok
                              ? 'bg-blue-50 text-blue-900 border-blue-300'
                              : 'bg-red-50 text-red-700 border-red-200'
                        }`}
                      >
                        <span>{dist}</span>
                        {isFrobNum && <span className="text-xs leading-none">max</span>}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* PROOF LAB 2: Lemma L & Theorem K */}
          {proofTab === 'theoremK' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-sm sm:text-base leading-8 text-[var(--ink-secondary)]">
                  <strong>定理 K（Knuth）：</strong>一个已经 <MathFormula tex="g" />-有序的序列，在经过 <MathFormula tex="h" />-排序之后，仍然保持 <MathFormula tex="g" />-有序。
                  为了理解这个看似违背直觉的结论，可以先看下面的<strong>引理 L</strong>：把 <MathFormula tex="h" />-排序矩阵中 <code className="font-mono">[i]</code> 与 <code className="font-mono">[i+g]</code> 所在的两列对齐，原本重叠区逐位满足 <MathFormula tex="X \le Y" />；现在点击按钮分别对两列独立排序，看看不等关系是否依然成立。
                </p>
                <button
                  type="button"
                  onClick={() => setLemmaSorted((v) => !v)}
                  className="rounded-lg bg-[var(--algo-accent)] px-4 py-2 text-sm font-semibold text-white shadow-xs hover:brightness-110 transition"
                >
                  {lemmaSorted ? '恢复排序前状态（X, Y）' : '分别对 X 和 Y 独立排序 → 验证 X′ ≤ Y′'}
                </button>
              </div>

              <div className="rounded-xl border border-[var(--border-soft)] bg-[#f5f8fc] p-5 space-y-5 overflow-x-auto">
                <div className="flex flex-col items-center gap-2.5 min-w-[640px]">
                  <div className="flex items-center gap-2">
                    <span className="w-10 font-mono text-sm font-bold text-blue-800 text-right">
                      {lemmaSorted ? "X'" : 'X'}
                    </span>
                    {[0, 1, 2, 3].map((pad) => (
                      <div key={pad} className="w-14 h-14" />
                    ))}
                    {lemmaX.map((val, idx) => {
                      const inOverlap = idx < 3;
                      return (
                        <div
                          key={idx}
                          className={`algo-tile flex h-14 w-14 items-center justify-center rounded-xl border font-mono text-base font-bold ${
                            inOverlap
                              ? 'bg-blue-600 text-white border-blue-700 ring-2 ring-red-400'
                              : 'bg-blue-50 text-blue-900 border-blue-300'
                          }`}
                        >
                          {val}
                        </div>
                      );
                    })}
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="w-10" />
                    {[0, 1, 2, 3].map((pad) => (
                      <div key={pad} className="w-14" />
                    ))}
                    {[0, 1, 2].map((k) => (
                      <div
                        key={k}
                        className="w-14 text-center font-mono text-lg font-bold text-red-700"
                      >
                        ≤
                      </div>
                    ))}
                    {[3, 4].map((pad) => (
                      <div key={pad} className="w-14" />
                    ))}
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="w-10 font-mono text-sm font-bold text-red-700 text-right">
                      {lemmaSorted ? "Y'" : 'Y'}
                    </span>
                    {lemmaY.map((val, idx) => {
                      const inOverlap = idx >= 4;
                      return (
                        <div
                          key={idx}
                          className={`algo-tile flex h-14 w-14 items-center justify-center rounded-xl border font-mono text-base font-bold ${
                            inOverlap
                              ? 'bg-red-600 text-white border-red-700 ring-2 ring-blue-400'
                              : 'bg-red-50 text-red-900 border-red-300'
                          }`}
                        >
                          {val}
                        </div>
                      );
                    })}
                    {[0, 1].map((pad) => (
                      <div key={pad} className="w-14 h-14" />
                    ))}
                  </div>
                </div>

                <div className="rounded-xl bg-white border border-blue-200 p-4 text-sm sm:text-base text-[var(--ink-secondary)] leading-8 space-y-2">
                  <div className="font-semibold text-blue-950">
                    引理 L 的两行反证法（鸽巢隔离）→ 直推定理 K：
                  </div>
                  <p>
                    <strong>1. 反证假设：</strong>假设分别排序后，重叠区第 <MathFormula tex="k" /> 位出现反超 <MathFormula tex="X'[k] > Y'[k]" />。则 <MathFormula tex="X" /> 中至少有 <MathFormula tex="m - k" /> 个元素 <MathFormula tex="\ge X'[k] > Y'[k]" />，同时 <MathFormula tex="Y" /> 中至少有 <MathFormula tex="k + 1" /> 个元素 <MathFormula tex="\le Y'[k]" />。
                  </p>
                  <p>
                    <strong>2. 鸽巢矛盾并导出定理 K：</strong>上述两组元素无法错开配对，必存在某一原配对 <MathFormula tex="x \le y" /> 同时落在两边，导出 <MathFormula tex="x \ge X'[k] > Y'[k] \ge y" />，矛盾！将引理 L 逐一应用到 <MathFormula tex="h" />-排序矩阵中任意相距 <MathFormula tex="g" /> 的两列，即直接证明 <strong>定理 K</strong>：<MathFormula tex="h" />-排序绝不破坏既有的 <MathFormula tex="g" />-有序性。
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* PROOF LAB 3: PS O(n^{3/2}) Two-Phase Proof + Pratt & Sedgewick */}
          {proofTab === 'sequences' && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h4 className="text-base font-semibold text-[var(--ink-primary)]">
                  PS（Hibbard）序列 <MathFormula tex="O(n^{3/2})" /> 的两阶段夹逼证明
                </h4>
                <div className="inline-flex rounded-lg border border-[var(--border-soft)] bg-[var(--surface-subtle)] p-1">
                  <button
                    type="button"
                    onClick={() => setPsPhase('wide')}
                    className={`rounded-md px-3.5 py-1.5 text-sm font-medium transition ${
                      psPhase === 'wide'
                        ? 'bg-white text-blue-800 shadow-2xs font-semibold'
                        : 'text-[var(--ink-secondary)]'
                    }`}
                  >
                    前阶段：宽而扁（hₖ &gt; √n）
                  </button>
                  <button
                    type="button"
                    onClick={() => setPsPhase('narrow')}
                    className={`rounded-md px-3.5 py-1.5 text-sm font-medium transition ${
                      psPhase === 'narrow'
                        ? 'bg-white text-blue-950 shadow-2xs font-semibold'
                        : 'text-[var(--ink-secondary)]'
                    }`}
                  >
                    后阶段：窄而高（hₖ ≤ √n）
                  </button>
                </div>
              </div>

              {/* Generous zero-overlap SVG Matrix Shape Diagram */}
              <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-center rounded-xl border border-[var(--border-soft)] bg-[#f5f8fc] p-5">
                <div className="md:col-span-5 flex items-center justify-center">
                  <svg viewBox="0 0 380 260" className="w-full max-w-[380px] h-64">
                    {/* Wide-short box: x=14, y=170, w=352, h=54 */}
                    <rect
                      x="14"
                      y="170"
                      width="352"
                      height="54"
                      rx="7"
                      fill={psPhase === 'wide' ? '#2563eb' : '#dbeafe'}
                      stroke={psPhase === 'wide' ? '#1d4ed8' : '#93c5fd'}
                      strokeWidth="1.6"
                    />
                    {/* Square boundary box: x=194, y=104, w=172, h=120 */}
                    <rect
                      x="194"
                      y="104"
                      width="172"
                      height="120"
                      rx="7"
                      fill="#dc2626"
                      fillOpacity="0.82"
                      stroke="#b91c1c"
                      strokeWidth="1.6"
                    />
                    {/* Tall-narrow box: x=280, y=14, w=86, h=210 */}
                    <rect
                      x="280"
                      y="14"
                      width="86"
                      height="210"
                      rx="7"
                      fill={psPhase === 'narrow' ? '#1e3a8a' : '#bfdbfe'}
                      fillOpacity={psPhase === 'narrow' ? '0.96' : '0.92'}
                      stroke={psPhase === 'narrow' ? '#172554' : '#60a5fa'}
                      strokeWidth="1.6"
                    />

                    {/* Labels strictly inside visible non-overlapping zones */}
                    <text
                      x="104"
                      y="202"
                      fontSize="14.5"
                      fontWeight="700"
                      textAnchor="middle"
                      fill={psPhase === 'wide' ? '#ffffff' : '#1e3a8a'}
                      fontFamily="Consolas, 'SimSun', monospace"
                    >
                      宽而扁 hₖ &gt; √n
                    </text>

                    <text
                      x="236"
                      y="134"
                      fontSize="14"
                      fontWeight="700"
                      textAnchor="middle"
                      fill="#ffffff"
                      fontFamily="Consolas, 'SimSun', monospace"
                    >
                      分界
                    </text>
                    <text
                      x="236"
                      y="156"
                      fontSize="14"
                      fontWeight="700"
                      textAnchor="middle"
                      fill="#ffffff"
                      fontFamily="Consolas, 'SimSun', monospace"
                    >
                      √n×√n
                    </text>

                    <text
                      x="323"
                      y="56"
                      fontSize="14.5"
                      fontWeight="700"
                      textAnchor="middle"
                      fill={psPhase === 'narrow' ? '#ffffff' : '#1e3a8a'}
                      fontFamily="Consolas, 'SimSun', monospace"
                    >
                      窄而高
                    </text>
                    <text
                      x="323"
                      y="80"
                      fontSize="14"
                      fontWeight="700"
                      textAnchor="middle"
                      fill={psPhase === 'narrow' ? '#ffffff' : '#1e3a8a'}
                      fontFamily="Consolas, 'SimSun', monospace"
                    >
                      hₖ≤√n
                    </text>

                    <text x="190" y="248" fontSize="14" textAnchor="middle" fill="#334866">
                      ← 宽度 hₖ 增大 ｜ 高度 n/hₖ 向上增大 ↑
                    </text>
                  </svg>
                </div>

                <div className="md:col-span-7 rounded-xl bg-white border border-[var(--border-soft)] p-5 text-sm sm:text-base leading-8 space-y-2.5">
                  {psPhase === 'wide' ? (
                    <>
                      <div className="font-semibold text-blue-900">
                        前阶段（<MathFormula tex="h_k > \sqrt{n}" />，矩阵宽而扁）：
                      </div>
                      <p className="text-[var(--ink-secondary)]">
                        这个阶段还不需要用到邮票问题，哪怕对每一列直接按最坏情况的插入排序来估计也足够快。因为列数 <MathFormula tex="h_k" /> 很大，每一列的高度 <MathFormula tex="n / h_k" /> 非常矮，单列最多耗时 <MathFormula tex="O((n/h_k)^2)" />，乘以 <MathFormula tex="h_k" /> 列合计 <MathFormula tex="O(n^2 / h_k)" />。由于 <MathFormula tex="h_k" /> 近似以 2 为公比递减，所有趟次加起来是一个等比数列，由最大的那一项主导：
                      </p>
                      <MathFormula
                        display
                        tex="\sum_{k > t/2} O\!\left(\frac{n^2}{h_k}\right) = O\!\left(\frac{n^2}{h_{t/2+1}}\right) = O\!\left(\frac{n^2}{\sqrt{n}}\right) = O(n^{3/2})"
                      />
                    </>
                  ) : (
                    <>
                      <div className="font-semibold text-blue-950">
                        后阶段（<MathFormula tex="h_k \le \sqrt{n}" />，矩阵窄而高）：
                      </div>
                      <p className="text-[var(--ink-secondary)]">
                        进入后阶段时，数组已经做过前面相邻且互素的 <MathFormula tex="h_{k+2}" /> 与 <MathFormula tex="h_{k+1}" /> 两趟排序。因 PS 序列近似翻倍，有 <MathFormula tex="h_{k+2} \approx 4h_k,\; h_{k+1} \approx 2h_k \implies x(h_{k+2}, h_{k+1}) \approx 8h_k^2" />；再除以当前列步长 <MathFormula tex="h_k" />，每列内每个元素账上的逆序对至多 <MathFormula tex="\le 8h_k" /> 个。于是本趟总耗时不超过 <MathFormula tex="O(n \cdot h_k)" />，按等比数列求和依然由分界处的最大项主导：
                      </p>
                      <MathFormula
                        display
                        tex="\sum_{k \le t/2} O(n \cdot h_k) = O(n \cdot h_{t/2}) = O(n \cdot \sqrt{n}) = O(n^{3/2})"
                      />
                    </>
                  )}
                </div>
              </div>

              {/* Pratt & Sedgewick cards */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm sm:text-base leading-8">
                <div className="rounded-xl border border-blue-200 bg-blue-50/45 p-5 space-y-2">
                  <div className="font-semibold text-blue-950">
                    Pratt 序列 <MathFormula tex="\{2^p 3^q\}" />：为何每一趟只需线性 <MathFormula tex="O(n)" />？
                  </div>
                  <p className="text-[var(--ink-secondary)]">
                    在执行间距为 <MathFormula tex="d" /> 的那一趟排序之前，序列里排在它前面的 <MathFormula tex="3d" /> 与 <MathFormula tex="2d" /> 必然已经排过序了。因此在宽度为 <MathFormula tex="d" /> 的矩阵中，每一列内部都已经同时具备 3-有序和 2-有序。套用邮票公式 <MathFormula tex="x(2, 3) = 2\times 3 - 2 - 3 = 1" />，每个元素在列内至多只有 1 个逆序对。于是每趟严格耗时 <MathFormula tex="O(n)" />，乘以总趟数 <MathFormula tex="\log_2 n \cdot \log_3 n" /> 即得 <MathFormula tex="O(n\log^2 n)" />。
                  </p>
                </div>

                <div className="rounded-xl border border-red-200 bg-red-50/40 p-5 space-y-2">
                  <div className="font-semibold text-red-950">
                    Sedgewick 序列（1986）：兼顾趟数与逆序抑制
                  </div>
                  <p className="text-[var(--ink-secondary)]">
                    由 <MathFormula tex="\{9\cdot 4^k - 9\cdot 2^k + 1\} \cup \{4^k - 3\cdot 2^k + 1\}" /> 两组数交错合并而成（<code className="font-mono text-sm">1, 5, 19, 41, 109, 209, ...</code>）。它既保持了像 PS 序列那样只有 <MathFormula tex="O(\log n)" /> 趟的精简趟数，又具备接近 Pratt 序列的逆序消除能力，最坏情况达到 <MathFormula tex="O(n^{4/3})" />，平均情况约为 <MathFormula tex="O(n^{7/6})" />。
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
      }
    />
  );
}
