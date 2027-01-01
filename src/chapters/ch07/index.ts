import type { AlgorithmMeta } from '../../types/curriculum';
import { IntervalSegmentModule } from './modules/IntervalSegmentModule';
import { RangeTreeModule } from './modules/RangeTreeModule';
import { KdTreeModule } from './modules/KdTreeModule';

export const CH07_ALGORITHMS: AlgorithmMeta[] = [
  {
    id: 'interval-segment',
    chapterId: 'ch07',
    sectionCode: '07-A · B',
    groupTitle: '07-A·B 一维穿刺查询',
    title: '区间树与线段树（1D 穿刺）',
    subtitle: '中位线三分外向内列表对比端点离散化贪心向上合并',
    coreIdea:
      '针对静态区间集的穿刺查询，区间树通过中位线三分与外向内有序表实现 O(n) 空间与 O(r + log n) 查询；线段树则将端点离散化为初级区间并贪心向上合并，以 O(n log n) 空间支持单路径查询。',
    status: 'ready',
    interactiveMode: 'interactive',
    complexityHighlights: [
      { label: '查询 O(r + log n)', formula: 'O(r + \\log n)' },
      { label: '区间树空间 O(n)', formula: 'O(n)' },
      { label: '线段树每层 ≤ 4 节点', formula: 'O(n\\log n)' },
    ],
    component: IntervalSegmentModule,
  },
  {
    id: 'range-tree',
    chapterId: 'ch07',
    sectionCode: '07-C1 – C4',
    groupTitle: '07-C 范围树',
    title: '范围树与分散级联',
    subtitle: '1D 叶向 BBST 规范子树 → 2D MLST → 分散级联捷径指针',
    coreIdea:
      '先利用叶向平衡搜索树的双藤蔓在 O(log n) 时间内锁定规范子树而不展开叶子，再为每棵子树关联 y-有序向量构成多层搜索树，最后借助分散级联捷径指针省去重复二分，将二维范围查询降至 O(r + log n)。',
    status: 'ready',
    interactiveMode: 'interactive',
    complexityHighlights: [
      { label: '2D 分散级联', formula: 'O(r + \\log n)' },
      { label: '双重计数空间', formula: 'O(n\\log n)' },
      { label: 'd 维范围树', formula: 'O(r + \\log^{d-1} n)' },
    ],
    component: RangeTreeModule,
  },
  {
    id: 'kd-tree',
    chapterId: 'ch07',
    sectionCode: '07-D1 – D3',
    groupTitle: '07-D kd-树',
    title: 'kd-树、包围盒与 O(√n)',
    subtitle: '交替中位数剖分、紧致包围盒早停剪枝与由祖及孙递推分析',
    coreIdea:
      '通过垂直与水平交替的中位数线递归剖分平面，以严格 O(n) 空间组织二维及高维点集；查询时借助三种递归基与紧致包围盒提前剪枝，并通过跨两层的由祖及孙递推证明 O(r + √n) 上界。',
    status: 'ready',
    interactiveMode: 'interactive',
    complexityHighlights: [
      { label: '线性空间 O(n)', formula: 'O(n)' },
      { label: '2D 查询 O(r + √n)', formula: 'O(r + \\sqrt{n})' },
      { label: 'd 维 O(n^(1−1/d))', formula: 'O(r + n^{1-1/d})' },
    ],
    component: KdTreeModule,
  },
];
