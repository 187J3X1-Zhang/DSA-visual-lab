# DSA Visual Lab 重设计开发方案（v2）

> 面向执行 agent 的施工说明。凡是本文写了具体数值、颜色、尺寸、文案规则的地方，**照抄执行，不要自行"优化"**。本文没写到的细节，按第 0 节的原则就近类比，仍拿不准就选更朴素的那一种。

---

## 0. 设计宗旨与五条硬原则

网站宗旨：**页面简约直白、解释详细易懂、可视化交互清晰直观**。落到执行上是下面五条，之后所有规范都从这里推出：

1. **界面无彩色，颜色只留给数据。** 界面框架（导航、按钮、卡片、标题）一律用黑白灰。屏幕上出现的彩色一定是在编码算法语义（例如 L 区、已排序、违例）。现在的页面满屏蓝色，颜色已经不再传达信息。
2. **看动画时，讲解、代码和控制都要同时在视野里。** 桌面端（≥1280px）做到画布、播放条、当前步讲解、代码同屏，不滚动。
3. **每一步都要讲清楚"发生了什么 + 为什么"，并带具体数值。** 例如"7 > 6，所以 7 归入右侧 G 区"，不能只写"继续扫描"。
4. **变化要看得见过程。** 元素移动、旋转、交换用补间动画（tween）表现，不能瞬间跳变；拖动进度条时则立即跳转，不播动画。
5. **一套组件，一份元数据，一条规则检查。** 之后的维护只允许"组合现有原语 + 写 trace + 写文案"，不允许每个模块重新发明配色、树渲染、箭头和控制条。

---

## 1. 现状审计（问题与证据）

### 1.1 视觉与排版

| # | 问题 | 证据 | 影响 |
|---|---|---|---|
| V1 | 全站正文、UI、SVG 文本都用 `Times New Roman + SimSun`（宋体） | [index.css](file:///d:/0%20Tsinghua%20Courses/DSA/DSA_visual_project/src/index.css) `--font-sans` 指向宋体 | 宋体在屏幕小字号下笔画细、发虚，像 Word 文档；按钮、标签的可读性差 |
| V2 | 改写了 Tailwind 字号语义（`text-xs` = 14px，`text-base` = 17.3px），html 又设成 16.5–17px | index.css `@theme` | 字号整体偏大，层级拉不开，信息密度低，页面越拉越长（划分页约 3.8 屏高） |
| V3 | 覆盖了 KaTeX 字体，换成 Cambria Math | index.css `.katex ...` | KaTeX 按自带字体度量排版，换字体后可能错位，而且 Cambria 只在 Windows 上有 |
| V4 | 蓝色同时承担品牌色、链接、选中态、L 区、指针、"good" 复杂度卡片；红色同时承担轴点、G 区、警告、红黑树红节点、"bad" 卡片 | [PointerArrow.tsx](file:///d:/0%20Tsinghua%20Courses/DSA/DSA_visual_project/src/components/common/PointerArrow.tsx) 中 `emerald` 映射成蓝、`amber` 映射成红；各模块硬编码十六进制颜色 1～138 处不等（红黑树 138、范围树 115、kd 树 100） | 颜色不再有语义，学习者分不清"红色"指什么；改一次配色要改 26 个文件 |
| V5 | 卡片层层嵌套：section 卡 → 舞台卡 → 内层白卡 → 徽标，每层都有边框和阴影 | [AlgorithmPageShell.tsx](file:///d:/0%20Tsinghua%20Courses/DSA/DSA_visual_project/src/components/common/AlgorithmPageShell.tsx) 加上各模块内部结构 | 视觉噪音大，真正的可视化被框线淹没 |
| V6 | 首页 hero 和侧栏顶部用深蓝渐变大色块 | DashboardHome、Sidebar | 占掉首屏约 1/4，不提供信息，风格偏"营销页" |

### 1.2 信息架构与导航

| # | 问题 | 证据 |
|---|---|---|
| N1 | 首页要点两次：先点章节卡，下方列表才切换，再点模块。7 张章节卡的摘要用 `line-clamp-2` 截断，而且满是术语（"双随机树高模型""由祖及孙"） | [DashboardHome.tsx](file:///d:/0%20Tsinghua%20Courses/DSA/DSA_visual_project/src/components/layout/DashboardHome.tsx) |
| N2 | 章节页只是占位：按钮写着"返回其他章节"，实际跳到 `ch06/bst-ops`，prop 名还叫 `onGoToCh14` | [App.tsx](file:///d:/0%20Tsinghua%20Courses/DSA/DSA_visual_project/src/App.tsx)、ChapterPlaceholder.tsx |
| N3 | 没有全局搜索、没有上一节/下一节、没有学习进度 | — |
| N4 | 同一个模块的标题在两处各写一份，而且不一致：注册表写"快速划分（LUG / DUP / LGU）"，页面写"快速划分三版本对比：LUG / DUP / LGU"；`sectionCode` 也重复写了两次 | ch14/index.ts 与 PartitionModule.tsx |
| N5 | 副标题用"·"把 4～6 个术语串在一起，中英混排（"Red-Black Tree · 提升红节点映射 4 阶 B-树 · RR-1/2 · BB-1/2R/2B/3 …"） | 各模块的 `subtitle` |

### 1.3 可视化与交互

| # | 问题 | 证据 |
|---|---|---|
| I1 | 步与步之间**瞬间跳变**。数组格按下标 `key={idx}` 渲染，元素移动时只是数字换了，看不到"飞过去"；树节点的 SVG 坐标也没有补间 | PartitionModule 瓦片用 `key={idx}`；RedBlackModule 直接改 `x/y` |
| I2 | 控制区在上（版本切换、预设、自定义输入、图例，共 4 行），画布在中，讲解在画布**下方**，播放条在讲解下方，代码面板**默认折叠**且在最下面（Partition 传了 `defaultOpen={false}`） | 截图：1440×900 下，能看到数组时就看不到代码，看到代码时数组已经滚出视野 |
| I3 | 播放条不支持键盘（空格、←/→）；进度条上没有阶段或关键事件标记；倍速不会保存 | [PlaybackBar.tsx](file:///d:/0%20Tsinghua%20Courses/DSA/DSA_visual_project/src/components/common/PlaybackBar.tsx) |
| I4 | 自定义输入不合法时什么也不发生，没有提示 | PartitionModule `handleCustomApply` |
| I5 | 预设按钮的解释放在 `title` tooltip 里，鼠标悬停才看得到，触屏上完全看不到 | PartitionModule `PRESETS[].hint` |
| I6 | 区间（L / U / G）用每格下方的小字母表示，要逐格读才能拼出整体格局；不变式只在文字里出现一次 | PartitionModule |
| I7 | "原理"和"复杂度证明"是与动画完全脱节的静态长文，学习者读到"难点二"时找不到对应的动画时刻 | AlgorithmPageShell 三段式 |
| I8 | 树渲染各写各的：BST/AVL 共用 `treeLayout`，区间树、kd 树、范围树、B 树、红黑树、伸展树、左式堆、多叉堆各自实现布局和渲染；全项目有 44 个各自定义的 `<marker>` 箭头 | grep 结果 |

### 1.4 工程与可维护性

| # | 问题 |
|---|---|
| E1 | 单个模块文件 459～1696 行（平均约 1100 行），把数据预设、渲染、解说文案、证明实验全塞在一个组件里；useState 多达 22 个 |
| E2 | 所有模块在注册表里被**同步 import**，首屏要加载全部 26 个模块 |
| E3 | 没有约束机制阻止新代码继续硬编码颜色或膨胀文件 |
| E4 | 值得保留：trace 生成器与 UI 解耦（`algorithms/*Trace.ts`），有 `verify-traces.ts` 校验，hash 路由，单文件离线构建。**这些保留并加强。** |

---

## 2. 新信息架构

### 2.1 路由

继续用 hash 路由（兼容 GitHub Pages 和单文件 HTML），增加查询参数：

```
#/                                   首页
#/ch14                               章节页
#/ch14/partition                     课程页（lesson）
#/ch14/partition?s=allequal&v=DUP&t=12   课程页 + 场景 + 变体 + 第 12 步（可分享）
#/_gallery                           组件陈列页（不出现在导航中，供开发者使用）
```

- `s` = scenario id，`v` = variant id，`t` = 步号（从 0 开始）。由 `useLabUrlState` 读写（见 5.3），用 `history.replaceState` 更新，**不产生**新的历史记录。
- 路由解析集中放在 `src/app/router.ts`，导出 `parseRoute()`、`buildHref()`、`navigate()`。任何组件都不要自己拼 hash 字符串。

### 2.2 页面清单

| 页面 | 作用 | 组成 |
|---|---|---|
| 首页 | 一屏看到全部 26 个模块，直接进入 | 顶栏、简短标题区、"继续学习"卡（有历史记录时显示）、按章分组的完整模块目录 |
| 章节页 | 本章导读，给出推荐学习顺序 | 章标题、3～5 句导读、模块卡按推荐顺序排列（带序号）、本章核心复杂度速查表 |
| 课程页 | 学习单个算法 | 见第 4 节 |
| 组件陈列页 | 开发者核对视觉效果 | 全部 token 与原语的各种状态 |

### 2.3 全局框架（App Shell）

- **顶栏**（高 52px，吸顶）：左侧是折叠侧栏按钮和站名 "DSA 可视化实验室"；中部是面包屑（第 14 章 排序 / 快速划分）；右侧依次是搜索框按钮（显示 `Ctrl K`）、键盘快捷键按钮 `?`、GitHub 图标、"下载离线版"图标（链接到单文件 HTML）。
- **侧栏**（宽 260px，吸顶，内部可滚动）：只放目录树。章节可折叠，当前章默认展开；访问过的模块在右侧显示 6px 实心灰点；当前模块左侧显示 2px 黑色竖条，背景为 `surface-2`。折叠状态保存在 localStorage。屏宽小于 1024px 时改为抽屉。
- **搜索弹窗**（`Ctrl/⌘ K` 或 `/` 打开）：在模块的标题、一句话简介、`keywords`（含英文名和别名，如 "BFPRT""中位数的中位数"）中做不区分大小写的子串匹配；结果按章分组，↑/↓ 选择，Enter 进入，Esc 关闭。不引入第三方库。
- **专注模式**（快捷键 `F` 或课程页工具栏按钮）：隐藏侧栏，顶栏收成 40px，给实验台腾出宽度。

---

## 3. 视觉设计系统

### 3.1 字体

把 index.css 的字体配置整段替换成下面这样。**不打包任何中文网络字体**（体积太大，也会破坏单文件构建）：

```css
@theme {
  --font-sans: "Inter", "PingFang SC", "HarmonyOS Sans SC", "Microsoft YaHei UI",
               "Microsoft YaHei", "Noto Sans CJK SC", "Source Han Sans SC", system-ui, sans-serif;
  --font-mono: "JetBrains Mono", "Cascadia Mono", "SF Mono", Consolas,
               "Microsoft YaHei UI", monospace;
}
```

- 删除 index.css 中所有 `.katex*` 字体覆盖，KaTeX 用自带字体。
- 删除 `@theme` 里对 `--text-*` 的全部改写，html 字号恢复为 16px。**Tailwind 的默认字号刻度语义不要改。**
- 所有数字（数组值、计数器、步号）加 `tabular-nums`，保证位数变化时不抖动。
- SVG 内文字统一用 `font-family: var(--font-sans)`；变量名、指针标签（lo、hi、next[j]）用 `var(--font-mono)`。

**字号层级**（只允许用这几档）：

| 用途 | Tailwind 类 | 字号/行高 | 字重 |
|---|---|---|---|
| 页面 H1（课程标题） | `text-[28px] leading-9` | 28/36 | 600 |
| 区块 H2（演示 / 原理 / 复杂度 / 易错点） | `text-xl` | 20/28 | 600 |
| 小节 H3（卡片标题） | `text-base` | 16/24 | 600 |
| 正文（讲解、原理） | `text-[15px] leading-7` | 15/28 | 400 |
| 次要说明 | `text-sm` | 14/20 | 400 |
| 标签、坐标轴、下标 | `text-xs` | 12/16 | 500 |
| 代码 | `text-[13px] leading-6 font-mono` | 13/24 | 400 |

中文正文每段不超过 5 行（约 150 字），超过就拆段或改成列表。

### 3.2 颜色 token（界面）

界面只用下面这些中性色，外加一种"墨色"作为强调：

```css
@theme {
  --color-bg:          #F7F7F5;  /* 页面底色：略暖的纸白 */
  --color-surface:     #FFFFFF;  /* 卡片、画布 */
  --color-surface-2:   #F1F1EE;  /* 分段控件底、代码底、hover */
  --color-surface-3:   #E8E8E4;  /* 按下态 */
  --color-line:        #E3E3DF;  /* 默认分隔线、边框 */
  --color-line-strong: #CBCBC5;  /* 输入框边框 */
  --color-ink:         #18181B;  /* 主文字、主按钮底色、选中指示条 */
  --color-ink-2:       #3F3F46;  /* 正文 */
  --color-ink-3:       #71717A;  /* 次要文字 */
  --color-ink-4:       #A1A1AA;  /* 占位符、禁用 */
  --color-callout-idea:    #FFFBEB; /* "关键点"提示框底色（极淡黄） */
  --color-callout-idea-bd: #FDE68A;
  --color-callout-warn:    #FEF2F2; /* "易错"提示框底色（极淡红） */
  --color-callout-warn-bd: #FECACA;
}
```

用法规则：
- 主按钮：`bg-ink text-white`，hover 时背景 `#27272A`。次按钮：`bg-surface border border-line text-ink`，hover 时 `bg-surface-2`。幽灵按钮：透明底，hover 时 `bg-surface-2`。
- 选中态（侧栏、分段控件、Tab）一律是"白底 + 轻阴影"或"黑色指示条"，**不用蓝色**。
- 链接：`text-ink underline decoration-line-strong underline-offset-4`，hover 时下划线变为 ink 色。
- 焦点环：`focus-visible:outline-2 outline-offset-2 outline-ink`。

### 3.3 颜色 token（可视化语义）

这是全站最重要的约定。**核心规则："填充色 = 类别，描边/外环 = 瞬时状态"。**

**填充类别（FillTone）**：

| token | 语义（通用含义） | fill | stroke | text | solid（实心/线条用） |
|---|---|---|---|---|---|
| `default` | 普通元素 | #FFFFFF | #A1A1AA | #18181B | #71717A |
| `a` | 第一类：左侧 / 较小 / L 区 / 命中区间 | #DBEAFE | #3B82F6 | #1E3A8A | #2563EB |
| `b` | 第二类：右侧 / 较大 / G 区 | #FFEDD5 | #F97316 | #7C2D12 | #EA580C |
| `key` | 特殊角色：轴点、目标、当前操作的主角 | #EDE9FE | #8B5CF6 | #4C1D95 | #7C3AED |
| `done` | 已完成 / 已就位 / 匹配成功 / 完全包含 | #DCFCE7 | #22C55E | #14532D | #16A34A |
| `muted` | 已排除 / 被剪枝 / 不相关 | #F4F4F5 | #D4D4D8 | #A1A1AA | #D4D4D8 |
| `error` | 违例 / 失配 / 冲突 / 伪命中 | #FEE2E2 | #EF4444 | #7F1D1D | #DC2626 |

**状态外环（StateRing）**：

| token | 画法 | 语义 |
|---|---|---|
| `focus` | 2.5px 墨色（#18181B）实线外环，与元素间隔 2px 白边；数组格额外上移 4px | 此刻正在处理的元素 |
| `compare` | 2px 墨色**虚线**外环（dash 4 3） | 与 focus 配对比较的另一方 |
| `violation` | 2.5px 红色（#DC2626）虚线外环，右上角加一个 14px 的红底白色"!"圆标 | 违反不变式 |

**瞬时效果**：
- `changed`：本步值或类别刚变化的元素，背景先变成 `#FDE68A`（琥珀 200），700ms 内渐回自身填充色。琥珀色**只**用于这种"刚刚变了"的闪烁。
- 指针：墨色箭头（1.75px）加白底墨框的圆角标签（mono 12px，600）。多个指针靠**标签文字**区分，不靠颜色。
- 移动/交换/旋转箭头：`#52525B`，1.75px 二次贝塞尔曲线加实心箭头；交换用双向箭头；箭头中点放白底说明标签（如"填补空位""右旋 zig"）。

**领域专用色**（只允许在对应模块使用）：
- 红黑树：`rb-red` fill #DC2626 / text #FFFFFF / stroke #991B1B；`rb-black` fill #27272A / text #FFFFFF / stroke #09090B。双红违例不再用红色表示（会和红节点撞色），改用 `violation` 外环加"双红"标签。

**同屏色彩上限**：同一时刻画布上的填充类别不超过 4 种（不计 `default`）。需要更多类别时，说明可视化设计本身该拆成两个视图。

**无障碍**：`a`（蓝）与 `b`（橙）是色盲友好配对。凡是靠颜色表达的类别，还要有至少一种非颜色线索：区间括号标签、外环样式、图例文字或图案（`muted` 用 45° 斜线纹理 `pattern id="viz-hatch"`）。

**落地方式**：上述值只能写在 `src/design/tokens.css`（CSS 变量 `--viz-a-fill` 等）和 `src/design/viz.ts` 中。`viz.ts` 导出：

```ts
export type FillTone = 'default' | 'a' | 'b' | 'key' | 'done' | 'muted' | 'error' | 'rb-red' | 'rb-black';
export type StateRing = 'focus' | 'compare' | 'violation' | null;
export const TONE: Record<FillTone, { fill: string; stroke: string; text: string; solid: string }> = {
  default: { fill: 'var(--viz-default-fill)', stroke: 'var(--viz-default-stroke)', text: 'var(--viz-default-text)', solid: 'var(--viz-default-solid)' },
  // …其余同理
};
```

SVG 上用 `style={{ fill: TONE[t].fill }}`（不要写成 `fill="var(--x)"` 属性形式，部分浏览器不支持）。**模块代码里不允许出现任何十六进制颜色、rgb() 或 Tailwind 色板类（如 `bg-blue-50`）**，由第 9.4 节的检查脚本强制执行。

### 3.4 间距、圆角、阴影、边框

- 间距只用 4 / 8 / 12 / 16 / 24 / 32 / 48 / 64（px）。区块之间 48px；卡片内边距 16px（紧凑）或 20px（常规）；同组控件间距 8px。
- 圆角：控件 6px，数组格 8px，卡片和画布容器 12px，标签 9999px。
- 阴影：只有浮层（弹窗、下拉、tooltip）用 `0 8px 24px rgba(0,0,0,.08), 0 1px 2px rgba(0,0,0,.06)`；分段控件的选中项用 `0 1px 2px rgba(0,0,0,.08)`。**卡片不加阴影**，只用 1px `line` 边框。
- 容器嵌套最多两层（页面 → 卡片 → 卡片内的分组用分隔线或 `surface-2` 底色，不再加边框卡片）。
- 图标：保留 lucide-react，统一 16px、`strokeWidth={1.75}`，颜色继承文字色。不用 emoji。

### 3.5 组件外观速查

| 组件 | 规格 |
|---|---|
| Button | 高 32px（工具栏）/ 36px（主要操作），左右内边距 12px，字号 14px，字重 500，圆角 6px |
| SegmentedControl | 容器 `bg-surface-2`、圆角 8px、内边距 2px；每项高 28px、左右内边距 12px；选中项白底加轻阴影、字重 600 |
| Select | 高 32px，白底，`line-strong` 边框，右侧 ChevronDown 图标；下拉项为两行（名称 14px 加说明 12px `ink-3`） |
| Chip（复杂度标签） | 高 24px，`bg-surface-2`，圆角 9999px，内边距 0 10px，KaTeX 公式 13px |
| Callout | 左侧 3px 色条，背景用 callout token，内边距 12px 16px；标题行为图标加粗体（"关键点" Lightbulb 图标 / "易错" AlertTriangle 图标） |
| Tooltip | 深色 `#18181B` 底、白字 12px、圆角 6px、最大宽度 280px，延迟 300ms 出现 |
| Kbd | mono 11px，`bg-surface`，1px `line-strong` 边框，底边 2px，圆角 4px |

---

## 4. 课程页布局（核心）

### 4.1 整体结构

```
┌ 顶栏 52px ──────────────────────────────────────────────────────────────┐
├ 侧栏 260 ┬ 内容区（左右内边距 32px，最大宽 1200px）──────────────────────┤
│          │ 第 14 章 排序 / 14-A2                                       (面包屑 12px ink-3)
│          │ 快速划分：LUG / DUP / LGU                                   (H1 28px)
│          │ 选一个轴点，一趟扫描把小的放左、大的放右，轴点落在中间。       (一句话 15px ink-2)
│          │ [O(n) 单趟] [O(1) 空间] [不稳定]                             (最多 3 个 Chip)
│          │ ─────────────────────────────────────────────────────────── │
│          │ 演示 · 原理 · 复杂度 · 易错点          ← 区块导航，吸顶在顶栏下方 │
│          │ ┌ 实验台（Lab）────────────────────────────────────────────┐ │
│          │ │ 见 4.2                                                    │ │
│          │ └───────────────────────────────────────────────────────────┘ │
│          │ 原理（关键思路卡 2~4 张）                                    │
│          │ 复杂度（速查表 + 证明块）                                     │
│          │ 易错点（3~5 条）                                             │
│          │ ← 上一节：…                          下一节：… →              │
└──────────┴──────────────────────────────────────────────────────────────┘
```

- 标题区总高度控制在 140px 以内，**不要**再放"核心思路"大色块。
- 区块导航吸顶（`top: 52px`），高 40px，白底，下边框 1px；滚动时用 IntersectionObserver 高亮当前区块（黑字加 2px 下划线，其余为 `ink-3`）。
- 文字类区块（原理、复杂度中的文字、易错点）正文宽度不超过 760px，左对齐；实验台和图表可以撑满 1200px。

### 4.2 实验台（Lab）布局

**≥1280px（内容区宽度 ≥ 约 960px）：左右两栏**

```
┌ Lab（白底、1px line 边框、圆角 12px，高度 clamp(560px, 100vh - 52 - 40 - 48, 780px)）────┐
│ ┌ 工具栏 44px（底部分隔线）──────────────────────────────┐┌ 讲解栏 340px（左分隔线）──┐ │
│ │ 场景 [全相等数组 ▾]  版本 [LUG|DUP|LGU]    [编辑数据][随机][⚙][⤢]││ 第 7 / 23 步 · 阶段：扫描 │ │
│ └─────────────────────────────────────────────────────────┘│ 比较 A[7]=9 与轴点 6     │ │
│  场景说明：全部元素相等——对比 LUG 与 DUP 的切分比例（12px ink-3） │ 9 > 6，9 属于右侧 G 区，  │ │
│ ┌ 画布（自适应缩放，居中）────────────────────────────────┐│ hi 左移一格，U 缩小为 3 格。│ │
│ │                                                          ││ ┌不变式（surface-2）────┐ │ │
│ │           [数组 / 树 / 串 …]                             ││ │ [lo,mi)≤6 · (hi,n)≥6  │ │ │
│ │                                                          ││ └───────────────────────┘ │ │
│ │ ┌图例（左下角浮层）┐                                     ││ 变量                      │ │
│ │ │■ L 区 ■ G 区 ◯ 轴点│                                    ││ lo 2  hi 7  pivot 6       │ │
│ │ └──────────────────┘                                     ││ 比较 5  移动 2            │ │
│ └──────────────────────────────────────────────────────────┘│ 代码 [LUG ▾]              │ │
│ ┌ 播放条 56px（顶部分隔线）──────────────────────────────┐│ 4│ for (…; lo < hi; )     │ │
│ │ ⏮ ◀ [▶ 播放] ▶ ⏭  ━━━●━━━━┃━━━━━━━━  7/23   1× ▾       ││▌5│  if (pivot > …)  ←高亮 │ │
│ └─────────────────────────────────────────────────────────┘│ 6│  …                     │ │
│                                                            └───────────────────────────┘ │
└──────────────────────────────────────────────────────────────────────────────────────────┘
```

- 左栏用 `grid-rows-[44px_auto_1fr_56px]`，依次是工具栏、场景说明、画布、播放条。
- 讲解栏内部可滚动；**代码高亮行变化时，把它滚动到代码区可视范围的中间**（`scrollIntoView({block:'nearest'})`，作用于代码容器本身，不能带动页面滚动）。
- 讲解栏的代码区默认展开。如果模块有多段代码（例如 KMP 的匹配与 next 构造），用 Select 切换，并按当前步所属阶段自动切换。

**1024–1279px**：实验台改为单栏，从上到下是工具栏、场景说明、画布（高 420px）、播放条（`position: sticky; bottom: 0`）、讲解与代码左右并排（各占 1fr）。

**<1024px（平板和手机）**：
- 工具栏折叠：只保留"场景"Select 和一个"⚙ 设置"按钮，其余放进底部弹出面板（sheet）。
- 画布宽度 100%，高度按内容计算但不超过 60vh，内容用 viewBox 缩放适配，**页面不能出现横向滚动**。
- 播放条吸底（`sticky bottom-0`），按钮尺寸至少 40×40 以便触控；倍速收进"⋯"菜单。
- 讲解卡在播放条上方，代码默认折叠（按钮"查看代码"）。

### 4.3 播放条规格

从左到右依次是：

1. `⏮` 回到开头（Home）
2. `◀` 上一步（←）
3. 主按钮 `▶ 播放 / ⏸ 暂停 / ↻ 重播`（空格），宽 88px
4. `▶` 下一步（→）
5. `⏭` 跳到结尾（End）
6. **分段进度条**（flex-1）：
   - 轨道高 6px，`surface-3` 底色，已播放部分为墨色。
   - 按 `phases` 把轨道分段，段与段之间留 2px 白色缝隙；hover 某段时显示阶段名 tooltip。
   - `event: 'key'` 的步骤在轨道上方画 6px 高的墨色竖线标记，hover 时显示该步标题。
   - 拖动时即时跳步（无动画）；点击轨道直接跳到对应步。
7. 步号 `7 / 23`（mono 13px，tabular-nums）
8. 倍速 Select：0.5× / 1× / 2× / 4×，对应每步间隔 2000 / 1000 / 500 / 250ms。选择结果存 localStorage（键 `dsa-lab:speed`），全站共享。

快捷键（仅当焦点不在输入框内，并且该实验台是"活动实验台"时生效；页面中多个实验台时，以最近一次点击或聚焦过的为准，默认是第一个）：

| 键 | 作用 |
|---|---|
| Space | 播放 / 暂停 |
| ← / → | 上一步 / 下一步 |
| Shift + ← / → | 跳到上一个 / 下一个关键事件（没有关键事件时按阶段边界跳） |
| Home / End | 开头 / 结尾 |
| R | 重置当前场景 |
| 1 2 3 4 | 切换倍速 |
| F | 专注模式 |
| ? | 打开快捷键说明弹窗 |

### 4.4 工具栏与数据输入

- **场景 Select**：每个选项两行，分别是名称（如"全相等数组"）和一句说明（如"对比 LUG 与 DUP 在重复元素下的切分比例"）。当前场景的说明**常驻显示**在工具栏下方（12px `ink-3`），不能只放在 tooltip 里。切换场景时重置到第 0 步并暂停。
- **变体 SegmentedControl**：只有模块存在多个算法版本时才显示。切换变体时保持同一场景，回到第 0 步。
- **编辑数据**（Popover，宽 360px）：
  - 一个输入框（数组类用单行，串类分两行"文本 / 模式"，树类为"初始关键码序列"加"操作：插入 / 删除 + 关键码"）。
  - 输入框下方常驻格式提示："2–12 个整数，用逗号或空格分隔"。
  - 边输入边校验；不合法时输入框边框变为 `error.stroke`，下方显示红字原因，例如"识别到 1 个数，至少需要 2 个"，同时"应用"按钮禁用。
  - Enter 应用，Esc 关闭。应用后场景 Select 显示"自定义"。
- **随机**按钮：生成符合约束的随机数据，场景显示"随机"。
- **⚙ 视图选项**（Popover，复选框列表）：放各模块可选的标注层（例如"显示高度""显示平衡因子""显示黑高""显示 (2,4) 视图"）。默认只开启对理解主线必需的标注，其余关闭，以减少画布拥挤。
- **⤢**：专注模式。

### 4.5 讲解栏（Narration）规格

从上到下依次是：

1. **步骤头**：`第 7 / 23 步`（12px `ink-3`），右侧是阶段 Chip（如"阶段 2 / 3 · 扫描"）。
2. **步骤标题**：16px / 600，不超过 18 个汉字，以动词开头，例如"比较 A[7] 与轴点"。
3. **步骤说明**：15px / 28px 行高，1～3 句，必须带具体数值。支持轻量富文本：`**加粗**`、`` `代码` ``、`$行内公式$`（由 `RichText` 组件解析，见 5.2）。
4. **不变式框**（可选）：`surface-2` 底，圆角 6px，12px 字号，前缀"不变式"。只在该模块有明确不变式时显示，内容随步骤更新。
5. **变量区**：两列网格的小表，左列变量名（mono 12px `ink-3`），右列值（mono 14px `ink`）。值变化时触发 `changed` 闪烁。计数器（比较次数、移动次数、旋转次数）也放在这里。
6. **代码区**：行号（`ink-4`）加代码；高亮行背景 `#FEF3C7`，左侧 3px `#F59E0B` 竖条。这是琥珀色在界面中唯一的常驻用途，语义是"执行到这里"，与 `changed` 闪烁同属"当下"的含义。

---

## 5. 组件架构与 API

### 5.1 目录结构（重构后）

```
src/
  app/                      App.tsx, router.ts, TopBar.tsx, Sidebar.tsx, SearchDialog.tsx,
                            ShortcutHelp.tsx, HomePage.tsx, ChapterPage.tsx, GalleryPage.tsx
  design/                   tokens.css, viz.ts（唯一允许出现色值的地方）
  ui/                       Button, SegmentedControl, Select, Popover, Sheet, Tabs, Chip, Callout,
                            Tooltip, Kbd, Details, MathFormula, RichText, Term
  viz/
    player/                 useTracePlayer.ts, PlaybackBar.tsx, Scrubber.tsx, useLabKeyboard.ts,
                            useLabUrlState.ts, useVizTransition.ts
    lab/                    Lab.tsx（实验台外壳）, LabToolbar.tsx, Narration.tsx, VarTable.tsx,
                            CodeView.tsx, Legend.tsx, VizCanvas.tsx（自适应缩放容器）, EditDataPopover.tsx
    primitives/             ArrayStrip, ArrayCell, RangeBracket, Pointer, MoveArrow, TreeView,
                            SubtreeGlyph, MultiwayTreeView, StringAlign, BucketStrip, PlaneView,
                            GridView, NumberLine, Chart, Heatmap, SvgDefs（全局 marker 与 pattern）
    layout/                 binaryTreeLayout.ts（从 ch06/treeLayout 迁移并通用化）,
                            multiwayTreeLayout.ts, completeTreeLayout.ts
  lesson/                   LessonPage.tsx, LessonHeader.tsx, SectionNav.tsx, KeyIdeaCard.tsx,
                            ComplexityTable.tsx, ProofBlock.tsx, PitfallList.tsx, PrevNext.tsx
  content/                  glossary.ts（术语表）, curriculum.ts（章节元数据）
  chapters/
    ch14/
      index.ts              导出本章 lessons 数组（按推荐顺序）
      partition/
        meta.ts             ← 标题、简介、复杂度等的唯一来源
        trace.ts            ← 纯函数 trace 生成器（从 algorithms/ 迁移）
        scenarios.ts        ← 预设场景
        code.ts             ← 参考代码
        Lab.tsx             ← 组合原语（≤ 350 行）
        content.tsx         ← keyIdeas、pitfalls
        proofs/
          DupRatioExperiment.tsx   ← 每个证明实验一个文件（≤ 350 行）
        index.ts            ← 导出 lesson: LessonDefinition
docs/
  DESIGN.md                 ← 把本方案第 0、3、4、6、7 节整理进来，作为长期规范
  ADD_LESSON.md             ← 新增模块步骤（见 9.5）
```

### 5.2 核心类型

```ts
// src/lesson/types.ts
export interface LessonMeta {
  id: string;                 // 'partition'
  chapterId: string;          // 'ch14'
  section: string;            // '14-A2'（只写一个主编号，不再写 "14-A2 · A6 · A7"）
  title: string;              // ≤ 20 字：'快速划分：LUG / DUP / LGU'
  tagline: string;            // ≤ 40 字，一句话说清"做什么 + 怎么做"
  englishName?: string;       // 'Quicksort Partition'，只用于搜索和面包屑小字
  keywords: string[];         // 搜索别名
  chips: string[];            // 最多 3 个 KaTeX 片段，显示在标题下方
  complexity: ComplexityRow[];
  prerequisites?: string[];   // 前置 lesson id，在章节页显示"建议先学"
}

export interface ComplexityRow {
  op: string;                 // '单趟划分'
  best?: string; avg?: string; worst: string; space?: string;  // TeX
  note?: string;              // ≤ 30 字
}

export interface LessonDefinition {
  meta: LessonMeta;
  Lab: React.ComponentType<LabProps>;
  keyIdeas: KeyIdea[];        // 2–4 条
  proofs: ProofDef[];         // 0–3 条
  pitfalls: Pitfall[];        // 3–5 条
}

export interface KeyIdea {
  title: string;              // ≤ 16 字
  body: React.ReactNode;      // ≤ 120 字
  figure?: React.ReactNode;   // 可选的静态小图（用原语画）
  demo?: LabTarget;           // 有就显示"▶ 在演示中查看"
}

export interface LabTarget { scenario: string; variant?: string; step?: number | 'firstKey' | string /* 或步骤 tag */ }

export interface ProofDef {
  id: string;
  title: string;              // '为什么 ≥ 能避免重复元素退化'
  claim: string;              // TeX，结论公式
  intuition: React.ReactNode; // 1 段，≤ 150 字
  Widget?: React.ComponentType;
  derivation?: React.ReactNode; // 严格推导，放在默认折叠的 <details> 里
}

export interface Pitfall { wrong: string; right: React.ReactNode }
```

**Trace 协议**（所有 trace 生成器统一遵守）：

```ts
// src/viz/player/types.ts
export interface BaseStep {
  phase: string;              // 对应 Trace.phases[].id
  title: string;              // ≤ 18 字，动词开头
  detail: string;             // RichText 语法，1–3 句，带具体数值
  invariant?: string;         // RichText
  vars?: Record<string, string | number>;
  codeLines?: number[];       // 1-based
  codeId?: string;            // 多段代码时指明是哪一段
  event?: 'key';              // 关键事件：进度条上打标记，Shift+←/→ 跳转
  tag?: string;               // 供 LabTarget.step 按名字定位，如 'first-swap'
  quiz?: StepQuiz;            // 可选，预测模式用（第 5 阶段）
}

export interface StepQuiz { prompt: string; options: string[]; answer: number; explain: string }

export interface Trace<S extends BaseStep> {
  phases: { id: string; label: string }[];
  steps: S[];
}
```

现有 trace 的迁移对应关系：`caption` 改名为 `detail`，`invariantText` 改名为 `invariant`；新增 `title` 和 `phase`；计数器（comparisons、moves 等）**同时**放进 `vars`，供变量区显示。

`RichText` 只解析三种语法：`**x**`、`` `x` ``、`$tex$`，不引入 markdown 库。

### 5.3 播放器 Hook

```ts
// src/viz/player/useTracePlayer.ts
export function useTracePlayer<S extends BaseStep>(trace: Trace<S>, opts?: { labId: string }): {
  step: S; index: number; total: number;
  playing: boolean; speed: 0.5 | 1 | 2 | 4;
  jumping: boolean;           // 本次变化是否属于"跳转"（拖动进度条、跨越 >1 步、切换场景）
  play(): void; pause(): void; toggle(): void;
  next(): void; prev(): void; seek(i: number): void;
  nextKey(): void; prevKey(): void; reset(): void;
  setSpeed(s: 0.5 | 1 | 2 | 4): void;
};
```

- trace 变化（换场景、换变体、编辑数据）时，自动 `seek(0)` 并暂停。
- 计时器逻辑从 PlaybackBar 移到这里（PlaybackBar 改成纯展示组件）。
- `useLabUrlState(labId, { scenario, variant, index })`：只有页面主实验台（labId = 'main'）同步 URL；证明实验里的小播放器不同步。
- `useLabKeyboard(player, labId)`：实现 4.3 的快捷键，并维护"活动实验台"。

### 5.4 Lab 外壳

```tsx
<Lab
  toolbar={{
    scenarios: SCENARIOS,            // {id, label, hint, data}[]
    scenario, onScenario,
    variants: [{id:'LUG',label:'LUG'}, …], variant, onVariant,
    editData: { kind: 'int-array', min: 2, max: 12, value, onApply },  // 或 'string-pair' | 'tree-ops' | 自定义 render
    onRandom,
    viewOptions: [{ id:'showHeight', label:'显示高度', value, onChange }],
  }}
  player={player}
  legend={[{ tone:'a', label:'L 区（≤ 轴点）' }, { tone:'b', label:'G 区（≥ 轴点）' }, { tone:'key', label:'轴点' }]}
  code={{ variants: { LUG: LUG_CODE, … }, active: variant }}
>
  {/* 画布内容：只负责把 step 映射为原语 */}
  <ArrayStrip … />
</Lab>
```

Lab 负责工具栏、场景说明、画布（VizCanvas）、图例、播放条、讲解栏、代码区的布局和响应式。**模块的 Lab.tsx 只负责把 `step` 映射成原语的 props。**

### 5.5 可视化原语（关键 props）

所有原语遵守：**按元素 `id` 做 key，不按下标**；颜色只接受 `FillTone` 和 `StateRing`；坐标单位为 SVG 用户单位，由 VizCanvas 统一缩放。

**ArrayStrip**（数组、向量、桶序列都用它）：

```ts
interface ArrayCellSpec {
  id: string | number;          // 元素的身份（不是位置！），元素移动时 key 不变，才会产生飞行动画
  value: React.ReactNode;       // 值；可带下标，如 5 加 sub 'a'
  sub?: string;
  tone?: FillTone; ring?: StateRing; changed?: boolean;
  empty?: boolean;              // 空位：虚线边框，显示"空"
}
interface ArrayStripProps {
  cells: (ArrayCellSpec | null)[];  // 按当前位置排列
  indexLabels?: boolean | string[]; // 格子上方的下标，默认为 [0..n)
  pointers?: { at: number; label: string; side?: 'top' | 'bottom' }[];  // at 可为 n（哨兵位）
  brackets?: { from: number; to: number; label: string; tone?: FillTone }[];  // 半开区间 [from,to)
  arrows?: { from: number; to: number; kind: 'move' | 'swap'; label?: string }[];
  held?: { cell: ArrayCellSpec; anchor: number; label: string };  // 暂存在数组外的元素（如轴点）
  size?: 'sm' | 'md' | 'lg' | 'auto';   // auto：n ≤ 10 用 lg(56)，≤ 16 用 md(48)，否则 sm(36)
}
```

几何规格：格子 48×48（md），间距 6；下标在格子上方 14px 处（12px `ink-3`）；区间括号在格子下方 10px 处，为 1.5px 线条，两端各有 6px 竖钩，标签居中（12px，颜色取 tone 的 text，并显示该区间元素个数，如 "L · 3"）；指针在括号下方（side='bottom'）或下标上方（side='top'），同一位置多个指针时横向并排；`held` 元素画在数组上方 64px 处，用虚线连接到它原来的位置。

**TreeView**（二叉树：BST、AVL、伸展树、红黑树、堆、左式堆、区间树、kd 树）：

```ts
interface TreeNodeSpec {
  id: string | number; label: React.ReactNode;
  left?: string | number | null; right?: string | number | null;
  tone?: FillTone; ring?: StateRing; changed?: boolean;
  shape?: 'circle' | 'rect';    // rect 用于需要放多个字符的节点
  badges?: { text: string; tone?: FillTone; pos?: 'below' | 'right' }[];  // 高度、平衡因子、npl 等
  ghost?: boolean;              // 待插入位置：虚线圆
}
interface TreeViewProps {
  nodes: TreeNodeSpec[]; rootId: string | number | null;
  pointers?: { nodeId: string | number; label: string }[];
  arrows?: { fromId; toId; kind: 'rotate' | 'move'; label?: string }[];
  path?: (string | number)[];   // 高亮查找路径：边加粗为 2.5px 墨色
  subtrees?: { id: string; label: string; tone?: FillTone; attachTo: string | number; side: 'left' | 'right' }[];  // 用三角形 SubtreeGlyph 表示 T0..T3
  inorderStrip?: boolean;       // 树下方显示中序序列，每个值与节点 x 坐标对齐
  edgeStyle?: (parentId, childId) => 'normal' | 'dashed' | 'bold';
  layout?: 'inorder' | 'complete';
  onHover?: (id | null) => void; hoverId?: string | number | null;   // 多视图联动
}
```

几何规格：节点半径 20（节点数 > 20 时取 16），层距 72，中序列宽 48；边 1.5px `#A1A1AA`；节点文字 15px / 600；徽标为节点正下方 12px 处的 11px mono 小字，不加边框（违例时加 `error` 底色）；指针标签放在节点左上或右上方向，选择没有边经过的象限（沿用现有 SvgPointerArrow 的象限逻辑）。

**MultiwayTreeView**（B 树、(2,4) 树）：节点是一排关键码格子（每格 32×32，间距 0，外框圆角 6px），子指针从格子之间的缝隙引出。上溢节点加 `violation` 外环，并在右上角显示"上溢 m"标签；分裂时中位数关键码用 `key` 色并播放上移动画。

**StringAlign**（KMP、BM、KR、蛮力匹配）：文本行与模式行上下对齐，字符格 32×32；模式行整体按偏移量 `offset` 平移（补间动画）；比较位置上下两格之间画一条短竖线，匹配时为 `done`、失配时为 `error`；可在模式行下方追加表格行（如 `next[]`、`bc[]`、`gs[]`），并画一条从 `j` 指向 `next[j]` 的曲线箭头。

**BucketStrip**（散列表）：在 ArrayStrip 的基础上增加桶状态：`empty`（空白）、`occupied`（值）、`tombstone`（墨色斜线纹理加"已删"小字）；探查序列用编号 ①②③ 的曲线箭头依次标出。

**PlaneView**（kd 树、范围树）：二维坐标平面，带点（半径 5）、剖分线（1.5px 墨色，当前剖分线为 2.5px）、查询矩形（`a` 色半透明填充 0.15 加 1.5px 实线边框）、包围盒（虚线）；点和区域都支持 `hoverId` 与 TreeView 联动。

**GridView**（BFPRT 五元组网格、希尔排序矩阵、快排后向分析矩阵）：行 × 列格子，每格支持 tone、ring 和文字，可框选矩形区域并加标签（如"≥ M 的至少 3n/10 个"）。

**NumberLine**（联合选取、区间、邮票问题、最大缝隙）：横轴加刻度，可以放点、区间条、竖切线和标签。

**Chart**（所有复杂度实验）：纯 SVG 折线图或柱状图。
```ts
interface ChartProps {
  series: { id: string; label: string; tone: FillTone; points: [number, number][]; dashed?: boolean }[];
  x: { label: string; log?: boolean }; y: { label: string; log?: boolean };
  marker?: { x: number; label: string };   // 当前参数的竖线
  height?: number;                          // 默认 240
}
```
坐标轴 1px `ink-4`，网格线 1px `line`，刻度文字 11px `ink-3`；折线 2px、颜色取 tone 的 solid；图例放在图上方，横排。理论曲线用虚线，实测值用实线加圆点。**所有实验结果都改用 Chart 呈现，不再用进度条代替图表**（例如 PartitionModule 现在用两根进度条对比 LUG 与 DUP）。

**Heatmap**：BM 的 λ 相图、散列聚集热力图。色阶统一用单色相的 `a` 蓝，从浅到深分 5 级，附色阶图例。

### 5.6 动画规范

引入依赖 `motion`（`import { motion } from 'motion/react'`），只用于 SVG 和 HTML 元素的位置、透明度补间。统一从 `useVizTransition()` 获取过渡参数：

```ts
export function useVizTransition(player) {
  const reduce = usePrefersReducedMotion();
  if (reduce || player.jumping) return { duration: 0 };
  const interval = { 0.5: 2000, 1: 1000, 2: 500, 4: 250 }[player.speed];
  return { duration: Math.min(0.45, Math.max(0.12, interval * 0.45 / 1000)), ease: [0.4, 0, 0.2, 1] };
}
```

| 变化 | 做法 | 时长（1× 时） |
|---|---|---|
| 元素换位置（交换、填位、旋转、上滤、模式串平移） | `motion.g animate={{ x, y }}`；边用 `motion.line animate={{ x1, y1, x2, y2 }}`，跟随端点同步移动 | 450ms |
| 类别色变化 | CSS `transition: fill 200ms` | 200ms |
| 新元素出现 | 透明度 0→1，缩放 0.6→1 | 200ms |
| 元素消失 | 透明度 1→0 | 150ms |
| `changed` 闪烁 | CSS keyframes：从背景 `#FDE68A` 过渡回原色 | 700ms |
| 箭头出现 | `pathLength` 0→1 | 300ms |

规则：
- 一步之内同时运动的元素原则上不超过 3 组（例如旋转时 g、p、v 三个节点连同它们的子树）。需要更多时，应该在 trace 里拆成多步。
- 拖动进度条、点击轨道、按 Home/End、换场景时，`jumping = true`，不播动画。
- 遵守 `prefers-reduced-motion`：所有时长设为 0，`changed` 闪烁改为静态的 1.5px 琥珀色描边，持续一步。

---

## 6. 首页与章节页

### 6.1 首页

```
DSA 可视化实验室                                              (28px / 600)
逐步动画 + 具体数值讲解 + 可交互证明，覆盖第 6–9、12–14 章共 26 个主题。 (15px ink-2)
[ 🔍 搜索算法或概念…                Ctrl K ]                    (宽 480px，点击打开搜索弹窗)

┌ 继续学习 ───────────────────────────────┐   （仅在有访问记录时显示）
│ 红黑树与 (2,4) 树等价性 · 上次停在第 12 步  → │
└──────────────────────────────────────────┘

第 6 章  二叉搜索树                                  3 个主题 →（链接到章节页）
一句话章导读（≤ 50 字）
┌────────────┐ ┌────────────┐ ┌────────────┐
│ [缩略图]    │ │            │ │            │   每行 3 张（≥1280）/ 2 张 / 1 张
│ BST 操作… │ │            │ │            │
│ 一句话简介 │ │            │ │            │
│ O(h) · …  │ │            │ │            │
└────────────┘ └────────────┘ └────────────┘
第 7 章 …
```

- 模块卡：白底，1px `line` 边框，圆角 12px，内边距 16px；hover 时边框变为 `line-strong`，标题加下划线（不位移，不加阴影）。
- 缩略图：高 72px 的静态 SVG，用对应原语以 `muted` 和 `default` 色画一个极简示意（数组、树、串、平面各一种通用缩略图，按可视化族别复用，放在 `lesson/thumbs.tsx`，不需要每个模块单独画）。
- 卡片内依次是 section 编号（12px mono `ink-3`）、标题（16px / 600）、tagline（14px `ink-2`，最多 2 行，**tagline 必须写到 2 行内放得下，不能靠截断**）、复杂度 chips（最多 2 个）。已访问的卡片右上角显示"已学"小字（12px `ink-3`）。
- 删掉蓝色渐变 hero 和"先选章节再选模块"的两步交互。

### 6.2 章节页

- 章标题（28px），下方 3～5 句导读，说明本章要解决什么问题、各模块之间的关系。
- "推荐学习顺序"：模块卡纵向排列，左侧带 ①②③ 序号和连接竖线；每张卡额外显示"建议先学"（来自 `prerequisites`）。
- 本章复杂度速查表：汇总各模块 `complexity` 中的主要行。
- 删除 ChapterPlaceholder。

---

## 7. 内容与文案规范

### 7.1 各字段写法

| 字段 | 规则 | 反例（现状） | 正例 |
|---|---|---|---|
| title | ≤ 20 字；"主题：区分点" | 快速划分三版本对比：LUG / DUP / LGU（与注册表不一致） | 快速划分：LUG / DUP / LGU |
| tagline | ≤ 40 字；一句话说"做什么 + 怎么做"；不出现未定义术语 | 快速排序的核心是一趟就地划分：先选出一个轴点（pivot），将不大于……（约 120 字） | 选一个轴点，一趟扫描把小的放左、大的放右，轴点落在中间。 |
| 副标题 | **取消**。英文名只在面包屑后以 12px `ink-3` 小字显示 | Red-Black Tree · 提升红节点映射 4 阶 B-树 · RR-1/2 双红 · … | （无） |
| step.title | ≤ 18 字，动词开头，带对象 | — | 比较 A[7] 与轴点 / 右旋 zig(p) / 上溢：分裂节点 [17 20 25 31] |
| step.detail | 1～3 句：①发生了什么（带数值）②为什么 ③结果如何 | 继续扫描。 | `9 > 6`，9 属于 G 区，保持不动；`hi` 左移一格，未知区 U 还剩 3 个元素。 |
| keyIdea.body | ≤ 120 字，一个论点一张卡 | 一张卡里讲两件事 | — |
| pitfall | "误区 → 正解"成对出现 | — | 误区：DUP 比 LUG 多移动元素，所以更慢。→ 正解：多出的移动是 O(n) 级的，换来的是切分均衡，总时间从 O(n²) 回到 O(n log n)。 |

### 7.2 术语

- 保留课程教材用语（轴点、上溢、子承父业、李代桃僵、由祖及孙、藤、双红、双黑……），这是学生考试时要面对的语言。
- 每个术语首次出现时用 `<Term id="succession">子承父业</Term>` 包裹：显示点状下划线，hover 或点按时弹出释义（Tooltip）。释义集中写在 `src/content/glossary.ts`：`{ id, term, short: '≤ 40 字释义', lessonId?: '出处模块' }`。
- 同一概念全站只用一个名字（例如统一用"轴点"，需要时括注一次 pivot，不要"轴点 / 枢轴 / pivot"混用）。

### 7.3 排版细节

- 中文与英文、数字之间加半角空格（"O(n) 时间""第 3 步"）。
- 行内变量名（lo、hi、next）用 `` `code` ``；数学式用 `$…$`。不要用 KaTeX 渲染单个中文词。
- 一段不超过 5 行；并列信息用列表或表格，不要用"；"串成长句。
- 不写"巧妙地""顺理成章""一揽子"这类修饰词，直接陈述事实和原因。

---

## 8. 按可视化族别与模块的具体改造要点

### 8.1 通用要点

- **区间和格局用括号表示**：凡是有不变式区间的（L/U/G、已排序前缀、候选区间 [lo, hi)），一律在数组下方画 RangeBracket 并标注元素个数，不再逐格写字母。
- **双视图联动**：同一数据的两种表示（数组 ↔ 完全二叉树、平面 ↔ kd 树、红黑树 ↔ (2,4) 树、区间 ↔ 区间树）并排或上下放置，hover 一边时另一边对应元素加 `focus` 外环。用共享的 `hoverId` 状态实现。
- **计数器放进变量区**，并在结束步给出与理论值的对照，例如"比较 9 次（理论 n−1 = 9）"。
- **复杂度实验一律用 Chart**：横轴 n（或参数），实测点用实线，理论曲线用虚线，当前参数用竖线标记。

### 8.2 逐模块要点

| 模块 | 主视图 | 必须表现的"关键一刻" | 改造要点 |
|---|---|---|---|
| **bst-ops** BST 操作与树高退化 | TreeView（`inorderStrip`） | 查找路径；删除双子节点时与后继交换 | 路径边加粗；插入位置用 ghost 节点；删除时用 MoveArrow 表示"后继值上移"；实验改成 Chart：随机序列与有序序列插入后的树高随 n 变化 |
| **avl-rebalance** AVL (3+4-2) 重构 | TreeView（`subtrees` 显示 T0–T3） | 旋转过程 | g/p/v 用指针标注；T0–T3 画成三角形，重构前后保持同一标签；树下方显示 "T0 a T1 b T2 c T3" 中序条，说明 3+4 重构就是按中序重新连接；旋转必须有位移动画；删除时沿祖先路径逐个检查平衡因子，变量区计旋转次数 |
| **avl-fib-proof** Fibonacci 树高 | TreeView + 表格 + Chart | h 增加 1 时 S(h) = 1 + S(h−1) + S(h−2) | 滑块调 h；树中按左右子树着色 `a`、`b`，直观体现递推结构；Chart 对比 fib(h+3)−1 与 2^h−1 |
| **interval-segment** 区间树与线段树 | NumberLine（区间条）+ TreeView | 查询点落在哪个节点的中位线左右 | 查询点为一条竖线；命中的区间条变为 `done`；树节点与数轴上的中位点联动 |
| **range-tree** 范围树与分散级联 | PlaneView + TreeView + 有序列表 | 规范子树的选取；级联指针跳转 | 规范子树用 `a` 着色；级联时在相邻列表间画细 MoveArrow；变量区对比"有级联 / 无级联"的二分次数 |
| **kd-tree** kd 树 | PlaneView ↔ TreeView 联动 | 区域完全包含 / 相离 / 相交三种判定 | 节点状态：正在访问 = `focus`，完全包含 = `done`，相离剪枝 = `muted`，相交继续 = `a`；变量区显示访问节点数；Chart 对比访问数与 √n |
| **splay-tree** 伸展树 | 两棵 TreeView 并排（逐层 vs 双层） | zig-zig 时路径长度折半 | 同一条长链同步播放两种策略；变量区对比路径深度；Chart 画势能 Φ 随操作序号的变化 |
| **b-tree** B 树 | MultiwayTreeView | 上溢分裂、下溢借键 / 合并 | 上溢节点加 `violation` 外环；中位数关键码上移动画；借键时画"父节点关键码下移、兄弟关键码上移"的两条 MoveArrow |
| **red-black** 红黑树与 (2,4) 树 | TreeView（rb 配色）上 + MultiwayTreeView 下 | 双红 / 双黑各情形的处理 | 保留上下对照，两图中同一关键码 x 坐标对齐；情形代号（RR-1、BB-2R……）作为阶段名显示在讲解栏；6 个情形预设放进场景 Select，不再铺成 6 张按钮卡 |
| **skip-list** 跳转表 | 塔状网格（GridView 变体） | 查找的阶梯路径；插入时抛硬币 | 查找路径画成阶梯折线；抛硬币结果在变量区逐个显示（正 / 正 / 反），塔按结果逐层长高 |
| **hash-lazy** 懒惰删除与重散列 | BucketStrip | 查找遇到墓碑时继续向后找 | 墓碑用斜线纹理；get() 的两阶段用阶段名区分；装填因子做成横向刻度条，标出阈值；重散列时元素逐个飞入新表 |
| **collision-probing** 冲突排解 | BucketStrip + 模数时钟 | 平方试探只能覆盖一半桶；4k+3 时双向平方覆盖全部 | 探查序列用编号箭头；时钟为 M 个点的圆，已探到的点变为 `done`；M 取 4k+1 与 4k+3 时对比覆盖率 |
| **hash-linear-sort** 最大缝隙 / 计数 / 基数排序 | NumberLine（桶）+ ArrayStrip | 计数排序逆序回填保持稳定 | 相等元素带 a/b 下标；前缀和数组单独一行；基数排序每一趟一行，纵向堆叠 |
| **binary-heap** 完全二叉堆 | ArrayStrip ↔ TreeView（complete）联动 | 上滤 / 下滤交换；Floyd 自底向上 | 交换时两个视图同步产生位移动画；Floyd 建堆时按层给节点标注下滤代价（高度），变量区累计总和；Chart 对比 Floyd 的 O(n) 与朴素建堆的 O(n log n) |
| **tournament-dary** 胜者树 / 败者树 / 多叉堆 | 两棵 TreeView 并排 | 重赛时只沿一条路径比较 | 重赛路径加粗；每层比较 1 次，计入变量区；d 叉堆部分用 Chart 画代价随 d 的变化并标出最优 d |
| **leftist-heap** 左式堆 | TreeView（徽标显示 npl） | 沿右链合并；回溯时交换左右孩子 | 右链用 `path` 加粗；交换孩子时播放位移动画；违反左式性的节点临时加 `violation` 外环 |
| **kmp-match** KMP | StringAlign（含 next 行） | 失配后模式串按 next 平移，i 不回退 | 模式串平移动画；画 `j → next[j]` 曲线箭头；BF 与 KMP 可切换对比，变量区计比较次数；证明部分用 Chart 画 k = 2i − j 随步数单调增长 |
| **boyer-moore** BM | StringAlign（含 bc、gs 行） | 坏字符与好后缀两个候选位移取较大者 | 两个候选位移用两条带标签的箭头并列显示，较大者为墨色、较小者为 `muted`；λ 相图用 Heatmap |
| **karp-rabin** KR | StringAlign + 公式行 | 滚动更新；伪命中 | 讲解栏用当前真实数字代入滚动公式；伪命中先标 `error`，逐字核对后再给结论；位宽实验用 Chart |
| **partition** 快速划分 | ArrayStrip（`held` 显示轴点） | 元素"填补空位"的移动 | L/U/G 用括号表示；轴点提出后暂存在数组上方（`held`）；填位时元素飞行；结束时若出现相等元素次序颠倒，在对应两格加 `violation` 外环并在讲解中说明；重复率实验改用 Chart |
| **quicksort** 栈优化与后向分析 | 调用树 TreeView + 显式栈面板 | "先处理短的、长的入栈"使栈深为 O(log n) | 右侧显示栈帧列表（每帧 [lo, hi)），变量区记录最大栈深；后向分析矩阵用 GridView 热力，格 (i, j) 显示比较概率 2/(j−i+1) |
| **majority** 多数元素 | ArrayStrip + 候选者 / 计数器 | 计数器归零时剪除整段前缀 | 已剪除前缀用 `muted` 加括号"已抵消 k 对"；候选者和计数器放在变量区并闪烁 |
| **union-select** 联合选取 | 两个 ArrayStrip + 共用 NumberLine | 两个切口在数轴上的相对位置 | 切口用竖线贯穿两行；二分区间用括号表示并逐步收缩；变量区显示 ka + kb = k |
| **quick-select** 快速选取 | ArrayStrip | 划分后丢弃不含 k 的一侧 | 被丢弃的一侧为 `muted`；目标秩 k 用指针标注；随机实验用 Chart 画比较次数 / n 的分布 |
| **linear-select** 线性选取 BFPRT | GridView（5 行 × ⌈n/5⌉ 列） | 中位数的中位数 M 保证排除至少 1/4 | 各列排序后中位数行为 `key`；M 为 `focus`；左上象限为 `a`，右下象限为 `b`，框选并标注"至少 3n/10 个 ≤ M" |
| **shell-sort** 希尔排序 | GridView（宽 = 增量 h） | 换增量时矩阵重排；逐列插入排序 | 增量变化时元素重新排布的动画；当前列加 `focus` 外环；邮票问题用 NumberLine 标出可表示数与 gh−g−h |

---

## 9. 可维护性机制

### 9.1 单一数据源

- 模块标题、编号、简介、复杂度只写在 `meta.ts`。LessonPage、首页卡片、侧栏、搜索、面包屑全部从 meta 读取。
- `src/content/curriculum.ts` 只保存章级信息（编号、标题、导读），并从各章 `index.ts` 汇总 lessons。

### 9.2 懒加载

每个 lesson 的 `index.ts` 只导出 meta 与一个 `load: () => import('./lessonImpl')`。注册表只同步引入 meta（首页、侧栏、搜索要用），课程页用 `React.lazy` 加载具体实现。单文件构建已设置 `inlineDynamicImports: true`，离线 HTML 不受影响。

### 9.3 组件陈列页 `#/_gallery`

展示全部 token 色块（含名称和色值）、ArrayStrip 的各种状态（每种 tone、ring、changed、empty、held、括号、指针、箭头）、TreeView（指针、旋转箭头、子树三角、ghost、徽标）、MultiwayTreeView、StringAlign、BucketStrip、PlaneView、GridView、Chart、Heatmap、PlaybackBar、Narration、Callout、Chip。**新增或修改原语时必须同步更新陈列页。** 之后的 agent 开发新模块前，先看陈列页，再决定是复用原语还是扩展原语。

### 9.4 规则检查脚本 `scripts/check-conventions.mjs`

加入 `npm run check`（= `tsc -b` + `check-conventions` + `test:traces`），并在 deploy.yml 中放在 build 之前执行。检查项如下：

1. `src/chapters/**`、`src/lesson/**`、`src/app/**`、`src/viz/**` 中不得出现 `#[0-9a-fA-F]{3,8}\b`、`rgb(`、`hsl(`。只有 `src/design/**` 例外。
2. 上述目录中不得出现 Tailwind 色板类：`/\b(bg|text|border|ring|fill|stroke|from|to|via|outline|decoration)-(slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-\d{2,3}\b/`。
3. 文件行数：`chapters/**/Lab.tsx` ≤ 350；`chapters/**/*.tsx` ≤ 450；`viz/**`、`ui/**` 单文件 ≤ 400。超出即失败。
4. 每个 lesson 的 meta：`title` ≤ 20 字，`tagline` ≤ 40 字，`chips` ≤ 3 个，`keyIdeas` 2～4 条，`pitfalls` 3～5 条。
5. 渐变类 `bg-gradient-*`、`from-*`、`to-*` 一律禁止。

`verify-traces.ts` 增加通用断言：对每个 lesson 的每个场景生成 trace，检查每一步都有 `title`（≤ 18 字）、`detail`（非空）、合法的 `phase`；`codeLines` 不越界；至少有一个 `event: 'key'`。

### 9.5 新增模块的步骤（写入 `docs/ADD_LESSON.md`）

1. 复制 `chapters/_template/`（在第 3 阶段用 partition 做出模板目录）。
2. 先写 `trace.ts` 和 `scenarios.ts`，把场景加进 verify-traces，直到校验通过。
3. 写 `meta.ts`。
4. 写 `Lab.tsx`：只组合原语。原语不够用时，**优先扩展原语并更新陈列页**；确实是独有的可视化，才在模块内新建 `viz/` 子目录，且仍只能使用 `TONE`。
5. 写 `content.tsx`（keyIdeas、pitfalls）和 `proofs/`。
6. 在章 `index.ts` 中按推荐顺序登记。
7. `npm run check`，再按第 11 节的验收清单自查。

---

## 10. 实施阶段

> 每个阶段结束都要跑 `npm run check`、`npm run build`、`npm run build:single`，并在 1440×900、1280×800、390×844 三种视口下手动检查。

### 阶段 1：设计系统与基础组件

- 新建 `src/design/tokens.css`、`viz.ts`，替换 index.css（字体、字号、颜色、滚动条），删除 KaTeX 字体覆盖。
- 实现 `src/ui/` 全部组件。
- 实现 `#/_gallery`（先放 UI 组件部分）。
- 写 `scripts/check-conventions.mjs`，**此阶段先只检查新目录**（旧模块在迁移完成前放在白名单里，迁移一个移出一个）。
- 写 `docs/DESIGN.md`。

**验收**：陈列页上所有 UI 组件符合第 3.5 节规格；全站字体已换成无衬线体。

### 阶段 2：全局框架

- `router.ts`（含查询参数）、TopBar、新 Sidebar（访问标记、折叠记忆）、SearchDialog、ShortcutHelp、HomePage、ChapterPage、PrevNext、懒加载注册表。
- 删除 DashboardHome、ChapterPlaceholder；旧模块暂时仍通过旧的 AlgorithmPageShell 渲染，保证网站随时可用。

**验收**：首页一屏内能看到至少前两章的全部模块卡；Ctrl K 可以搜到"BFPRT""中位数""next"；刷新后侧栏折叠状态和访问标记仍在。

### 阶段 3：播放器、实验台、原语，以及 4 个试点模块

- `viz/player/*`、`viz/lab/*`、`viz/primitives/*`、`lesson/*`，引入 `motion`。
- 选 4 个覆盖不同可视化族别的模块做试点，完整迁移：**partition**（数组）、**avl-rebalance**（二叉树加旋转动画）、**kmp-match**（串）、**kd-tree**（平面与树联动）。
- 把 partition 整理成 `chapters/_template/`，写 `docs/ADD_LESSON.md`。
- 陈列页补全所有原语。

**验收**：4 个试点模块全部通过第 11 节清单。**到这里暂停，请用户看过试点效果后再继续。** 第 4 阶段之后才发现设计问题，返工成本会翻好几倍。

### 阶段 4：批量迁移其余 22 个模块

建议顺序：ch14 其余（数组类，最容易）→ ch06 → ch12 → ch08 → ch09 → ch13 → ch07。每迁移完一个模块，就把它从检查白名单中移除。全部完成后删除 AlgorithmPageShell、旧 PlaybackBar、PointerArrow、ComplexityCards、`chapters/*/components`、`chapters/*/algorithms` 等旧路径。

**验收**：白名单清空；`npm run check` 全部通过；26 个模块全部通过第 11 节清单。

### 阶段 5：学习增强（可选，但建议做）

- **预测模式**：工具栏开关。开启后，播放到带 `quiz` 的步骤自动暂停，讲解栏显示题目和选项；作答后显示对错与 `explain`，再继续。每个模块在 2～4 个关键决策点配题。
- 术语 Tooltip 全站覆盖（glossary 至少 60 条）。
- "继续学习"：记录每个模块上次的场景和步号。
- 冒烟测试（可选）：`scripts/smoke.mjs` 用 Playwright 遍历全部路由，检查无控制台报错，并且存在 `[data-testid="lab-canvas"]`。

---

## 11. 单模块验收清单

每迁移完一个模块，逐条打勾：

**布局**
- [ ] 1440×900 下，画布、播放条、讲解（标题和说明）、代码高亮行同屏可见，无需滚动。
- [ ] 390px 宽下页面无横向滚动，播放条吸底，按钮可以正常点按。
- [ ] 容器嵌套不超过两层，没有渐变，卡片没有阴影。

**可视化**
- [ ] 画布上同时出现的填充类别不超过 4 种，图例只列出当前出现的类别。
- [ ] 元素移动有补间动画；拖动进度条时不播动画。
- [ ] 数组元素、树节点都按 `id` 做 key（检查：交换两个元素时能看到两者交叉飞行）。
- [ ] 区间格局用括号表示，并带元素个数。
- [ ] 至少有一处关键事件标记显示在进度条上。

**讲解**
- [ ] 每一步都有标题（≤ 18 字）和带具体数值的说明。
- [ ] tagline ≤ 40 字，没有未解释的术语；术语首次出现用了 `<Term>`。
- [ ] 每张关键思路卡（凡能对应到动画的）都有"▶ 在演示中查看"，点击后实验台跳到对应场景和步骤，页面平滑滚动到实验台。
- [ ] 复杂度用速查表呈现；每个证明块都依次包含结论、直觉、交互和（折叠的）严格推导。

**交互**
- [ ] 空格、←/→、Shift+←/→、Home/End、R、1–4 都能用。
- [ ] 非法输入有红字提示；合法输入可以用 Enter 应用。
- [ ] 场景说明常驻显示，没有只放在 tooltip 里的信息。
- [ ] 带 `?s=&v=&t=` 的 URL 刷新后能还原到同一画面。

**工程**
- [ ] `npm run check` 通过，模块已移出白名单。
- [ ] Lab.tsx ≤ 350 行，其余 tsx ≤ 450 行。
- [ ] 没有任何色值或 Tailwind 色板类。

---

## 12. 明确禁止的做法

1. 不新增颜色，不在模块中写色值。需要新语义时，先问"能否复用 a / b / key / done / muted / error"；确实不能，就修改 `design/` 并更新陈列页和 DESIGN.md。
2. 不用渐变、玻璃拟态、大面积色块、emoji 图标。
3. 不把解释放在 `title` 属性或仅 hover 可见的地方（术语 Tooltip 除外，它同时支持点按）。
4. 不在一个文件里同时写 trace 逻辑、渲染和长文案。
5. 不用 `key={index}` 渲染会移动的可视化元素。
6. 不让动画阻塞操作：动画播放中用户点"下一步"，要立即完成当前动画并进入下一步。
7. 不写超过 5 行的段落，不用"·"串联术语做副标题。
8. 不为单个模块复制一份 PlaybackBar、树布局或箭头 marker；改进必须回到公共组件里做。
9. 不改 Tailwind 默认字号刻度的语义。
