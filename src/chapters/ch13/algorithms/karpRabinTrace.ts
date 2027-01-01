export interface AlphabetEncoding {
  radix: number;
  label: string;
  toDigit: (ch: string) => number;
}

export interface RollDetail {
  outChar: string;
  outVal: number;
  inChar: string;
  inVal: number;
  oldHash: number;
  afterDrop: number;
  afterShift: number;
  newHash: number;
}

export interface WindowRecord {
  index: number;
  substring: string;
  hash: number;
  status: 'miss' | 'spurious' | 'match';
}

export interface KarpRabinStep {
  stepIndex: number;
  text: string[];
  pattern: string[];
  radix: number;
  radixLabel: string;
  modulus: number;
  highWeightS: number;
  hashP: number;
  hashT: number;
  exactP?: string;
  exactWindow?: string;
  windowStart: number;
  phase:
    | 'init'
    | 'compare-hash-miss'
    | 'compare-hash-hit'
    | 'verify-match-char'
    | 'spurious-hit'
    | 'roll-hash'
    | 'found'
    | 'not-found';
  verifyOffset?: number;
  verifiedCount: number;
  rollDetail?: RollDetail;
  hashChecks: number;
  charChecks: number;
  spuriousHits: number;
  windowHistory: WindowRecord[];
  codeLines: number[];
  caption: string;
  invariantText: string;
}

export interface ModulusBenchResult {
  modulus: number;
  isPrime: boolean;
  gcdWithR: number;
  highWeightS: number;
  windowsTested: number;
  spuriousHits: number;
  charChecks: number;
  empiricalHitRate: number;
  theoreticalRate: number;
  note: string;
}

export const KARP_RABIN_CODE: string[] = [
  'int match_KR(char* T, int n, char* P, int m) {',
  '  int S = 1; // 最高位权重 S = R^(m-1) mod M',
  '  for (int j = 1; j < m; j++) S = (R * S) % M;',
  '  int hashP = 0, hashT = 0; // O(m) 预处理初始指纹',
  '  for (int j = 0; j < m; j++) {',
  '    hashP = (hashP * R + DIGIT(P, j)) % M;',
  '    hashT = (hashT * R + DIGIT(T, j)) % M;',
  '  }',
  '  for (int i = 0; ; i++) {',
  '    if (hashT == hashP) // 指纹吻合时逐字符核对（check1by1）',
  '      if (check1by1(T, i, P, m)) return i;',
  '    if (i == n - m) return i + 1;',
  '    hashT = (hashT + (M - DIGIT(T, i) % M) * S) % M; // 剔除最高位',
  '    hashT = (hashT * R + DIGIT(T, i + m)) % M;       // 左移并纳入新位',
  '  }',
  '}',
];

function safeMod(val: number, modulus: number): number {
  return ((val % modulus) + modulus) % modulus;
}

export function detectAlphabet(textStr: string, patternStr: string): AlphabetEncoding {
  const combined = textStr + patternStr;
  if (/^[0-9]+$/.test(combined)) {
    return {
      radix: 10,
      label: '十进制数字（R = 10）',
      toDigit: (ch: string) => ch.charCodeAt(0) - 48,
    };
  }
  if (/^[A-Za-z]+$/.test(combined)) {
    return {
      radix: 26,
      label: '英文字母（R = 26）',
      toDigit: (ch: string) => ch.toUpperCase().charCodeAt(0) - 65,
    };
  }
  return {
    radix: 128,
    label: 'ASCII 字符集（R = 128）',
    toDigit: (ch: string) => (ch.codePointAt(0) ?? 0) % 128,
  };
}

function computeExactDecimalOrBase(chars: string[], encoding: AlphabetEncoding): string | undefined {
  if (chars.length > 10) return undefined;
  if (encoding.radix === 10) {
    return chars.join('');
  }
  let acc = 0n;
  const base = BigInt(encoding.radix);
  for (const ch of chars) {
    acc = acc * base + BigInt(encoding.toDigit(ch));
  }
  return acc.toString();
}

export function generateKarpRabinTrace(
  textStr: string,
  patternStr: string,
  rawModulus: number,
): KarpRabinStep[] {
  const text = Array.from(textStr);
  const pattern = Array.from(patternStr);
  const n = text.length;
  const m = pattern.length;
  const M = Math.max(2, Math.floor(rawModulus));
  if (n === 0 || m === 0 || m > n) return [];

  const encoding = detectAlphabet(textStr, patternStr);
  const R = encoding.radix;

  // Compute S = R^(m-1) mod M
  let S = 1 % M;
  for (let j = 1; j < m; j++) {
    S = safeMod(S * R, M);
  }

  // Initial hashes
  let hashP = 0;
  let hashT = 0;
  for (let j = 0; j < m; j++) {
    hashP = safeMod(hashP * R + encoding.toDigit(pattern[j]), M);
    hashT = safeMod(hashT * R + encoding.toDigit(text[j]), M);
  }

  const exactP = computeExactDecimalOrBase(pattern, encoding);
  const steps: KarpRabinStep[] = [];
  const windowHistory: WindowRecord[] = [];
  let hashChecks = 0;
  let charChecks = 0;
  let spuriousHits = 0;

  const cloneHistory = () => windowHistory.map((w) => ({ ...w }));

  steps.push({
    stepIndex: 0,
    text,
    pattern,
    radix: R,
    radixLabel: encoding.label,
    modulus: M,
    highWeightS: S,
    hashP,
    hashT,
    exactP,
    exactWindow: computeExactDecimalOrBase(text.slice(0, m), encoding),
    windowStart: 0,
    phase: 'init',
    verifiedCount: 0,
    hashChecks: 0,
    charChecks: 0,
    spuriousHits: 0,
    windowHistory: [],
    codeLines: [2, 3, 4, 5, 6, 7],
    caption: `初始化预处理：基数 R = ${R}，模数 M = ${M}。算得最高位权重 S = ${R}^${m - 1} mod ${M} = ${S}，模式串指纹 hash(P) = ${hashP}${
      exactP ? `（原数值 ${exactP} mod ${M}）` : ''
    }，首个窗口 T[0..${m - 1}] 指纹为 ${hashT}。`,
    invariantText: `模式指纹 hash(P) = ${hashP}，最高位模权重 S = ${S}，准备从窗口起点 0 开始滑动检测。`,
  });

  for (let i = 0; i <= n - m; i++) {
    const winChars = text.slice(i, i + m);
    const winStr = winChars.join('');
    const exactWin = computeExactDecimalOrBase(winChars, encoding);
    hashChecks++;

    if (hashT !== hashP) {
      windowHistory.push({ index: i, substring: winStr, hash: hashT, status: 'miss' });
      steps.push({
        stepIndex: steps.length,
        text,
        pattern,
        radix: R,
        radixLabel: encoding.label,
        modulus: M,
        highWeightS: S,
        hashP,
        hashT,
        exactP,
        exactWindow: exactWin,
        windowStart: i,
        phase: 'compare-hash-miss',
        verifiedCount: 0,
        hashChecks,
        charChecks,
        spuriousHits,
        windowHistory: cloneHistory(),
        codeLines: [9, 10],
        caption: `窗口 [${i}..${i + m - 1}] 子串 "${winStr}" 的指纹为 ${hashT}，与模式指纹 ${hashP} 不等。仅凭这一次整数比较即可直接排除该对齐位置，无需逐个核对字符。`,
        invariantText: `窗口起点 i = ${i}：hash(T) = ${hashT} ≠ hash(P) = ${hashP}，O(1) 快速排除。`,
      });
    } else {
      steps.push({
        stepIndex: steps.length,
        text,
        pattern,
        radix: R,
        radixLabel: encoding.label,
        modulus: M,
        highWeightS: S,
        hashP,
        hashT,
        exactP,
        exactWindow: exactWin,
        windowStart: i,
        phase: 'compare-hash-hit',
        verifiedCount: 0,
        hashChecks,
        charChecks,
        spuriousHits,
        windowHistory: cloneHistory(),
        codeLines: [10, 11],
        caption: `窗口 [${i}..${i + m - 1}] 子串 "${winStr}" 的指纹恰好等于 ${hashP}。由于取模压缩可能产生散列冲突，下面启动 check1by1 逐字符核对，确认是否为真正匹配。`,
        invariantText: `指纹命中（${hashT} = ${hashP}）：进入逐字符核对阶段。`,
      });

      let matchedAll = true;
      for (let j = 0; j < m; j++) {
        charChecks++;
        if (text[i + j] === pattern[j]) {
          steps.push({
            stepIndex: steps.length,
            text,
            pattern,
            radix: R,
            radixLabel: encoding.label,
            modulus: M,
            highWeightS: S,
            hashP,
            hashT,
            exactP,
            exactWindow: exactWin,
            windowStart: i,
            phase: 'verify-match-char',
            verifyOffset: j,
            verifiedCount: j + 1,
            hashChecks,
            charChecks,
            spuriousHits,
            windowHistory: cloneHistory(),
            codeLines: [11],
            caption: `核对第 ${j + 1} 对字符：T[${i + j}] = '${text[i + j]}' 与 P[${j}] = '${pattern[j]}' 相等，继续核对下一位。`,
            invariantText: `check1by1 进度：已确认 ${j + 1} / ${m} 个字符一致。`,
          });
        } else {
          matchedAll = false;
          spuriousHits++;
          windowHistory.push({ index: i, substring: winStr, hash: hashT, status: 'spurious' });
          steps.push({
            stepIndex: steps.length,
            text,
            pattern,
            radix: R,
            radixLabel: encoding.label,
            modulus: M,
            highWeightS: S,
            hashP,
            hashT,
            exactP,
            exactWindow: exactWin,
            windowStart: i,
            phase: 'spurious-hit',
            verifyOffset: j,
            verifiedCount: j,
            hashChecks,
            charChecks,
            spuriousHits,
            windowHistory: cloneHistory(),
            codeLines: [11],
            caption: `核对发现 T[${i + j}] = '${text[i + j]}' 与 P[${j}] = '${pattern[j]}' 不等。窗口 "${winStr}" 与模式串 "${patternStr}" 虽同余于 ${hashP}（mod ${M}），却并非同一子串，属于典型的散列冲突（伪命中），立即终止核对并继续右滑。`,
            invariantText: `伪命中确认：累计散列冲突 ${spuriousHits} 次，准备滚动更新指纹至下一窗口。`,
          });
          break;
        }
      }

      if (matchedAll) {
        windowHistory.push({ index: i, substring: winStr, hash: hashT, status: 'match' });
        steps.push({
          stepIndex: steps.length,
          text,
          pattern,
          radix: R,
          radixLabel: encoding.label,
          modulus: M,
          highWeightS: S,
          hashP,
          hashT,
          exactP,
          exactWindow: exactWin,
          windowStart: i,
          phase: 'found',
          verifiedCount: m,
          hashChecks,
          charChecks,
          spuriousHits,
          windowHistory: cloneHistory(),
          codeLines: [11],
          caption: `全部 ${m} 个字符核对通过，在文本串下标 ${i} 处找到真正的匹配。全程共检查 ${hashChecks} 个窗口指纹、发生 ${spuriousHits} 次伪命中、累计逐字符核对 ${charChecks} 次。`,
          invariantText: `匹配成功：起点 i = ${i}，伪命中 ${spuriousHits} 次，字符核对 ${charChecks} 次。`,
        });
        return steps;
      }
    }

    if (i === n - m) {
      break;
    }

    // O(1) Rolling Hash Update
    const outChar = text[i];
    const inChar = text[i + m];
    const outVal = encoding.toDigit(outChar);
    const inVal = encoding.toDigit(inChar);
    const oldHash = hashT;
    const afterDrop = safeMod(oldHash - outVal * S, M);
    const afterShift = safeMod(afterDrop * R, M);
    const newHash = safeMod(afterShift + inVal, M);
    hashT = newHash;

    const nextWinChars = text.slice(i + 1, i + 1 + m);
    steps.push({
      stepIndex: steps.length,
      text,
      pattern,
      radix: R,
      radixLabel: encoding.label,
      modulus: M,
      highWeightS: S,
      hashP,
      hashT: newHash,
      exactP,
      exactWindow: computeExactDecimalOrBase(nextWinChars, encoding),
      windowStart: i + 1,
      phase: 'roll-hash',
      verifiedCount: 0,
      rollDetail: {
        outChar,
        outVal,
        inChar,
        inVal,
        oldHash,
        afterDrop,
        afterShift,
        newHash,
      },
      hashChecks,
      charChecks,
      spuriousHits,
      windowHistory: cloneHistory(),
      codeLines: [13, 14],
      caption: `窗口右滑 1 格至 [${i + 1}..${i + m}]，执行 O(1) 滚动更新：先从旧指纹 ${oldHash} 减去移出高位 '${outChar}' 的贡献（${outVal} × ${S}）取模得 ${afterDrop}，再乘以基数 ${R} 取模得 ${afterShift}，最后加上新移入低位 '${inChar}'（数值 ${inVal}）取模得新指纹 ${newHash}。`,
      invariantText: `滚动公式：((${oldHash} − ${outVal}·${S})·${R} + ${inVal}) mod ${M} = ${newHash}。`,
    });
  }

  steps.push({
    stepIndex: steps.length,
    text,
    pattern,
    radix: R,
    radixLabel: encoding.label,
    modulus: M,
    highWeightS: S,
    hashP,
    hashT,
    exactP,
    windowStart: n - m,
    phase: 'not-found',
    verifiedCount: 0,
    hashChecks,
    charChecks,
    spuriousHits,
    windowHistory: cloneHistory(),
    codeLines: [12],
    caption: `已扫描全部 ${n - m + 1} 个对齐窗口，文本串中不存在模式串 "${patternStr}"。累计发生 ${spuriousHits} 次伪命中、执行 ${charChecks} 次字符核对。`,
    invariantText: `搜索结束：未命中，伪命中 ${spuriousHits} 次，字符核对 ${charChecks} 次。`,
  });

  return steps;
}

function gcd(a: number, b: number): number {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y !== 0) {
    const t = x % y;
    x = y;
    y = t;
  }
  return x;
}

function isPrimeNumber(num: number): boolean {
  if (num < 2) return false;
  for (let d = 2; d * d <= num; d++) {
    if (num % d === 0) return false;
  }
  return true;
}

/**
 * Deterministic modulus collision benchmark on a 600-digit decimal string (R = 10)
 * comparing prime moduli against composite moduli sharing factors with R = 10.
 */
export function runModulusCollisionBenchmark(moduli: number[]): ModulusBenchResult[] {
  const R = 10;
  const m = 5;
  const n = 600;
  // Deterministic pseudo-random decimal text with periodic tail digits mixed in
  let seed = 314159265;
  const digits = new Array<number>(n);
  for (let i = 0; i < n; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    digits[i] = (seed >>> 16) % 10;
  }
  // Pattern that ends in '84' and does not occur in digits
  const P = [1, 8, 2, 8, 4];
  // Guarantee no exact match so every hash hit is cleanly a spurious hit
  for (let i = 0; i <= n - m; i++) {
    let eq = true;
    for (let j = 0; j < m; j++) {
      if (digits[i + j] !== P[j]) {
        eq = false;
        break;
      }
    }
    if (eq) digits[i] = (digits[i] + 1) % 10;
  }

  // Also inject a few windows sharing the last two digits '84' to expose M=100 blindness
  for (let k = 15; k < n - m; k += 40) {
    digits[k + 3] = 8;
    digits[k + 4] = 4;
    if (digits[k] === 1 && digits[k + 1] === 8 && digits[k + 2] === 2) {
      digits[k] = 7;
    }
  }

  const windowsTested = n - m + 1;

  return moduli.map((M) => {
    let S = 1 % M;
    for (let j = 1; j < m; j++) S = safeMod(S * R, M);

    let hashP = 0;
    let hashT = 0;
    for (let j = 0; j < m; j++) {
      hashP = safeMod(hashP * R + P[j], M);
      hashT = safeMod(hashT * R + digits[j], M);
    }

    let spuriousHits = 0;
    let charChecks = 0;

    for (let i = 0; i <= n - m; i++) {
      if (hashT === hashP) {
        spuriousHits++;
        for (let j = 0; j < m; j++) {
          charChecks++;
          if (digits[i + j] !== P[j]) break;
        }
      }
      if (i < n - m) {
        hashT = safeMod(hashT - digits[i] * S, M);
        hashT = safeMod(hashT * R + digits[i + m], M);
      }
    }

    const g = gcd(M, R);
    const prime = isPrimeNumber(M);
    let note = '质数模数与基数互素，每位数字都参与散列，冲突率接近理论值 1/M。';
    if (S === 0) {
      note = `由于 M = ${M} 整除 R 的幂，高位权重 S = 0，前缀数字被完全抹去，只剩末尾数位参与哈希，冲突成倍暴增。`;
    } else if (g > 1) {
      note = `模数 M = ${M} 与基数 R = 10 有公因子 ${g}，低位分布信息退化，散列均匀性变差。`;
    } else if (M < 30) {
      note = `虽然是质数，但模数偏小（仅 ${M} 个桶），依据鸽巢与均匀分布，平均每 ${M} 个窗口就会撞车一次。`;
    }

    return {
      modulus: M,
      isPrime: prime,
      gcdWithR: g,
      highWeightS: S,
      windowsTested,
      spuriousHits,
      charChecks,
      empiricalHitRate: spuriousHits / windowsTested,
      theoreticalRate: 1 / M,
      note,
    };
  });
}
