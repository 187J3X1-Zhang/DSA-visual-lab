export const meta = {
  id: 'union-select',
  chapterId: 'ch14',
  section: '14-B2',
  codes: '14-B2',
  title: '两个有序数组的联合选取',
  tagline: '在两个有序数组里各画一道切口，找出它们合并后指定位置上的数。',
  keywords: 'union select 中位数 缝隙 双数组',
  prereq: 'bst-ops',
  complexity: [
    ['在短数组二分', 'O(\\log(1+\\min(m,n)))', '已排序输入'],
    ['辅助空间', 'O(1)', '只维护两个切口'],
  ],
}
