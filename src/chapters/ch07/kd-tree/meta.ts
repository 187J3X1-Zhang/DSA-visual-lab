export const meta = {
  id: 'kd-tree',
  chapterId: 'ch07',
  section: '07-D1',
  codes: '07-D1 – D3',
  title: 'kd 树与包围盒剪枝',
  tagline: '把平面分成越来越小的区域，利用查询框与区域的位置关系跳过整棵子树。',
  keywords: 'kd-tree k-d kdtree bbox bounding box 四叉树 由祖及孙 剪枝',
  prereq: 'range-tree',
  complexity: [
    ['二维范围报告', 'O(\\sqrt n+k)', '平衡且交替切分'],
    ['树结构空间', 'O(n)', '每点一叶'],
  ],
}
