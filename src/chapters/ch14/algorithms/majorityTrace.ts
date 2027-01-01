export interface PrunedPrefix {
  start: number;
  end: number; // inclusive
  candidateVal: number;
}

export interface MajorityStep {
  array: number[];
  phase: 'init' | 'candidate' | 'verify' | 'done';
  cursor: number;
  maj: number | null;
  counter: number;
  activePrefixStart: number;
  prunedPrefixes: PrunedPrefix[];
  verifyCount: number;
  isMajority?: boolean;
  codeLines: number[];
  caption: string;
  invariantText: string;
}

export const MAJORITY_CODE = [
  'void candidate(const Vector<int>& A, int& maj) {',
  '  for (Rank c = 0, i = 0; i < A.size(); i++)',
  '    if (0 < c) maj == A[i] ? c++ : c--; // 净优势增减',
  '    else { maj = A[i]; c = 1; }         // c==0 时剪除前缀 P',
  '}',
  'bool majority(const Vector<int>& A, int& maj) {',
  '  candidate(A, maj); // 阶段 1：按必要条件筛出唯一候选者',
  '  Rank s = 0;',
  '  for (Rank i = 0; i < A.size(); i++) s += (A[i] == maj);',
  '  return 2 * s > A.size(); // 阶段 2：验证是否严格过半',
  '}',
];

export function generateMajorityTrace(values: number[]): MajorityStep[] {
  const n = values.length;
  if (n === 0) return [];
  const steps: MajorityStep[] = [];
  const prunedPrefixes: PrunedPrefix[] = [];
  let maj: number | null = null;
  let c = 0;
  let activePrefixStart = 0;

  steps.push({
    array: [...values],
    phase: 'init',
    cursor: -1,
    maj: null,
    counter: 0,
    activePrefixStart: 0,
    prunedPrefixes: [],
    verifyCount: 0,
    codeLines: [1, 2],
    caption: `当前数组共有 ${n} 个元素，若某个元素是多数元素，它至少需要出现 ${Math.floor(n / 2) + 1} 次。我们先进入第一阶段，从左到右扫描并筛出唯一的候选者。`,
    invariantText: '核心性质：如果真多数元素 m 存在，那么剪去任意一段“候选者恰占一半”的前缀 P 之后，m 在剩下的后缀里依然是多数元素。',
  });

  for (let i = 0; i < n; i++) {
    const val = values[i];
    if (c === 0) {
      maj = val;
      c = 1;
      activePrefixStart = i;
      steps.push({
        array: [...values],
        phase: 'candidate',
        cursor: i,
        maj,
        counter: c,
        activePrefixStart,
        prunedPrefixes: prunedPrefixes.map((p) => ({ ...p })),
        verifyCount: 0,
        codeLines: [4],
        caption: `由于当前净优势计数器 c 为 0，前面的段落已经两两抵消。从位置 ${i} 重新开始，暂定 A[${i}] = ${val} 为新的候选者，计数器 c 置为 1。`,
        invariantText: `当前有效后缀从位置 ${activePrefixStart} 开始，候选者 ${maj} 目前净领先 ${c} 个。`,
      });
    } else if (val === maj) {
      c++;
      steps.push({
        array: [...values],
        phase: 'candidate',
        cursor: i,
        maj,
        counter: c,
        activePrefixStart,
        prunedPrefixes: prunedPrefixes.map((p) => ({ ...p })),
        verifyCount: 0,
        codeLines: [3],
        caption: `位置 ${i} 的元素 ${val} 与当前候选者 ${maj} 相同，候选者的净优势增加 1，计数器 c 变为 ${c}。`,
        invariantText: `在区间 [${activePrefixStart}..${i}] 内，${maj} 的个数比其余所有不同元素的总和还多 ${c} 个。`,
      });
    } else {
      c--;
      if (c === 0) {
        prunedPrefixes.push({ start: activePrefixStart, end: i, candidateVal: maj! });
        steps.push({
          array: [...values],
          phase: 'candidate',
          cursor: i,
          maj,
          counter: 0,
          activePrefixStart: i + 1,
          prunedPrefixes: prunedPrefixes.map((p) => ({ ...p })),
          verifyCount: 0,
          codeLines: [3],
          caption: `位置 ${i} 的元素 ${val} 与候选者 ${maj} 不同，计数器减 1 后恰好归零。这意味着在前缀 [${activePrefixStart}..${i}] 中，${maj} 与其他元素数量正好相等（各占一半），可以将整段安全剪除。`,
          invariantText: `前缀 [${activePrefixStart}..${i}] 已剪除。如果原数组存在多数元素，它一定仍然在剩余的 [${i + 1}..${n - 1}] 中占据过半比例。`,
        });
      } else {
        steps.push({
          array: [...values],
          phase: 'candidate',
          cursor: i,
          maj,
          counter: c,
          activePrefixStart,
          prunedPrefixes: prunedPrefixes.map((p) => ({ ...p })),
          verifyCount: 0,
          codeLines: [3],
          caption: `位置 ${i} 的元素 ${val} 与候选者 ${maj} 不同，两者抵消 1 票，计数器 c 降为 ${c}。`,
          invariantText: `在区间 [${activePrefixStart}..${i}] 内，${maj} 依然保持 ${c} 个的净领先优势。`,
        });
      }
    }
  }

  // Phase 2: Verification scan
  let s = 0;
  for (let i = 0; i < n; i++) {
    const matched = values[i] === maj;
    if (matched) s++;
    steps.push({
      array: [...values],
      phase: 'verify',
      cursor: i,
      maj,
      counter: c,
      activePrefixStart,
      prunedPrefixes: prunedPrefixes.map((p) => ({ ...p })),
      verifyCount: s,
      codeLines: [9],
      caption: `第二阶段验证，检查位置 ${i}（值为 ${values[i]}）：${
        matched ? `等于候选者 ${maj}，出现次数 s 累计为 ${s}。` : `不等于候选者 ${maj}，s 保持为 ${s}。`
      }`,
      invariantText: `第一阶段只能说明“如果存在多数元素，它一定是 ${maj}”；因此需要第二趟遍历来核实次数是否真正超过 ${n / 2}。`,
    });
  }

  const isMaj = 2 * s > n;
  steps.push({
    array: [...values],
    phase: 'done',
    cursor: n - 1,
    maj,
    counter: c,
    activePrefixStart,
    prunedPrefixes: prunedPrefixes.map((p) => ({ ...p })),
    verifyCount: s,
    isMajority: isMaj,
    codeLines: [10],
    caption: isMaj
      ? `验证通过。候选者 ${maj} 在长度为 ${n} 的数组中共出现了 ${s} 次，满足 2 × ${s} = ${2 * s} > ${n}，确实是多数元素。`
      : `验证未通过。唯一候选者 ${maj} 仅出现了 ${s} 次，不满足严格过半条件（2 × ${s} = ${2 * s} ≤ ${n}），因此原数组不存在多数元素。`,
    invariantText: isMaj
      ? `最终结论：多数元素为 ${maj}，占比 ${((s / n) * 100).toFixed(1)}%。`
      : `最终结论：不存在多数元素。即使某元素出现次数最多，只要没有严格超过一半，也不构成多数元素。`,
  });

  return steps;
}
