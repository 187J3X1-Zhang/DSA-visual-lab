export type ProbingStrategy =
  | 'linear'
  | 'quadratic'
  | 'bidirectional'
  | 'double'
  | 'chaining';

export interface ProbeAttempt {
  step: number;        // 0-indexed attempt k
  bucket: number;
  offsetLabel: string; // e.g. '+0', '+1', '+4', '-4', '+1·h2'
  hitEmpty: boolean;
  revisited: boolean;
}

export interface ProbingTraceStep {
  strategy: ProbingStrategy;
  M: number;
  secondPrime: number;
  keyIndex: number;
  currentKey: number | null;
  homeBucket: number | null;
  h2Step: number | null;
  /** Open-addressing table: key or null per bucket */
  table: (number | null)[];
  /** Separate chaining lists per bucket */
  chains: number[][];
  /** Visit heat count per bucket across all operations so far */
  visitHeat: number[];
  /** Current key's probe chain up to this step */
  probePath: ProbeAttempt[];
  activeBucket: number | null;
  prevBucket: number | null;
  status: 'init' | 'probing' | 'placed' | 'cycle-trapped' | 'done';
  cycleBucket: number | null;
  unreachableBuckets: number[];
  totalProbes: number;
  insertedCount: number;
  failedCount: number;
  maxProbeLen: number;
  maxClusterRun: number;
  caption: string;
  codeLines: number[];
}

export interface StrategySummary {
  strategy: ProbingStrategy;
  label: string;
  formulaTex: string;
  totalProbes: number;
  avgProbes: number;
  maxProbeLen: number;
  insertedCount: number;
  failedCount: number;
  maxClusterRun: number;
}

export interface ProbingPreset {
  id: string;
  label: string;
  M: number;
  keys: number[];
  recommendedStrategy: ProbingStrategy;
  hint: string;
}

export const PROBING_STRATEGY_META: Record<
  ProbingStrategy,
  { label: string; shortLabel: string; formulaTex: string }
> = {
  linear: {
    label: '线性试探 (+k)',
    shortLabel: '线性试探',
    formulaTex: 'h_k(x) = (h(x) + k) \\bmod M',
  },
  quadratic: {
    label: '平方试探 (+k²)',
    shortLabel: '平方试探',
    formulaTex: 'h_k(x) = (h(x) + k^2) \\bmod M',
  },
  bidirectional: {
    label: '双向平方 (±⌈k/2⌉²)',
    shortLabel: '双向平方',
    formulaTex: 'h_k(x) = (h(x) \\pm \\lceil k/2 \\rceil^2) \\bmod M',
  },
  double: {
    label: '双散列 (+k·h₂)',
    shortLabel: '双散列',
    formulaTex: 'h_k(x) = (h_1(x) + k\\cdot h_2(x)) \\bmod M',
  },
  chaining: {
    label: '独立链法（开放散列）',
    shortLabel: '独立链法',
    formulaTex: '\\text{bucket}[h(x)].\\text{push}(x)',
  },
};

export const PROBING_CODE: Record<ProbingStrategy, string[]> = {
  linear: [
    'Rank probeLinear( K k, Rank M ) {',
    '   Rank home = hashCode(k) % M;',
    '   for ( Rank step = 0; step < M; step++ ) {',
    '      Rank r = ( home + step ) % M; // 步长恒为 +1，缓存局部性好',
    '      if ( !ht[r] || ht[r]->key == k ) return r;',
    '   }',
    '   return M; // 表满',
    '}',
  ],
  quadratic: [
    'Rank probeQuadratic( K k, Rank M ) {',
    '   Rank home = hashCode(k) % M;',
    '   for ( Rank step = 0; step < M; step++ ) {',
    '      Rank r = ( home + step * step ) % M; // 步长依次增加 1, 3, 5, 7...',
    '      if ( !ht[r] || ht[r]->key == k ) return r;',
    '   }',
    '   return M; // 若 M 非素数或装填因子 > 0.5，可能无法覆盖空桶',
    '}',
  ],
  bidirectional: [
    'Rank probeBiQuadratic( K k, Rank M ) {',
    '   Rank home = hashCode(k) % M;',
    '   if ( !ht[home] || ht[home]->key == k ) return home;',
    '   for ( Rank j = 1; j <= M / 2; j++ ) { // 正反交替按 ±j² 试探',
    '      Rank p = ( home + j * j ) % M;',
    '      if ( !ht[p] || ht[p]->key == k ) return p;',
    '      Rank q = ( (home - j * j) % M + M ) % M;',
    '      if ( !ht[q] || ht[q]->key == k ) return q;',
    '   }',
    '   return M; // 当且仅当 M = 4k+3 为素数时覆盖全部 M 个桶',
    '}',
  ],
  double: [
    'Rank probeDoubleHash( K k, Rank M, Rank R ) {',
    '   Rank h1 = k % M;',
    '   Rank h2 = R - ( k % R ); // R 为小于 M 的最大素数，确保 h2 ≠ 0',
    '   for ( Rank step = 0; step < M; step++ ) {',
    '      Rank r = ( h1 + step * h2 ) % M; // 不同键拥有各自的步长 h2',
    '      if ( !ht[r] || ht[r]->key == k ) return r;',
    '   }',
    '   return M;',
    '}',
  ],
  chaining: [
    'void insertChaining( K k, Rank M ) {',
    '   Rank b = hashCode(k) % M; // 仅计算一次桶下标',
    '   for ( auto& x : chains[b] ) // 遍历该桶对应的独立链表',
    '      if ( x == k ) return;',
    '   chains[b].push_back( k ); // 追加至链表尾部，无需占用其他桶',
    '}',
  ],
};

export const PROBING_PRESETS: ProbingPreset[] = [
  {
    id: 'clustered-11',
    label: '同余聚集流（M = 11）',
    M: 11,
    keys: [15, 26, 37, 48, 59, 16, 27],
    recommendedStrategy: 'linear',
    hint: '前 5 个键模 11 均余 4，直观对比线性试探的连续聚集与平方/双散列的跳跃分散效果',
  },
  {
    id: 'composite-trap',
    label: '合数表长陷阱（M = 12）',
    M: 12,
    keys: [0, 12, 24, 36, 48, 60],
    recommendedStrategy: 'quadratic',
    hint: 'M = 12 为合数，平方试探只能落入 {0, 1, 4, 9} 四个桶，第 5 个键便陷入循环失败',
  },
  {
    id: 'prime-4k1-trap',
    label: '4k+1 素数双向冲突（M = 13）',
    M: 13,
    keys: [0, 13, 26, 39, 52, 65, 78, 91],
    recommendedStrategy: 'bidirectional',
    hint: 'M = 13 = 4×3+1 时，+k² 与 -k² 捉对重合，双向平方最多仅能覆盖 7 个桶，第 8 个键无法插入',
  },
  {
    id: 'prime-4k3-full',
    label: '4k+3 素数全覆盖（M = 11）',
    M: 11,
    keys: [0, 11, 22, 33, 44, 55, 66, 77, 88],
    recommendedStrategy: 'bidirectional',
    hint: 'M = 11 = 4×2+3 时，双向平方试探正反两链零重叠，9 个同余键全部顺利安放',
  },
];

function isPrimeLocal(n: number): boolean {
  if (n < 2) return false;
  for (let d = 2; d * d <= n; d++) {
    if (n % d === 0) return false;
  }
  return true;
}

export function largestPrimeLessThan(M: number): number {
  for (let x = M - 1; x >= 2; x--) {
    if (isPrimeLocal(x)) return x;
  }
  return 2;
}

function posMod(a: number, m: number): number {
  return ((a % m) + m) % m;
}

function computeMaxClusterRun(table: (number | null)[]): number {
  const M = table.length;
  if (table.every((x) => x !== null)) return M;
  let best = 0;
  let cur = 0;
  for (let i = 0; i < 2 * M; i++) {
    if (table[i % M] !== null) {
      cur++;
      if (cur > best) best = cur;
    } else {
      cur = 0;
    }
  }
  return Math.min(best, M);
}

function probeOffsetFor(
  strategy: Exclude<ProbingStrategy, 'chaining'>,
  step: number,
  h2: number,
): { offset: number; label: string } {
  if (step === 0) return { offset: 0, label: '+0' };
  if (strategy === 'linear') {
    return { offset: step, label: `+${step}` };
  }
  if (strategy === 'quadratic') {
    return { offset: step * step, label: `+${step}²` };
  }
  if (strategy === 'bidirectional') {
    const j = Math.ceil(step / 2);
    const positive = step % 2 === 1;
    return {
      offset: positive ? j * j : -j * j,
      label: positive ? `+${j}²` : `−${j}²`,
    };
  }
  return { offset: step * h2, label: `+${step}×${h2}` };
}

export function generateProbingTrace(
  keys: number[],
  M: number,
  strategy: ProbingStrategy,
): ProbingTraceStep[] {
  const R = largestPrimeLessThan(M);
  const table: (number | null)[] = Array(M).fill(null);
  const chains: number[][] = Array.from({ length: M }, () => []);
  const visitHeat: number[] = Array(M).fill(0);
  const steps: ProbingTraceStep[] = [];

  let totalProbes = 0;
  let insertedCount = 0;
  let failedCount = 0;
  let maxProbeLen = 0;

  const snap = (
    partial: Omit<
      ProbingTraceStep,
      | 'strategy'
      | 'M'
      | 'secondPrime'
      | 'table'
      | 'chains'
      | 'visitHeat'
      | 'totalProbes'
      | 'insertedCount'
      | 'failedCount'
      | 'maxProbeLen'
      | 'maxClusterRun'
    >,
  ) => {
    steps.push({
      ...partial,
      strategy,
      M,
      secondPrime: R,
      table: [...table],
      chains: chains.map((c) => [...c]),
      visitHeat: [...visitHeat],
      totalProbes,
      insertedCount,
      failedCount,
      maxProbeLen,
      maxClusterRun:
        strategy === 'chaining'
          ? Math.max(0, ...chains.map((c) => c.length))
          : computeMaxClusterRun(table),
    });
  };

  snap({
    keyIndex: -1,
    currentKey: null,
    homeBucket: null,
    h2Step: null,
    probePath: [],
    activeBucket: null,
    prevBucket: null,
    status: 'init',
    cycleBucket: null,
    unreachableBuckets: [],
    caption: `准备在表长 M = ${M} 的散列表中依次插入 ${keys.length} 个关键码，当前冲突策略为「${PROBING_STRATEGY_META[strategy].label}」。`,
    codeLines: [1, 2],
  });

  for (let ki = 0; ki < keys.length; ki++) {
    const key = keys[ki];
    const home = posMod(key, M);

    if (strategy === 'chaining') {
      const chain = chains[home];
      const probeCount = chain.length + 1;
      totalProbes += probeCount;
      maxProbeLen = Math.max(maxProbeLen, probeCount);
      visitHeat[home]++;
      const existed = chain.includes(key);
      if (!existed) {
        chain.push(key);
        insertedCount++;
      }
      snap({
        keyIndex: ki,
        currentKey: key,
        homeBucket: home,
        h2Step: null,
        probePath: [
          {
            step: 0,
            bucket: home,
            offsetLabel: `链长 ${chain.length}`,
            hitEmpty: true,
            revisited: false,
          },
        ],
        activeBucket: home,
        prevBucket: null,
        status: 'placed',
        cycleBucket: null,
        unreachableBuckets: [],
        caption: existed
          ? `键 ${key} 映射至桶 [${home}]，遍历链表后发现已存在，跳过重复插入。`
          : `键 ${key} 经 ${key} mod ${M} = ${home} 直接进入桶 [${home}] 的独立链表尾部（本次遍历 ${probeCount} 个位置，链长增至 ${chain.length}），不会挤占其他桶。`,
        codeLines: [2, 3, 5],
      });
      continue;
    }

    const h2 = R - posMod(key, R);
    const seen = new Set<number>();
    const path: ProbeAttempt[] = [];
    let placed = false;

    const maxAttempts =
      strategy === 'bidirectional'
        ? 1 + 2 * Math.floor((M - 1) / 2)
        : strategy === 'quadratic'
          ? 1 + Math.floor(M / 2)
          : M;

    const computeUnreachable = (): number[] => {
      const reachable = new Set<number>();
      for (let t = 0; t < maxAttempts; t++) {
        const off = probeOffsetFor(strategy, t, h2).offset;
        reachable.add(posMod(home + off, M));
      }
      return Array.from({ length: M }, (_, i) => i).filter(
        (i) => table[i] === null && !reachable.has(i),
      );
    };

    for (let step = 0; step < maxAttempts; step++) {
      const { offset, label } = probeOffsetFor(strategy, step, h2);
      const bucket = posMod(home + offset, M);
      const prevBucket = path.length > 0 ? path[path.length - 1].bucket : null;
      const revisited = seen.has(bucket);

      // For linear / double hashing, the first revisit closes the entire cycle immediately
      if (revisited && (strategy === 'linear' || strategy === 'double')) {
        const unreachable = computeUnreachable();
        failedCount++;
        maxProbeLen = Math.max(maxProbeLen, path.length + 1);
        path.push({
          step,
          bucket,
          offsetLabel: label,
          hitEmpty: false,
          revisited: true,
        });
        snap({
          keyIndex: ki,
          currentKey: key,
          homeBucket: home,
          h2Step: strategy === 'double' ? h2 : null,
          probePath: [...path],
          activeBucket: bucket,
          prevBucket,
          status: 'cycle-trapped',
          cycleBucket: bucket,
          unreachableBuckets: unreachable,
          caption: `键 ${key}（起点 ${home}）在第 ${step + 1} 次试探（偏移 ${label}）重新落回已检查过的桶 [${bucket}]，陷入试探循环。尽管表中仍有 ${unreachable.length} 个空桶（${unreachable.map((x) => `[${x}]`).join('、')}），当前步长规则无法触及它们。`,
          codeLines: [7],
        });
        break;
      }

      seen.add(bucket);
      totalProbes++;
      visitHeat[bucket]++;

      if (table[bucket] === null || table[bucket] === key) {
        const isDup = table[bucket] === key;
        if (!isDup) {
          table[bucket] = key;
          insertedCount++;
        }
        path.push({
          step,
          bucket,
          offsetLabel: label,
          hitEmpty: true,
          revisited: false,
        });
        maxProbeLen = Math.max(maxProbeLen, path.length);
        placed = true;

        snap({
          keyIndex: ki,
          currentKey: key,
          homeBucket: home,
          h2Step: strategy === 'double' ? h2 : null,
          probePath: [...path],
          activeBucket: bucket,
          prevBucket,
          status: 'placed',
          cycleBucket: null,
          unreachableBuckets: [],
          caption:
            step === 0
              ? `键 ${key} 经 ${key} mod ${M} = ${home} 直接命中空桶 [${bucket}]，无冲突落位（探测 1 次）。`
              : `键 ${key} 经偏移 ${label} 跳至空桶 [${bucket}] 并成功放入，本次共探测 ${path.length} 次。`,
          codeLines: strategy === 'bidirectional' ? [4, 5, 6, 7, 8] : [4, 5],
        });
        break;
      }

      path.push({
        step,
        bucket,
        offsetLabel: label,
        hitEmpty: false,
        revisited,
      });

      snap({
        keyIndex: ki,
        currentKey: key,
        homeBucket: home,
        h2Step: strategy === 'double' ? h2 : null,
        probePath: [...path],
        activeBucket: bucket,
        prevBucket,
        status: 'probing',
        cycleBucket: revisited ? bucket : null,
        unreachableBuckets: [],
        caption: revisited
          ? `插入键 ${key}（起点 ${home}）：偏移 ${label} 再次落入本趟已探过的桶 [${bucket}]（与此前偏移发生模 ${M} 重合），浪费一次探测并继续尝试后续步长。`
          : `插入键 ${key}（起点 ${home}${strategy === 'double' ? `，步长 h₂ = ${h2}` : ''}）：偏移 ${label} 落到桶 [${bucket}]，该桶已被 ${table[bucket]} 占据，发生冲突并继续跳跃试探。`,
        codeLines: strategy === 'bidirectional' ? [4, 5, 7] : [3, 4],
      });
    }

    if (!placed && steps[steps.length - 1]?.status !== 'cycle-trapped') {
      const unreachable = computeUnreachable();
      failedCount++;
      maxProbeLen = Math.max(maxProbeLen, path.length);
      snap({
        keyIndex: ki,
        currentKey: key,
        homeBucket: home,
        h2Step: strategy === 'double' ? h2 : null,
        probePath: [...path],
        activeBucket: path.length > 0 ? path[path.length - 1].bucket : null,
        prevBucket: null,
        status: 'cycle-trapped',
        cycleBucket: path.length > 0 ? path[path.length - 1].bucket : null,
        unreachableBuckets: unreachable,
        caption:
          unreachable.length > 0
            ? `键 ${key}（起点 ${home}）已穷尽当前策略的全部 ${seen.size} 个可达桶位，但均已被占满。表中尚余 ${unreachable.length} 个空桶（${unreachable.map((x) => `[${x}]`).join('、')}）永远无法经由该试探链抵达。`
            : `键 ${key} 在尝试完全部 ${maxAttempts} 步后未找到空桶，散列表已满。`,
        codeLines: strategy === 'bidirectional' ? [10] : [7],
      });
    }
  }

  const avg = keys.length > 0 ? totalProbes / keys.length : 0;
  snap({
    keyIndex: keys.length,
    currentKey: null,
    homeBucket: null,
    h2Step: null,
    probePath: [],
    activeBucket: null,
    prevBucket: null,
    status: 'done',
    cycleBucket: null,
    unreachableBuckets: [],
    caption: `序列演示完毕：成功安放 ${insertedCount}/${keys.length} 个词条${failedCount > 0 ? `，另有 ${failedCount} 个词条因试探周期受限未能插入` : ''}，累计探测 ${totalProbes} 次（平均 ${avg.toFixed(2)} 次/键），最长单次探测 ${maxProbeLen} 步。`,
    codeLines: [],
  });

  return steps;
}

export function compareAllStrategies(keys: number[], M: number): StrategySummary[] {
  const list: ProbingStrategy[] = ['linear', 'quadratic', 'bidirectional', 'double', 'chaining'];
  return list.map((strategy) => {
    const tr = generateProbingTrace(keys, M, strategy);
    const last = tr[tr.length - 1];
    return {
      strategy,
      label: PROBING_STRATEGY_META[strategy].shortLabel,
      formulaTex: PROBING_STRATEGY_META[strategy].formulaTex,
      totalProbes: last.totalProbes,
      avgProbes: keys.length > 0 ? last.totalProbes / keys.length : 0,
      maxProbeLen: last.maxProbeLen,
      insertedCount: last.insertedCount,
      failedCount: last.failedCount,
      maxClusterRun: last.maxClusterRun,
    };
  });
}

/* ========================================================================== *
 * Number Theory Lab: Bidirectional Quadratic Probing (M = 4k+3 vs 4k+1)
 * ========================================================================== */

export type ClockModType = 'prime-4k3' | 'prime-4k1' | 'composite';

export interface ClockNodeInfo {
  residue: number;
  isOrigin: boolean;
  forwardKs: number[];  // k in [1..half] with +k^2 === residue (mod M)
  backwardKs: number[]; // k in [1..half] with -k^2 === residue (mod M)
  role: 'origin' | 'forward' | 'backward' | 'collision' | 'dead';
}

export interface FourK1ProofData {
  a: number;
  b: number;
  bInv: number;
  r: number; // r = a * b^-1 mod M, satisfying r^2 === -1 (mod M)
  pairs: { u: number; v: number; residue: number }[];
}

export interface ModularClockAnalysis {
  M: number;
  modType: ClockModType;
  halfLimit: number; // floor((M - 1) / 2)
  nodes: ClockNodeInfo[];
  coveredCount: number;
  deadResidues: number[];
  collisionResidues: number[];
  fourK1Proof: FourK1ProofData | null;
}

function modInverse(b: number, m: number): number {
  let t = 0;
  let newT = 1;
  let r = m;
  let newR = posMod(b, m);
  while (newR !== 0) {
    const q = Math.floor(r / newR);
    [t, newT] = [newT, t - q * newT];
    [r, newR] = [newR, r - q * newR];
  }
  return posMod(t, m);
}

/**
 * Analyze forward (+k^2 mod M) and backward (-k^2 mod M) coverage
 * for k = 1 .. prefixLimit (defaults to floor((M - 1) / 2)).
 */
export function analyzeModularClock(M: number, prefixLimit?: number): ModularClockAnalysis {
  const halfLimit = Math.floor((M - 1) / 2);
  const limit = prefixLimit === undefined ? halfLimit : Math.max(0, Math.min(halfLimit, prefixLimit));

  const prime = isPrimeLocal(M);
  const modType: ClockModType = !prime
    ? 'composite'
    : M % 4 === 3
      ? 'prime-4k3'
      : 'prime-4k1';

  const forwardMap = new Map<number, number[]>();
  const backwardMap = new Map<number, number[]>();
  for (let i = 0; i < M; i++) {
    forwardMap.set(i, []);
    backwardMap.set(i, []);
  }

  for (let k = 1; k <= limit; k++) {
    const fRes = posMod(k * k, M);
    const bRes = posMod(-(k * k), M);
    forwardMap.get(fRes)!.push(k);
    backwardMap.get(bRes)!.push(k);
  }

  const nodes: ClockNodeInfo[] = [];
  const deadResidues: number[] = [];
  const collisionResidues: number[] = [];

  for (let res = 0; res < M; res++) {
    const fKs = forwardMap.get(res)!;
    const bKs = backwardMap.get(res)!;
    let role: ClockNodeInfo['role'];
    if (res === 0) {
      role = fKs.length > 0 && bKs.length > 0 ? 'collision' : 'origin';
    } else if (fKs.length > 0 && bKs.length > 0) {
      role = 'collision';
      collisionResidues.push(res);
    } else if (fKs.length > 0) {
      role = 'forward';
    } else if (bKs.length > 0) {
      role = 'backward';
    } else {
      role = 'dead';
      deadResidues.push(res);
    }
    nodes.push({
      residue: res,
      isOrigin: res === 0,
      forwardKs: fKs,
      backwardKs: bKs,
      role,
    });
  }

  let fourK1Proof: FourK1ProofData | null = null;
  if (modType === 'prime-4k1') {
    let foundA = 1;
    let foundB = 1;
    outer: for (let a = 1; a * a < M; a++) {
      for (let b = a; a * a + b * b <= M; b++) {
        if (a * a + b * b === M) {
          foundA = a;
          foundB = b;
          break outer;
        }
      }
    }
    const bInv = modInverse(foundB, M);
    const r = posMod(foundA * bInv, M);
    const pairs: { u: number; v: number; residue: number }[] = [];
    for (let u = 1; u <= halfLimit; u++) {
      const rawV = posMod(u * r, M);
      const v = Math.min(rawV, M - rawV);
      pairs.push({
        u,
        v,
        residue: posMod(u * u, M),
      });
    }
    fourK1Proof = { a: foundA, b: foundB, bInv, r, pairs };
  }

  return {
    M,
    modType,
    halfLimit,
    nodes,
    coveredCount: M - deadResidues.length,
    deadResidues,
    collisionResidues,
    fourK1Proof,
  };
}
