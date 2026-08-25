# Goal 1 Batch 4 验收报告

日期：2026-07-29
范围：引导/独立提示、天津发现、南京休息、主动暂停、断点续旅、键盘无障碍与跨端布局
状态：通过，可进入 Batch 5

## 交付与来源

- ChatGPT Pro 对话：https://chatgpt.com/c/6a6a23bb-1ea4-83ec-bcf0-281d8112134a
- 发送给 Pro 的完整代码快照：18,890,763 bytes；SHA-256 `ec3fb8cd99bbd0c13bd44946e2c2ba2cb13f15f73f91fda2408db67cf1739c13`
- Pro 补丁：63,354 bytes；SHA-256 `8e9529f9f914565e0e2dbe5f1fb89736c0480a814e536f10ffcb9d0c5aa31edd`
- 补丁仅修改 `index.html`、`styles.css`、`src/app.js`、`src/ui.js`、`src/city-scenes.js`。
- Codex 在隔离副本干跑、应用、测试后，才逐文件落入主目录；五个文件与隔离验收副本逐字节一致。

## 实现结果

- 首次出发先选择“带我找键”或“我想自己找”，再次出发可复用或更换上次模式。
- 引导模式展示下一键、手指和目标键；独立模式默认隐藏，孩子可主动展开提示。
- 天津完成后进入等权双选发现页；选择会写入旅程状态并影响后续纪念物。
- 南京完成后进入无倒计时、不会自动跳转的休息页。
- 暂停使用真实 dialog：背景 `inert`、焦点困住、Escape 恢复并把焦点送回暂停按钮。
- 每键都经 Journey Engine 推进，错误不前进；暂停、退出和刷新后可恢复到同一字符。
- 虚拟键盘保持唯一 roving `tabindex=0` 和唯一 `aria-current` 目标。

## ChatGPT Pro 过程纠偏

Pro 在最终浏览器走查阶段长时间没有产出新证据。Codex 按协作规则经过多轮合理等待后，停止了挂起响应，并要求它从已完成的补丁和测试位置继续、避免重复长流程。Pro 随后恢复并交付补丁；所有“通过”结论仍由 Codex 独立复验，不沿用 Pro 自评。

## Codex 独立门禁

- 隔离副本：UI/场景专项 19/19、静态检查通过、全量测试 64/64、生产构建通过。
- 主目录：静态检查通过（48 个文本文件、18 个 JS 模块）、全量测试 64/64、生产构建通过。
- 桌面真实 Chromium 完成 33 字符全程：正确 33、故意错误 1、准确率 97%、5 枚印章、5 张图鉴。
- 验证错误不推进、主动暂停、焦点循环、Escape、退出保存、刷新恢复、天津双选、南京休息不自动跳转、独立模式提示展开。
- 360×800 真实 iframe：无水平溢出、26 个键帽、最小键高 44.0px，拼音区和车窗均可见。
- 主应用桌面控制台 error/warn 为空。手机验收框捕获到一条无来源的 `MutationObserver.observe` 错误；源码没有 MutationObserver，且功能与布局检查均通过，判断来自浏览器验收注入层，最终全量验收仍需用独立新标签复核。

## 证据

- 桌面欢迎页截图：`artifacts/redesign/image2/phase3-storybook/qa/evidence/batch4-desktop-welcome-1280x800.png`
  - SHA-256 `21390f02861108e5f5a195856012c63e7d04d6e277b1a23c72f30e9062403069`
- 360×800 手机验收截图：`artifacts/redesign/image2/phase3-storybook/qa/evidence/batch4-mobile-360x800.png`
  - SHA-256 `0bb2cc3485ee7c39572a88850262553b1f8a6a48226ce8cba8480164c75766df`

## 留给 Batch 5

- 欢迎页仍突出 CPM/准确率，完成页仍先展示统计；Batch 5 必须改为“城市发现与明信片优先，数据折叠给家长看”。
- 内容对象仍有少量经 `innerHTML` 进入模板的路径；明信片渲染器必须只用 DOM 与 `textContent`，并在最终安全审查中复核所有内容入口。
- Safari、Edge、真实触屏与实体打印机尚未验证，不能声称生产环境已验证。

## 权限与边界

仅修改本地文件；没有 Git 仓库，也没有提交、推送、创建 PR、部署、迁移数据或操作真实用户数据。
