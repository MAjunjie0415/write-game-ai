# MR-0 精确基线与证据闭环验收报告

日期：2026-08-01

## 范围与非范围

本 Goal 只为现有京沪旗舰增加可复算的工程证据：源码清单、源码安全扫描、城市事实审校、运行时闭包和生产 manifest。它没有修改 `index.html`、`styles.css`、`src/app.js`、`src/engine.js`、路线数据、城市数据、场景图片或儿童可见流程；没有生成江南路线资产。

## 源码基线

- 代码、测试、运行 WebP、配置、README 和事实审校记录的清单：[source-manifest.json](/Users/majunjie/Projects/01_ship/write-game-ai/artifacts/verification/mr-0/source-manifest.json)
- 清单文件 SHA-256：`93f2f83429c066a10d204363d4b7409a3c0255884249f1a9c6315d362c4b7e2f`
- 清单内源文件数：46
- 清单内源文件总字节：1,728,072
- 清单内容 SHA-256：`1396115e2e0641af79aaa20717f8711be5b50c5c7db82893f6e66dfe7c7be724`
- 范围不包含规划/验收报告、`artifacts/`、`dist/`、`.git` 或 `node_modules`，避免生成证据和报告造成自引用。

## 事实审校自动核验

- `npm run check` 读取六座城市的 `reviewRecordId`，只接受 `docs/content/*.md#anchor` 本地记录。
- 它验证审核文件存在、二级标题锚点存在、`批准文案` blockquote 存在，且与 `src/data/cities.js` 的运行时事实逐字一致。
- 反例测试覆盖缺失文件、缺失锚点、未批准状态、不安全路径和文案不一致；真实六城核验无 finding。

## 运行时闭包与 manifest

- 生产清单：[dist/manifest.json](/Users/majunjie/Projects/01_ship/write-game-ai/dist/manifest.json)
- 清单文件 SHA-256：`a22b9ec04e0e9fb57c4bf16f49cd855bb8a60f3922d7984d7a0415f02ba8065b`
- 生产文件数：25
- 完整 HTML、CSS 与可达 ES Module 核心字节：155,432
- 运行时总字节（包括 12 张生产 WebP）：1,630,094
- 生产清单内容 SHA-256：`18bf9848f13311bd795c89631f4df5f5cd962475679519978183965d2c42214a`
- 构建从 `index.html` 的实际 script/link、CSS import、相对 ESM import 和已验证城市 WebP 计算闭包。构建后会验证缺失文件、多余文件、符号链接、文件字节/SHA-256、总字节和 manifest 摘要。

## 安全扫描

- `npm run check` 会拒绝 `.env`、私钥/证书、数据库、符号链接、运行时外部 URL 和 `innerHTML`/`insertAdjacentHTML` 动态写入。
- 扫描只把 `index.html`、`styles.css`、`styles/` 和 `src/` 作为运行源码；`docs/` 内的官方事实来源链接不会被误报为运行时网络请求。
- 本次扫描无 finding。生产 manifest 不含 PNG 母版、ZIP、数据库、测试、报告、`artifacts/` 或 `assets/scenes/originals/`。

## 自动门禁结果

| 命令 | 结果 |
| --- | --- |
| `npm run check` | 通过；69 个文本文件、28 个 JavaScript 模块 |
| `npm test` | 通过；81/81 |
| `npm run build` | 通过；155,432 core bytes、1,630,094 runtime bytes |
| `npm run evidence` | 通过；生成 MR-0 源码证据 |

生成的机器可读证据说明：[MR0-VERIFICATION.md](/Users/majunjie/Projects/01_ship/write-game-ai/artifacts/verification/mr-0/MR0-VERIFICATION.md)

## 未验证边界

- 受控 Chromium 的桌面全流程和 360×800 窄屏已在 [浏览器复验报告](mr-0-browser-reverification.md) 中记录；Safari、Edge、真实触屏、实体键盘、A4 打印、屏幕阅读器或真实儿童/家长测试仍未完成。
- 自动门禁不能证明孩子喜欢多路线、愿意回访或获得学习效果。
- 当前产品状态仍是 `research_ready`，不是 `validated_for_next_goal`。

## Gate A 进入条件

MR-0 的自动工程证据已经完成。Gate A 仍须在京沪旗舰最终浏览器复跑后，取得 6–12 个年龄分层家庭的首次试玩和约 7 日回访证据；研究结论必须区分观察事实、家长解释和产品推断。未满足这些条件前，不得进入 MR-1 的单路线中立化，更不得接入江南三城样章。
