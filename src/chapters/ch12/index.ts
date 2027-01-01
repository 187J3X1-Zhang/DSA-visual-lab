import type { AlgorithmMeta } from '../../types/curriculum';
import { BinaryHeapModule } from './modules/BinaryHeapModule';
import { TournamentDaryModule } from './modules/TournamentDaryModule';
import { LeftistHeapModule } from './modules/LeftistHeapModule';

export const CH12_ALGORITHMS: AlgorithmMeta[] = [
  {
    id: 'binary-heap',
    chapterId: 'ch12',
    sectionCode: '12-A · B1–B5',
    groupTitle: '12-A·B 完全二叉堆',
    title: '完全二叉堆与 Floyd 建堆',
    subtitle: '完全二叉树与向量同步映射、上滤/下滤、线性建堆与堆排序',
    coreIdea:
      '利用完全二叉树与连续向量的下标映射实现紧凑的大顶堆，通过上滤与下滤在对数时间内维护堆序性；改为自底向上按高度下滤（Floyd 建堆）即可把批量建堆降至 O(n)，并衍生出 O(1) 空间的就地堆排序。',
    status: 'ready',
    interactiveMode: 'interactive',
    complexityHighlights: [
      { label: '插入与删最大', formula: 'O(\\log n)' },
      { label: 'Floyd 建堆', formula: 'O(n)' },
      { label: '就地堆排序', formula: 'O(n\\log n)' },
    ],
    component: BinaryHeapModule,
  },
  {
    id: 'tournament-dary',
    chapterId: 'ch12',
    sectionCode: '12-C1–C2 · 12-D',
    groupTitle: '12-C·D 锦标赛树与多叉堆',
    title: '胜者树、败者树与多叉堆',
    subtitle: '每层 1 次比较的重赛机制与图 PFS 自适应最优分叉度分析',
    coreIdea:
      '胜者树与败者树将每层重赛的比较次数从二叉堆的 2 次降为 1 次，其中败者树只沿父链直上访存减半；多叉堆则通过增大分叉度压低树高加速上滤，在图 PFS 中取 d* ≈ e/n + 2 可兼顾稀疏图与稠密图的最优效率。',
    status: 'ready',
    interactiveMode: 'interactive',
    complexityHighlights: [
      { label: '败者树重赛', formula: '1\\text{ cmp/层}' },
      { label: 'd 叉堆上滤', formula: 'O(\\log_d n)' },
      { label: 'PFS 自适应最优', formula: 'O(e\\log_{e/n+2} n)' },
    ],
    component: TournamentDaryModule,
  },
  {
    id: 'leftist-heap',
    chapterId: 'ch12',
    sectionCode: '12-E1 – E4',
    groupTitle: '12-E 左式堆',
    title: '左式堆、NPL 与藤长上界',
    subtitle: '空节点路径长度、沿最右侧链二路归并、回溯翻转与操作规约',
    coreIdea:
      '左式堆放宽结构平衡而维持左倾性 npl(lc) ≥ npl(rc)，把最右侧链长度严格限制在 ⌊log₂(n+1)⌋ 以内；两堆融合只需沿右侧链二路归并再回溯翻转，并将插入与删最大操作全部统一规约为 O(log n) 的融合。',
    status: 'ready',
    interactiveMode: 'interactive',
    complexityHighlights: [
      { label: '两堆融合 meld', formula: 'O(\\log n)' },
      { label: '右侧链长度上界', formula: '\\lfloor\\log_2(n+1)\\rfloor' },
      { label: '插入与删除规约', formula: 'O(\\log n)' },
    ],
    component: LeftistHeapModule,
  },
];
