# 打字旅行视觉重设计第二阶段实施计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** 将已批准的“深夜蓝高铁车厢 + 中国微缩旅行箱 + 云朵白车票控制台”设计落实为离线可运行、双端响应式、保持原状态机的完整游戏。

**Architecture:** 六城场景由单一数据映射提供图片路径、对象焦点、文案和降级色；`app.js` 只从游戏状态计算场景、33 字符列车进度和当前键。HTML/CSS 负责活字 UI、搪瓷列车标记、前景视差和响应式布局，12 张本地 WebP 只承载无字环境。

**Tech Stack:** 原生 HTML、CSS、ES Modules、Node.js 20+ 内置测试、Image2 生成 PNG、ImageMagick 转换 WebP、静态 HTTP 服务、真实 Chromium 自动化。

## Global Constraints

- 零第三方运行时依赖、离线可用，不新增 CDN、远程字体、API、追踪或账号。
- 不改变 33 字符状态机、指法、暂停、成绩、存储和隐私行为。
- 所有文字与控件均为 HTML；生产背景不含文字、Logo、水印、高铁或 UI。
- 动效只使用 `transform` 和 `opacity`；快速输入覆盖最新状态，不创建动画队列。
- 360×800 首屏显示场景、拼音、下一键、手指提示和完整三排键盘，目标按键至少 44px。
- 不提交、推送、部署或声称真实用户测试。

---

### Task 1: 六城资产合同

**Files:**
- Create: `assets/scenes/originals/*.png`
- Create: `assets/scenes/{desktop,mobile}/*.webp`
- Create: `docs/asset-prompts.md`
- Modify: `src/city-scenes.js`
- Test: `tests/scenes.test.js`

**Interfaces:**
- `CITY_SCENES[city].assets.desktop` 和 `.mobile` 返回项目相对路径。
- `CITY_SCENES[city].position.desktop` 和 `.mobile` 返回 CSS `object-position`。
- `getSceneState(game)` 继续只读原游戏状态。

- [ ] 先增加失败测试：六城均具有两个本地 WebP 路径、焦点位置和 CSS 降级色，且原有进度行为不变。
- [ ] 运行 `npm test`，确认因资产字段缺失失败。
- [ ] 为六城逐一生成无字母版，目检后裁切为 1600×700 与 900×720 WebP，并记录实际提示词。
- [ ] 实现城市资产映射，运行测试转绿。

### Task 2: 33 字符列车角色与场景状态

**Files:**
- Modify: `src/city-scenes.js`
- Modify: `src/app.js`
- Test: `tests/scenes.test.js`

**Interfaces:**
- `getJourneyVisualState(game)` 返回 `{ city, previousCity, cityProgress, journeyProgress, step, arrived }`。
- `journeyProgress` 仅等于 `game.correct / TOTAL_CHARACTERS`，范围 0–1。

- [ ] 写失败测试，手工断言 0、第一键、错误键、33 键完成时的连续总进度。
- [ ] 运行测试确认缺少新接口。
- [ ] 实现纯状态派生并让渲染层设置 `--journey-progress`、`--scene-step` 和当前背景。
- [ ] 运行测试转绿，并确认原 20 项合同不退化。

### Task 3: 车厢窗口与车票控制台结构

**Files:**
- Modify: `index.html`
- Modify: `styles.css`
- Modify: `src/app.js`
- Test: `tests/ui.test.js`

**Interfaces:**
- 保留原有关键 DOM id，新增 `scenePicture`、`journeyTrain` 和无障碍路线状态。
- 生产图片通过 `<picture>` 的 mobile/desktop source 选择，固定宽高避免布局偏移。

- [ ] 写失败合同测试：页面含响应式 `<picture>`、可访问列车进度、完整 QWERTY 和原控制 id。
- [ ] 运行测试确认结构测试失败。
- [ ] 最小修改 HTML/渲染逻辑；用 CSS 实现深夜蓝车厢、云朵白控制台和图片失败降级。
- [ ] 运行测试转绿。

### Task 4: 移动端和合成友好动效

**Files:**
- Modify: `styles.css`
- Test: `tests/ui.test.js`

**Interfaces:**
- `--journey-progress` 驱动顶部玩具高铁 `translateX`。
- `--scene-step` 驱动近景短距离反向平移。
- reduced-motion 下所有视差与到站位移归零，但颜色和文字状态保留。

- [ ] 写失败测试：CSS 存在 360px 布局、44px 目标、transform/opacity 动效和 reduced-motion 覆盖。
- [ ] 运行测试确认失败。
- [ ] 实现桌面与移动布局，不使用会排队的 JS 计时器。
- [ ] 运行测试转绿。

### Task 5: 构建与浏览器验收

**Files:**
- Create: `design-qa.md`
- Replace: `IMPLEMENTATION_REPORT.md`
- Replace: `TEST_REPORT.md`
- Create: `PATCH.diff`

**Interfaces:**
- `npm run check`、`npm test`、`npm run build` 是 Node 门禁。
- 浏览器验收覆盖 1280×800、360×800、六城、错误键、暂停、33 字符通关、成绩/印章/图鉴、刷新存储、控制台、资源、溢出和 reduced-motion。

- [ ] 运行三项 Node 门禁并保存原始摘要。
- [ ] 从正式 `dist/` 启动静态服务，在真实 Chromium 完成两视口 E2E 和截图。
- [ ] 将设计参考与实现截图并排检查；修复所有 P0/P1/P2，`design-qa.md` 最终为 `passed`，否则如实标为 `blocked`。
- [ ] 扫描外部 URL、404、常见密钥名/模式和符号链接，统计每张图片与总图片体积。
- [ ] 生成从原附件到最终源码的最小 `PATCH.diff`，更新实现和测试报告。
- [ ] 在隔离目录重新执行完整门禁，打包 ZIP，校验 ZIP 内容、大小和 SHA-256。
