import type { ChapterMeta } from '../types/curriculum';
import { CH06_ALGORITHMS } from '../chapters/ch06';
import { CH07_ALGORITHMS } from '../chapters/ch07';
import { CH08_ALGORITHMS } from '../chapters/ch08';
import { CH09_ALGORITHMS } from '../chapters/ch09';
import { CH12_ALGORITHMS } from '../chapters/ch12';
import { CH13_ALGORITHMS } from '../chapters/ch13';
import { CH14_ALGORITHMS } from '../chapters/ch14';

export const CURRICULUM: ChapterMeta[] = [
  {
    id: 'ch06',
    number: 6,
    title: '二叉搜索树',
    englishTitle: 'Binary Search Trees & AVL',
    inExamScope: true,
    status: 'ready',
    summary:
      'BST 查找/插入/删除与双随机树高模型、AVL 平衡因子与 (3+4-2) 统一重构、Fibonacci 树 O(log n) 树高上界证明。',
    algorithms: CH06_ALGORITHMS,
  },
  {
    id: 'ch07',
    number: 7,
    title: '搜索树应用',
    englishTitle: 'Interval, Segment, Range & kd-Trees',
    inExamScope: true,
    status: 'ready',
    summary:
      '一维穿刺查询（区间树与线段树）、范围树双藤蔓与分散级联、kd-树交替中位数剖分、包围盒剪枝与 O(√n) 证明。',
    algorithms: CH07_ALGORITHMS,
  },
  {
    id: 'ch08',
    number: 8,
    title: '高级搜索树',
    englishTitle: 'Splay, B-Tree, Red-Black Tree & SkipList',
    inExamScope: true,
    status: 'ready',
    summary:
      '伸展树双层伸展与势能摊还、多路平衡 B-树上溢分裂与下溢合并、红黑树与 (2,4) 树等价性、跳转表随机塔与概率复杂度。',
    algorithms: CH08_ALGORITHMS,
  },
  {
    id: 'ch09',
    number: 9,
    title: '词典与散列',
    englishTitle: 'Hash Tables, Probing & Linear Sorting Apps',
    inExamScope: true,
    status: 'ready',
    summary:
      '散列函数与懒惰删除三态桶、线性/平方/双向平方试探与 4k+3 数论证明、最大缝隙与计数/基数线性排序。',
    algorithms: CH09_ALGORITHMS,
  },
  {
    id: 'ch12',
    number: 12,
    title: '优先级队列',
    englishTitle: 'Binary Heaps, Tournament Trees, d-ary & Leftist Heaps',
    inExamScope: true,
    status: 'ready',
    summary:
      '完全二叉堆与 Floyd O(n) 建堆证明、胜者树与败者树对比、多叉堆图 PFS 自适应分叉度、左式堆沿藤融合与 NPL 上界。',
    algorithms: CH12_ALGORITHMS,
  },
  {
    id: 'ch13',
    number: 13,
    title: '串与模式匹配',
    englishTitle: 'String Pattern Matching (KMP, BM & Karp-Rabin)',
    inExamScope: true,
    status: 'ready',
    summary:
      '蛮力与 KMP 算法（next/改进 next 与 2i−j 双视角证明）、Boyer-Moore 坏字符/好后缀与 λ 相图、Karp-Rabin 滚动指纹与位宽代价。',
    algorithms: CH13_ALGORITHMS,
  },
  {
    id: 'ch14',
    number: 14,
    title: '排序与选取',
    englishTitle: 'Quicksort, Selection & Shellsort',
    inExamScope: true,
    status: 'ready',
    summary:
      '快速划分 LUG/DUP/LGU、Sedgewick 栈优化与后向分析、多数元素、联合选取、快速/线性选取（BFPRT）、希尔排序与定理 K。',
    algorithms: CH14_ALGORITHMS,
  },
];
