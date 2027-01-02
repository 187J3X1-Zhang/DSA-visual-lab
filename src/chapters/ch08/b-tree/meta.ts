export const meta = {
  id: 'b-tree',
  chapterId: 'ch08',
  section: '08-B1',
  codes: '08-B1 – B5',
  title: 'B 树的分裂与合并',
  tagline: '一个节点可以存好几个有序的关键码。观察插入和删除怎样改变它们之间的分界。',
  keywords: 'B-tree BTree 多路搜索树 上溢 下溢 借键',
  prereq: 'bst-ops',
  complexity: [
    ['查找与更新的磁盘访问', 'O(\\log_m n)', 'm 阶且节点按页存放'],
    ['单节点搬移', 'O(m)', '数组存储关键码'],
  ],
}
