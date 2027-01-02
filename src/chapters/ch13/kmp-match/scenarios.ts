export const MATCH_PRESETS = [
  {
    id: 'regress',
    label: '经典算例 · REGRESS',
    text: 'REGRESSREGRETS',
    pattern: 'REGRETS',
    hint: 'REGRE 的开头和结尾都是 RE。第一次失配时，看看 KMP 怎样利用已经比过的两个字符。',
  },
  {
    id: 'binary-counter',
    label: '改进反例 · 00001',
    text: '000100001',
    pattern: '00001',
    hint: '看主串下标 3 的那个 1。基础版会拿它和四个 0 依次比较，改进表能省去其中三次。',
  },
  {
    id: 'chinchilla',
    label: '经典算例 · CHINCHILLA',
    text: 'CHINCHIXCHINCHILLA',
    pattern: 'CHINCHILLA',
    hint: '读到 X 时，前面的 CHINCHI 已经匹配。它的末尾 CHI 恰好是模式串的开头。',
  },
  {
    id: 'ababac',
    label: '重叠前缀 · ABABAC',
    text: 'ABABABABABAC',
    pattern: 'ABABAC',
    hint: '每次遇到重复的 AB，留意主串指针的位置。切换到蛮力算法，再对照它回头走了多少步。',
  },
]
export const NEXT_PRESETS = [
  { id: 'mamammia', label: '经典算例 · MAMAMMIA', pattern: 'MAMAMMIA' },
  { id: '00001', label: '反例 · 00001', pattern: '00001' },
  { id: 'chinchilla', label: '经典算例 · CHINCHILLA', pattern: 'CHINCHILLA' },
  { id: 'ababac', label: '周期 · ABABAC', pattern: 'ABABAC' },
]
