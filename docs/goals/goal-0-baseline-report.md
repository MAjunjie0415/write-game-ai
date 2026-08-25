# Goal 0 基线冻结报告

状态：`research_ready`
执行日期：2026-07-29
范围：v1.0 工程与视觉基线、真实家庭试玩材料
明确未做：玩法修改、新图片、真实儿童研究、提交、推送、PR、部署

## 1. 结论

- `SOURCE_FACT`：当前 v1.0 自动门禁、Chromium 桌面/手机主流程和本地运行时资产边界通过。
- `EXPERT_INFERENCE`：逐字水彩苏醒、城市可辨识场景和非倒退错误反馈构成了有潜力的低挫败旅行循环。
- `USER_RESEARCH_REQUIRED`：孩子是否愿意持续回来、是否减少成人帮助、是否形成键位成长和城市记忆尚未验证。

因此 Goal 0 只能标记为 `research_ready`，不能标记为“真实家庭验证通过”或“产品有效”。

## 2. 权威基线

项目目录：`/Users/majunjie/Projects/01_ship/write-game-ai`

- 当前目录不是 Git 仓库，因此没有可记录的 commit，也无法创建隔离 Git worktree。
- 为避免覆盖已有本地成果，本阶段只新增研究与报告文档；未修改玩法源码、测试、样式或图片。
- 源码基线包：`artifacts/source-bundles/typing-journey-storybook-final.zip`
- 基线包大小：2,870,727 bytes
- 基线包 SHA-256：`73a773285630688a1912c4e57451d4299bf9a2a4457e0ad30059e34d85758535`
- 产品 Goal PRD SHA-256：`3bf7e964c7b304040589df1de0a6c698b81658ea6ab187ec0523711ebe89d1dc`
- 运行环境：Node.js `v22.22.3`、npm `10.9.8`；`package.json` 要求 Node.js `>=20`。

核心文件冻结哈希：

| 文件 | bytes | SHA-256 |
| --- | ---: | --- |
| `index.html` | 7,687 | `3feb0cce326d80ffb15ee00cc5b892fa099130cb51f7660b9ad410428aab408f` |
| `styles.css` | 35,664 | `dd557c6c5e99e4a103f52b9eddc59b5e7958b39d06917e8a6ac98b0d1b8809d5` |
| `src/app.js` | 9,341 | `b7c93ef1070e2b52af2d267db7ebe425b1fe2e69d3d12b45b8e6bc6cc9bce8a6` |
| `src/city-scenes.js` | 3,820 | `78dce0470ed16f6350389426279a4074d7fa89d2b7f08566e6e34b729e09532e` |
| `src/engine.js` | 4,606 | `2d1614a8bb1a1cc37475d8e08f9da553e5593f6897a442488778f76ee1e1b673` |
| `src/storage.js` | 1,347 | `1cdfc7f2cb88d05c256238308d46b966ec8b32aabce92c4d7e2d886684ca283a` |
| `src/ui.js` | 373 | `b443b47d5ea1ad62265f10eeacf11293bfc369493adccbae0818c36d43a6f91b` |

## 3. 自动门禁

本轮从当前源码重新执行：

| 门禁 | 结果 | 证据 |
| --- | --- | --- |
| `npm run check` | 通过，退出码 0 | 31 个文本文件、6 个 JavaScript 模块 |
| `npm test` | 通过，退出码 0 | 25/25，0 失败 |
| `npm run build` | 通过，退出码 0 | `dist/` 成功生成 |

构建产物事实：

- `dist/` 共 19 个文件：HTML、CSS、5 个 ES Modules、12 张运行时 WebP。
- 运行时 WebP 合计 1,474,662 bytes；19 个生产文件合计 1,537,500 bytes；构建脚本报告 52,692 core bytes。
- `dist/` 没有符号链接，不含 PNG/JPEG 母版、数据库或浏览器状态。

以上是 `SOURCE_FACT`，不代表真实设备、生产环境或儿童体验通过。

## 4. Chromium 主流程复验

本地地址：`http://127.0.0.1:4173/`
浏览器：Codex 内置 Chromium
本轮没有部署或外部网络验证。

### 1280×800

- `SOURCE_FACT`：视口实际为 1280×800，页面 `scrollWidth=1280`，无横向溢出。
- `SOURCE_FACT`：故意输入错误 `X` 后，全程仍为 0/33，场景揭示和列车进度均为 0。
- `SOURCE_FACT`：随后输入正确 `T`，全程变为 1/33；天津为 1/7；`--scene-reveal=1/7`；`--journey-progress=1/33`；下一键变为 I、提示右手中指。
- `SOURCE_FACT`：完成剩余字符后，结果为正确 33、错误 1、准确率 97%，出现 5 枚城市印章和 5 张旅行图鉴。
- `SOURCE_FACT`：浏览器 warning/error 日志为空。

### 360×800

- `SOURCE_FACT`：游戏主流程 `scrollWidth=360`、`scrollHeight=800`，无横向溢出。
- `SOURCE_FACT`：城市场景、目标拼音、下一键、手指提示和三排屏幕键盘均在 800px 首屏内。
- `SOURCE_FACT`：26 个屏幕键最小高度为 44px；窄屏字母键宽度随布局缩放，最小约 25.14px。
- `SOURCE_FACT`：错误 `X` 不推进；正确 `T` 后场景与总路程分别变为 1/7 和 1/33。
- `SOURCE_FACT`：浏览器 warning/error 日志为空。

持久视觉证据：

- `artifacts/redesign/image2/phase3-storybook/qa/screenshots/desktop-welcome-1280x800.png`
- `artifacts/redesign/image2/phase3-storybook/qa/screenshots/desktop-game-1280x800.png`
- `artifacts/redesign/image2/phase3-storybook/qa/screenshots/desktop-complete-1280x800.png`
- `artifacts/redesign/image2/phase3-storybook/qa/screenshots/mobile-game-360x800.png`
- `artifacts/redesign/image2/phase3-storybook/qa/screenshots/mobile-arrival-360x800.png`
- `artifacts/redesign/image2/phase3-storybook/qa/screenshots/mobile-atlas-360x800.png`

本轮自动输入产生的速度和本机历史最佳不是儿童研究数据，不用于产品有效性判断。

## 5. 视觉与 Image2 资产锁

Goal 0 不需要新图片。当前视觉基线继续锁定为：

- 原创 2D 儿童旅行绘本。
- 水彩晕染、彩铅细节、暖纸底色、墨蓝手绘线和珊瑚红路线。
- 同一目标城市从灰蓝线稿随正确字符逐步苏醒为水彩。
- 图片中不包含文字、拼音、数字、标牌、商标、水印或 UI。
- 北京、天津、济南、南京、苏州、上海分别保留可辨识的本地语汇。

视觉真源：

- `artifacts/redesign/image2/phase3-storybook/previews/desktop-contact-sheet.jpg`
- `artifacts/redesign/image2/phase3-storybook/previews/mobile-contact-sheet.jpg`
- `artifacts/redesign/image2/phase3-storybook/prompts/`
- `artifacts/redesign/image2/phase3-storybook/DELIVERY_RECORD.md`

后续 Goal 若确需新图，必须继续使用 Image2，并在接入前与以上联系表做风格、城市语汇、无字边界和双构图一致性验收。不得直接声称模仿在世艺术家的独特风格。

## 6. 证据分级清单

| ID | 结论 | 标签 | 当前证据 |
| --- | --- | --- | --- |
| B01 | 正确键推进，错误键不倒退 | `SOURCE_FACT` | 引擎测试与双视口浏览器复验 |
| B02 | 33 个正确字符可完成五站旅程 | `SOURCE_FACT` | 25 项测试、桌面完整主流程 |
| B03 | 当前画面采用逐字灰稿到水彩揭示 | `SOURCE_FACT` | CSS 变量、浏览器计算值、视觉截图 |
| B04 | 360×800 游戏主流程无横向溢出，键高 44px | `SOURCE_FACT` | 浏览器 DOM 几何值 |
| B05 | 当前视觉有潜力提高旅行期待 | `EXPERT_INFERENCE` | 专家走查；尚无儿童行为证据 |
| B06 | 首页的历史最佳和完成页速度可能把注意力拉回成绩 | `EXPERT_INFERENCE` | 当前界面与 PRD 产品原则 |
| B07 | 孩子能独立理解并开始 | `USER_RESEARCH_REQUIRED` | 待首次家庭试玩 |
| B08 | 错误反馈不会造成挫败或成人接管 | `USER_RESEARCH_REQUIRED` | 待观察连续错误与帮助等级 |
| B09 | 城市场景能被孩子辨认和复述 | `USER_RESEARCH_REQUIRED` | 待儿童中性回顾问题 |
| B10 | 孩子完成后主动期待下一张车票 | `USER_RESEARCH_REQUIRED` | 待主动行为与 2–7 天回访 |
| B11 | 练习能减少弱项键寻找或成人提示 | `USER_RESEARCH_REQUIRED` | 待同一儿童间隔回访 |

## 7. 研究包

本阶段新增：

- `docs/research/child-pilot-guide.md`
- `docs/research/observation-sheet.md`
- `docs/research/parent-interview.md`
- `docs/research/findings-template.md`

材料明确了监护人知情同意、儿童口头同意、随时退出、默认无录音录像录屏、无真实姓名、记录不上传和可删除边界。

## 8. 未验证风险

- 未进行任何真实儿童或家长试玩。
- 未验证 5–6、7–8、8–9 岁在时长、阅读和键位上的差异。
- 未在真实 Safari、Edge、实体触屏、不同 DPR 或多种实体键盘上验证。
- 未用操作系统真实 `prefers-reduced-motion` 设置截图复验。
- 浏览器受控环境未暴露可用 `localStorage`；本地存储降级未阻断本轮流程，但真实浏览器的保留、清除和损坏迁移仍需后续设备验收。
- 当前版本仍在儿童欢迎页和完成页突出速度/准确率；这是 Goal 1 的已规划范围，本阶段不提前修改。

## 9. Goal 1 进入判断

Goal 0 文档和工程门禁完成后，允许进入 PRD 已定义的 Goal 1 工程准备，但仍不得声称 Gate A 或真实研究通过。

Goal 1 必须继续遵守：

- 先建立内容清单、选择、可跳过休息和本地模板明信片的最小合同。
- 不新增运行时依赖、账号、网络、后端、学习画像或第二条路线。
- CPM 与错误数移出儿童主视觉，但保留中性家长详情。
- 需要新图时才启动独立 Image2 资产任务，并保持本报告第 5 节的风格锁。
- 工程完成后状态只能是 `research_ready`；真实家庭证据满足 Gate A 后才能进入下一 Goal。
