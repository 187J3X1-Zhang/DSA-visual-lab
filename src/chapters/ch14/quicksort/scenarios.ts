export const QS_PRESETS = [
  {
    id: 'balanced',
    label: '常规乱序（14 元素）',
    values: [9, 3, 14, 1, 7, 12, 5, 11, 2, 8, 13, 4, 10, 6],
    strategy: 'median3',
  },
  {
    id: 'stress',
    label: '偏斜划分压力测试（16 元素）',
    values: [16, 15, 14, 13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1],
    strategy: 'worst',
  },
  {
    id: 'sorted',
    label: '已升序 + 首元素作轴点',
    values: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
    strategy: 'first',
  },
]
