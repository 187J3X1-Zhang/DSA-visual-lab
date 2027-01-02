import type { ProofProps } from '../../../../lesson/types'
import { useState } from 'react'
import { HelpCircle, Play } from 'lucide-react'
import { MathFormula } from '../../../../ui/MathFormula'
export default function Experiment({ apply }: ProofProps) {
  const [proofCase, setProofCase] = useState<'same' | 'diff'>('diff')
  const [showHalfAnswer, setShowHalfAnswer] = useState(false)
  const applyValues = (values: number[]) => apply({ values })
  return (
    <div className="proof">
      <div className="rounded-xl border border-[var(--color-line)] bg-white p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1.5">
            <h3 className="text-lg font-semibold text-[var(--color-ink)]">
              删去一段可以两两抵消的前缀，原来的多数元素仍然占多数
            </h3>
            <p className="text-sm sm:text-base leading-8 text-[var(--color-ink-2)]">
              假设原数组 <MathFormula tex="A" /> 中确实存在多数元素 <MathFormula tex="m" />
              ，记它在数组中的净领先数量为 <MathFormula tex="\Delta(A) = \#m - \#(\neg m) > 0" />
              。无论前缀 <MathFormula tex="P" /> 里的临时候选者 <MathFormula tex="x" /> 是不是真正的{' '}
              <MathFormula tex="m" />
              ，都可以分两种情况验证：
            </p>
          </div>
          <div className="inline-flex rounded-lg border border-[var(--color-line)] bg-[var(--color-surface-2)] p-1">
            <button
              type="button"
              onClick={() => setProofCase('same')}
              className={`rounded-md px-3.5 py-1.5 text-sm font-medium transition ${
                proofCase === 'same' ? 'bg-white text-ink  font-semibold' : 'text-[var(--color-ink-2)]'
              }`}
            >
              情形 1：前缀候选 x = m
            </button>
            <button
              type="button"
              onClick={() => setProofCase('diff')}
              className={`rounded-md px-3.5 py-1.5 text-sm font-medium transition ${
                proofCase === 'diff' ? 'bg-white text-ink  font-semibold' : 'text-[var(--color-ink-2)]'
              }`}
            >
              情形 2：前缀候选 x ≠ m
            </button>
          </div>
        </div>
        <div className="rounded-xl border border-[var(--color-line)] bg-[var(--color-surface-2)] p-5 space-y-4">
          <div className="flex min-h-[52px] w-full rounded-lg overflow-hidden font-mono text-sm font-bold text-white">
            <div className="w-[40%] bg-ink flex items-center justify-center border-r-2 border-white px-2 py-2 text-center">
              剪除的前缀 P（长度 2t）
            </div>
            <div className="w-[60%] bg-ink flex items-center justify-center px-2 py-2 text-center">
              剩余后缀 A − P（长度 n − 2t）
            </div>
          </div>
          {proofCase === 'same' ? (
            <div className="rounded-xl bg-white border border-line p-5 text-sm sm:text-base leading-8 space-y-2">
              <div className="font-semibold text-ink">
                情形 1：前缀中的候选者恰好就是真多数元素（
                <MathFormula tex="x = m" />）
              </div>
              <p className="text-[var(--color-ink-2)]">
                因为计数器归零，所以在长度为 <MathFormula tex="2t" /> 的前缀 <MathFormula tex="P" /> 里，
                <MathFormula tex="m" /> 恰好出现了 <MathFormula tex="t" /> 次，而其他元素合起来也恰好出现了{' '}
                <MathFormula tex="t" /> 次。把 <MathFormula tex="P" /> 整体拿掉后，
                <MathFormula tex="m" /> 和非 <MathFormula tex="m" /> 各少了 <MathFormula tex="t" />{' '}
                个，净优势完全不变：
              </p>
              <MathFormula display tex="\Delta(A - P) = \Delta(A) - (t - t) = \Delta(A) > 0" />
            </div>
          ) : (
            <div className="rounded-xl bg-white border border-line p-5 text-sm sm:text-base leading-8 space-y-2">
              <div className="font-semibold text-ink">
                情形 2：前缀中的候选者并不是真多数元素（
                <MathFormula tex="x \neq m" />）
              </div>
              <p className="text-[var(--color-ink-2)]">
                在长度为 <MathFormula tex="2t" /> 的前缀 <MathFormula tex="P" /> 中，既然 <MathFormula tex="x" />{' '}
                自己已经占满了一半（
                <MathFormula tex="t" /> 个），那么剩下的位置总共只有 <MathFormula tex="t" />{' '}
                个。由鸽巢原理，真多数元素 <MathFormula tex="m" /> 在 <MathFormula tex="P" /> 中
                <strong>
                  最多只会出现 <MathFormula tex="t" /> 次
                </strong>
                ，而非 <MathFormula tex="m" /> 元素则
                <strong>
                  至少出现了 <MathFormula tex="t" /> 次
                </strong>
                。因此剪掉 <MathFormula tex="P" /> 只会让 <MathFormula tex="m" /> 的净优势保持不变甚至变得更大：
              </p>
              <MathFormula
                display
                tex="\Delta(A - P) = \Delta(A) - \bigl(\#_P(m) - \#_P(\neg m)\bigr) \ge \Delta(A) > 0"
              />
            </div>
          )}
        </div>
        <div className="rounded-xl border border-line bg-surface-2 p-5 space-y-3">
          <button
            type="button"
            onClick={() => setShowHalfAnswer((v) => !v)}
            className="flex w-full items-center justify-between text-left text-sm sm:text-base font-semibold text-ink"
          >
            <span className="inline-flex items-center gap-2">
              <HelpCircle className="h-5 w-5 text-ink shrink-0" />
              把条件放宽到至少一半时，两个值可以同时满足条件
            </span>
            <span className="underline text-sm shrink-0 ml-3">{showHalfAnswer ? '收起解析' : '展开解析'}</span>
          </button>
          {showHalfAnswer && (
            <div className="pt-3 border-t border-line text-sm sm:text-base text-[var(--color-ink-2)] leading-8 space-y-3">
              <p>
                可以试试反例{' '}
                <code className="font-mono bg-white px-1.5 py-0.5 rounded border border-line text-ink">
                  [1, 2, 3, 2]
                </code>
                （长度 4，元素 2 恰占一半）：前两个元素 <code className="font-mono">[1, 2]</code>{' '}
                抵消归零，后两个元素 <code className="font-mono">[3, 2]</code>{' '}
                又恰好抵消归零，导致第一趟结束时候选者停留在 <code className="font-mono">3</code>{' '}
                上，从而漏掉了真正占一半的元素 <code className="font-mono">2</code>。
              </p>
              <div>
                <button
                  type="button"
                  onClick={() => applyValues([1, 2, 3, 2])}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-white px-3.5 py-1.5 text-sm font-semibold text-ink bg-ink hover:text-white transition"
                >
                  <Play className="h-3.5 w-3.5" />
                  一键载入反例 [1, 2, 3, 2] 到上方舞台观察
                </button>
              </div>
              <p>
                <strong>修正思路：</strong>仔细观察可以发现，只有当数组长度为偶数且每段都被 1:1
                恰好抵消时，真答案才可能被最后一轮“同归于尽”地剪掉。而在最后一段被抵消时，真答案要么是该段的候选者，要么就是压垮计数器的
                <strong>
                  最后一个元素 <code className="font-mono">A[n-1]</code>
                </strong>
                。因此，只需在第二趟验证时同时统计 <code className="font-mono">candidate()</code> 返回的{' '}
                <code className="font-mono">maj</code> 与末元素 <code className="font-mono">A[n-1]</code>{' '}
                的出现次数即可，时间依然是 <MathFormula tex="O(n)" />
                ，空间依然是 <MathFormula tex="O(1)" />。
              </p>
            </div>
          )}
        </div>
      </div>
      <details className="derivation">
        <summary>展开原理与推导</summary>
        <div className="space-y-4">
          <p className="leading-8">
            首先需要区分两个容易混淆的概念：<strong>众数（mode）</strong>
            是指出现次数最多的元素，但它未必超过总数的一半（例如圆周率的前 11 位数字 3, 1, 4, 1, 5, 9, 2, 6, 5, 3,
            5 中，5 出现了 3 次是众数，但没有超过 11/2）；而<strong>多数元素（majority）</strong>要求出现次数
            <strong>严格大于</strong> <MathFormula tex="n/2" />。
          </p>
          <p className="leading-8">
            如果先排序再看中位数，需要 <MathFormula tex="O(n\log n)" /> 时间；如果用散列表统计频次，又需要额外的{' '}
            <MathFormula tex="O(n)" /> 空间。Boyer-Moore 算法的思路非常启发式：既然最后无论如何都可以花{' '}
            <MathFormula tex="O(n)" /> 时间去数一遍某个候选者到底出现了几次，那么在第一趟扫描时，我们
            <strong>
              不妨先假设数组中确实存在多数元素 <MathFormula tex="m" />
            </strong>
            ，看看怎样用最少的变量把它唯一筛选出来。
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="rounded-xl border border-line bg-surface-2 p-4 space-y-2">
              <h4 className="text-base font-semibold text-ink">难点一：第一阶段只是必要条件，不是充分条件</h4>
              <p className="text-sm leading-7 text-[var(--color-ink-2)]">
                即使最终 <code className="font-mono">c &gt; 0</code>，留下的 <code className="font-mono">maj</code>{' '}
                也未必是多数元素。例如数组{' '}
                <code className="font-mono bg-white px-1.5 py-0.5 rounded border border-line">[1, 2, 3]</code> 中，
                <code className="font-mono">[1, 2]</code> 抵消归零后，第一趟结束时仍会得到{' '}
                <code className="font-mono">maj = 3, c = 1</code>，但 3 只出现 1 次。因此第二趟{' '}
                <code className="font-mono">majority()</code> 计数验证绝对不能省。
              </p>
            </div>
            <div className="rounded-xl border border-line bg-surface-2 p-4 space-y-2">
              <h4 className="text-base font-semibold text-ink">
                即使暂时选错了候选者，成对抵消仍会保留真正的多数元素
              </h4>
              <p className="text-sm leading-7 text-[var(--color-ink-2)]">
                当候选者 <MathFormula tex="x \neq m" /> 时，既然长度为 <MathFormula tex="2t" /> 的前缀{' '}
                <MathFormula tex="P" /> 里有恰好 <MathFormula tex="t" /> 个位置已被 <MathFormula tex="x" />{' '}
                填满，根据<strong>鸽巢原理</strong>，真正的多数元素 <MathFormula tex="m" /> 在{' '}
                <MathFormula tex="P" /> 中至多只能占到剩下的 <MathFormula tex="t" /> 个空位，因此剪掉{' '}
                <MathFormula tex="P" /> 绝不会削弱 <MathFormula tex="m" /> 在后缀中的过半优势。
              </p>
            </div>
          </div>
        </div>
      </details>
    </div>
  )
}
