# Goal 1 Batch 1 验收报告：内容真源与构建闭包

状态：`passed`
日期：2026-07-29

## 范围

本批只完成：

- 六城与京沪路线的版本化内容真源。
- 内容验证、深冻结和 Journey 组装。
- 旧引擎 API 的兼容映射。
- 城市场景改为消费同一真源。
- build/check 自动覆盖新增模块。

未实现 Batch 2 及之后的状态机、v2 存储、校准、choice/break UI 和明信片 UI。

## TDD 证据

首次 RED：

- `tests/content.test.js`：7/7 失败，原因是三个内容模块尚不存在。
- `tests/build.test.js`：1/1 失败，原因是 `dist/src/content.js` 不存在。

外部补丁隔离应用后：

- 原补丁 33/33 通过，但 Codex 内容审查发现旧事实和 `afterStopId` 字段漂移。
- 新增两项合同测试后得到 7 pass / 2 fail，准确复现缺陷。
- Pro 修正仍遗漏 break `optional: true` 与验证；Codex 先增加失败断言，再最小修正。

最终 GREEN：

- `npm run check`：通过，42 个文本文件、16 个 JavaScript 模块。
- `npm test`：35/35 通过。
- `npm run build`：通过。

## ChatGPT Pro 交付与纠正

对话：[Goal 1 设计冻结审阅](https://chatgpt.com/c/6a6a0ebf-d670-83ec-834a-3f9496ace716)

首个补丁：

- 文件：`typing-journey-goal1-batch1.patch`
- 大小：27,452 bytes
- SHA-256：`6571b1576f049a6abee23597ac6c17532d91380ad65c9632d5467a46ae5044f6`

Codex 要求修正：

1. 六条事实必须使用 `docs/content/goal1-facts-v1.md` 已批准文案。
2. `afterStopId` 统一为冻结合同的 `afterCityId`。
3. 旗舰路线必须恰好一个天津 choice 和一个南京 break。
4. `visualToken`、break ID 与冻结值一致。
5. break 必须显式 `optional: true` 并通过验证。

## 浏览器回归

直接 Chromium 页面：

- 欢迎页与旧入口保持不变。
- 错误键不推进，正确键继续推进。
- 天津场景由 0% 到 14% 再到 29% 逐字苏醒。
- 直接页面控制台日志为空。

360×800 iframe：

- 水平溢出：无。
- 键帽最小高度：44.0px。
- 键帽数量：26。
- 拼音与车窗：可见。

iframe 宿主记录到一条 Browser 工具注入产生的 `MutationObserver` 错误；项目源码没有 `MutationObserver`，直接应用页面控制台为空，因此本批不把它归因为产品错误。

## 代码状态

仅本地修改；项目不是 Git 仓库，没有提交、推送、PR 或部署。
