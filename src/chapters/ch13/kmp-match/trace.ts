export type KmpVariant = 'bf' | 'kmp' | 'kmp-improved'

export interface AccountingRow {
  rowIndex: number
  alignStart: number
  reusedLen: number
  matchedCols: number[]
  failCol?: number
  failReason?: 'mismatch' | 'wildcard'
}

export interface KmpMatchStep {
  stepIndex: number
  variant: KmpVariant
  text: string[]
  pattern: string[]
  nextTable: number[]
  i: number
  j: number
  align: number
  iBefore: number
  jBefore: number
  prevAlign: number
  kBefore: number
  kAfter: number
  deltaK: number
  phase: 'init' | 'compare-match' | 'compare-wildcard' | 'compare-mismatch' | 'found' | 'not-found'
  activeTextIdx?: number
  activePatIdx?: number
  shiftDelta: number
  reusedCount: number
  comparisons: number
  iterations: number
  accountingRows: AccountingRow[]
  codeLines: number[]
  caption: string
  invariantText: string
}

export interface BuildNextStep {
  stepIndex: number
  improved: boolean
  pattern: string[]
  j: number
  t: number
  next: (number | null)[]
  basicNextRef: number[]
  phase: 'init' | 'match-increment' | 'match-copy' | 'fallback' | 'done'
  compareIndices?: [number, number]
  lookaheadIndices?: [number, number]
  writtenIndex?: number
  writtenValue?: number
  copiedFromIndex?: number
  prefixLen: number
  codeLines: number[]
  caption: string
  invariantText: string
}

export interface KmpSummaryItem {
  variant: KmpVariant
  comparisons: number
  iterations: number
  foundIndex: number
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
}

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
    '      next[++j] = next[++t];    // 字符相同：沿用对应前缀的回退位置',
    '}',
  ],
}

export function computeNextBasic(pattern: string[]): number[] {
  const m = pattern.length
  if (m === 0) return []
  const next = new Array<number>(m).fill(0)
  let t = -1
  next[0] = -1
  let j = 0
  while (j < m - 1) {
    if (t < 0 || pattern[t] === pattern[j]) {
      j++
      t++
      next[j] = t
    } else {
      t = next[t]
    }
  }
  return next
}

export function computeNextImproved(pattern: string[]): number[] {
  const m = pattern.length
  if (m === 0) return []
  const next = new Array<number>(m).fill(0)
  let t = -1
  next[0] = -1
  let j = 0
  while (j < m - 1) {
    if (t >= 0 && pattern[t] !== pattern[j]) {
      t = next[t]
    } else {
      if (pattern[t + 1] !== pattern[j + 1]) {
        j++
        t++
        next[j] = t
      } else {
        j++
        t++
        next[j] = next[t]
      }
    }
  }
  return next
}

function cloneAccountingRows(rows: AccountingRow[]): AccountingRow[] {
  return rows.map((r) => ({
    ...r,
    matchedCols: [...r.matchedCols],
  }))
}

export function generateKmpMatchTrace(textStr: string, patternStr: string, variant: KmpVariant): KmpMatchStep[] {
  const text = Array.from(textStr)
  const pattern = Array.from(patternStr)
  const n = text.length
  const m = pattern.length
  if (n === 0 || m === 0) return []

  const nextTable =
    variant === 'bf' ? [] : variant === 'kmp' ? computeNextBasic(pattern) : computeNextImproved(pattern)

  const steps: KmpMatchStep[] = []
  let i = 0
  let j = 0
  let comparisons = 0
  let iterations = 0
  let reusedCount = 0

  const accountingRows: AccountingRow[] = [
    {
      rowIndex: 0,
      alignStart: 0,
      reusedLen: 0,
      matchedCols: [],
    },
  ]

  const makeInvariant = (curI: number, curJ: number) => {
    const curAlign = curI - curJ
    if (variant === 'bf') {
      return `当前对齐起点 i − j = ${curAlign}，文本指针 i = ${curI}，模式指针 j = ${curJ}。`
    }
    const curK = 2 * curI - curJ
    return `当前对齐起点 i − j = ${curAlign}，指针 i = ${curI}、j = ${curJ}，单调计数器 2i − j = ${curK}（上界 2n − 1 = ${2 * n - 1}）。`
  }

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
        ? `先把模式串的第一个字符对准主串下标 0。从左到右依次比较，若有一对字符不同，蛮力算法就把起点向右移一格，重新从模式串开头比起。`
        : `把模式串的开头对准主串下标 0。图里的 i 和 j 分别指向接下来要比较的两个字符。模式串有 ${m} 个字符，下方的 next 表已为每个位置算好失配后可以退到哪里。`,
    invariantText: makeInvariant(0, 0),
  })

  const maxSteps = Math.max(400, (n + 1) * (m + 2))

  while (j < m && i - j <= n - m && steps.length < maxSteps) {
    const iBefore = i
    const jBefore = j
    const prevAlign = iBefore - jBefore
    const kBefore = 2 * iBefore - jBefore
    iterations++

    if (variant === 'bf') {
      comparisons++
      if (text[i] === pattern[j]) {
        const currentRow = accountingRows[accountingRows.length - 1]
        currentRow.matchedCols.push(i)
        i++
        j++
        const kAfter = 2 * i - j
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
        })
      } else {
        const currentRow = accountingRows[accountingRows.length - 1]
        currentRow.failCol = iBefore
        currentRow.failReason = 'mismatch'
        const nextAlign = prevAlign + 1
        i = nextAlign
        j = 0
        if (i <= n - m) {
          accountingRows.push({
            rowIndex: accountingRows.length,
            alignStart: nextAlign,
            reusedLen: 0,
            matchedCols: [],
          })
        }
        const kAfter = 2 * i - j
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
        })
      }
    } else {
      // KMP or improved KMP
      if (j < 0) {
        // Wildcard sentinel match: no character comparison needed
        i++
        j++
        reusedCount = 0
        if (i - j <= n - m) {
          const lastRow = accountingRows[accountingRows.length - 1]
          if (!lastRow || lastRow.alignStart !== i - j || lastRow.failCol !== undefined) {
            accountingRows.push({
              rowIndex: accountingRows.length,
              alignStart: i - j,
              reusedLen: 0,
              matchedCols: [],
            })
          }
        }
        const kAfter = 2 * i - j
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
          caption: `j 已经退到 −1，说明这一次没有可以沿用的开头。这个标记不代表实际字符。把主串指针移到 ${i}，再从模式串下标 0 开始尝试。`,
          invariantText: makeInvariant(i, j),
        })
      } else {
        comparisons++
        if (text[i] === pattern[j]) {
          const currentRow = accountingRows[accountingRows.length - 1]
          currentRow.matchedCols.push(i)
          i++
          j++
          const kAfter = 2 * i - j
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
            caption: `主串下标 ${iBefore} 和模式串下标 ${jBefore} 都是“${text[iBefore]}”。这一对已经确认相同，匹配好的部分又长了一个字符。两个指针一起前进，来到 i = ${i}、j = ${j}。`,
            invariantText: makeInvariant(i, j),
          })
        } else {
          const currentRow = accountingRows[accountingRows.length - 1]
          currentRow.failCol = iBefore
          currentRow.failReason = 'mismatch'

          const nextJ = nextTable[j]
          const shiftDelta = j - nextJ
          const nextReused = Math.max(0, nextJ)
          j = nextJ
          reusedCount = nextReused
          const newAlign = i - j
          const kAfter = 2 * i - j

          if (j >= 0 && newAlign <= n - m) {
            accountingRows.push({
              rowIndex: accountingRows.length,
              alignStart: newAlign,
              reusedLen: nextReused,
              matchedCols: [],
            })
          }

          const shiftHint =
            nextJ < 0
              ? `next[${jBefore}] 是 −1，已经没有合适的前缀可以接着用。接下来让主串指针走到 ${iBefore + 1}，从模式串开头重新尝试`
              : nextJ === 0
                ? `next[${jBefore}] 是 0，模式串右移 ${shiftDelta} 格。主串指针仍停在 ${iBefore}，下一次用模式串的第一个字符来比较`
                : `刚才匹配的末尾 ${nextJ} 个字符恰好和模式串开头相同。把这两段对齐，相当于右移 ${shiftDelta} 格。主串指针留在 ${iBefore}，从模式串下标 ${nextJ} 接着比`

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
            caption: `主串的“${text[iBefore]}”与模式串的“${pattern[jBefore]}”不同。${shiftHint}。`,
            invariantText: makeInvariant(i, j),
          })
        }
      }
    }
  }

  const found = j === m
  const finalAlign = i - j
  const finalK = 2 * i - j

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
  })

  return steps
}

export function runAllKmpComparisons(textStr: string, patternStr: string): KmpSummaryItem[] {
  const variants: KmpVariant[] = ['bf', 'kmp', 'kmp-improved']
  return variants.map((variant) => {
    const tr = generateKmpMatchTrace(textStr, patternStr, variant)
    const last = tr[tr.length - 1]
    if (!last) {
      return { variant, comparisons: 0, iterations: 0, foundIndex: -1 }
    }
    return {
      variant,
      comparisons: last.comparisons,
      iterations: last.iterations,
      foundIndex: last.phase === 'found' ? last.align : -1,
    }
  })
}

export function generateBuildNextTrace(patternStr: string, improved: boolean): BuildNextStep[] {
  const pattern = Array.from(patternStr)
  const m = pattern.length
  if (m === 0) return []

  const basicRef = computeNextBasic(pattern)
  const next: (number | null)[] = new Array<number | null>(m).fill(null)
  next[0] = -1

  const steps: BuildNextStep[] = []
  let t = -1
  let j = 0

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
    caption: `先填第一格。下标 0 前面还没有匹配好的字符，所以把 next[0] 记作 −1。接下来向右逐格填写，看看每个位置之前能保留多长的一段开头。`,
    invariantText: `这里的 t 记录正在尝试的前缀长度。看它能否与刚处理完的片段末尾重合，再试着把这段重合延长一位。`,
  })

  while (j < m - 1) {
    if (!improved) {
      if (t < 0 || pattern[t] === pattern[j]) {
        const prevT = t
        const prevJ = j
        j++
        t++
        next[j] = t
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
              ? `上一步 t 已退到 −1，说明再也找不到可以延长的前缀了。下标 ${j} 前面这段字符，开头和结尾没有更短的非空部分相同，因此 next[${j}] 填 0。`
              : `下标 ${prevT} 和 ${prevJ} 处都是“${pattern[prevJ]}”。把这一个字符也接上，开头和结尾就有 ${t} 个字符相同，所以 next[${j}] 填 ${t}。`,
          invariantText: `取前 ${j} 个字符，分别读它的开头和结尾。两段相同的部分最长能取到 ${t} 个字符，整段本身不算。`,
        })
      } else {
        const prevT = t
        const nextT = next[t] ?? -1
        t = nextT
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
          caption: `下标 ${prevT} 的“${pattern[prevT]}”与下标 ${j} 的“${pattern[j]}”不同，原来的前缀无法延长。查已经填好的 next[${prevT}]，把 t 退到 ${nextT}，j 仍留在 ${j}。`,
          invariantText: `正在求解 next[${j + 1}]：回退至更短的真前缀长度 t = ${t} 继续试探。`,
        })
      }
    } else {
      if (t >= 0 && pattern[t] !== pattern[j]) {
        const prevT = t
        const nextT = next[t] ?? -1
        t = nextT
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
          caption: `下标 ${prevT} 的“${pattern[prevT]}”和下标 ${j} 的“${pattern[j]}”不同。这次没能把前缀延长，沿着 next[${prevT}] 退到 ${nextT}，下标 ${j} 仍等着处理。`,
          invariantText: `正在求解改进表 next[${j + 1}]：主比对失配，回退至 t = ${t}。`,
        })
      } else {
        const prevT = t
        const prevJ = j
        const candNextJ = prevJ + 1
        const candNextT = prevT + 1
        if (pattern[candNextT] !== pattern[candNextJ]) {
          j = candNextJ
          t = candNextT
          next[j] = t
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
                ? `当前没有可沿用的片段。下标 0 的“${pattern[0]}”和下标 ${j} 的“${pattern[j]}”不同，失配时从头再试还有机会。所以 next[${j}] 填 0。`
                : `下标 ${prevT} 和 ${prevJ} 的字符相同，可沿用的部分延长到 ${t} 个字符。再看下一位，“${pattern[candNextT]}”和“${pattern[j]}”不同，退到 ${t} 还有机会匹配，因此 next[${j}] 填 ${t}。`,
            invariantText: `下一次失配时，主串指针可以留在原地，只要把模式串的指针退到 ${t}。`,
          })
        } else {
          j = candNextJ
          t = candNextT
          const copiedVal = next[t] ?? -1
          next[j] = copiedVal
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
            caption: `基础表会让下标 ${j} 退到 ${candNextT}。这两个位置都是“${pattern[j]}”，同一个主串字符与前者失配，换到后者也一样。可以直接沿用 next[${candNextT}] 的值 ${copiedVal}。`,
            invariantText: `把 next[${j}] 从 ${basicRef[j]} 改为 ${copiedVal}，就能省去一次已经知道结果的比较。`,
          })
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
    codeLines: [improved ? 9 : 7],
    caption: improved
      ? `改进表已经填完，共 ${next.length} 项。对照两行，数值改变的地方表示还可以再跳一步，越过那些会拿相同字符重复比较的位置。`
      : `基础表的 ${next.length} 项已经填完。除开第一格的 −1，其余各格都写着失配时能保留的最长前缀长度。`,
    invariantText: `j 只向右走，t 每向右走一步都跟着 j 一起前进。它向左回退的总距离也就受到了限制，所以填完整张表只需 O(m) 时间。`,
  })

  return steps
}
