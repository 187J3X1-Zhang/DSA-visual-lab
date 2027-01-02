import type { Dispatch, SetStateAction } from 'react'
import { CheckCircle2, AlertTriangle } from 'lucide-react'
import { MathFormula } from '../../../../ui/MathFormula'
export function Frobenius({
  setFrobG,
  setFrobH,
  frobG,
  frobH,
  frob,
}: {
  setFrobG: Dispatch<SetStateAction<number>>
  setFrobH: Dispatch<SetStateAction<number>>
  frobG: number
  frobH: number
  frob: { gcd: number; frobenius: number | null; reachable: boolean[] }
}) {
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm sm:text-base leading-8 text-[var(--color-ink-2)]">
          根据定理 K，数组在依次做完 <MathFormula tex="g" />
          -排序与 <MathFormula tex="h" />
          -排序后，会同时保持 <MathFormula tex="g" />
          -有序与 <MathFormula tex="h" />
          -有序。由不等式的传递性，凡是能用非负整数拼出的距离 <MathFormula tex="\Delta = ag + bh" />
          ，相距 <MathFormula tex="\Delta" /> 的两个元素也必然已经有序（绝不可能再构成逆序对）。试着切换下方{' '}
          <MathFormula tex="(g, h)" /> 组合，观察哪些距离已经彻底没有逆序。
        </p>
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <button
            type="button"
            onClick={() => {
              setFrobG(2)
              setFrobH(3)
            }}
            className="rounded-lg border border-line bg-surface-2 px-3 py-1 font-mono text-ink bg-surface-2"
          >
            Pratt (2, 3) → x = 1
          </button>
          <button
            type="button"
            onClick={() => {
              setFrobG(3)
              setFrobH(7)
            }}
            className="rounded-lg border border-line bg-surface-2 px-3 py-1 font-mono text-ink bg-surface-2"
          >
            PS (3, 7) → x = 11
          </button>
          <button
            type="button"
            onClick={() => {
              setFrobG(2)
              setFrobH(4)
            }}
            className="rounded-lg border border-line bg-surface-2 px-3 py-1 font-mono text-ink bg-surface-2"
          >
            Shell (2, 4) → 不互素
          </button>
        </div>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
        <label className="flex items-center gap-3 rounded-xl border border-[var(--color-line)] bg-[var(--color-surface)] px-4 py-2.5">
          <span className="font-mono font-bold text-ink w-14">g = {frobG}</span>
          <input
            type="range"
            min={2}
            max={9}
            value={frobG}
            onChange={(e) => setFrobG(Number(e.target.value))}
            className="flex-1 h-2 accent-[var(--viz-a-solid)] cursor-pointer"
          />
        </label>
        <label className="flex items-center gap-3 rounded-xl border border-[var(--color-line)] bg-[var(--color-surface)] px-4 py-2.5">
          <span className="font-mono font-bold text-ink w-14">h = {frobH}</span>
          <input
            type="range"
            min={2}
            max={9}
            value={frobH}
            onChange={(e) => setFrobH(Number(e.target.value))}
            className="flex-1 h-2 accent-[var(--viz-error-solid)] cursor-pointer"
          />
        </label>
      </div>
      <div
        className={`rounded-xl border px-4 py-3.5 text-sm sm:text-base leading-8 flex items-start gap-2.5 ${
          frob.gcd === 1 ? 'border-line bg-surface-2 text-ink' : 'border-line bg-surface-2 text-ink'
        }`}
      >
        {frob.gcd === 1 ? (
          <CheckCircle2 className="h-5 w-5 shrink-0 mt-1.5 text-ink" />
        ) : (
          <AlertTriangle className="h-5 w-5 shrink-0 mt-1.5 text-ink" />
        )}
        <div className="space-y-1.5">
          {frob.gcd === 1 ? (
            <>
              <div>
                <strong>
                  gcd({frobG}, {frobH}) = 1（两者互素）：
                </strong>
                根据数论中的邮票问题（Frobenius 数），不能写成{' '}
                <MathFormula tex={`a\\cdot ${frobG} + b\\cdot ${frobH}`} /> 的最大正整数是{' '}
                <MathFormula
                  tex={`x(${frobG},${frobH}) = ${frobG}\\times ${frobH} - ${frobG} - ${frobH} = ${frob.frobenius}`}
                />
                。 这意味着对于任意元素 <code className="font-mono">[i]</code>，它左边距离超过{' '}
                <strong>{frob.frobenius}</strong> 的所有位置都不可能比它大，因此它账上的逆序对最多只有{' '}
                {frob.frobenius} 个。
              </div>
              <div className="text-sm text-[var(--color-ink-2)]">
                <strong>直通两大序列复杂度：</strong>在 <strong>Pratt 序列</strong>中，每一趟{' '}
                <MathFormula tex="d" /> 之前已完成 <MathFormula tex="2d, 3d" /> 排序，列内套用{' '}
                <MathFormula tex="x(2,3)=1" /> 立即锁定每趟严格线性 <MathFormula tex="O(n)" />
                ；在 <strong>PS 序列</strong>中，正是因为后阶段（
                <MathFormula tex="h_k \le \sqrt{n}" />
                ）利用相邻互素项的邮票上界 <MathFormula tex="x(h_{k+2}, h_{k+1}) \approx 8h_k^2" />
                ，才能在 <MathFormula tex="\sqrt{n}" /> 处与前阶段精准夹逼出 <MathFormula tex="O(n^{3/2})" />。
              </div>
            </>
          ) : (
            <>
              <strong>
                gcd({frobG}, {frobH}) = {frob.gcd} ≠ 1（两者不互素）：
              </strong>
              任何非 {frob.gcd}{' '}
              倍数的距离都永远无法通过线性组合拼出，所以图上会不断交替出现红色格子（可能存在逆序对），无法给逆序对数量封顶——这正是原始
              Shell 序列（2^k）在交错输入下退化为 <MathFormula tex="\Omega(n^2)" /> 的直接原因。
            </>
          )}
        </div>
      </div>
      <div className="space-y-2">
        <div className="text-sm text-[var(--color-ink-2)]">
          距离偏移 Δ = 1..39 覆盖情况（蓝色表示可由 ag + bh 拼出、一定无逆序；红色表示不可拼出、可能存在逆序）
        </div>
        <div className="grid grid-cols-5 sm:grid-cols-10 gap-2">
          {frob.reachable.slice(1).map((ok, i) => {
            const dist = i + 1
            const isFrobNum = frob.frobenius === dist
            return (
              <div
                key={dist}
                className={`flex flex-col items-center justify-center h-13 rounded-lg border font-mono text-sm font-bold ${
                  isFrobNum
                    ? 'bg-ink text-white border-line ring-2 ring-[var(--viz-error-solid)]'
                    : ok
                      ? 'bg-surface-2 text-ink border-line'
                      : 'bg-surface-2 text-ink border-line'
                }`}
              >
                <span>{dist}</span>
                {isFrobNum && <span className="text-xs leading-none">max</span>}
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
