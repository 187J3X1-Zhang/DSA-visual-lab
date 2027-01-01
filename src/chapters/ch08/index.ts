import type { AlgorithmMeta } from '../../types/curriculum';
import { SplayTreeModule } from './modules/SplayTreeModule';
import { BTreeModule } from './modules/BTreeModule';
import { RedBlackModule } from './modules/RedBlackModule';
import { SkipListModule } from './modules/SkipListModule';

export const CH08_ALGORITHMS: AlgorithmMeta[] = [
  {
    id: 'splay-tree',
    chapterId: 'ch08',
    sectionCode: '08-A1 – A4',
    groupTitle: '08-A 伸展树',
    title: '伸展树与势能摊还分析',
    subtitle: '逐层 vs 双层伸展、LL/RR 路径折半与势能摊还 O(log n)',
    coreIdea:
      '利用数据访问局部性将刚访问节点伸展至树根；双层伸展在同侧三代（LL/RR）时先旋祖父再旋父亲，将长链折半折叠并经势能函数证明均摊复杂度为 O(log n)。',
    status: 'ready',
    interactiveMode: 'interactive',
    complexityHighlights: [
      { label: '均摊时间 O(log n)', formula: 'O(\\log n)' },
      { label: '势能摊还上界', formula: '1+3\\log_2 n' },
      { label: '零额外平衡字段', formula: 'O(1)' },
    ],
    component: SplayTreeModule,
  },
  {
    id: 'b-tree',
    chapterId: 'ch08',
    sectionCode: '08-B1 – B5',
    groupTitle: '08-B B-树',
    title: 'B-树上溢分裂与下溢合并',
    subtitle: '分级存储、多路 (a, b)-树、中位数上溢分裂与下溢借键/合并',
    coreIdea:
      '将多条关键码紧凑放入单个磁盘页以压低树高、减少外存 I/O；插入上溢时中位分裂上交，删除下溢时优先向富裕兄弟借键、否则合并，保持全部外部节点等深。',
    status: 'ready',
    interactiveMode: 'interactive',
    complexityHighlights: [
      { label: '树高下界', formula: '\\log_b(N+1)' },
      { label: '树高上界', formula: '\\log_{\\lceil b/2\\rceil}\\frac{N+1}{2}+1' },
      { label: '外存 I/O 次数', formula: 'O(\\log_b N)' },
    ],
    component: BTreeModule,
  },
  {
    id: 'red-black',
    chapterId: 'ch08',
    sectionCode: '08-C1 – C3',
    groupTitle: '08-C 红黑树',
    title: '红黑树与 (2,4) 树等价性',
    subtitle: '提升红节点映射 4 阶 B-树、RR-1/2、BB-1/2R/2B/3 与 O(1) 旋转',
    coreIdea:
      '把红节点提升至与黑父等高即得等价 (2,4) B-树；插入与删除分别通过双红与双黑修正维持黑平衡，全过程仅需 O(1) 次拓扑旋转与 O(log n) 次重染色。',
    status: 'ready',
    interactiveMode: 'interactive',
    complexityHighlights: [
      { label: '严格高度上界', formula: 'h < 2\\log_2(n+1)' },
      { label: '插入/删除旋转', formula: 'O(1)' },
      { label: '等价 (2,4) 树映射', formula: '(2,4)\\text{-Tree}' },
    ],
    component: RedBlackModule,
  },
  {
    id: 'skip-list',
    chapterId: 'ch08',
    sectionCode: '08-D1 – D3',
    groupTitle: '08-D 跳转表',
    title: '跳转表与概率复杂度',
    subtitle: 'Tower/Brick 塔砖架构、随机抛硬币建塔与期望 O(log n) 查找',
    coreIdea:
      '在有序链表之上叠加多层按概率 p 随机抽稀的快捷通道，无需树旋转即可实现动态增删，以期望 O(n) 空间获得高概率 O(log n) 树高与期望 O(log n) 查找时间。',
    status: 'ready',
    interactiveMode: 'interactive',
    complexityHighlights: [
      { label: '期望查找时间', formula: 'O(\\log n)' },
      { label: '期望总空间', formula: '\\frac{n}{1-p}' },
      { label: '高概率树高界', formula: 'P(h\\ge 3\\log_{1/p} n)\\le 1/n^2' },
    ],
    component: SkipListModule,
  },
];
