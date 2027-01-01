/* ========================================================================== *
 * Chapter 9 Section 09-D1, 09-D2, 09-D3:
 *   1. MaxGap (O(n) pigeonhole bucketization)
 *   2. Counting Sort (3-stage trace with duplicate tags & backward stability)
 *   3. LSD Radix Sort (multi-pass base-10 distribution & collection)
 * ========================================================================== */

/* ----------------------------- 1. MaxGap --------------------------------- */

export interface MaxGapBucket {
  index: number;
  rangeStart: number;
  rangeEnd: number;
  min: number | null;
  max: number | null;
  points: number[];
}

export interface MaxGapStep {
  phase: 'init' | 'bounds' | 'bucket-init' | 'distribute' | 'scan' | 'done';
  values: number[];
  lo: number;
  hi: number;
  width: number;
  buckets: MaxGapBucket[];
  activePointIndex: number | null;
  activeBucketIndex: number | null;
  prevBucketIndex: number | null;
  currGap: { from: number; to: number; size: number } | null;
  bestGap: { from: number; to: number; size: number } | null;
  caption: string;
  codeLines: number[];
}

export const MAXGAP_CODE: string[] = [
  'double maxGap( const vector<double>& A ) {',
  '   int n = A.size(); if ( n < 2 ) return 0;',
  '   double lo = min(A), hi = max(A); // O(n) 扫描找到最左与最右端点',
  '   if ( hi == lo ) return 0;',
  '   double w = (hi - lo) / (n - 1); // 将 [lo, hi) 均分为 n-1 段，附加 [hi]',
  '   vector<Bucket> B( n ); // 每桶仅记录 {min, max}，无需桶内排序',
  '   for ( double x : A ) { // O(n) 散列分桶',
  '      int idx = int( (x - lo) / (hi - lo) * (n - 1) );',
  '      B[idx].updateMinMax( x );',
  '   }',
  '   double ans = 0, prevMax = B[0].max;',
  '   for ( int i = 1; i < n; i++ ) // O(n) 扫描相邻非空桶间距',
  '      if ( !B[i].empty() ) {',
  '         ans = max( ans, B[i].min - prevMax );',
  '         prevMax = B[i].max;',
  '      }',
  '   return ans;',
  '}',
];

export const MAXGAP_PRESETS: { id: string; label: string; values: number[] }[] = [
  { id: 'wide-gap', label: '显著断层（含空桶）', values: [2, 5, 9, 27, 30, 32, 40] },
  { id: 'adjacent', label: '相邻非空桶最大缝隙', values: [10, 12, 19, 25, 34, 41] },
  { id: 'skewed', label: '一侧密集分布', values: [1, 2, 3, 4, 6, 18, 20, 21] },
];

export function generateMaxGapTrace(values: number[]): MaxGapStep[] {
  const clean = values.slice(0, 10);
  const n = clean.length;
  const lo = Math.min(...clean);
  const hi = Math.max(...clean);
  const width = n > 1 && hi > lo ? (hi - lo) / (n - 1) : 1;

  const makeEmptyBuckets = (): MaxGapBucket[] =>
    Array.from({ length: n }, (_, index) => ({
      index,
      rangeStart: lo + index * width,
      rangeEnd: index === n - 1 ? hi : lo + (index + 1) * width,
      min: null,
      max: null,
      points: [],
    }));

  const cloneBuckets = (bs: MaxGapBucket[]) =>
    bs.map((b) => ({ ...b, points: [...b.points] }));

  const steps: MaxGapStep[] = [];
  const buckets = makeEmptyBuckets();

  steps.push({
    phase: 'init',
    values: clean,
    lo,
    hi,
    width,
    buckets: cloneBuckets(buckets),
    activePointIndex: null,
    activeBucketIndex: null,
    prevBucketIndex: null,
    currGap: null,
    bestGap: null,
    caption: `输入 n = ${n} 个无序实数点，目标是在 O(n) 时间内找出排序后相邻两点的最大间距，而不对全部元素进行排序。`,
    codeLines: [1, 2],
  });

  if (n < 2 || hi === lo) {
    steps.push({
      phase: 'done',
      values: clean,
      lo,
      hi,
      width: 0,
      buckets: cloneBuckets(buckets),
      activePointIndex: null,
      activeBucketIndex: null,
      prevBucketIndex: null,
      currGap: { from: lo, to: hi, size: 0 },
      bestGap: { from: lo, to: hi, size: 0 },
      caption: `所有元素相等或数量不足 2 个，最大缝隙直接为 0。`,
      codeLines: [3, 4],
    });
    return steps;
  }

  steps.push({
    phase: 'bounds',
    values: clean,
    lo,
    hi,
    width,
    buckets: cloneBuckets(buckets),
    activePointIndex: null,
    activeBucketIndex: null,
    prevBucketIndex: null,
    currGap: null,
    bestGap: null,
    caption: `第一趟扫描找边界：最小值 lo = ${lo}，最大值 hi = ${hi}。n 个点将区间切分为 n − 1 = ${n - 1} 段，平均间隔 w = (${hi} − ${lo}) / ${n - 1} = ${width.toFixed(2)}。`,
    codeLines: [3, 5],
  });

  steps.push({
    phase: 'bucket-init',
    values: clean,
    lo,
    hi,
    width,
    buckets: cloneBuckets(buckets),
    activePointIndex: null,
    activeBucketIndex: null,
    prevBucketIndex: null,
    currGap: null,
    bestGap: null,
    caption: `将 [${lo}, ${hi}) 均分为 ${n - 1} 个等宽桶（宽 ${width.toFixed(2)}），并附加桶 [${n - 1}] 承接端点 ${hi}。根据鸽巢原理，最大缝隙必然不小于平均值 w，因此不可能藏在单个桶内部。`,
    codeLines: [5, 6],
  });

  for (let i = 0; i < n; i++) {
    const x = clean[i];
    const idx =
      x === hi ? n - 1 : Math.min(n - 2, Math.floor(((x - lo) / (hi - lo)) * (n - 1)));
    const b = buckets[idx];
    b.points.push(x);
    const oldMin = b.min;
    const oldMax = b.max;
    b.min = b.min === null ? x : Math.min(b.min, x);
    b.max = b.max === null ? x : Math.max(b.max, x);

    const isInterior = oldMin !== null && oldMax !== null && x > oldMin && x < oldMax;
    steps.push({
      phase: 'distribute',
      values: clean,
      lo,
      hi,
      width,
      buckets: cloneBuckets(buckets),
      activePointIndex: i,
      activeBucketIndex: idx,
      prevBucketIndex: null,
      currGap: null,
      bestGap: null,
      caption: isInterior
        ? `点 x = ${x} 落入桶 [${idx}]，由于它严格位于当前 [min=${b.min}, max=${b.max}] 之间，不改变桶端点，后续直接忽略，无需桶内排序。`
        : `点 x = ${x} 映射至桶 [${idx}]，更新该桶端点为 min = ${b.min}、max = ${b.max}。`,
      codeLines: [7, 8, 9],
    });
  }

  let prevIdx = 0;
  let prevMax = buckets[0].max!;
  let bestGap: { from: number; to: number; size: number } = { from: lo, to: lo, size: 0 };

  for (let i = 1; i < n; i++) {
    const b = buckets[i];
    if (b.min === null || b.max === null) {
      steps.push({
        phase: 'scan',
        values: clean,
        lo,
        hi,
        width,
        buckets: cloneBuckets(buckets),
        activePointIndex: null,
        activeBucketIndex: i,
        prevBucketIndex: prevIdx,
        currGap: null,
        bestGap: bestGap.size > 0 ? { ...bestGap } : null,
        caption: `扫描桶 [${i}]：该桶为空，跳过它并继续保持上一非空桶 [${prevIdx}] 的右端点 prevMax = ${prevMax}。`,
        codeLines: [12, 13],
      });
      continue;
    }

    const gapSize = b.min - prevMax;
    const currGap = { from: prevMax, to: b.min, size: gapSize };
    const improved = gapSize > bestGap.size;
    if (improved) {
      bestGap = { ...currGap };
    }

    steps.push({
      phase: 'scan',
      values: clean,
      lo,
      hi,
      width,
      buckets: cloneBuckets(buckets),
      activePointIndex: null,
      activeBucketIndex: i,
      prevBucketIndex: prevIdx,
      currGap,
      bestGap: { ...bestGap },
      caption: improved
        ? `相邻非空桶 [${prevIdx}] → [${i}] 间距为 ${b.min} − ${prevMax} = ${gapSize}，刷新最大缝隙记录。随后更新 prevMax = ${b.max}。`
        : `相邻非空桶 [${prevIdx}] → [${i}] 间距为 ${b.min} − ${prevMax} = ${gapSize}，未超过当前最大缝隙 ${bestGap.size}。更新 prevMax = ${b.max}。`,
      codeLines: [13, 14, 15],
    });

    prevIdx = i;
    prevMax = b.max;
  }

  steps.push({
    phase: 'done',
    values: clean,
    lo,
    hi,
    width,
    buckets: cloneBuckets(buckets),
    activePointIndex: null,
    activeBucketIndex: null,
    prevBucketIndex: null,
    currGap: null,
    bestGap: { ...bestGap },
    caption: `扫描结束，最大缝隙为 ${bestGap.size}（落在区间 [${bestGap.from}, ${bestGap.to}]），全程共三趟线性操作，总时间 O(n)。`,
    codeLines: [17],
  });

  return steps;
}

/* -------------------------- 2. Counting Sort ----------------------------- */

export interface TaggedKey {
  id: number;
  value: number;
  tag: string; // '' if unique, else 'a', 'b', 'c'...
}

export type CountingScanDirection = 'backward' | 'forward';

export interface CountingSortStep {
  phase: 'init' | 'count' | 'prefix' | 'place' | 'done';
  scanDirection: CountingScanDirection;
  input: TaggedKey[];
  counts: number[];
  /** Saved original counts after phase 1 for reference */
  freqSnapshot: number[];
  /** Saved prefix intervals [start, end) after phase 2 */
  intervals: { start: number; end: number }[] | null;
  output: (TaggedKey | null)[];
  activeInputIdx: number | null;
  activeBucketIdx: number | null;
  activeOutputIdx: number | null;
  stabilityPreserved: boolean | null;
  inversionDetail: string | null;
  caption: string;
  codeLines: number[];
}

export const COUNTING_SORT_CODE: string[] = [
  'void countingSort( Entry A[], Entry B[], int n, int M ) {',
  '   vector<int> C( M, 0 );',
  '   for ( int i = 0; i < n; i++ ) // 阶段 1：统计各键值频次 O(n)',
  '      C[ A[i].key ]++;',
  '   for ( int k = 1; k < M; k++ ) // 阶段 2：求前缀和确定秩区间 O(M)',
  '      C[k] += C[k - 1];',
  '   for ( int i = n - 1; i >= 0; i-- ) // 阶段 3：逆向扫描填入输出 O(n)',
  '      B[ --C[ A[i].key ] ] = A[i]; // 先减一再落位，保证相同键值保序',
  '}',
];

export const COUNTING_PRESETS: { id: string; label: string; values: number[] }[] = [
  { id: 'dup-demo', label: '重复键稳定性演示（0–4）', values: [4, 2, 0, 4, 2, 1, 2, 3, 0, 3] },
  { id: 'suits-slide', label: '花色分桶示例（4 桶 11 项）', values: [3, 0, 0, 1, 2, 3, 0, 2, 2, 1, 2] },
];

export function tagDuplicates(values: number[]): TaggedKey[] {
  const totals = new Map<number, number>();
  for (const v of values) totals.set(v, (totals.get(v) ?? 0) + 1);
  const seen = new Map<number, number>();
  return values.map((v, id) => {
    const count = totals.get(v) ?? 1;
    const occ = seen.get(v) ?? 0;
    seen.set(v, occ + 1);
    return {
      id,
      value: v,
      tag: count > 1 ? String.fromCharCode(97 + occ) : '',
    };
  });
}

export function formatTaggedKey(item: TaggedKey): string {
  return `${item.value}${item.tag}`;
}

export function generateCountingSortTrace(
  values: number[],
  scanDirection: CountingScanDirection = 'backward',
): CountingSortStep[] {
  const clean = values.slice(0, 12).map((x) => Math.max(0, Math.min(7, Math.round(x))));
  const input = tagDuplicates(clean);
  const n = input.length;
  const maxVal = clean.length > 0 ? Math.max(...clean) : 0;
  const M = Math.max(4, maxVal + 1);

  const counts = Array(M).fill(0);
  const output: (TaggedKey | null)[] = Array(n).fill(null);
  const steps: CountingSortStep[] = [];

  steps.push({
    phase: 'init',
    scanDirection,
    input,
    counts: [...counts],
    freqSnapshot: Array(M).fill(0),
    intervals: null,
    output: [...output],
    activeInputIdx: null,
    activeBucketIdx: null,
    activeOutputIdx: null,
    stabilityPreserved: null,
    inversionDetail: null,
    caption: `计数排序准备就绪：输入共 ${n} 项，键值范围 [0, ${M})。相同键已按出现顺序附带字母标签 a、b、c，方便核查排序后相对次序是否保持不变。`,
    codeLines: [1, 2],
  });

  // Phase 1: Count frequencies
  for (let i = 0; i < n; i++) {
    const item = input[i];
    counts[item.value]++;
    steps.push({
      phase: 'count',
      scanDirection,
      input,
      counts: [...counts],
      freqSnapshot: [...counts],
      intervals: null,
      output: [...output],
      activeInputIdx: i,
      activeBucketIdx: item.value,
      activeOutputIdx: null,
      stabilityPreserved: null,
      inversionDetail: null,
      caption: `阶段 1（频次统计）：读取 A[${i}] = ${formatTaggedKey(item)}，令计数桶 C[${item.value}] 自增为 ${counts[item.value]}。`,
      codeLines: [3, 4],
    });
  }

  const freqSnapshot = [...counts];

  // Phase 2: Prefix sums
  for (let k = 1; k < M; k++) {
    const prev = counts[k - 1];
    const cur = counts[k];
    counts[k] = prev + cur;
    steps.push({
      phase: 'prefix',
      scanDirection,
      input,
      counts: [...counts],
      freqSnapshot,
      intervals: null,
      output: [...output],
      activeInputIdx: null,
      activeBucketIdx: k,
      activeOutputIdx: null,
      stabilityPreserved: null,
      inversionDetail: null,
      caption: `阶段 2（前缀累加）：C[${k}] = C[${k - 1}] + freq[${k}] = ${prev} + ${cur} = ${counts[k]}，说明键 ${k} 在有序结果中占据半开区间 [${prev}, ${counts[k]})。`,
      codeLines: [5, 6],
    });
  }

  const intervals = counts.map((end, k) => ({
    start: k === 0 ? 0 : counts[k - 1],
    end,
  }));

  // Phase 3: Scan and place
  const indices =
    scanDirection === 'backward'
      ? Array.from({ length: n }, (_, t) => n - 1 - t)
      : Array.from({ length: n }, (_, t) => t);

  for (const i of indices) {
    const item = input[i];
    const pos = --counts[item.value];
    output[pos] = item;
    steps.push({
      phase: 'place',
      scanDirection,
      input,
      counts: [...counts],
      freqSnapshot,
      intervals,
      output: [...output],
      activeInputIdx: i,
      activeBucketIdx: item.value,
      activeOutputIdx: pos,
      stabilityPreserved: null,
      inversionDetail: null,
      caption:
        scanDirection === 'backward'
          ? `阶段 3（逆向填回）：从右向左取 A[${i}] = ${formatTaggedKey(item)}，先将 C[${item.value}] 减一得位置 ${pos}，填入 B[${pos}]。靠后的同键元素先占据区间右侧，天然保序。`
          : `阶段 3（正向对照实验）：改为从左向右取 A[${i}] = ${formatTaggedKey(item)}，C[${item.value}] 减一得 ${pos} 并填入 B[${pos}]，先出现的元素反而被放到了区间最右端。`,
      codeLines: [7, 8],
    });
  }

  // Verify stability
  const seenTags = new Map<number, string[]>();
  for (const item of output) {
    if (!item || !item.tag) continue;
    const list = seenTags.get(item.value) ?? [];
    list.push(item.tag);
    seenTags.set(item.value, list);
  }
  const inversions: string[] = [];
  for (const [val, tags] of seenTags.entries()) {
    for (let j = 1; j < tags.length; j++) {
      if (tags[j - 1] > tags[j]) {
        inversions.push(tags.map((t) => `${val}${t}`).join(' → '));
        break;
      }
    }
  }
  const stable = inversions.length === 0;

  steps.push({
    phase: 'done',
    scanDirection,
    input,
    counts: [...counts],
    freqSnapshot,
    intervals,
    output: [...output],
    activeInputIdx: null,
    activeBucketIdx: null,
    activeOutputIdx: null,
    stabilityPreserved: stable,
    inversionDetail: inversions.length > 0 ? inversions.join('；') : null,
    caption: stable
      ? `计数排序完成：所有相同键值仍严格维持原有 a、b、c 顺序，逆向扫描保证了线性时间 O(n + M) 下的排序稳定性。`
      : `正向对照完成：尽管数值有序，但相同键的顺序已被完全颠倒（${inversions.join('；')}）。可见阶段 3 必须自后向前扫描才能保持稳定。`,
    codeLines: [7, 8],
  });

  return steps;
}

/* --------------------------- 3. LSD Radix Sort --------------------------- */

export interface RadixSortStep {
  phase: 'init' | 'distribute' | 'collect' | 'pass-end' | 'done';
  passIndex: number;    // 0 = ones, 1 = tens, 2 = hundreds
  totalPasses: number;
  digitPlaceName: string;
  array: number[];
  buckets: number[][];  // 10 buckets (0..9)
  activeArrayIdx: number | null;
  activeBucketIdx: number | null;
  collectedUpTo: number; // how many items already written back during collect
  sortedLowDigits: number; // inductive guarantee: sorted by lowest `sortedLowDigits` digits
  caption: string;
  codeLines: number[];
}

export const RADIX_SORT_CODE: string[] = [
  'void radixSortLSD( vector<int>& A, int d ) {',
  '   for ( int p = 0, base = 1; p < d; p++, base *= 10 ) { // 自低位到高位共 d 趟',
  '      vector<int> B[10]; // 10 个队列桶，保证同位数值先进先出（稳定）',
  '      for ( int x : A )',
  '         B[ (x / base) % 10 ].push_back( x ); // 按当前数位分发入桶 O(n)',
  '      int k = 0;',
  '      for ( int b = 0; b < 10; b++ )',
  '         for ( int x : B[b] ) A[k++] = x; // 按 0..9 顺序收集回数组 O(n+R)',
  '   } // 归纳结论：第 p+1 趟后，所有数按最低 p+1 位完全有序',
  '}',
];

export const RADIX_PRESETS: { id: string; label: string; values: number[] }[] = [
  {
    id: 'three-digit',
    label: '3 位数经典算例（含同尾数）',
    values: [329, 457, 657, 839, 436, 720, 355, 257],
  },
  {
    id: 'two-digit',
    label: '2 位数快速演示',
    values: [42, 19, 82, 14, 92, 12, 34, 69],
  },
];

const PLACE_NAMES = ['个位', '十位', '百位'];

export function getDigit(value: number, passIndex: number): number {
  const base = Math.pow(10, passIndex);
  return Math.floor(value / base) % 10;
}

export function generateRadixSortTrace(values: number[]): RadixSortStep[] {
  const clean = values.slice(0, 10).map((x) => Math.max(0, Math.min(999, Math.round(x))));
  const maxVal = clean.length > 0 ? Math.max(...clean) : 0;
  const totalPasses = maxVal >= 100 ? 3 : maxVal >= 10 ? 2 : 1;

  let arr = [...clean];
  const emptyBuckets = (): number[][] => Array.from({ length: 10 }, () => []);
  const cloneBuckets = (bs: number[][]) => bs.map((b) => [...b]);

  const steps: RadixSortStep[] = [];

  steps.push({
    phase: 'init',
    passIndex: 0,
    totalPasses,
    digitPlaceName: PLACE_NAMES[0],
    array: [...arr],
    buckets: emptyBuckets(),
    activeArrayIdx: null,
    activeBucketIdx: null,
    collectedUpTo: 0,
    sortedLowDigits: 0,
    caption: `LSD 基数排序共需 ${totalPasses} 趟（由低位向高位依次处理${PLACE_NAMES.slice(0, totalPasses).join('、')}），每趟借助 0–9 十个先进先出桶完成稳定分拣。`,
    codeLines: [1, 2],
  });

  for (let p = 0; p < totalPasses; p++) {
    const placeName = PLACE_NAMES[p];
    const buckets = emptyBuckets();

    // Distribute
    for (let i = 0; i < arr.length; i++) {
      const val = arr[i];
      const d = getDigit(val, p);
      buckets[d].push(val);
      steps.push({
        phase: 'distribute',
        passIndex: p,
        totalPasses,
        digitPlaceName: placeName,
        array: [...arr],
        buckets: cloneBuckets(buckets),
        activeArrayIdx: i,
        activeBucketIdx: d,
        collectedUpTo: 0,
        sortedLowDigits: p,
        caption: `第 ${p + 1} 趟（按${placeName}分发）：读取 ${val}，其${placeName}数字为 ${d}，顺序追加至桶 [${d}] 末尾。`,
        codeLines: [3, 4, 5],
      });
    }

    // Collect bucket by bucket (only non-empty buckets emit a crisp step to keep playback brisk)
    const nextArr = [...arr];
    let writeIdx = 0;
    for (let b = 0; b < 10; b++) {
      if (buckets[b].length === 0) continue;
      for (const val of buckets[b]) {
        nextArr[writeIdx++] = val;
      }
      steps.push({
        phase: 'collect',
        passIndex: p,
        totalPasses,
        digitPlaceName: placeName,
        array: [...nextArr],
        buckets: cloneBuckets(buckets),
        activeArrayIdx: writeIdx - 1,
        activeBucketIdx: b,
        collectedUpTo: writeIdx,
        sortedLowDigits: p,
        caption: `第 ${p + 1} 趟（顺序收集）：将桶 [${b}] 中的 ${buckets[b].join('、')} 按先进先出顺序写回数组，保持同位元素此前已建立的低位次序。`,
        codeLines: [6, 7, 8],
      });
    }

    arr = nextArr;
    const isFinal = p === totalPasses - 1;
    steps.push({
      phase: isFinal ? 'done' : 'pass-end',
      passIndex: p,
      totalPasses,
      digitPlaceName: placeName,
      array: [...arr],
      buckets: emptyBuckets(),
      activeArrayIdx: null,
      activeBucketIdx: null,
      collectedUpTo: arr.length,
      sortedLowDigits: p + 1,
      caption: isFinal
        ? `全部 ${totalPasses} 趟完成：所有整数已按全部 ${totalPasses} 个数位完全有序。总时间复杂度 O(d · (n + R))。`
        : `第 ${p + 1} 趟结束：归纳验证成立——当前数组中的所有元素已严格按最低 ${p + 1} 位（${PLACE_NAMES.slice(0, p + 1).reverse().join('与')}）有序。`,
      codeLines: [9],
    });
  }

  return steps;
}
