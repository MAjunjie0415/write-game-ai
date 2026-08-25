# MR-0 京沪旗舰浏览器复验

日期：2026-08-01

生产基线：`dist/manifest.json` 内容 SHA-256 `18bf9848f13311bd795c89631f4df5f5cd962475679519978183965d2c42214a`。

## 桌面真实操作

在本地静态服务器提供的生产 `dist/` 中，以浏览器逐按钮完成了以下流程：

1. 清除既有本地旅行记录，进入“检票出发”。
2. 选择“带我找键”，到达天津首字母 `T`。
3. 点击错误键 `Q` 后，全程进度保持 `0 / 33`，提示改为“没关系，下一键是 T”。
4. 点击正确键 `T` 后，全程进度变为 `1 / 33`，天津场景发现变为 `14%`。
5. 主动暂停并恢复；暂停层是可见的 `dialog`，包含“继续旅程”和“先停在这里”。
6. 完成天津二选一、济南、南京可选休息、苏州和上海，最终抵达作品页。

完成页实际显示 33 个字母、五枚到站印章、五站城市图鉴和与天津选择一致的“我在海河边数桥”明信片。直接生产页控制台为零 error/warn。

桌面完成页截图：[desktop-complete.png](/Users/majunjie/Projects/01_ship/write-game-ai/artifacts/verification/mr-0/browser/desktop-complete.png)，SHA-256 `a5ddab348c050aef4b1f9a2bb3ccfc8b2af3de57a3ef37139a938453858fbbe1`。

## 360×800 窄屏验收

生产页放入同源 360×800 iframe 后，实际进入引导打字界面并记录：

- iframe：`360×800`
- 水平溢出：无
- 屏幕键盘：26 键，最小高度 `44.0px`
- 车窗、拼音和屏幕键盘：均可见

窄屏截图：[mobile-360x800.png](/Users/majunjie/Projects/01_ship/write-game-ai/artifacts/verification/mr-0/browser/mobile-360x800.png)，SHA-256 `ec667f74a52b14b3d84c9066cea5a337411ccafcff57c049a84554fb27b365a0`。

iframe 宿主控制台出现一条 `MutationObserver.observe` 参数错误。`src/`、`index.html`、`styles.css`、`styles/` 和 `scripts/` 中没有 `MutationObserver` 或 `.observe(`；同一生产应用在非 iframe 桌面页的控制台为空，且历史浏览器验收已记录同一注入层错误。因此这条记录不归因为产品代码，但不把它写成“窄屏宿主控制台完全为空”。

## 边界

此复验覆盖受控 Chromium 浏览器中的桌面流程和同源 iframe 窄屏布局，不替代 Safari、Edge、真实触屏、实体键盘、屏幕阅读器、打印或真实儿童/家长研究。
