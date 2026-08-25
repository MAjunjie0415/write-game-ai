# 海边夏天路线 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 在熊猫之旅已完整通过本地门禁的前提下，新增厦门→泉州→平潭「海边夏天」三城绘本拼音路线，并保持前面三条路线可选、可恢复和可回看。

**Architecture:** 复用熊猫路线已经证明的城市/路线/moment/作品合同，只新增 `coastal-summer` 内容和六张 WebP；不新建第二套引擎、导航或存储。欢迎页保持儿童可见主票不超过三张，全部已生产路线由“换一张车票”页选择。

**Tech Stack:** 原生 ES Modules、Node.js 20 `node:test`、HTML/CSS、`localStorage`、本地 WebP、静态构建脚本。

## Global Constraints

- 开始条件：熊猫路线的 Task 5 已有全绿自动门禁和交付报告；若其有红灯，先修复而不接入海边内容。
- 只新增 `xiamen`、`quanzhou`、`pingtan` 与 `coastal-summer`；起点保持北京，三站输入总数为 21。
- 首两站各有一次 required 二选一，平潭有一次 20 秒 optional break；选择实际进入海风灯塔折页。
- 使用原创无字绘本 WebP；不新增依赖、网络、登录、云端、账户、排行榜、自由输入、学习画像或提交/推送/部署。

---

### Task 1: 海边事实与视觉资产先行验收

**Files:**
- Create: `docs/content/coastal-summer-facts-v1.md`
- Create: `artifacts/redesign/coastal-summer/prompts.md`
- Create: `artifacts/redesign/coastal-summer/ASSET_MANIFEST.md`
- Create: `assets/scenes/desktop/xiamen.webp`
- Create: `assets/scenes/desktop/quanzhou.webp`
- Create: `assets/scenes/desktop/pingtan.webp`
- Create: `assets/scenes/mobile/xiamen.webp`
- Create: `assets/scenes/mobile/quanzhou.webp`
- Create: `assets/scenes/mobile/pingtan.webp`
- Test: `tests/verification-facts.test.js`, `tests/verification-runtime.test.js`

**Consumes:** 熊猫路线交付记录、既有事实/资产合同。

**Produces:** 三个审校事实锚点与六张可复算无字 WebP。

- [ ] **Step 1: 写失败测试并运行**

```js
for (const id of ['xiamen', 'quanzhou', 'pingtan']) {
  assert.match(facts, new RegExp(`^## ${id}`, 'm'));
  await assertRuntimeWebp(id, { desktop: [1600, 700], mobile: [900, 720] });
}
```

Run: `node --test tests/verification-facts.test.js tests/verification-runtime.test.js`
Expected: FAIL，因为海边事实与资产都还不存在。

- [ ] **Step 2: 写入可审校事实与无字资产**

泉州事实使用 UNESCO `https://whc.unesco.org/en/list/1561`，只表达其宋元时期海洋商贸中心的历史地位；厦门和平潭使用权威政府/文旅来源支持的地理与自然环境表述。图像分别限定为：厦门晨雾港湾/小船/海鸟，泉州午后海港/红砖屋檐/帆影，平潭黄昏礁石/灯塔/风筝/海浪；拒绝文字、数字、标牌、商标、水印、UI、熊猫、城墙、竹林和山涧。

- [ ] **Step 3: 记录哈希并运行通过测试**

Run: `shasum -a 256 assets/scenes/{desktop,mobile}/{xiamen,quanzhou,pingtan}.webp && node --test tests/verification-facts.test.js tests/verification-runtime.test.js`
Expected: 六个哈希记录在资产清单，所有事实锚点和尺寸测试通过。

### Task 2: 以测试驱动接入海边路线和海风折页

**Files:**
- Modify: `src/data/cities.js`
- Modify: `src/data/routes.js`
- Modify: `src/postcard.js`
- Modify: `src/render/postcard.js`
- Modify: `tests/content.test.js`
- Modify: `tests/engine-v2.test.js`
- Modify: `tests/postcard.test.js`

**Consumes:** Task 1 事实和资产；熊猫路线的多发现作品合同。

**Produces:** `getJourney(CONTENT, 'coastal-summer')` 与确定性“海风灯塔折页”。

- [ ] **Step 1: 写失败路线测试**

```js
const coast = getJourney(CONTENT, 'coastal-summer');
assert.deepEqual(coast.stopIds, ['xiamen', 'quanzhou', 'pingtan']);
assert.equal(coast.totalCharacters, 21);
assert.deepEqual(coast.moments.map(({ id }) => id), [
  'xiamen-seabird-discovery', 'quanzhou-sail-discovery', 'pingtan-sea-breeze-break',
]);
```

Run: `node --test tests/content.test.js tests/engine-v2.test.js tests/postcard.test.js`
Expected: FAIL，`coastal-summer` 不存在。

- [ ] **Step 2: 写最小内容实现**

城市拼音固定为 `xiamen`、`quanzhou`、`pingtan`。路线固定为：

```js
{
  id: 'coastal-summer', revision: 1, title: '海边夏天',
  promise: '沿着海岸，去找风、船和一盏灯塔。',
  childQuestion: '海风吹起来时，你最想追着什么看？',
  estimatedMinutes: { min: 4, max: 6, hardStop: 8 },
  availability: 'playable', startCityId: 'beijing',
  stopIds: ['xiamen', 'quanzhou', 'pingtan'],
  postcardTemplateId: 'coastal-summer-v1',
}
```

选择 ID 固定为 `xiamen-seabird-discovery`（`seabird`/`boat`）和 `quanzhou-sail-discovery`（`sail`/`red-brick`）；观察为 `pingtan-sea-breeze-break`，`optional: true`、`restPromptAfterMs: 20000`。折页使用两个 required choice 的 `discoveries`，不接收或显示自由文本。

- [ ] **Step 3: 运行通过测试**

Run: `node --test tests/content.test.js tests/engine-v2.test.js tests/postcard.test.js`
Expected: PASS；错误键不推进，选择/观察锁住输入，完整 21 字符后保留三枚沿海印章和两处发现。

### Task 3: 控制儿童首页的路线密度并完成交付

**Files:**
- Modify: `src/app.js`
- Modify: `src/ui.js`
- Modify: `tests/ui.test.js`
- Modify: `README.md`
- Create: `docs/goals/coastal-summer-delivery.md`

**Consumes:** 四条可玩 `CONTENT.routes`、现有 `welcomeActions()` 与路线页渲染。

**Produces:** 路线选择页可见四条已生产路线；欢迎页只保留继续旅程、主推荐票和“换一张车票”，不把四条路线平铺为儿童主操作。

- [ ] **Step 1: 写失败 UI 合同测试**

```js
const actions = welcomeActions(false, 'guided', { routeCount: 4 });
assert.equal(actions.startLabel, '选择车票');
assert.equal(actions.showRouteChange, false);
assert.equal(actions.maxPrimaryTickets, 1);
assert.match(app, /renderRouteTickets\(\)/);
```

Run: `node --test tests/ui.test.js`
Expected: FAIL，欢迎页辅助函数未表达四路线的儿童主票上限。

- [ ] **Step 2: 写最小导航实现**

让 `renderRouteTickets()` 按所有 `availability: 'playable'` 内容渲染；欢迎页仍只使用一个“选择车票”主按钮（或可恢复旅程时“继续上次旅程”+“换一张车票”），而不是增加单独路线按钮。若需要辅助函数参数，默认值必须保持京沪/江南/熊猫阶段行为不变。

- [ ] **Step 3: 运行全量验收与交付报告**

Run: `npm run check && npm test && npm run build && npm run evidence`
Expected: 全绿。随后在 1280×800 与 360×800 真实浏览器完成厦门→泉州→平潭，验证错误键、两次选择、平潭观察、折页、路线切换和控制台。报告必须记录真实哈希、截图、浏览器范围和未完成的 Safari/Edge/亲子研究；生成安全 ZIP（排除 `.git`、`node_modules`、`dist`、`.env*`、凭据、浏览器状态和 PNG 母版），记录大小、SHA-256 和 `unzip -t`。

- [ ] **Step 4: 停止，不继续扩线**

完成海边交付后只更新项目状态文档；不要开始丝路线、冰雪线、护照重构、每日任务或弱项复习。
