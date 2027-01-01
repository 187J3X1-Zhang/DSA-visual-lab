import type { AlgorithmMeta } from '../../types/curriculum';
import { PartitionModule } from './modules/PartitionModule';
import { QuickSortModule } from './modules/QuickSortModule';
import { MajorityModule } from './modules/MajorityModule';
import { UnionSelectModule } from './modules/UnionSelectModule';
import { QuickSelectModule } from './modules/QuickSelectModule';
import { LinearSelectModule } from './modules/LinearSelectModule';
import { ShellSortModule } from './modules/ShellSortModule';

export const CH14_ALGORITHMS: AlgorithmMeta[] = [
  {
    id: 'partition',
    chapterId: 'ch14',
    sectionCode: '14-A2 · A6 · A7',
    groupTitle: '14-A 快速排序',
    title: '快速划分（LUG / DUP / LGU）',
    subtitle: '选定轴点并一趟切分左右子区间',
    coreIdea:
      '先挑出一个参考值作为轴点，把比它小的挪到左边、比它大的挪到右边，最后将轴点放回交界处。通过对比 LUG、DUP、LGU 三种写法，理解重复元素为何会导致退化以及如何化解。',
    status: 'ready',
    interactiveMode: 'interactive',
    complexityHighlights: [
      { label: '单趟时间 O(n)', formula: 'O(n)' },
      { label: '就地空间 O(1)', formula: 'O(1)' },
      { label: '重复元素退化实验', formula: 'O(n\\log n)' },
    ],
    component: PartitionModule,
  },
  {
    id: 'quicksort',
    chapterId: 'ch14',
    sectionCode: '14-A3 · A4 · A5',
    groupTitle: '14-A 快速排序',
    title: '快排栈优化与后向分析',
    subtitle: '轴点调用树、最坏 O(log n) 栈深与期望比较次数证明',
    coreIdea:
      '把较长的子区间先压栈暂存、较短的优先处理，可以将最坏辅助栈空间稳定限制在 O(log n)；通过从排好序的结果倒推（后向分析），能直观得出期望比较次数 1.386 n log₂ n。',
    status: 'ready',
    interactiveMode: 'interactive',
    complexityHighlights: [
      { label: '最坏栈深 O(log n)', formula: 'O(\\log n)' },
      { label: '三者取中概率曲线', formula: '\\lambda(3-\\lambda^2)/2' },
      { label: '后向分析矩阵', formula: '1.386\\,n\\log_2 n' },
    ],
    component: QuickSortModule,
  },
  {
    id: 'majority',
    chapterId: 'ch14',
    sectionCode: '14-B1',
    groupTitle: '14-B 选取问题',
    title: '多数元素（前缀剪枝）',
    subtitle: '在无序数组中用 O(n) 时间与 O(1) 空间找出过半元素',
    coreIdea:
      '扫描时只要发现某段前缀中候选者与其他元素刚好一对一抵消，就可以整段剪除而不影响真多数元素的过半地位；只需两趟线性扫描即可筛选并验证。',
    status: 'ready',
    interactiveMode: 'interactive',
    complexityHighlights: [
      { label: '时间复杂度 O(n)', formula: 'O(n)' },
      { label: '辅助空间 O(1)', formula: 'O(1)' },
      { label: '前缀剪枝正确性证明', formula: '2s > n' },
    ],
    component: MajorityModule,
  },
  {
    id: 'union-select',
    chapterId: 'ch14',
    sectionCode: '14-B2',
    groupTitle: '14-B 选取问题',
    title: '联合选取（数轴双缝隙）',
    subtitle: '在两个有序数组中以对数时间找出合并后的第 k 号元素',
    coreIdea:
      '在两个有序数组中联动切分并始终保持左侧共 k 个元素，把两处切口放到同一根数轴上比较位置，通过折半收缩快速定位两缝隙相交点。',
    status: 'ready',
    interactiveMode: 'interactive',
    complexityHighlights: [
      { label: '对数时间复杂度', formula: 'O(\\log\\min(n_A,n_B))' },
      { label: '辅助空间 O(1)', formula: 'O(1)' },
      { label: '数轴双缝隙可视化', formula: 'k_a + k_b = k' },
    ],
    component: UnionSelectModule,
  },
  {
    id: 'quick-select',
    chapterId: 'ch14',
    sectionCode: '14-B3',
    groupTitle: '14-B 选取问题',
    title: '快速选取（QuickSelect）',
    subtitle: '单侧剪枝、先猜后证 T(n) < 4n 与随机实验验证',
    coreIdea:
      '借用快速排序的一趟划分，但划分后只沿着包含目标位置 k 的那一侧继续查找、抛弃另一侧，使期望总比较次数从 O(n log n) 降至线性 O(n)。',
    status: 'ready',
    interactiveMode: 'interactive',
    complexityHighlights: [
      { label: '期望时间 < 4n', formula: 'O(n)' },
      { label: '最坏时间 Ω(n²)', formula: '\\Omega(n^2)' },
      { label: '400 次随机实验', formula: '\\approx 3n' },
    ],
    component: QuickSelectModule,
  },
  {
    id: 'linear-select',
    chapterId: 'ch14',
    sectionCode: '14-B4',
    groupTitle: '14-B 选取问题',
    title: '线性选取（BFPRT）',
    subtitle: '每 5 个一组取中位数的中位数，保证最坏也是 O(n)',
    coreIdea:
      '不再靠随机挑轴点，而是将数组按每 5 个分列排序并递归求出“中位数的中位数” M。借二维网格可证明每轮至少排除四分之一元素，确保最坏情况也为线性时间。',
    status: 'ready',
    interactiveMode: 'interactive',
    complexityHighlights: [
      { label: '确定性最坏 O(n)', formula: 'O(n)' },
      { label: '二维网格淘汰证明', formula: '\\le 3n/4' },
      { label: 'Q=3 与 Q=5 阈值对比', formula: '1/Q+3/4<1' },
    ],
    component: LinearSelectModule,
  },
  {
    id: 'shell-sort',
    chapterId: 'ch14',
    sectionCode: '14-C1 · C2 · C3',
    groupTitle: '14-C 希尔排序',
    title: '希尔排序与增量序列',
    subtitle: '动态矩阵逐列插入排序、定理 K 与邮票问题分析',
    coreIdea:
      '把数组按递减间隔 d 排成矩阵逐列做插入排序，利用 Knuth 定理 K 叠加保持各趟有序性，并结合 Frobenius 邮票问题理解互素增量序列的复杂度差异。',
    status: 'ready',
    interactiveMode: 'interactive',
    complexityHighlights: [
      { label: 'PS 序列 O(n^1.5)', formula: 'O(n^{3/2})' },
      { label: 'Pratt O(n log²n)', formula: 'O(n\\log^2 n)' },
      { label: '邮票数轴与定理 K', formula: 'gh-g-h' },
    ],
    component: ShellSortModule,
  },
];
