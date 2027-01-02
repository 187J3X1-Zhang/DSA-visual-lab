export const meta = {
  id: 'tournament-dary',
  chapterId: 'ch12',
  section: '12-C1',
  codes: '12-C1–C2 · 12-D',
  title: '胜者树、败者树与多叉堆',
  tagline: '换掉冠军后，沿着它参赛的路径重新比较，再看看每个节点多几个孩子会怎样。',
  keywords: 'tournament winner loser d-ary heap PFS 选拔树',
  prereq: 'binary-heap',
  complexity: [
    ['二叉重赛', 'O(\\log n)', '只改一条路径'],
    ['多叉下滤', 'O(d\\log_d n)', '每层至多检查 d 个孩子'],
  ],
}
