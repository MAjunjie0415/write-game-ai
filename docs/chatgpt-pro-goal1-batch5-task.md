# ChatGPT Pro 工程任务：Goal 1 Batch 5 作品优先完成页与明信片

## 1. 背景与目标

这是一个给刚开始学拼音和键盘的 5–9 岁孩子使用的单路线网页游戏。孩子从北京出发，依次输入天津、济南、南京、苏州、上海的拼音；每个正确字母让同一城市从灰蓝线稿苏醒成水彩画。Goal 1 前四批已完成内容真源、旅程状态机、本地恢复、提示校准、天津发现、南京休息、暂停和无障碍键盘。

本批要让终点从“成绩面板”变成“孩子完成的一件旅行作品”：

1. 先看到抵达上海、天津发现、本地明信片、5 枚印章和 5 张图鉴。
2. 速度、错误、准确率只放进默认关闭的家长详情。
3. 明信片由已验证的 Journey 与天津预设选择确定生成。
4. 家长可明确点击打印；不能自动下载、上传或打印。

本批完成后 Goal 1 进入最终全量验收，不继续扩展 Goal 2。

## 2. 当前架构与不可破坏边界

- 原生 HTML/CSS/ES Modules，无运行时依赖、无框架、无账号、无网络 API。
- `src/content.js` 提供验证后的 `CONTENT` / `getJourney()`；当前路线固定 33 个正确字符。
- `src/engine.js` 是纯 Journey 状态机；`src/storage.js` 是 v2 本地存储。
- `src/app.js` 负责 DOM 编排；`src/city-scenes.js` 负责六城已有绘本场景。
- 只复用现有 12 张桌面/手机 WebP，不生成或引入新图片。
- 保持原创 2D 水彩、彩铅、暖纸绘本风格；不得改成实景、3D、通用仪表盘或奖惩系统。
- 保持正确键推进、错误不推进、天津必选、南京休息、暂停/刷新恢复、两种提示模式、5 枚印章和 5 张图鉴。
- 360×800 无横向溢出、键帽至少 44px、核心练习布局不退化。
- 不采集姓名、年龄、学校、照片、自由文本、逐键日志或当前时间。
- 不新增依赖，不访问外部 URL，不使用外部字体，不初始化 Git。

## 3. 先读内容

- `docs/goals/goal-1-design-freeze.md`，尤其第 10、13、14、16 节。
- `docs/goals/goal-1-batch4-report.md`。
- `tests/postcard.test.js`、`tests/ui.test.js`、`tests/build.test.js`。
- `src/data/cities.js`、`src/data/routes.js`、`src/content.js`、`src/app.js`。

Codex 已先写 RED 合同；当前专项测试因缺少明信片模块、打印样式和完成页结构而失败，这是预期基线。

## 4. 必须实现

### 4.1 纯明信片模型

新增 `src/postcard.js`，导出：

```js
createPostcard(journey, citiesById, choices)
```

返回且只返回：

```js
{
  id,
  templateId,
  title,
  routeLabel,
  sceneCityIds,
  discoveryTitle,
  discoveryLine,
  stampCityIds
}
```

具体合同以 `tests/postcard.test.js` 为准：

- 同一输入必须 `deepEqual`。
- 两个天津选项的 ID、标题、发现句要有意义地不同。
- 路线场景为北京加五站，印章为五个到站城市。
- 缺失或未知必选发现必须抛错，不能静默猜测。
- 不接收或派生姓名、照片、自由文本、时间、URL。

### 4.2 安全 DOM 渲染

新增 `src/render/postcard.js`，导出清晰的渲染 API，供 `src/app.js` 调用。

- 所有内容字符串使用 DOM API、`textContent` 或 `createTextNode`。
- 禁止 `innerHTML`、`insertAdjacentHTML`、`document.write`。
- 图片来源只能来自已验证城市场景资产；应让北京、上海与所选天津发现成为视觉重点，而不是做六张等权缩略图墙。
- 完成页中新增/重做的印章和图鉴内容也应使用 DOM/textContent，避免把 city name/fact 插进 HTML 字符串。

### 4.3 作品优先完成页

修改 `index.html`、`styles.css`、`src/app.js`：

- 保留抵达上海的标题，但把本次天津发现和 `#postcardWork` 放在统计之前。
- `#postcardWork` 是一张有明确路线、标题、发现句、城市画面与五枚印章的可打印作品。
- 保留 5 枚印章和 5 张城市图鉴，且它们位于家长详情之前。
- 统计放进 `<details id="parentDetails">`，默认不带 `open`。
- 欢迎页不再突出 CPM/准确率；有记录时只给孩子友好的“上次已抵达上海/旅行纪念已保存”提示。
- 操作至少包括：打印明信片、再走一次、返回车站；清除记录不能成为孩子页面的主要行动。
- 天津两个预设选择必须在完成页和明信片上产生可见不同。

### 4.4 显式打印

新增 `styles/postcard-print.css`，由 `index.html` 明确链接：

- 仅在 `@media print` 生效。
- 打印时隐藏导航、欢迎/练习/选择/休息页、完成页其他作品、家长详情、所有操作按钮和状态消息。
- 只保留 `#postcardWork`，适配常见 A4/Letter 页面，不裁掉核心标题、路线、发现和城市画面。
- 只有点击 `#printPostcardButton` 才调用 `window.print()`。
- 禁止自动下载、自动打印、上传、分享链接、剪贴板或网络请求。

### 4.5 构建闭包

- 更新 `scripts/build.mjs`，把 `styles/postcard-print.css` 复制到 `dist/styles/postcard-print.css`。
- `src` 当前会整体复制；确保新模块在 `dist` 中可加载。
- 不在 `dist` 放 PNG 母版、测试、报告或开发证据。

## 5. 测试与验证

必须运行并原样报告：

```bash
node --test tests/postcard.test.js tests/ui.test.js tests/build.test.js
npm run check
npm test
npm run build
```

还应做最小浏览器走查：

- 两个天津选项各完成一次时，明信片标题/句子不同。
- 完成页先作品后家长数据，`details` 默认关闭。
- 点击打印按钮确实触发打印预览；加载或完成时不自动触发。
- 360×800 无横向溢出，作品和操作可读。
- 控制台 error 为空，无外部请求。

如果你的环境不能真实打开系统打印预览，请明确写“未验证”，不能用静态检查冒充。

## 6. 明确交付物

1. 一个从源码根目录以 `patch -p1` 可应用的统一 diff。
2. 补丁 SHA-256 与字节数。
3. 修改文件清单。
4. 测试命令、通过数和原始摘要。
5. 简短自审：安全、无障碍、移动端、打印、构建闭包。
6. 明确列出未验证项。

## 7. 禁止操作或禁止声称

- 不修改锁文件、不安装依赖、不提交、推送、创建 PR、部署或配置线上环境。
- 不删除/覆盖现有资产和设计证据。
- 不扩展第二路线、题库、等级、货币、儿童档案、云同步、分享或分析。
- 不把模拟点击、静态阅读、单元测试说成真实生产/实体打印机验证。
- 不声称“孩子更愿意继续”“提高键位能力”等研究结论。

## 8. 验收标准

- 所有新 RED 测试转绿，且既有 64 个测试无回归。
- 明信片纯数据确定、两选项不同、无自由输入/时间/URL。
- 渲染器没有任何 HTML 字符串注入。
- 完成页的作品、印章、图鉴都在默认折叠的家长统计之前。
- 欢迎页不再以速度或准确率激励孩子。
- 打印只由显式按钮触发，打印 CSS 只保留作品。
- 构建产物包含新模块与打印 CSS，仍保持完全本地。
- Codex 能在隔离目录应用补丁并独立复验。
