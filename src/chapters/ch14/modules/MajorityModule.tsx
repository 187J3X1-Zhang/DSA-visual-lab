import { useMemo, useState } from 'react';
import { CheckCircle2, XCircle, Scissors, HelpCircle, Play } from 'lucide-react';
import { AlgorithmPageShell } from '../../../components/common/AlgorithmPageShell';
import { PlaybackBar } from '../../../components/common/PlaybackBar';
import { CodePanel } from '../../../components/common/CodePanel';
import { MathFormula } from '../../../components/common/MathFormula';
import { PointerArrow } from '../../../components/common/PointerArrow';
import { MAJORITY_CODE, generateMajorityTrace } from '../algorithms/majorityTrace';

const MAJ_PRESETS = [
  {
    id: 'has-maj',
    label: '存在多数元素（3 占 6/9）',
    values: [3, 5, 3, 2, 3, 3, 1, 3, 3],
  },
  {
    id: 'pi-trap',
    label: '经典反例：圆周率各位（众数未过半）',
    values: [3, 1, 4, 1, 5, 9, 2, 6, 5, 3, 5],
  },
  {
    id: 'multi-prune',
    label: '多段前缀依次抵消（4 占 6/11）',
    values: [1, 2, 7, 7, 8, 4, 4, 4, 4, 4, 4],
  },
  {
    id: 'exact-half',
    label: '边界案例：恰占一半（2 占 3/6）',
    values: [2, 1, 2, 3, 2, 4],
  },
];

export function MajorityModule() {
  const [values, setValues] = useState<number[]>(MAJ_PRESETS[0].values);
  const [customInput, setCustomInput] = useState(MAJ_PRESETS[0].values.join(', '));
  const [stepIndex, setStepIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [speedMs, setSpeedMs] = useState(900);

  const [proofCase, setProofCase] = useState<'same' | 'diff'>('diff');
  const [showHalfAnswer, setShowHalfAnswer] = useState(false);

  const trace = useMemo(() => generateMajorityTrace(values), [values]);
  const safeIdx = Math.min(stepIndex, Math.max(0, trace.length - 1));
  const step = trace[safeIdx];

  const applyValues = (next: number[]) => {
    const clean = next.slice(0, 14);
    if (clean.length < 1) return;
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
    if (parsed.length >= 1) applyValues(parsed);
  };

  const isPrunedIdx = (idx: number) =>
    step?.prunedPrefixes.some((p) => idx >= p.start && idx <= p.end) ?? false;

  const isPrunedEnd = (idx: number) =>
    step?.prunedPrefixes.some((p) => idx === p.end) ?? false;

  return (
    <AlgorithmPageShell
      sectionCode="14-B1"
      title="多数元素：前缀剪枝与两趟线性扫描"
      subtitle="Majority Element · 减而治之 · 无序序列 O(n) 时间、O(1) 空间"
      coreIdea="所谓多数元素，是指在数组中出现次数严格超过总数一半的元素。由于它比其余所有元素加起来还要多，只要在扫描过程中发现某一段前缀里，当前候选者恰好占了一半（与其他元素刚好一对一抵消），就可以把整段前缀安全地剪掉——真正的多数元素（如果存在）在剩下的后缀中依然一定占据超过一半的比例。"
      complexityMetrics={[
        { label: '时间复杂度', formula: 'O(n)', note: '只需两趟从左到右的线性扫描', tone: 'good' },
        { label: '额外辅助空间', formula: 'O(1)', note: '仅需候选值 maj 与差额计数器 c', tone: 'good' },
        { label: '元素操作要求', formula: '\\text{仅需判等 } ==', note: '不要求元素可比较大小，也不需要散列表', tone: 'good' },
        { label: '第二趟验证', formula: '\\text{不可省略}', note: '第一趟只能筛出唯一可能人选，仍需核实次数', tone: 'warn' },
      ]}
      visualization={
        <div className="space-y-5">
          {/* Presets + custom */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              {MAJ_PRESETS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => applyValues(p.values)}
                  className="rounded-lg border border-[var(--border-soft)] bg-white px-3 py-1.5 text-sm text-[var(--ink-secondary)] hover:border-blue-400 hover:text-blue-800 transition"
                >
                  {p.label}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-2 text-sm">
              <input
                type="text"
                value={customInput}
                onChange={(e) => setCustomInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleCustomApply()}
                className="w-48 rounded-lg border border-[var(--border-soft)] bg-[var(--surface-subtle)] px-3 py-1.5 font-mono text-sm focus:border-blue-500 focus:bg-white focus:outline-none"
                placeholder="如 3, 5, 3, 2, 3"
              />
              <button
                type="button"
                onClick={handleCustomApply}
                className="rounded-lg border border-[var(--border-strong)] bg-white px-3 py-1.5 text-sm font-medium hover:bg-[var(--surface-subtle)]"
              >
                应用
              </button>
            </div>
          </div>

          {/* Main Stage */}
          {step && (
            <div className="rounded-2xl border border-[var(--border-soft)] bg-[#f5f8fc] p-5 sm:p-6 space-y-6">
              {/* Live registers */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span
                    className={`rounded-full px-3.5 py-1 text-sm font-semibold ${
                      step.phase === 'verify'
                        ? 'bg-blue-100 text-blue-900 border border-blue-300'
                        : step.phase === 'done'
                          ? step.isMajority
                            ? 'bg-blue-600 text-white border border-blue-700'
                            : 'bg-red-50 text-red-800 border border-red-300'
                          : 'bg-blue-50 text-blue-900 border border-blue-200'
                    }`}
                  >
                    {step.phase === 'init' && '准备开始'}
                    {step.phase === 'candidate' && '第一阶段：candidate() 筛选候选者'}
                    {step.phase === 'verify' && '第二阶段：majority() 核实出现次数'}
                    {step.phase === 'done' && (step.isMajority ? '验证通过：存在多数元素' : '验证未通过：不存在多数元素')}
                  </span>

                  <div className="inline-flex items-center gap-2 rounded-xl border border-[var(--border-soft)] bg-white px-3.5 py-1.5 font-mono text-sm">
                    <span className="text-[var(--ink-secondary)]">当前候选者 maj =</span>
                    <strong className="text-red-700 text-base">
                      {step.maj === null ? '—' : step.maj}
                    </strong>
                  </div>
                </div>

                {/* Net advantage / verify meter */}
                <div className="flex items-center gap-3">
                  {step.phase === 'candidate' || step.phase === 'init' ? (
                    <div className="flex items-center gap-2.5 rounded-xl border border-[var(--border-soft)] bg-white px-3.5 py-1.5 text-sm">
                      <span className="text-[var(--ink-secondary)]">净领先差额 c：</span>
                      {step.counter === 0 ? (
                        <strong className="font-mono text-sm text-red-700 bg-red-50 border border-red-200 rounded-md px-2 py-0.5">
                          0（已抵消）
                        </strong>
                      ) : (
                        <>
                          <div className="flex items-center gap-1">
                            {Array.from({ length: step.counter }, (_, idx) => (
                              <span
                                key={idx}
                                className="h-3.5 w-3.5 rounded-full bg-blue-600"
                              />
                            ))}
                          </div>
                          <strong className="font-mono text-base text-blue-800">
                            {step.counter}
                          </strong>
                        </>
                      )}
                    </div>
                  ) : (
                    <div className="flex items-center gap-2 rounded-xl border border-blue-200 bg-blue-50/70 px-3.5 py-1.5 font-mono text-sm text-blue-900">
                      <span>
                        累计出现 s = <strong>{step.verifyCount}</strong> / {step.array.length}
                      </span>
                      <span className="text-blue-700">
                        （需要超过 {(step.array.length / 2).toFixed(1)}）
                      </span>
                    </div>
                  )}
                </div>
              </div>

              {/* Larger Array Tiles + Vertical Dashed Scissor Dividers + Real Pointer Arrow */}
              <div className="overflow-x-auto pb-2">
                <div className="inline-flex min-w-full justify-center items-start gap-2.5 px-2">
                  {step.array.map((val, idx) => {
                    const showPruneView = step.phase === 'candidate' || step.phase === 'init';
                    const pruned = showPruneView && isPrunedIdx(idx);
                    const hasDividerAfter =
                      showPruneView && isPrunedEnd(idx) && idx < step.array.length - 1;
                    const isCursor = step.cursor === idx;
                    const matchesMaj = step.maj !== null && val === step.maj;
                    const inActiveWindow =
                      step.phase === 'candidate' &&
                      idx >= step.activePrefixStart &&
                      idx <= step.cursor;

                    let cls = 'bg-white border-[var(--border-soft)] text-[var(--ink-primary)]';
                    if (step.phase === 'verify' || step.phase === 'done') {
                      if (idx <= step.cursor && matchesMaj) {
                        cls = 'bg-blue-600 border-blue-700 text-white';
                      } else if (idx <= step.cursor) {
                        cls = 'bg-slate-100 border-slate-200 text-slate-400';
                      }
                    } else if (pruned) {
                      cls = 'bg-slate-100 border-slate-300 text-slate-400 opacity-60 line-through';
                    } else if (inActiveWindow && matchesMaj) {
                      cls = 'bg-blue-600 border-blue-700 text-white';
                    } else if (inActiveWindow && !matchesMaj) {
                      cls = 'bg-red-50 border-red-300 text-red-900';
                    }

                    return (
                      <div key={idx} className="flex items-start shrink-0">
                        <div className="flex flex-col items-center w-[62px] shrink-0">
                          <span className="mb-1.5 font-mono text-xs text-[var(--ink-muted)]">
                            [{idx}]
                          </span>
                          <div
                            className={`algo-tile flex h-[62px] w-[62px] items-center justify-center rounded-xl border text-xl font-bold ${cls} ${
                              isCursor ? 'ring-3 ring-red-500 ring-offset-2 scale-105' : ''
                            }`}
                          >
                            {val}
                          </div>
                          <div className="mt-1.5 min-h-[54px] flex flex-col items-center">
                            {isCursor ? (
                              <PointerArrow label="i" tone="rose" />
                            ) : pruned ? (
                              <span className="mt-1 text-xs font-medium text-slate-400">已剪除</span>
                            ) : null}
                          </div>
                        </div>

                        {hasDividerAfter && (
                          <div
                            className="mx-1.5 flex flex-col items-center justify-center pt-5 self-stretch"
                            title="平衡前缀剪枝分界线"
                          >
                            <Scissors className="h-4 w-4 text-red-500 -rotate-90 mb-1 shrink-0" />
                            <div className="w-0 h-[62px] border-l-2 border-dashed border-red-400" />
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Pruned prefix history */}
              {step.prunedPrefixes.length > 0 && (
                <div className="flex flex-wrap items-center gap-2 text-sm">
                  <span className="inline-flex items-center gap-1.5 text-[var(--ink-secondary)] font-medium">
                    <Scissors className="h-4 w-4 text-red-500" />
                    已安全剪除的平衡前缀：
                  </span>
                  {step.prunedPrefixes.map((p, idx) => (
                    <span
                      key={idx}
                      className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 font-mono text-xs text-slate-700"
                    >
                      P{idx + 1} = [{p.start}..{p.end}]（候选 {p.candidateVal} 占 {(p.end - p.start + 1) / 2}/{p.end - p.start + 1}）
                    </span>
                  ))}
                </div>
              )}

              {/* Final verdict */}
              {step.phase === 'done' && (
                <div
                  className={`flex items-center gap-2.5 rounded-xl border px-4 py-3 text-sm font-medium ${
                    step.isMajority
                      ? 'border-blue-300 bg-blue-50 text-blue-950'
                      : 'border-red-300 bg-red-50 text-red-950'
                  }`}
                >
                  {step.isMajority ? (
                    <CheckCircle2 className="h-5 w-5 text-blue-600 shrink-0" />
                  ) : (
                    <XCircle className="h-5 w-5 text-red-600 shrink-0" />
                  )}
                  <span>{step.invariantText}</span>
                </div>
              )}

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
            title="参考代码：candidate() 与 majority()（C++）"
            lines={MAJORITY_CODE}
            activeLines={step?.codeLines ?? []}
            defaultOpen={false}
          />
        </div>
      }
      explanation={
        <div className="space-y-4">
          <p className="leading-8">
            首先需要区分两个容易混淆的概念：<strong>众数（mode）</strong>是指出现次数最多的元素，但它未必超过总数的一半（例如圆周率的前 11 位数字 3, 1, 4, 1, 5, 9, 2, 6, 5, 3, 5 中，5 出现了 3 次是众数，但没有超过 11/2）；而<strong>多数元素（majority）</strong>要求出现次数<strong>严格大于</strong> <MathFormula tex="n/2" />。
          </p>
          <p className="leading-8">
            如果先排序再看中位数，需要 <MathFormula tex="O(n\log n)" /> 时间；如果用散列表统计频次，又需要额外的 <MathFormula tex="O(n)" /> 空间。Boyer-Moore 算法的思路非常启发式：既然最后无论如何都可以花 <MathFormula tex="O(n)" /> 时间去数一遍某个候选者到底出现了几次，那么在第一趟扫描时，我们<strong>不妨先假设数组中确实存在多数元素 <MathFormula tex="m" /></strong>，看看怎样用最少的变量把它唯一筛选出来。
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="rounded-xl border border-red-200 bg-red-50/45 p-4 space-y-2">
              <h4 className="text-base font-semibold text-red-950">
                难点一：第一阶段只是必要条件，不是充分条件
              </h4>
              <p className="text-sm leading-7 text-[var(--ink-secondary)]">
                即使最终 <code className="font-mono">c &gt; 0</code>，留下的 <code className="font-mono">maj</code> 也未必是多数元素。例如数组 <code className="font-mono bg-white px-1.5 py-0.5 rounded border border-red-200">[1, 2, 3]</code> 中，<code className="font-mono">[1, 2]</code> 抵消归零后，第一趟结束时仍会得到 <code className="font-mono">maj = 3, c = 1</code>，但 3 只出现 1 次。因此第二趟 <code className="font-mono">majority()</code> 计数验证绝对不能省。
              </p>
            </div>
            <div className="rounded-xl border border-blue-200 bg-blue-50/45 p-4 space-y-2">
              <h4 className="text-base font-semibold text-blue-950">
                难点二：剪除前缀里“装错了候选者”为什么依然安全？
              </h4>
              <p className="text-sm leading-7 text-[var(--ink-secondary)]">
                当候选者 <MathFormula tex="x \neq m" /> 时，既然长度为 <MathFormula tex="2t" /> 的前缀 <MathFormula tex="P" /> 里有恰好 <MathFormula tex="t" /> 个位置已被 <MathFormula tex="x" /> 填满，根据<strong>鸽巢原理</strong>，真正的多数元素 <MathFormula tex="m" /> 在 <MathFormula tex="P" /> 中至多只能占到剩下的 <MathFormula tex="t" /> 个空位，因此剪掉 <MathFormula tex="P" /> 绝不会削弱 <MathFormula tex="m" /> 在后缀中的过半优势。
              </p>
            </div>
          </div>
        </div>
      }
      complexityLab={
        <div className="rounded-2xl border border-[var(--border-soft)] bg-white p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-1.5">
              <h3 className="text-lg font-semibold text-[var(--ink-primary)]">
                正确性证明：为什么剪掉“候选者恰占一半”的前缀 P，不会漏掉真正的多数元素？
              </h3>
              <p className="text-sm sm:text-base leading-8 text-[var(--ink-secondary)]">
                假设原数组 <MathFormula tex="A" /> 中确实存在多数元素 <MathFormula tex="m" />，记它在数组中的净领先数量为 <MathFormula tex="\Delta(A) = \#m - \#(\neg m) > 0" />。无论前缀 <MathFormula tex="P" /> 里的临时候选者 <MathFormula tex="x" /> 是不是真正的 <MathFormula tex="m" />，都可以分两种情况验证：
              </p>
            </div>
            <div className="inline-flex rounded-lg border border-[var(--border-soft)] bg-[var(--surface-subtle)] p-1">
              <button
                type="button"
                onClick={() => setProofCase('same')}
                className={`rounded-md px-3.5 py-1.5 text-sm font-medium transition ${
                  proofCase === 'same'
                    ? 'bg-white text-blue-800 shadow-2xs font-semibold'
                    : 'text-[var(--ink-secondary)]'
                }`}
              >
                情形 1：前缀候选 x = m
              </button>
              <button
                type="button"
                onClick={() => setProofCase('diff')}
                className={`rounded-md px-3.5 py-1.5 text-sm font-medium transition ${
                  proofCase === 'diff'
                    ? 'bg-white text-blue-800 shadow-2xs font-semibold'
                    : 'text-[var(--ink-secondary)]'
                }`}
              >
                情形 2：前缀候选 x ≠ m
              </button>
            </div>
          </div>

          <div className="rounded-xl border border-[var(--border-soft)] bg-[#f5f8fc] p-5 space-y-4">
            <div className="flex min-h-[52px] w-full rounded-lg overflow-hidden font-mono text-sm font-bold text-white">
              <div className="w-[40%] bg-slate-500 flex items-center justify-center border-r-2 border-white px-2 py-2 text-center">
                剪除的前缀 P（长度 2t）
              </div>
              <div className="w-[60%] bg-blue-600 flex items-center justify-center px-2 py-2 text-center">
                剩余后缀 A − P（长度 n − 2t）
              </div>
            </div>

            {proofCase === 'same' ? (
              <div className="rounded-xl bg-white border border-blue-200 p-5 text-sm sm:text-base leading-8 space-y-2">
                <div className="font-semibold text-blue-950">
                  情形 1：前缀中的候选者恰好就是真多数元素（<MathFormula tex="x = m" />）
                </div>
                <p className="text-[var(--ink-secondary)]">
                  因为计数器归零，所以在长度为 <MathFormula tex="2t" /> 的前缀 <MathFormula tex="P" /> 里，<MathFormula tex="m" /> 恰好出现了 <MathFormula tex="t" /> 次，而其他元素合起来也恰好出现了 <MathFormula tex="t" /> 次。把 <MathFormula tex="P" /> 整体拿掉后，<MathFormula tex="m" /> 和非 <MathFormula tex="m" /> 各少了 <MathFormula tex="t" /> 个，净优势完全不变：
                </p>
                <MathFormula
                  display
                  tex="\Delta(A - P) = \Delta(A) - (t - t) = \Delta(A) > 0"
                />
              </div>
            ) : (
              <div className="rounded-xl bg-white border border-red-200 p-5 text-sm sm:text-base leading-8 space-y-2">
                <div className="font-semibold text-red-950">
                  情形 2：前缀中的候选者并不是真多数元素（<MathFormula tex="x \neq m" />）
                </div>
                <p className="text-[var(--ink-secondary)]">
                  在长度为 <MathFormula tex="2t" /> 的前缀 <MathFormula tex="P" /> 中，既然 <MathFormula tex="x" /> 自己已经占满了一半（<MathFormula tex="t" /> 个），那么剩下的位置总共只有 <MathFormula tex="t" /> 个。由鸽巢原理，真多数元素 <MathFormula tex="m" /> 在 <MathFormula tex="P" /> 中<strong>最多只会出现 <MathFormula tex="t" /> 次</strong>，而非 <MathFormula tex="m" /> 元素则<strong>至少出现了 <MathFormula tex="t" /> 次</strong>。因此剪掉 <MathFormula tex="P" /> 只会让 <MathFormula tex="m" /> 的净优势保持不变甚至变得更大：
                </p>
                <MathFormula
                  display
                  tex="\Delta(A - P) = \Delta(A) - \bigl(\#_P(m) - \#_P(\neg m)\bigr) \ge \Delta(A) > 0"
                />
              </div>
            )}
          </div>

          {/* Bonus question */}
          <div className="rounded-xl border border-blue-200 bg-blue-50/45 p-5 space-y-3">
            <button
              type="button"
              onClick={() => setShowHalfAnswer((v) => !v)}
              className="flex w-full items-center justify-between text-left text-sm sm:text-base font-semibold text-blue-950"
            >
              <span className="inline-flex items-center gap-2">
                <HelpCircle className="h-5 w-5 text-blue-600 shrink-0" />
                延伸思考：如果把多数元素的标准从“严格超过一半（&gt; n/2）”放宽为“至少一半（≥ n/2）”，算法要怎样修改？
              </span>
              <span className="underline text-sm shrink-0 ml-3">{showHalfAnswer ? '收起解析' : '展开解析'}</span>
            </button>
            {showHalfAnswer && (
              <div className="pt-3 border-t border-blue-200/80 text-sm sm:text-base text-[var(--ink-secondary)] leading-8 space-y-3">
                <p>
                  可以试试反例 <code className="font-mono bg-white px-1.5 py-0.5 rounded border border-blue-200 text-blue-950">[1, 2, 3, 2]</code>（长度 4，元素 2 恰占一半）：前两个元素 <code className="font-mono">[1, 2]</code> 抵消归零，后两个元素 <code className="font-mono">[3, 2]</code> 又恰好抵消归零，导致第一趟结束时候选者停留在 <code className="font-mono">3</code> 上，从而漏掉了真正占一半的元素 <code className="font-mono">2</code>。
                </p>
                <div>
                  <button
                    type="button"
                    onClick={() => applyValues([1, 2, 3, 2])}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-blue-400 bg-white px-3.5 py-1.5 text-sm font-semibold text-blue-800 hover:bg-blue-600 hover:text-white transition"
                  >
                    <Play className="h-3.5 w-3.5" />
                    一键载入反例 [1, 2, 3, 2] 到上方舞台观察
                  </button>
                </div>
                <p>
                  <strong>修正思路：</strong>仔细观察可以发现，只有当数组长度为偶数且每段都被 1:1 恰好抵消时，真答案才可能被最后一轮“同归于尽”地剪掉。而在最后一段被抵消时，真答案要么是该段的候选者，要么就是压垮计数器的<strong>最后一个元素 <code className="font-mono">A[n-1]</code></strong>。因此，只需在第二趟验证时同时统计 <code className="font-mono">candidate()</code> 返回的 <code className="font-mono">maj</code> 与末元素 <code className="font-mono">A[n-1]</code> 的出现次数即可，时间依然是 <MathFormula tex="O(n)" />，空间依然是 <MathFormula tex="O(1)" />。
                </p>
              </div>
            )}
          </div>
        </div>
      }
    />
  );
}
