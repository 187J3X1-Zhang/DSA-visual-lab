import { useMemo, useState } from 'react'
import { CheckCircle2, ShieldAlert } from 'lucide-react'
import { MathFormula } from '../../../../ui/MathFormula'
import { runModulusCollisionBenchmark } from '../trace'
const LAB_MODULI = [13, 97, 101, 1009, 10, 20, 100]
export function ModulusExperiment() {
  const [selectedLabMod, setSelectedLabMod] = useState<number>(100)
  const modulusBench = useMemo(() => runModulusCollisionBenchmark(LAB_MODULI), [])
  const selectedBench = useMemo(
    () => modulusBench.find((b) => b.modulus === selectedLabMod) ?? modulusBench[0],
    [modulusBench, selectedLabMod],
  )
  return (
    <div className="rounded-xl border border-[var(--color-line)] bg-white p-6 space-y-5">
      <div className="space-y-1.5">
        <h3 className="text-lg font-semibold text-[var(--color-ink)]">实验 A　同一段文字，换个模数再查一次</h3>
        <p className="text-sm sm:text-base leading-7 text-[var(--color-ink-2)]">
          在 600 位数字里找 18284。一共有 596 个长度为 5 的窗口，其中没有一个等于
          18284。为了看清末尾数字的影响，我们特意让一些窗口以 84 结尾。先选 100，再选 97，对照下表中的最高位权重{' '}
          <MathFormula tex="S = 10^4 \bmod M" /> 和伪命中次数。
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        {modulusBench.map((item) => {
          const active = item.modulus === selectedLabMod
          return (
            <button
              key={item.modulus}
              type="button"
              onClick={() => setSelectedLabMod(item.modulus)}
              className={`rounded-lg border px-3 py-1.5 font-mono text-sm transition ${
                active
                  ? 'border-line bg-ink text-white font-semibold'
                  : 'border-[var(--color-line)] bg-[var(--color-surface-2)] text-[var(--color-ink-2)] hover:border-line'
              }`}
            >
              M = {item.modulus} {item.isPrime ? '（质数）' : '（合数）'}
            </button>
          )
        })}
      </div>
      {selectedBench && (
        <div className="flex items-start gap-2.5 rounded-xl border px-4 py-3 text-sm sm:text-base leading-7 border-line bg-surface-2 text-ink">
          {selectedBench.highWeightS === 0 || selectedBench.gcdWithR > 1 ? (
            <ShieldAlert className="h-5 w-5 shrink-0 mt-1 text-ink" />
          ) : (
            <CheckCircle2 className="h-5 w-5 shrink-0 mt-1 text-ink" />
          )}
          <span>
            {selectedBench.note}这组数据的 {selectedBench.windowsTested} 个窗口中，有{' '}
            <strong>{selectedBench.spuriousHits}</strong> 次伪命中，占{' '}
            {(selectedBench.empiricalHitRate * 100).toFixed(2)}%。如果每种余数出现的机会均等，命中指定余数的概率是
            1/M，约为 {(selectedBench.theoreticalRate * 100).toFixed(2)}%。
          </span>
        </div>
      )}
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm sm:text-base leading-7 border-collapse">
          <thead>
            <tr className="border-b border-[var(--color-line)] text-[var(--color-ink-3)]">
              <th className="py-2 pr-3 font-semibold whitespace-nowrap">模数 M</th>
              <th className="py-2 pr-3 font-semibold whitespace-nowrap">性质</th>
              <th className="py-2 pr-3 font-semibold whitespace-nowrap">gcd(M, 10)</th>
              <th className="py-2 pr-3 font-semibold whitespace-nowrap">高位权重 S</th>
              <th className="py-2 pr-3 font-semibold whitespace-nowrap">伪命中次数</th>
              <th className="py-2 font-semibold whitespace-nowrap">额外字符核对</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--color-line)] font-mono text-sm">
            {modulusBench.map((row) => {
              const isBad = row.gcdWithR > 1
              const isSel = row.modulus === selectedLabMod
              return (
                <tr
                  key={row.modulus}
                  onClick={() => setSelectedLabMod(row.modulus)}
                  className={`cursor-pointer transition ${
                    isSel
                      ? 'bg-surface-2'
                      : isBad
                        ? 'bg-surface-2 bg-surface-2'
                        : 'hover:bg-[var(--color-surface-2)]'
                  }`}
                >
                  <td className="py-2 pr-3 font-bold text-[var(--color-ink)]">{row.modulus}</td>
                  <td className="py-2 pr-3 font-sans">
                    <span
                      className={`inline-flex rounded px-2 py-0.5 text-xs font-medium ${
                        row.isPrime ? 'bg-surface-2 text-ink' : 'bg-surface-2 text-ink'
                      }`}
                    >
                      {row.isPrime ? '质数' : '合数'}
                    </span>
                  </td>
                  <td className={`py-2 pr-3 ${isBad ? 'text-ink font-bold' : ''}`}>{row.gcdWithR}</td>
                  <td className={`py-2 pr-3 ${row.highWeightS === 0 ? 'text-ink font-bold' : ''}`}>
                    {row.highWeightS}
                  </td>
                  <td className="py-2 pr-3">
                    <div className="flex items-center gap-2">
                      <span className="w-8">{row.spuriousHits}</span>
                      <div className="h-2.5 w-24 rounded-full bg-[var(--color-surface-2)] overflow-hidden">
                        <div
                          className={`h-full ${isBad ? 'bg-ink' : 'bg-ink'}`}
                          style={{
                            width: `${Math.min(100, (row.spuriousHits / 70) * 100)}%`,
                          }}
                        />
                      </div>
                    </div>
                  </td>
                  <td className="py-2">{row.charChecks} 次</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}
