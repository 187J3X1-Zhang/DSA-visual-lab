export type ShellSeqId = 'ps' | 'shell' | 'pratt' | 'sedgewick'

export interface ShellSortStep {
  array: number[]
  ids: number[]
  d: number // current increment width
  passIndex: number // 0-based pass number
  sequence: number[] // descending increments used for this n
  phase: 'init' | 'pass-start' | 'insert' | 'pass-end' | 'done'
  activeCol?: number // 0..d-1
  insertedIndex?: number
  movedIndices?: number[]
  insertedValue?: number
  inversions: number
  comparisons: number
  moves: number
  satisfiedG: number[] // increments from previous passes verified to STILL hold (Theorem K!)
  codeLines: number[]
  caption: string
  invariantText: string
}

export const SHELLSORT_CODE = [
  'void Vector<T>::shellSort(Rank lo, Rank hi) {',
  '  for (Rank d : incrementSequence) { // 递减增量 d → 矩阵渐窄',
  '    for (Rank col=0; col<d; ++col) for (Rank j=lo+col+d; j<hi; j+=d) {',
  '      T x = _elem[j]; Rank i = j;',
  '      while ((lo + d <= i) && (x < _elem[i - d])) {',
  '        _elem[i] = _elem[i - d]; i -= d; // 列内后移',
  '      }',
  '      _elem[i] = x; // 插入正确位置',
  '    }',
  '  } // 定理 K：做完 d-排序后，此前所有的 g-有序性都会保持',
  '}',
]

export const SHELL_SEQ_META: Record<
  ShellSeqId,
  { name: string; formula: string; worst: string; avg: string; desc: string }
> = {
  ps: {
    name: 'PS / Hibbard 序列',
    formula: '2^k - 1 = \\{1, 3, 7, 15, 31, \\dots\\}',
    worst: 'O(n^{3/2})',
    avg: 'O(n^{5/4})',
    desc: '相邻项必然互素（h_{k+1} - 2h_k = 1），经典默认增量序列。',
  },
  shell: {
    name: 'Shell 原始序列',
    formula: '2^k = \\{1, 2, 4, 8, 16, \\dots\\}',
    worst: '\\Omega(n^2)',
    avg: 'O(n^{3/2})',
    desc: '各项均为偶数互不互素，在奇偶交错输入下会在 d=1 之前保留 Ω(n²) 逆序对。',
  },
  pratt: {
    name: 'Pratt 序列',
    formula: '2^p \\cdot 3^q = \\{1, 2, 3, 4, 6, 8, 9, 12, \\dots\\}',
    worst: 'O(n \\log^2 n)',
    avg: 'O(n \\log^2 n)',
    desc: '每次 d-排序前已具备 (2d, 3d)-有序，列内每个元素至多有 x(2,3)=1 个逆序对，每趟仅需 O(n)。',
  },
  sedgewick: {
    name: 'Sedgewick 序列',
    formula: '9\\cdot 4^k - 9\\cdot 2^k + 1 \\cup 4^k - 3\\cdot 2^k + 1',
    worst: 'O(n^{4/3})',
    avg: 'O(n^{7/6})',
    desc: '融合 PS 与 Pratt 优点，实际综合性能最优的经典增量序列。',
  },
}

export function getIncrementSequence(seqId: ShellSeqId, n: number): number[] {
  const res: number[] = []
  if (seqId === 'shell') {
    for (let d = 1; d < n; d *= 2) res.push(d)
  } else if (seqId === 'ps') {
    for (let k = 1; (1 << k) - 1 < n; k++) res.push((1 << k) - 1)
  } else if (seqId === 'pratt') {
    for (let p = 1; p < n; p *= 2) {
      for (let pq = p; pq < n; pq *= 3) {
        res.push(pq)
      }
    }
    res.sort((a, b) => a - b)
  } else {
    // Sedgewick: {1, 5, 19, 41, 109, 209, 505, ...}
    const vals = new Set<number>()
    for (let k = 0; k < 12; k++) {
      const a = 9 * Math.pow(4, k) - 9 * Math.pow(2, k) + 1
      if (a > 0 && a < n) vals.add(a)
      if (k >= 2) {
        const b = Math.pow(4, k) - 3 * Math.pow(2, k) + 1
        if (b > 0 && b < n) vals.add(b)
      }
    }
    res.push(...Array.from(vals).sort((a, b) => a - b))
  }
  if (res.length === 0) res.push(1)
  return res.reverse() // descending down to 1
}

export function countInversions(arr: number[]): number {
  let inv = 0
  for (let i = 0; i < arr.length; i++) {
    for (let j = i + 1; j < arr.length; j++) {
      if (arr[i] > arr[j]) inv++
    }
  }
  return inv
}

export function isGOrdered(arr: number[], g: number): boolean {
  for (let i = 0; i + g < arr.length; i++) {
    if (arr[i] > arr[i + g]) return false
  }
  return true
}

export function generateShellSortTrace(initial: number[], seqId: ShellSeqId): ShellSortStep[] {
  const n = initial.length
  if (n === 0) return []
  const arr = [...initial]
  const ids = initial.map((_, i) => i)
  const sequence = getIncrementSequence(seqId, n)
  const steps: ShellSortStep[] = []

  let comparisons = 0
  let moves = 0
  const completedPasses: number[] = []

  const getSatisfied = () => completedPasses.filter((g) => isGOrdered(arr, g))

  steps.push({
    array: [...arr],
    ids: [...ids],
    d: sequence[0],
    passIndex: 0,
    sequence,
    phase: 'init',
    inversions: countInversions(arr),
    comparisons: 0,
    moves: 0,
    satisfiedG: [],
    codeLines: [1, 2],
    caption: `这 ${n} 个数里，有 ${countInversions(arr)} 对是前面的值比后面的大，这样的一对叫作逆序对。接下来按 ${sequence.join('、')} 的顺序改变间隔，留意每一趟结束后还剩下多少逆序。`,
    invariantText:
      '基本做法：每一趟把数组按宽度 d 排成矩阵，对每一列单独做插入排序；间隔 d 逐步缩小到 1 时数组自然完全有序。',
  })

  sequence.forEach((d, passIndex) => {
    steps.push({
      array: [...arr],
      ids: [...ids],
      d,
      passIndex,
      sequence,
      phase: 'pass-start',
      inversions: countInversions(arr),
      comparisons,
      moves,
      satisfiedG: getSatisfied(),
      codeLines: [2],
      caption: `第 ${passIndex + 1} 趟排序开始：把数组排成宽度为 d = ${d} 的矩阵（共 ${d} 列，每列大约 ${Math.ceil(n / d)} 个元素），接下来逐列执行插入排序。`,
      invariantText:
        completedPasses.length > 0
          ? `数组目前已经同时满足 [${getSatisfied().join(', ')}]-有序；现在开始执行间距为 ${d} 的排序。`
          : `第一趟间距为 ${d}，先让元素以较大步长跨越移动，提前消除远距离的逆序对。`,
    })

    // Perform column-by-column insertion sort (logically identical to interleaved loop, clearer to watch column by column!)
    // Actually, let's record each insertion that actually moves an element (or every column completion) so the trace is concise and responsive!
    for (let col = 0; col < d; col++) {
      for (let j = col + d; j < n; j += d) {
        const x = arr[j],
          id = ids[j]
        let i = j
        const moved: number[] = []
        while (i >= d) {
          comparisons++
          if (x < arr[i - d]) {
            arr[i] = arr[i - d]
            ids[i] = ids[i - d]
            moved.push(i)
            moves++
            i -= d
          } else {
            break
          }
        }
        arr[i] = x
        ids[i] = id
        if (moved.length > 0) {
          moves++
          steps.push({
            array: [...arr],
            ids: [...ids],
            d,
            passIndex,
            sequence,
            phase: 'insert',
            activeCol: col,
            insertedIndex: i,
            movedIndices: moved,
            insertedValue: x,
            inversions: countInversions(arr),
            comparisons,
            moves,
            satisfiedG: getSatisfied(),
            codeLines: [4, 5, 6, 8],
            caption: `间距 d = ${d}、第 ${col} 列：将元素 ${x}（原位置 [${j}]）沿着当前列向上前移 ${moved.length} 步，插入到位置 [${i}]。这一步过后，全数组的逆序对数量降为 ${countInversions(arr)}。`,
            invariantText: `插入排序对近乎有序的数据非常高效：这个元素只需在列内比较并前移 ${moved.length} 步（每步在原数组中跨越 ${d} 格）。`,
          })
        }
      }
    }

    completedPasses.push(d)
    const sat = getSatisfied()
    steps.push({
      array: [...arr],
      ids: [...ids],
      d,
      passIndex,
      sequence,
      phase: 'pass-end',
      inversions: countInversions(arr),
      comparisons,
      moves,
      satisfiedG: sat,
      codeLines: [10],
      caption: `间距 d = ${d} 的这一趟排序结束，剩余逆序对为 ${countInversions(arr)} 个。可以观察到，序列现在同时保持了 [${sat.join(', ')}]-有序，之前各趟的整理成果没有被破坏。`,
      invariantText: `定理 K 验证通过：完成 ${d}-排序后，此前所有的 [${sat.join(', ')}]-有序性依然全部成立。`,
    })
  })

  steps.push({
    array: [...arr],
    ids: [...ids],
    d: 1,
    passIndex: sequence.length - 1,
    sequence,
    phase: 'done',
    inversions: 0,
    comparisons,
    moves,
    satisfiedG: getSatisfied(),
    codeLines: [11],
    caption: `所有趟次执行完毕，逆序对归零，数组已经完全升序排列。全过程共进行了 ${comparisons} 次比较和 ${moves} 次移动。`,
    invariantText: `排序完成。本次使用 ${SHELL_SEQ_META[seqId].name} 共耗时 ${comparisons} 次比较。`,
  })

  return steps
}

export function computeFrobeniusReachable(
  g: number,
  h: number,
  maxN = 45,
): {
  gcd: number
  frobenius: number | null
  reachable: boolean[]
} {
  const gcdFn = (a: number, b: number): number => (b === 0 ? a : gcdFn(b, a % b))
  const gcdVal = gcdFn(g, h)
  const reachable = new Array<boolean>(maxN + 1).fill(false)
  reachable[0] = true
  for (let i = 0; i <= maxN; i++) {
    if (!reachable[i]) continue
    if (i + g <= maxN) reachable[i + g] = true
    if (i + h <= maxN) reachable[i + h] = true
  }
  const frobenius = gcdVal === 1 ? g * h - g - h : null
  return { gcd: gcdVal, frobenius, reachable }
}
