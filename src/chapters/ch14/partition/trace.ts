export type PartitionVariant = 'LUG' | 'DUP' | 'LGU'

export interface TaggedItem {
  id: number
  value: number
  tag?: string // e.g. 'a', 'b' for duplicates to reveal instability
}

export interface PartitionStep {
  items: (TaggedItem | null)[] // null represents the open "hole" in LUG/DUP
  pivot: TaggedItem
  variant: PartitionVariant
  lo: number
  hi: number
  k?: number // LGU scan cursor
  holeIndex?: number // LUG/DUP empty slot index
  direction?: 'G' | 'L' // LUG/DUP current shrinking direction
  activeCompareIndex?: number
  movedFrom?: number
  movedTo?: number
  swappedPair?: [number, number]
  finalPivotIndex?: number
  regions: ('L' | 'U' | 'G' | 'P' | 'HOLE')[]
  comparisons: number
  moves: number
  codeLines: number[]
  caption: string
  invariantText: string
}

export const PARTITION_CODE: Record<PartitionVariant, string[]> = {
  LUG: [
    'Rank partition_LUG(Rank lo, Rank hi) { // [lo, hi)',
    '  swap(_elem[lo], _elem[pivotIdx]);',
    '  const T pivot = _elem[lo]; // 候选轴点出列，[lo] 腾空',
    '  for (bool G = true; lo < hi; )',
    '    if (G) { // 向左拓展 G，遇阻挡者则归入 L 并换向',
    '      if (pivot > _elem[--hi]) { _elem[lo] = _elem[hi]; G = false; }',
    '    } else { // 向右拓展 L，遇阻挡者则归入 G 并换向',
    '      if (_elem[++lo] > pivot) { _elem[hi] = _elem[lo]; G = true; }',
    '    }',
    '  _elem[lo] = pivot; return lo; // 轴点归位',
    '}',
  ],
  DUP: [
    'Rank partition_DUP(Rank lo, Rank hi) { // [lo, hi)',
    '  swap(_elem[lo], _elem[pivotIdx]);',
    '  const T pivot = _elem[lo]; // 懒于拓展、勤于交换',
    '  for (bool G = true; lo < hi; )',
    '    if (G) { // 遇 <= pivot 即停下并转移（等值也交换）',
    '      if (pivot >= _elem[--hi]) { _elem[lo] = _elem[hi]; G = false; }',
    '    } else { // 遇 >= pivot 即停下并转移（等值也交换）',
    '      if (_elem[++lo] >= pivot) { _elem[hi] = _elem[lo]; G = true; }',
    '    }',
    '  _elem[lo] = pivot; return lo; // 重复元素均匀平分',
    '}',
  ],
  LGU: [
    'Rank partition_LGU(Rank lo, Rank hi) { // [lo, hi)',
    '  swap(_elem[hi - 1], _elem[pivotIdx]);',
    '  const T pivot = _elem[hi - 1]; // 末元素作候选轴点',
    '  for (Rank k = lo; k < hi - 1; k++) // 单向扫描 U',
    '    if (_elem[k] < pivot) // 归入 L，拓展 [lo]',
    '      swap(_elem[lo++], _elem[k]);',
    '  swap(_elem[lo], _elem[hi - 1]); // 轴点归位',
    '  return lo;',
    '}',
  ],
}

export function createTaggedItems(values: number[]): TaggedItem[] {
  const counts = new Map<number, number>()
  for (const v of values) counts.set(v, (counts.get(v) ?? 0) + 1)
  const seen = new Map<number, number>()
  const letters = 'abcdefghij'
  return values.map((v, idx) => {
    const total = counts.get(v) ?? 1
    const ord = seen.get(v) ?? 0
    seen.set(v, ord + 1)
    return {
      id: idx,
      value: v,
      tag: total > 1 ? (letters[ord] ?? String(ord + 1)) : undefined,
    }
  })
}

export function formatTagged(item: TaggedItem): string {
  return item.tag ? `${item.value}${item.tag}` : `${item.value}`
}

export function generatePartitionTrace(
  values: number[],
  variant: PartitionVariant,
  pivotInitialIndex?: number,
): PartitionStep[] {
  if (values.length === 0) return []
  const tagged = createTaggedItems(values)
  if (variant === 'LGU') {
    return traceLGU(tagged, pivotInitialIndex ?? tagged.length - 1)
  }
  return traceLUGorDUP(tagged, variant, pivotInitialIndex ?? 0)
}

function traceLUGorDUP(initial: TaggedItem[], variant: 'LUG' | 'DUP', pivotInitialIndex: number): PartitionStep[] {
  const n = initial.length
  const arr: (TaggedItem | null)[] = initial.map((x) => ({ ...x }))
  const steps: PartitionStep[] = []
  let comparisons = 0
  let moves = 0

  const makeRegions = (
    lo: number,
    hi: number,
    hole: number | undefined,
    doneIdx?: number,
  ): PartitionStep['regions'] => {
    return arr.map((_, idx) => {
      if (doneIdx !== undefined && idx === doneIdx) return 'P'
      if (hole !== undefined && idx === hole) return 'HOLE'
      if (idx < lo) return 'L'
      if (idx >= hi) return 'G'
      if (doneIdx !== undefined) return idx < doneIdx ? 'L' : 'G'
      return 'U'
    })
  }

  // Optional swap pivot to index 0
  const pIdx = Math.max(0, Math.min(n - 1, pivotInitialIndex))
  if (pIdx !== 0) {
    const tmp = arr[0]
    arr[0] = arr[pIdx]
    arr[pIdx] = tmp
    moves += 2
  }

  const pivot = arr[0]!
  arr[0] = null // lift pivot out -> hole at 0
  moves += 1

  let lo = 0
  let hi = n
  let G = true

  const invFormula =
    variant === 'LUG'
      ? '当前格局：左侧 L [0, lo) 中的元素都不大于轴点，右侧 G [hi, n) 中的元素都不小于轴点，中间 U (lo, hi) 尚未检查。'
      : '当前格局：左侧 L [0, lo) 不大于轴点，右侧 G [hi, n) 不小于轴点；与 LUG 不同，遇到与轴点相等的元素也会停下并交换方向。'

  steps.push({
    items: [...arr],
    pivot,
    variant,
    lo,
    hi,
    holeIndex: 0,
    direction: 'G',
    regions: makeRegions(lo, hi, 0),
    comparisons,
    moves,
    codeLines: [2, 3],
    caption: `先把 ${formatTagged(pivot)} 选作轴点，暂时拿到数组外面。这样就空出了下标 0 的位置。左边要放较小的数，所以先从最右端开始，寻找适合填到这里的元素。`,
    invariantText: invFormula,
  })

  while (lo < hi) {
    if (G) {
      hi--
      if (lo === hi) break
      const cur = arr[hi]!
      comparisons++
      const trigger = variant === 'LUG' ? pivot.value > cur.value : pivot.value >= cur.value

      if (trigger) {
        arr[lo] = cur
        arr[hi] = null
        moves++
        G = false
        steps.push({
          items: [...arr],
          pivot,
          variant,
          lo,
          hi,
          holeIndex: hi,
          direction: 'L',
          activeCompareIndex: hi,
          movedFrom: hi,
          movedTo: lo,
          regions: makeRegions(lo + 1, hi + 1, hi),
          comparisons,
          moves,
          codeLines: [5, 6],
          caption: `右指针 hi 走到下标 ${hi}。${formatTagged(cur)} ${cur.value === pivot.value ? '和轴点相等，DUP 允许把它放到左侧' : '比轴点 ' + pivot.value + ' 小，正好可以放到左侧'}。填好下标 ${lo} 后，空位移到了 ${hi}。接下来从左往右找。`,
          invariantText: invFormula,
        })
      } else {
        steps.push({
          items: [...arr],
          pivot,
          variant,
          lo,
          hi,
          holeIndex: lo,
          direction: 'G',
          activeCompareIndex: hi,
          regions: makeRegions(lo, hi, lo),
          comparisons,
          moves,
          codeLines: [5, 6],
          caption: `右指针 hi 指向下标 ${hi} 的 ${formatTagged(cur)}。它${cur.value === pivot.value ? '和轴点相等，按 LUG 的规则可以留在右边' : '比轴点 ' + pivot.value + ' 大，已经在合适的一边'}。右指针接着向左走，左边的空位仍在下标 ${lo}。`,
          invariantText: invFormula,
        })
      }
    } else {
      lo++
      if (lo === hi) break
      const cur = arr[lo]!
      comparisons++
      const trigger = variant === 'LUG' ? cur.value > pivot.value : cur.value >= pivot.value

      if (trigger) {
        arr[hi] = cur
        arr[lo] = null
        moves++
        G = true
        steps.push({
          items: [...arr],
          pivot,
          variant,
          lo,
          hi,
          holeIndex: lo,
          direction: 'G',
          activeCompareIndex: lo,
          movedFrom: lo,
          movedTo: hi,
          regions: makeRegions(lo, hi, lo),
          comparisons,
          moves,
          codeLines: [7, 8],
          caption: `左指针 lo 走到下标 ${lo}。${formatTagged(cur)} ${cur.value === pivot.value ? '和轴点相等，DUP 允许把它放到右侧' : '比轴点 ' + pivot.value + ' 大，应该放在右侧'}。填好下标 ${hi} 后，下标 ${lo} 空了出来，轮到右指针继续找。`,
          invariantText: invFormula,
        })
      } else {
        steps.push({
          items: [...arr],
          pivot,
          variant,
          lo,
          hi,
          holeIndex: hi,
          direction: 'L',
          activeCompareIndex: lo,
          regions: makeRegions(lo + 1, hi + 1, hi),
          comparisons,
          moves,
          codeLines: [7, 8],
          caption: `左指针 lo 指向下标 ${lo} 的 ${formatTagged(cur)}。它${cur.value === pivot.value ? '和轴点相等，按 LUG 的规则可以留在左边' : '比轴点 ' + pivot.value + ' 小，已经在合适的一边'}。左指针继续向右走，右侧的空位暂时保留。`,
          invariantText: invFormula,
        })
      }
    }
  }

  arr[lo] = pivot
  moves++

  steps.push({
    items: [...arr],
    pivot,
    variant,
    lo,
    hi: lo,
    finalPivotIndex: lo,
    regions: makeRegions(lo, lo + 1, undefined, lo),
    comparisons,
    moves,
    codeLines: [10],
    caption: `左右指针在位置 ${lo} 相遇，未知区域已经清空。此时把暂存在外的轴点 ${formatTagged(pivot)} 放回空位 [${lo}]，划分结束：左边 L 有 ${lo} 个元素，右边 G 有 ${n - 1 - lo} 个元素。`,
    invariantText: `划分完成：位置 ${lo} 左侧都 ≤ ${pivot.value}，右侧都 ≥ ${pivot.value}，轴点已经处于最终排好序的位置。`,
  })

  return steps
}

function traceLGU(initial: TaggedItem[], pivotInitialIndex: number): PartitionStep[] {
  const n = initial.length
  const arr: TaggedItem[] = initial.map((x) => ({ ...x }))
  const steps: PartitionStep[] = []
  let comparisons = 0
  let moves = 0

  const pIdx = Math.max(0, Math.min(n - 1, pivotInitialIndex))
  if (pIdx !== n - 1) {
    const tmp = arr[n - 1]
    arr[n - 1] = arr[pIdx]
    arr[pIdx] = tmp
    moves += 2
  }

  const pivot = arr[n - 1]
  let lo = 0
  const invText = '当前格局：L = [0, lo) 严格小于轴点，G = [lo, k) 大于等于轴点，U = [k, hi-1) 尚未扫描。'

  const makeRegions = (curLo: number, curK: number, doneIdx?: number): PartitionStep['regions'] => {
    return arr.map((_, idx) => {
      if (doneIdx !== undefined) {
        if (idx === doneIdx) return 'P'
        return idx < doneIdx ? 'L' : 'G'
      }
      if (idx === n - 1) return 'P'
      if (idx < curLo) return 'L'
      if (idx < curK) return 'G'
      return 'U'
    })
  }

  steps.push({
    items: [...arr],
    pivot,
    variant: 'LGU',
    lo,
    hi: n,
    k: 0,
    regions: makeRegions(0, 0),
    comparisons,
    moves,
    codeLines: [2, 3],
    caption: `选定最右端元素 [${n - 1}] = ${formatTagged(pivot)} 作为候选轴点。扫描指针 k 将从左到右走一遍，把小于轴点的元素逐个交换到左侧区域 L 的末尾。`,
    invariantText: invText,
  })

  for (let k = 0; k < n - 1; k++) {
    const cur = arr[k]
    comparisons++
    if (cur.value < pivot.value) {
      const targetLo = lo
      if (targetLo !== k) {
        const tmp = arr[targetLo]
        arr[targetLo] = arr[k]
        arr[k] = tmp
        moves += 2
      }
      lo++
      steps.push({
        items: [...arr],
        pivot,
        variant: 'LGU',
        lo,
        hi: n,
        k: k + 1,
        activeCompareIndex: targetLo,
        swappedPair: targetLo !== k ? [targetLo, k] : undefined,
        regions: makeRegions(lo, k + 1),
        comparisons,
        moves,
        codeLines: [4, 5, 6],
        caption:
          targetLo !== k
            ? `扫描指针 k 到达 [${k}]，元素 ${formatTagged(cur)} 小于轴点 ${pivot.value}。将它与区域 G 的第一个元素 [${targetLo}] 交换，使区域 L 向右扩大一格，lo 推进到 ${lo}。`
            : `扫描指针 k 到达 [${k}]，元素 ${formatTagged(cur)} 小于轴点 ${pivot.value}。此时区域 G 为空，直接把它并入区域 L，lo 推进到 ${lo}。`,
        invariantText: invText,
      })
    } else {
      steps.push({
        items: [...arr],
        pivot,
        variant: 'LGU',
        lo,
        hi: n,
        k: k + 1,
        activeCompareIndex: k,
        regions: makeRegions(lo, k + 1),
        comparisons,
        moves,
        codeLines: [4, 5],
        caption: `扫描指针 k 到达 [${k}]，元素 ${formatTagged(cur)} 大于等于轴点 ${pivot.value}。不需要交换，直接归入区域 G，扫描指针 k 继续右移到 ${k + 1}。`,
        invariantText: invText,
      })
    }
  }

  if (lo !== n - 1) {
    const tmp = arr[lo]
    arr[lo] = arr[n - 1]
    arr[n - 1] = tmp
    moves += 2
  }

  steps.push({
    items: [...arr],
    pivot,
    variant: 'LGU',
    lo,
    hi: n,
    k: n - 1,
    swappedPair: lo !== n - 1 ? [lo, n - 1] : undefined,
    finalPivotIndex: lo,
    regions: makeRegions(lo, n - 1, lo),
    comparisons,
    moves,
    codeLines: [7, 8],
    caption: `单向扫描全部结束。最后把分界位置 [${lo}] 的元素与末尾轴点 [${n - 1}] = ${formatTagged(pivot)} 交换，轴点正式落位在 [${lo}]：左边 L 有 ${lo} 个元素，右边 G 有 ${n - 1 - lo} 个元素。`,
    invariantText: `划分完成：位置 ${lo} 左侧严格小于 ${pivot.value}，右侧大于等于 ${pivot.value}。`,
  })

  return steps
}
