import type { AlgorithmMeta } from '../../types/curriculum';
import { BSTOperationsModule } from './modules/BSTOperationsModule';
import { AVLRebalanceModule } from './modules/AVLRebalanceModule';
import { AVLFibProofModule } from './modules/AVLFibProofModule';

export const CH06_ALGORITHMS: AlgorithmMeta[] = [
  {
    id: 'bst-ops',
    chapterId: 'ch06',
    sectionCode: '06-A1 · B1–B3 · C1',
    groupTitle: '06-A·B 二叉搜索树',
    title: 'BST 操作与树高退化',
    subtitle: '循关键码访问、子承父业与李代桃僵、全局顺序性与双随机树高模型',
    coreIdea:
      '依靠全局顺序性与中序单调性，二叉搜索树沿单一路径在 O(h) 时间内完成查找、插入与删除；但在有序或偏斜输入下树高会退化至 n − 1，从而引出平衡树的必要性。',
    status: 'ready',
    interactiveMode: 'interactive',
    complexityHighlights: [
      { label: '单次操作 O(h)', formula: 'O(h)' },
      { label: '随机排列插入', formula: '\\Theta(\\log n)' },
      { label: '随机组成拓扑', formula: '\\Theta(\\sqrt{n})' },
    ],
    component: BSTOperationsModule,
  },
  {
    id: 'avl-rebalance',
    chapterId: 'ch06',
    sectionCode: '06-C2 · D2–D5',
    groupTitle: '06-C·D AVL 平衡树',
    title: 'AVL (3+4-2) 重构与插删',
    subtitle: '平衡因子、zig/zag 旋转、connect342 统一重构与插删传播差异',
    coreIdea:
      '定位失衡祖先 g 及其两代较高后代 p、v，借助 (3+4-2) 统一重构用常数时间恢复局部平衡；插入至多一次旋转即可一揽子复衡，而删除可能触发沿祖先路径向上传播的 O(log n) 次旋转。',
    status: 'ready',
    interactiveMode: 'interactive',
    complexityHighlights: [
      { label: '单次重构 O(1)', formula: 'O(1)' },
      { label: '插入至多 1 旋', formula: '\\le 1' },
      { label: '删除最坏传播', formula: 'O(\\log n)' },
    ],
    component: AVLRebalanceModule,
  },
  {
    id: 'avl-fib-proof',
    chapterId: 'ch06',
    sectionCode: '06-D1',
    groupTitle: '06-C·D AVL 平衡树',
    title: 'AVL 树高与 Fibonacci 证明',
    subtitle: '极瘦树 fibAVL(h) 构造、删点降高验证与 1.44 log₂ n 树高上界',
    coreIdea:
      '固定树高 h 时节点最少的 AVL 树满足 S(h) = 1 + S(h − 1) + S(h − 2) = fib(h + 3) − 1，节点数随高度呈黄金比例指数增长，从而将任意 AVL 树的高度严格限制在 1.44 log₂ n 以内。',
    status: 'ready',
    interactiveMode: 'interactive',
    complexityHighlights: [
      { label: '最少节点递推', formula: '\\operatorname{fib}(h+3)-1' },
      { label: '树高严格上界', formula: '< 1.44\\log_2 n' },
      { label: '理想下界对比', formula: '\\lfloor\\log_2 n\\rfloor' },
    ],
    component: AVLFibProofModule,
  },
];
