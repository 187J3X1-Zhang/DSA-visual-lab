export const SHELL_PRESETS = [
  {
    id: 'shell-worst',
    label: '经典交错用例（暴露 Shell 序列退化）',
    values: [11, 4, 14, 3, 10, 0, 15, 1, 9, 6, 8, 7, 13, 2, 12, 5],
  },
  {
    id: 'reversed',
    label: '完全逆序（16 元素）',
    values: [16, 15, 14, 13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1],
  },
  {
    id: 'nearly',
    label: '常规乱序（15 元素）',
    values: [14, 6, 11, 2, 15, 8, 3, 12, 5, 9, 1, 13, 7, 4, 10],
  },
]
