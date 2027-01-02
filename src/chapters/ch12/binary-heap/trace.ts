export type BinaryHeapMode = 'insert' | 'delMax' | 'heapify-compare' | 'heapSort'
export type HeapifyStrategy = 'floyd' | 'naive'

export interface HeapArrow {
  from: number
  to: number
  label?: string
  tone: 'amber' | 'teal' | 'rose' | 'blue'
}

export interface BinaryHeapStep {
  array: number[]
  /** Number of elements currently inside the active heap prefix [0, heapSize) */
  heapSize: number
  /** Index currently holding the temporary hole during hole-shifting, or null */
  holeIndex: number | null
  /** Backed-up element waiting to be placed into the hole, or null */
  backupValue: number | null
  /** Active index for formula inspection (PARENT / LC / RC) */
  focusIndex: number | null
  /** Indices currently being compared */
  comparingIndices: number[]
  /** Indices already verified to satisfy heap order (e.g., settled subheaps in Floyd) */
  heapReadyIndices: number[]
  /** Indices in the final sorted suffix [heapSize, n) during heapSort */
  sortedIndices: number[]
  /** Extracted max element badge during delMax */
  extractedMax: number | null
  /** Directed arrows rendered on the binary tree */
  arrows: HeapArrow[]
  /** Arc arrow rendered above the contiguous array */
  arrayMove: { from: number; to: number } | null
  comparisons: number
  moves: number
  phaseLabel: string
  invariantText: string
  caption: string
  codeLines: number[]
}

export interface HeapifyStats {
  comparisons: number
  moves: number
  finalArray: number[]
}

export const SIFT_UP_CODE: string[] = [
  'template <typename T> void ComplHeap<T>::insert(T e) {',
  '  Vector<T>::insert(e);              // 新元素先接至向量末尾',
  '  siftUp(_elem, _size - 1);          // 从末位出发逐层上滤',
  '}',
  'template <typename T> void siftUp(T* A, Rank i) {',
  '  T e = A[i];                        // 备份待上滤元素，腾出空位',
  '  for (Rank j; (0 < i) && (A[j = PARENT(i)] < e); A[i] = A[j], i = j);',
  '  A[i] = e;                          // 上滤者最终落位',
  '}',
]

export const DEL_MAX_CODE: string[] = [
  'template <typename T> T ComplHeap<T>::delMax() {',
  '  swap(_elem[0], _elem[--_size]);    // 堆顶与末元素对换，缩小堆规模',
  '  siftDown(_elem, _size, 0);         // 新堆顶逐层下滤',
  '  return _elem[_size];               // 返回原堆顶最大元',
  '}',
  'template <typename T> void siftDown(T* A, const Rank n, Rank i) {',
  '  T e = A[i];                        // 备份待下滤元素，腾出空位',
  '  for (Rank j; (LC(i) < n) && (e < A[j = Larger(A, n, i)]); A[i] = A[j], i = j);',
  '  A[i] = e;                          // 下滤者最终落位',
  '}',
]

export const FLOYD_HEAPIFY_CODE: string[] = [
  'template <typename T> void heapify(T* A, const Rank n) {',
  '  // 按层次遍历逆序，从最后一个内部节点开始向前处理',
  '  for (Rank i = n / 2 - 1; i >= 0; i--)',
  '    siftDown(A, n, i);               // 合并左右子堆，总计 O(n)',
  '}',
]

export const NAIVE_HEAPIFY_CODE: string[] = [
  'template <typename T> void heapifyNaive(T* A, const Rank n) {',
  '  // 按层次遍历正序，逐个将元素插入已有堆前缀',
  '  for (Rank i = 1; i < n; i++)',
  '    siftUp(A, i);                    // 逐个上滤，最坏 O(n log n)',
  '}',
]

export const HEAPSORT_CODE: string[] = [
  'template <typename T> void Vector<T>::heapSort(Rank lo, Rank hi) {',
  '  T* A = _elem + lo; Rank n = hi - lo;',
  '  heapify(A, n);                     // Floyd 建堆，耗时 O(n)',
  '  while (1 < n) {',
  '    n--; swap(A[0], A[n]);           // 堆顶最大元归入有序后缀',
  '    siftDown(A, n, 0);               // 剩余堆前缀重新下滤恢复堆序',
  '  }',
  '}',
]

export const PARENT = (i: number): number => Math.floor((i - 1) / 2)
export const LC = (i: number): number => 2 * i + 1
export const RC = (i: number): number => 2 * i + 2

export const DEFAULT_INSERT_HEAP = [88, 73, 69, 59, 67, 47, 37, 55, 40, 31]
export const DEFAULT_DELMAX_HEAP = [95, 88, 69, 73, 67, 47, 37, 55, 40, 31, 22]

export const HEAPIFY_PRESETS = [
  {
    id: 'slide',
    label: '经典示例（9 元素）',
    values: [3, 1, 6, 2, 9, 7, 4, 8, 5],
  },
  {
    id: 'worst-asc',
    label: '最坏升序（15 元素满树）',
    values: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15],
  },
  {
    id: 'mixed',
    label: '一般乱序（11 元素）',
    values: [14, 5, 19, 3, 27, 11, 8, 22, 6, 17, 12],
  },
]

function rangeIndices(start: number, endExclusive: number): number[] {
  const out: number[] = []
  for (let idx = start; idx < endExclusive; idx++) out.push(idx)
  return out
}

/**
 * Generates step-by-step trace for insert(e) using hole-shifting siftUp.
 */
export function generateInsertTrace(initialHeap: number[], insertValue: number): BinaryHeapStep[] {
  const steps: BinaryHeapStep[] = []
  const arr = [...initialHeap]
  const nBefore = arr.length

  steps.push({
    array: [...arr],
    heapSize: nBefore,
    holeIndex: null,
    backupValue: null,
    focusIndex: 0,
    comparingIndices: [],
    heapReadyIndices: rangeIndices(0, nBefore),
    sortedIndices: [],
    extractedMax: null,
    arrows: [],
    arrayMove: null,
    comparisons: 0,
    moves: 0,
    phaseLabel: '准备插入',
    invariantText: `当前堆共 ${nBefore} 个元素，处处满足父节点不小于子节点`,
    caption: `要把 ${insertValue} 放入大顶堆。先在数组末尾给它留一个位置，树的各层就仍然从左到右排满。接下来只需沿着它到根的路径，检查有没有孩子比父节点大的情形。`,
    codeLines: [1],
  })

  arr.push(insertValue)
  const n = arr.length
  let i = n - 1
  let comparisons = 0
  let moves = 0

  steps.push({
    array: [...arr],
    heapSize: n,
    holeIndex: null,
    backupValue: null,
    focusIndex: i,
    comparingIndices: [i],
    heapReadyIndices: rangeIndices(0, n - 1),
    sortedIndices: [],
    extractedMax: null,
    arrows: [],
    arrayMove: null,
    comparisons,
    moves,
    phaseLabel: '末尾接入',
    invariantText: `新元素接入下标 ${i}，结构性保持完整，但节点 ${i} 与父节点 ${PARENT(i)} 之间可能违背堆序`,
    caption: `先将 ${insertValue} 追加到向量末尾下标 ${i}，这样整棵树依然保持完全二叉树结构。随后从下标 ${i} 开始执行上滤。`,
    codeLines: [2, 3],
  })

  const e = arr[i]
  moves += 1
  steps.push({
    array: [...arr],
    heapSize: n,
    holeIndex: i,
    backupValue: e,
    focusIndex: i,
    comparingIndices: [],
    heapReadyIndices: rangeIndices(0, n - 1),
    sortedIndices: [],
    extractedMax: null,
    arrows: [],
    arrayMove: null,
    comparisons,
    moves,
    phaseLabel: '备份腾位',
    invariantText: `待上滤元素 e = ${e} 暂存到局部变量，下标 ${i} 形成空位，避免反复三步交换`,
    caption: `为了减少数据搬移，先把待上滤的 ${e} 备份到临时变量 e 中，在下标 ${i} 处腾出一个空位。接下来每一层只需 1 次比较与 1 次单向移动。`,
    codeLines: [5, 6],
  })

  while (i > 0) {
    const j = PARENT(i)
    comparisons += 1
    if (arr[j] < e) {
      steps.push({
        array: [...arr],
        heapSize: n,
        holeIndex: i,
        backupValue: e,
        focusIndex: i,
        comparingIndices: [j],
        heapReadyIndices: [],
        sortedIndices: [],
        extractedMax: null,
        arrows: [{ from: j, to: i, label: `${arr[j]} 下移`, tone: 'amber' }],
        arrayMove: { from: j, to: i },
        comparisons,
        moves,
        phaseLabel: '比较父节点',
        invariantText: `父节点索引 PARENT(${i}) = ${j}，比较 A[${j}] = ${arr[j]} 与 e = ${e}`,
        caption: `检查空位 ${i} 的父节点 A[${j}] = ${arr[j]}。由于 ${arr[j]} < ${e}，父节点需要顺势下移填补空位 ${i}，空位则上升到位置 ${j}。`,
        codeLines: [7],
      })

      arr[i] = arr[j]
      moves += 1
      i = j

      steps.push({
        array: [...arr],
        heapSize: n,
        holeIndex: i,
        backupValue: e,
        focusIndex: i,
        comparingIndices: [],
        heapReadyIndices: [],
        sortedIndices: [],
        extractedMax: null,
        arrows: [],
        arrayMove: null,
        comparisons,
        moves,
        phaseLabel: '空位上移',
        invariantText: `原父节点已下沉就位，空位升至下标 ${i}，继续向上考察`,
        caption: `父节点下移完成后，空位已经上升至下标 ${i}。目前累计比较 ${comparisons} 次、移动 ${moves} 次。`,
        codeLines: [7],
      })
    } else {
      steps.push({
        array: [...arr],
        heapSize: n,
        holeIndex: i,
        backupValue: e,
        focusIndex: i,
        comparingIndices: [j],
        heapReadyIndices: [],
        sortedIndices: [],
        extractedMax: null,
        arrows: [],
        arrayMove: null,
        comparisons,
        moves,
        phaseLabel: '满足堆序',
        invariantText: `父节点 A[${j}] = ${arr[j]} >= e = ${e}，上滤循环终止`,
        caption: `比较空位 ${i} 的父节点 A[${j}] = ${arr[j]} 与待落位元素 ${e}。因为 ${arr[j]} >= ${e}，堆序性已满足，无需继续上移。`,
        codeLines: [7],
      })
      break
    }
  }

  arr[i] = e
  moves += 1
  steps.push({
    array: [...arr],
    heapSize: n,
    holeIndex: null,
    backupValue: null,
    focusIndex: i,
    comparingIndices: [i],
    heapReadyIndices: rangeIndices(0, n),
    sortedIndices: [],
    extractedMax: null,
    arrows: [],
    arrayMove: null,
    comparisons,
    moves,
    phaseLabel: '落位完成',
    invariantText: `将 e = ${e} 写入最终空位 A[${i}]，整棵完全二叉树恢复全局堆序`,
    caption: `把备份的元素 ${e} 放入最终空位 A[${i}]，插入操作完成。全程仅沿一条到根路径移动，共比较 ${comparisons} 次、赋值移动 ${moves} 次。`,
    codeLines: [8],
  })

  return steps
}

/**
 * Helper to record hole-shifting siftDown steps on arr[0..heapSize) starting at startIdx.
 */
function appendSiftDownSteps(
  steps: BinaryHeapStep[],
  arr: number[],
  heapSize: number,
  startIdx: number,
  counters: { comparisons: number; moves: number },
  options: {
    heapReadyIndices: number[]
    sortedIndices: number[]
    extractedMax: number | null
    codeLinesBackup: number[]
    codeLinesLoop: number[]
    codeLinesPlace: number[]
    contextPrefix: string
  },
) {
  let i = startIdx
  const e = arr[i]
  counters.moves += 1

  steps.push({
    array: [...arr],
    heapSize,
    holeIndex: i,
    backupValue: e,
    focusIndex: i,
    comparingIndices: [],
    heapReadyIndices: [...options.heapReadyIndices],
    sortedIndices: [...options.sortedIndices],
    extractedMax: options.extractedMax,
    arrows: [],
    arrayMove: null,
    comparisons: counters.comparisons,
    moves: counters.moves,
    phaseLabel: '下滤备份',
    invariantText: `${options.contextPrefix}从下标 ${i} 开始下滤，先备份 e = ${e}`,
    caption: `${options.contextPrefix}先把下标 ${i} 处的元素 ${e} 备份到临时变量 e，在位置 ${i} 留出空位，准备与较大的孩子逐层比较。`,
    codeLines: options.codeLinesBackup,
  })

  while (LC(i) < heapSize) {
    const left = LC(i)
    const right = RC(i)
    let larger = left
    const comparedChildren: number[] = [left]

    if (right < heapSize) {
      counters.comparisons += 1
      comparedChildren.push(right)
      if (arr[left] < arr[right]) {
        larger = right
      }
    }

    counters.comparisons += 1
    if (e < arr[larger]) {
      const childDesc =
        right < heapSize
          ? `左右孩子为 A[${left}]=${arr[left]} 与 A[${right}]=${arr[right]}，较大者是 A[${larger}]=${arr[larger]}`
          : `仅有左孩子 A[${left}]=${arr[left]}`

      steps.push({
        array: [...arr],
        heapSize,
        holeIndex: i,
        backupValue: e,
        focusIndex: i,
        comparingIndices: comparedChildren,
        heapReadyIndices: [...options.heapReadyIndices],
        sortedIndices: [...options.sortedIndices],
        extractedMax: options.extractedMax,
        arrows: [{ from: larger, to: i, label: `${arr[larger]} 上移`, tone: 'teal' }],
        arrayMove: { from: larger, to: i },
        comparisons: counters.comparisons,
        moves: counters.moves,
        phaseLabel: '选大孩子上移',
        invariantText: `${childDesc}；因 e = ${e} < ${arr[larger]}，较大孩子上移填补空位`,
        caption: `空位 ${i} 的${childDesc}。由于待下滤的 ${e} 小于 ${arr[larger]}，让 ${arr[larger]} 上移至位置 ${i}，空位则下沉到 ${larger}。`,
        codeLines: options.codeLinesLoop,
      })

      arr[i] = arr[larger]
      counters.moves += 1
      i = larger
    } else {
      const childDesc =
        right < heapSize
          ? `较大孩子 A[${larger}]=${arr[larger]}（另一孩子 ${larger === left ? arr[right] : arr[left]}）`
          : `唯一左孩子 A[${left}]=${arr[left]}`

      steps.push({
        array: [...arr],
        heapSize,
        holeIndex: i,
        backupValue: e,
        focusIndex: i,
        comparingIndices: comparedChildren,
        heapReadyIndices: [...options.heapReadyIndices],
        sortedIndices: [...options.sortedIndices],
        extractedMax: options.extractedMax,
        arrows: [],
        arrayMove: null,
        comparisons: counters.comparisons,
        moves: counters.moves,
        phaseLabel: '下滤终止',
        invariantText: `e = ${e} >= ${childDesc}，当前空位已满足局部堆序`,
        caption: `空位 ${i} 的${childDesc}不超过 ${e}，说明把 ${e} 放在这里已经不小于所有后代，下滤可以提前结束。`,
        codeLines: options.codeLinesLoop,
      })
      break
    }
  }

  arr[i] = e
  counters.moves += 1
  steps.push({
    array: [...arr],
    heapSize,
    holeIndex: null,
    backupValue: null,
    focusIndex: i,
    comparingIndices: [i],
    heapReadyIndices: [...options.heapReadyIndices, startIdx],
    sortedIndices: [...options.sortedIndices],
    extractedMax: options.extractedMax,
    arrows: [],
    arrayMove: null,
    comparisons: counters.comparisons,
    moves: counters.moves,
    phaseLabel: '下滤落位',
    invariantText: `将 e = ${e} 填入下标 ${i}，以 ${startIdx} 为根的子树恢复堆序`,
    caption: `把备份的 ${e} 放回空位 A[${i}]，本轮下滤结束。目前累计比较 ${counters.comparisons} 次、移动 ${counters.moves} 次。`,
    codeLines: options.codeLinesPlace,
  })
}

/**
 * Generates step-by-step trace for delMax() using swap-with-last + siftDown.
 */
export function generateDelMaxTrace(initialHeap: number[]): BinaryHeapStep[] {
  const steps: BinaryHeapStep[] = []
  const arr = [...initialHeap]
  const n = arr.length
  if (n === 0) return steps

  steps.push({
    array: [...arr],
    heapSize: n,
    holeIndex: null,
    backupValue: null,
    focusIndex: 0,
    comparingIndices: [0, n - 1],
    heapReadyIndices: rangeIndices(0, n),
    sortedIndices: [],
    extractedMax: null,
    arrows: [{ from: n - 1, to: 0, label: '末元素补位', tone: 'rose' }],
    arrayMove: { from: n - 1, to: 0 },
    comparisons: 0,
    moves: 0,
    phaseLabel: '定位堆顶与末位',
    invariantText: `全局最大元位于堆顶 A[0] = ${arr[0]}，末节点为 A[${n - 1}] = ${arr[n - 1]}`,
    caption: `最大元素一定在堆顶 A[0] = ${arr[0]}。若直接删去堆顶会破坏树形，因此采取“割肉补疮”的办法：先将堆顶与末节点 A[${n - 1}] = ${arr[n - 1]} 互换。`,
    codeLines: [1, 2],
  })

  const maxVal = arr[0]
  const lastVal = arr[n - 1]
  arr[0] = lastVal
  arr[n - 1] = maxVal
  const newSize = n - 1
  const counters = { comparisons: 0, moves: 2 }

  steps.push({
    array: [...arr],
    heapSize: newSize,
    holeIndex: null,
    backupValue: null,
    focusIndex: 0,
    comparingIndices: [0],
    heapReadyIndices: rangeIndices(1, newSize),
    sortedIndices: [newSize],
    extractedMax: maxVal,
    arrows: [],
    arrayMove: null,
    comparisons: counters.comparisons,
    moves: counters.moves,
    phaseLabel: '摘除并缩容',
    invariantText: `原堆顶 ${maxVal} 已摘除，堆规模缩为 ${newSize}；仅新堆顶 A[0] = ${lastVal} 可能违背堆序`,
    caption: `互换后堆规模减 1 变为 ${newSize}，原最大元 ${maxVal} 已移出堆外。此时左右子堆各自依然有序，只需从新堆顶 A[0] = ${lastVal} 出发做一次下滤。`,
    codeLines: [2, 3],
  })

  if (newSize > 1) {
    appendSiftDownSteps(steps, arr, newSize, 0, counters, {
      heapReadyIndices: rangeIndices(1, newSize),
      sortedIndices: [newSize],
      extractedMax: maxVal,
      codeLinesBackup: [6, 7],
      codeLinesLoop: [8],
      codeLinesPlace: [9],
      contextPrefix: '堆顶下滤：',
    })
  }

  steps.push({
    array: [...arr],
    heapSize: newSize,
    holeIndex: null,
    backupValue: null,
    focusIndex: 0,
    comparingIndices: [],
    heapReadyIndices: rangeIndices(0, newSize),
    sortedIndices: [newSize],
    extractedMax: maxVal,
    arrows: [],
    arrayMove: null,
    comparisons: counters.comparisons,
    moves: counters.moves,
    phaseLabel: '删除完成',
    invariantText: `返回最大元 ${maxVal}，新堆顶为 A[0] = ${arr[0]}，堆序性全面恢复`,
    caption: `delMax() 执行完毕，返回最大元 ${maxVal}。每下滤一层最多比较 2 次、移动 1 次，全程共比较 ${counters.comparisons} 次、移动 ${counters.moves} 次。`,
    codeLines: [4],
  })

  return steps
}

/**
 * Computes exact comparison and move statistics for both Floyd and Naive heapify on identical input.
 */
export function computeHeapifyStats(input: number[]): { floyd: HeapifyStats; naive: HeapifyStats } {
  // Floyd bottom-up siftDown
  const fArr = [...input]
  const n = fArr.length
  let fComp = 0
  let fMove = 0
  for (let start = Math.floor(n / 2) - 1; start >= 0; start--) {
    let i = start
    const e = fArr[i]
    let moved = false
    while (LC(i) < n) {
      const left = LC(i)
      const right = RC(i)
      let larger = left
      if (right < n) {
        fComp += 1
        if (fArr[left] < fArr[right]) larger = right
      }
      fComp += 1
      if (e < fArr[larger]) {
        if (!moved) {
          fMove += 1
          moved = true
        }
        fArr[i] = fArr[larger]
        fMove += 1
        i = larger
      } else {
        break
      }
    }
    if (moved) {
      fArr[i] = e
      fMove += 1
    }
  }

  // Naive top-down siftUp
  const nArr = [...input]
  let nComp = 0
  let nMove = 0
  for (let start = 1; start < n; start++) {
    let i = start
    const e = nArr[i]
    let moved = false
    while (i > 0) {
      const j = PARENT(i)
      nComp += 1
      if (nArr[j] < e) {
        if (!moved) {
          nMove += 1
          moved = true
        }
        nArr[i] = nArr[j]
        nMove += 1
        i = j
      } else {
        break
      }
    }
    if (moved) {
      nArr[i] = e
      nMove += 1
    }
  }

  return {
    floyd: { comparisons: fComp, moves: fMove, finalArray: fArr },
    naive: { comparisons: nComp, moves: nMove, finalArray: nArr },
  }
}

/**
 * Generates step-by-step trace for either Floyd (bottom-up) or Naive (top-down) heapify.
 */
export function generateHeapifyTrace(input: number[], strategy: HeapifyStrategy): BinaryHeapStep[] {
  const steps: BinaryHeapStep[] = []
  const arr = [...input]
  const n = arr.length
  if (n === 0) return steps

  if (strategy === 'floyd') {
    const lastInternal = Math.floor(n / 2) - 1
    const ready = rangeIndices(lastInternal + 1, n)
    let comparisons = 0
    let moves = 0

    steps.push({
      array: [...arr],
      heapSize: n,
      holeIndex: null,
      backupValue: null,
      focusIndex: lastInternal >= 0 ? lastInternal : 0,
      comparingIndices: [],
      heapReadyIndices: [...ready],
      sortedIndices: [],
      extractedMax: null,
      arrows: [],
      arrayMove: null,
      comparisons: 0,
      moves: 0,
      phaseLabel: '叶子天然成堆',
      invariantText: `下标 ${lastInternal + 1}..${n - 1} 共 ${n - (lastInternal + 1)} 个叶节点本身已是合法单节点堆，无需任何操作`,
      caption: `数组末尾的 ${n - (lastInternal + 1)} 个位置都是叶子，每个叶子单独看就已经是堆。先从下标 ${lastInternal} 开始，这是最后一个有孩子的节点。把它向下调整好，再依次处理前面的节点。`,
      codeLines: [1, 2, 3],
    })

    for (let start = lastInternal; start >= 0; start--) {
      let i = start
      const e = arr[i]
      let moved = false

      steps.push({
        array: [...arr],
        heapSize: n,
        holeIndex: i,
        backupValue: e,
        focusIndex: i,
        comparingIndices: [i],
        heapReadyIndices: [...ready],
        sortedIndices: [],
        extractedMax: null,
        arrows: [],
        arrayMove: null,
        comparisons,
        moves,
        phaseLabel: `下滤内部节点 i=${start}`,
        invariantText: `节点 ${start} 的左右子树均已成堆，只需对 A[${start}] = ${e} 执行下滤即可合并为一整棵子堆`,
        caption: `处理内部节点 i = ${start}（值为 ${e}）。此时它的左右子树都已经满足堆序，对其执行下滤即可把两个小堆合并成一个更大的堆。`,
        codeLines: [3, 4],
      })

      while (LC(i) < n) {
        const left = LC(i)
        const right = RC(i)
        let larger = left
        const compared: number[] = [left]
        if (right < n) {
          comparisons += 1
          compared.push(right)
          if (arr[left] < arr[right]) larger = right
        }
        comparisons += 1
        if (e < arr[larger]) {
          if (!moved) {
            moves += 1
            moved = true
          }
          steps.push({
            array: [...arr],
            heapSize: n,
            holeIndex: i,
            backupValue: e,
            focusIndex: i,
            comparingIndices: compared,
            heapReadyIndices: [...ready],
            sortedIndices: [],
            extractedMax: null,
            arrows: [{ from: larger, to: i, label: `${arr[larger]} 上移`, tone: 'teal' }],
            arrayMove: { from: larger, to: i },
            comparisons,
            moves,
            phaseLabel: `下滤 i=${start}`,
            invariantText: `较大孩子 A[${larger}] = ${arr[larger]} > ${e}，上移填补空位 ${i}`,
            caption: `节点 ${i} 的较大孩子 A[${larger}] = ${arr[larger]} 大于备份值 ${e}，将 ${arr[larger]} 上移至位置 ${i}，空位下沉到 ${larger}。`,
            codeLines: [4],
          })
          arr[i] = arr[larger]
          moves += 1
          i = larger
        } else {
          steps.push({
            array: [...arr],
            heapSize: n,
            holeIndex: i,
            backupValue: e,
            focusIndex: i,
            comparingIndices: compared,
            heapReadyIndices: [...ready],
            sortedIndices: [],
            extractedMax: null,
            arrows: [],
            arrayMove: null,
            comparisons,
            moves,
            phaseLabel: `i=${start} 就位`,
            invariantText: `e = ${e} >= 较大孩子 A[${larger}] = ${arr[larger]}，本轮下滤结束`,
            caption: `备份值 ${e} 已经不小于孩子 A[${larger}] = ${arr[larger]}，无需继续下沉。`,
            codeLines: [4],
          })
          break
        }
      }

      if (moved) {
        arr[i] = e
        moves += 1
      }
      ready.push(start)

      steps.push({
        array: [...arr],
        heapSize: n,
        holeIndex: null,
        backupValue: null,
        focusIndex: start,
        comparingIndices: [i],
        heapReadyIndices: [...ready],
        sortedIndices: [],
        extractedMax: null,
        arrows: [],
        arrayMove: null,
        comparisons,
        moves,
        phaseLabel: `子堆 ${start} 完成`,
        invariantText: `以 ${start} 为根的子树已满足堆序，累计比较 ${comparisons} 次、移动 ${moves} 次`,
        caption: moved
          ? `将 ${e} 写入位置 ${i}，以 ${start} 为根的子堆合并完成。`
          : `节点 ${start}（值 ${e}）原本就不小于左右孩子，原地保持不动即可成堆。`,
        codeLines: [3, 4],
      })
    }

    steps.push({
      array: [...arr],
      heapSize: n,
      holeIndex: null,
      backupValue: null,
      focusIndex: 0,
      comparingIndices: [],
      heapReadyIndices: rangeIndices(0, n),
      sortedIndices: [],
      extractedMax: null,
      arrows: [],
      arrayMove: null,
      comparisons,
      moves,
      phaseLabel: 'Floyd 建堆完成',
      invariantText: `全部 ${n} 个节点成堆，共比较 ${comparisons} 次、移动 ${moves} 次`,
      caption: `自底向上 Floyd 建堆完成。由于底层大量节点高度很低，总耗时严格受限于 O(n)，全程仅用 ${comparisons} 次比较、${moves} 次移动。`,
      codeLines: [1, 5],
    })
    return steps
  }

  // Naive top-down siftUp strategy
  let comparisons = 0
  let moves = 0
  const ready: number[] = [0]

  steps.push({
    array: [...arr],
    heapSize: n,
    holeIndex: null,
    backupValue: null,
    focusIndex: 0,
    comparingIndices: [0],
    heapReadyIndices: [0],
    sortedIndices: [],
    extractedMax: null,
    arrows: [],
    arrayMove: null,
    comparisons: 0,
    moves: 0,
    phaseLabel: '朴素建堆开始',
    invariantText: '初始仅根节点 A[0] 构成单元素堆，接下来按 i = 1..n−1 依次上滤',
    caption: `自顶向下的朴素建堆把数组前 i 个位置视为已有堆，从 i = 1 到 ${n - 1} 逐个对新加入的节点做上滤。当输入接近升序时，深层节点往往要一路爬到堆顶。`,
    codeLines: [1, 2, 3],
  })

  for (let start = 1; start < n; start++) {
    let i = start
    const e = arr[i]
    let moved = false

    while (i > 0) {
      const j = PARENT(i)
      comparisons += 1
      if (arr[j] < e) {
        if (!moved) {
          moves += 1
          moved = true
        }
        steps.push({
          array: [...arr],
          heapSize: n,
          holeIndex: i,
          backupValue: e,
          focusIndex: i,
          comparingIndices: [j],
          heapReadyIndices: [...ready],
          sortedIndices: [],
          extractedMax: null,
          arrows: [{ from: j, to: i, label: `${arr[j]} 下移`, tone: 'amber' }],
          arrayMove: { from: j, to: i },
          comparisons,
          moves,
          phaseLabel: `上滤节点 i=${start}`,
          invariantText: `插入 A[${start}] = ${e}：父节点 A[${j}] = ${arr[j]} < ${e}，父节点下移`,
          caption: `将节点 ${start}（值 ${e}）并入已有堆前缀：父节点 A[${j}] = ${arr[j]} 小于 ${e}，将 ${arr[j]} 下移到 ${i}，空位升至 ${j}。`,
          codeLines: [3, 4],
        })
        arr[i] = arr[j]
        moves += 1
        i = j
      } else {
        steps.push({
          array: [...arr],
          heapSize: n,
          holeIndex: moved ? i : null,
          backupValue: moved ? e : null,
          focusIndex: i,
          comparingIndices: [j, i],
          heapReadyIndices: [...ready],
          sortedIndices: [],
          extractedMax: null,
          arrows: [],
          arrayMove: null,
          comparisons,
          moves,
          phaseLabel: `上滤停止`,
          invariantText: `父节点 A[${j}] = ${arr[j]} >= ${e}，节点 ${start} 无需再上移`,
          caption: `检查父节点 A[${j}] = ${arr[j]}，发现其不小于 ${e}，本次上滤结束。`,
          codeLines: [4],
        })
        break
      }
    }

    if (moved) {
      arr[i] = e
      moves += 1
    }
    ready.push(start)

    steps.push({
      array: [...arr],
      heapSize: n,
      holeIndex: null,
      backupValue: null,
      focusIndex: i,
      comparingIndices: [i],
      heapReadyIndices: [...ready],
      sortedIndices: [],
      extractedMax: null,
      arrows: [],
      arrayMove: null,
      comparisons,
      moves,
      phaseLabel: `前缀 [0..${start}] 成堆`,
      invariantText: `前 ${start + 1} 个元素构成合法大顶堆，累计比较 ${comparisons} 次、移动 ${moves} 次`,
      caption: moved
        ? `将 ${e} 放入位置 ${i}，前缀 [0..${start}] 已成为合法大顶堆。`
        : `节点 ${start}（值 ${e}）无需交换，前缀 [0..${start}] 已成为合法大顶堆。`,
      codeLines: [3],
    })
  }

  steps.push({
    array: [...arr],
    heapSize: n,
    holeIndex: null,
    backupValue: null,
    focusIndex: 0,
    comparingIndices: [],
    heapReadyIndices: rangeIndices(0, n),
    sortedIndices: [],
    extractedMax: null,
    arrows: [],
    arrayMove: null,
    comparisons,
    moves,
    phaseLabel: '朴素建堆完成',
    invariantText: `全部 ${n} 个节点成堆，共比较 ${comparisons} 次、移动 ${moves} 次`,
    caption: `自顶向下朴素建堆完成，共使用 ${comparisons} 次比较、${moves} 次移动。对照右侧数据可见，深层节点按深度上滤在升序输入下代价显著高于 Floyd 算法。`,
    codeLines: [1, 5],
  })

  return steps
}

/**
 * Generates step-by-step trace for in-place heapSort:
 * Phase 1: Floyd heapify(A, n)
 * Phase 2: Repeated swap(A[0], A[--n]) + siftDown(A, n, 0)
 */
export function generateHeapSortTrace(input: number[]): BinaryHeapStep[] {
  const steps: BinaryHeapStep[] = []
  const arr = [...input]
  const totalN = arr.length
  if (totalN === 0) return steps

  const counters = { comparisons: 0, moves: 0 }

  steps.push({
    array: [...arr],
    heapSize: totalN,
    holeIndex: null,
    backupValue: null,
    focusIndex: 0,
    comparingIndices: [],
    heapReadyIndices: [],
    sortedIndices: [],
    extractedMax: null,
    arrows: [],
    arrayMove: null,
    comparisons: 0,
    moves: 0,
    phaseLabel: '阶段一：准备建堆',
    invariantText: `待排序区间 [0, ${totalN})，先调用 Floyd 算法在 O(n) 时间内就地建成大顶堆`,
    caption: `就地堆排序把数组分为两段：左侧浅蓝前缀 [0, n) 始终维护为大顶堆，右侧绿色后缀 [n, ${totalN}) 存放已排好序的最大元素们。第一步先用 Floyd 算法完成建堆。`,
    codeLines: [1, 2, 3],
  })

  // Phase 1: Floyd heapify (concise per-internal-node summary so total trace stays crisp and focused on sorting)
  for (let start = Math.floor(totalN / 2) - 1; start >= 0; start--) {
    let i = start
    const e = arr[i]
    let moved = false
    while (LC(i) < totalN) {
      const left = LC(i)
      const right = RC(i)
      let larger = left
      if (right < totalN) {
        counters.comparisons += 1
        if (arr[left] < arr[right]) larger = right
      }
      counters.comparisons += 1
      if (e < arr[larger]) {
        if (!moved) {
          counters.moves += 1
          moved = true
        }
        arr[i] = arr[larger]
        counters.moves += 1
        i = larger
      } else {
        break
      }
    }
    if (moved) {
      arr[i] = e
      counters.moves += 1
    }
  }

  steps.push({
    array: [...arr],
    heapSize: totalN,
    holeIndex: null,
    backupValue: null,
    focusIndex: 0,
    comparingIndices: [0],
    heapReadyIndices: rangeIndices(0, totalN),
    sortedIndices: [],
    extractedMax: null,
    arrows: [],
    arrayMove: null,
    comparisons: counters.comparisons,
    moves: counters.moves,
    phaseLabel: '建堆完成',
    invariantText: `区间 [0, ${totalN}) 已成大顶堆，当前最大元位于堆顶 A[0] = ${arr[0]}`,
    caption: `Floyd 建堆完成（耗时 ${counters.comparisons} 次比较、${counters.moves} 次移动）。接下来进入阶段二：反复把堆顶最大值换到堆尾归入绿色有序后缀，并对缩小的浅蓝堆前缀做下滤。`,
    codeLines: [3, 4],
  })

  let n = totalN
  while (n > 1) {
    const sortedBefore = rangeIndices(n, totalN)
    const maxVal = arr[0]
    const tailVal = arr[n - 1]

    steps.push({
      array: [...arr],
      heapSize: n,
      holeIndex: null,
      backupValue: null,
      focusIndex: 0,
      comparingIndices: [0, n - 1],
      heapReadyIndices: rangeIndices(0, n),
      sortedIndices: sortedBefore,
      extractedMax: null,
      arrows: [{ from: 0, to: n - 1, label: '互换归位', tone: 'rose' }],
      arrayMove: { from: 0, to: n - 1 },
      comparisons: counters.comparisons,
      moves: counters.moves,
      phaseLabel: `第 ${totalN - n + 1} 轮：堆顶归位`,
      invariantText: `堆前缀 [0, ${n}) 的最大元 A[0] = ${maxVal} 与末尾 A[${n - 1}] = ${tailVal} 对换`,
      caption: `将当前堆顶最大值 ${maxVal} 与堆尾元素 ${tailVal} 交换，使 ${maxVal} 直接落到其最终排序位置 A[${n - 1}]。`,
      codeLines: [4, 5],
    })

    n -= 1
    arr[0] = tailVal
    arr[n] = maxVal
    counters.moves += 2
    const sortedNow = rangeIndices(n, totalN)

    steps.push({
      array: [...arr],
      heapSize: n,
      holeIndex: null,
      backupValue: null,
      focusIndex: 0,
      comparingIndices: [0],
      heapReadyIndices: rangeIndices(1, n),
      sortedIndices: sortedNow,
      extractedMax: maxVal,
      arrows: [],
      arrayMove: null,
      comparisons: counters.comparisons,
      moves: counters.moves,
      phaseLabel: `前缀缩为 [0, ${n})`,
      invariantText: `有序后缀扩展为 [${n}, ${totalN})，对新堆顶 A[0] = ${tailVal} 执行下滤`,
      caption: `${maxVal} 已固定在绿色有序后缀 [${n}, ${totalN}) 中。现在有效堆规模缩为 ${n}，需要对新堆顶 A[0] = ${tailVal} 做下滤以选出次大元素。`,
      codeLines: [5, 6],
    })

    if (n > 1) {
      let i = 0
      const e = arr[0]
      let moved = false
      while (LC(i) < n) {
        const left = LC(i)
        const right = RC(i)
        let larger = left
        const compared: number[] = [left]
        if (right < n) {
          counters.comparisons += 1
          compared.push(right)
          if (arr[left] < arr[right]) larger = right
        }
        counters.comparisons += 1
        if (e < arr[larger]) {
          if (!moved) {
            counters.moves += 1
            moved = true
          }
          steps.push({
            array: [...arr],
            heapSize: n,
            holeIndex: i,
            backupValue: e,
            focusIndex: i,
            comparingIndices: compared,
            heapReadyIndices: [],
            sortedIndices: sortedNow,
            extractedMax: maxVal,
            arrows: [{ from: larger, to: i, label: `${arr[larger]} 上移`, tone: 'teal' }],
            arrayMove: { from: larger, to: i },
            comparisons: counters.comparisons,
            moves: counters.moves,
            phaseLabel: `下滤恢复堆序`,
            invariantText: `空位 ${i} 的较大孩子 A[${larger}] = ${arr[larger]} > ${e}，上移填补空位`,
            caption: `在剩余堆前缀 [0, ${n}) 中下滤 ${e}：较大孩子 A[${larger}] = ${arr[larger]} 上移至位置 ${i}，空位下沉到 ${larger}。`,
            codeLines: [6],
          })
          arr[i] = arr[larger]
          counters.moves += 1
          i = larger
        } else {
          break
        }
      }
      if (moved) {
        arr[i] = e
        counters.moves += 1
      }

      steps.push({
        array: [...arr],
        heapSize: n,
        holeIndex: null,
        backupValue: null,
        focusIndex: 0,
        comparingIndices: [0],
        heapReadyIndices: rangeIndices(0, n),
        sortedIndices: sortedNow,
        extractedMax: maxVal,
        arrows: [],
        arrayMove: null,
        comparisons: counters.comparisons,
        moves: counters.moves,
        phaseLabel: `堆序已恢复`,
        invariantText: `前缀 [0, ${n}) 重建大顶堆，新堆顶 A[0] = ${arr[0]}，后缀 [${n}, ${totalN}) 保持升序`,
        caption: `下滤完毕，待排前缀 [0, ${n}) 的最大值 ${arr[0]} 已升至堆顶，准备下一轮摘除。`,
        codeLines: [6],
      })
    }
  }

  steps.push({
    array: [...arr],
    heapSize: 0,
    holeIndex: null,
    backupValue: null,
    focusIndex: null,
    comparingIndices: [],
    heapReadyIndices: [],
    sortedIndices: rangeIndices(0, totalN),
    extractedMax: null,
    arrows: [],
    arrayMove: null,
    comparisons: counters.comparisons,
    moves: counters.moves,
    phaseLabel: '排序全部完成',
    invariantText: `数组 [${arr.join(', ')}] 已按升序就地排妥，仅用 O(1) 额外空间`,
    caption: `堆中仅剩的最小元素 ${arr[0]} 自然留在下标 0，整个数组已完成就地升序排列。全程累计比较 ${counters.comparisons} 次、移动 ${counters.moves} 次。`,
    codeLines: [7, 8],
  })

  return steps
}

// A transfer is announced one frame before it takes effect. Treat the held item
// as occupying the hole logically, including repeated values with distinct ids.
export function heapIdentities(steps: BinaryHeapStep[], sort = false): number[][] {
  let ids = steps[0].array.map((_, i) => i)
  return steps.map((s, i) => {
    if (sort && i === 1) ids = heapIdentities(generateHeapifyTrace(steps[0].array, 'floyd')).at(-1)!
    const move = steps[i - 1]?.arrayMove
    if (move) {
      const { from, to } = move
      ;[ids[from], ids[to]] = [ids[to], ids[from]]
    }
    while (ids.length < s.array.length) ids.push(ids.length)
    return ids.slice(0, s.array.length)
  })
}
