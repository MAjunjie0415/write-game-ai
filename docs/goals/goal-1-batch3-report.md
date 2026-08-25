# Goal 1 Batch 3 验收报告

日期：2026-07-29
范围：v2 本地存储、v1 迁移、只读保护、恢复数据验证
状态：通过，可进入 Batch 4

## 交付与来源

- ChatGPT Pro 对话：https://chatgpt.com/c/6a6a1e58-8ee4-83ec-b63b-5845b341a1ce
- 发送给 Pro 的最终代码快照：142,736 bytes；SHA-256 `df2834405890c11f197bd659983561a5c778764face25cecd2b5d93c2c56c890`
- Pro 初版补丁：11,822 bytes；SHA-256 `a061ad21dbb8875f5eca435b581fdc839b9eba23695405d4bad4c2290ec99f8a`
- Pro 修正版补丁：12,523 bytes；SHA-256 `8edc1583de19d1c866004f96d11cff7b7a63022c55ba135a5b996881ad4eee7e`
- 最终 `src/storage.js`：SHA-256 `a0159789ddde1cfe1877cfd10c315592c32df20b482d6d842558ab862832f478`
- 测试 `tests/storage-v2.test.js`：SHA-256 `a290884e0c640be679e43c33a607a001067b900ccf3322ad6af624a79f0f0f66`

## 实现结果

- 新增 `typing-journey-state-v2`、默认状态、纯 v1 迁移、加载、保存和精确清除 API。
- v1 先写 v2、成功后才删；失败保留 v1 并以内存态继续。
- 未来版本、JSON/结构/业务损坏进入只读保护，原字节不被覆盖。
- 快照复用引擎不变量并拒绝活动时钟、完成态 `lastJourney` 和多余字段。
- 完成结果要求 33 字符、必选发现和统计公式一致；旧历史 best 只做范围验证。
- 原 `loadRecords`、`saveResult`、`clearRecords` 继续兼容当前 legacy UI。

## Codex 独立纠错

初版会把四类损坏 v2 错判为 `writable`：完成快照仍作为上次旅程、未完成 journey result、缺失天津必选发现、统计与 correct/errors/elapsed 不一致。Codex 先加入失败边界并用独立探针复现，再向 Pro 提交证据；修正版通过全部正反测试。

## 独立门禁

- 干净隔离目录：`npm run check` 通过；存储测试 11/11；全量测试 58/58；`npm run build` 通过。
- 主目录：同样通过 46 个文本文件 / 18 个 JS 模块静态检查、58/58 测试和生产构建。
- `dist/src/storage.js` 与源码 SHA-256 一致。
- 真实 Chromium：欢迎页可正常载入，控制台 error 为空；本批未把新存储接入 UI。

## 包装说明

发送给 Pro 的代码快照未包含运行时 WebP，因此它不能在原包内独立证明完整 build 资源闭包；主目录一直包含并使用 12 张真实 WebP，Codex 已在完整主目录和两个含资源的隔离副本中复验。后续工程快照必须包含运行时资源。

## 权限与边界

未接入 UI、未迁移真实浏览器数据、未提交、推送、创建 PR、部署或修改线上配置。
