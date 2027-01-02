export const meta = {
  id: 'boyer-moore',
  chapterId: 'ch13',
  section: '13-C1',
  codes: '13-C1–C3 · D1–D3',
  title: 'Boyer–Moore 匹配',
  tagline: '从模式串的右端往左比较，看看一次失配能帮我们排除多少个起点。',
  keywords: 'BM boyer moore bc gs ss 坏字符 好后缀',
  prereq: 'kmp-match',
  complexity: [
    ['仅坏字符最坏', 'O(nm)', '主串长 n 模式长 m'],
    ['表空间', 'O(m+\\lvert\\Sigma\\rvert)', '模式与字母表'],
  ],
}
