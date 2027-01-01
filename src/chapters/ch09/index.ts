import type { AlgorithmMeta } from '../../types/curriculum';
import { HashTableLazyModule } from './modules/HashTableLazyModule';
import { CollisionProbingModule } from './modules/CollisionProbingModule';
import { LinearSortAppsModule } from './modules/LinearSortAppsModule';

export const CH09_ALGORITHMS: AlgorithmMeta[] = [
  {
    id: 'hash-lazy',
    chapterId: 'ch09',
    sectionCode: '09-A · B · C2–C4',
    groupTitle: '09-A·B·C 散列表核心',
    title: '封闭散列、懒惰删除与重散列',
    subtitle: '三态桶标记、单趟双阶段 get()、重散列与装填因子曲线',
    coreIdea:
      '借助 used[] 标记区分空宅、故居与非空三态，配合双指针 _s 与 _r 单趟完成查找与空位定位，并在有效装填因子 U/M 超过 50% 时重散列至 primeNLT(4N) 以维持分摊 O(1) 效率。',
    status: 'ready',
    interactiveMode: 'interactive',
    complexityHighlights: [
      { label: '期望操作 O(1)', formula: 'O(1)' },
      { label: '重散列阈值', formula: 'U/M \\le 0.5' },
      { label: '生日悖论与装填曲线', formula: 'P_M(n)' },
    ],
    component: HashTableLazyModule,
  },
  {
    id: 'collision-probing',
    chapterId: 'ch09',
    sectionCode: '09-C1 · C5 · C6',
    groupTitle: '09-A·B·C 散列表核心',
    title: '冲突排解与 4k+3 定理',
    subtitle: '五种冲突策略对比、聚集热力与模数时钟数论证明',
    coreIdea:
      '在同一关键码流上对比线性、平方、双向平方、双散列与独立链法，并借模数时钟与费马两平方和定理揭示为何双向平方试探当且仅当 M = 4k+3 为素数时能覆盖全部桶位。',
    status: 'ready',
    interactiveMode: 'interactive',
    complexityHighlights: [
      { label: '双向平方全覆盖', formula: 'M = 4k + 3' },
      { label: '平方试探前缀', formula: '\\lceil M/2 \\rceil' },
      { label: '模数时钟证明', formula: 'a^2 + b^2' },
    ],
    component: CollisionProbingModule,
  },
  {
    id: 'hash-linear-sort',
    chapterId: 'ch09',
    sectionCode: '09-D1 – D3',
    groupTitle: '09-D 散列与线性排序',
    title: '最大缝隙、计数与基数排序',
    subtitle: '鸽巢分桶求最大缝隙、逆向稳定计数排序与 LSD 多趟分桶',
    coreIdea:
      '利用散列分桶绕过两两比较：由鸽巢原理在 O(n) 内定位最大缝隙，借前缀和与逆向扫描实现稳定计数排序，并通过低位优先多趟分桶在常对数密度下实现线性时间整数排序。',
    status: 'ready',
    interactiveMode: 'interactive',
    complexityHighlights: [
      { label: 'MaxGap O(n)', formula: 'O(n)' },
      { label: '计数排序 O(n+M)', formula: 'O(n + M)' },
      { label: '基数排序 O(d(n+R))', formula: 'O(d(n+R))' },
    ],
    component: LinearSortAppsModule,
  },
];
