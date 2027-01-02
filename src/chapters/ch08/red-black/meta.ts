export const meta = {
  id: 'red-black',
  chapterId: 'ch08',
  section: '08-C1',
  codes: '08-C1 – C3',
  title: '红黑树与 (2,4) 树',
  tagline: '把红节点和黑色父节点放在一起看，就能从多路树的角度理解旋转和染色。',
  keywords: 'red black tree RBTree (2,4) 2-3-4 RR BB 双红 双黑 黑高',
  prereq: 'b-tree',
  complexity: [
    ['查找与更新', 'O(\\log n)', '包含向上重染色'],
    ['旋转次数', 'O(1)', '单次标准插删'],
  ],
}
