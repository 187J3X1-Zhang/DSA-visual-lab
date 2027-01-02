import { MathFormula } from '../../../../ui/MathFormula'
export function Derivation() {
  return (
    <details className="derivation">
      <summary>展开原理与推导</summary>
      <div className="space-y-6 leading-8">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="rounded-xl border border-line bg-surface-2 p-4 space-y-2">
            <div className="text-sm font-bold text-ink">核心难点 1：一次聚集 vs 二次聚集 vs 双散列</div>
            <p className="text-sm leading-7 text-[var(--color-ink-2)]">
              <strong>一次聚集（线性试探）：</strong>
              相邻的占满区间会粘连成越来越长的连续大块，连不同起始桶的键也会被吸进同一长块。
              <strong>二次聚集（平方试探）：</strong>
              递增步长打破了相邻粘连，但起始桶相同的同义词仍走完全相同的试探序列。
              <strong>双散列：</strong>
              步长由第二散列函数 <MathFormula tex="h_2(x)" />{' '}
              决定，让同起点键各自沿不同步幅散开，逼近理想均匀散列。
            </p>
          </div>
          <div className="rounded-xl border border-line bg-surface-2 p-4 space-y-2">
            <div className="text-sm font-bold text-ink">表长是 4k+3 型素数时，正负平方恰好互补</div>
            <p className="text-sm leading-7 text-[var(--color-ink-2)]">
              双向平方同时走 <MathFormula tex="+k^2" /> 与 <MathFormula tex="-k^2" /> 两条链，两链相撞等价于存在{' '}
              <MathFormula tex="1 \le a, b \le (M-1)/2" /> 使 <MathFormula tex="a^2 + b^2 \equiv 0 \pmod M" />
              。由<strong>费马两平方和定理</strong>，当 <MathFormula tex="M = 4k+3" /> 为素数时，
              <MathFormula tex="M \mid (a^2+b^2)" /> 必推出 <MathFormula tex="M^2 \mid (a^2+b^2)" />
              ，而 <MathFormula tex="a^2+b^2 < M^2" />
              ，故绝无非零碰撞解，正反两链零重叠覆盖全部 <MathFormula tex="M" /> 个桶！
            </p>
          </div>
        </div>
        <p className="leading-8">
          当两个不同的关键码经散列函数映射到同一个桶时，我们需要一套确定的规则来安排它们的去处。排解冲突的方案通常分为两大流派：
          <strong>开放散列（以独立链法为代表）</strong>
          允许每个桶向外挂载一条动态链表来存放所有同义词；
          <strong>封闭散列（开放定址）</strong>
          则坚持在原桶数组内部消化冲突，为每个起始桶规定一条依次检查的备用桶序列（试探链）。
        </p>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm sm:text-base leading-7 border-collapse">
            <thead>
              <tr className="border-b border-[var(--color-line)] text-[var(--color-ink-3)]">
                <th className="py-2 pr-4 font-semibold whitespace-nowrap">策略</th>
                <th className="py-2 pr-4 font-semibold whitespace-nowrap">偏移公式</th>
                <th className="py-2 pr-4 font-semibold whitespace-nowrap">聚集特征</th>
                <th className="py-2 font-semibold whitespace-nowrap">关键注意事项</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--color-line)]">
              <tr>
                <td className="py-2.5 pr-4 font-semibold text-ink whitespace-nowrap">线性试探</td>
                <td className="py-2.5 pr-4">
                  <MathFormula tex="+1, +2, +3, \dots" />
                </td>
                <td className="py-2.5 pr-4">一次聚集与二次聚集均较明显</td>
                <td className="py-2.5">步长恒为 1，缓存命中率极高；只要存在空桶便必能终止</td>
              </tr>
              <tr>
                <td className="py-2.5 pr-4 font-semibold text-ink whitespace-nowrap">平方试探</td>
                <td className="py-2.5 pr-4">
                  <MathFormula tex="+1^2, +2^2, +3^2, \dots" />
                </td>
                <td className="py-2.5 pr-4">有效打破一次聚集，同起点键仍共享试探链（二次聚集）</td>
                <td className="py-2.5">
                  若 <MathFormula tex="M" /> 为素数，前 <MathFormula tex="\lceil M/2 \rceil" />{' '}
                  项两两不同；合数表长可能提前陷入循环
                </td>
              </tr>
              <tr>
                <td className="py-2.5 pr-4 font-semibold text-ink whitespace-nowrap">双向平方</td>
                <td className="py-2.5 pr-4">
                  <MathFormula tex="+1^2, -1^2, +2^2, -2^2, \dots" />
                </td>
                <td className="py-2.5 pr-4">沿正负双向同步扩散</td>
                <td className="py-2.5">
                  当表长 <MathFormula tex="M = 4k+3" /> 为素数时能遍历全部 <MathFormula tex="M" /> 个桶
                </td>
              </tr>
              <tr>
                <td className="py-2.5 pr-4 font-semibold text-ink whitespace-nowrap">双散列</td>
                <td className="py-2.5 pr-4">
                  <MathFormula tex="+k \cdot h_2(x)" />
                </td>
                <td className="py-2.5 pr-4">同起点键因第二散列值不同而分道扬镳，接近均匀散列</td>
                <td className="py-2.5">
                  需保证 <MathFormula tex="\gcd(h_2(x), M) = 1" />
                  （通常取 <MathFormula tex="M" /> 为素数且 <MathFormula tex="h_2(x) \in [1, M-1]" />）
                </td>
              </tr>
              <tr>
                <td className="py-2.5 pr-4 font-semibold text-ink-2 whitespace-nowrap">独立链法</td>
                <td className="py-2.5 pr-4">各桶维护独立链表</td>
                <td className="py-2.5 pr-4">跨桶零聚集，删除直接移除节点</td>
                <td className="py-2.5">动态分配节点开销较大，同义词在内存中未必邻近</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </details>
  )
}
