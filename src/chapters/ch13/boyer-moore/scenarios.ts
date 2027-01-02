export const BM_PRESETS = [
  {
    id: 'catchhatch',
    label: '好后缀典例 · CATCHHATCH',
    text: 'XATCHCATCHHATCH',
    pattern: 'CATCHHATCH',
    hint: '右端的 ATCH 已经匹配。只看坏字符要移动 1 格，用上好后缀就能把前面的 ATCH 移过来，一次跨过 5 格。',
  },
  {
    id: 'lotus',
    label: '汉乐府 · 鱼戏莲叶北',
    text: '鱼戏莲叶东鱼戏莲叶西鱼戏莲叶北',
    pattern: '鱼戏莲叶北',
    hint: '“东”和“西”都没有出现在模式串里。右端读到它们时，整个模式串都可以移到这个字后面。',
  },
  {
    id: 'worst-bc',
    label: 'BC 退化 · 000…0 / 10000',
    text: '0000000000000',
    pattern: '10000',
    hint: '右边四个 0 每次都能匹配。切换两种规则，对照每次失配之后还要重比多少个 0。',
  },
  {
    id: 'jingye',
    label: '经典中文算例 · 非曰静也善故静也',
    text: '圣人之静也非曰静也善故静也',
    pattern: '非曰静也善故静也',
    hint: '模式串里有两处“静也”。右端两个字匹配后，可以把前面那一处移过来继续比较。',
  },
]
