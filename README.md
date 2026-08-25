# 打字旅行

一个零运行时依赖、可离线运行的儿童拼音键盘游戏。孩子从北京出发，依次输入天津、济南、南京、苏州和上海的无声调拼音；每个正确字母都会推动高铁沿全程路线前进一步。

在线体验（Vercel）：[https://write-game-ai.vercel.app/](https://write-game-ai.vercel.app/)

备用地址（GitHub Pages）：[https://majunjie0415.github.io/write-game-ai/](https://majunjie0415.github.io/write-game-ai/)

游戏舞台“车窗里的中国”使用六城独立生成的原创 2D 水彩绘本场景呈现北京、天津、济南、南京、苏州和上海，并为桌面和移动端提供不同构图。同一目标城市先以灰蓝彩铅稿铺底，每个正确字母都会从左向右唤醒一部分水彩；珊瑚红手绘路线上的小高铁按全程 33 个正确字符连续前进；完成页图鉴复用同一套城市视觉。

## 环境与运行

- 运行游戏：最新版 Chrome、Edge 或 Safari；无需联网、账号、后端或 API Key。
- 自动测试与构建：Node.js 20 或更高版本。
- 没有第三方运行时依赖，不需要执行 `npm install`。

```bash
# 开发/试玩（在项目根目录）
python3 -m http.server 4173
# 打开 http://127.0.0.1:4173

# 静态检查
npm run check

# 单元与合同测试
npm test

# 生成发布目录 dist/
npm run build

# 生成可复算的本地源码证据清单
npm run evidence
```

`npm run evidence` 会生成源码 SHA-256 清单，并自动核验运行源码安全边界和城市事实审校记录；它不替代 Safari、Edge、真实触屏、实体键盘、打印或真实亲子研究。

不能直接双击 `index.html`：浏览器会限制 `file://` 页面加载 JavaScript 模块。请使用任意静态服务器。

## 产品规则

- 路线：北京（起点）→ 天津 `tianjin` → 济南 `jinan` → 南京 `nanjing` → 苏州 `suzhou` → 上海 `shanghai`。
- 五个目标一共 **33 个正确字符**（7 + 5 + 7 + 6 + 8）。本数字由数据自动计算。
- 正确字母/分钟（CPM）=`正确字符 ÷ 有效分钟`，有效时间扣除暂停时间。
- 准确率=`正确字符 ÷ (正确字符 + 错误字符)`。零输入时显示 100%，零时长速度显示 0，绝不显示 `NaN` 或 `Infinity`。
- 大小写等价。Backspace、修饰键、组合输入过程、非单个英文字母和粘贴都被忽略，不会推进或污染错误数。
- 页面隐藏、窗口失焦或主动暂停时，旅程立即暂停；回来后必须点击“继续旅程”。
- 欢迎页、游戏页和完成页切换时显式回到顶部，再以 `preventScroll` 聚焦新标题；包含旧 Safari 降级。
- 刷新会明确回到车站首页并重新开始，不恢复半程状态。只有最佳成绩与已解锁印章保存在 `localStorage`；存储不可用时仍可完整游戏。
- 声音默认关闭，仅在用户主动打开后用浏览器原生音频产生短音，不读取或加载音频文件。

## 浏览器支持

使用 ES Modules、CSS Grid、自定义属性、`localStorage`、Page Visibility API、Web Audio API（可选）。目标为当前最新版 Chrome、Edge 和 Safari。移动端会显示可点击的完整 QWERTY 屏幕键盘，并明确提示实体键盘体验更好。

## 手动验收

1. 用 1280×800 打开首页：确认不超过一次“检票出发”操作即可进入游戏，焦点轮廓清楚。
2. 输入错误字母：列车与字符进度不动，错误数累计，提示温和且含正确键文字。
3. 输入 `tianjinjinannanjingsuzhoushanghai`：每个正确字母推动列车，站点依次点亮，目标键与手指文字同步。
   同时确认场景依次对应天津之眼、济南泉水、南京城墙、苏州水巷和上海天际线。
4. 旅途中切换标签页再返回：看到暂停层；点击继续后完成旅程，暂停时间不计入用时。
5. 完成页核对 33 个正确字符、错误数、准确率和 CPM；五枚印章与五条图鉴全部出现。
6. “再走一次”能开始新局；刷新回首页；“清除旅行记录”显示确认文案且刷新后不再显示本机最佳。
7. 改为 360×800：页面无水平滚动，键盘可点击，所有主按钮可见可用。
8. 系统启用“减少动态效果”后重载：列车仍逐字符更新位置，但过渡动画被取消。
   城市画面和发现进度继续更新，小高铁仍逐字符跳到新位置，但过渡动画、速度线和到站位移被取消。

## 隐私

无网络请求、分析 SDK、Cookie、广告、远程字体或追踪像素。只在当前浏览器保存本机最佳成绩和印章；“清除旅行记录”会删除唯一的本地存储键 `typing-journey-records-v1`。

更详细的研究、视觉 token、状态机、风险与验收映射见 [`docs/design-and-acceptance.md`](docs/design-and-acceptance.md)。
Gate A 真实家庭研究只可按匿名、无录制和约 7 日回访的 [`docs/research/gate-a-runbook.md`](docs/research/gate-a-runbook.md) 执行；在该门禁通过前，不进入多路线工程实现。
本轮场景实现细节见 [`IMPLEMENTATION_REPORT.md`](IMPLEMENTATION_REPORT.md)。
长期产品方向、分阶段研究门禁与可直接交给 Codex Goal 模式执行的计划见 [`docs/superpowers/plans/2026-07-29-typing-journey-product-goal-prd.md`](docs/superpowers/plans/2026-07-29-typing-journey-product-goal-prd.md)。
