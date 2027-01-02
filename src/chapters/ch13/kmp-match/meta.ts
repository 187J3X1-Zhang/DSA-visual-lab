export const meta = {
  id: 'kmp-match',
  chapterId: 'ch13',
  section: '13-A',
  codes: '13-A · B1–B5',
  title: 'KMP 匹配与 next 表',
  tagline: '一次失配以后，利用刚刚匹配好的片段，让主串指针留在原地继续比较。',
  keywords: 'KMP Knuth Morris Pratt BF 失配 前缀 后缀 nextval',
  complexity: [
    ['匹配与预处理', 'O(n+m)', '主串长 n 模式长 m'],
    ['辅助空间', 'O(m)', '存储 next 表'],
  ],
}
