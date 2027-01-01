export type BmVariant = 'bm-bc' | 'bm-bc-gs';

export interface BcEntry {
  char: string;
  lastIndex: number;
}

export interface BmStep {
  stepIndex: number;
  variant: BmVariant;
  text: string[];
  pattern: string[];
  bcEntries: BcEntry[];
  ss: number[];
  gs: number[];
  i: number;
  j: number;
  align: number;
  prevAlign: number;
  phase: 'init' | 'match-char' | 'mismatch-shift' | 'found' | 'not-found';
  activeTextIdx?: number;
  activePatIdx?: number;
  matchedSuffixCount: number;
  badChar?: string;
  bcVal?: number;
  rawShiftBC?: number;
  effectiveShiftBC?: number;
  shiftGS?: number;
  chosenShift?: number;
  winner?: 'bc' | 'gs' | 'tie';
  comparisons: number;
  alignmentsTried: number;
  codeLines: number[];
  caption: string;
  invariantText: string;
}

export interface BmComparisonSummary {
  bf: number;
  kmp: number;
  bmBc: number;
  bmBcGs: number;
  foundIndex: number;
}

export interface LambdaBenchPoint {
  lambda: number;
  label: string;
  alphabetSize: number | null;
  bfPerChar: number;
  kmpPerChar: number;
  bmBcPerChar: number;
  bmBcGsPerChar: number;
}

export const BM_CODE: Record<BmVariant, string[]> = {
  'bm-bc': [
    'int match_BM_BC(char* T, int n, char* P, int m) {',
    '  int i = m - 1, j = m - 1;',
    '  int* bc = buildBC(P, m); // 画家算法预处理坏字符表',
    '  while ((0 <= j) && (i - j <= n - m))',
    '    if (T[i] == P[j]) { i--; j--; } // 自右向左逐个比对',
    '    else { i += m - 1 - min(bc[T[i]], j - 1); j = m - 1; } // 仅凭 BC 右移',
    '  delete[] bc; return i - j;',
    '}',
  ],
  'bm-bc-gs': [
    'int match_BM(char* T, int n, char* P, int m) {',
    '  int i = m - 1, j = m - 1;',
    '  int* bc = buildBC(P, m); int* gs = buildGS(P, m); // 预处理 BC 与 GS 表',
    '  while ((0 <= j) && (i - j <= n - m))',
    '    if (T[i] == P[j]) { i--; j--; } // 自右向左比对，积累好后缀',
    '    else { i += m - 1 - min(bc[T[i]], j - gs[j]); j = m - 1; } // 取 BC 与 GS 较大右移',
    '  delete[] bc; delete[] gs; return i - j;',
    '}',
  ],
};

export function buildBCTable(pattern: string[]): {
  bcMap: Map<string, number>;
  entries: BcEntry[];
} {
  const bcMap = new Map<string, number>();
  for (let j = 0; j < pattern.length; j++) {
    bcMap.set(pattern[j], j);
  }
  const entries: BcEntry[] = Array.from(bcMap.entries())
    .sort((a, b) => a[1] - b[1])
    .map(([char, lastIndex]) => ({ char, lastIndex }));
  return { bcMap, entries };
}

export function buildSSTable(pattern: string[]): number[] {
  const m = pattern.length;
  if (m === 0) return [];
  const ss = new Array<number>(m).fill(0);
  ss[m - 1] = m;
  let a = m - 2;
  let b = m - 2;
  let d = 1;
  for (let j = m - 2; j >= 0; j--) {
    if (ss[j + d] < j - a) {
      ss[j] = ss[j + d];
    } else {
      a = Math.min(a, j);
      b = j;
      d = m - b - 1;
      while (a >= 0 && pattern[a] === pattern[a + d]) {
        a--;
      }
      ss[j] = b - a;
    }
  }
  return ss;
}

export function buildGSTable(pattern: string[]): {
  ss: number[];
  gs: number[];
} {
  const m = pattern.length;
  if (m === 0) return { ss: [], gs: [] };
  const ss = buildSSTable(pattern);
  const gs = new Array<number>(m).fill(m);

  // Case 1: prefix of P matches suffix of P (ss[j] === j + 1)
  for (let i = 0, j = m - 1, d = 0; j >= 0; j--, d++) {
    if (j + 1 === ss[j]) {
      while (i < d) {
        gs[i++] = d;
      }
    }
  }

  // Case 2: inner matched suffix (painter's algorithm)
  for (let j = 0, d = m - 1; j < m - 1; j++, d--) {
    gs[m - 1 - ss[j]] = d;
  }

  return { ss, gs };
}

export function generateBmTrace(
  textStr: string,
  patternStr: string,
  variant: BmVariant,
): BmStep[] {
  const text = Array.from(textStr);
  const pattern = Array.from(patternStr);
  const n = text.length;
  const m = pattern.length;
  if (n === 0 || m === 0 || m > n) return [];

  const { bcMap, entries: bcEntries } = buildBCTable(pattern);
  const { ss, gs } = buildGSTable(pattern);

  const steps: BmStep[] = [];
  let i = m - 1;
  let j = m - 1;
  let comparisons = 0;
  let alignmentsTried = 1;

  const variantName = variant === 'bm-bc' ? 'BM-BC（仅坏字符策略）' : '完整 Boyer-Moore（BC + GS 协同）';

  steps.push({
    stepIndex: 0,
    variant,
    text,
    pattern,
    bcEntries,
    ss,
    gs,
    i,
    j,
    align: 0,
    prevAlign: 0,
    phase: 'init',
    matchedSuffixCount: 0,
    comparisons: 0,
    alignmentsTried: 1,
    codeLines: [2, 3],
    caption:
      variant === 'bm-bc'
        ? `初始化${variantName}：预处理每个字符在模式串中最靠右的位置 bc[]，将模式串对齐在下标 0，从末字符 P[${m - 1}] 开始自右向左扫描。`
        : `初始化${variantName}：同时预处理坏字符表 bc[]、极长匹配后缀表 ss[] 与好后缀位移表 gs[]，对齐在下标 0 后从最右端 P[${m - 1}] 开始比对。`,
    invariantText: `当前对齐起点 i − j = 0，准备自右向左比对第 1 个对齐窗口。`,
  });

  const maxSteps = Math.max(400, (n + 1) * (m + 2));

  while (j >= 0 && i - j <= n - m && steps.length < maxSteps) {
    const curI = i;
    const curJ = j;
    const curAlign = curI - curJ;
    const matchedBefore = m - 1 - curJ;
    comparisons++;

    if (text[curI] === pattern[curJ]) {
      i--;
      j--;
      const matchedAfter = m - 1 - j;
      steps.push({
        stepIndex: steps.length,
        variant,
        text,
        pattern,
        bcEntries,
        ss,
        gs,
        i,
        j,
        align: curAlign,
        prevAlign: curAlign,
        phase: 'match-char',
        activeTextIdx: curI,
        activePatIdx: curJ,
        matchedSuffixCount: matchedAfter,
        comparisons,
        alignmentsTried,
        codeLines: [4, 5],
        caption:
          j < 0
            ? `自右向左比对 T[${curI}] = '${text[curI]}' 与 P[0] = '${pattern[0]}' 匹配成功，全部 ${m} 个字符均已吻合。`
            : `自右向左比对 T[${curI}] = '${text[curI]}' 与 P[${curJ}] = '${pattern[curJ]}' 相等，当前已连续匹配后缀长度为 ${matchedAfter}，继续向左检查 P[${j}]。`,
        invariantText: `当前对齐起点 ${curAlign}，已匹配后缀 P[${j + 1}..${m - 1}]（长度 ${matchedAfter}）。`,
      });
    } else {
      const badChar = text[curI];
      const bcVal = bcMap.has(badChar) ? (bcMap.get(badChar) as number) : -1;
      const rawShiftBC = curJ - bcVal;
      const effectiveShiftBC = Math.max(1, rawShiftBC);
      const shiftGS = gs[curJ];

      let chosenShift: number;
      let winner: 'bc' | 'gs' | 'tie';
      if (variant === 'bm-bc') {
        chosenShift = effectiveShiftBC;
        winner = 'bc';
      } else {
        chosenShift = Math.max(rawShiftBC, shiftGS);
        if (rawShiftBC > shiftGS) winner = 'bc';
        else if (shiftGS > rawShiftBC) winner = 'gs';
        else winner = 'tie';
      }

      const nextAlign = curAlign + chosenShift;
      i = nextAlign + m - 1;
      j = m - 1;
      if (nextAlign <= n - m) {
        alignmentsTried++;
      }

      const bcExplain =
        bcVal === -1
          ? `坏字符 '${badChar}' 未出现在模式串中（bc = -1），BC 建议右移 ${curJ} − (-1) = ${rawShiftBC} 格`
          : rawShiftBC <= 0
            ? `坏字符 '${badChar}' 在模式串最右位置 bc['${badChar}'] = ${bcVal} 位于当前 j = ${curJ} 右侧，原始差值 ${curJ} − ${bcVal} = ${rawShiftBC} ≤ 0，单靠 BC 只能保守右移 1 格`
            : `坏字符 '${badChar}' 在模式串最右位置为 bc['${badChar}'] = ${bcVal}，BC 建议右移 ${curJ} − ${bcVal} = ${rawShiftBC} 格`;

      const gsExplain =
        variant === 'bm-bc-gs'
          ? matchedBefore > 0
            ? `；同时已匹配好后缀长度为 ${matchedBefore}，查表得 gs[${curJ}] = ${shiftGS} 格。两者取大值，最终右移 ${chosenShift} 格（${
                winner === 'gs' ? '好后缀 GS 胜出' : winner === 'bc' ? '坏字符 BC 胜出' : '两者相等'
              }）`
            : `；此时尚未形成非空好后缀，查表得 gs[${curJ}] = ${shiftGS} 格。两者取大值，最终右移 ${chosenShift} 格`
          : `，最终右移 ${chosenShift} 格`;

      steps.push({
        stepIndex: steps.length,
        variant,
        text,
        pattern,
        bcEntries,
        ss,
        gs,
        i,
        j,
        align: nextAlign,
        prevAlign: curAlign,
        phase: 'mismatch-shift',
        activeTextIdx: curI,
        activePatIdx: curJ,
        matchedSuffixCount: matchedBefore,
        badChar,
        bcVal,
        rawShiftBC,
        effectiveShiftBC,
        shiftGS,
        chosenShift,
        winner,
        comparisons,
        alignmentsTried,
        codeLines: [4, 6],
        caption: `在 T[${curI}] = '${badChar}' 与 P[${curJ}] = '${pattern[curJ]}' 处失配。${bcExplain}${gsExplain}，对齐起点跳至 ${nextAlign}。`,
        invariantText: `位移决策：BC 候选 = ${effectiveShiftBC}（原始 ${rawShiftBC}）${
          variant === 'bm-bc-gs' ? `，GS 候选 = ${shiftGS}` : ''
        }，实际右移 ${chosenShift} 格。`,
      });
    }
  }

  const found = j < 0;
  const finalAlign = i - j;
  steps.push({
    stepIndex: steps.length,
    variant,
    text,
    pattern,
    bcEntries,
    ss,
    gs,
    i,
    j,
    align: finalAlign,
    prevAlign: finalAlign,
    phase: found ? 'found' : 'not-found',
    matchedSuffixCount: found ? m : 0,
    comparisons,
    alignmentsTried,
    codeLines: [7],
    caption: found
      ? `匹配成功：在文本串下标 ${finalAlign} 处找到完整模式串，累计执行 ${comparisons} 次字符比对，共尝试 ${alignmentsTried} 个对齐位置。`
      : `搜索结束：模式串已越过文本串末端（合法起点上界为 ${n - m}），未找到匹配。累计执行 ${comparisons} 次字符比对。`,
    invariantText: found
      ? `匹配完成：起点 ${finalAlign}，总比对 ${comparisons} 次。`
      : `未命中：总比对 ${comparisons} 次。`,
  });

  return steps;
}

// Fast numeric-only runners for side-by-side comparison and lambda phase diagram
function countBF(T: number[], P: number[]): { comps: number; idx: number } {
  const n = T.length;
  const m = P.length;
  let i = 0;
  let j = 0;
  let comps = 0;
  while (j < m && i - j <= n - m) {
    comps++;
    if (T[i] === P[j]) {
      i++;
      j++;
    } else {
      i -= j - 1;
      j = 0;
    }
  }
  return { comps, idx: j === m ? i - j : -1 };
}

function countKMP(T: number[], P: number[]): { comps: number; idx: number } {
  const n = T.length;
  const m = P.length;
  const next = new Array<number>(m).fill(0);
  next[0] = -1;
  for (let t = -1, j = 0; j < m - 1; ) {
    if (t >= 0 && P[t] !== P[j]) {
      t = next[t];
    } else if (P[t + 1] !== P[j + 1]) {
      next[++j] = ++t;
    } else {
      next[++j] = next[++t];
    }
  }
  let i = 0;
  let j = 0;
  let comps = 0;
  while (j < m && i - j <= n - m) {
    if (j < 0) {
      i++;
      j++;
    } else {
      comps++;
      if (T[i] === P[j]) {
        i++;
        j++;
      } else {
        j = next[j];
      }
    }
  }
  return { comps, idx: j === m ? i - j : -1 };
}

function countBM(T: number[], P: number[], useGS: boolean): { comps: number; idx: number } {
  const n = T.length;
  const m = P.length;
  const bc = new Map<number, number>();
  for (let j = 0; j < m; j++) bc.set(P[j], j);

  let gs: number[] = [];
  if (useGS) {
    const ss = new Array<number>(m).fill(0);
    ss[m - 1] = m;
    let a = m - 2;
    let b = m - 2;
    let d = 1;
    for (let j = m - 2; j >= 0; j--) {
      if (ss[j + d] < j - a) {
        ss[j] = ss[j + d];
      } else {
        a = Math.min(a, j);
        b = j;
        d = m - b - 1;
        while (a >= 0 && P[a] === P[a + d]) a--;
        ss[j] = b - a;
      }
    }
    gs = new Array<number>(m).fill(m);
    for (let ii = 0, j = m - 1, dd = 0; j >= 0; j--, dd++) {
      if (j + 1 === ss[j]) {
        while (ii < dd) gs[ii++] = dd;
      }
    }
    for (let j = 0, dd = m - 1; j < m - 1; j++, dd--) {
      gs[m - 1 - ss[j]] = dd;
    }
  }

  let i = m - 1;
  let j = m - 1;
  let comps = 0;
  while (j >= 0 && i - j <= n - m) {
    comps++;
    if (T[i] === P[j]) {
      i--;
      j--;
    } else {
      const bcVal = bc.has(T[i]) ? (bc.get(T[i]) as number) : -1;
      if (useGS) {
        i += m - 1 - Math.min(bcVal, j - gs[j]);
      } else {
        i += m - 1 - Math.min(bcVal, j - 1);
      }
      j = m - 1;
    }
  }
  return { comps, idx: j < 0 ? i - j : -1 };
}

export function runBmComparisonSummary(textStr: string, patternStr: string): BmComparisonSummary {
  const T = Array.from(textStr).map((c) => c.codePointAt(0) ?? 0);
  const P = Array.from(patternStr).map((c) => c.codePointAt(0) ?? 0);
  if (T.length === 0 || P.length === 0 || P.length > T.length) {
    return { bf: 0, kmp: 0, bmBc: 0, bmBcGs: 0, foundIndex: -1 };
  }
  const bf = countBF(T, P);
  const kmp = countKMP(T, P);
  const bmBc = countBM(T, P, false);
  const bmBcGs = countBM(T, P, true);
  return {
    bf: bf.comps,
    kmp: kmp.comps,
    bmBc: bmBc.comps,
    bmBcGs: bmBcGs.comps,
    foundIndex: bmBcGs.idx,
  };
}

// Deterministic mulberry32 PRNG for reproducible empirical phase diagram
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Generates empirical performance points across single-character match probability
 * lambda in (0, 1], replicating Deng's 13-D3 phase diagram (Slide 58).
 * For uniform alphabets s in {128, 26, 10, 4, 2}, lambda = 1/s.
 * For high-lambda probes (0.70, 0.85, 0.96), uses skewed binary text + worst-case
 * sentinel mismatch so algorithms traverse the full text length n.
 */
export function runLambdaPhaseBenchmark(patternLen: number): LambdaBenchPoint[] {
  const m = Math.max(4, Math.min(24, patternLen));
  const n = 900;
  const trials = 6;
  const rand = mulberry32(20260013 + m * 97);

  const specs: { label: string; alphabetSize: number | null; lambda: number }[] = [
    { label: 'ASCII (s=128)', alphabetSize: 128, lambda: 1 / 128 },
    { label: '英文 (s=26)', alphabetSize: 26, lambda: 1 / 26 },
    { label: '数字 (s=10)', alphabetSize: 10, lambda: 1 / 10 },
    { label: 'DNA (s=4)', alphabetSize: 4, lambda: 1 / 4 },
    { label: '二进制 (s=2)', alphabetSize: 2, lambda: 0.5 },
    { label: '偏态 λ=0.72', alphabetSize: null, lambda: 0.72 },
    { label: '偏态 λ=0.86', alphabetSize: null, lambda: 0.86 },
    { label: '极端 λ=0.98', alphabetSize: null, lambda: 0.98 },
  ];

  return specs.map((spec) => {
    let sumBF = 0;
    let sumKMP = 0;
    let sumBC = 0;
    let sumBCGS = 0;

    for (let tr = 0; tr < trials; tr++) {
      const T = new Array<number>(n);
      const P = new Array<number>(m);

      if (spec.alphabetSize !== null) {
        const s = spec.alphabetSize;
        for (let i = 0; i < n; i++) T[i] = Math.floor(rand() * s);
        for (let j = 0; j < m; j++) P[j] = Math.floor(rand() * s);
        // If s=2 and m is small, ensure we scan full text by planting a non-matching guard
        // only when an accidental match happens very early, or average over scanned prefix.
        // Better: run on text with pattern placed at the tail after eliminating premature matches.
        if (s <= 4) {
          // Make P unlikely to terminate early at index 0 by scanning full text length
          // using a guaranteed mismatch at end of any early occurrence
          for (let pos = 0; pos <= n - m; pos++) {
            let eq = true;
            for (let k = 0; k < m; k++) {
              if (T[pos + k] !== P[k]) {
                eq = false;
                break;
              }
            }
            if (eq) {
              T[pos + m - 1] = (T[pos + m - 1] + 1) % s;
            }
          }
        }
      } else {
        // Skewed binary distribution where P(T[i] == 0) = p0 -> match prob with 0-heavy P approaches lambda
        const p0 = spec.lambda;
        for (let i = 0; i < n; i++) {
          T[i] = rand() < p0 ? 0 : 1;
        }
        // Pattern: leading '1' followed by m-1 zeros (exposes BF & BM-BC degradation as p0 -> 1)
        P[0] = 1;
        for (let j = 1; j < m; j++) P[j] = 0;
        // Eliminate premature matches so full text is traversed
        for (let pos = 0; pos <= n - m; pos++) {
          let eq = true;
          for (let k = 0; k < m; k++) {
            if (T[pos + k] !== P[k]) {
              eq = false;
              break;
            }
          }
          if (eq) T[pos] = 0;
        }
      }

      const rBF = countBF(T, P);
      const rKMP = countKMP(T, P);
      const rBC = countBM(T, P, false);
      const rBCGS = countBM(T, P, true);

      const scanned = rBF.idx >= 0 ? Math.max(m, rBF.idx + m) : n;
      sumBF += rBF.comps / scanned;
      sumKMP += rKMP.comps / scanned;
      sumBC += rBC.comps / scanned;
      sumBCGS += rBCGS.comps / scanned;
    }

    return {
      lambda: spec.lambda,
      label: spec.label,
      alphabetSize: spec.alphabetSize,
      bfPerChar: Number((sumBF / trials).toFixed(3)),
      kmpPerChar: Number((sumKMP / trials).toFixed(3)),
      bmBcPerChar: Number((sumBC / trials).toFixed(3)),
      bmBcGsPerChar: Number((sumBCGS / trials).toFixed(3)),
    };
  });
}
