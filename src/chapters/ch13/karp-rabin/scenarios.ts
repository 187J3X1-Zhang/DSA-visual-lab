export const KR_PRESETS: {
  id: string
  label: string
  text: string
  pattern: string
  modulus: number
  hint: string
}[] = [
  {
    id: 'slide64-b',
    label: '经典算例 · 伪命中冲突',
    text: '27182818284590452',
    pattern: '18284',
    modulus: 97,
    hint: '71828 和 18284 除以 97 都余 48。看看指纹相同以后，逐字核对在哪一步发现了差别。',
  },
  {
    id: 'slide64-a',
    label: '经典算例 · 直接命中',
    text: '27182818284590452',
    pattern: '82818',
    modulus: 97,
    hint: '82818 除以 97 余 77。前三个窗口的指纹都不同，直到起点移到下标 3 才要核对原文。',
  },
  {
    id: 'composite-100',
    label: '只看末两位 · M = 100',
    text: '105295238527152',
    pattern: '7152',
    modulus: 100,
    hint: '对 100 取模只会留下末两位。先比较 1052 和 7152，再看哪个窗口真正匹配。',
  },
  {
    id: 'alpha-cat',
    label: '26 进制字母 · CAT',
    text: 'ABACABCATDOG',
    pattern: 'CAT',
    modulus: 97,
    hint: '把 A 编为 0、B 编为 1，依此类推。CAT 对应的三个数是 2、0、19，用 26 进制读就是 1371。',
  },
]
