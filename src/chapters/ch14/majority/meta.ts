export const meta = {
  id: 'majority',
  chapterId: 'ch14',
  section: '14-B1',
  codes: '14-B1',
  title: '多数元素与成对抵消',
  tagline: '让两个不同的数一对一抵消，找出可能占多数的值，再回到原数组验证。',
  keywords: 'majority Boyer Moore voting 众数 计数 投票',
  complexity: [
    ['两趟扫描', 'O(n)', '候选与验证'],
    ['辅助空间', 'O(1)', '候选值和计数'],
  ],
}
