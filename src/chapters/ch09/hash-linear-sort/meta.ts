export const meta = {
  id: 'hash-linear-sort',
  chapterId: 'ch09',
  section: '09-D1',
  codes: '09-D1 – D3',
  title: '最大缝隙、计数与基数排序',
  tagline: '按数值把元素放进桶里，既可以寻找最大的相邻间距，也可以确定排序位置。',
  keywords: 'counting radix maximum gap LSD 稳定排序 鸽巢',
  prereq: 'hash-lazy',
  complexity: [
    ['计数排序', 'O(n+K)', '键域大小 K'],
    ['基数排序', 'O(d(n+K))', 'd 趟稳定排序'],
  ],
}
