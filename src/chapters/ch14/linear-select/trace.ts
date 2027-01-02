export interface BFPRTColumn {
  colIndex: number
  items: number[] // ordered ascending from top (idx 0) to bottom (idx len-1) once sorted
  medianIndex: number
  medianValue: number
  isMoMCol?: boolean
}

export interface LinearSelectStep {
  depth: number
  Q: number
  activeArray: number[]
  targetK: number // 0-indexed within activeArray
  globalK: number // original k
  phase: 'split' | 'sort-cols' | 'find-mom' | 'grid-proof' | 'partition' | 'base-case'
  columns: BFPRTColumn[]
  medians: number[]
  momValue?: number
  momColRank?: number // index in median-sorted columns
  L?: number[]
  E?: number[]
  G?: number[]
  chosenBranch?: 'L' | 'E' | 'G'
  guaranteedLECount?: number
  guaranteedGECount?: number
  result?: number
  codeLines: number[]
  caption: string
  invariantText: string
}

export const LINEAR_SELECT_CODE = [
  'T linearSelect(Vector<T> A, Rank n, Rank k) { // Q = 5',
  '  if (n <= Q) return trivialSelect(A, n, k); // 0. 递归基 O(1)',
  '  divide A into ceil(n/Q) groups of size Q;  // 1. 分组 O(n)',
  '  sort each group & collect medians into X;  // 2-3. 组内排序 O(Qn)',
  '  T M = linearSelect(X, |X|, (|X|-1)/2);         // 4. 递归求中位数的中位数 T(n/Q)',
  '  partition A into L (<M), E (==M), G (>M);  // 5. 三路划分 O(n)',
  '  if (k < |L|)       return linearSelect(L, |L|, k);',
  '  if (k < |L| + |E|) return M;',
  '  return linearSelect(G, |G|, k - |L| - |E|); // 6. 按实际分组计算剩余规模',
  '}',
]

function exactSelect(arr: number[], k: number, Q: number): number {
  if (arr.length <= Q) return [...arr].sort((a, b) => a - b)[k]
  const mids: number[] = []
  for (let i = 0; i < arr.length; i += Q) {
    const group = arr.slice(i, i + Q).sort((a, b) => a - b)
    mids.push(group[Math.floor((group.length - 1) / 2)])
  }
  const p = exactSelect(mids, Math.floor((mids.length - 1) / 2), Q)
  const left = arr.filter((x) => x < p),
    right = arr.filter((x) => x > p)
  if (k < left.length) return exactSelect(left, k, Q)
  const start = arr.length - right.length
  return k >= start ? exactSelect(right, k - start, Q) : p
}

export function generateLinearSelectTrace(initial: number[], k: number, Q = 5): LinearSelectStep[] {
  if (![3, 5, 7].includes(Q)) throw Error('组长应为 3、5 或 7')
  if (initial.length === 0) return []
  const globalK = Math.max(0, Math.min(initial.length - 1, k))
  const steps: LinearSelectStep[] = []

  let active = [...initial]
  let curK = globalK
  let depth = 0

  while (active.length > 0) {
    const n = active.length

    // Step 0: Base case
    if (n <= Q) {
      const sorted = [...active].sort((a, b) => a - b)
      const ans = sorted[curK]
      steps.push({
        depth,
        Q,
        activeArray: sorted,
        targetK: curK,
        globalK,
        phase: 'base-case',
        columns: [
          {
            colIndex: 0,
            items: sorted,
            medianIndex: curK,
            medianValue: ans,
          },
        ],
        medians: [ans],
        result: ans,
        codeLines: [2],
        caption: `第 ${depth + 1} 层递归：剩余待查找的元素只有 ${n} 个，不超过分组宽度 Q = ${Q}。此时直接对这几个数排序，取出下标 ${curK} 对应的元素 ${ans} 即可结束。`,
        invariantText: `触发递归基（规模常数 O(1)），返回最终结果 ${ans}。`,
      })
      break
    }

    // Step 1: Split into groups of size Q
    const rawCols: BFPRTColumn[] = []
    for (let start = 0; start < n; start += Q) {
      const chunk = active.slice(start, start + Q)
      const medIdx = Math.floor((chunk.length - 1) / 2)
      rawCols.push({
        colIndex: rawCols.length,
        items: chunk,
        medianIndex: medIdx,
        medianValue: chunk[medIdx],
      })
    }

    steps.push({
      depth,
      Q,
      activeArray: [...active],
      targetK: curK,
      globalK,
      phase: 'split',
      columns: rawCols,
      medians: [],
      codeLines: [3],
      caption: `这一轮有 ${n} 个数，要找的是它们排好序后下标 ${curK} 的值。先把这些数分成 ${rawCols.length} 列，每列最多 ${Q} 个。接下来每一列都要选出一个代表。`,
      invariantText: `分组只需扫描一遍数组，耗时 O(n)，每组大小固定为常数 Q = ${Q}。`,
    })

    // Step 2: Sort each group vertically and extract local medians
    const sortedCols: BFPRTColumn[] = rawCols.map((col) => {
      const items = [...col.items].sort((a, b) => a - b)
      const medianIndex = Math.floor((items.length - 1) / 2)
      return {
        colIndex: col.colIndex,
        items,
        medianIndex,
        medianValue: items[medianIndex],
      }
    })
    const medians = sortedCols.map((c) => c.medianValue)

    steps.push({
      depth,
      Q,
      activeArray: [...active],
      targetK: curK,
      globalK,
      phase: 'sort-cols',
      columns: sortedCols,
      medians,
      codeLines: [4],
      caption: `每一列分别从小到大排好，取中间的数作为代表。若最后一列有偶数个数，就取中间偏上的那个。把代表依次写在一起，得到 [${medians.join('，')}]。`,
      invariantText: `每一列只有 Q = ${Q} 个数，单独排序的开销是常数，所有列合起来只需线性时间 O(n)。`,
    })

    // Step 3: Recursively find Median of Medians M
    const momRank = Math.floor((medians.length - 1) / 2)
    const momValue = exactSelect(medians, momRank, Q)

    // Mark which column is the MoM column
    const momMarkedCols = sortedCols.map((c) => ({ ...c }))
    const firstMomCol = [...momMarkedCols].sort((a, b) => a.medianValue - b.medianValue)[momRank]
    if (firstMomCol) firstMomCol.isMoMCol = true

    steps.push({
      depth,
      Q,
      activeArray: [...active],
      targetK: curK,
      globalK,
      phase: 'find-mom',
      columns: momMarkedCols,
      medians,
      momValue,
      codeLines: [5],
      caption: `现在只看这 ${medians.length} 个代表。用同样的选取方法找出它们的中位数 ${momValue}，把它记作 M。接下来用 M 和每一列的代表比较，就能判断一部分元素落在哪一侧。`,
      invariantText: `这次递归的问题规模为 ⌈${n}/${Q}⌉（共 ${medians.length} 个元素），对应复杂度递推式中的 T(n/${Q})。`,
    })

    // Step 4: Reorder columns by their local median to visualize the Slide 52 2D Quadrant Proof!
    const orderedCols = [...momMarkedCols].sort((a, b) => a.medianValue - b.medianValue)
    const momColRank = orderedCols.findIndex((c) => c.isMoMCol)

    // Count guaranteed <= M (cols <= momColRank, rows <= medianIndex) and guaranteed >= M (cols >= momColRank, rows >= medianIndex)
    let guaranteedLE = 0
    let guaranteedGE = 0
    orderedCols.forEach((col, cIdx) => {
      col.items.forEach((_, rIdx) => {
        if (cIdx <= momColRank && rIdx <= col.medianIndex) guaranteedLE++
        if (cIdx >= momColRank && rIdx >= col.medianIndex) guaranteedGE++
      })
    })

    steps.push({
      depth,
      Q,
      activeArray: [...active],
      targetK: curK,
      globalK,
      phase: 'grid-proof',
      columns: orderedCols,
      medians: orderedCols.map((c) => c.medianValue),
      momValue,
      momColRank,
      guaranteedLECount: guaranteedLE,
      guaranteedGECount: guaranteedGE,
      codeLines: [5],
      caption: `图里把各列按代表的大小排在一起，方便计数。左上方可以确认至少 ${guaranteedLE} 个数不大于 ${momValue}，右下方至少 ${guaranteedGE} 个数不小于它。尾列只按实际存在的格子计算。`,
      invariantText: `按各组实际长度计算，下一轮至多保留 ${n - Math.min(guaranteedLE, guaranteedGE)} 个元素。`,
    })

    // Step 5: 3-way partition into L, E, G
    const L: number[] = []
    const E: number[] = []
    const G: number[] = []
    for (const x of active) {
      if (x < momValue) L.push(x)
      else if (x === momValue) E.push(x)
      else G.push(x)
    }

    let chosenBranch: 'L' | 'E' | 'G'
    let nextActive: number[] = []
    let nextK = curK
    let branchCaption = ''
    let branchLine = 7

    if (curK < L.length) {
      chosenBranch = 'L'
      nextActive = L
      nextK = curK
      branchLine = 7
      branchCaption = `因为目标位置 k = ${curK} 小于左侧长度 ${L.length}，所以答案一定在 L 中。我们可以舍弃 E 与 G 中的 ${E.length + G.length} 个元素，只在 L（${L.length} 个元素）里继续查找第 ${nextK} 号元素。`
    } else if (curK < L.length + E.length) {
      chosenBranch = 'E'
      branchLine = 8
      branchCaption = `目标位置 k = ${curK} 正好落在与 M 相等的中间段 E 内，因此不需要继续递归，直接返回 M = ${momValue}。`
    } else {
      chosenBranch = 'G'
      nextActive = G
      nextK = curK - L.length - E.length
      branchLine = 9
      branchCaption = `因为目标位置 k = ${curK} 大于等于 L 与 E 的总长度（${L.length + E.length}），所以答案一定在 G 中。舍弃 L 与 E 后，在 G（${G.length} 个元素）里查找局部第 ${nextK} 号元素。`
    }

    steps.push({
      depth,
      Q,
      activeArray: [...active],
      targetK: curK,
      globalK,
      phase: 'partition',
      columns: orderedCols,
      medians: orderedCols.map((c) => c.medianValue),
      momValue,
      momColRank,
      L,
      E,
      G,
      chosenBranch,
      guaranteedLECount: guaranteedLE,
      guaranteedGECount: guaranteedGE,
      result: chosenBranch === 'E' ? momValue : undefined,
      codeLines: [6, branchLine],
      caption: `以 M = ${momValue} 为界扫描一遍数组，分成小于（L，${L.length} 个）、等于（E，${E.length} 个）、大于（G，${G.length} 个）三段。${branchCaption}`,
      invariantText:
        chosenBranch === 'E'
          ? `查找结束：全局第 ${globalK} 号元素是 ${momValue}。`
          : `问题规模确定性地从 ${n} 收缩到 ${nextActive.length}（本轮上界为 ${n - Math.min(guaranteedLE, guaranteedGE)}）。`,
    })

    if (chosenBranch === 'E') break
    active = nextActive
    curK = nextK
    depth++
  }

  return steps
}
