import { useMemo, useState } from 'react';
import {
  Plus,
  Search,
  Trash2,
  RefreshCw,
  RotateCcw,
  Hash,
  AlertTriangle,
  CheckCircle2,
} from 'lucide-react';
import { AlgorithmPageShell } from '../../../components/common/AlgorithmPageShell';
import { PlaybackBar } from '../../../components/common/PlaybackBar';
import { CodePanel } from '../../../components/common/CodePanel';
import { MathFormula } from '../../../components/common/MathFormula';
import { PointerArrow } from '../../../components/common/PointerArrow';
import {
  HASHTABLE_CODE,
  HASH_LAZY_PRESETS,
  birthdayCollisionProb,
  buildSeededSnapshot,
  createEmptySnapshot,
  cyclicShiftHashCode,
  expectedProbes,
  generateHashLazyTrace,
  naiveSumHashCode,
  type HashBucket,
  type HashCodePanelKey,
  type HashOp,
  type HashTableSnapshot,
} from '../algorithms/hashLazyTrace';

type HashLabMode = 'division' | 'mad' | 'poly';

function gcd(a: number, b: number): number {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y !== 0) {
    const t = x % y;
    x = y;
    y = t;
  }
  return x || 1;
}

export function HashTableLazyModule() {
  const defaultPreset = HASH_LAZY_PRESETS[0];

  const [baseSnapshot, setBaseSnapshot] = useState<HashTableSnapshot>(() =>
    createEmptySnapshot(defaultPreset.initialM),
  );
  const [ops, setOps] = useState<HashOp[]>(defaultPreset.ops);
  const [activePresetId, setActivePresetId] = useState<string | null>(defaultPreset.id);
  const [keyInput, setKeyInput] = useState('48');
  const [stepIndex, setStepIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [speedMs, setSpeedMs] = useState(900);
  const [manualCodeTab, setManualCodeTab] = useState<HashCodePanelKey | null>(null);

  // Hash code & compression mini-lab state
  const [hashLabMode, setHashLabMode] = useState<HashLabMode>('poly');
  const [divPeriod, setDivPeriod] = useState(6);
  const [divM, setDivM] = useState(12);
  const [madA, setMadA] = useState(5);
  const [madB, setMadB] = useState(3);
  const [madM, setMadM] = useState(11);
  const [strA, setStrA] = useState('Tom Marvolo Riddle');
  const [strB, setStrB] = useState('I am Lord Voldemort');
  const [normalizeAnagram, setNormalizeAnagram] = useState(true);
  const [polyM, setPolyM] = useState(101);

  // Proof lab state
  const [bpM, setBpM] = useState(365);
  const [bpN, setBpN] = useState(23);
  const [lambdaVal, setLambdaVal] = useState(0.5);

  const traceResult = useMemo(
    () => generateHashLazyTrace(baseSnapshot, ops),
    [baseSnapshot, ops],
  );
  const trace = traceResult.steps;
  const safeIdx = Math.min(stepIndex, Math.max(0, trace.length - 1));
  const step = trace[safeIdx];

  const loadPreset = (presetId: string) => {
    const preset = HASH_LAZY_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    setIsPlaying(false);
    setActivePresetId(preset.id);
    setManualCodeTab(null);
    const snap = preset.seedKeys
      ? buildSeededSnapshot(preset.initialM, preset.seedKeys)
      : createEmptySnapshot(preset.initialM);
    setBaseSnapshot(snap);
    setOps(preset.ops);
    setStepIndex(0);
  };

  const resetEmpty = (newM: number) => {
    setIsPlaying(false);
    setActivePresetId(null);
    setManualCodeTab(null);
    setBaseSnapshot(createEmptySnapshot(newM));
    setOps([]);
    setStepIndex(0);
  };

  const runInteractiveOp = (kind: 'put' | 'get' | 'remove' | 'rehash') => {
    const parsed = Number(keyInput.trim());
    if (kind !== 'rehash' && (!Number.isInteger(parsed) || parsed < 0 || parsed > 999)) {
      return;
    }
    setIsPlaying(false);
    setActivePresetId(null);
    setManualCodeTab(null);
    setBaseSnapshot(traceResult.finalSnapshot);
    const nextOp: HashOp = kind === 'rehash' ? { kind: 'rehash' } : { kind, key: parsed };
    setOps([nextOp]);
    setStepIndex(0);
  };

  // Visual sizing constants for bucket strip
  const colStep = 72; // 62px bucket + 10px gap
  const svgWidth = Math.max(1, step.M) * colStep;

  const bucketBoxStyle = (b: HashBucket, isActive: boolean, isProbed: boolean) => {
    const ring = isActive
      ? 'ring-3 ring-red-500 ring-offset-2 scale-[1.04]'
      : isProbed
        ? 'ring-2 ring-blue-400/80 ring-offset-1'
        : '';
    if (b.state === 'occupied') {
      return `bg-blue-600 text-white border-blue-700 shadow-xs ${ring}`;
    }
    if (b.state === 'tombstone') {
      return `bg-red-50 text-red-800 border-2 border-dashed border-red-400 ${ring}`;
    }
    return `bg-slate-50 text-slate-400 border-slate-200 ${ring}`;
  };

  // Hash lab derived computations
  const divKeys = useMemo(
    () => Array.from({ length: 8 }, (_, i) => i * divPeriod),
    [divPeriod],
  );
  const divBucketMap = useMemo(() => {
    const map: number[][] = Array.from({ length: divM }, () => []);
    for (const k of divKeys) {
      map[k % divM].push(k);
    }
    return map;
  }, [divKeys, divM]);

  const madConsecutive = [0, 1, 2, 3, 4, 5];
  const madMapped = useMemo(
    () =>
      madConsecutive.map((k) => ({
        k,
        divSlot: k % madM,
        madSlot: ((madA * k + madB) % madM + madM) % madM,
      })),
    [madA, madB, madM],
  );

  const polyComparison = useMemo(() => {
    const norm = (s: string) =>
      normalizeAnagram ? s.toLowerCase().replace(/[^a-z0-9]/g, '') : s;
    const effA = norm(strA);
    const effB = norm(strB);
    const sumA = naiveSumHashCode(effA);
    const sumB = naiveSumHashCode(effB);
    const polyA = cyclicShiftHashCode(effA);
    const polyB = cyclicShiftHashCode(effB);
    return {
      effA,
      effB,
      sumA,
      sumB,
      sumCollide: sumA === sumB,
      polyA,
      polyB,
      polyBucketA: polyA.hash % polyM,
      polyBucketB: polyB.hash % polyM,
      polyCollide: polyA.hash === polyB.hash,
    };
  }, [strA, strB, normalizeAnagram, polyM]);

  // Proof Lab: Birthday Paradox SVG curve points
  const bpCurve = useMemo(() => {
    const maxN = Math.min(bpM, Math.max(60, Math.round(Math.sqrt(bpM) * 3.8)));
    const pts: { n: number; p: number }[] = [];
    for (let n = 1; n <= maxN; n++) {
      pts.push({ n, p: birthdayCollisionProb(bpM, n) });
    }
    const halfN = pts.find((pt) => pt.p >= 0.5)?.n ?? maxN;
    const currP = birthdayCollisionProb(bpM, bpN);
    return { maxN, pts, halfN, currP };
  }, [bpM, bpN]);

  // Proof Lab: Load factor curves (enlarged 680 x 325)
  const probeStats = useMemo(() => expectedProbes(lambdaVal), [lambdaVal]);
  const curveGeometry = useMemo(() => {
    const w = 680;
    const h = 325;
    const padL = 74;
    const padR = 26;
    const padT = 26;
    const padB = 54;
    const plotW = w - padL - padR;
    const plotH = h - padT - padB;
    const yMax = 10;

    const toX = (lam: number) => padL + ((lam - 0.05) / 0.9) * plotW;
    const toY = (val: number) => padT + plotH - (Math.min(yMax, val) / yMax) * plotH;

    const samples: number[] = [];
    for (let i = 5; i <= 95; i += 2) samples.push(i / 100);

    const buildPath = (fn: (lam: number) => number) =>
      samples
        .map((lam, idx) => {
          const v = fn(lam);
          return `${idx === 0 ? 'M' : 'L'} ${toX(lam).toFixed(1)} ${toY(v).toFixed(1)}`;
        })
        .join(' ');

    return {
      w,
      h,
      padL,
      padR,
      padT,
      padB,
      plotW,
      plotH,
      yMax,
      toX,
      toY,
      paths: {
        linearUnsucc: buildPath((l) => expectedProbes(l).linearUnsucc),
        linearSucc: buildPath((l) => expectedProbes(l).linearSucc),
        uniformUnsucc: buildPath((l) => expectedProbes(l).uniformUnsucc),
        uniformSucc: buildPath((l) => expectedProbes(l).uniformSucc),
        chainingSucc: buildPath((l) => expectedProbes(l).chainingSucc),
      },
    };
  }, []);

  const displayedCodeKey: HashCodePanelKey = manualCodeTab ?? step.codePanel;
  const displayedActiveLines =
    manualCodeTab && manualCodeTab !== step.codePanel ? [] : step.codeLines;

  const liveLoad = step.M > 0 ? step.N / step.M : 0;
  const effectiveLoad = step.M > 0 ? step.U / step.M : 0;
  const tombstoneCount = Math.max(0, step.U - step.N);

  return (
    <AlgorithmPageShell
      sectionCode="09-A · B · C2–C4"
      title="封闭散列：散列函数、懒惰删除与重散列"
      subtitle="Hashtable<K,V> · 空宅/故居/非空三态 · 单趟双阶段查找 · 重散列"
      coreIdea="散列表通过散列函数把关键码直接映射到长度为 M 的桶数组下标，争取以常数期望时间完成查找、插入与删除。在封闭散列（开放定址）中，所有冲突都在桶数组内部沿着试探链排解。为了既不破坏相交试探链的连通性，又不让删除操作过于复杂，我们为每个桶增设 used 标记区分「空宅、故居、非空」三种状态；查找时用双指针 _s 与 _r 一趟扫完，当有效装填因子 U/M 超过 50% 时触发重散列以保持常数级效率。"
      complexityMetrics={[
        {
          label: '期望查找 / 插入 / 删除',
          formula: 'O(1)',
          note: '维持 U/M ≤ 0.5 时线性试探成功查找期望不超过 1.5 次',
          tone: 'good',
        },
        {
          label: '单次重散列耗时',
          formula: 'O(M)',
          note: '新表长取 primeNLT(4N)，旧表存活词条逐一重算地址迁入',
          tone: 'warn',
        },
        {
          label: '分摊重散列开销',
          formula: 'O(1)',
          note: '重散列后 U = N ≤ M/4，至少再经历 M/4 次新增空宅占用才会再次触发',
          tone: 'good',
        },
        {
          label: '空间开销',
          formula: 'O(M)',
          note: '桶数组连续排布，线性试探步长为 1，缓存局部性优异',
          tone: 'good',
        },
      ]}
      visualization={
        <div className="space-y-5">
          {/* Preset Scenarios */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              {HASH_LAZY_PRESETS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  title={p.hint}
                  onClick={() => loadPreset(p.id)}
                  className={`rounded-lg border px-3 py-1.5 text-sm font-medium transition ${
                    activePresetId === p.id
                      ? 'border-[var(--algo-accent)] bg-blue-50 text-blue-900 shadow-2xs'
                      : 'border-[var(--border-soft)] bg-white text-[var(--ink-secondary)] hover:border-blue-400 hover:text-blue-800'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-1.5 text-xs">
              <span className="text-[var(--ink-muted)] mr-1">清空重建 M =</span>
              {[5, 7, 11, 13].map((mVal) => (
                <button
                  key={mVal}
                  type="button"
                  onClick={() => resetEmpty(mVal)}
                  className="inline-flex items-center gap-1 rounded-md border border-[var(--border-soft)] bg-white px-2.5 py-1 font-mono text-xs text-[var(--ink-secondary)] hover:border-blue-400 hover:text-blue-800 transition"
                >
                  {mVal}
                </button>
              ))}
            </div>
          </div>

          {/* Live Interactive Operations Bar */}
          <div className="flex flex-wrap items-center gap-2.5 rounded-xl border border-[var(--border-soft)] bg-[var(--surface-subtle)] px-3.5 py-2.5 text-sm">
            <span className="text-[var(--ink-secondary)] font-medium shrink-0">
              交互操作（基于当前终态）：
            </span>
            <input
              type="number"
              min={0}
              max={999}
              value={keyInput}
              onChange={(e) => setKeyInput(e.target.value)}
              className="w-24 rounded-lg border border-[var(--border-soft)] bg-white px-2.5 py-1.5 font-mono text-sm text-[var(--ink-primary)] focus:border-blue-500 focus:outline-none"
              aria-label="待操作关键码"
            />
            <button
              type="button"
              onClick={() => runInteractiveOp('put')}
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-3 py-1.5 text-sm font-medium text-white hover:bg-blue-800 transition"
            >
              <Plus className="h-3.5 w-3.5" />
              put 插入
            </button>
            <button
              type="button"
              onClick={() => runInteractiveOp('get')}
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-blue-700 transition"
            >
              <Search className="h-3.5 w-3.5" />
              get 查找
            </button>
            <button
              type="button"
              onClick={() => runInteractiveOp('remove')}
              className="inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-red-700 transition"
            >
              <Trash2 className="h-3.5 w-3.5" />
              remove 懒删
            </button>
            <button
              type="button"
              onClick={() => runInteractiveOp('rehash')}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-white px-3 py-1.5 text-sm font-medium text-[var(--ink-primary)] hover:bg-blue-50 hover:border-blue-400 transition"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              rehash 重散列
            </button>
          </div>

          {/* Live Gauges: M, N, U, lambda = N/M, effective U/M */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <div className="rounded-xl border border-[var(--border-soft)] bg-[#f8fbff] px-3.5 py-2.5">
              <div className="text-xs text-[var(--ink-muted)]">桶数组容量 M / 当前操作</div>
              <div className="mt-1 flex items-baseline justify-between gap-2">
                <span className="font-mono text-lg font-bold text-[var(--ink-primary)]">
                  M = {step.M}
                </span>
                <span className="rounded-md bg-blue-50 border border-blue-200 px-2 py-0.5 font-mono text-xs font-semibold text-blue-800">
                  {step.opLabel}
                </span>
              </div>
            </div>

            <div className="rounded-xl border border-[var(--border-soft)] bg-[#f8fbff] px-3.5 py-2.5">
              <div className="flex items-center justify-between text-xs text-[var(--ink-muted)]">
                <span>存活词条 N（实际装填）</span>
                <span className="font-mono font-semibold text-blue-700">
                  <MathFormula tex={`\\lambda = ${(liveLoad * 100).toFixed(1)}\\%`} />
                </span>
              </div>
              <div className="mt-1 font-mono text-base font-bold text-[var(--ink-primary)]">
                N = {step.N} / {step.M}
              </div>
              <div className="mt-1.5 h-2 w-full rounded-full bg-slate-200 overflow-hidden">
                <div
                  className="h-full bg-blue-600 transition-all duration-300"
                  style={{ width: `${Math.min(100, liveLoad * 100)}%` }}
                />
              </div>
            </div>

            <div
              className={`rounded-xl border px-3.5 py-2.5 ${
                step.U * 2 > step.M
                  ? 'border-red-300 bg-red-50/50'
                  : 'border-[var(--border-soft)] bg-[#f8fbff]'
              }`}
            >
              <div className="flex items-center justify-between text-xs text-[var(--ink-muted)]">
                <span>曾用桶数 U（有效装填）</span>
                <span
                  className={`font-mono font-semibold ${
                    step.U * 2 > step.M ? 'text-red-700' : 'text-blue-700'
                  }`}
                >
                  {(effectiveLoad * 100).toFixed(1)}%
                </span>
              </div>
              <div className="mt-1 flex items-baseline justify-between">
                <span className="font-mono text-base font-bold text-[var(--ink-primary)]">
                  U = {step.U} / {step.M}
                </span>
                <span className="text-xs text-[var(--ink-muted)]">阈值 50%</span>
              </div>
              <div className="relative mt-1.5 h-2 w-full rounded-full bg-slate-200 overflow-hidden">
                <div
                  className={`h-full transition-all duration-300 ${
                    step.U * 2 > step.M ? 'bg-red-600' : 'bg-blue-500'
                  }`}
                  style={{ width: `${Math.min(100, effectiveLoad * 100)}%` }}
                />
                <div
                  className="absolute top-0 bottom-0 w-0.5 bg-slate-700/70"
                  style={{ left: '50%' }}
                  title="50% 重散列阈值"
                />
              </div>
            </div>

            <div className="rounded-xl border border-[var(--border-soft)] bg-[#f8fbff] px-3.5 py-2.5">
              <div className="text-xs text-[var(--ink-muted)]">故居（墓碑）数量 U − N</div>
              <div className="mt-1 flex items-baseline justify-between">
                <span className="font-mono text-lg font-bold text-red-700">
                  {tombstoneCount} 个
                </span>
                {step.homeBucket !== undefined && step.targetKey !== undefined && (
                  <span className="font-mono text-xs text-[var(--ink-secondary)]">
                    hash({step.targetKey}) = {step.homeBucket}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Legend */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border-soft)] bg-[#f8fbff] px-4 py-2.5 text-sm">
            <div className="flex flex-wrap items-center gap-4">
              <span className="inline-flex items-center gap-1.5">
                <span className="inline-flex h-5 w-5 items-center justify-center rounded border border-slate-300 bg-slate-50 font-mono text-xs text-slate-400">
                  x
                </span>
                <span className="text-[var(--ink-secondary)]">空宅（未用）</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="inline-flex h-5 w-5 items-center justify-center rounded border border-dashed border-red-500 bg-red-50 font-mono text-xs font-bold text-red-700">
                  +
                </span>
                <span className="text-[var(--ink-secondary)]">故居（懒删墓碑）</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="inline-flex h-5 w-5 items-center justify-center rounded bg-blue-600 font-mono text-xs font-bold text-white">
                  *
                </span>
                <span className="text-[var(--ink-secondary)]">非空（存活词条）</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-3 w-3 rounded-full bg-blue-700" />
                <span className="text-[var(--ink-secondary)]">
                  <code className="font-mono">_s</code> 首个可插入空位
                </span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-3 w-3 rounded-full bg-red-600" />
                <span className="text-[var(--ink-secondary)]">
                  <code className="font-mono">_r</code> 命中或探测终点
                </span>
              </span>
            </div>

            {step.probedIndices.length > 0 && (
              <div className="font-mono text-xs text-[var(--ink-secondary)]">
                本次试探链：
                <span className="font-semibold text-blue-800">
                  {step.probedIndices.map((idx) => `[${idx}]`).join(' → ')}
                </span>
              </div>
            )}
          </div>

          {/* Main Visual Stage */}
          <div className="rounded-2xl border border-[var(--border-soft)] bg-[#f5f8fc] px-4 sm:px-6 py-6 space-y-5">
            {/* Old Table Migration Banner during rehash() */}
            {step.oldTable && (
              <div className="rounded-xl border border-red-200 bg-red-50/50 p-4 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                  <span className="font-semibold text-red-950">
                    旧桶数组 <code className="font-mono">ht0[0..{step.oldTable.M - 1}]</code>（正逐一迁移存活词条，自动抛弃故居）
                  </span>
                  <span className="font-mono text-xs text-red-800">
                    旧表长 {step.oldTable.M} → 新表长 {step.M}
                  </span>
                </div>
                <div className="overflow-x-auto pb-1">
                  <div className="flex items-center gap-2 min-w-max">
                    {step.oldTable.buckets.map((ob) => {
                      const isMigrating = step.oldTable?.migratingIndex === ob.index;
                      const isDone = step.oldTable?.migratedIndices.includes(ob.index);
                      return (
                        <div key={ob.index} className="flex flex-col items-center w-[58px] shrink-0">
                          <span className="font-mono text-xs text-red-800/80 mb-1">
                            [{ob.index}]
                          </span>
                          <div
                            className={`flex h-[48px] w-[58px] items-center justify-center rounded-lg border font-mono text-sm font-bold transition ${
                              isMigrating
                                ? 'bg-blue-700 text-white border-blue-800 ring-2 ring-red-500 ring-offset-1'
                                : isDone
                                  ? 'bg-blue-100/70 text-blue-700/60 border-blue-200 line-through'
                                  : ob.state === 'occupied'
                                    ? 'bg-white text-blue-800 border-blue-300'
                                    : ob.state === 'tombstone'
                                      ? 'bg-red-100/60 text-red-700/70 border-dashed border-red-300'
                                      : 'bg-white/60 text-slate-300 border-slate-200'
                            }`}
                          >
                            {ob.key !== null ? ob.key : ob.state === 'tombstone' ? '+' : 'x'}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* Probe Hop Arcs SVG (height 64) + Bucket Array + Synchronized used[] + Dual Pointers */}
            <div className="overflow-x-auto pb-2">
              <div className="mx-auto flex flex-col items-center" style={{ width: Math.max(svgWidth, 360) }}>
                {/* Probe Hop Arcs */}
                <div className="h-16 w-full">
                  {step.probedIndices.length > 0 && (
                    <svg width={svgWidth} height="64" viewBox={`0 0 ${svgWidth} 64`} className="overflow-visible">
                      <defs>
                        <marker id="hash-hop-arrow" markerWidth="7" markerHeight="7" refX="5.5" refY="3.5" orient="auto">
                          <path d="M 0 1 L 6.5 3.5 L 0 6 z" fill="#1d4ed8" />
                        </marker>
                        <marker id="hash-wrap-arrow" markerWidth="7" markerHeight="7" refX="5.5" refY="3.5" orient="auto">
                          <path d="M 0 1 L 6.5 3.5 L 0 6 z" fill="#dc2626" />
                        </marker>
                        <marker id="hash-home-arrow" markerWidth="7" markerHeight="7" refX="5.5" refY="3.5" orient="auto">
                          <path d="M 0 1 L 6.5 3.5 L 0 6 z" fill="#dc2626" />
                        </marker>
                      </defs>
                      {/* Home entry drop arrow */}
                      {step.homeBucket !== undefined && (
                        <g>
                          <text
                            x={step.homeBucket * colStep + colStep / 2}
                            y={16}
                            textAnchor="middle"
                            fontSize="14.5"
                            fontWeight="700"
                            fill="#b91c1c"
                            fontFamily="Consolas, 'SimSun', monospace"
                          >
                            起点 {step.homeBucket}
                          </text>
                          <line
                            x1={step.homeBucket * colStep + colStep / 2}
                            y1={22}
                            x2={step.homeBucket * colStep + colStep / 2}
                            y2={56}
                            stroke="#dc2626"
                            strokeWidth="2.4"
                            markerEnd="url(#hash-home-arrow)"
                          />
                        </g>
                      )}
                      {/* Consecutive probe hops */}
                      {step.probedIndices.slice(0, -1).map((fromIdx, i) => {
                        const toIdx = step.probedIndices[i + 1];
                        const x1 = fromIdx * colStep + colStep / 2;
                        const x2 = toIdx * colStep + colStep / 2;
                        const wraps = toIdx < fromIdx;
                        const midX = (x1 + x2) / 2;
                        const ctrlY = wraps ? 4 : 30;
                        return (
                          <g key={`${fromIdx}-${toIdx}-${i}`}>
                            <path
                              d={`M ${x1} 60 Q ${midX} ${ctrlY} ${x2} 60`}
                              fill="none"
                              stroke={wraps ? '#dc2626' : '#1d4ed8'}
                              strokeWidth="2.4"
                              strokeDasharray={wraps ? '6 3' : undefined}
                              markerEnd={wraps ? 'url(#hash-wrap-arrow)' : 'url(#hash-hop-arrow)'}
                            />
                            {!wraps ? (
                              <text
                                x={midX}
                                y={34}
                                textAnchor="middle"
                                fontSize="14"
                                fontWeight="700"
                                fill="#1d4ed8"
                                fontFamily="Consolas, 'SimSun', monospace"
                              >
                                +1
                              </text>
                            ) : (
                              <text
                                x={midX}
                                y={15}
                                textAnchor="middle"
                                fontSize="13.5"
                                fontWeight="700"
                                fill="#b91c1c"
                                fontFamily="Consolas, 'SimSun', monospace"
                              >
                                回绕 mod M
                              </text>
                            )}
                          </g>
                        );
                      })}
                    </svg>
                  )}
                </div>

                {/* Row header + Bucket Array */}
                <div className="flex items-start justify-center gap-2.5">
                  {step.buckets.map((b) => {
                    const isActive = step.activeIndex === b.index;
                    const isProbed = step.probedIndices.includes(b.index);
                    const isS = step.sPtr === b.index;
                    const isR = step.rPtr === b.index;

                    return (
                      <div key={b.index} className="flex flex-col items-center w-[62px] shrink-0">
                        {/* Bucket index */}
                        <span className="mb-1 font-mono text-xs text-[var(--ink-muted)]">
                          [{b.index}]
                        </span>

                        {/* Bucket cell ht[i] */}
                        <div
                          className={`algo-tile relative flex flex-col h-[62px] w-[62px] items-center justify-center rounded-xl border select-none ${bucketBoxStyle(
                            b,
                            isActive,
                            isProbed,
                          )}`}
                        >
                          {b.state === 'occupied' ? (
                            <>
                              <span className="font-mono text-lg font-bold leading-none">
                                {b.key}
                              </span>
                              <span className="mt-1 text-xs opacity-90 leading-none">
                                非空*
                              </span>
                            </>
                          ) : b.state === 'tombstone' ? (
                            <>
                              <span className="font-mono text-lg font-bold leading-none">+</span>
                              <span className="mt-1 text-xs font-medium leading-none">
                                故居
                              </span>
                            </>
                          ) : (
                            <>
                              <span className="font-mono text-base leading-none">x</span>
                              <span className="mt-1 text-xs leading-none">空宅</span>
                            </>
                          )}
                        </div>

                        {/* Synchronized used[i] bit strip */}
                        <div
                          className={`mt-1.5 flex h-6 w-[62px] items-center justify-center rounded-md border font-mono text-xs font-semibold ${
                            b.state === 'tombstone'
                              ? 'border-red-300 bg-red-50 text-red-800'
                              : b.used
                                ? 'border-blue-300 bg-blue-50 text-blue-800'
                                : 'border-slate-200 bg-white text-slate-400'
                          }`}
                          title={`used[${b.index}] = ${b.used}`}
                        >
                          {b.used ? 'u:1' : 'u:0'}
                        </div>

                        {/* Dual Pointer Arrows (_s and _r) */}
                        <div className="mt-1.5 flex flex-col items-center gap-1 min-h-[62px]">
                          {isS && isR ? (
                            <PointerArrow
                              label="_s = _r"
                              tone={step.outcome === 'hit' ? 'blue' : 'teal'}
                              sublabel={step.outcome === 'hit' ? '直接命中' : '空位/终点'}
                            />
                          ) : (
                            <>
                              {isS && (
                                <PointerArrow label="_s" tone="blue" sublabel="锁定空位" />
                              )}
                              {isR && (
                                <PointerArrow
                                  label="_r"
                                  tone={step.outcome === 'hit' ? 'blue' : 'rose'}
                                  sublabel={step.outcome === 'hit' ? '命中' : '继续探测'}
                                />
                              )}
                            </>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Step Caption */}
            <div className="rounded-xl border border-[var(--border-soft)] bg-white p-4 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                <span className="font-semibold text-blue-800">
                  当前操作：{step.opLabel}
                  {step.phase === 'phase1' && ' · 第一阶段（寻找首个空位 _s）'}
                  {step.phase === 'phase2' && ' · 第二阶段（_s 锁定首个空位，_r 越过故居继续查重）'}
                  {step.phase === 'rehash-move' && ' · 重散列迁移中'}
                </span>
                {step.outcome === 'hit' && (
                  <span className="inline-flex items-center gap-1 text-blue-700 font-medium">
                    <CheckCircle2 className="h-4 w-4" />
                    查找命中
                  </span>
                )}
                {step.outcome === 'removed' && (
                  <span className="inline-flex items-center gap-1 text-red-700 font-medium">
                    <AlertTriangle className="h-4 w-4" />
                    已置为故居（墓碑）
                  </span>
                )}
              </div>
              {step.phase === 'phase2' && step.sPtr !== null && (
                <div className="rounded-lg border border-blue-200 bg-blue-50/60 px-3 py-1.5 text-xs sm:text-sm text-blue-900">
                  <strong>双指针协同提示：</strong>
                  <code className="font-mono font-bold">_s</code> 已停留在首个可复用故居 <code className="font-mono font-bold">[{step.sPtr}]</code> 原地待命；<code className="font-mono font-bold">_r</code> 必须继续向后跨过所有故居直至命中或遇空宅，既保证不错过链后方的已有词条，又省去了二次回头扫描！
                </div>
              )}
              <p className="text-base leading-8 text-[var(--ink-primary)]">{step.caption}</p>
            </div>
          </div>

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

          {/* Reference Code Panel with quick method tabs */}
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-1.5 text-xs">
              <span className="text-[var(--ink-muted)] mr-1">查看方法实现：</span>
              {(['get', 'put', 'remove', 'rehash'] as HashCodePanelKey[]).map((key) => {
                const active = displayedCodeKey === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setManualCodeTab(key === step.codePanel ? null : key)}
                    className={`rounded-md border px-2.5 py-1 font-mono transition ${
                      active
                        ? 'border-blue-500 bg-blue-50 text-blue-900 font-semibold'
                        : 'border-[var(--border-soft)] bg-white text-[var(--ink-secondary)] hover:border-blue-300'
                    }`}
                  >
                    {key}()
                  </button>
                );
              })}
            </div>
            <CodePanel
              title={`参考代码：Hashtable<K,V>::${displayedCodeKey}()（C++）`}
              lines={HASHTABLE_CODE[displayedCodeKey]}
              activeLines={displayedActiveLines}
              defaultOpen={false}
            />
          </div>

          {/* Compact Interactive Hash Code & Compression Mapping Experiment Bar */}
          <div className="rounded-2xl border border-[var(--border-soft)] bg-[#f8fbff] p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Hash className="h-4 w-4 text-[var(--algo-accent)]" />
                <h3 className="text-base font-semibold text-[var(--ink-primary)]">
                  散列码与压缩映射实验栏
                </h3>
              </div>
              <div className="inline-flex flex-wrap rounded-xl border border-[var(--border-soft)] bg-[var(--surface-subtle)] p-1">
                {(
                  [
                    { id: 'poly', label: '循环移位 hashCode(char[])' },
                    { id: 'division', label: '除余法 key % M' },
                    { id: 'mad', label: 'MAD 法 (ak+b) % M' },
                  ] as { id: HashLabMode; label: string }[]
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setHashLabMode(tab.id)}
                    className={`rounded-lg px-3 py-1.5 text-sm font-medium transition ${
                      hashLabMode === tab.id
                        ? 'bg-white text-[var(--algo-accent)] shadow-2xs font-semibold'
                        : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            {hashLabMode === 'poly' && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-[var(--ink-secondary)]">
                  <span>
                    对比朴素字符累加 <MathFormula tex="\sum s[i]" /> 与循环左移多项式{' '}
                    <code className="font-mono text-xs bg-white border border-[var(--border-soft)] px-1.5 py-0.5 rounded">
                      h = (h &lt;&lt; 5) | (h &gt;&gt; 27); h += s[i];
                    </code>
                  </span>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setStrA('Tom Marvolo Riddle');
                        setStrB('I am Lord Voldemort');
                        setNormalizeAnagram(true);
                      }}
                      className="rounded-md border border-[var(--border-soft)] bg-white px-2.5 py-1 text-xs hover:border-blue-400"
                    >
                      经典变位词
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setStrA('listen');
                        setStrB('silent');
                        setNormalizeAnagram(false);
                      }}
                      className="rounded-md border border-[var(--border-soft)] bg-white px-2.5 py-1 text-xs hover:border-blue-400"
                    >
                      listen / silent
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setStrA('stop');
                        setStrB('pots');
                        setNormalizeAnagram(false);
                      }}
                      className="rounded-md border border-[var(--border-soft)] bg-white px-2.5 py-1 text-xs hover:border-blue-400"
                    >
                      stop / pots
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <label className="space-y-1 text-sm">
                    <span className="text-[var(--ink-muted)]">字符串 A</span>
                    <input
                      type="text"
                      value={strA}
                      onChange={(e) => setStrA(e.target.value)}
                      className="w-full rounded-lg border border-[var(--border-soft)] bg-white px-3 py-1.5 font-mono text-sm text-[var(--ink-primary)] focus:border-blue-500 focus:outline-none"
                    />
                  </label>
                  <label className="space-y-1 text-sm">
                    <span className="text-[var(--ink-muted)]">字符串 B</span>
                    <input
                      type="text"
                      value={strB}
                      onChange={(e) => setStrB(e.target.value)}
                      className="w-full rounded-lg border border-[var(--border-soft)] bg-white px-3 py-1.5 font-mono text-sm text-[var(--ink-primary)] focus:border-blue-500 focus:outline-none"
                    />
                  </label>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-[var(--ink-secondary)]">
                  <label className="inline-flex items-center gap-2 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={normalizeAnagram}
                      onChange={(e) => setNormalizeAnagram(e.target.checked)}
                      className="accent-[var(--algo-accent)]"
                    />
                    <span>
                      忽略大小写与空格比对纯字母序列（当前参与计算：
                      <code className="font-mono text-blue-800">{polyComparison.effA}</code> 与{' '}
                      <code className="font-mono text-blue-800">{polyComparison.effB}</code>）
                    </span>
                  </label>
                  <label className="inline-flex items-center gap-1.5">
                    <span>压缩表长 M =</span>
                    <select
                      value={polyM}
                      onChange={(e) => setPolyM(Number(e.target.value))}
                      className="rounded border border-[var(--border-soft)] bg-white px-2 py-0.5 font-mono"
                    >
                      {[11, 31, 101, 1009].map((m) => (
                        <option key={m} value={m}>
                          {m}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
                  <div
                    className={`rounded-xl border p-3.5 space-y-1.5 ${
                      polyComparison.sumCollide
                        ? 'border-red-200 bg-red-50/50'
                        : 'border-[var(--border-soft)] bg-white'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-[var(--ink-primary)]">
                        朴素字符累加 <MathFormula tex="\sum s[i]" />
                      </span>
                      <span
                        className={`rounded px-2 py-0.5 text-xs font-semibold ${
                          polyComparison.sumCollide
                            ? 'bg-red-100 text-red-800'
                            : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {polyComparison.sumCollide ? '必然冲突（丢失次序）' : '未冲突'}
                      </span>
                    </div>
                    <div className="font-mono text-xs text-[var(--ink-secondary)] space-y-0.5">
                      <div>
                        A: {polyComparison.sumA} (mod {polyM} = {polyComparison.sumA % polyM})
                      </div>
                      <div>
                        B: {polyComparison.sumB} (mod {polyM} = {polyComparison.sumB % polyM})
                      </div>
                    </div>
                  </div>

                  <div
                    className={`rounded-xl border p-3.5 space-y-1.5 ${
                      polyComparison.polyCollide
                        ? 'border-red-200 bg-red-50/50'
                        : 'border-blue-200 bg-blue-50/45'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-[var(--ink-primary)]">
                        循环左移多项式 <code className="font-mono text-xs">(h&lt;&lt;5)|(h&gt;&gt;27)</code>
                      </span>
                      <span
                        className={`rounded px-2 py-0.5 text-xs font-semibold ${
                          polyComparison.polyCollide
                            ? 'bg-red-100 text-red-800'
                            : 'bg-blue-100 text-blue-800'
                        }`}
                      >
                        {polyComparison.polyCollide ? '散列码相同' : '成功区分字符次序'}
                      </span>
                    </div>
                    <div className="font-mono text-xs text-[var(--ink-secondary)] space-y-0.5">
                      <div>
                        A: {polyComparison.polyA.hex} ({polyComparison.polyA.hash}) → 桶 [{polyComparison.polyBucketA}]
                      </div>
                      <div>
                        B: {polyComparison.polyB.hex} ({polyComparison.polyB.hash}) → 桶 [{polyComparison.polyBucketB}]
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {hashLabMode === 'division' && (
              <div className="space-y-3.5">
                <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
                  <div className="flex flex-wrap items-center gap-3">
                    <label className="inline-flex items-center gap-1.5">
                      <span className="text-[var(--ink-secondary)]">数据周期步长 p =</span>
                      <select
                        value={divPeriod}
                        onChange={(e) => setDivPeriod(Number(e.target.value))}
                        className="rounded-md border border-[var(--border-soft)] bg-white px-2 py-1 font-mono"
                      >
                        {[4, 6, 8, 9].map((p) => (
                          <option key={p} value={p}>
                            {p}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="inline-flex items-center gap-1.5">
                      <span className="text-[var(--ink-secondary)]">表长 M =</span>
                      <select
                        value={divM}
                        onChange={(e) => setDivM(Number(e.target.value))}
                        className="rounded-md border border-[var(--border-soft)] bg-white px-2 py-1 font-mono"
                      >
                        {[12, 13, 15, 16, 17].map((m) => (
                          <option key={m} value={m}>
                            {m}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>
                  <span className="font-mono text-sm font-semibold text-blue-800">
                    <MathFormula tex={`\\gcd(${divPeriod}, ${divM}) = ${gcd(divPeriod, divM)}`} />
                    {gcd(divPeriod, divM) > 1
                      ? `（仅能落入间隔为 ${gcd(divPeriod, divM)} 的桶，其余桶闲置）`
                      : '（互素，可均匀覆遍全部桶位）'}
                  </span>
                </div>

                <div className="overflow-x-auto pb-1">
                  <div className="flex items-start gap-1.5 min-w-max">
                    {divBucketMap.map((arr, idx) => (
                      <div key={idx} className="flex flex-col items-center w-[50px]">
                        <span className="font-mono text-xs text-[var(--ink-muted)]">
                          [{idx}]
                        </span>
                        <div
                          className={`mt-1 min-h-[52px] w-[50px] rounded-lg border p-1 flex flex-col items-center justify-center gap-0.5 font-mono text-xs ${
                            arr.length > 1
                              ? 'border-red-300 bg-red-50 text-red-800 font-bold'
                              : arr.length === 1
                                ? 'border-blue-300 bg-blue-50 text-blue-800 font-semibold'
                                : 'border-slate-200 bg-white text-slate-300'
                          }`}
                        >
                          {arr.length > 0 ? arr.map((v) => <span key={v}>{v}</span>) : '·'}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {hashLabMode === 'mad' && (
              <div className="space-y-3.5">
                <div className="flex flex-wrap items-center gap-4 text-sm">
                  <label className="inline-flex items-center gap-1.5">
                    <span>
                      <MathFormula tex="a =" />
                    </span>
                    <input
                      type="number"
                      min={1}
                      max={10}
                      value={madA}
                      onChange={(e) => setMadA(Math.max(1, Number(e.target.value) || 1))}
                      className="w-16 rounded-md border border-[var(--border-soft)] bg-white px-2 py-1 font-mono"
                    />
                  </label>
                  <label className="inline-flex items-center gap-1.5">
                    <span>
                      <MathFormula tex="b =" />
                    </span>
                    <input
                      type="number"
                      min={0}
                      max={10}
                      value={madB}
                      onChange={(e) => setMadB(Math.max(0, Number(e.target.value) || 0))}
                      className="w-16 rounded-md border border-[var(--border-soft)] bg-white px-2 py-1 font-mono"
                    />
                  </label>
                  <label className="inline-flex items-center gap-1.5">
                    <span>
                      <MathFormula tex="M =" />
                    </span>
                    <select
                      value={madM}
                      onChange={(e) => setMadM(Number(e.target.value))}
                      className="rounded-md border border-[var(--border-soft)] bg-white px-2 py-1 font-mono"
                    >
                      {[7, 11, 13].map((m) => (
                        <option key={m} value={m}>
                          {m}
                        </option>
                      ))}
                    </select>
                  </label>
                  <span className="text-xs text-[var(--ink-secondary)]">
                    观察连续键 0..5：除余法全部紧挨且 <MathFormula tex="h(0)=0" />，MAD 法按步长{' '}
                    <MathFormula tex="a" /> 打散并消除不动点。
                  </span>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm border-collapse">
                    <thead>
                      <tr className="border-b border-[var(--border-soft)] text-[var(--ink-muted)]">
                        <th className="py-1.5 pr-4">连续键 k</th>
                        {madMapped.map((item) => (
                          <th key={item.k} className="py-1.5 px-3 font-mono text-center">
                            {item.k}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border-soft)] font-mono">
                      <tr>
                        <td className="py-2 pr-4 font-sans text-[var(--ink-secondary)]">
                          除余法 <MathFormula tex="k \bmod M" />
                        </td>
                        {madMapped.map((item) => (
                          <td key={item.k} className="py-2 px-3 text-center text-red-700">
                            [{item.divSlot}]
                          </td>
                        ))}
                      </tr>
                      <tr>
                        <td className="py-2 pr-4 font-sans text-[var(--ink-secondary)]">
                          MAD 法 <MathFormula tex="(ak+b)\bmod M" />
                        </td>
                        {madMapped.map((item) => (
                          <td key={item.k} className="py-2 px-3 text-center font-semibold text-blue-800">
                            [{item.madSlot}]
                          </td>
                        ))}
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        </div>
      }
      explanation={
        <div className="space-y-6 leading-8">
          {/* Two key conceptual difficulties */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="rounded-xl border border-red-200 bg-red-50/45 p-4 space-y-2">
              <div className="text-sm font-bold text-red-900">
                核心难点 1：故居（+）为何对 get()“透明”，却能被 put() 复用？
              </div>
              <p className="text-sm leading-7 text-[var(--ink-secondary)]">
                因为多条冲突试探链彼此交叠，删除节点不能直接恢复为空宅，否则会截断后方存活词条的探测路径。置为故居后，<code className="font-mono">get()</code> 见到 <code className="font-mono">used==true</code> 便视为通路<strong>透明跨过</strong>；而一旦确认目标不存在，<code className="font-mono">put()</code> 却可以把新词条填进靠前的故居，避免空间永久泄漏并缩短未来探测距离。
              </p>
            </div>
            <div className="rounded-xl border border-blue-200 bg-blue-50/45 p-4 space-y-2">
              <div className="text-sm font-bold text-blue-950">
                核心难点 2：_s 与 _r 一趟协作，为何按 U/M &gt; 0.5 触发并重建至 4N？
              </div>
              <p className="text-sm leading-7 text-[var(--ink-secondary)]">
                <code className="font-mono">_s</code> 负责锁住首个空桶（空宅或故居），<code className="font-mono">_r</code> 继续向前查重至首个空宅，一趟兼顾查找与插入落点。由于故居同样拖长失败查找的探测链，表满与否看的是有效占用 <MathFormula tex="U/M" /> 而非存活率 <MathFormula tex="N/M" />；触发重散列后重建为 <MathFormula tex="\text{primeNLT}(4N)" /> 并清零故居，保证重置后 <MathFormula tex="U = N \le M/4" />，将重建成本均匀摊还为 <MathFormula tex="O(1)" />。
              </p>
            </div>
          </div>

          <p className="leading-8">
            如果要把一组带关键码的数据存下来并随时按关键码查找，最省心的思路是用关键码直接当数组下标（例如把 8 位校内电话号码直接当作长度 <MathFormula tex="10^8" /> 数组的下标）。但实际有效条目往往只有几万条，直接定址会浪费超过 99% 的空间。散列表的做法是准备一个规模与实际数据量相当的桶数组 <code className="font-mono text-sm bg-[var(--surface-subtle)] px-1.5 py-0.5 rounded">ht[0..M-1]</code>，通过散列函数把任意关键码压缩到 <MathFormula tex="[0, M)" /> 范围内。
          </p>

          <div className="space-y-3">
            <h3 className="text-lg font-semibold text-[var(--ink-primary)]">
              一、空宅、故居、非空三态与懒惰删除
            </h3>
            <p className="leading-8">
              当多个不同关键码映射到同一个起始桶时，封闭散列会沿试探链（例如线性试探 <MathFormula tex="+1, +2, \dots" />）顺次寻找空桶安放。为了兼顾试探链连通性与空间复用，只需增加一个布尔数组 <code className="font-mono text-sm bg-[var(--surface-subtle)] px-1.5 py-0.5 rounded">used[0..M-1]</code>，即可把每个桶精确划分为三种状态：
            </p>
            <ul className="list-disc pl-6 space-y-2">
              <li>
                <strong>空宅（<code className="font-mono">x</code>）</strong>：<code className="font-mono">ht[i] == nullptr</code> 且 <code className="font-mono">used[i] == false</code>，从未使用过，代表试探链的真正终点。
              </li>
              <li>
                <strong>故居（<code className="font-mono">+</code>，又称墓碑）</strong>：<code className="font-mono">ht[i] == nullptr</code> 且 <code className="font-mono">used[i] == true</code>，曾经住过词条后来被删去。查找时必须越过它继续向后探测；插入时则可以重新接纳新词条。
              </li>
              <li>
                <strong>非空（<code className="font-mono">*</code>）</strong>：<code className="font-mono">ht[i] != nullptr</code> 且 <code className="font-mono">used[i] == true</code>，正在存放有效词条。
              </li>
            </ul>
          </div>

          <div className="space-y-3">
            <h3 className="text-lg font-semibold text-[var(--ink-primary)]">
              二、双指针单趟 <code className="font-mono">get(k)</code> 的精妙配合
            </h3>
            <p className="leading-8">
              为了避免插入新词条时先扫描一遍查重、再从头扫描一遍找空位，<code className="font-mono">get(k)</code> 维护两个内部位置成员 <code className="font-mono">_s</code> 与 <code className="font-mono">_r</code>，分两个阶段在一趟扫描内完成全部任务：
            </p>
            <ol className="list-decimal pl-6 space-y-2">
              <li>
                <strong>第一阶段</strong>：指针 <code className="font-mono">_s</code> 从起点 <MathFormula tex="\text{hashCode}(k) \bmod M" /> 出发，只要遇到非空桶就比对关键码；若命中则直接令 <code className="font-mono">_r = _s</code> 返回，否则停在沿途第一所空桶（可能是故居，也可能是空宅）。
              </li>
              <li>
                <strong>第二阶段</strong>：令 <code className="font-mono">_r = _s</code> 继续向前推进，只要 <code className="font-mono">used[_r]</code> 为真就一路越过故居与非空桶继续核对，直到命中目标或遇见第一所真正的空宅。
              </li>
            </ol>
            <p className="leading-8">
              无论最终是否找到目标，试探链上的每个桶都至多只访问一次。若未命中，调用方 <code className="font-mono">put(k, v)</code> 可以直接把新词条填入早已停好的 <code className="font-mono">ht[_s]</code>——优先复用靠前的故居，从而顺带缩短未来查找的探测距离。
            </p>
          </div>

          <div className="space-y-3">
            <h3 className="text-lg font-semibold text-[var(--ink-primary)]">
              三、为何按 <MathFormula tex="2U > M" /> 触发重散列，且容量甚至可能缩小？
            </h3>
            <p className="leading-8">
              虽然懒惰删除不会增加存活词条数 <MathFormula tex="N" />，但故居同样会延长不成功查找的探测链。决定探测长度的其实是「非空桶 + 故居」的总数 <MathFormula tex="U" />。因此每次占用空宅使 <MathFormula tex="U" /> 增长后，都要检查 <MathFormula tex="2U > M" />。一旦有效装填因子超过 50%，就调用 <code className="font-mono">rehash()</code> 申请大小为 <MathFormula tex="\text{primeNLT}(4N)" /> 的新表，将存活词条逐一重新散列迁入，同时令所有故居标记清零。若此前发生了大量删除使得 <MathFormula tex="4N" /> 小于旧表长，重散列不仅清除了墓碑，还会顺势收缩空间。
            </p>
          </div>
        </div>
      }
      complexityLab={
        <div className="space-y-6">
          {/* Part A: Birthday Paradox Lab */}
          <div className="rounded-2xl border border-[var(--border-soft)] bg-white p-6 space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="space-y-1.5">
                <h3 className="text-lg font-semibold text-[var(--ink-primary)]">
                  实验一：生日悖论——为什么冲突比直觉来得早得多？
                </h3>
                <p className="text-sm sm:text-base leading-8 text-[var(--ink-secondary)]">
                  即便散列函数完全均匀随机，往 <MathFormula tex="M" /> 个桶中投入 <MathFormula tex="n" /> 个词条时，至少发生一次冲突的概率为{' '}
                  <MathFormula tex="P_M(n) = 1 - \prod_{k=1}^{n-1}\left(1 - \frac{k}{M}\right)" />。当 <MathFormula tex="M = 365" /> 时，仅仅投入 <MathFormula tex="n = 23" /> 个词条（装填因子仅 6.3%），冲突概率便已跨过 50%。
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {[
                  { m: 365, n: 23, label: 'M=365, n=23（经典）' },
                  { m: 365, n: 50, label: 'M=365, n=50' },
                  { m: 100, n: 12, label: 'M=100, n=12' },
                  { m: 1000, n: 38, label: 'M=1000, n=38' },
                ].map((q) => (
                  <button
                    key={q.label}
                    type="button"
                    onClick={() => {
                      setBpM(q.m);
                      setBpN(q.n);
                    }}
                    className="rounded-lg border border-[var(--border-soft)] bg-[var(--surface-subtle)] px-2.5 py-1 text-xs font-mono text-[var(--ink-secondary)] hover:border-blue-400 hover:text-blue-800 transition"
                  >
                    {q.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
              <div className="lg:col-span-5 space-y-4">
                <div className="space-y-1.5">
                  <div className="flex justify-between text-sm">
                    <span className="text-[var(--ink-secondary)]">桶数组容量 M</span>
                    <span className="font-mono font-semibold text-[var(--ink-primary)]">{bpM}</span>
                  </div>
                  <input
                    type="range"
                    min={20}
                    max={1000}
                    step={5}
                    value={bpM}
                    onChange={(e) => {
                      const nextM = Number(e.target.value);
                      setBpM(nextM);
                      setBpN((prev) => Math.min(prev, nextM));
                    }}
                    className="w-full h-2 accent-[var(--algo-accent)] cursor-pointer"
                  />
                </div>

                <div className="space-y-1.5">
                  <div className="flex justify-between text-sm">
                    <span className="text-[var(--ink-secondary)]">投入词条数 n</span>
                    <span className="font-mono font-semibold text-[var(--ink-primary)]">{bpN}</span>
                  </div>
                  <input
                    type="range"
                    min={1}
                    max={bpCurve.maxN}
                    step={1}
                    value={Math.min(bpN, bpCurve.maxN)}
                    onChange={(e) => setBpN(Number(e.target.value))}
                    className="w-full h-2 accent-[var(--algo-accent)] cursor-pointer"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3 text-sm">
                  <div className="rounded-xl border border-[var(--border-soft)] bg-[#f8fbff] p-3">
                    <div className="text-xs text-[var(--ink-muted)]">装填因子 n / M</div>
                    <div className="mt-1 font-mono text-lg font-bold text-[var(--ink-primary)]">
                      {((bpN / bpM) * 100).toFixed(1)}%
                    </div>
                  </div>
                  <div className="rounded-xl border border-blue-200 bg-blue-50/50 p-3">
                    <div className="text-xs text-blue-800">至少一次冲突概率</div>
                    <div className="mt-1 font-mono text-lg font-bold text-blue-900">
                      {(bpCurve.currP * 100).toFixed(1)}%
                    </div>
                  </div>
                </div>

                <p className="text-sm leading-7 text-[var(--ink-secondary)]">
                  当 <MathFormula tex={`M = ${bpM}`} /> 时，冲突概率首次达到 50% 仅需{' '}
                  <strong className="font-mono text-[var(--ink-primary)]">n = {bpCurve.halfN}</strong>{' '}
                  （约为 <MathFormula tex="1.177\sqrt{M}" />）。这说明靠单纯扩大空间无法根除冲突，必须配合成熟的冲突排解机制。
                </p>
              </div>

              {/* Birthday paradox SVG curve (enlarged 540 x 270) */}
              <div className="lg:col-span-7 overflow-x-auto">
                <svg viewBox="0 0 540 270" className="w-full h-auto max-w-[560px] mx-auto">
                  {(() => {
                    const padL = 64;
                    const padR = 24;
                    const padT = 26;
                    const padB = 50;
                    const pW = 540 - padL - padR;
                    const pH = 270 - padT - padB;
                    const xOf = (nVal: number) =>
                      padL + ((nVal - 1) / Math.max(1, bpCurve.maxN - 1)) * pW;
                    const yOf = (pVal: number) => padT + pH - pVal * pH;
                    const pathD = bpCurve.pts
                      .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${xOf(pt.n).toFixed(1)} ${yOf(pt.p).toFixed(1)}`)
                      .join(' ');
                    const clampedN = Math.min(bpN, bpCurve.maxN);
                    const dotX = xOf(clampedN);
                    const dotY = yOf(bpCurve.currP);
                    const halfX = xOf(bpCurve.halfN);
                    const halfY = yOf(0.5);

                    // Prevent overlap between 50% threshold label and active dot label
                    const dotLabelRight = dotX < padL + pW - 150;
                    const dotLabelY =
                      dotY < padT + 26
                        ? dotY + 24
                        : Math.abs(dotX - halfX) < 70 && Math.abs(dotY - (padT + pH - 12)) < 40
                          ? dotY - 22
                          : dotY - 12;

                    return (
                      <g>
                        {/* Horizontal grid lines */}
                        {[0, 0.25, 0.5, 0.75, 1].map((v) => (
                          <g key={v}>
                            <line
                              x1={padL}
                              y1={yOf(v)}
                              x2={padL + pW}
                              y2={yOf(v)}
                              stroke={v === 0.5 ? '#dc2626' : '#d4e0f0'}
                              strokeDasharray={v === 0.5 ? '5 4' : undefined}
                              strokeWidth={v === 0.5 ? 1.6 : 1}
                            />
                            <text
                              x={padL - 10}
                              y={yOf(v) + 5}
                              textAnchor="end"
                              fontSize="14"
                              fill="#475569"
                              fontFamily="Consolas, 'SimSun', monospace"
                            >
                              {Math.round(v * 100)}%
                            </text>
                          </g>
                        ))}
                        {/* Axes */}
                        <line x1={padL} y1={padT} x2={padL} y2={padT + pH} stroke="#94a3b8" strokeWidth="1.8" />
                        <line x1={padL} y1={padT + pH} x2={padL + pW} y2={padT + pH} stroke="#94a3b8" strokeWidth="1.8" />
                        <text
                          x={padL + pW / 2}
                          y={256}
                          textAnchor="middle"
                          fontSize="14.5"
                          fill="#334866"
                          fontFamily="Consolas, 'SimSun', monospace"
                        >
                          词条数量 n（表长 M = {bpM}）
                        </text>

                        {/* 50% threshold guide */}
                        <line
                          x1={halfX}
                          y1={halfY}
                          x2={halfX}
                          y2={padT + pH}
                          stroke="#dc2626"
                          strokeDasharray="4 3"
                          strokeWidth="1.8"
                        />
                        <text
                          x={halfX + 8}
                          y={padT + pH - 10}
                          fontSize="14"
                          fontWeight="700"
                          fill="#b91c1c"
                          fontFamily="Consolas, 'SimSun', monospace"
                        >
                          50% 阈值 n={bpCurve.halfN}
                        </text>

                        {/* Probability curve */}
                        <path d={pathD} fill="none" stroke="#1d4ed8" strokeWidth="3" />

                        {/* Current (n, P) dot */}
                        <circle cx={dotX} cy={dotY} r="6.5" fill="#dc2626" stroke="#ffffff" strokeWidth="2.2" />
                        <text
                          x={dotLabelRight ? dotX + 12 : dotX - 12}
                          y={dotLabelY}
                          textAnchor={dotLabelRight ? 'start' : 'end'}
                          fontSize="14.5"
                          fontWeight="700"
                          fill="#b91c1c"
                          fontFamily="Consolas, 'SimSun', monospace"
                        >
                          n={clampedN}: {(bpCurve.currP * 100).toFixed(1)}%
                        </text>
                      </g>
                    );
                  })()}
                </svg>
              </div>
            </div>
          </div>

          {/* Part B: Load Factor Curve Lab */}
          <div className="rounded-2xl border border-[var(--border-soft)] bg-white p-6 space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="space-y-1.5">
                <h3 className="text-lg font-semibold text-[var(--ink-primary)]">
                  实验二：装填因子 <MathFormula tex="\lambda" /> 曲线与 50% 阈值分析
                </h3>
                <p className="text-sm sm:text-base leading-8 text-[var(--ink-secondary)]">
                  拖动滑块改变装填因子 <MathFormula tex="\lambda \in [0.05, 0.95]" />，对比线性试探、均匀双散列与独立链法在成功与不成功查找下的期望探测次数。
                </p>
              </div>
              <div className="flex items-center gap-2">
                <span className="rounded-full border border-blue-200 bg-blue-50 px-3.5 py-1 font-mono text-sm font-semibold text-blue-900">
                  <MathFormula tex={`\\lambda = ${lambdaVal.toFixed(2)}`} />
                </span>
                <button
                  type="button"
                  onClick={() => setLambdaVal(0.5)}
                  className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-soft)] bg-white px-2.5 py-1 text-xs text-[var(--ink-secondary)] hover:border-blue-400"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  回到 0.50
                </button>
              </div>
            </div>

            <div className="space-y-1.5">
              <input
                type="range"
                min={5}
                max={95}
                step={1}
                value={Math.round(lambdaVal * 100)}
                onChange={(e) => setLambdaVal(Number(e.target.value) / 100)}
                className="w-full h-2 accent-[var(--algo-accent)] cursor-pointer"
              />
              <div className="flex justify-between font-mono text-xs text-[var(--ink-muted)]">
                <span>0.05（极稀疏）</span>
                <span>0.50（重散列阈值）</span>
                <span>0.75</span>
                <span>0.95（逼近满表）</span>
              </div>
            </div>

            {/* External Legend */}
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs sm:text-sm text-[var(--ink-secondary)]">
              <span className="inline-flex items-center gap-2">
                <span className="w-5 border-t-2 border-dashed border-red-700" />
                线性试探·失败 <MathFormula tex="\frac{1}{2}(1+\frac{1}{(1-\lambda)^2})" />
              </span>
              <span className="inline-flex items-center gap-2">
                <span className="w-5 border-t-2 border-red-500" />
                线性试探·成功 <MathFormula tex="\frac{1}{2}(1+\frac{1}{1-\lambda})" />
              </span>
              <span className="inline-flex items-center gap-2">
                <span className="w-5 border-t-2 border-dashed border-blue-800" />
                双散列/均匀·失败 <MathFormula tex="\frac{1}{1-\lambda}" />
              </span>
              <span className="inline-flex items-center gap-2">
                <span className="w-5 border-t-2 border-blue-600" />
                双散列/均匀·成功 <MathFormula tex="\frac{1}{\lambda}\ln\frac{1}{1-\lambda}" />
              </span>
              <span className="inline-flex items-center gap-2">
                <span className="w-5 border-t-2 border-slate-600" />
                独立链·成功 <MathFormula tex="1+\frac{\lambda}{2}" />
              </span>
            </div>

            {/* Enlarged SVG Multi-Curve Plot (680 x 325) */}
            <div className="overflow-x-auto">
              <svg
                viewBox={`0 0 ${curveGeometry.w} ${curveGeometry.h}`}
                className="w-full h-auto max-w-[700px] mx-auto"
              >
                {/* Horizontal grid */}
                {[0, 2, 4, 6, 8, 10].map((yVal) => (
                  <g key={yVal}>
                    <line
                      x1={curveGeometry.padL}
                      y1={curveGeometry.toY(yVal)}
                      x2={curveGeometry.padL + curveGeometry.plotW}
                      y2={curveGeometry.toY(yVal)}
                      stroke="#d4e0f0"
                      strokeWidth="1"
                    />
                    <text
                      x={curveGeometry.padL - 10}
                      y={curveGeometry.toY(yVal) + 5}
                      textAnchor="end"
                      fontSize="14"
                      fill="#475569"
                      fontFamily="Consolas, 'SimSun', monospace"
                    >
                      {yVal === 10 ? '10+' : yVal}
                    </text>
                  </g>
                ))}

                {/* Vertical x ticks */}
                {[0.1, 0.3, 0.5, 0.7, 0.9].map((xVal) => (
                  <g key={xVal}>
                    <line
                      x1={curveGeometry.toX(xVal)}
                      y1={curveGeometry.padT}
                      x2={curveGeometry.toX(xVal)}
                      y2={curveGeometry.padT + curveGeometry.plotH}
                      stroke={xVal === 0.5 ? '#1d4ed8' : '#e2e8f0'}
                      strokeDasharray={xVal === 0.5 ? '5 4' : undefined}
                      strokeWidth={xVal === 0.5 ? 1.8 : 1}
                    />
                    <text
                      x={curveGeometry.toX(xVal)}
                      y={curveGeometry.padT + curveGeometry.plotH + 22}
                      textAnchor="middle"
                      fontSize="14"
                      fontWeight={xVal === 0.5 ? '700' : '400'}
                      fill={xVal === 0.5 ? '#1d4ed8' : '#475569'}
                      fontFamily="Consolas, 'SimSun', monospace"
                    >
                      {xVal.toFixed(1)}
                    </text>
                  </g>
                ))}

                {/* Axes */}
                <line
                  x1={curveGeometry.padL}
                  y1={curveGeometry.padT}
                  x2={curveGeometry.padL}
                  y2={curveGeometry.padT + curveGeometry.plotH}
                  stroke="#94a3b8"
                  strokeWidth="1.8"
                />
                <line
                  x1={curveGeometry.padL}
                  y1={curveGeometry.padT + curveGeometry.plotH}
                  x2={curveGeometry.padL + curveGeometry.plotW}
                  y2={curveGeometry.padT + curveGeometry.plotH}
                  stroke="#94a3b8"
                  strokeWidth="1.8"
                />
                <text
                  x={curveGeometry.padL + curveGeometry.plotW / 2}
                  y={curveGeometry.h - 6}
                  textAnchor="middle"
                  fontSize="14.5"
                  fill="#334866"
                  fontFamily="Consolas, 'SimSun', monospace"
                >
                  装填因子 λ（虚线为 λ = 0.50 重散列界限）
                </text>
                <text
                  x={22}
                  y={curveGeometry.padT + curveGeometry.plotH / 2}
                  textAnchor="middle"
                  fontSize="14.5"
                  fill="#334866"
                  fontFamily="Consolas, 'SimSun', monospace"
                  transform={`rotate(-90 22 ${curveGeometry.padT + curveGeometry.plotH / 2})`}
                >
                  期望探测次数
                </text>

                {/* Curves */}
                <path d={curveGeometry.paths.linearUnsucc} fill="none" stroke="#b91c1c" strokeWidth="2.5" strokeDasharray="6 4" />
                <path d={curveGeometry.paths.linearSucc} fill="none" stroke="#ef4444" strokeWidth="2.7" />
                <path d={curveGeometry.paths.uniformUnsucc} fill="none" stroke="#1e3a8a" strokeWidth="2.5" strokeDasharray="6 4" />
                <path d={curveGeometry.paths.uniformSucc} fill="none" stroke="#2563eb" strokeWidth="2.7" />
                <path d={curveGeometry.paths.chainingSucc} fill="none" stroke="#475569" strokeWidth="2.7" />

                {/* Active lambda cursor line */}
                <line
                  x1={curveGeometry.toX(lambdaVal)}
                  y1={curveGeometry.padT}
                  x2={curveGeometry.toX(lambdaVal)}
                  y2={curveGeometry.padT + curveGeometry.plotH}
                  stroke="#334155"
                  strokeWidth="1.6"
                />
                {[
                  { v: probeStats.linearUnsucc, color: '#b91c1c' },
                  { v: probeStats.linearSucc, color: '#ef4444' },
                  { v: probeStats.uniformUnsucc, color: '#1e3a8a' },
                  { v: probeStats.uniformSucc, color: '#2563eb' },
                  { v: probeStats.chainingSucc, color: '#475569' },
                ].map((pt, idx) => (
                  <circle
                    key={idx}
                    cx={curveGeometry.toX(lambdaVal)}
                    cy={curveGeometry.toY(pt.v)}
                    r="5"
                    fill={pt.color}
                    stroke="#ffffff"
                    strokeWidth="1.8"
                  />
                ))}
              </svg>
            </div>

            {/* Live numerical comparison table */}
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm sm:text-base leading-7 border-collapse">
                <thead>
                  <tr className="border-b border-[var(--border-soft)] text-[var(--ink-muted)]">
                    <th className="py-2 pr-4 font-semibold">冲突排解策略</th>
                    <th className="py-2 pr-4 font-semibold">成功查找（<MathFormula tex={`\\lambda = ${lambdaVal.toFixed(2)}`} />）</th>
                    <th className="py-2 pr-4 font-semibold">不成功查找</th>
                    <th className="py-2 font-semibold">在 <MathFormula tex="\lambda = 0.50" /> 处表现</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-soft)]">
                  <tr>
                    <td className="py-2.5 pr-4 font-medium text-red-700">线性试探</td>
                    <td className="py-2.5 pr-4 font-mono">{probeStats.linearSucc.toFixed(2)} 次</td>
                    <td className="py-2.5 pr-4 font-mono text-red-700">{probeStats.linearUnsucc.toFixed(2)} 次</td>
                    <td className="py-2.5 font-mono text-[var(--ink-secondary)]">成功 1.50 / 失败 2.50</td>
                  </tr>
                  <tr>
                    <td className="py-2.5 pr-4 font-medium text-blue-800">双散列 / 均匀散列</td>
                    <td className="py-2.5 pr-4 font-mono">{probeStats.uniformSucc.toFixed(2)} 次</td>
                    <td className="py-2.5 pr-4 font-mono text-blue-700">{probeStats.uniformUnsucc.toFixed(2)} 次</td>
                    <td className="py-2.5 font-mono text-[var(--ink-secondary)]">成功 1.39 / 失败 2.00</td>
                  </tr>
                  <tr>
                    <td className="py-2.5 pr-4 font-medium text-slate-700">独立链法（开放散列）</td>
                    <td className="py-2.5 pr-4 font-mono">{probeStats.chainingSucc.toFixed(2)} 次</td>
                    <td className="py-2.5 pr-4 font-mono">{probeStats.chainingUnsucc.toFixed(2)} 次</td>
                    <td className="py-2.5 font-mono text-[var(--ink-secondary)]">成功 1.25 / 失败 0.50</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div className="rounded-xl border border-blue-200/80 bg-blue-50/40 p-4 text-sm sm:text-base leading-8 text-[var(--ink-secondary)] space-y-2">
              <p>
                <strong className="text-blue-900">为什么控制 <MathFormula tex="U/M \le 0.5" /> 就能换来摊还 <MathFormula tex="O(1)" />？</strong>
              </p>
              <p>
                一方面，只要有效装填因子不超过 50%，即使是最简单的线性试探，成功查找的期望探测次数也不到 1.5 次，同时享有步长为 1 的连续内存缓存优势。另一方面，每次 <code className="font-mono">rehash()</code> 将容量设为 <MathFormula tex="M_{\text{new}} = \text{primeNLT}(4N) \ge 4N" /> 并清空全部故居，重散列结束时必有 <MathFormula tex="U = N \le M_{\text{new}}/4" />。要再次达到 <MathFormula tex="U > M_{\text{new}}/2" />，至少需要再经历超过 <MathFormula tex="M_{\text{new}}/4" /> 次占用空宅的插入操作，因此单次 <MathFormula tex="O(M_{\text{new}})" /> 的重建开销被均匀分摊到此前每次插入上，分摊代价仍为常数 <MathFormula tex="O(1)" />。
              </p>
            </div>
          </div>
        </div>
      }
    />
  );
}
