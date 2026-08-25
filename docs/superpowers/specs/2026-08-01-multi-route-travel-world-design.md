# “打字旅行”多路线旅行世界设计规格

状态：`approved_for_goal_execution`

日期：2026-08-01

适用范围：京沪旗舰 v1.1 之后的多路线产品方向、内容合同与分阶段研究门禁

关联总 PRD：`docs/superpowers/plans/2026-07-29-typing-journey-product-goal-prd.md`

## 1. 决策摘要

“打字旅行”采用“每条路线是一册独立主题绘本”的扩展模型，不采用大量地名题库，也不在当前阶段建设全国自由地图。

路线扩展的目标不是增加可玩的城市数量，而是让孩子产生三种连续感受：

1. 我亲手让一个地方醒来了。
2. 这一趟和上一趟真的不一样。
3. 我还想拿下一张车票，和家人继续走。

当前京沪线继续作为旗舰基线。下一条生产内容只允许先做“江南水乡”三城样章：杭州、绍兴、乌镇。样章通过工程门禁后停在 `research_ready`，必须经过真实儿童与家长对比试玩，才能决定补齐江南全线或制作第三条路线。

本规格可以现在完成，但不得把“用户确认长期方向”解释为“Goal 1 真实亲子 Gate A 已通过”。2026-08-01 用户明确授权先完成 MR-1 至 MR-3 工程扩展；这是实现顺序的例外，不替代年龄分层试玩、约 7 日回访或任何上线决策。

## 2. 已确认的产品事实

- 当前产品是零第三方运行时依赖的静态网页，使用原生 HTML、CSS 和 ES Modules。
- 当前京沪线从北京出发，经天津、济南、南京、苏州抵达上海，目标拼音共 33 个正确字符。
- Journey 引擎已经支持参数化路线、不同站数和动态字符总量。
- 正确按键推进列车并揭示水彩；错误按键不推进、不倒退、不要求删除。
- Goal 1 已实现提示校准、天津二选一、南京靠窗休息、暂停恢复、模板明信片和作品优先完成页；江南样章另有两次发现与绍兴船舱观察。
- 自动门禁当前为 `npm run check` 通过、`npm test` 85/85 通过、`npm run build` 通过。
- 当前工程状态是 `research_ready`，并不代表真实儿童喜爱度、学习效果或回访意愿已经验证。
- 当前目录不是 Git 仓库；本规格不授权初始化 Git、提交、推送、创建 PR 或部署。

## 3. 产品结果与反指标

### 3.1 主要结果

多路线扩展必须同时改善：

- **继续意愿：** 孩子完成后主动询问、选择或期待另一张车票。
- **旅行记忆：** 孩子能说出这一趟看到了什么，而不仅是打了哪些字母。
- **独立完成：** 第二次或第三次游玩时，家长寻找键位和流程提示减少。
- **真实成长：** 相同或相邻键位的首次正确率、提示依赖或连续输入稳定性改善。

### 3.2 反指标

- 新路线只更换背景和地名，核心体验完全相同。
- 孩子只为盖章跳过城市内容，不能复述旅行发现。
- 单次旅程超过 12 分钟仍没有自然结束点。
- 路线入口同时展示过多未解锁内容，制造错失压力。
- 为复练弱项连续机械重复同一个错误键超过 3 次。
- 用路线完成数量、速度或准确率比较孩子。
- 同时生产两条以上新路线，导致城市事实、绘本资产和测试审核失控。

## 4. 三种扩展策略

### 4.1 快速铺量

做法：一次加入大量城市和多条线路，共用相似结构和通用背景。

优点：短期内容数量明显。

缺点：最容易退化为地名题库；城市辨识度、事实审核和绘本资产质量迅速下降；无法确认孩子回来是因为新鲜感还是学习循环成立。

结论：不采用。

### 4.2 主题绘本路线

做法：每条路线具有独立旅行愿望、地理顺序、季节、色彩、情绪弧线、拼音机会和最终纪念作品。

优点：直接强化产品独特价值；路线差异可以被孩子感知和复述；适合样章验证与渐进扩展。

缺点：单条路线内容与视觉成本较高；需要稳定的数据、事实和资产合同。

结论：采用。

### 4.3 全国自由地图

做法：孩子在地图上自由选择任意城市和顺序。

优点：自主感强，长期想象空间大。

缺点：难以控制 5–8 分钟节奏、拼音难度和故事弧线；需要更复杂的导航、进度、存储和内容覆盖；容易让未制作城市成为空承诺。

结论：保留为远期探索，不进入当前路线图。

## 5. 路线产品合同

每条生产路线必须同时满足：

1. 一个孩子能用一句话复述的旅行愿望。
2. 3–7 个具有真实地理或交通关系的城市或地点。
3. 统一的季节、时间、主色和情绪变化。
4. 至少 3 个可以被孩子观察到的环境差异，而不是只换地标贴纸。
5. 从快速成功到较长输入的任务节奏。
6. 至少一次无输赢选择，且选择真实改变后续画面或纪念作品。
7. 至少一个可跳过的自然休息或观察时刻。
8. 一件路线独有的本地纪念作品。
9. 完整的事实来源、文化审核、资产哈希和双构图记录。
10. 不改变低挫败输入、隐私、离线和无障碍边界。

### 5.1 路线候选组合

| 优先级 | 路线 | 核心愿望 | 视觉弧线 | 主要拼音机会 | 当前状态 |
| --- | --- | --- | --- | --- | --- |
| 1 | 京沪高铁 | 坐高铁去看大江大城 | 清晨到晚霞 | 当前 33 字符基线 | 已完成旗舰 v1.1 |
| 2 | 江南水乡 | 坐小船穿过桥、水巷和春雨 | 雨雾青绿到暖灯 | `sh`、`zh`、`ang` | 仅允许三城样章 |
| 3 | 熊猫之旅 | 去山林寻找熊猫朋友 | 城墙到竹林与山城灯火 | `ch`、`x`、`ong` | 候选假设 |
| 4 | 海边夏天 | 沿海寻找风、船和灯塔 | 海蓝、金色沙滩到黄昏 | `q`、`y`、`ai` | 候选假设 |
| 5 | 丝路星空 | 穿过城墙、走廊、沙漠和星空 | 金色到深蓝 | 长拼音、跨手输入 | 候选假设 |
| 6 | 冰雪列车 | 去北方找第一场大雪 | 冬日蓝到城市灯火 | `sh`、`ch`、`eng` | 候选假设 |

候选排序可以因真实研究改变，但任何时候最多只有一条新路线处于生产状态。

## 6. 终局儿童体验

### 6.1 旅行册首页

孩子首先看到一本摊开的旅行册，而不是课程表：

- 上次走过的路线以印章和作品表示。
- 当前可玩的车票最多 3 张，默认把“继续上次旅程”放在第一位。
- 未生产路线不占据主要选择位；最多展示一张明确标注为预告的封面角。
- 路线卡不显示“难度 1/2/3”，改用旅行愿望、时长和景色表达差异。
- 家长入口退到二级位置，不插入孩子出发流程。

### 6.2 标准旅程循环

```mermaid
flowchart LR
    A["旅行册：最多三张车票"] --> B["选择本次旅行愿望"]
    B --> C["3–5 个熟悉字母热身"]
    C --> D["输入城市名或特色词"]
    D --> E["正确键：列车前进、城市苏醒"]
    E --> F{"当前城市完成？"}
    F -- "否" --> D
    F -- "是" --> G["12–20 秒到站时刻"]
    G --> H{"本章结束？"}
    H -- "否" --> D
    H -- "是" --> I["盖章并生成路线纪念页"]
    I --> J["下一张车票露出一角或自然结束"]
```

### 6.3 路线差异必须进入五个层面

- **地理层：** 行进方向、前后站和交通方式不同。
- **环境层：** 地貌、天气、植物、建筑和时间变化不同。
- **动作层：** 正确按键触发的细节变化与当地场景相关。
- **声音层：** 用户主动打开后，只使用短促本地环境提示音，不自动播放长旁白或背景音乐。
- **记忆层：** 选择、印章、图鉴和纪念作品能让孩子分辨这趟旅行。

## 7. 江南水乡三城样章

### 7.1 样章目标

用最小可玩内容验证四件事：

1. 第二条路线能否在不修改输入判定核心的情况下接入。
2. 不同交通与场景叙事是否让孩子明确感到“这是另一趟旅行”。
3. `sh`、`zh`、`ang` 等拼音片段能否自然出现在内容中，而不是机械专项训练。
4. 新路线的再次游玩意愿是否不低于京沪基线。

### 7.2 三城顺序与情绪弧线

| 城市 | 旅行时刻 | 无字场景核心 | 输入目标 | 到站微事件 | 纪念变量 |
| --- | --- | --- | --- | --- | --- |
| 杭州 | 春雨后的清晨 | 西湖水面、远山、堤岸、荷叶与小船 | `hangzhou` | 雨停后水面出现一圈圈涟漪，小船缓慢进入 | 选择“追一片荷叶”或“看远山云开” |
| 绍兴 | 午后水巷 | 乌篷船、石桥、临水屋檐与河埠 | `shaoxing` | 乌篷船从桥洞穿过，桥下光影苏醒；可在船舱停一停，再继续前往乌镇 | 选择“坐乌篷船”或“数一座石桥” |
| 乌镇 | 傍晚到暖灯 | 河道、木屋、拱桥、窗灯和倒影 | `wuzhen` | 第一盏灯亮起，随后暖光沿河倒映 | 由前两次选择生成不同夜航纪念页 |

样章只使用城市名 L1 任务。特色词、短语和弱项复现属于后续 Goal，不与第二条路线首次接入混在同一范围。

### 7.3 样章时长预算

- 路线选择与介绍：20–35 秒。
- 杭州：45–75 秒。
- 绍兴：45–75 秒。
- 乌镇：40–65 秒。
- 到站观察、两次选择与一次可跳过的船舱停靠：75–130 秒。
- 盖章、纪念页与自然结束：45–70 秒。
- 目标总时长：4–6 分钟；任何孩子到 8 分钟时必须可自然结束。

### 7.4 样章完成作品

完成后生成一张本地“江南夜航折页”：

- 左侧显示三城印章与手绘水路。
- 右侧显示乌镇夜航完整水彩。
- 两次预设选择决定荷叶、云、船、桥或灯光的组合。
- 不包含姓名、照片、自由文本、上传、分享链接或第三方字体。
- 可由家长显式打印；儿童完成页不自动触发打印或下载。

## 8. 信息架构

```text
旅行册首页
├── 继续上次旅程
├── 选择新车票
├── 我的旅行护照
└── 给陪伴者

路线选择
├── 京沪旗舰线
├── 江南水乡样章
└── 一张明确的下一路线预告

路线详情
├── 旅行愿望
├── 城市顺序与预计时间
├── 本次会看到什么
└── 检票出发

旅行游戏
├── 当前城市绘本观察窗
├── 当前拼音与下一键
├── 指法提示与屏幕 QWERTY
├── 路线进度
└── 暂停或先停在这里

到站时刻
├── 完整水彩城市
├── 12–20 秒微事件
├── 一条适龄事实
└── 无输赢选择或印章

旅行护照
├── 已完成路线册
├── 城市印章与图鉴
├── 路线纪念作品
└── 下一张车票

给陪伴者
├── 本次旅行详情
├── 一条陪伴建议
├── 隐私与本地数据
└── 清除或家长主动打印
```

### 8.1 页面状态与练习状态分离

页面状态：`home`、`route-select`、`route-detail`、`journey`、`station-moment`、`passport`、`complete`。

练习状态：`playing`、`choice`、`break`、`completed`，以及正交的 `suspension`。

页面导航不得直接修改正确字符数、错误数、目标游标或有效计时；练习状态不得隐式决定全局页面历史。

## 9. 版本化内容合同

### 9.1 顶层目录

```js
{
  schemaVersion: 2,
  release: {
    id: "2026-jiangnan-sample-r1",
    status: "approved"
  },
  cities: [],
  tasks: [],
  routeChapters: [],
  moments: [],
  workTemplates: [],
  assetSets: [],
  routes: []
}
```

发布产物必须由构建脚本在 `release` 中追加 `catalogSha256` 与 `fileManifestSha256`；两者都必须是基于实际文件计算的 64 位小写十六进制 SHA-256。源码示例不填写虚构摘要，校验器拒绝生产包缺少或伪造这两个字段。

### 9.2 Route

```js
{
  id: "jiangnan-sampler",
  revision: 2,
  status: "sample",
  title: "江南水乡",
  promise: "坐小船穿过桥、水巷和春雨",
  childQuestion: "天慢慢变黑时，水里的灯会变成什么样？",
  transport: "boat-and-rail",
  departureContext: {
    fromCityId: "beijing",
    narrative: "从北京出发，去江南找一条会亮起来的水巷。"
  },
  estimatedMinutes: { min: 4, max: 6, hardStop: 8 },
  visualArc: {
    season: "spring",
    startTime: "morning-after-rain",
    endTime: "evening-lanterns",
    paletteIds: ["mist-green", "water-blue", "lantern-amber"]
  },
  chapterIds: [
    "jiangnan-sample-01-hangzhou",
    "jiangnan-sample-02-shaoxing",
    "jiangnan-sample-03-wuzhen"
  ],
  workTemplateId: "jiangnan-night-voyage",
  availability: "playable",
  reviewId: "jiangnan-route-review-v1"
}
```

验证规则：

- `id` 全目录唯一，只允许小写字母、数字和连字符。
- `chapterIds` 长度为 2–7，顺序不能重复，必须全部存在；它们是本路线实际输入和抵达的绘本章节。
- 每个 RouteChapter 必须引用一个 Canonical City；同一 City 可以出现在不同路线的不同 RouteChapter 中。
- `estimatedMinutes.min <= max <= hardStop <= 12`。
- 生产路线必须有唯一 `workTemplateId`、至少一个被引用章节包含 Moment，并具有审核记录。
- `availability` 只允许 `playable`、`preview`、`hidden`；预告路线不能被启动。
- `departureContext` 只提供家庭出发叙事，不算作输入章节；其中城市必须存在。
- `status: sample` 的路线最多 3 个章节，不能伪装成完整路线。

### 9.3 City

```js
{
  id: "shaoxing",
  name: "绍兴",
  pinyin: {
    display: "shaoxing",
    input: "shaoxing",
    syllables: ["shao", "xing"],
    inputPolicy: "explicit-ascii-pinyin-v1"
  },
  provinceLevelRegion: "zhejiang",
  facts: [{
    id: "shaoxing-water-lanes",
    text: "绍兴水巷里常能看到低低的石桥和乌篷船。",
    ageBand: "5-9",
    reviewStatus: "approved",
    sourceRecordIds: ["shaoxing-source-1", "shaoxing-source-2"],
    reviewRecordId: "docs/content/jiangnan-water-towns/fact-sources.md#shaoxing-water-lanes"
  }]
}
```

验证规则：

- 当前样章的 `pinyin.display` 与 `pinyin.input` 都只允许小写 `a-z`；是否显示声调另设研究，不在本 Goal 静默改变。
- `pinyin.syllables.join("") === pinyin.input`。
- 城市事实必须 20–80 个汉字并引用 `approved` 审核记录。
- 每条事实至少引用两个本地记录的来源；review 文件和锚点必须真实存在。
- Canonical City 不承载路线场景、到站文案、印章或作品片段；这些都属于 RouteChapter。

### 9.4 RouteChapter

```js
{
  id: "jiangnan-sample-02-shaoxing",
  routeId: "jiangnan-sampler",
  ordinal: 2,
  cityId: "shaoxing",
  role: "middle",
  title: "穿过午后的石桥",
  narrativeBeat: "乌篷船从桥洞里慢慢驶来。",
  taskIds: ["sx-city"],
  sceneAssetSetId: "jiangnan-shaoxing-water-lane-v1",
  momentIds: ["sx-choice", "sx-water-lane-break"],
  stamp: {
    id: "jiangnan-shaoxing-bridge-stamp",
    label: "绍兴石桥",
    visualToken: "stone-bridge"
  },
  workContribution: {
    slotId: "middle-panel",
    contentToken: "shaoxing-water-lane"
  }
}
```

验证规则：

- `routeId`、`cityId`、`taskIds`、`sceneAssetSetId` 和 `momentIds` 引用必须全部存在；`workContribution.slotId` 必须存在于路线的 WorkTemplate。
- 同一路线的 `ordinal` 从 1 连续递增，不得重复或跳号。
- RouteChapter 承载路线专属季节、叙事、场景、任务、Moment、印章和作品片段。
- 同一 Canonical City 可以被多条路线引用，但 RouteChapter ID、资产、叙事和作品片段必须隔离。

### 9.5 Task

```js
{
  id: "sx-city",
  routeId: "jiangnan-sampler",
  cityId: "shaoxing",
  level: "L1",
  kind: "city-name",
  target: "shaoxing",
  displayZh: "绍兴",
  learningTags: ["sh", "ao", "x", "ing"],
  attemptPolicy: {
    wrongKeyAdvances: false,
    resetOnError: false,
    maxImmediateRepeat: 0
  }
}
```

验证规则：

- 样章只启用 `L1 city-name`。
- `target` 必须与城市 `pinyin.input` 相等；未来特色词任务另用受审内容表。
- `attemptPolicy` 不得覆盖低挫败输入核心。
- `learningTags` 只用于内容审核和研究分析，不在儿童界面显示难度或弱项标签。

### 9.6 Moment、WorkTemplate 与 AssetSet

Moment 只允许预设安全选择、可跳过观察和到站动画；不得包含自由输入、倒计时压力或付费动作。每个章节使用显式有序 `momentIds`；同一到站点的多个 Moment 必须按其声明顺序串联，不能依赖“找到第一个未完成事件”的运行时猜测。

```js
{
  id: "sx-choice",
  routeChapterId: "jiangnan-sample-02-shaoxing",
  ordinal: 1,
  trigger: { kind: "after-task", taskId: "sx-city" },
  kind: "choice",
  required: true,
  prompt: "乌篷船要从哪边穿过石桥？",
  options: [
    { id: "under-willow", label: "柳树这边", visualToken: "willow-bank" },
    { id: "under-lantern", label: "灯笼这边", visualToken: "lantern-bank" }
  ]
}
```

Moment 验证规则：同一章节的 `ordinal` 连续且唯一；trigger 引用本章节任务；`choice` 恰有 2–3 个无优劣选项并要求选择；`break` 必须可跳过；`arrival` 不得被前一个 Moment 阻断。任何 Moment 都不能修改正确字符数、错误数或任务游标。

WorkTemplate 必须显式声明作品类型、章节槽位、choice 绑定、印章来源和打印策略。作品由路线 ID、已完成章节和安全选择确定性生成；同一输入产生同一作品；缺失必选选择时必须拒绝生成，不得随机补值。

```js
{
  id: "jiangnan-night-voyage",
  routeId: "jiangnan-sampler",
  revision: 1,
  kind: "storybook-foldout",
  slots: [
    { id: "left-panel", chapterId: "jiangnan-sample-01-hangzhou" },
    { id: "middle-panel", chapterId: "jiangnan-sample-02-shaoxing" },
    { id: "right-panel", chapterId: "jiangnan-sample-03-wuzhen" }
  ],
  choiceBindings: [
    { momentId: "sx-choice", targetSlotId: "middle-panel" }
  ],
  stampSource: "completed-chapters",
  printPolicy: "parent-explicit-a4-landscape"
}
```

WorkTemplate 验证规则：每个生产章节恰好占一个槽位；槽位、Moment 与章节引用全部存在且属于同一路线；必选选择都有绑定；未完成章节不能生成对应印章或作品内容；作品数据只包含受审 ID 和预设 token，不包含自由文本。

AssetSet 必须同时记录桌面与手机相对路径、像素尺寸、字节数、SHA-256、object position、无障碍描述、来源记录和审核状态。资产只能是仓库内相对 WebP 路径，禁止协议、绝对路径、`..` 和查询字符串；桌面与手机必须是独立构图，不能由单图裁切冒充验收。

AssetSet 字段合同：`id`、`routeChapterId`、`status`、`desktop`、`mobile`、`ariaDescription`、`sourceRecordIds`、`reviewRecordId`。`desktop` 与 `mobile` 分别必须包含 `path`、`width`、`height`、`bytes`、`sha256`、`objectPosition`；生产状态只接受 1600×700 桌面 WebP 和 900×720 手机 WebP、实际文件字节数及实际 SHA-256。`status` 只允许 `draft`、`reviewed`、`approved`，只有 `approved` 可以进入生产目录。

## 10. 本地状态与迁移

多路线需要把当前单路线 v2 迁移为路线级护照 v3；继续只使用一个明确的本地根键，但不能让一条路线的 revision 不匹配锁死全部记录：

```js
{
  schemaVersion: 3,
  preferences: { guideMode: "guided" },
  inProgress: {
    routeId: "jiangnan-sampler",
    routeRevision: 1,
    snapshot: {}
  },
  passport: {
    routes: {
      "beijing-shanghai": {
        highestCompletedRevision: 1,
        completedChapterIds: [],
        stampIds: [],
        discoveryOptionIds: [],
        completionCount: 1,
        latestWorkId: "work-1"
      },
      "jiangnan-sampler": {
        highestCompletedRevision: 1,
        completedChapterIds: [],
        stampIds: [],
        discoveryOptionIds: [],
        completionCount: 0,
        latestWorkId: null
      }
    }
  },
  works: [],
  lastResult: null
}
```

边界：

- 不保存原始逐键日志、自由文本、儿童身份或成人帮助判断。
- 活跃旅程快照必须包含 `routeId` 和 `routeRevision`；单条路线版本不匹配时只隔离该 `inProgress`，保留其他路线护照和兼容作品，存储继续可写。
- 未知未来 schema 或损坏数据保持只读，不得被新版本静默覆盖。
- 本地只保留最近 6 件结构化作品，避免无限增长和 `localStorage` 超限。
- “清除本机全部旅行记录”仍只操作显式存储键。

## 11. 视觉与资产生产合同

### 11.1 统一风格

- 原创 2D 手绘动画绘本。
- 水彩晕染、彩铅细节和少量平涂色块。
- 温暖、明亮、具有家庭旅行期待。
- 不直接复制或声称模仿在世艺术家的独特风格。
- 图片不出现文字、拼音、数字、标牌、Logo、商标、水印或 UI。

### 11.2 城市差异审核

每座城市必须先提交一页“城市识别矩阵”：

- 必须出现的地貌、建筑、植物、交通和天气语汇。
- 禁止混入的其他城市地标或环境语汇。
- 桌面构图中为拼音、路线和指法 UI 保留的位置。
- 手机构图中为三排键盘和下一键提示保留的位置。
- 文化敏感项、事实来源和审核人状态。

### 11.3 交付规格

- 每城桌面 WebP：1600×700。
- 每城手机 WebP：900×720。
- PNG 母版只进入设计归档，不进入生产 `dist`。
- 每个生产文件记录字节数和 SHA-256。
- 资产包记录总大小、SHA-256、内部校验和、符号链接数量和生成提示词。
- 接入前人工检查伪文字、Logo、地标混淆、手部或动物畸形、错误交通方式和关键元素裁切。

## 12. 技术演进

### 12.1 保留

- 纯函数 Journey 输入引擎和统计逻辑。
- 内容校验层与深冻结数据。
- CSS 自定义属性驱动的城市揭示和列车进度。
- 版本化存储、异常降级和未来版本只读保护。
- 原生构建、Node 内置测试和静态部署能力。

### 12.2 只在需要时拆分

多路线首个工程 Goal 允许增加：

```text
src/
├── catalog.js             # 多路线目录读取与可用性过滤
├── route-session.js       # 选择路线并创建 Journey 的纯函数
├── render/
│   ├── route-select.js
│   └── passport.js
└── data/
    ├── routes.js
    ├── cities.js
    ├── chapters.js
    ├── tasks.js
    ├── moments.js
    ├── works.js
    └── assets.js
```

不引入框架、路由库、状态管理库、云 API、数据库或通用内容管理系统。只有单文件职责已经影响测试和理解时才拆分，不做与多路线无关的重构。

## 13. 性能、兼容性与无障碍

### 13.1 性能预算

- 初次可玩页面不预加载所有未来路线母版。
- 首页只预加载当前和上次路线封面；进入路线详情后再预加载该路线第一城 WebP。
- 单条三城样章生产 WebP 总预算建议不超过 1.8 MB；单张桌面建议不超过 240 KB，手机不超过 180 KB。
- 运行时不得产生外部网络请求。
- 在中等性能设备上，按键到 DOM 状态更新目标小于一帧；不使用排队动画控制正确字符状态。

### 13.2 兼容性

- 最新 Chrome、Edge、Safari。
- 1280×800 和 360×800 为每个 Goal 的固定验收视口。
- 真实触屏、实体键盘、Safari 和 Edge 必须与自动 Chromium 验收分开报告。

### 13.3 无障碍

- 所有路线和城市状态同时使用文字、位置、形状或语义，不只依赖颜色。
- 暂停层保持真实 dialog、焦点约束、Escape 恢复和焦点返回。
- 屏幕键盘不迫使实体键盘用户依次 Tab 过 26 个键。
- 主操作按钮的触控目标至少 44×44 CSS px；屏幕键盘键帽高度至少 44px。360px 窄屏下字母键宽度允许小于 44px，但必须记录实际尺寸，并通过真实触屏误触观察，不能仅凭 Chromium 截图判定可用。
- `prefers-reduced-motion` 取消非必要过渡，但不删除列车位置、场景进度或到站状态。
- 路线选择和护照使用语义标题、列表、按钮和可理解的可访问名称。

## 14. 测试与研究门禁

### 14.1 自动门禁

每个 Goal 必须执行：

```bash
npm run check
npm test
npm run build
```

新增合同至少覆盖：

- Route、Canonical City、RouteChapter、Task、Moment、WorkTemplate、AssetSet 的 schema 正反例。
- 未知、重复、循环或预告路线不可启动。
- 动态站数和字符总量，不允许回退到京沪硬编码。
- 路线选择不改变输入计数和计时。
- 不同路线的恢复、重开、删除和版本不匹配。
- 相同选择生成相同作品，不同选择生成可观察差异。
- 外部 URL、绝对路径、目录穿越、未审事实和缺失资产被拒绝。
- `dist` 只包含运行文件和生产 WebP，不包含 PNG 母版、测试、报告、数据库或运行状态。

### 14.2 浏览器验收

- 1280×800：选择京沪与江南，各完成一次完整流程。
- 360×800：场景、拼音、下一键、手指和三排键盘均可见可用，无横向滚动。
- 错误键不推进列车、场景或城市游标。
- 暂停、窗口失焦、页面隐藏、恢复和“先停在这里”保持当前路线与 phase。
- 刷新恢复不能串到另一条路线。
- 完成页展示正确路线作品、城市印章和下一张车票。
- 控制台无 error/warn；资源全部本地；reduced-motion 功能完整。

### 14.3 安全与交付检查

- 扫描 `.env`、API Key、Token、Cookie、私钥、数据库和浏览器状态。
- 扫描外部运行时 URL、动态 HTML 注入、符号链接和意外可执行文件。
- 记录源码基线、ZIP 大小、SHA-256、内部校验和与解压测试。
- 图片母版、研究材料和对话记录不进入生产构建。
- `npm run check` 或其调用的确定性脚本必须验证事实 review 文件、标题锚点、批准文案一致性、完整运行模块闭包体积和生产文件 manifest；不能只在交付时人工声明。

### 14.4 真实亲子研究

工程门禁不能验证：

- 孩子能否理解两条路线的差异。
- 新路线是产生短期新鲜感，还是提高真实回访意愿。
- 江南选择和到站时刻是否增强旅行感而非打断打字。
- 5–6 岁是否能在 4–6 分钟内舒适完成三城样章。
- 家长是否理解路线纪念作品和二级成长详情。

样章研究至少包含：

- 6–12 个年龄分层家庭；5–6、7–8、8–9 岁分别记录。
- 每个家庭体验京沪短段与江南样章，顺序交叉，避免固定顺序偏差。
- 记录孩子自主选票、成人接管、流程中断、城市复述和主动继续意愿。
- 约 7 日后至少一次回访，确认不是一次性新鲜感。
- 所有结论标记为观察事实、家长解释或产品推断。

## 15. 分阶段产品门禁

### MR-0：精确基线与证据闭环

状态：`engineering_evidence_complete`（只代表自动工程证据；不代表 Gate A 真实家庭研究通过）

进入条件：本规格通过用户书面审阅。

产出：精确源码清单、事实 review 文件与锚点检查、完整运行模块体积统计、秘密/外部 URL/符号链接/资产闭包脚本，以及自动、历史浏览器、真实设备和真实研究分层报告。

停止条件：只修复证据链和门禁，不改变儿童可见玩法，不生成江南资产。

### Gate A：京沪真实家庭验证

状态：`research_pending`

进入条件：MR-0 完成；Goal 1 京沪旗舰仍通过自动门禁和最终版本浏览器复跑。

产出：6–12 个年龄分层家庭的首次试玩与约 7 日回访，明确核心循环、选择、休息、作品和成人接管问题。

执行材料：`docs/research/gate-a-runbook.md`、`docs/research/child-pilot-guide.md`、`docs/research/observation-sheet.md`、`docs/research/parent-interview.md`、`docs/research/findings-template.md`。

停止条件：状态只允许 `research_pending`、`research_ready` 或 `validated_for_next_goal`；专家判断和自动测试不能代替 Gate A。

### MR-1：单路线实现中立化

进入条件：Gate A 没有发现必须先重做核心循环的 P0/P1 产品问题；或有用户明确记录的工程实现例外（当前适用）。

产出：City/RouteChapter 分离，Task、Moment 队列、WorkTemplate、AssetSet 和通用内容验证；`app.js`、HTML、作品渲染不再硬编码京沪；路线级存储 v3 和 v2→v3 迁移。

停止条件：仍然只有京沪一条可玩路线；33 字符、天津选择、南京休息、五城作品和现有记录等价通过后停止，不提前增加江南数据或图片。

### MR-2：江南内容与资产预生产

进入条件：MR-1 数据合同冻结并完成京沪回归。

产出：杭州、绍兴、乌镇内容矩阵、每条事实至少两个来源、城市差异矩阵、6 张生产 WebP、AssetSet 清单、两次安全选择和夜航折页说明。

停止条件：所有内容和资产审核为 `approved` 后停止；不修改运行时，不制作南浔、苏州或第三条路线。

### MR-3：江南三城可玩样章

进入条件：MR-1 与 MR-2 全部通过。

产出：双路线车票页、继续上次旅程优先、杭州—绍兴—乌镇 22 字符样章、有序 Moment、三枚印章、夜航折页、路线护照和路线资产按需加载。

停止条件：工程门禁和双视口浏览器验收通过后状态只能是 `research_ready`；不自动补齐南浔和苏州。此状态不代表 Gate A 或 Gate B 已通过。

### Gate B：双路线比较研究

进入条件：MR-3 最终版本通过工程、浏览器与指定真实设备门禁。

产出：6–10 个家庭交叉平衡路线顺序，记录路线理解、选择帮助、城市复述、继续意愿、第二次输入意愿与 7 日回访。

停止条件：证据不支持时调整或淘汰样章；不得把“喜欢新图片”自动解释为“愿意继续练习”。

### MR-4：完整江南路线与第三路线候选

进入条件：Gate B 支持江南样章，且京沪已经获得约 4 周真实回访证据。

产出：先增加南浔和路线专属苏州 RouteChapter，完成后再次研究；只有两条完整路线均有回访证据，才从海边、熊猫、丝路或冰雪中选择一条做 2–3 城样章。

停止条件：任何时候最多一条新路线处于生产状态；完整江南完成后不自动进入第三条路线。

## 16. 非目标

- 全国自由地图和全中国城市批量生产。
- 云账号、跨设备同步、学校、班级或教师后台。
- 在线多人、好友、排行榜、签到、抽卡或付费墙。
- 在线 AI 生成儿童题目、开放聊天或自动评价。
- 儿童自由文本、照片、语音、位置或个人资料收集。
- 框架重写、云后端、数据库和 CMS。
- 中文输入法课程、声调教学或“教会拼音”的产品承诺。
- 在真实研究前同时补齐江南路线和制作第三条路线。

## 17. 决策与升级规则

- 当前获准的是完成和审阅本设计规格，不是立即实现。用户书面审阅通过后可以编写 MR-0 详细工程计划；MR-1 及后续实际执行仍受 Goal 1 真实亲子 Gate A 约束。
- 江南三城样章是当前推荐假设，不是不可更改的事实。若 Goal 1 真实家庭研究显示城市选择、休息或作品机制本身不成立，应先修正旗舰体验。
- 任何扩展路线都不得削弱“正确按键—世界变化—抵达—家庭纪念”的因果链。
- 每个 MR Goal 和研究 Gate 都必须单独创建 Codex Goal、单独验收、单独停止。
- 未经用户明确授权，不提交、不推送、不创建 PR、不部署、不迁移数据库、不操作真实用户数据。

## 18. 规格验收清单

- [x] 用户确认采用主题绘本路线模型。
- [x] 用户确认下一条内容只做江南水乡三城样章。
- [x] ChatGPT Pro 独立审阅结论已核对并记录采纳或拒绝理由。
- [x] Route、Canonical City、RouteChapter、Task、Moment、WorkTemplate、AssetSet 合同没有占位字段或互相矛盾。
- [x] 信息架构、输入状态和页面状态边界清楚。
- [x] 视觉、内容、事实、哈希和双构图合同可验收。
- [x] 自动、浏览器、真实设备和家庭研究证据明确分层。
- [x] MR-0、Gate A、MR-1、MR-2、MR-3、Gate B、MR-4 都有进入条件和停止条件。
- [x] 非目标和权限边界完整。
- [ ] 用户审阅书面规格后，才进入详细实施计划。

## 19. 外部审阅采纳记录

已采纳：主题绘本路线而非城市题库；杭州—绍兴—乌镇三城样章；Canonical City 与 RouteChapter 分离；现有京沪实现先路线中立化；路线级存储 v3；显式有序 Moment；路线作品模板；MR-0、Gate A、MR-1、MR-2、MR-3、Gate B 的可停止阶段。

已纠正：ChatGPT Pro 首次报告把首版 ZIP 未包含 `docs/content/goal1-facts-v1.md` 视为事实审校记录缺失。独立核验确认该文件一直存在于本地仓库，v2 ZIP 已补入；六个锚点和六条批准文案全部匹配。该仓库 P0 结论正式撤回，保留“将文件、锚点和文案一致性纳入自动门禁”的加固建议。

未进入当前生产承诺：带声调显示、完整江南五城、第三条路线、弱项自适应、全国地图、实体产品和任何学习效果宣称。它们只能由后续研究证据重新进入决策。
