import type { AlgorithmMeta } from '../../types/curriculum';
import { KMPModule } from './modules/KMPModule';
import { BoyerMooreModule } from './modules/BoyerMooreModule';
import { KarpRabinModule } from './modules/KarpRabinModule';

export const CH13_ALGORITHMS: AlgorithmMeta[] = [
  {
    id: 'kmp-match',
    chapterId: 'ch13',
    sectionCode: '13-A · B1–B5',
    groupTitle: '13-A·B 蛮力与 KMP 算法',
    title: 'KMP、改进 next 与 2i−j',
    subtitle: '蛮力对比、next 递推构造（递增 vs 抄袭）与均摊 2n 双视角证明',
    coreIdea:
      '利用模式串前缀的自匹配结构预先构造 next 表，失配时主串指针永不回退；再结合避免同字符二过的改进 next 表与 2i − j 势能 / 左移记账证明，确保严格 O(n + m) 时间。',
    status: 'ready',
    interactiveMode: 'interactive',
    complexityHighlights: [
      { label: '匹配时间 O(n)', formula: 'O(n)' },
      { label: '势能上界 2n − 1', formula: 'k = 2i - j' },
      { label: '辅助空间 O(m)', formula: 'O(m)' },
    ],
    component: KMPModule,
  },
  {
    id: 'boyer-moore',
    chapterId: 'ch13',
    sectionCode: '13-C1–C3 · D1–D3',
    groupTitle: '13-C·D Boyer-Moore 算法',
    title: 'Boyer-Moore 与 λ 相图',
    subtitle: '自右向左扫描、坏字符与好后缀双候选右移及字符集规模性能相图',
    coreIdea:
      '从模式串最右端向前比对，失配时在坏字符位移与好后缀位移中择大而行：大字母表下可达 O(n/m) 亚线性跨越，小字母表下也能凭借好后缀表守住 O(n + m) 最坏界。',
    status: 'ready',
    interactiveMode: 'interactive',
    complexityHighlights: [
      { label: '大字母表 O(n/m)', formula: 'O(n/m)' },
      { label: '最坏上界 O(n+m)', formula: 'O(n+m)' },
      { label: '性能相图 λ = 1/s', formula: '\\lambda = 1/|\\Sigma|' },
    ],
    component: BoyerMooreModule,
  },
  {
    id: 'karp-rabin',
    chapterId: 'ch13',
    sectionCode: '13-E1 – E3',
    groupTitle: '13-E Karp-Rabin 算法',
    title: 'Karp-Rabin 指纹与位宽',
    subtitle: '多项式散列指纹、O(1) 滑动更新、伪命中核对与 64 位位宽实验',
    coreIdea:
      '将子串映射为 R 进制整数并模质数 M 压缩入单机器字长，借相邻窗口的递推关系在 O(1) 时间内更新指纹，指纹吻合时再逐字符核对，兼顾实现简洁与期望线性效率。',
    status: 'ready',
    interactiveMode: 'interactive',
    complexityHighlights: [
      { label: '期望时间 O(n+m)', formula: 'O(n+m)' },
      { label: '滚动更新 O(1)', formula: 'O(1)' },
      { label: '64 位字长与对数代价', formula: 'm\\log_2|\\Sigma|' },
    ],
    component: KarpRabinModule,
  },
];
