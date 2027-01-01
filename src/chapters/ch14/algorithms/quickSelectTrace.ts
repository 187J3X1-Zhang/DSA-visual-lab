export type QuickSelectPivotMode = 'random' | 'first' | 'worst';

export interface QuickSelectStep {
  array: number[];
  lo: number;
  hi: number; // exclusive
  k: number; // 0-indexed target rank
  pivotValue: number;
  mi: number; // partition boundary (or final pivot rank)
  scanIndex?: number;
  phase: 'init' | 'scan' | 'partition-done' | 'found';
  prunedSide?: 'L' | 'G' | null;
  round: number;
  roundSizes: number[]; // active sizes per round for geometric series bar
  comparisons: number;
  codeLines: number[];
  caption: string;
  invariantText: string;
}

export const QUICKSELECT_CODE = [
  'T quickSelect(Vector<T>& A, Rank n, Rank k) {',
  '  for (Rank lo = 0, hi = n; ; ) {',
  '    swap(A[lo], A[choosePivot(lo, hi)]); T pivot = A[lo];',
  '    Rank mi = lo + 1;',
  '    for (Rank i = mi; i < hi; i++) // LGU 划分',
  '      if (A[i] < pivot) swap(A[mi++], A[i]);',
  '    swap(A[lo], A[--mi]); // [lo, mi) < [mi] <= (mi, hi)',
  '    if      (k < mi)  hi = mi;     // 猜大了 → 剪除后缀 G',
  '    else if (k == mi) return A[mi]; // 命中目标位置',
  '    else              lo = mi + 1; // 猜小了 → 剪除前缀 L',
  '  }',
  '}',
];

function seededRng(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

export function generateQuickSelectTrace(
  initial: number[],
  k: number,
  pivotMode: QuickSelectPivotMode = 'random',
  seed = 19,
): QuickSelectStep[] {
  const n = initial.length;
  if (n === 0) return [];
  const targetK = Math.max(0, Math.min(n - 1, k));
  const arr = [...initial];
  const steps: QuickSelectStep[] = [];
  const rng = seededRng(seed);

  let lo = 0;
  let hi = n;
  let round = 0;
  let comparisons = 0;
  const roundSizes: number[] = [];

  steps.push({
    array: [...arr],
    lo,
    hi,
    k: targetK,
    pivotValue: arr[0],
    mi: 0,
    phase: 'init',
    round: 0,
    roundSizes: [],
    comparisons: 0,
    codeLines: [1, 2],
    caption: `我们要在长度为 ${n} 的无序数组中，找出排序后会落在下标 k = ${targetK}（即从小到大第 ${targetK + 1} 小）的元素。当前整个区间 [0, ${n}) 都是候选范围。`,
    invariantText: `当前有效搜索区间为 [${lo}, ${hi})，目标位置 k = ${targetK} 必然位于这个区间之内。`,
  });

  while (lo < hi) {
    round++;
    roundSizes.push(hi - lo);

    if (hi - lo === 1) {
      steps.push({
        array: [...arr],
        lo,
        hi,
        k: targetK,
        pivotValue: arr[lo],
        mi: lo,
        phase: 'found',
        round,
        roundSizes: [...roundSizes],
        comparisons,
        codeLines: [9],
        caption: `候选区间已经缩小到只剩位置 ${lo} 这一个元素（值为 ${arr[lo]}），它必然就是我们要找的第 ${targetK} 号元素。`,
        invariantText: `查找结束：位置 ${targetK} 的元素是 ${arr[lo]}，全过程累计比较 ${comparisons} 次。`,
      });
      break;
    }

    // Choose pivot
    let pIdx = lo;
    if (pivotMode === 'random') {
      pIdx = lo + Math.floor(rng() * (hi - lo));
    } else if (pivotMode === 'worst') {
      // Adversary picks extreme on the opposite side of k to prune only 1 element per round!
      let minIdx = lo;
      let maxIdx = lo;
      for (let i = lo + 1; i < hi; i++) {
        if (arr[i] < arr[minIdx]) minIdx = i;
        if (arr[i] > arr[maxIdx]) maxIdx = i;
      }
      // If k is closer to lo, picking max eliminates only 1 element from right; else picking min eliminates 1 from left.
      pIdx = targetK - lo <= hi - 1 - targetK ? maxIdx : minIdx;
    }

    if (pIdx !== lo) {
      const tmp = arr[lo];
      arr[lo] = arr[pIdx];
      arr[pIdx] = tmp;
    }
    const pivot = arr[lo];
    let mi = lo + 1;

    // LGU partition on [lo+1, hi)
    for (let i = lo + 1; i < hi; i++) {
      comparisons++;
      if (arr[i] < pivot) {
        if (mi !== i) {
          const tmp = arr[mi];
          arr[mi] = arr[i];
          arr[i] = tmp;
        }
        mi++;
      }
    }
    mi--;
    const tmp = arr[lo];
    arr[lo] = arr[mi];
    arr[mi] = tmp;

    if (targetK === mi) {
      steps.push({
        array: [...arr],
        lo,
        hi,
        k: targetK,
        pivotValue: pivot,
        mi,
        phase: 'found',
        prunedSide: null,
        round,
        roundSizes: [...roundSizes],
        comparisons,
        codeLines: [7, 9],
        caption: `第 ${round} 轮在 [${lo}, ${hi}) 内选定轴点 ${pivot} 完成划分，轴点正好落在了位置 mi = ${mi}，与目标位置 k = ${targetK} 完全重合，算法直接返回答案 ${arr[mi]}。`,
        invariantText: `查找结束：共进行 ${round} 轮划分，累计比较 ${comparisons} 次（约为 ${(comparisons / n).toFixed(2)}n）。`,
      });
      break;
    } else if (targetK < mi) {
      const oldHi = hi;
      steps.push({
        array: [...arr],
        lo,
        hi,
        k: targetK,
        pivotValue: pivot,
        mi,
        phase: 'partition-done',
        prunedSide: 'G',
        round,
        roundSizes: [...roundSizes],
        comparisons,
        codeLines: [7, 8],
        caption: `第 ${round} 轮在 [${lo}, ${oldHi}) 内选定轴点 ${pivot} 完成划分，轴点落在了位置 mi = ${mi}。因为目标位置 k = ${targetK} 在轴点的左边，右侧区间 [${mi}, ${oldHi}) 的 ${oldHi - mi} 个元素都可以直接舍弃，下一轮只在 [${lo}, ${mi}) 中继续查找。`,
        invariantText: `单侧缩小问题规模：本轮比较 ${oldHi - lo - 1} 次，剩余待查元素数从 ${oldHi - lo} 减少到 ${mi - lo}。`,
      });
      hi = mi;
    } else {
      const oldLo = lo;
      steps.push({
        array: [...arr],
        lo,
        hi,
        k: targetK,
        pivotValue: pivot,
        mi,
        phase: 'partition-done',
        prunedSide: 'L',
        round,
        roundSizes: [...roundSizes],
        comparisons,
        codeLines: [7, 10],
        caption: `第 ${round} 轮在 [${oldLo}, ${hi}) 内选定轴点 ${pivot} 完成划分，轴点落在了位置 mi = ${mi}。因为目标位置 k = ${targetK} 在轴点的右边，左侧区间 [${oldLo}, ${mi + 1}) 的 ${mi + 1 - oldLo} 个元素都可以直接舍弃，下一轮只在 [${mi + 1}, ${hi}) 中继续查找。`,
        invariantText: `单侧缩小问题规模：本轮比较 ${hi - oldLo - 1} 次，剩余待查元素数从 ${hi - oldLo} 减少到 ${hi - (mi + 1)}。`,
      });
      lo = mi + 1;
    }
  }

  return steps;
}

export function runQuickSelectMonteCarlo(n: number, trials = 400): {
  avgRatio: number;
  maxRatio: number;
  buckets: { label: string; count: number }[];
} {
  const rng = seededRng(2026);
  const ratios: number[] = [];
  for (let t = 0; t < trials; t++) {
    const arr = Array.from({ length: n }, (_, i) => i);
    // Fisher-Yates shuffle
    for (let i = n - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      const tmp = arr[i];
      arr[i] = arr[j];
      arr[j] = tmp;
    }
    const k = Math.floor(rng() * n);
    let lo = 0;
    let hi = n;
    let comps = 0;
    while (hi - lo > 1) {
      const pIdx = lo + Math.floor(rng() * (hi - lo));
      const pv = arr[pIdx];
      arr[pIdx] = arr[lo];
      arr[lo] = pv;
      let mi = lo + 1;
      for (let i = lo + 1; i < hi; i++) {
        comps++;
        if (arr[i] < pv) {
          const tmp = arr[mi];
          arr[mi] = arr[i];
          arr[i] = tmp;
          mi++;
        }
      }
      mi--;
      arr[lo] = arr[mi];
      arr[mi] = pv;
      if (k === mi) break;
      else if (k < mi) hi = mi;
      else lo = mi + 1;
    }
    ratios.push(comps / n);
  }

  const avgRatio = ratios.reduce((a, b) => a + b, 0) / ratios.length;
  const maxRatio = Math.max(...ratios);
  const ranges = [
    { label: '1–2n', min: 0, max: 2 },
    { label: '2–3n', min: 2, max: 3 },
    { label: '3–4n', min: 3, max: 4 },
    { label: '4–5n', min: 4, max: 5 },
    { label: '5–6n', min: 5, max: 6 },
    { label: '>6n', min: 6, max: Infinity },
  ];
  const buckets = ranges.map((r) => ({
    label: r.label,
    count: ratios.filter((x) => x >= r.min && x < r.max).length,
  }));

  return { avgRatio, maxRatio, buckets };
}
