export const meta = {
  id: 'bst-ops',
  chapterId: 'ch06',
  section: '06-A1',
  codes: '06-A1 · B1–B3 · C1',
  title: '二叉搜索树的查找与删除',
  tagline: '从根开始查找一个数，再试着删掉根，看看剩下的节点怎样接回去。',
  keywords: 'BST binary search tree 后继 子承父业 李代桃僵',
  complexity: [
    ['查找与插删', 'O(h)', '树高 h 最坏为 n−1'],
    ['随机插入的期望高度', 'O(\\log n)', '互异键等概率排列'],
  ],
}
