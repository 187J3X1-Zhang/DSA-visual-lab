import { useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, Cpu, Hash, ShieldAlert } from 'lucide-react';
import { AlgorithmPageShell } from '../../../components/common/AlgorithmPageShell';
import { PlaybackBar } from '../../../components/common/PlaybackBar';
import { CodePanel } from '../../../components/common/CodePanel';
import { MathFormula } from '../../../components/common/MathFormula';
import { PointerArrow } from '../../../components/common/PointerArrow';
import {
  KARP_RABIN_CODE,
  generateKarpRabinTrace,
  runModulusCollisionBenchmark,
} from '../algorithms/karpRabinTrace';

const KR_PRESETS: {
  id: string;
  label: string;
  text: string;
  pattern: string;
  modulus: number;
  hint: string;
}[] = [
  {
    id: 'slide64-b',
    label: '经典算例 · 伪命中冲突',
    text: '27182818284590452',
    pattern: '18284',
    modulus: 97,
    hint: '窗口 71828 与模式串 18284 同余于 48 (mod 97)，触发真实散列冲突与逐字符核对',
  },
  {
    id: 'slide64-a',
    label: '经典算例 · 直接命中',
    text: '27182818284590452',
    pattern: '82818',
    modulus: 97,
    hint: '模式指纹为 77，连续排除前 3 个窗口后在下标 3 处直接命中',
  },
  {
    id: 'composite-100',
    label: '合数灾难 · M = 100',
    text: '105295238527152',
    pattern: '7152',
    modulus: 100,
    hint: '当 M = 100 与 R = 10 不互素时高位权重 S = 0，凡末尾为 52 的窗口全部冲突',
  },
  {
    id: 'alpha-cat',
    label: '26 进制字母 · CAT',
    text: 'ABACABCATDOG',
    pattern: 'CAT',
    modulus: 97,
    hint: '自动切换为 R = 26，将字母串 CAT 映射为 26 进制数值 1371 后取模',
  },
];

const LAB_MODULI = [13, 97, 101, 1009, 10, 20, 100];

const BIT_ALPHABETS = [
  { size: 2, label: '二进制 (2)', bits: 1 },
  { size: 4, label: 'DNA (4)', bits: 2 },
  { size: 10, label: '数字 (10)', bits: Math.log2(10) },
  { size: 26, label: '字母 (26)', bits: Math.log2(26) },
  { size: 128, label: 'ASCII (128)', bits: 7 },
  { size: 256, label: '字节 (256)', bits: 8 },
];

const CELL_W = 48;
const CELL_GAP = 6;
const COL_STEP = CELL_W + CELL_GAP;

export function KarpRabinModule() {
  const [textStr, setTextStr] = useState(KR_PRESETS[0].text);
  const [patternStr, setPatternStr] = useState(KR_PRESETS[0].pattern);
  const [modulus, setModulus] = useState(KR_PRESETS[0].modulus);

  const [textDraft, setTextDraft] = useState(KR_PRESETS[0].text);
  const [patternDraft, setPatternDraft] = useState(KR_PRESETS[0].pattern);
  const [modulusDraft, setModulusDraft] = useState(String(KR_PRESETS[0].modulus));

  const [stepIndex, setStepIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [speedMs, setSpeedMs] = useState(900);

  // Proof Lab state
  const [selectedLabMod, setSelectedLabMod] = useState<number>(100);
  const [bitAlphabetSize, setBitAlphabetSize] = useState<number>(128);
  const [bitPatternLen, setBitPatternLen] = useState<number>(10);

  const trace = useMemo(
    () => generateKarpRabinTrace(textStr, patternStr, modulus),
    [textStr, patternStr, modulus],
  );
  const safeIdx = Math.min(stepIndex, Math.max(0, trace.length - 1));
  const step = trace[safeIdx];

  const modulusBench = useMemo(() => runModulusCollisionBenchmark(LAB_MODULI), []);
  const selectedBench = useMemo(
    () => modulusBench.find((b) => b.modulus === selectedLabMod) ?? modulusBench[0],
    [modulusBench, selectedLabMod],
  );

  const applyInput = (t: string, p: string, mVal: number) => {
    const cleanT = Array.from(t.trim()).slice(0, 22).join('');
    const cleanP = Array.from(p.trim()).slice(0, 10).join('');
    const cleanM = Math.max(2, Math.min(100003, Math.floor(Number.isFinite(mVal) ? mVal : 97)));
    if (!cleanT || !cleanP || Array.from(cleanP).length > Array.from(cleanT).length) return;
    setIsPlaying(false);
    setTextStr(cleanT);
    setPatternStr(cleanP);
    setModulus(cleanM);
    setTextDraft(cleanT);
    setPatternDraft(cleanP);
    setModulusDraft(String(cleanM));
    setStepIndex(0);
  };

  const textLen = step?.text.length ?? 1;
  const patLen = step?.pattern.length ?? 1;
  const tapePixelWidth = Math.max(360, textLen * COL_STEP);

  // Bit-width metrics
  const bitsPerChar = Math.log2(bitAlphabetSize);
  const exactBits = bitPatternLen * bitsPerChar;
  const exactWords64 = Math.ceil(exactBits / 64);
  const exceedsWord = exactBits > 64;
  const maxSafeM = Math.floor(64 / bitsPerChar);
  const modularBits = Math.ceil(Math.log2(Math.max(2, modulus)));

  return (
    <AlgorithmPageShell
      sectionCode="13-E1 – E3"
      title="Karp-Rabin 滚动指纹、散列冲突与位宽代价"
      subtitle="串即是数 · 散列压缩指纹、O(1) 滑动更新与 64 位机器字长分析"
      coreIdea="把长度为 m 的字符串看成一个 R 进制自然数（指纹），原本逐字符比对的串匹配问题就转化成两个整数是否相等的判断。为了避免长串对应的整数超出 64 位机器字长，算法对大质数 M 取模将指纹压缩进单个字长；窗口每次右移一格时，只需减去移出高位、乘以基数 R 再加上新低位，即可在 O(1) 时间内更新指纹；仅当指纹吻合时再逐字符核对，从而排除散列冲突。"
      complexityMetrics={[
        { label: '期望时间复杂度', formula: 'O(n + m)', note: '质数模数 M 足够大时，伪命中概率约为 1/M', tone: 'good' },
        { label: '滚动更新代价', formula: 'O(1)', note: '每滑一格仅做常数次加、减、乘与取模运算', tone: 'good' },
        { label: '最坏时间复杂度', formula: 'O(n \\cdot m)', note: '若模数过小或与基数不互素，可能频繁冲突退化', tone: 'warn' },
        { label: '额外辅助空间', formula: 'O(1)', note: '只需保存 S、hash(P) 与 hash(T) 等常数个整数', tone: 'good' },
      ]}
      visualization={
        <div className="space-y-5">
          {/* Presets */}
          <div className="flex flex-wrap items-center gap-2">
            {KR_PRESETS.map((p) => (
              <button
                key={p.id}
                type="button"
                title={p.hint}
                onClick={() => applyInput(p.text, p.pattern, p.modulus)}
                className="rounded-lg border border-[var(--border-soft)] bg-white px-3 py-1.5 text-sm text-[var(--ink-secondary)] hover:border-blue-400 hover:text-blue-800 transition"
              >
                {p.label}
              </button>
            ))}
          </div>

          {/* Custom T / P / M inputs */}
          <div className="grid grid-cols-1 md:grid-cols-[1.4fr_1fr_0.7fr_auto] gap-2.5 items-center text-sm">
            <label className="flex items-center gap-2">
              <span className="shrink-0 text-[var(--ink-secondary)] font-medium">文本 T：</span>
              <input
                type="text"
                value={textDraft}
                onChange={(e) => setTextDraft(e.target.value)}
                onKeyDown={(e) =>
                  e.key === 'Enter' && applyInput(textDraft, patternDraft, Number(modulusDraft))
                }
                maxLength={22}
                className="w-full rounded-lg border border-[var(--border-soft)] bg-[var(--surface-subtle)] px-3 py-1.5 font-mono text-sm text-[var(--ink-primary)] focus:border-blue-500 focus:bg-white focus:outline-none"
              />
            </label>
            <label className="flex items-center gap-2">
              <span className="shrink-0 text-[var(--ink-secondary)] font-medium">模式 P：</span>
              <input
                type="text"
                value={patternDraft}
                onChange={(e) => setPatternDraft(e.target.value)}
                onKeyDown={(e) =>
                  e.key === 'Enter' && applyInput(textDraft, patternDraft, Number(modulusDraft))
                }
                maxLength={10}
                className="w-full rounded-lg border border-[var(--border-soft)] bg-[var(--surface-subtle)] px-3 py-1.5 font-mono text-sm text-[var(--ink-primary)] focus:border-blue-500 focus:bg-white focus:outline-none"
              />
            </label>
            <label className="flex items-center gap-2">
              <span className="shrink-0 text-[var(--ink-secondary)] font-medium">模数 M：</span>
              <input
                type="number"
                min={2}
                max={100003}
                value={modulusDraft}
                onChange={(e) => setModulusDraft(e.target.value)}
                onKeyDown={(e) =>
                  e.key === 'Enter' && applyInput(textDraft, patternDraft, Number(modulusDraft))
                }
                className="w-full rounded-lg border border-[var(--border-soft)] bg-[var(--surface-subtle)] px-3 py-1.5 font-mono text-sm text-[var(--ink-primary)] focus:border-blue-500 focus:bg-white focus:outline-none"
              />
            </label>
            <button
              type="button"
              onClick={() => applyInput(textDraft, patternDraft, Number(modulusDraft))}
              className="rounded-lg border border-[var(--border-strong)] bg-white px-4 py-1.5 text-sm font-medium text-[var(--ink-primary)] hover:bg-[var(--surface-subtle)] transition"
            >
              应用参数
            </button>
          </div>

          {step && (
            <div className="rounded-2xl border border-[var(--border-soft)] bg-[#f5f8fc] px-4 sm:px-6 py-6 space-y-5">
              {/* Three crisp fingerprint register boxes: hash(P), hash(T_i), S = R^(m-1) mod M */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div className="rounded-xl border border-blue-200 bg-blue-50/55 p-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-1 text-xs font-medium text-blue-800">
                    <span className="inline-flex items-center gap-1 whitespace-nowrap">
                      <Hash className="h-3.5 w-3.5" />
                      模式指纹 <MathFormula tex="\text{hash}(P)" />
                    </span>
                    <span className="font-mono whitespace-nowrap">{step.radixLabel}</span>
                  </div>
                  <div className="mt-1.5 flex items-baseline justify-between">
                    <span className="font-mono text-2xl font-bold text-blue-950">{step.hashP}</span>
                    {step.exactP && (
                      <span className="font-mono text-xs text-blue-800">
                        {step.exactP} mod {step.modulus}
                      </span>
                    )}
                  </div>
                </div>

                <div
                  className={`rounded-xl border p-3.5 transition ${
                    step.phase === 'found'
                      ? 'border-blue-500 bg-blue-100/70'
                      : step.phase === 'spurious-hit'
                        ? 'border-red-500 bg-red-50/75'
                        : step.hashT === step.hashP
                          ? 'border-red-400 bg-red-50/60'
                          : 'border-[var(--border-soft)] bg-white'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-1 text-xs font-medium text-[var(--ink-secondary)]">
                    <span className="whitespace-nowrap">
                      当前窗口指纹 <MathFormula tex={`\\text{hash}(T_{${step.windowStart}})`} />
                    </span>
                    <span className="font-mono font-semibold whitespace-nowrap">
                      {step.hashT === step.hashP ? '指纹相等' : '指纹不等'}
                    </span>
                  </div>
                  <div className="mt-1.5 flex items-baseline justify-between">
                    <span className="font-mono text-2xl font-bold text-[var(--ink-primary)]">
                      {step.hashT}
                    </span>
                    {step.exactWindow && (
                      <span className="font-mono text-xs text-[var(--ink-muted)]">
                        {step.exactWindow} mod {step.modulus}
                      </span>
                    )}
                  </div>
                </div>

                <div
                  className={`rounded-xl border p-3.5 ${
                    step.highWeightS === 0
                      ? 'border-red-300 bg-red-50/60'
                      : 'border-[var(--border-soft)] bg-white'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-1 text-xs font-medium text-[var(--ink-secondary)]">
                    <span className="whitespace-nowrap">
                      最高位权重 <MathFormula tex={`S = R^{m-1} \\bmod M`} />
                    </span>
                    <span className="font-mono whitespace-nowrap">
                      R = {step.radix}，M = {step.modulus}
                    </span>
                  </div>
                  <div className="mt-1.5 flex items-baseline justify-between">
                    <span
                      className={`font-mono text-2xl font-bold ${
                        step.highWeightS === 0 ? 'text-red-700' : 'text-[var(--ink-primary)]'
                      }`}
                    >
                      {step.highWeightS}
                    </span>
                    <span className="font-mono text-xs text-[var(--ink-muted)]">
                      {step.highWeightS === 0
                        ? '权重归零（高位失效）'
                        : `${step.radix}^${patLen - 1} mod ${step.modulus}`}
                    </span>
                  </div>
                </div>
              </div>

              {/* Explicit O(1) Rolling Update Animation Strip */}
              {step.phase === 'roll-hash' && step.rollDetail && (
                <div className="rounded-xl border border-blue-300 bg-white p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                    <span className="font-semibold text-blue-900">
                      O(1) 滚动指纹更新拆解（窗口 {step.windowStart - 1} → {step.windowStart}）
                    </span>
                    <span className="font-mono text-xs text-[var(--ink-muted)]">
                      全程模 {step.modulus} 运算（减法防负余数先 +M 再 %M），不随模式串长度 m 增长
                    </span>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-sm">
                    <div className="rounded-lg border border-red-200 bg-red-50/45 p-3">
                      <div className="text-xs font-semibold text-red-800">
                        步骤 1 · 剔除移出高位 T[{step.windowStart - 1}] = &apos;{step.rollDetail.outChar}&apos;
                      </div>
                      <div className="mt-1 font-mono text-sm text-[var(--ink-primary)]">
                        ({step.rollDetail.oldHash} − {step.rollDetail.outVal} × {step.highWeightS}) mod{' '}
                        {step.modulus} = <strong className="text-red-800">{step.rollDetail.afterDrop}</strong>
                      </div>
                    </div>
                    <div className="rounded-lg border border-blue-200 bg-blue-50/45 p-3">
                      <div className="text-xs font-semibold text-blue-800">
                        步骤 2 · 余留数位整体左移（× R）
                      </div>
                      <div className="mt-1 font-mono text-sm text-[var(--ink-primary)]">
                        ({step.rollDetail.afterDrop} × {step.radix}) mod {step.modulus} ={' '}
                        <strong className="text-blue-800">{step.rollDetail.afterShift}</strong>
                      </div>
                    </div>
                    <div className="rounded-lg border border-blue-300 bg-blue-50/75 p-3">
                      <div className="text-xs font-semibold text-blue-900">
                        步骤 3 · 纳入新低位 T[{step.windowStart + patLen - 1}] = &apos;{step.rollDetail.inChar}&apos;
                      </div>
                      <div className="mt-1 font-mono text-sm text-[var(--ink-primary)]">
                        ({step.rollDetail.afterShift} + {step.rollDetail.inVal}) mod {step.modulus} ={' '}
                        <strong className="text-blue-900">{step.rollDetail.newHash}</strong>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Sliding Window Tape Canvas (48px tiles matching KMP/BM) */}
              <div className="overflow-x-auto pb-2">
                <div className="mx-auto relative" style={{ width: tapePixelWidth }}>
                  {/* Top PointerArrow for windowStart i */}
                  <div className="relative h-14">
                    <div
                      className="absolute top-0 flex justify-center transition-all duration-200"
                      style={{ left: step.windowStart * COL_STEP, width: CELL_W }}
                    >
                      <PointerArrow
                        label={`i = ${step.windowStart}`}
                        direction="down"
                        tone={step.phase === 'spurious-hit' ? 'rose' : 'blue'}
                      />
                    </div>
                  </div>

                  {/* Highlight Frame around active sliding window [windowStart, windowStart + m) */}
                  <div className="relative">
                    <div
                      className={`pointer-events-none absolute -top-1.5 -bottom-1.5 rounded-2xl border-2 transition-all duration-250 ${
                        step.phase === 'found'
                          ? 'border-blue-600 bg-blue-100/45'
                          : step.phase === 'spurious-hit'
                            ? 'border-red-600 bg-red-50/45'
                            : step.hashT === step.hashP
                              ? 'border-red-500 bg-red-50/35'
                              : 'border-blue-500 bg-blue-50/35'
                      }`}
                      style={{
                        left: step.windowStart * COL_STEP - 4,
                        width: patLen * COL_STEP - CELL_GAP + 8,
                      }}
                    />

                    {/* Text Tape T */}
                    <div className="relative flex items-center">
                      {step.text.map((ch, idx) => {
                        const inWindow =
                          idx >= step.windowStart && idx < step.windowStart + patLen;
                        const isDeparting =
                          step.phase === 'roll-hash' && idx === step.windowStart - 1;
                        const isIncoming =
                          step.phase === 'roll-hash' && idx === step.windowStart + patLen - 1;
                        const isVerifyMismatch =
                          step.phase === 'spurious-hit' &&
                          step.verifyOffset !== undefined &&
                          idx === step.windowStart + step.verifyOffset;
                        const isVerifiedOk =
                          (step.phase === 'verify-match-char' || step.phase === 'found') &&
                          idx >= step.windowStart &&
                          idx < step.windowStart + step.verifiedCount;

                        let cellCls = 'bg-white text-[var(--ink-secondary)] border-[var(--border-soft)]';
                        if (isVerifyMismatch) {
                          cellCls = 'bg-red-600 text-white border-red-700 ring-3 ring-red-300';
                        } else if (isVerifiedOk) {
                          cellCls = 'bg-blue-600 text-white border-blue-700';
                        } else if (isDeparting) {
                          cellCls = 'bg-red-100 text-red-900 border-red-500 border-dashed';
                        } else if (isIncoming) {
                          cellCls = 'bg-blue-100 text-blue-950 border-blue-600 ring-2 ring-blue-300';
                        } else if (inWindow) {
                          cellCls = 'bg-white text-[var(--ink-primary)] border-blue-500';
                        }

                        return (
                          <div
                            key={idx}
                            className="shrink-0 flex flex-col items-center"
                            style={{ width: CELL_W, marginRight: CELL_GAP }}
                          >
                            <div
                              className={`algo-tile flex h-12 w-12 items-center justify-center rounded-xl border-2 font-mono text-lg font-bold select-none ${cellCls}`}
                            >
                              {ch}
                            </div>
                            <span className="mt-1 font-mono text-xs text-[var(--ink-muted)]">
                              {idx}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Aligned Pattern Tape P below window */}
                  <div
                    className="mt-4 transition-all duration-250"
                    style={{ paddingLeft: step.windowStart * COL_STEP }}
                  >
                    <div className="flex items-start">
                      {step.pattern.map((ch, pIdx) => {
                        const isVerifyMismatch =
                          step.phase === 'spurious-hit' && step.verifyOffset === pIdx;
                        const isVerifiedOk =
                          (step.phase === 'verify-match-char' || step.phase === 'found') &&
                          pIdx < step.verifiedCount;

                        let pCls = 'bg-white text-[var(--ink-primary)] border-blue-300';
                        if (isVerifyMismatch) {
                          pCls = 'bg-red-600 text-white border-red-700 ring-3 ring-red-300';
                        } else if (isVerifiedOk) {
                          pCls = 'bg-blue-600 text-white border-blue-700';
                        }

                        return (
                          <div
                            key={pIdx}
                            className="shrink-0 flex flex-col items-center"
                            style={{ width: CELL_W, marginRight: CELL_GAP }}
                          >
                            <div
                              className={`algo-tile flex h-12 w-12 items-center justify-center rounded-xl border-2 font-mono text-lg font-bold select-none ${pCls}`}
                            >
                              {ch}
                            </div>
                            <span className="mt-1 font-mono text-xs text-[var(--ink-muted)]">
                              P[{pIdx}]
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Bottom PointerArrow for check1by1 offset j during verification */}
                  <div className="relative h-14 mt-1">
                    {step.verifyOffset !== undefined && (
                      <div
                        className="absolute top-0 flex justify-center transition-all duration-200"
                        style={{
                          left: (step.windowStart + step.verifyOffset) * COL_STEP,
                          width: CELL_W,
                        }}
                      >
                        <PointerArrow
                          label={`核对 j = ${step.verifyOffset}`}
                          direction="up"
                          tone={step.phase === 'spurious-hit' ? 'rose' : 'blue'}
                        />
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Window Fingerprint Trail */}
              <div className="rounded-xl border border-[var(--border-soft)] bg-white p-4 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                  <span className="font-semibold text-[var(--ink-primary)]">
                    已扫描窗口指纹轨迹
                  </span>
                  <div className="flex flex-wrap items-center gap-3 font-mono text-xs text-[var(--ink-secondary)]">
                    <span>窗口比对：{step.hashChecks} 次</span>
                    <span className={step.spuriousHits > 0 ? 'text-red-700 font-semibold' : ''}>
                      伪命中：{step.spuriousHits} 次
                    </span>
                    <span>逐字符核对：{step.charChecks} 次</span>
                  </div>
                </div>

                {step.windowHistory.length === 0 ? (
                  <p className="text-sm text-[var(--ink-muted)]">
                    尚未完成首个窗口比对，请点击播放或下一步观察各窗口指纹变化。
                  </p>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {step.windowHistory.map((rec) => (
                      <div
                        key={rec.index}
                        className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 font-mono text-xs ${
                          rec.status === 'match'
                            ? 'border-blue-500 bg-blue-50 text-blue-900 font-bold'
                            : rec.status === 'spurious'
                              ? 'border-red-500 bg-red-50 text-red-900 font-bold'
                              : 'border-[var(--border-soft)] bg-[#f8fbff] text-[var(--ink-secondary)]'
                        }`}
                      >
                        <span className="text-[var(--ink-muted)]">[{rec.index}]</span>
                        <span>{rec.substring}</span>
                        <span>~ {rec.hash}</span>
                        {rec.status === 'spurious' && (
                          <span className="rounded bg-red-200/80 px-1.5 text-xs font-sans text-red-900">
                            伪命中
                          </span>
                        )}
                        {rec.status === 'match' && (
                          <span className="rounded bg-blue-200/80 px-1.5 text-xs font-sans text-blue-900">
                            真匹配
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                )}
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
            title="参考代码：match_KR（Karp-Rabin 滚动指纹匹配）"
            lines={KARP_RABIN_CODE}
            activeLines={step?.codeLines ?? []}
            defaultOpen={false}
          />
        </div>
      }
      explanation={
        <div className="space-y-5 leading-8">
          <p className="leading-8">
            KMP 与 Boyer-Moore 都在研究「失配后如何借信息多跨几步」，而 Karp-Rabin 换了一个截然不同的代数视角：<strong>把字符串直接映射为整数</strong>。
            设字符集大小为 <MathFormula tex="R = |\Sigma|" />，把每个字符编号为 <MathFormula tex="0 \sim R - 1" />，那么任意长度为 <MathFormula tex="m" /> 的子串都可以唯一表示为 <MathFormula tex="R" /> 进制下的一个 <MathFormula tex="m" /> 位数（称为指纹 fingerprint）。比如十进制串 <code className="font-mono text-sm bg-[var(--surface-subtle)] px-1.5 py-0.5 rounded">&quot;18284&quot;</code> 就是整数 18284，26 进制字母串 <code className="font-mono text-sm bg-[var(--surface-subtle)] px-1.5 py-0.5 rounded">&quot;CAT&quot;</code> 对应 <MathFormula tex="2 \times 26^2 + 0 \times 26 + 19 = 1371" />。
          </p>

          <div className="space-y-2.5">
            <h3 className="text-lg font-semibold text-[var(--ink-primary)]">
              一、为何受限于 64 位字长必须取模 + 核对？
            </h3>
            <p className="leading-8">
              若不对指纹取模，一个长度为 <MathFormula tex="m" /> 的子串需要占用 <MathFormula tex="m \log_2 R" /> 个二进制位——哪怕在 ASCII 字符集下仅仅 <MathFormula tex="m = 10" /> 个字符就会达到 70 位，瞬间突破 64 位机器寄存器上限，导致每次整数运算退化为 <MathFormula tex="\Theta(m)" /> 的多精度大数运算。因此算法必须选定合适的质数模数 <MathFormula tex="M" /> 把指纹压缩进单个机器字长，并通过下式实现 <MathFormula tex="O(1)" /> 滚动更新：
            </p>
            <MathFormula
              display
              tex="\text{hash}(T_{i+1}) = \Big(\big(\text{hash}(T_i) - \text{digit}(T[i]) \cdot S\big)\cdot R + \text{digit}(T[i+m])\Big) \bmod M,\quad S = R^{m-1} \bmod M"
            />
            <p className="leading-8">
              取模压缩意味着不同子串可能落入同一余数（<strong>散列冲突 / 伪命中</strong>），所以每当指纹相等时，必须调用 <code className="font-mono text-sm bg-[var(--surface-subtle)] px-1.5 py-0.5 rounded">check1by1</code> 逐字符核对，以此确保 100% 正确。
            </p>
          </div>

          <div className="space-y-2.5">
            <h3 className="text-lg font-semibold text-[var(--ink-primary)]">
              二、两个工程关键细节：质数模数与负余数陷阱
            </h3>
            <ul className="list-disc pl-6 space-y-2 text-[var(--ink-secondary)]">
              <li>
                <strong>为何模数 M 必须与基数 R 互素（通常选大质数）：</strong>一旦 <MathFormula tex="\gcd(M, R) > 1" />（例如十进制 <MathFormula tex="R = 10" /> 却取 <MathFormula tex="M = 100" />），当 <MathFormula tex="m \ge 3" /> 时 <MathFormula tex="R^{m-1}" /> 直接被 <MathFormula tex="M" /> 整除，导致最高位权重 <MathFormula tex="S = R^{m-1} \bmod M = 0" />。所有高位字符彻底丢失、指纹退化为“只看末尾几位”，引发大面积伪命中雪崩。
              </li>
              <li>
                <strong>滚动减法中的负余数陷阱：</strong>在 C++、Java 或 JavaScript 中，对负数执行 <code>% M</code> 会保留负号；而滚动更新第一步 <code>hashT - digit(T[i]) * S</code> 很可能小于 0。实现时务必在减法后加上 <MathFormula tex="M" />（或写成 <code>((val % M) + M) % M</code>）再取模，把指纹牢牢锁定在 <MathFormula tex="[0, M - 1]" /> 区间内。
              </li>
            </ul>
          </div>
        </div>
      }
      complexityLab={
        <div className="space-y-5">
          {/* Lab A: Modulus M & Collision Rate */}
          <div className="rounded-2xl border border-[var(--border-soft)] bg-white p-6 space-y-5">
            <div className="space-y-1.5">
              <h3 className="text-lg font-semibold text-[var(--ink-primary)]">
                实验 A：模数 M 的选取为何必须避开与基数 R 有公因子的合数
              </h3>
              <p className="text-sm sm:text-base leading-7 text-[var(--ink-secondary)]">
                在长度为 600 的十进制数字串（<MathFormula tex="R = 10" />）中检索 5 位模式串 <code className="font-mono text-sm">&quot;18284&quot;</code>（全程无真匹配，每次指纹命中均为伪命中）。点击下方不同模数，对比质数模数与合数模数（特别是 <MathFormula tex="M = 100" />）的冲突率与最高位权重 <MathFormula tex="S = 10^4 \bmod M" />。
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              {modulusBench.map((item) => {
                const active = item.modulus === selectedLabMod;
                return (
                  <button
                    key={item.modulus}
                    type="button"
                    onClick={() => setSelectedLabMod(item.modulus)}
                    className={`rounded-lg border px-3 py-1.5 font-mono text-sm transition ${
                      active
                        ? item.gcdWithR > 1
                          ? 'border-red-600 bg-red-600 text-white font-semibold'
                          : 'border-blue-600 bg-blue-700 text-white font-semibold'
                        : 'border-[var(--border-soft)] bg-[var(--surface-subtle)] text-[var(--ink-secondary)] hover:border-blue-400'
                    }`}
                  >
                    M = {item.modulus} {item.isPrime ? '（质数）' : '（合数）'}
                  </button>
                );
              })}
            </div>

            {selectedBench && (
              <div
                className={`flex items-start gap-2.5 rounded-xl border px-4 py-3 text-sm sm:text-base leading-7 ${
                  selectedBench.highWeightS === 0 || selectedBench.gcdWithR > 1
                    ? 'border-red-200 bg-red-50/55 text-red-950'
                    : 'border-blue-200 bg-blue-50/55 text-blue-950'
                }`}
              >
                {selectedBench.highWeightS === 0 || selectedBench.gcdWithR > 1 ? (
                  <ShieldAlert className="h-5 w-5 shrink-0 mt-1 text-red-600" />
                ) : (
                  <CheckCircle2 className="h-5 w-5 shrink-0 mt-1 text-blue-600" />
                )}
                <span>
                  <strong>M = {selectedBench.modulus} 诊断：</strong>
                  {selectedBench.note}（实测 596 个窗口发生{' '}
                  <strong>{selectedBench.spuriousHits}</strong> 次伪命中，占比{' '}
                  {(selectedBench.empiricalHitRate * 100).toFixed(2)}%，理论均匀冲突率为{' '}
                  {(selectedBench.theoreticalRate * 100).toFixed(2)}%。）
                </span>
              </div>
            )}

            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm sm:text-base leading-7 border-collapse">
                <thead>
                  <tr className="border-b border-[var(--border-soft)] text-[var(--ink-muted)]">
                    <th className="py-2 pr-3 font-semibold whitespace-nowrap">模数 M</th>
                    <th className="py-2 pr-3 font-semibold whitespace-nowrap">性质</th>
                    <th className="py-2 pr-3 font-semibold whitespace-nowrap">gcd(M, 10)</th>
                    <th className="py-2 pr-3 font-semibold whitespace-nowrap">高位权重 S</th>
                    <th className="py-2 pr-3 font-semibold whitespace-nowrap">伪命中次数</th>
                    <th className="py-2 font-semibold whitespace-nowrap">额外字符核对</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-soft)] font-mono text-sm">
                  {modulusBench.map((row) => {
                    const isBad = row.gcdWithR > 1;
                    const isSel = row.modulus === selectedLabMod;
                    return (
                      <tr
                        key={row.modulus}
                        onClick={() => setSelectedLabMod(row.modulus)}
                        className={`cursor-pointer transition ${
                          isSel
                            ? 'bg-blue-50/70'
                            : isBad
                              ? 'bg-red-50/25 hover:bg-red-50/50'
                              : 'hover:bg-[var(--surface-subtle)]'
                        }`}
                      >
                        <td className="py-2 pr-3 font-bold text-[var(--ink-primary)]">{row.modulus}</td>
                        <td className="py-2 pr-3 font-sans">
                          <span
                            className={`inline-flex rounded px-2 py-0.5 text-xs font-medium ${
                              row.isPrime
                                ? 'bg-blue-100 text-blue-800'
                                : 'bg-red-100 text-red-800'
                            }`}
                          >
                            {row.isPrime ? '质数' : '合数'}
                          </span>
                        </td>
                        <td className={`py-2 pr-3 ${isBad ? 'text-red-700 font-bold' : ''}`}>
                          {row.gcdWithR}
                        </td>
                        <td className={`py-2 pr-3 ${row.highWeightS === 0 ? 'text-red-700 font-bold' : ''}`}>
                          {row.highWeightS}
                        </td>
                        <td className="py-2 pr-3">
                          <div className="flex items-center gap-2">
                            <span className="w-8">{row.spuriousHits}</span>
                            <div className="h-2.5 w-24 rounded-full bg-[var(--surface-subtle)] overflow-hidden">
                              <div
                                className={`h-full ${isBad ? 'bg-red-500' : 'bg-blue-600'}`}
                                style={{ width: `${Math.min(100, (row.spuriousHits / 70) * 100)}%` }}
                              />
                            </div>
                          </div>
                        </td>
                        <td className="py-2">{row.charChecks} 次</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Lab B: Bit-Width & Uniform vs Logarithmic Cost Explorer */}
          <div className="rounded-2xl border border-[var(--border-soft)] bg-white p-6 space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="space-y-1.5">
                <h3 className="text-lg font-semibold text-[var(--ink-primary)] inline-flex items-center gap-2">
                  <Cpu className="h-5 w-5 text-[var(--algo-accent)]" />
                  实验 B：64 位字长障碍与一致代价 vs 对数代价准则
                </h3>
                <p className="text-sm sm:text-base leading-7 text-[var(--ink-secondary)]">
                  如果不对指纹取模，直接用精确的 <MathFormula tex="|\Sigma|" /> 进制大整数做比较，看起来似乎每次也能 <MathFormula tex="O(1)" /> 完成。但现实计算机的寄存器字长只有 64 位：当指纹宽度 <MathFormula tex="m \log_2 |\Sigma|" /> 越过 64 位红线后，单次整数加减与比较都会退化为 <MathFormula tex="\Theta(m \log |\Sigma|)" /> 的多精度运算。拖动滑块观察精确指纹如何撞上 64 位字长墙壁。
                </p>
              </div>
            </div>

            {/* Sliders & Alphabet selector */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 rounded-xl border border-[var(--border-soft)] bg-[var(--surface-subtle)] p-4">
              <div className="space-y-2">
                <div className="text-sm font-semibold text-[var(--ink-primary)]">
                  字符集规模 <MathFormula tex={`|\\Sigma| = ${bitAlphabetSize}`} />（每字符占{' '}
                  {bitsPerChar.toFixed(2)} 位）
                </div>
                <div className="flex flex-wrap gap-2">
                  {BIT_ALPHABETS.map((opt) => (
                    <button
                      key={opt.size}
                      type="button"
                      onClick={() => setBitAlphabetSize(opt.size)}
                      className={`rounded-lg border px-2.5 py-1 text-xs font-mono transition ${
                        bitAlphabetSize === opt.size
                          ? 'border-blue-600 bg-blue-700 text-white font-semibold'
                          : 'border-[var(--border-soft)] bg-white text-[var(--ink-secondary)] hover:border-blue-400'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span className="font-semibold text-[var(--ink-primary)]">
                    模式串长度 <MathFormula tex={`m = ${bitPatternLen}`} />
                  </span>
                  <span className="font-mono text-xs text-[var(--ink-secondary)]">
                    64 位字长安全上限：m ≤ {maxSafeM}
                  </span>
                </div>
                <input
                  type="range"
                  min={2}
                  max={32}
                  step={1}
                  value={bitPatternLen}
                  onChange={(e) => setBitPatternLen(Number(e.target.value))}
                  className="w-full h-2 accent-blue-600 cursor-pointer"
                />
                <div className="flex justify-between font-mono text-xs text-[var(--ink-muted)]">
                  <span>m = 2</span>
                  <span>m = 10（ASCII 临界 70 位）</span>
                  <span>m = 32</span>
                </div>
              </div>
            </div>

            {/* SVG Bit-Width Barrier Gauge (760x205, annotations cleanly above bars, zero dashed-line crossing) */}
            <div className="rounded-xl border border-[var(--border-soft)] bg-[#f5f8fc] p-4 overflow-x-auto">
              {(() => {
                const W = 760;
                const H = 205;
                const padL = 172;
                const padR = 30;
                const barW = W - padL - padR;
                const barH = 32;
                const maxScaleBits = Math.max(128, Math.ceil(exactBits / 32) * 32);
                const x64 = padL + (64 / maxScaleBits) * barW;
                const exactBarW = Math.min(barW, (exactBits / maxScaleBits) * barW);
                const modBarW = Math.max(12, (modularBits / maxScaleBits) * barW);
                const label64X = Math.max(padL + 85, Math.min(W - padR - 85, x64));

                const track1Y = 38;
                const track2Y = 122;

                return (
                  <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} className="mx-auto max-w-full">
                    {/* Track 1 bar */}
                    <text
                      x={padL - 14}
                      y={track1Y + barH / 2}
                      textAnchor="end"
                      dominantBaseline="central"
                      fontSize="15"
                      fontWeight="700"
                      fill="#0f172a"
                    >
                      不取模精确指纹
                    </text>
                    <rect x={padL} y={track1Y} width={barW} height={barH} rx={7} fill="#d4e0f0" />
                    <rect
                      x={padL}
                      y={track1Y}
                      width={exactBarW}
                      height={barH}
                      rx={7}
                      fill={exceedsWord ? '#dc2626' : '#2563eb'}
                    />

                    {/* Track 2 bar */}
                    <text
                      x={padL - 14}
                      y={track2Y + barH / 2}
                      textAnchor="end"
                      dominantBaseline="central"
                      fontSize="15"
                      fontWeight="700"
                      fill="#1d4ed8"
                    >
                      取模压缩指纹
                    </text>
                    <rect x={padL} y={track2Y} width={barW} height={barH} rx={7} fill="#d4e0f0" />
                    <rect x={padL} y={track2Y} width={modBarW} height={barH} rx={7} fill="#1d4ed8" />

                    {/* 64-bit machine word barrier vertical line (drawn behind value pills) */}
                    <line
                      x1={x64}
                      y1={34}
                      x2={x64}
                      y2={166}
                      stroke="#b91c1c"
                      strokeWidth="2.4"
                      strokeDasharray="6 4"
                    />

                    {/* Track 1 value annotation cleanly ABOVE bar 1 */}
                    <text
                      x={padL}
                      y={24}
                      textAnchor="start"
                      fontSize="15"
                      fontWeight="700"
                      fontFamily="Consolas, 'SimSun', monospace"
                      fill={exceedsWord ? '#b91c1c' : '#1d4ed8'}
                    >
                      {exactBits.toFixed(1)} bits（需 {exactWords64} 个 64 位字）
                    </text>

                    {/* Track 2 value annotation cleanly ABOVE bar 2 with soft background mask so red line never crosses text */}
                    <rect
                      x={padL - 2}
                      y={90}
                      width={430}
                      height={24}
                      rx={4}
                      fill="#f5f8fc"
                    />
                    <text
                      x={padL}
                      y={107}
                      textAnchor="start"
                      fontSize="15"
                      fontWeight="700"
                      fontFamily="Consolas, 'SimSun', monospace"
                      fill="#1d4ed8"
                    >
                      {modularBits} bits（M = {modulus}，恒定落入单字长内）
                    </text>

                    {/* Bottom 64-bit limit label clamped within [padL+85, W-padR-85] */}
                    <text
                      x={label64X}
                      y={186}
                      textAnchor="middle"
                      fontSize="15"
                      fontWeight="700"
                      fill="#b91c1c"
                    >
                      64 位机器字长上限
                    </text>
                  </svg>
                );
              })()}
            </div>

            {exceedsWord && (
              <div className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50/60 px-4 py-3 text-sm sm:text-base leading-7 text-red-950">
                <AlertTriangle className="h-5 w-5 shrink-0 mt-1 text-red-600" />
                <span>
                  当前参数下精确指纹宽度达到 <strong>{exactBits.toFixed(1)} 位</strong>，已经超过 64 位寄存器上限（需要 {exactWords64} 个机器字拼接表示）。此时单次指纹运算不再是 O(1)，必须按对数代价准则按位宽计费。
                </span>
              </div>
            )}

            {/* Uniform vs Logarithmic Cost Criterion Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm sm:text-base leading-7 border-collapse">
                <thead>
                  <tr className="border-b border-[var(--border-soft)] text-[var(--ink-muted)]">
                    <th className="py-2.5 pr-4 font-semibold whitespace-nowrap">算法 / 场景</th>
                    <th className="py-2.5 pr-4 font-semibold whitespace-nowrap">一致代价准则（Uniform）</th>
                    <th className="py-2.5 pr-4 font-semibold whitespace-nowrap">对数代价准则（Logarithmic）</th>
                    <th className="py-2.5 font-semibold">核心结论</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-soft)]">
                  <tr>
                    <td className="py-3 pr-4 font-semibold text-[var(--ink-primary)] whitespace-nowrap">
                      不取模精确指纹
                    </td>
                    <td className="py-3 pr-4">
                      <MathFormula tex="O(n + m)" />（假设字长无限）
                    </td>
                    <td className="py-3 pr-4 text-red-700 font-semibold">
                      <MathFormula tex="\Theta(n \cdot m \log |\Sigma|)" />
                    </td>
                    <td className="py-3 text-[var(--ink-secondary)]">
                      每次大数比较与移位耗时 <MathFormula tex="\Theta(m)" />，实际退化至与蛮力算法相当。
                    </td>
                  </tr>
                  <tr>
                    <td className="py-3 pr-4 font-semibold text-blue-900 whitespace-nowrap">
                      取模 Karp-Rabin
                    </td>
                    <td className="py-3 pr-4">
                      期望 <MathFormula tex="O(n + m)" />
                    </td>
                    <td className="py-3 pr-4 text-blue-700 font-semibold">
                      期望 <MathFormula tex="O((n + m) \log M)" />
                    </td>
                    <td className="py-3 text-[var(--ink-secondary)]">
                      模数 <MathFormula tex="M" /> 固定在单机器字长内，位宽与 <MathFormula tex="m" /> 解耦，真正恢复期望线性时间。
                    </td>
                  </tr>
                  <tr>
                    <td className="py-3 pr-4 font-semibold text-[var(--ink-primary)] whitespace-nowrap">
                      快速幂 <code className="font-mono text-sm">power(a, n)</code>
                    </td>
                    <td className="py-3 pr-4">
                      <MathFormula tex="O(\log n)" /> 次乘法
                    </td>
                    <td className="py-3 pr-4 text-red-700 font-semibold">
                      输出位宽达 <MathFormula tex="\Theta(n \log a)" />
                    </td>
                    <td className="py-3 text-[var(--ink-secondary)]">
                      这揭示了位宽悖论：若结果不取模，仅输出 <MathFormula tex="a^n" /> 就需要 <MathFormula tex="\Omega(n)" /> 时间。
                    </td>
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
