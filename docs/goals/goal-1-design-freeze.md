# Goal 1 设计冻结：京沪旗舰 v1.1

状态：`frozen_for_implementation`
冻结日期：2026-07-29
范围来源：`docs/superpowers/plans/2026-07-29-typing-journey-product-goal-prd.md`

本文件是 Goal 1 的实施合同。它已吸收 ChatGPT Pro 的外部审阅，并由 Codex 依据现有源码独立裁决。实现不得扩大到 Goal 2。

## 1. 儿童可见结果

1. 第一次检票后，孩子选择“带我找键”或“我想自己找”，第二次操作直接开始旅程。
2. 天津到站后，在两个没有对错的城市发现中选一个；选择进入后续纪念和明信片。
3. 南京到站后出现一次可随时跳过的“靠窗休息”；休息不计入练习时间。
4. 抵达上海后先看到唤醒的城市、沿途发现和本次明信片；速度、错误和准确率收进家长可选详情。
5. 孩子可以暂停并“先停在这里”；刷新或再次打开后可恢复未完成旅程，恢复时默认暂停。

## 2. 不可破坏边界

- 保留天津、济南、南京、苏州、上海五个输入目标和 33 个正确字符。
- 正确键推进；错误不倒退、不清空；大小写等价。
- 组合输入、修饰键、功能键、粘贴和非单个 A–Z 字符忽略。
- 实体键盘优先；触屏 QWERTY 只提供兼容输入。
- 暂停、失焦、页面隐藏、选择和休息均不计入练习时间。
- 原创 2D 水彩和彩铅旅行绘本视觉不变；同一城市由灰蓝线稿逐字苏醒。
- 默认离线，无账号、广告、分析、Cookie、外部字体、网络 API 和运行时依赖。
- 不采集姓名、年龄、学校、自由文本、逐键日志、成人帮助或学习画像。
- 360×800 无横向溢出，核心练习和可操作三排键盘可用，触控键高至少 44px。
- 不新增第二条路线、词阶梯、题库、等级、货币、多儿童档案或云同步。
- 不初始化 Git，不提交、推送、创建 PR 或部署。

## 3. 交互流程

```text
欢迎页
  ├─ 新旅程 → 提示校准 → 练习
  └─ 有保存记录 → 继续上次旅程（恢复为暂停）/ 重新出发

练习
  → 完成天津 → 独立城市发现页（必须二选一）
  → 完成南京 → 独立靠窗休息页（随时继续）
  → 完成上海 → 作品优先完成页
  → 本地明信片 → 打印 / 再玩一次 / 回到欢迎页
```

产品裁决：

- 校准、城市发现、休息和完成均为独立页面。
- 只有主动暂停使用真正的模态对话框。
- 天津选择不能按 Escape 跳过。
- 休息页按 Escape 等价于“继续旅行”。
- 休息不自动结束；20 秒只把提示变为“休息好了，继续旅行”。

## 4. 内容真源

### 4.1 目录结构

```js
{
  schemaVersion: 1,
  cities: [City],
  routes: [Route]
}
```

`src/data/cities.js` 导出城市清单，`src/data/routes.js` 导出路线清单，`src/content.js` 负责验证和组装 Journey。

### 4.2 City

```js
{
  id: 'tianjin',
  name: '天津',
  displayPinyin: 'tianjin',
  inputTarget: 'tianjin',
  fact: {
    text: '天津之眼建在海河上的永乐桥上。',
    reviewStatus: 'approved',
    reviewRecordId: 'goal1-facts-v1#tianjin'
  },
  scene: {
    landmarkLabel: '天津之眼与海河桥',
    ariaDescription: '天津之眼映在海河上，桥梁越来越近',
    arrivalLabel: '下一站 · 天津',
    fallbackColor: '#79cfe5',
    accentColor: '#367c9d',
    assets: {
      desktop: './assets/scenes/desktop/tianjin.webp',
      mobile: './assets/scenes/mobile/tianjin.webp'
    },
    objectPosition: { desktop: '50% 50%', mobile: '50% 50%' }
  },
  postcard: { arrivalLine: '...' }
}
```

约束：

- 城市 `id` 唯一并匹配小写 kebab-case。
- 北京为起点，可使用空 `inputTarget`；每个 `stopId` 的目标必须是非空小写 `a-z`。
- `displayPinyin` 只用于展示，`inputTarget` 是唯一输入判断来源。
- `fact.reviewStatus` 必须为 `approved`，且 `reviewRecordId` 必须指向仓库内事实审阅记录。
- 资产路径必须匹配 `./assets/scenes/(desktop|mobile)/[a-z0-9-]+.webp`。
- 资产路径拒绝协议、绝对路径、反斜杠、百分号、查询、片段和 `..`。
- `fallbackColor`、`accentColor` 为受限 CSS 颜色格式；位置为受限百分比或预设关键字。
- 内容字符串是普通文本，不允许以 `innerHTML` 拼接到页面。

### 4.3 Route

```js
{
  id: 'beijing-shanghai',
  revision: 1,
  title: '北京到上海',
  startCityId: 'beijing',
  stopIds: ['tianjin', 'jinan', 'nanjing', 'suzhou', 'shanghai'],
  postcardTemplateId: 'beijing-shanghai-v1',
  moments: [
    {
      id: 'tianjin-discovery',
      type: 'choice',
      afterCityId: 'tianjin',
      required: true,
      prompt: '你想先发现哪一个天津？',
      options: [
        {
          id: 'river-bridge',
          label: '追着海河上的桥',
          postcardTitle: '我在海河边数桥',
          postcardLine: '...',
          visualToken: 'river-bridge'
        },
        {
          id: 'ferris-wheel',
          label: '抬头找天津之眼',
          postcardTitle: '我抬头看见天津之眼',
          postcardLine: '...',
          visualToken: 'ferris-wheel'
        }
      ]
    },
    {
      id: 'nanjing-window-break',
      type: 'break',
      afterCityId: 'nanjing',
      optional: true,
      restPromptAfterMs: 20_000
    }
  ]
}
```

约束：

- Route `id` 唯一，`revision` 为正整数。
- `startCityId` 和所有 `stopIds` 必须存在且不重复。
- 提示模式不属于 Route。
- 天津 choice 必须恰好两个唯一选项，且 `required: true`。
- `visualToken` 必须来自验证后的 kebab-case 枚举，只能渲染到 `data-discovery-token`。
- 南京 break 只能出现一次，`restPromptAfterMs` 必须在 15–30 秒。
- 当前旗舰路线的目标顺序和总字符数必须断言为 33。

### 4.4 内容 API

```js
validateContent(catalog)
getJourney(validatedCatalog, routeId)
```

`validateContent()` 返回冻结后的规范内容，或抛出：

```js
new ContentValidationError([
  { path: 'routes[0].stopIds[2]', code: 'unknown-city', message: '...' }
])
```

它是纯函数，不访问 DOM、网络或存储。验证器只验证合同，不承担 HTML 清洗。

## 5. 参数化输入引擎

### 5.1 状态模型

业务阶段与暂停正交：

```js
{
  schemaVersion: 1,
  journeyId: 'beijing-shanghai',
  journeyRevision: 1,
  guideMode: 'guided',
  phase: 'playing' | 'choice' | 'break' | 'complete',
  suspension: null | {
    reason: 'manual' | 'blur' | 'hidden' | 'restore'
  },
  cursor: { stopIndex: 0, charIndex: 0 },
  correct: 0,
  errors: 0,
  unlockedCityIds: [],
  pendingMomentId: null,
  completedMomentIds: [],
  choices: {},
  practiceClock: {
    activeElapsedMs: 0,
    activeSinceMs: null // number | null
  },
  breakClock: null | {
    elapsedVisibleMs: 0,
    visibleSinceMs: null, // number | null
    promptShown: false
  },
  feedback: '出发！找到字母 T。',
  feedbackType: 'neutral' | 'correct' | 'gentle-error' | 'celebrate'
}
```

时钟只在 `phase === 'playing' && suspension === null` 时运行。`activeSinceMs` 和 `visibleSinceMs` 只存在于当前页面内存，不进入持久化快照。

### 5.2 引擎 API

```js
createGame(journey, guideMode, now)
currentStop(game, journey)
currentTarget(game, journey)
overallProgress(game, journey)
handleKey(game, event, journey, now)
suspendGame(game, reason, now)
resumeGame(game, now)
selectChoice(game, journey, momentId, optionId, now)
markBreakPromptShown(game, journey, momentId, now)
leaveBreak(game, journey, momentId, reason, now)
calculateStats(game, now)
createGameSnapshot(game, now)
restoreGameSnapshot(snapshot, journey)
```

规则：

- 非 playing、已暂停或应忽略的键不改变状态，也不安排持久化。
- 错误键只增加 `errors`；正确键只推进一次。
- 最后一个天津字符完成后，游标先指向济南首字母，再进入 choice。
- 选择只记录选项并完成 moment，不改变游标、正确数、错误数或有效时间。
- 最后一个南京字符完成后，游标先指向苏州首字母，再进入 break。
- 离开 break 只完成 moment，不改变练习统计。
- `suspendGame()` 幂等并保留当前 `phase`；`resumeGame()` 根据 phase 恢复相应内存时钟。
- 页面隐藏或失焦时，choice / break 也保留原 phase，不自动完成。
- complete 是终态；重复输入、暂停、选择或完成事件不改变结果。
- 任何 moment 不能重复触发或重复完成。
- 引擎必须能通过一个不同站数、不同字符总量的最小 Journey 测试。

### 5.3 状态转换摘要

| 当前 phase | suspension | 事件 | 结果 | 计时 |
| --- | --- | --- | --- | --- |
| playing | null | 正确普通字符 | 推进 char | 继续 |
| playing | null | 错误字符 | errors + 1 | 继续 |
| playing | null | 完成天津 | 游标到济南，phase=choice | 停止 |
| choice | null | 合法选择 | 记录选择，phase=playing | 重新开始 |
| playing | null | 完成南京 | 游标到苏州，phase=break | 停止 |
| break | null | 20 秒到达 | promptShown=true | 练习仍停止 |
| break | null | 继续或 Escape | phase=playing | 重新开始 |
| playing/choice/break | null | 暂停/失焦/隐藏 | suspension 非空 | 所有活动时钟停止 |
| 任意非 complete | 非空 | 继续 | suspension=null | 按 phase 恢复 |
| playing | null | 完成上海 | phase=complete | 最终停止 |

## 6. 提示校准

首次流程：

```text
检票出发 → 带我找键 / 我想自己找 → 开始旅程
```

- `guided`：显示大号下一键、手指名称、目标键高亮和一次性家长启动卡。
- `independent`：显示拼音和温和反馈，默认收起下一键与手指提示；“需要提示”可随时展开。
- 两种模式的 Journey、判定、统计、印章、选择和明信片完全相同。
- 欢迎页可显示“按上次方式出发”，并提供“更换提示方式”。
- 有未完成旅程时第一行动为“继续上次旅程”；恢复后先看到暂停层。

家长启动卡只包含：

1. 调整椅子和键盘，让肩膀放松。
2. 一起找到 F/J 的小凸点。
3. 先等孩子找，别替他按。

## 7. 城市发现

- 天津输入完成后进入独立绘本页面。
- 两张发现票视觉权重一致，不出现正确、推荐、难度或分数。
- 选择写入 `choices['tianjin-discovery']`。
- 后续使用验证后的 `data-discovery-token` 显示无字小纪念标记。
- 最终明信片使用对应预设标题和句子。
- 选择不改变路线、奖励、字符数和统计。
- 现有天津图片已同时包含海河、桥和天津之眼，Goal 1 不新增图片。

## 8. 靠窗休息

- 南京完成后进入一次独立绘本休息页。
- 复用已完成南京场景或 0% 苏州线稿，不提前展示完全上色的苏州。
- “继续旅行”从进入页面起始终可用。
- 20 秒后只把提示和按钮文案改为“休息好了，继续旅行”，不自动继续、不倒计时、不闪烁。
- Escape 等价于继续；点击继续后回到苏州首字母。
- 页面隐藏、失焦或主动暂停时，休息可见时钟也停止。
- `prefers-reduced-motion` 下不使用装饰位移动画。

## 9. 主动暂停与自然结束

HTML 结构：

```html
<body>
  <div id="appShell"></div>
  <div id="dialogRoot"></div>
</body>
```

- 暂停对话框渲染在 `#dialogRoot`，只对 `#appShell` 设置 `inert` 和 `aria-hidden`。
- 打开后焦点进入对话框，Tab / Shift+Tab 被约束。
- Escape 等价于“继续旅行”，关闭后焦点返回“暂停旅程”按钮。
- 对话框提供“继续旅行”和“先停在这里”。
- “先停在这里”先保存当前快照，再返回欢迎页；不把本次旅程标为完成。

## 10. 明信片

`src/postcard.js`：

```js
createPostcard(journey, citiesById, choices)
```

返回纯数据：

```js
{
  id: 'beijing-shanghai@1:tianjin-discovery=ferris-wheel',
  templateId: 'beijing-shanghai-v1',
  title: '...',
  routeLabel: '北京 → 上海',
  sceneCityIds: ['beijing', 'tianjin', 'jinan', 'nanjing', 'suzhou', 'shanghai'],
  discoveryTitle: '我抬头看见天津之眼',
  discoveryLine: '...',
  stampCityIds: ['tianjin', 'jinan', 'nanjing', 'suzhou', 'shanghai']
}
```

- ID 和内容只由 Journey revision 与预设选择决定。
- 相同 Journey 和选择必须深度相等。
- 不接收姓名、照片、自由文本、当前时间或 URL。
- 渲染使用 DOM API / `textContent`，不把内容字符串插入 `innerHTML`。
- 打印由家长明确点击触发，不自动下载、不上传。
- 打印样式隐藏导航、键盘、操作按钮和家长详情，只保留作品。

## 11. 本地存储 v2

根键：`typing-journey-state-v2`

```js
{
  schemaVersion: 2,
  preferences: {
    guideMode: 'guided' | 'independent' | null
  },
  passport: {
    unlockedCityIds: []
  },
  lastJourney: {
    journeyId: 'beijing-shanghai',
    journeyRevision: 1,
    snapshot: GameSnapshot
  } | null,
  lastResult: {
    kind: 'journey',
    journeyId: 'beijing-shanghai',
    journeyRevision: 1,
    correct: 33,
    errors: 0,
    elapsedMs: 0,
    accuracy: 100,
    cpm: 0,
    choices: {}
  } | {
    kind: 'legacy-v1-best',
    elapsedMs: 0,
    accuracy: 100,
    cpm: 0
  } | null
}
```

快照只含相对状态：

```js
{
  schemaVersion: 1,
  journeyId,
  journeyRevision,
  guideMode,
  phase,
  cursor,
  correct,
  errors,
  unlockedCityIds,
  pendingMomentId,
  completedMomentIds,
  choices,
  activeElapsedMs,
  breakState: {
    elapsedVisibleMs,
    promptShown
  } | null
}
```

恢复合同：

- Journey ID/revision、游标和 `correct` 不变量必须合法。
- 恢复保留 phase，设置 `suspension: { reason: 'restore' }`。
- 恢复不创建任何活动时钟锚点；孩子点击继续后才开始计时。
- 离开页面的时间永不进入统计。

存储 API：

```js
migrateV1ToV2(rawV1, validatedCatalog)
loadState(storage, validatedCatalog)
// { state, persistence, migrated }
// persistence:
// 'writable' | 'read-only-future-version' |
// 'read-only-corrupt-v2' | 'unavailable'

saveState(storage, state)
// { ok: true } | { ok: false, reason }

clearAll(storage)
// { ok, removedKeys, failedKeys }
```

迁移和保护规则：

- 无记录时返回可写默认 v2。
- 合法 v1 的中文城市名映射为 ID；历史 best 迁为 `legacy-v1-best`。
- 只有成功写入 v2 后才删除 v1；写失败保留 v1。
- 重复迁移结果相同。
- 未来版本与损坏 v2 进入只读保护模式，允许新旅程在内存中运行，但不覆盖原记录。
- 存储不可用时游戏仍可在内存中完成，并明确提示本次不会保存。
- 每次真实状态变化安排一次快照写入；同一 animation frame 可合并。
- 忽略键不写入；`pagehide` 只作尽力保存，不是唯一保存点。
- 完成时一次状态提交同时清空 `lastJourney`，更新 passport 和 journey `lastResult`。
- 清除只操作 v1、v2 两个明确键，并返回每个失败项。

## 12. 无障碍与输入合同

- 独立页面使用正确标题和主区域，不伪装成对话框。
- 只有暂停层使用 `role="dialog"`、焦点约束和背景隔离。
- 目标键不用 `aria-pressed`；可使用 `aria-current="true"` 和文字说明。
- 屏幕键盘区分 `targetKey` 与 `rovingKey`：只有 `rovingKey` 的 `tabIndex=0`。
- 方向键在 QWERTY 空间布局中移动漫游焦点；Enter/Space 激活当前漫游键。
- 目标变化时，若用户没有主动移动焦点，rovingKey 可跟随目标；否则保留用户位置。
- 硬件键盘用户只经过一个键盘 Tab 停靠点，不被迫 Tab 过 26 个键。
- 选择、休息、错误、暂停和完成均有文字与形状反馈，不只靠颜色。

## 13. 模块边界与构建闭包

新增：

- `src/content.js`
- `src/data/cities.js`
- `src/data/routes.js`
- `src/postcard.js`
- `src/render/postcard.js`
- `styles/postcard-print.css`
- `tests/content.test.js`
- `tests/migration.test.js`
- `tests/postcard.test.js`
- `docs/content/goal1-facts-v1.md`
- `docs/goals/goal-1-acceptance.md`

修改：

- `index.html`
- `src/app.js`
- `src/engine.js`
- `src/storage.js`
- `src/ui.js`
- `src/city-scenes.js`
- `styles.css`
- `scripts/build.mjs`
- `scripts/check.mjs`
- 现有相关测试

构建与检查必须从明确的模块清单或可验证遍历中覆盖新增文件。生产目录不得依赖开发目录中的未复制模块。

## 14. 测试先行实施批次

### Batch 1：内容真源与构建闭包

先写失败测试：

- 内容合法/非法矩阵、资产路径攻击、事实审阅引用、33 字符等价。
- build 产物包含所有被 `index.html` 与模块图引用的文件。
- check 对新增 JS 执行语法检查。

实现后门禁：`npm run check && npm test && npm run build`。

### Batch 2：参数化引擎与正交状态

先写失败测试：

- 不同长度 Journey。
- 输入忽略合同和统计不退化。
- 天津 choice、南京 break 的精确游标。
- phase / suspension 组合、幂等、显式 now 时钟。
- 快照不含活动时钟锚点，restore 保持暂停。

实现后门禁同上。

### Batch 3：v2 存储、迁移与恢复

先写失败测试：

- 空、合法 v1、重复迁移、写失败、损坏 v2、未来 v2、不可用 storage。
- 每次真实变化保存、忽略键不保存。
- 完成提交、清除记录和恢复不计离开时间。

实现后门禁同上。

### Batch 4：校准、选择、休息、暂停与无障碍

先写失败测试：

- 两次操作开始。
- 两模式路线与统计等价。
- 独立 choice / break 页面与 Escape 行为。
- 暂停焦点约束、背景 inert、返回焦点。
- roving tabindex、方向键与 Enter/Space。

实现后执行自动门禁和 1280×800、360×800 真浏览器验收。

### Batch 5：作品优先完成页与明信片

先写失败测试：

- 明信片确定性和选项差异。
- 无自由文本、当前时间和外部 URL。
- 完成页内容顺序、家长详情默认关闭。
- 打印样式只保留作品。

实现后执行完整 33 字符双模式、错误、暂停、刷新、清除、打印、reduced-motion 与生产资源扫描。

## 15. Image2 决策

Goal 1 不新增图片：

- 天津现有图已包含天津之眼、海河与桥。
- 南京和苏州现有图可表达休息前后。
- 六城桌面/手机 WebP 可组合明信片。

只有浏览器证据或真实儿童研究证明“两个天津发现无法辨认”时，才在独立 Image2 对话中请求最小无字叠加资产；风格必须与现有原创水彩和彩铅绘本一致。

## 16. 研究与停止条件

工程通过后状态只能是 `research_ready`。以下仍需真实家庭验证：

- 孩子是否理解两种提示模式。
- 天津选择是否带来自主感。
- 休息是否舒适而不打断。
- 明信片是否值得保存。
- 家长是否能避免用详情比较或施压。

未经 6–12 个年龄分层家庭首次试玩和约 7 日回访，不得声称“孩子更愿意继续”“减少家长接管”或“键位能力提高”。

Goal 1 通过工程门禁后强制停止，不自动开始 Goal 2。
