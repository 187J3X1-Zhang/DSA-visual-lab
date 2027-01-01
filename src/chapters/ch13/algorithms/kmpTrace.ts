export type KmpVariant = 'bf' | 'kmp' | 'kmp-improved';

export interface AccountingRow {
  rowIndex: number;
  alignStart: number;
  reusedLen: number;
  matchedCols: number[];
  failCol?: number;
  failReason?: 'mismatch' | 'wildcard';
}

export interface KmpMatchStep {
  stepIndex: number;
  variant: KmpVariant;
  text: string[];
  pattern: string[];
  nextTable: number[];
  i: number;
  j: number;
  align: number;
  iBefore: number;
  jBefore: number;
  prevAlign: number;
  kBefore: number;
  kAfter: number;
  deltaK: number;
  phase:
    | 'init'
    | 'compare-match'
    | 'compare-wildcard'
    | 'compare-mismatch'
    | 'found'
    | 'not-found';
  activeTextIdx?: number;
  activePatIdx?: number;
  shiftDelta: number;
  reusedCount: number;
  comparisons: number;
  iterations: number;
  accountingRows: AccountingRow[];
  codeLines: number[];
  caption: string;
  invariantText: string;
}

export interface BuildNextStep {
  stepIndex: number;
  improved: boolean;
  pattern: string[];
  j: number;
  t: number;
  next: (number | null)[];
  basicNextRef: number[];
  phase: 'init' | 'match-increment' | 'match-copy' | 'fallback' | 'done';
  compareIndices?: [number, number];
  lookaheadIndices?: [number, number];
  writtenIndex?: number;
  writtenValue?: number;
  copiedFromIndex?: number;
  prefixLen: number;
  codeLines: number[];
  caption: string;
  invariantText: string;
}

export interface KmpSummaryItem {
  variant: KmpVariant;
  comparisons: number;
  iterations: number;
  foundIndex: number;
}

export const KMP_MATCH_CODE: Record<KmpVariant, string[]> = {
  bf: [
    'int match_BF(char* T, int n, char* P, int m) {',
    '  int i = 0, j = 0; // 当前字符位置',
    '  while ((j < m) && (i - j <= n - m))',
    '    if (T[i] == P[j]) { i++; j++; } // 匹配则推进下一对',
    '    else { i -= j - 1; j = 0; }     // 失配则文本串回退，模式串复位',
    '  return i - j;',
    '}',
  ],
  kmp: [
    'int match_KMP(char* T, int n, char* P, int m) {',
    '  int i = 0, j = 0; // 主串指针 i 永不回退',
    '  int* next = buildNext(P, m); // 预处理查询表',
    '  while ((j < m) && (i - j <= n - m))',
    '    if (0 > j || T[i] == P[j]) { i++; j++; } // 匹配或通配符推进',
    '    else j = next[j];                        // 查表右移模式串',
    '  delete[] next; return i - j;',
    '}',
  ],
  'kmp-improved': [
    'int match_KMP_improved(char* T, int n, char* P, int m) {',
    '  int i = 0, j = 0; // 使用兼顾教训的改进 next 表',
    '  int* next = buildNextImproved(P, m);',
    '  while ((j < m) && (i - j <= n - m))',
    '    if (0 > j || T[i] == P[j]) { i++; j++; } // 匹配或通配符推进',
    '    else j = next[j];                        // 跳过必然重复的失配',
    '  delete[] next; return i - j;',
    '}',
  ],
};

export const BUILD_NEXT_CODE: Record<'basic' | 'improved', string[]> = {
  basic: [
    'void buildNext(char* P, int m, int* next) {',
    '  for (int t = next[0] = -1, j = 0; j < m - 1; )',
    '    if (0 > t || P[t] == P[j])',
    '      next[++j] = ++t; // 匹配：递增赋值',
    '    else',
    '      t = next[t];     // 失配：沿传递链回退',
    '}',
  ],
  improved: [
    'void buildNextImproved(char* P, int m, int* next) {',
    '  for (int t = next[0] = -1, j = 0; j < m - 1; )',
    '    if (0 <= t && P[t] != P[j])',
    '      t = next[t];              // 失配：沿传递链回退',
    '    else if (P[t + 1] != P[j + 1])',
    '      next[++j] = ++t;          // 字符不同：正常递增',
    '    else',
    '      next[++j] = next[++t];    // 字符相同：抄袭以避免二过',
    '}',
  ],
};

export function computeNextBasic(pattern: string[]): number[] {
  const m = pattern.length;
  if (m === 0) return [];
  const next = new Array<number>(m).fill(0);
  let t = -1;
  next[0] = -1;
  let j = 0;
  while (j < m - 1) {
    if (t < 0 || pattern[t] === pattern[j]) {
      j++;
      t++;
      next[j] = t;
    } else {
      t = next[t];
    }
  }
  return next;
}

export function computeNextImproved(pattern: string[]): number[] {
  const m = pattern.length;
  if (m === 0) return [];
  const next = new Array<number>(m).fill(0);
  let t = -1;
  next[0] = -1;
  let j = 0;
  while (j < m - 1) {
    if (t >= 0 && pattern[t] !== pattern[j]) {
      t = next[t];
    } else {
      if (pattern[t + 1] !== pattern[j + 1]) {
        j++;
        t++;
        next[j] = t;
      } else {
        j++;
        t++;
        next[j] = next[t];
      }
    }
  }
  return next;
}

function cloneAccountingRows(rows: AccountingRow[]): AccountingRow[] {
  return rows.map((r) => ({
    ...r,
    matchedCols: [...r.matchedCols],
  }));
}

export function generateKmpMatchTrace(
  textStr: string,
  patternStr: string,
  variant: KmpVariant,
): KmpMatchStep[] {
  const text = Array.from(textStr);
  const pattern = Array.from(patternStr);
  const n = text.length;
  const m = pattern.length;
  if (n === 0 || m === 0) return [];

  const nextTable =
    variant === 'bf'
      ? []
      : variant === 'kmp'
        ? computeNextBasic(pattern)
        : computeNextImproved(pattern);

  const steps: KmpMatchStep[] = [];
  let i = 0;
  let j = 0;
  let comparisons = 0;
  let iterations = 0;
  let reusedCount = 0;

  const accountingRows: AccountingRow[] = [
    {
      rowIndex: 0,
      alignStart: 0,
      reusedLen: 0,
      matchedCols: [],
    },
  ];

  const variantName =
    variant === 'bf'
      ? '蛮力算法（BF）'
      : variant === 'kmp'
        ? '基础 KMP 算法'
        : '改进 KMP 算法';

  const makeInvariant = (curI: number, curJ: number) => {
    const curAlign = curI - curJ;
    if (variant === 'bf') {
      return `当前对齐起点 i − j = ${curAlign}，文本指针 i = ${curI}，模式指针 j = ${curJ}。`;
    }
    const curK = 2 * curI - curJ;
    return `当前对齐起点 i − j = ${curAlign}，指针 i = ${curI}、j = ${curJ}，单调计数器 2i − j = ${curK}（上界 2n − 1 = ${2 * n - 1}）。`;
  };

  steps.push({
    stepIndex: 0,
    variant,
    text,
    pattern,
    nextTable,
    i: 0,
    j: 0,
    align: 0,
    iBefore: 0,
    jBefore: 0,
    prevAlign: 0,
    kBefore: 0,
    kAfter: 0,
    deltaK: 0,
    phase: 'init',
    shiftDelta: 0,
    reusedCount: 0,
    comparisons: 0,
    iterations: 0,
    accountingRows: cloneAccountingRows(accountingRows),
    codeLines: variant === 'bf' ? [2] : [2, 3],
    caption:
      variant === 'bf'
        ? `初始化${variantName}：将模式串对齐在文本串下标 0 处，从首字符开始自左向右逐个比对。`
        : `初始化${variantName}：预先算好长度为 ${m} 的查询表 next = [${nextTable.join(', ')}]，模式串对齐在下标 0 处，主串指针 i 后续绝不回退。`,
    invariantText: makeInvariant(0, 0),
  });

  const maxSteps = Math.max(400, (n + 1) * (m + 2));

  while (j < m && i - j <= n - m && steps.length < maxSteps) {
    const iBefore = i;
    const jBefore = j;
    const prevAlign = iBefore - jBefore;
    const kBefore = 2 * iBefore - jBefore;
    iterations++;

    if (variant === 'bf') {
      comparisons++;
      if (text[i] === pattern[j]) {
        const currentRow = accountingRows[accountingRows.length - 1];
        currentRow.matchedCols.push(i);
        i++;
        j++;
        const kAfter = 2 * i - j;
        steps.push({
          stepIndex: steps.length,
          variant,
          text,
          pattern,
          nextTable,
          i,
          j,
          align: i - j,
          iBefore,
          jBefore,
          prevAlign,
          kBefore,
          kAfter,
          deltaK: kAfter - kBefore,
          phase: 'compare-match',
          activeTextIdx: iBefore,
          activePatIdx: jBefore,
          shiftDelta: 0,
          reusedCount: 0,
          comparisons,
          iterations,
          accountingRows: cloneAccountingRows(accountingRows),
          codeLines: [3, 4],
          caption: `比对 T[${iBefore}] = '${text[iBefore]}' 与 P[${jBefore}] = '${pattern[jBefore]}' 相等，两指针同步右移至 i = ${i}、j = ${j}。`,
          invariantText: makeInvariant(i, j),
        });
      } else {
        const currentRow = accountingRows[accountingRows.length - 1];
        currentRow.failCol = iBefore;
        currentRow.failReason = 'mismatch';
        const nextAlign = prevAlign + 1;
        i = nextAlign;
        j = 0;
        if (i <= n - m) {
          accountingRows.push({
            rowIndex: accountingRows.length,
            alignStart: nextAlign,
            reusedLen: 0,
            matchedCols: [],
          });
        }
        const kAfter = 2 * i - j;
        steps.push({
          stepIndex: steps.length,
          variant,
          text,
          pattern,
          nextTable,
          i,
          j,
          align: i - j,
          iBefore,
          jBefore,
          prevAlign,
          kBefore,
          kAfter,
          deltaK: kAfter - kBefore,
          phase: 'compare-mismatch',
          activeTextIdx: iBefore,
          activePatIdx: jBefore,
          shiftDelta: 1,
          reusedCount: 0,
          comparisons,
          iterations,
          accountingRows: cloneAccountingRows(accountingRows),
          codeLines: [3, 5],
          caption:
            jBefore > 0
              ? `比对 T[${iBefore}] = '${text[iBefore]}' 与 P[${jBefore}] = '${pattern[jBefore]}' 失配。蛮力策略丢弃此前刚匹配好的 ${jBefore} 个字符，主串指针 i 回退 ${jBefore - 1} 格到 ${i}，模式串整体右移 1 格并从 P[0] 重新比对。`
              : `比对 T[${iBefore}] = '${text[iBefore]}' 与 P[0] = '${pattern[0]}' 失配，模式串右移 1 格至对齐位置 ${i}。`,
          invariantText: makeInvariant(i, j),
        });
      }
    } else {
      // KMP or improved KMP
      if (j < 0) {
        // Wildcard sentinel match: no character comparison needed
        i++;
        j++;
        reusedCount = 0;
        if (i - j <= n - m) {
          const lastRow = accountingRows[accountingRows.length - 1];
          if (!lastRow || lastRow.alignStart !== i - j || lastRow.failCol !== undefined) {
            accountingRows.push({
              rowIndex: accountingRows.length,
              alignStart: i - j,
              reusedLen: 0,
              matchedCols: [],
            });
          }
        }
        const kAfter = 2 * i - j;
        steps.push({
          stepIndex: steps.length,
          variant,
          text,
          pattern,
          nextTable,
          i,
          j,
          align: i - j,
          iBefore,
          jBefore,
          prevAlign,
          kBefore,
          kAfter,
          deltaK: kAfter - kBefore,
          phase: 'compare-wildcard',
          activeTextIdx: iBefore,
          shiftDelta: 0,
          reusedCount: 0,
          comparisons,
          iterations,
          accountingRows: cloneAccountingRows(accountingRows),
          codeLines: [4, 5],
          caption: `当前 j = -1，触发模式串最左侧的假想通配符 P[-1]，无需比对字符即可直接推进：i 增至 ${i}，j 归零，对齐起点移至 ${i - j}，计数器 2i − j 增加 1。`,
          invariantText: makeInvariant(i, j),
        });
      } else {
        comparisons++;
        if (text[i] === pattern[j]) {
          const currentRow = accountingRows[accountingRows.length - 1];
          currentRow.matchedCols.push(i);
          i++;
          j++;
          const kAfter = 2 * i - j;
          steps.push({
            stepIndex: steps.length,
            variant,
            text,
            pattern,
            nextTable,
            i,
            j,
            align: i - j,
            iBefore,
            jBefore,
            prevAlign,
            kBefore,
            kAfter,
            deltaK: kAfter - kBefore,
            phase: 'compare-match',
            activeTextIdx: iBefore,
            activePatIdx: jBefore,
            shiftDelta: 0,
            reusedCount,
            comparisons,
            iterations,
            accountingRows: cloneAccountingRows(accountingRows),
            codeLines: [4, 5],
            caption: `比对 T[${iBefore}] = '${text[iBefore]}' 与 P[${jBefore}] = '${pattern[jBefore]}' 匹配成功。两指针同步前移至 i = ${i}、j = ${j}，计数器 2i − j 恰好增加 1。`,
            invariantText: makeInvariant(i, j),
          });
        } else {
          const currentRow = accountingRows[accountingRows.length - 1];
          currentRow.failCol = iBefore;
          currentRow.failReason = 'mismatch';

          const nextJ = nextTable[j];
          const shiftDelta = j - nextJ;
          const nextReused = Math.max(0, nextJ);
          j = nextJ;
          reusedCount = nextReused;
          const newAlign = i - j;
          const kAfter = 2 * i - j;

          if (j >= 0 && newAlign <= n - m) {
            accountingRows.push({
              rowIndex: accountingRows.length,
              alignStart: newAlign,
              reusedLen: nextReused,
              matchedCols: [],
            });
          }

          const shiftHint =
            nextJ < 0
              ? `查表得 next[${jBefore}] = -1，模式串直接右移 ${shiftDelta} 格跨过 T[${iBefore}]，下一拍由通配符将 i 推进至 ${iBefore + 1}`
              : nextJ === 0
                ? `查表得 next[${jBefore}] = 0，模式串右移 ${shiftDelta} 格，将 P[0] 对齐到当前失配位置 T[${iBefore}]，主串指针 i 保持不动`
                : `查表得 next[${jBefore}] = ${nextJ}，模式串右移 ${shiftDelta} 格至对齐起点 ${newAlign}；前缀 P[0..${nextJ - 1}] 共 ${nextJ} 个字符必然匹配，直接跳过并从 P[${nextJ}] 继续与 T[${iBefore}] 比对`;

          steps.push({
            stepIndex: steps.length,
            variant,
            text,
            pattern,
            nextTable,
            i,
            j,
            align: newAlign,
            iBefore,
            jBefore,
            prevAlign,
            kBefore,
            kAfter,
            deltaK: kAfter - kBefore,
            phase: 'compare-mismatch',
            activeTextIdx: iBefore,
            activePatIdx: jBefore,
            shiftDelta,
            reusedCount: nextReused,
            comparisons,
            iterations,
            accountingRows: cloneAccountingRows(accountingRows),
            codeLines: [4, 6],
            caption: `比对 T[${iBefore}] = '${text[iBefore]}' 与 P[${jBefore}] = '${pattern[jBefore]}' 失配。${shiftHint}；计数器 2i − j 增加 ${kAfter - kBefore}。`,
            invariantText: makeInvariant(i, j),
          });
        }
      }
    }
  }

  const found = j === m;
  const finalAlign = i - j;
  const finalK = 2 * i - j;

  steps.push({
    stepIndex: steps.length,
    variant,
    text,
    pattern,
    nextTable,
    i,
    j,
    align: finalAlign,
    iBefore: i,
    jBefore: j,
    prevAlign: finalAlign,
    kBefore: finalK,
    kAfter: finalK,
    deltaK: 0,
    phase: found ? 'found' : 'not-found',
    shiftDelta: 0,
    reusedCount: 0,
    comparisons,
    iterations,
    accountingRows: cloneAccountingRows(accountingRows),
    codeLines: variant === 'bf' ? [6] : [7],
    caption: found
      ? `匹配完成：模式串在文本串下标 ${finalAlign} 处首次完全匹配，累计执行 ${comparisons} 次字符比对（共 ${iterations} 轮循环）。`
      : `搜索结束：对齐位置已越过最后合法起点 n − m = ${n - m}，文本串中不含该模式串。累计执行 ${comparisons} 次字符比对（共 ${iterations} 轮循环）。`,
    invariantText: found
      ? `最终结果：命中下标 ${finalAlign}，字符比对 ${comparisons} 次，循环迭代 ${iterations} 轮。`
      : `最终结果：未找到匹配，字符比对 ${comparisons} 次，循环迭代 ${iterations} 轮。`,
  });

  return steps;
}

export function runAllKmpComparisons(textStr: string, patternStr: string): KmpSummaryItem[] {
  const variants: KmpVariant[] = ['bf', 'kmp', 'kmp-improved'];
  return variants.map((variant) => {
    const tr = generateKmpMatchTrace(textStr, patternStr, variant);
    const last = tr[tr.length - 1];
    if (!last) {
      return { variant, comparisons: 0, iterations: 0, foundIndex: -1 };
    }
    return {
      variant,
      comparisons: last.comparisons,
      iterations: last.iterations,
      foundIndex: last.phase === 'found' ? last.align : -1,
    };
  });
}

export function generateBuildNextTrace(patternStr: string, improved: boolean): BuildNextStep[] {
  const pattern = Array.from(patternStr);
  const m = pattern.length;
  if (m === 0) return [];

  const basicRef = computeNextBasic(pattern);
  const next: (number | null)[] = new Array<number | null>(m).fill(null);
  next[0] = -1;

  const steps: BuildNextStep[] = [];
  let t = -1;
  let j = 0;

  steps.push({
    stepIndex: 0,
    improved,
    pattern,
    j,
    t,
    next: [...next],
    basicNextRef: basicRef,
    phase: 'init',
    prefixLen: 0,
    codeLines: [2],
    caption: `初始化构造表：设 next[0] = -1 作为假想通配符哨兵，令 t = -1、j = 0。接下来逐项递推计算 next[1] 至 next[${m - 1}]。`,
    invariantText: `不变量：在每轮确定 next[j + 1] 前，t 表示当前待尝试的最长自匹配前缀长度（此时 P[0, t) = P[j − t, j)）。`,
  });

  while (j < m - 1) {
    if (!improved) {
      if (t < 0 || pattern[t] === pattern[j]) {
        const prevT = t;
        const prevJ = j;
        j++;
        t++;
        next[j] = t;
        steps.push({
          stepIndex: steps.length,
          improved,
          pattern,
          j,
          t,
          next: [...next],
          basicNextRef: basicRef,
          phase: 'match-increment',
          compareIndices: prevT >= 0 ? [prevT, prevJ] : undefined,
          writtenIndex: j,
          writtenValue: t,
          prefixLen: t,
          codeLines: [3, 4],
          caption:
            prevT < 0
              ? `当前 t = -1（回退到通配符位置），直接递增赋值：令 next[${j}] = ${t}，前缀 P[0..${j - 1}] 无非空自匹配。`
              : `比对 P[${prevT}] = '${pattern[prevT]}' 与 P[${prevJ}] = '${pattern[prevJ]}' 相等，真前缀 P[0..${prevT}] 与后缀 P[${prevJ - prevT}..${prevJ}] 形成长度为 ${t} 的自匹配，递增赋值 next[${j}] = ${t}。`,
          invariantText: `已确定 next[0..${j}]；当前位置 j = ${j} 的最长自匹配前缀长度为 t = ${t}。`,
        });
      } else {
        const prevT = t;
        const nextT = next[t] ?? -1;
        t = nextT;
        steps.push({
          stepIndex: steps.length,
          improved,
          pattern,
          j,
          t,
          next: [...next],
          basicNextRef: basicRef,
          phase: 'fallback',
          compareIndices: [prevT, j],
          prefixLen: Math.max(0, t),
          codeLines: [5, 6],
          caption: `比对 P[${prevT}] = '${pattern[prevT]}' 与 P[${j}] = '${pattern[j]}' 不等，无法将长度为 ${prevT} 的自匹配延伸一格。沿自匹配传递链回退：t 设为 next[${prevT}] = ${nextT}，准备尝试次长候选前缀。`,
          invariantText: `正在求解 next[${j + 1}]：回退至更短的真前缀长度 t = ${t} 继续试探。`,
        });
      }
    } else {
      if (t >= 0 && pattern[t] !== pattern[j]) {
        const prevT = t;
        const nextT = next[t] ?? -1;
        t = nextT;
        steps.push({
          stepIndex: steps.length,
          improved,
          pattern,
          j,
          t,
          next: [...next],
          basicNextRef: basicRef,
          phase: 'fallback',
          compareIndices: [prevT, j],
          prefixLen: Math.max(0, t),
          codeLines: [3, 4],
          caption: `比对 P[${prevT}] = '${pattern[prevT]}' 与 P[${j}] = '${pattern[j]}' 不等，沿传递链回退：t 设为 next[${prevT}] = ${nextT}，继续寻找更短的自匹配前缀。`,
          invariantText: `正在求解改进表 next[${j + 1}]：主比对失配，回退至 t = ${t}。`,
        });
      } else {
        const prevT = t;
        const prevJ = j;
        const candNextJ = prevJ + 1;
        const candNextT = prevT + 1;
        if (pattern[candNextT] !== pattern[candNextJ]) {
          j = candNextJ;
          t = candNextT;
          next[j] = t;
          steps.push({
            stepIndex: steps.length,
            improved,
            pattern,
            j,
            t,
            next: [...next],
            basicNextRef: basicRef,
            phase: 'match-increment',
            compareIndices: prevT >= 0 ? [prevT, prevJ] : undefined,
            lookaheadIndices: [candNextT, candNextJ],
            writtenIndex: j,
            writtenValue: t,
            prefixLen: t,
            codeLines: [5, 6],
            caption:
              prevT < 0
                ? `当前 t = -1，前瞻检查 P[0] = '${pattern[0]}' 与 P[${j}] = '${pattern[j]}' 字符不同，失配后换上 P[0] 不会重复犯错，正常递增：next[${j}] = 0。`
                : `P[${prevT}] = P[${prevJ}] = '${pattern[prevJ]}' 匹配成功，且前瞻检查 P[${candNextT}] = '${pattern[candNextT]}' 与 P[${j}] = '${pattern[j]}' 字符不同。失配后改用 P[${candNextT}] 有望成功，正常递增：next[${j}] = ${t}。`,
            invariantText: `递增分支：P[${candNextT}] ≠ P[${j}]，记 next[${j}] = ${t}（与基础版一致）。`,
          });
        } else {
          j = candNextJ;
          t = candNextT;
          const copiedVal = next[t] ?? -1;
          next[j] = copiedVal;
          steps.push({
            stepIndex: steps.length,
            improved,
            pattern,
            j,
            t,
            next: [...next],
            basicNextRef: basicRef,
            phase: 'match-copy',
            compareIndices: prevT >= 0 ? [prevT, prevJ] : undefined,
            lookaheadIndices: [candNextT, candNextJ],
            writtenIndex: j,
            writtenValue: copiedVal,
            copiedFromIndex: candNextT,
            prefixLen: t,
            codeLines: [7, 8],
            caption: `虽然找到了长度为 ${t} 的自匹配，但前瞻发现 P[${candNextT}] 与 P[${j}] 都是 '${pattern[j]}'。若将来在 P[${j}] 处失配，换成相同的 P[${candNextT}] 必然再次失配，因此执行「抄袭」：直接令 next[${j}] = next[${candNextT}] = ${copiedVal}（基础版此处为 ${basicRef[j]}）。`,
            invariantText: `抄袭分支：P[${candNextT}] = P[${j}] = '${pattern[j]}'，直接沿用 next[${candNextT}] = ${copiedVal} 以避免重复失配。`,
          });
        }
      }
    }
  }

  steps.push({
    stepIndex: steps.length,
    improved,
    pattern,
    j,
    t,
    next: [...next],
    basicNextRef: basicRef,
    phase: 'done',
    prefixLen: 0,
    codeLines: [],
    caption: improved
      ? `改进版 next 表构造完成：[${next.join(', ')}]。与基础版 [${basicRef.join(', ')}] 相比，凡是会触发同字符二过的位置都已提前跨步。`
      : `基础版 next 表构造完成：[${next.join(', ')}]。每项 next[j] 给出了前缀 P[0, j) 最长真自匹配的长度。`,
    invariantText: `构造完成，全程时间复杂度严格为 O(m)。`,
  });

  return steps;
}
