# Goal 1 Batch 5 验收报告

日期：2026-07-29
范围：作品优先完成页、确定性旅行明信片、安全 DOM 渲染、家长详情、打印与构建闭包
状态：通过，可进入 Goal 1 最终验收

## 交付与来源

- ChatGPT Pro 对话：https://chatgpt.com/c/6a6a2ed9-5898-83ec-b46f-adfd9910d934
- 发送给 Pro 的完整代码快照：2,466,743 bytes；SHA-256 `70aafc1f3339a5e6119189cd4c627a9b4ce0dad8b6a0dd2d06bc796d50e931da`
- Pro 初版补丁：20,386 bytes；SHA-256 `8ac8b3ae246d9fd87f919ba7637b99097f0ba64efaefb5fba5d0f234c05e341b`
- 初版补丁已在干净解包副本中以 `patch -p1` 实际应用并通过门禁，随后才由 Codex 逐文件落入主目录。

## 实现结果

- 新增纯数据 `createPostcard()`；同一 Journey/选择确定相同，两个天津选项生成不同 ID、标题和发现句。
- 新增安全明信片渲染器，只使用 DOM、`textContent`、受限属性和本地场景资产。
- 完成页顺序改为：抵达与发现 → 明信片 → 5 枚印章 → 5 张图鉴 → 默认折叠家长详情。
- 欢迎页不再突出 CPM/准确率，只提示上次已抵达和本机纪念。
- 打印只由“打印明信片”按钮显式调用；打印 CSS 隐藏其他页面、操作和家长详情，只保留作品。
- 构建复制 `styles/postcard-print.css`，并包含 `src/postcard.js` 与 `src/render/postcard.js`。

## Codex 独立纠错

初版明信片和完成页已经安全，但旧运行路径仍有 5 处 `innerHTML`，把经过验证的场景文案、城市名和拼音拼成 HTML；这违反冻结合同“内容字符串不通过 innerHTML 进入页面”。Codex尝试把文件位置和约束反馈给 Pro，但协作浏览器随后按安全策略拒绝继续使用 ChatGPT 页面，不能绕过。

Codex 因此在本地先加失败回归测试，再完成最小修正：

- `src/app.js` 运行时不再出现 `innerHTML`、`insertAdjacentHTML` 或 `document.write`。
- 拼音字母、路线站点、静态/动态城市场景全部改用 DOM/textContent。
- `src/city-scenes.js` 新增 DOM 场景构造器，保留相同 picture、ARIA、尺寸、响应式资源和两层场景结构。
- 测试从 71 项增加到 72 项，全部通过。

## 独立门禁

- Pro 初版隔离副本：专项 20/20、全量 71/71、静态检查和生产构建通过。
- Codex 最终主目录：安全 DOM 专项 27/27、全量 72/72、静态检查通过（最终 56 个文本文件、21 个 JS 模块）、生产构建通过。
- `dist/` 25 个文件、约 2.1 MB；只含应用 HTML/CSS/JS 与 12 张 WebP，无 PNG 母版、测试、报告或符号链接。
- 源码与 `dist` 的 HTML/CSS/JS 逐文件一致；无外部 URL、网络 API、Cookie、剪贴板、凭据模式或 HTML 字符串插入。
- `window.print()` 只出现一处，且只绑定在 `#printPostcardButton` 点击事件。

## 真实浏览器证据

- 桌面引导模式完整 33 字符，选择“海河桥”，完成页显示“我在海河边数桥”。
- 360×800 独立模式完整 33 字符，选择“天津之眼”，完成页显示“我抬头看见天津之眼”。
- 手机完成页：`clientWidth=360`、`scrollWidth=360`、明信片宽 336px、打印按钮高 50.5px；家长详情默认关闭，展开后统计才可见。
- 两个页面控制台 error/warn 均为空；页面资源清单 19 项，全部来自 `127.0.0.1`，没有外部请求。
- 已真实点击“打印明信片”，页面调用未报错；浏览器没有暴露可观察的系统打印预览或新标签，不能声称系统预览或实体打印已验证。

截图：

- `artifacts/redesign/image2/phase3-storybook/qa/evidence/goal1-complete-bridge-1280x800.png`
  - SHA-256 `fe72cffa3ef1300214fd71bfe1eb6361165b7f3a6a5f46c777af8bf8da6b8388`
- `artifacts/redesign/image2/phase3-storybook/qa/evidence/goal1-complete-bridge-desktop.png`
  - SHA-256 `af4fb533a636a3e01782d0ca82c0d47796acabaa513cdf1dbb99aedbd4c3b661`
- `artifacts/redesign/image2/phase3-storybook/qa/evidence/goal1-complete-wheel-mobile-360x800.png`
  - SHA-256 `5b54cae64d15a98aabeb08cef2fe88022312eace88c7452c73590d67bc31e963`

## 未验证与权限

最后的 DOM 安全重构完成后，协作浏览器安全策略拒绝再次访问 localhost，因此没有在重构后重复完整浏览器旅程；重构前两端视觉和全流程已经通过，重构后由 72 项测试、源码审查和构建闭包覆盖。Safari、Edge、真实触屏、系统打印预览和实体打印机仍未验证。

仅修改本地文件；没有 Git 仓库，也没有提交、推送、创建 PR、部署、迁移数据或操作真实用户数据。
