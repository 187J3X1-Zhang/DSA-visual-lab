export type BucketState = 'empty' | 'tombstone' | 'occupied';

export interface HashBucket {
  index: number;
  key: number | null;
  used: boolean;
  state: BucketState;
}

export interface HashTableSnapshot {
  M: number;
  N: number;
  U: number;
  buckets: HashBucket[];
}

export type HashOp =
  | { kind: 'put'; key: number }
  | { kind: 'get'; key: number }
  | { kind: 'remove'; key: number }
  | { kind: 'rehash' };

export type HashCodePanelKey = 'get' | 'put' | 'remove' | 'rehash';

export interface HashLazyStep {
  opIndex: number;
  opLabel: string;
  opKind: 'init' | 'get' | 'put' | 'remove' | 'rehash';
  targetKey?: number;
  homeBucket?: number;
  M: number;
  N: number;
  U: number;
  buckets: HashBucket[];
  sPtr: number | null;
  rPtr: number | null;
  phase: 'ready' | 'phase1' | 'phase2' | 'apply' | 'done' | 'rehash-alloc' | 'rehash-move' | 'rehash-done';
  probedIndices: number[];
  activeIndex: number | null;
  outcome?: 'hit' | 'miss' | 'inserted' | 'duplicate' | 'removed' | 'rehashed';
  oldTable?: {
    M: number;
    buckets: HashBucket[];
    migratingIndex: number | null;
    migratedIndices: number[];
  };
  caption: string;
  codePanel: HashCodePanelKey;
  codeLines: number[];
}

export interface HashScenarioPreset {
  id: string;
  label: string;
  hint: string;
  initialM: number;
  seedKeys?: number[];
  ops: HashOp[];
}

export const HASHTABLE_CODE: Record<HashCodePanelKey, string[]> = {
  get: [
    'template <typename K, typename V> Entry<K,V>* Hashtable<K,V>::get( K k ) {',
    '   for ( _s = hashCode(k) % M; ht[_s]; _s = (_s + 1) % M ) // 阶段 1：停在首个空桶或故居',
    '      if ( k == ht[_s]->key )',
    '         return ht[_r = _s]; // 第一阶段直接命中',
    '   for ( _r = _s; used[_r]; _r = (_r + 1) % M ) // 阶段 2：越过故居继续探测',
    '      if ( ht[_r] && (k == ht[_r]->key) )',
    '         return ht[_r]; // 第二阶段命中',
    '   return nullptr; // 终止于第一所空宅 [_r]，探测失败',
    '} // 沿试探链对每个桶至多检查一次',
  ],
  put: [
    'template <typename K, typename V> bool Hashtable<K,V>::put( K k, V v ) {',
    '   get(k); if ( ht[_r] ) return false; // 若已有相同关键码则放弃插入',
    '   ht[_s] = new Entry<K,V>(k, v); N++; // 写入第一个可用空位 [_s]',
    '   if ( !used[_s] ) { used[_s] = true; U++; } // 若占用的是空宅则 U 自增',
    '   if ( U * 2 > M ) rehash(); // 有效装填因子 U/M 超过 50% 时触发重散列',
    '   return true;',
    '}',
  ],
  remove: [
    'template <typename K, typename V> bool Hashtable<K,V>::remove( K k ) {',
    '   get(k); if ( !ht[_r] ) return false; // 先定位目标词条',
    '   delete ht[_r]; ht[_r] = nullptr; N--; // 仅清空指针，保留 used[_r] 为 true',
    '   return true; // 原桶转为故居（墓碑），不断裂后续试探链',
    '}',
  ],
  rehash: [
    'template <typename K, typename V> void Hashtable<K,V>::rehash() {',
    '   Entry<K,V>** ht0 = ht; Rank M0 = M; M = primeNLT( 4 * N ); // 新表长取不小于 4N 的素数',
    '   ht = new Entry<K,V>*[M]; memset( ht, 0, sizeof(Entry<K,V>*) * M );',
    '   delete[] used; used = new bool[M]; memset( used, 0, sizeof(bool) * M );',
    '   for ( Rank i = 0; i < M0; i++ ) // 逐一将原表存活词条重新散列至新表',
    '      if ( ht0[i] ) { get( ht0[i]->key ); ht[_s] = ht0[i]; used[_s] = true; }',
    '   U = N; delete[] ht0; // 所有故居标记清零，释放旧桶数组',
    '} // 若删除频繁导致 N 很小，新表容量可能不扩反缩',
  ],
};

export const HASH_LAZY_PRESETS: HashScenarioPreset[] = [
  {
    id: 'three-states',
    label: '三态流转与单趟查找',
    hint: '演示冲突落桶、懒惰删除留下故居、双阶段 get 越过故居，以及 put 复用故居而不增加 U',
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
    hint: '表长 M = 5 时插入第 3 个词条使 U/M = 3/5 > 50%，触发 rehash 扩容至 primeNLT(4N) = 13',
    initialM: 5,
    ops: [
      { kind: 'put', key: 7 },
      { kind: 'put', key: 12 },
      { kind: 'put', key: 2 },
    ],
  },
  {
    id: 'tombstone-shrink',
    label: '墓碑堆积触发重散列（甚至缩容 13 → 11）',
    hint: '表中原有 6 项，删除 5 项留下大量故居，再插入 1 项落入空宅使 U/M = 7/13 > 50%，触发 rehash 反而缩容至 primeNLT(4×2) = 11 并彻底清除墓碑',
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
];

export function isPrime(n: number): boolean {
  if (n < 2) return false;
  if (n === 2) return true;
  if (n % 2 === 0) return false;
  for (let d = 3; d * d <= n; d += 2) {
    if (n % d === 0) return false;
  }
  return true;
}

/** Smallest prime >= max(5, c), matching primeNLT(max(DEFAULT_SIZE, m)). */
export function primeNLT(c: number, minSize = 5): number {
  let x = Math.max(minSize, Math.ceil(c));
  while (!isPrime(x)) x++;
  return x;
}

function makeBuckets(M: number): HashBucket[] {
  return Array.from({ length: M }, (_, index) => ({
    index,
    key: null,
    used: false,
    state: 'empty' as BucketState,
  }));
}

function cloneBuckets(buckets: HashBucket[]): HashBucket[] {
  return buckets.map((b) => ({ ...b }));
}

function updateBucketState(b: HashBucket): void {
  if (b.key !== null) {
    b.state = 'occupied';
  } else if (b.used) {
    b.state = 'tombstone';
  } else {
    b.state = 'empty';
  }
}

export function createEmptySnapshot(M: number): HashTableSnapshot {
  return {
    M,
    N: 0,
    U: 0,
    buckets: makeBuckets(M),
  };
}

/** Build a silent initial state by applying seedKeys without emitting intermediate steps. */
export function buildSeededSnapshot(initialM: number, seedKeys: number[]): HashTableSnapshot {
  const state = createEmptySnapshot(initialM);
  for (const key of seedKeys) {
    const M = state.M;
    const home = ((key % M) + M) % M;
    let s = home;
    let found = false;
    while (state.buckets[s].key !== null) {
      if (state.buckets[s].key === key) {
        found = true;
        break;
      }
      s = (s + 1) % M;
    }
    if (!found) {
      let r = s;
      while (state.buckets[r].used) {
        if (state.buckets[r].key === key) {
          found = true;
          break;
        }
        r = (r + 1) % M;
      }
    }
    if (!found) {
      state.buckets[s].key = key;
      state.N++;
      if (!state.buckets[s].used) {
        state.buckets[s].used = true;
        state.U++;
      }
      updateBucketState(state.buckets[s]);
    }
  }
  return state;
}

export function formatOpLabel(op: HashOp): string {
  switch (op.kind) {
    case 'put':
      return `put(${op.key})`;
    case 'get':
      return `get(${op.key})`;
    case 'remove':
      return `remove(${op.key})`;
    case 'rehash':
      return 'rehash()';
  }
}

function posMod(k: number, m: number): number {
  return ((k % m) + m) % m;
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
  let M = initial.M;
  let N = initial.N;
  let U = initial.U;
  let buckets = cloneBuckets(initial.buckets);

  const steps: HashLazyStep[] = [];

  const pushStep = (partial: Omit<HashLazyStep, 'M' | 'N' | 'U' | 'buckets'>) => {
    steps.push({
      ...partial,
      M,
      N,
      U,
      buckets: cloneBuckets(buckets),
    });
  };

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
        ? `散列表已按素数容量 M = ${M} 初始化完成，当前所有桶均处于「空宅 x」状态，N = 0、U = 0。`
        : `散列表容量 M = ${M}，当前已有 N = ${N} 个存活词条、U = ${U} 个曾用桶。接下来逐步观察各操作如何维护三态标记。`,
    codePanel: 'get',
    codeLines: [],
  });

  const runGetProbe = (
    opIndex: number,
    opKind: 'get' | 'put' | 'remove',
    opLabel: string,
    key: number,
  ): { s: number; r: number; hit: boolean; probed: number[] } => {
    const home = posMod(key, M);
    const probed: number[] = [];
    let s = home;

    // Phase 1: walk occupied buckets until hit or first empty/tombstone bucket
    while (buckets[s].key !== null) {
      probed.push(s);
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
          caption: `执行 get(${key}) 第一阶段：起点 hash(${key}) mod ${M} = ${home}，在桶 [${s}] 直接比对命中关键码 ${key}，令 _r = _s = ${s} 返回。`,
          codePanel: 'get',
          codeLines: [2, 3, 4],
        });
        return { s, r: s, hit: true, probed };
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
        caption: `执行 get(${key}) 第一阶段：检查桶 [${s}]，当前为非空桶（键 ${buckets[s].key} ≠ ${key}），_s 沿线性试探链右移至桶 [${(s + 1) % M}]。`,
        codePanel: 'get',
        codeLines: [2, 3],
      });
      s = (s + 1) % M;
    }

    // Stopped at first empty or tombstone bucket _s
    probed.push(s);
    const sIsTombstone = buckets[s].used;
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
        caption: `第一阶段停在「空宅 x」桶 [${s}]（used[${s}] = false），第二阶段条件不成立随即结束：确认表中不含关键码 ${key}，且 _s = _r = ${s} 指向第一个可用空位。`,
        codePanel: 'get',
        codeLines: [2, 5, 8],
      });
      return { s, r: s, hit: false, probed };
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
      caption: `第一阶段暂停于桶 [${s}]：这是一所「故居 +」（ht[${s}] 为空但 used[${s}] = true）。_s 记下这个首个可插入空位，交由 _r 进入第二阶段继续向后探测。`,
      codePanel: 'get',
      codeLines: [2, 5],
    });

    // Phase 2: _r scans forward while used[_r] is true
    let r = s;
    let firstPhase2Check = true;
    while (buckets[r].used) {
      if (!firstPhase2Check) {
        probed.push(r);
      }
      firstPhase2Check = false;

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
          caption: `第二阶段命中：_r 越过前方的故居后，在桶 [${r}] 找到目标关键码 ${key}。整趟探测从未回头重复访问任何桶。`,
          codePanel: 'get',
          codeLines: [5, 6, 7],
        });
        return { s, r, hit: true, probed };
      }

      const nextR = (r + 1) % M;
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
            ? `第二阶段继续：桶 [${r}] 是「故居 +」（used[${r}] = true），试探链并未中断，_r 保持 _s = ${s} 不动，继续向桶 [${nextR}] 探测。`
            : `第二阶段继续：桶 [${r}] 存放关键码 ${buckets[r].key} ≠ ${key}，_r 继续向前探测桶 [${nextR}]。`,
        codePanel: 'get',
        codeLines: [5, 6],
      });
      r = nextR;
    }

    if (!probed.includes(r)) {
      probed.push(r);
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
          ? `探测终止于「空宅 x」桶 [${r}]（used[${r}] = false）：确认表中不存在关键码 ${key}，且 _s = _r = ${s} 指向第一个可用空位。`
          : `探测终止于「空宅 x」桶 [${r}]（used[${r}] = false）：确认表中不存在关键码 ${key}，同时 _s 仍稳稳指着沿途遇到的首个「故居 +」桶 [${s}]，方便后续插入直接复用。`,
      codePanel: 'get',
      codeLines: [5, 8],
    });

    return { s, r, hit: false, probed };
  };

  const runRehash = (opIndex: number, reasonText: string) => {
    const oldM = M;
    const oldBuckets = cloneBuckets(buckets);
    const newM = primeNLT(4 * N, 5);
    const migratedIndices: number[] = [];

    const sizeRelation =
      newM > oldM
        ? `容量从 ${oldM} 扩容至 ${newM}`
        : newM < oldM
          ? `由于大量词条已被删除（仅剩 N = ${N}），新表容量从 ${oldM} 收缩至 ${newM}`
          : `新表容量保持为 ${newM}，但所有历史故居将被彻底清理`;

    M = newM;
    buckets = makeBuckets(newM);
    U = 0;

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
      caption: `${reasonText}触发重散列：按 primeNLT(4 × N) = primeNLT(${4 * N}) = ${newM} 分配全新桶数组与全零 used[] 标记，${sizeRelation}。`,
      codePanel: 'rehash',
      codeLines: [1, 2, 3, 4],
    });

    for (let i = 0; i < oldM; i++) {
      const entry = oldBuckets[i];
      if (entry.key === null) continue;
      const k = entry.key;
      const home = posMod(k, M);
      let s = home;
      const probed: number[] = [];
      while (buckets[s].key !== null) {
        probed.push(s);
        s = (s + 1) % M;
      }
      probed.push(s);
      buckets[s].key = k;
      buckets[s].used = true;
      updateBucketState(buckets[s]);
      U++;
      migratedIndices.push(i);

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
        caption: `迁移旧表桶 [${i}] 中的存活词条 ${k}：按新表长 ${M} 重新计算 ${k} mod ${M} = ${home}，落入新表桶 [${s}]。旧表中的所有「故居 +」会被直接跳过丢弃。`,
        codePanel: 'rehash',
        codeLines: [5, 6],
      });
    }

    U = N;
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
      caption: `重散列完成：旧表已释放，现表长 M = ${M}，存活词条 N = ${N}，已用桶数 U = ${U}（墓碑归零），装填因子降至 ${((N / M) * 100).toFixed(1)}%。`,
      codePanel: 'rehash',
      codeLines: [7],
    });
  };

  ops.forEach((op, opIndex) => {
    const label = formatOpLabel(op);

    if (op.kind === 'get') {
      const { s, r, hit, probed } = runGetProbe(opIndex, 'get', label, op.key);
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
          ? `get(${op.key}) 结束：成功返回桶 [${r}] 中的词条，共探测 ${probed.length} 个桶。`
          : `get(${op.key}) 结束：返回空指针 nullptr，共探测 ${probed.length} 个桶。`,
        codePanel: 'get',
        codeLines: hit ? [4, 7] : [8],
      });
      return;
    }

    if (op.kind === 'remove') {
      const { s, r, hit, probed } = runGetProbe(opIndex, 'remove', label, op.key);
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
          caption: `remove(${op.key}) 结束：表中未找到关键码 ${op.key}，无需删除，返回 false。`,
          codePanel: 'remove',
          codeLines: [2],
        });
        return;
      }

      buckets[r].key = null;
      // used[r] intentionally remains true
      updateBucketState(buckets[r]);
      N--;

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
        caption: `执行懒惰删除 remove(${op.key})：清空桶 [${r}] 的词条指针并令 N 减为 ${N}，但保留 used[${r}] = true（U 维持 ${U} 不变）。桶 [${r}] 变为「故居 +」，保证穿过它的其他试探链不会断裂。`,
        codePanel: 'remove',
        codeLines: [3, 4],
      });
      return;
    }

    if (op.kind === 'put') {
      const { s, r, hit, probed } = runGetProbe(opIndex, 'put', label, op.key);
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
          caption: `put(${op.key}) 结束：桶 [${r}] 中已存在相同关键码 ${op.key}，词典禁止重复键，直接返回 false。`,
          codePanel: 'put',
          codeLines: [2],
        });
        return;
      }

      const reusedTombstone = buckets[s].used;
      buckets[s].key = op.key;
      N++;
      if (!reusedTombstone) {
        buckets[s].used = true;
        U++;
      }
      updateBucketState(buckets[s]);

      const willRehash = U * 2 > M;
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
          ? `写入 put(${op.key})：直接复用 _s 指向的「故居 +」桶 [${s}]，存活数 N 增至 ${N}，而该桶原本 used[${s}] 已为 true，因此 U 保持 ${U} 不变。`
          : `写入 put(${op.key})：写入 _s 指向的「空宅 x」桶 [${s}]，N 增至 ${N}，同时置 used[${s}] = true 使 U 增至 ${U}。${willRehash ? `此时 2U = ${2 * U} > M = ${M}，有效装填因子超过 50%，即将触发重散列。` : ''}`,
        codePanel: 'put',
        codeLines: willRehash ? [3, 4, 5] : [3, 4, 6],
      });

      if (willRehash) {
        runRehash(
          opIndex,
          `由于 U = ${U}、M = ${M} 满足 2U > M（有效装填因子 ${((U / M) * 100).toFixed(1)}% > 50%），`,
        );
      }
      return;
    }

    if (op.kind === 'rehash') {
      runRehash(opIndex, '手动请求清理墓碑并整理散列表，');
    }
  });

  return {
    steps,
    finalSnapshot: {
      M,
      N,
      U,
      buckets: cloneBuckets(buckets),
    },
  };
}

/** Cyclic-shift polynomial hashCode(char[]) using unsigned 32-bit arithmetic. */
export function cyclicShiftHashCode(str: string): {
  hash: number;
  hex: string;
  steps: { ch: string; code: number; afterShift: number; afterAdd: number }[];
} {
  let h = 0 >>> 0;
  const steps: { ch: string; code: number; afterShift: number; afterAdd: number }[] = [];
  for (let i = 0; i < str.length; i++) {
    const code = str.charCodeAt(i);
    const shifted = (((h << 5) | (h >>> 27)) >>> 0);
    h = (shifted + code) >>> 0;
    steps.push({ ch: str[i], code, afterShift: shifted, afterAdd: h });
  }
  return {
    hash: h,
    hex: '0x' + h.toString(16).toUpperCase().padStart(8, '0'),
    steps,
  };
}

/** Naive character sum hash (for contrast with cyclicShiftHashCode). */
export function naiveSumHashCode(str: string): number {
  let sum = 0;
  for (let i = 0; i < str.length; i++) {
    sum += str.charCodeAt(i);
  }
  return sum;
}

/** Birthday paradox collision probability P_M(n) = 1 - prod_{k=1}^{n-1}(1 - k/M). */
export function birthdayCollisionProb(M: number, n: number): number {
  if (n <= 1) return 0;
  if (n > M) return 1;
  let noCollision = 1;
  for (let k = 1; k < n; k++) {
    noCollision *= 1 - k / M;
  }
  return Math.max(0, Math.min(1, 1 - noCollision));
}

/** Expected probe lengths as functions of load factor lambda in (0, 1). */
export function expectedProbes(lambda: number): {
  linearSucc: number;
  linearUnsucc: number;
  uniformSucc: number;
  uniformUnsucc: number;
  chainingSucc: number;
  chainingUnsucc: number;
} {
  const l = Math.max(0.01, Math.min(0.95, lambda));
  const inv = 1 / (1 - l);
  return {
    linearSucc: 0.5 * (1 + inv),
    linearUnsucc: 0.5 * (1 + inv * inv),
    uniformSucc: (1 / l) * Math.log(inv),
    uniformUnsucc: inv,
    chainingSucc: 1 + l / 2,
    chainingUnsucc: l,
  };
}
