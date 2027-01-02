export type BucketState = 'empty' | 'tombstone' | 'occupied'

export interface HashBucket {
  index: number
  key: number | null
  used: boolean
  state: BucketState
}

export interface HashTableSnapshot {
  M: number
  N: number
  U: number
  buckets: HashBucket[]
}

export type HashOp =
  | { kind: 'put'; key: number }
  | { kind: 'get'; key: number }
  | { kind: 'remove'; key: number }
  | { kind: 'rehash' }

export type HashCodePanelKey = 'get' | 'put' | 'remove' | 'rehash'

export interface HashLazyStep {
  opIndex: number
  opLabel: string
  opKind: 'init' | 'get' | 'put' | 'remove' | 'rehash'
  targetKey?: number
  homeBucket?: number
  M: number
  N: number
  U: number
  buckets: HashBucket[]
  sPtr: number | null
  rPtr: number | null
  phase: 'ready' | 'phase1' | 'phase2' | 'apply' | 'done' | 'rehash-alloc' | 'rehash-move' | 'rehash-done'
  probedIndices: number[]
  activeIndex: number | null
  outcome?: 'hit' | 'miss' | 'inserted' | 'duplicate' | 'removed' | 'rehashed'
  oldTable?: {
    M: number
    buckets: HashBucket[]
    migratingIndex: number | null
    migratedIndices: number[]
  }
  caption: string
  codePanel: HashCodePanelKey
  codeLines: number[]
}

export interface HashScenarioPreset {
  id: string
  label: string
  hint: string
  initialM: number
  seedKeys?: number[]
  ops: HashOp[]
}

export const HASHTABLE_CODE: Record<HashCodePanelKey, string[]> = {
  get: [
    'template <typename K, typename V> Entry<K,V>* Hashtable<K,V>::get( K k ) {',
    '   for ( _s = hashCode(k) % M; ht[_s]; _s = (_s + 1) % M ) // 阶段 1：停在首个空桶或墓碑',
    '      if ( k == ht[_s]->key )',
    '         return ht[_r = _s]; // 第一阶段直接命中',
    '   for ( _r = _s; used[_r]; _r = (_r + 1) % M ) // 阶段 2：越过墓碑继续探测',
    '      if ( ht[_r] && (k == ht[_r]->key) )',
    '         return ht[_r]; // 第二阶段命中',
    '   return nullptr; // 终止于第一个从未用过的桶 [_r]，探测失败',
    '} // 沿试探链对每个桶至多检查一次',
  ],
  put: [
    'template <typename K, typename V> bool Hashtable<K,V>::put( K k, V v ) {',
    '   get(k); if ( ht[_r] ) return false; // 若已有相同关键码则放弃插入',
    '   ht[_s] = new Entry<K,V>(k, v); N++; // 写入第一个可用空位 [_s]',
    '   if ( !used[_s] ) { used[_s] = true; U++; } // 若占用的是从未用过的桶则 U 自增',
    '   if ( U * 2 > M ) rehash(); // 有效装填因子 U/M 超过 50% 时触发重散列',
    '   return true;',
    '}',
  ],
  remove: [
    'template <typename K, typename V> bool Hashtable<K,V>::remove( K k ) {',
    '   get(k); if ( !ht[_r] ) return false; // 先定位目标词条',
    '   delete ht[_r]; ht[_r] = nullptr; N--; // 仅清空指针，保留 used[_r] 为 true',
    '   return true; // 原桶转为墓碑，不断裂后续试探链',
    '}',
  ],
  rehash: [
    'template <typename K, typename V> void Hashtable<K,V>::rehash() {',
    '   Entry<K,V>** ht0 = ht; Rank M0 = M; M = primeNLT( 4 * N ); // 新表长取不小于 4N 的素数',
    '   ht = new Entry<K,V>*[M]; memset( ht, 0, sizeof(Entry<K,V>*) * M );',
    '   delete[] used; used = new bool[M]; memset( used, 0, sizeof(bool) * M );',
    '   for ( Rank i = 0; i < M0; i++ ) // 逐一将原表存活词条重新散列至新表',
    '      if ( ht0[i] ) { get( ht0[i]->key ); ht[_s] = ht0[i]; used[_s] = true; }',
    '   U = N; delete[] ht0; // 所有墓碑标记清零，释放旧桶数组',
    '} // 若删除频繁导致 N 很小，新表容量可能不扩反缩',
  ],
}

export const HASH_LAZY_PRESETS: HashScenarioPreset[] = [
  {
    id: 'three-states',
    label: '三态流转与单趟查找',
    hint: '15、26 和 37 都从 4 号桶开始查找。删掉 26 后，先查 37，再看 48 能放在哪里。',
    initialM: 11,
    ops: [
      { kind: 'put', key: 15 },
      { kind: 'put', key: 26 },
      { kind: 'put', key: 37 },
      { kind: 'remove', key: 26 },
      { kind: 'get', key: 37 },
      { kind: 'put', key: 48 },
    ],
  },
  {
    id: 'rehash-grow',
    label: '常规扩容重散列（5 → 13）',
    hint: '5 个桶里第一次用到第 3 个时，曾用桶已超过一半。按 3 条有效记录计算，新表需要 13 个桶。',
    initialM: 5,
    ops: [
      { kind: 'put', key: 7 },
      { kind: 'put', key: 12 },
      { kind: 'put', key: 2 },
    ],
  },
  {
    id: 'tombstone-shrink',
    label: '删除后的缩容（13 → 11）',
    hint: '删除 5 条记录后，墓碑仍算在曾用桶中。重散列时只要搬走 2 条有效记录，新表反而更小。',
    initialM: 13,
    seedKeys: [14, 27, 40, 5, 18, 8],
    ops: [
      { kind: 'remove', key: 14 },
      { kind: 'remove', key: 27 },
      { kind: 'remove', key: 40 },
      { kind: 'remove', key: 5 },
      { kind: 'remove', key: 18 },
      { kind: 'put', key: 10 },
    ],
  },
]

export function isPrime(n: number): boolean {
  if (n < 2) return false
  if (n === 2) return true
  if (n % 2 === 0) return false
  for (let d = 3; d * d <= n; d += 2) {
    if (n % d === 0) return false
  }
  return true
}

/** Smallest prime >= max(5, c), matching primeNLT(max(DEFAULT_SIZE, m)). */
export function primeNLT(c: number, minSize = 5): number {
  let x = Math.max(minSize, Math.ceil(c))
  while (!isPrime(x)) x++
  return x
}

function makeBuckets(M: number): HashBucket[] {
  return Array.from({ length: M }, (_, index) => ({
    index,
    key: null,
    used: false,
    state: 'empty' as BucketState,
  }))
}

function cloneBuckets(buckets: HashBucket[]): HashBucket[] {
  return buckets.map((b) => ({ ...b }))
}

function updateBucketState(b: HashBucket): void {
  if (b.key !== null) {
    b.state = 'occupied'
  } else if (b.used) {
    b.state = 'tombstone'
  } else {
    b.state = 'empty'
  }
}

export function createEmptySnapshot(M: number): HashTableSnapshot {
  return {
    M,
    N: 0,
    U: 0,
    buckets: makeBuckets(M),
  }
}

/** Build a silent initial state by applying seedKeys without emitting intermediate steps. */
export function buildSeededSnapshot(initialM: number, seedKeys: number[]): HashTableSnapshot {
  const state = createEmptySnapshot(initialM)
  for (const key of seedKeys) {
    const M = state.M
    const home = ((key % M) + M) % M
    let s = home
    let found = false
    while (state.buckets[s].key !== null) {
      if (state.buckets[s].key === key) {
        found = true
        break
      }
      s = (s + 1) % M
    }
    if (!found) {
      let r = s
      while (state.buckets[r].used) {
        if (state.buckets[r].key === key) {
          found = true
          break
        }
        r = (r + 1) % M
      }
    }
    if (!found) {
      state.buckets[s].key = key
      state.N++
      if (!state.buckets[s].used) {
        state.buckets[s].used = true
        state.U++
      }
      updateBucketState(state.buckets[s])
    }
  }
  return state
}

export function formatOpLabel(op: HashOp): string {
  switch (op.kind) {
    case 'put':
      return `put(${op.key})`
    case 'get':
      return `get(${op.key})`
    case 'remove':
      return `remove(${op.key})`
    case 'rehash':
      return 'rehash()'
  }
}

function posMod(k: number, m: number): number {
  return ((k % m) + m) % m
}

/**
 * Deterministically simulate a sequence of Hashtable<K,V> operations
 * starting from an initial snapshot, emitting every probe hop, pointer update,
 * tombstone creation, and rehash migration.
 */
export function generateHashLazyTrace(
  initial: HashTableSnapshot,
  ops: HashOp[],
): { steps: HashLazyStep[]; finalSnapshot: HashTableSnapshot } {
  let M = initial.M
  let N = initial.N
  let U = initial.U
  let buckets = cloneBuckets(initial.buckets)

  const steps: HashLazyStep[] = []

  const pushStep = (partial: Omit<HashLazyStep, 'M' | 'N' | 'U' | 'buckets'>) => {
    steps.push({
      ...partial,
      M,
      N,
      U,
      buckets: cloneBuckets(buckets),
    })
  }

  pushStep({
    opIndex: -1,
    opLabel: '初始状态',
    opKind: 'init',
    sPtr: null,
    rPtr: null,
    phase: 'ready',
    probedIndices: [],
    activeIndex: null,
    caption:
      N === 0
        ? `表里有 ${M} 个桶，最初全是空的。N 记录当前有多少条有效记录，U 记录有多少个桶曾被使用。跟着一次删除往下看，就会发现两个计数从哪一步开始不同。`
        : `表里有 ${M} 个桶，其中 ${U} 个曾经放过记录，现在仍有 ${N} 条有效记录。两者相差的 ${U - N} 个位置带着删除标记，查找时遇到它们还要继续走。`,
    codePanel: 'get',
    codeLines: [1],
  })

  const runGetProbe = (
    opIndex: number,
    opKind: 'get' | 'put' | 'remove',
    opLabel: string,
    key: number,
  ): { s: number; r: number; hit: boolean; probed: number[] } => {
    const home = posMod(key, M)
    const probed: number[] = []
    let s = home

    // Phase 1: walk occupied buckets until hit or first empty/tombstone bucket
    while (buckets[s].key !== null) {
      probed.push(s)
      if (buckets[s].key === key) {
        pushStep({
          opIndex,
          opLabel,
          opKind,
          targetKey: key,
          homeBucket: home,
          sPtr: s,
          rPtr: s,
          phase: 'phase1',
          probedIndices: [...probed],
          activeIndex: s,
          outcome: 'hit',
          caption: `从 ${home} 号桶出发，在 ${s} 号桶找到了 ${key}。前面没有遇到删除标记，图中的两个指针 s 和 r 都停在这里。`,
          codePanel: 'get',
          codeLines: [2, 3, 4],
        })
        return { s, r: s, hit: true, probed }
      }

      pushStep({
        opIndex,
        opLabel,
        opKind,
        targetKey: key,
        homeBucket: home,
        sPtr: s,
        rPtr: null,
        phase: 'phase1',
        probedIndices: [...probed],
        activeIndex: s,
        caption: `${s} 号桶已经存了 ${buckets[s].key}，我们要找的是 ${key}。两个键可能从同一个位置开始试探，所以还要接着检查 ${(s + 1) % M} 号桶。`,
        codePanel: 'get',
        codeLines: [2, 3],
      })
      s = (s + 1) % M
    }

    // Stopped at first empty or tombstone bucket _s
    probed.push(s)
    const sIsTombstone = buckets[s].used
    if (!sIsTombstone) {
      // Directly hit an untouched empty bucket: Phase 2 loop condition used[_r] is immediately false
      pushStep({
        opIndex,
        opLabel,
        opKind,
        targetKey: key,
        homeBucket: home,
        sPtr: s,
        rPtr: s,
        phase: 'phase2',
        probedIndices: [...probed],
        activeIndex: s,
        outcome: 'miss',
        caption: `${s} 号桶从未存过记录。如果 ${key} 以前沿这条路径插入，它最迟会在这里停下。因此可以确认表里没有 ${key}，这里也正好能接收新记录。`,
        codePanel: 'get',
        codeLines: [2, 5, 8],
      })
      return { s, r: s, hit: false, probed }
    }

    pushStep({
      opIndex,
      opLabel,
      opKind,
      targetKey: key,
      homeBucket: home,
      sPtr: s,
      rPtr: s,
      phase: 'phase1',
      probedIndices: [...probed],
      activeIndex: s,
      caption: `${s} 号桶标着“已删”。先用 s 记住这个可用的位置，再让 r 继续向后走，检查后面是否已经有相同的关键码。`,
      codePanel: 'get',
      codeLines: [2, 5],
    })

    // Phase 2: _r scans forward while used[_r] is true
    let r = s
    let firstPhase2Check = true
    while (buckets[r].used) {
      if (!firstPhase2Check) {
        probed.push(r)
      }
      firstPhase2Check = false

      if (buckets[r].key !== null && buckets[r].key === key) {
        pushStep({
          opIndex,
          opLabel,
          opKind,
          targetKey: key,
          homeBucket: home,
          sPtr: s,
          rPtr: r,
          phase: 'phase2',
          probedIndices: [...probed],
          activeIndex: r,
          outcome: 'hit',
          caption: `越过前面的删除标记，终于在 ${r} 号桶找到了 ${key}。如果刚才在第一个空出来的桶就停下，我们就会漏掉这条记录。`,
          codePanel: 'get',
          codeLines: [5, 6, 7],
        })
        return { s, r, hit: true, probed }
      }

      const nextR = (r + 1) % M
      pushStep({
        opIndex,
        opLabel,
        opKind,
        targetKey: key,
        homeBucket: home,
        sPtr: s,
        rPtr: r,
        phase: 'phase2',
        probedIndices: [...probed],
        activeIndex: r,
        caption:
          buckets[r].key === null
            ? `${r} 号桶里的记录已经删除。指针 s 留在第一个可以复用的位置 ${s}，指针 r 接着去看 ${nextR} 号桶。这样既能继续查找，也不会忘记刚才的空位。`
            : `${r} 号桶存的是 ${buckets[r].key}，和 ${key} 不同。让 r 继续走到 ${nextR} 号桶，s 仍留在 ${s} 号桶。`,
        codePanel: 'get',
        codeLines: [5, 6],
      })
      r = nextR
    }

    if (!probed.includes(r)) {
      probed.push(r)
    }
    pushStep({
      opIndex,
      opLabel,
      opKind,
      targetKey: key,
      homeBucket: home,
      sPtr: s,
      rPtr: r,
      phase: 'phase2',
      probedIndices: [...probed],
      activeIndex: r,
      outcome: 'miss',
      caption:
        s === r
          ? `${r} 号桶从未用过，可以确认表里没有 ${key}。如果要插入，s 指向的就是这个空桶。`
          : `r 走到从未用过的 ${r} 号桶，说明表里没有 ${key}。若要插入，可以回到 s 记住的 ${s} 号桶，优先利用前面空出来的位置。`,
      codePanel: 'get',
      codeLines: [5, 8],
    })

    return { s, r, hit: false, probed }
  }

  const runRehash = (opIndex: number, reasonText: string) => {
    const oldM = M
    const oldBuckets = cloneBuckets(buckets)
    const newM = primeNLT(4 * N, 5)
    const migratedIndices: number[] = []

    const sizeRelation =
      newM > oldM
        ? `容量从 ${oldM} 增加到 ${newM}`
        : newM < oldM
          ? `现在只有 ${N} 条有效记录，容量可以从 ${oldM} 减少到 ${newM}`
          : `容量仍是 ${newM}，重新放入有效记录就能清掉墓碑`

    M = newM
    buckets = makeBuckets(newM)
    U = 0

    pushStep({
      opIndex,
      opLabel: `rehash(${oldM} → ${newM})`,
      opKind: 'rehash',
      sPtr: null,
      rPtr: null,
      phase: 'rehash-alloc',
      probedIndices: [],
      activeIndex: null,
      oldTable: {
        M: oldM,
        buckets: cloneBuckets(oldBuckets),
        migratingIndex: null,
        migratedIndices: [],
      },
      caption: `${reasonText}重散列根据有效记录数 N 选择新容量。取不小于 4N = ${4 * N} 且至少为 5 的最小素数，得到 ${newM}。${sizeRelation}。`,
      codePanel: 'rehash',
      codeLines: [1, 2, 3, 4],
    })

    for (let i = 0; i < oldM; i++) {
      const entry = oldBuckets[i]
      if (entry.key === null) continue
      const k = entry.key
      const home = posMod(k, M)
      let s = home
      const probed: number[] = []
      while (buckets[s].key !== null) {
        probed.push(s)
        s = (s + 1) % M
      }
      probed.push(s)
      buckets[s].key = k
      buckets[s].used = true
      updateBucketState(buckets[s])
      U++
      migratedIndices.push(i)

      pushStep({
        opIndex,
        opLabel: `rehash(${oldM} → ${newM})`,
        opKind: 'rehash',
        targetKey: k,
        homeBucket: home,
        sPtr: s,
        rPtr: null,
        phase: 'rehash-move',
        probedIndices: probed,
        activeIndex: s,
        oldTable: {
          M: oldM,
          buckets: cloneBuckets(oldBuckets),
          migratingIndex: i,
          migratedIndices: [...migratedIndices],
        },
        caption: `旧表 ${i} 号桶中的 ${k} 还有效。按新表长 ${M} 计算，起点是 ${k} 对 ${M} 取模得到的 ${home}。从这里找第一个空位，放进 ${s} 号桶。`,
        codePanel: 'rehash',
        codeLines: [5, 6],
      })
    }

    U = N
    pushStep({
      opIndex,
      opLabel: `rehash(${oldM} → ${newM})`,
      opKind: 'rehash',
      sPtr: null,
      rPtr: null,
      phase: 'rehash-done',
      probedIndices: [],
      activeIndex: null,
      outcome: 'rehashed',
      caption: `${N} 条有效记录都搬到了新表中。新表没有墓碑，曾用桶数 U 和有效记录数 N 又相等了。用 ${N} 除以容量 ${M}，装填率为 ${((N / M) * 100).toFixed(1)}%。`,
      codePanel: 'rehash',
      codeLines: [7],
    })
  }

  ops.forEach((op, opIndex) => {
    const label = formatOpLabel(op)

    if (op.kind === 'get') {
      const { s, r, hit, probed } = runGetProbe(opIndex, 'get', label, op.key)
      pushStep({
        opIndex,
        opLabel: label,
        opKind: 'get',
        targetKey: op.key,
        homeBucket: posMod(op.key, M),
        sPtr: s,
        rPtr: r,
        phase: 'done',
        probedIndices: probed,
        activeIndex: r,
        outcome: hit ? 'hit' : 'miss',
        caption: hit
          ? `一共检查了 ${probed.length} 个桶，在 ${r} 号桶找到了 ${op.key}。查找只读取这条记录，两个计数都保持不变。`
          : `检查了 ${probed.length} 个桶，仍然没有找到 ${op.key}。代码用空指针 nullptr 表示这次查找没有结果。`,
        codePanel: 'get',
        codeLines: hit ? [4, 7] : [8],
      })
      return
    }

    if (op.kind === 'remove') {
      const { s, r, hit, probed } = runGetProbe(opIndex, 'remove', label, op.key)
      if (!hit) {
        pushStep({
          opIndex,
          opLabel: label,
          opKind: 'remove',
          targetKey: op.key,
          homeBucket: posMod(op.key, M),
          sPtr: s,
          rPtr: r,
          phase: 'done',
          probedIndices: probed,
          activeIndex: r,
          outcome: 'miss',
          caption: `表里没有 ${op.key}，这次删除直接返回 false。原来各个桶的状态保持不变。`,
          codePanel: 'remove',
          codeLines: [2],
        })
        return
      }

      buckets[r].key = null
      // used[r] intentionally remains true
      updateBucketState(buckets[r])
      N--

      pushStep({
        opIndex,
        opLabel: label,
        opKind: 'remove',
        targetKey: op.key,
        homeBucket: posMod(op.key, M),
        sPtr: s,
        rPtr: r,
        phase: 'done',
        probedIndices: probed,
        activeIndex: r,
        outcome: 'removed',
        caption: `删去 ${r} 号桶里的 ${op.key}，有效记录数 N 减到 ${N}。把这个桶标成“已删”，以后查找还可以经过这里。它仍算曾经用过，所以 U 保持 ${U}。`,
        codePanel: 'remove',
        codeLines: [3, 4],
      })
      return
    }

    if (op.kind === 'put') {
      const { s, r, hit, probed } = runGetProbe(opIndex, 'put', label, op.key)
      if (hit) {
        pushStep({
          opIndex,
          opLabel: label,
          opKind: 'put',
          targetKey: op.key,
          homeBucket: posMod(op.key, M),
          sPtr: s,
          rPtr: r,
          phase: 'done',
          probedIndices: probed,
          activeIndex: r,
          outcome: 'duplicate',
          caption: `在 ${r} 号桶里已经找到了 ${op.key}。这张表每个键只存一份，因此保留原记录，插入返回 false。`,
          codePanel: 'put',
          codeLines: [2],
        })
        return
      }

      const reusedTombstone = buckets[s].used
      buckets[s].key = op.key
      N++
      if (!reusedTombstone) {
        buckets[s].used = true
        U++
      }
      updateBucketState(buckets[s])

      const willRehash = U * 2 > M
      pushStep({
        opIndex,
        opLabel: label,
        opKind: 'put',
        targetKey: op.key,
        homeBucket: posMod(op.key, M),
        sPtr: s,
        rPtr: r,
        phase: 'apply',
        probedIndices: probed,
        activeIndex: s,
        outcome: 'inserted',
        caption: reusedTombstone
          ? `把 ${op.key} 放进 s 记下的 ${s} 号桶。原来这里有一个删除标记，现在又有了有效记录。N 增加到 ${N}，这个桶早已计入 U，所以 U 仍为 ${U}。`
          : `把 ${op.key} 写入 ${s} 号桶。这是它第一次被使用，有效记录数 N 和曾用桶数 U 各增加 1，分别变成 ${N} 和 ${U}。${willRehash ? '曾用桶已超过一半，下一步要重散列。' : ''}`,
        codePanel: 'put',
        codeLines: willRehash ? [3, 4, 5] : [3, 4, 6],
      })

      if (willRehash) {
        runRehash(opIndex, `${M} 个桶里已有 ${U} 个用过，占 ${((U / M) * 100).toFixed(1)}%，超过了一半。`)
      }
      return
    }

    if (op.kind === 'rehash') {
      runRehash(opIndex, '这次操作要求清理墓碑。')
    }
  })

  return {
    steps,
    finalSnapshot: {
      M,
      N,
      U,
      buckets: cloneBuckets(buckets),
    },
  }
}

/** Cyclic-shift polynomial hashCode(char[]) using unsigned 32-bit arithmetic. */
export function cyclicShiftHashCode(str: string): {
  hash: number
  hex: string
  steps: { ch: string; code: number; afterShift: number; afterAdd: number }[]
} {
  let h = 0 >>> 0
  const steps: { ch: string; code: number; afterShift: number; afterAdd: number }[] = []
  for (let i = 0; i < str.length; i++) {
    const code = str.charCodeAt(i)
    const shifted = ((h << 5) | (h >>> 27)) >>> 0
    h = (shifted + code) >>> 0
    steps.push({ ch: str[i], code, afterShift: shifted, afterAdd: h })
  }
  return {
    hash: h,
    hex: '0x' + h.toString(16).toUpperCase().padStart(8, '0'),
    steps,
  }
}

/** Naive character sum hash (for contrast with cyclicShiftHashCode). */
export function naiveSumHashCode(str: string): number {
  let sum = 0
  for (let i = 0; i < str.length; i++) {
    sum += str.charCodeAt(i)
  }
  return sum
}

/** Birthday paradox collision probability P_M(n) = 1 - prod_{k=1}^{n-1}(1 - k/M). */
export function birthdayCollisionProb(M: number, n: number): number {
  if (n <= 1) return 0
  if (n > M) return 1
  let noCollision = 1
  for (let k = 1; k < n; k++) {
    noCollision *= 1 - k / M
  }
  return Math.max(0, Math.min(1, 1 - noCollision))
}

/** Expected probe lengths as functions of load factor lambda in (0, 1). */
export function expectedProbes(lambda: number): {
  linearSucc: number
  linearUnsucc: number
  uniformSucc: number
  uniformUnsucc: number
  chainingSucc: number
  chainingUnsucc: number
} {
  const l = Math.max(0.01, Math.min(0.95, lambda))
  const inv = 1 / (1 - l)
  return {
    linearSucc: 0.5 * (1 + inv),
    linearUnsucc: 0.5 * (1 + inv * inv),
    uniformSucc: (1 / l) * Math.log(inv),
    uniformUnsucc: inv,
    chainingSucc: 1 + l / 2,
    chainingUnsucc: l,
  }
}
