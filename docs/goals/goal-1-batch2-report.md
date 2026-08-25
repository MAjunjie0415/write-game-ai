# Goal 1 Batch 2 验收报告

日期：2026-07-29
范围：参数化 Journey 引擎、正交 `phase` / `suspension`、累计计时、选择/休息 moment、相对快照
状态：通过，可进入 Batch 3

## 交付与来源

- ChatGPT Pro 对话：https://chatgpt.com/c/6a6a0ebf-d670-83ec-834a-3f9496ace716
- 初版补丁：21,474 bytes；SHA-256 `6a175110d5fa13ddf91036e8c2bcdb987a984a54bfd9e158e6c795f93819e38e`
- 修正版补丁：21,560 bytes；SHA-256 `1f99c5846816deef221f9098db6204ffb50b5e0d2ddf933088f21bd9c6471539`
- 最终 `src/engine.js`：SHA-256 `d3eb9143516795e24fd714d2967b8024e65992c11ea4db01e858bcf8e1415b57`
- 新增测试 `tests/engine-v2.test.js`：SHA-256 `1314fd975e80cf9753d61926aa133923ec28cd2a0e13023c90f20ac66d6bfec9`
- 修正版补丁在 Batch 1 基线引擎上可干净应用；应用结果与主目录 `src/engine.js` 字节一致。

## Codex 独立纠错

初版 `markBreakPromptShown()` 没有读取 `restPromptAfterMs`，首次调用即可提前显示“休息好了”。Codex 先加入两个失败边界：

1. 可见休息 `19,999ms` 必须严格不变，`20,000ms` 才显示完成提示。
2. 页面隐藏期间不累计休息可见时间；恢复后只累计新的可见时间。

失败证据稳定复现后，将源码位置、错误结果和冻结合同反馈给 Pro。Pro 确认根因并交付最小修正版，最终实现使用 `breakElapsedAt(game, now)` 与 moment 自身阈值判断。

## 独立门禁

- `npm run check`：通过，44 个文本文件、17 个 JavaScript 模块。
- `npm test`：47/47 通过，其中 Batch 2 状态机测试 12/12。
- `npm run build`：通过；`dist/src/engine.js` 与源码 SHA-256 一致。
- 真实 Chromium 冒烟：欢迎页可进入旧 UI；错误键不推进；正确 `T` 推进到 `1 / 7`；控制台 error 为空。
- 当前 UI 仍走临时 legacy 入口，符合 Batch 2 边界；Batch 4 接入 Journey 状态后删除兼容分支。

## 权限与边界

未修改存储、UI、明信片或依赖；未提交、推送、创建 PR、部署或操作线上数据。
