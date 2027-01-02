# 新增课程

1. 在 `src/chapters/chXX` 下创建课程目录，复制 `src/chapters/_template` 中的文件。模板展示最小线性查找。分模式、多场景的完整示例见 `ch14/partition` 和 `ch13/kmp-match`。
2. 先定义 `trace.ts` 和可重复使用的输入。让算法返回纯快照，保留中间状态和移动元素 ID。用 `scripts/verify-traces.ts` 断言算法结论和反例，给随机过程保存种子或实际输入。
3. 填写 `meta.ts`。章号、主编号、检索别名、标题、一句话简介和复杂度条件在这里维护。同步入口 `index.ts` 只引用元数据，动态载入 `Lab.tsx`。将入口追加进当前章的 `index.ts`。新增整章还要在 `src/content/curriculum.ts` 登记导读。
4. 在 `Lab.tsx` 中声明模式、预设、变体、字段、校验与轨迹适配函数。优先复用 `src/viz/primitives` 的图形，扩展后同步更新陈列页。每帧的代码行号从 1 开始。事件由算法数据决定。展示代码要与实际分支、取秩方式和边界条件一致。
5. 在 `content.ts` 中用 `intro` 介绍待解决的问题，用 `cost` 解释复杂度表中的工作量来自哪里。每条思路从一组具体数据出发，解释发生了什么、依据是什么，并指定可重放的场景、版本和事件。把提问留给预测题，易错点另举例子说明容易混淆的细节。`at` 支持事件标签、标题或阶段关键词、`start` 与 `last`。在 `proofs/Experiment.tsx` 里使用当前输入，按需要添加曲线、几何或计数证明，详细推导放进可折叠的 `details.derivation`。术语写入 `src/content/glossary.ts`。
6. 更新课程数量相关的测试基线。运行 `npm run check`，再执行 `npm run build:all`、`npm run test:smoke` 和 `npm run test:ui`。浏览器测试使用本机 Chrome，CI 使用 Playwright Chromium。打开首页、章节页与新课，检查四种视口、关键步骤、反向步进、编辑后刷新、分享、手机设置和断网文件。详见 [验收记录](QA.md)。

模板文件的 `.example` 后缀仅用于避免编译未注册的例子。把目录复制到目标章节后去掉后缀，再更换课程 ID 和文案。
