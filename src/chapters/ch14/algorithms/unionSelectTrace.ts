export interface UnionSelectStep {
  A: number[];
  B: number[];
  swapped: boolean; // true if we swapped shorter array to be A
  k: number;
  lo: number;
  hi: number;
  ka: number;
  kb: number;
  sa: number; // -Infinity allowed
  ta: number; // +Infinity allowed
  sb: number;
  tb: number;
  relation: 'A_right' | 'A_left' | 'intersect';
  result?: number;
  winnerSource?: 'A' | 'B';
  iteration: number;
  codeLines: number[];
  caption: string;
  invariantText: string;
}

export const UNION_SELECT_CODE = [
  'int unionSelect(const Vector<int>& A, const Vector<int>& B, Rank k) {',
  '  // 两侧假想哨兵 A[-1] = B[-1] = -∞, A[na] = B[nb] = +∞',
  '  for (Rank lo = max(k, nb) - nb, hi = min(k, na); ; ) {',
  '    Rank ka = (lo + hi) / 2;  int sa = A(ka - 1), ta = A(ka);',
  '    Rank kb = k - ka;         int sb = B(kb - 1), tb = B(kb);',
  '    if      (tb < sa) hi = ka - 1; // 缝隙 A 在缝隙 B 之右 → A 左缩',
  '    else if (ta < sb) lo = ka + 1; // 缝隙 A 在缝隙 B 之左 → A 右缩',
  '    else return min(ta, tb);       // 两缝隙相交，较小右端点即第 k 号元素',
  '  }',
  '}',
];

function getSentinel(arr: number[], idx: number): number {
  if (idx < 0) return -Infinity;
  if (idx >= arr.length) return Infinity;
  return arr[idx];
}

export function fmtVal(v: number): string {
  if (v === -Infinity) return '-∞';
  if (v === Infinity) return '+∞';
  return String(v);
}

export function generateUnionSelectTrace(
  rawA: number[],
  rawB: number[],
  k: number,
  autoSwapShorter = false,
): UnionSelectStep[] {
  const sortedA = [...rawA].sort((x, y) => x - y);
  const sortedB = [...rawB].sort((x, y) => x - y);

  let A = sortedA;
  let B = sortedB;
  let swapped = false;
  if (autoSwapShorter && A.length > B.length) {
    A = sortedB;
    B = sortedA;
    swapped = true;
  }

  const na = A.length;
  const nb = B.length;
  const clampedK = Math.max(0, Math.min(na + nb - 1, k));
  const steps: UnionSelectStep[] = [];

  let lo = Math.max(clampedK, nb) - nb;
  let hi = Math.min(clampedK, na);
  let iter = 0;

  while (lo <= hi && iter < 64) {
    iter++;
    const ka = Math.floor((lo + hi) / 2);
    const kb = clampedK - ka;
    const sa = getSentinel(A, ka - 1);
    const ta = getSentinel(A, ka);
    const sb = getSentinel(B, kb - 1);
    const tb = getSentinel(B, kb);

    if (tb < sa) {
      steps.push({
        A,
        B,
        swapped,
        k: clampedK,
        lo,
        hi,
        ka,
        kb,
        sa,
        ta,
        sb,
        tb,
        relation: 'A_right',
        iteration: iter,
        codeLines: [4, 5, 6],
        caption: `第 ${iter} 轮试探：在 A 中取切分点 ka = ${ka}，相应地 B 的切分点自动定为 kb = ${kb}。此时数轴上缝隙 A = [${fmtVal(sa)}, ${fmtVal(ta)}] 整体落在缝隙 B = [${fmtVal(sb)}, ${fmtVal(tb)}] 的右边（因为 ${fmtVal(tb)} < ${fmtVal(sa)}），说明 A 的左侧切得太多了，下一轮将搜索上界向左收缩至 hi = ${ka - 1}。`,
        invariantText: `不变量保持：ka + kb = ${ka} + ${kb} = ${clampedK}；当前在 A 中的搜索范围是 [${lo}, ${hi}]（共 ${hi - lo + 1} 个候选位置）。`,
      });
      hi = ka - 1;
    } else if (ta < sb) {
      steps.push({
        A,
        B,
        swapped,
        k: clampedK,
        lo,
        hi,
        ka,
        kb,
        sa,
        ta,
        sb,
        tb,
        relation: 'A_left',
        iteration: iter,
        codeLines: [4, 5, 7],
        caption: `第 ${iter} 轮试探：在 A 中取切分点 ka = ${ka}，相应地 B 的切分点自动定为 kb = ${kb}。此时数轴上缝隙 A = [${fmtVal(sa)}, ${fmtVal(ta)}] 整体落在缝隙 B = [${fmtVal(sb)}, ${fmtVal(tb)}] 的左边（因为 ${fmtVal(ta)} < ${fmtVal(sb)}），说明 A 的左侧切得太少了，下一轮将搜索下界向右收缩至 lo = ${ka + 1}。`,
        invariantText: `不变量保持：ka + kb = ${ka} + ${kb} = ${clampedK}；当前在 A 中的搜索范围是 [${lo}, ${hi}]（共 ${hi - lo + 1} 个候选位置）。`,
      });
      lo = ka + 1;
    } else {
      const result = Math.min(ta, tb);
      const winnerSource: 'A' | 'B' = ta <= tb ? 'A' : 'B';
      steps.push({
        A,
        B,
        swapped,
        k: clampedK,
        lo,
        hi,
        ka,
        kb,
        sa,
        ta,
        sb,
        tb,
        relation: 'intersect',
        result,
        winnerSource,
        iteration: iter,
        codeLines: [4, 5, 8],
        caption: `第 ${iter} 轮找到解。数轴上缝隙 A = [${fmtVal(sa)}, ${fmtVal(ta)}] 与缝隙 B = [${fmtVal(sb)}, ${fmtVal(tb)}] 出现重叠，说明蓝色左侧的 ${clampedK} 个元素全都小于等于浅红右侧的任意元素。因此右侧最小的那个边界元素 min(${fmtVal(ta)}, ${fmtVal(tb)}) = ${result} 就是合并后的第 ${clampedK} 号元素。`,
        invariantText: `相交条件满足：max(sa, sb) ≤ min(ta, tb)，由此直接确定第 ${clampedK} 号元素 x = ${result}。`,
      });
      break;
    }
  }

  return steps;
}
