# 熊猫之旅路线 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 新增可离线完成的西安→成都→都江堰「熊猫之旅」三城绘本拼音路线，并不破坏既有京沪和江南旅程。

**Architecture:** 在现有版本化 `CONTENT` 目录中增加三座城市和一个 `panda-mountain` 路线，继续由通用 Journey 状态机、路线页、场景 renderer、明信片 renderer 和 v3 本地状态驱动。将事实、可复算 WebP 资产和运行时源文件分别保存；不为新路线复制输入或页面逻辑。

**Tech Stack:** 原生 ES Modules、Node.js 20 `node:test`、HTML/CSS、`localStorage`、本地 WebP、静态构建脚本。

## Global Constraints

- 只新增 `xian`、`chengdu`、`dujiangyan` 与 `panda-mountain`；起点保持 `beijing`，三站输入总数为 21。
- 路线先有两次必选二选一（西安/成都），后有一次可跳过都江堰观察；两次选择必须真实进入完成作品。
- 图像为原创无字绘本，桌面 1600×700、移动 900×720、运行时仅 WebP；不得出现文字、数字、标牌、Logo 或水印。
- 不新增依赖、网络请求、登录、云端、排行榜、账户、自由输入或新的学习算法；不提交、不推送、不部署。
- 每一步先跑失败测试，再写最小实现；最终执行 `npm run check`、`npm test`、`npm run build`、`npm run evidence`。

---

### Task 1: 锁定熊猫路线事实与资产合同

**Files:**
- Create: `docs/content/panda-mountain-facts-v1.md`
- Create: `artifacts/redesign/panda-mountain/ASSET_MANIFEST.md`
- Test: `tests/verification-facts.test.js`

**Consumes:** `docs/content/goal1-facts-v1.md` 和 `docs/content/jiangnan-water-towns-facts-v1.md` 的本地事实记录格式。

**Produces:** `docs/content/panda-mountain-facts-v1.md#xian`、`#chengdu`、`#dujiangyan`；可由 `city.fact.reviewRecordId` 引用的三个 `approved` 事实锚点。

- [ ] **Step 1: 写失败的事实记录合同测试**

```js
const facts = await readFile(new URL('../docs/content/panda-mountain-facts-v1.md', import.meta.url), 'utf8');
for (const cityId of ['xian', 'chengdu', 'dujiangyan']) {
  assert.match(facts, new RegExp(`^## ${cityId}`, 'm'));
  assert.match(facts, new RegExp(`${cityId}[\\s\\S]*review status: approved`, 'i'));
}
```

- [ ] **Step 2: 运行失败测试**

Run: `node --test tests/verification-facts.test.js`
Expected: FAIL，因为熊猫事实文件尚不存在。

- [ ] **Step 3: 建立事实记录并只使用可核对表述**

为三城分别记录来源 URL、访问日期、儿童可见事实、适龄改写和避免的推断。都江堰使用 UNESCO `https://whc.unesco.org/en/list/1001/`（系统仍调节岷江水并向成都平原供水）；成都熊猫只使用官方保护/科普来源支持的泛化表述，不能写数量、排名或拟人化行为；西安城墙使用官方文化遗产/政府来源。将孩子可见文本固定为事实文件中已审校的一句，不在图片里写事实。

- [ ] **Step 4: 运行通过测试**

Run: `node --test tests/verification-facts.test.js`
Expected: PASS，三座城市锚点和审校状态可被静态合同识别。

- [ ] **Step 5: 记录变更，不提交**

Run: `git status --short`
Expected: 此目录会报告非 Git 仓库；保留文档文件，不初始化或提交 Git。

### Task 2: 生成、检验并隔离六张熊猫路线场景

**Files:**
- Create: `artifacts/redesign/panda-mountain/prompts.md`
- Create: `artifacts/redesign/panda-mountain/ASSET_MANIFEST.md`
- Create: `assets/scenes/desktop/xian.webp`
- Create: `assets/scenes/desktop/chengdu.webp`
- Create: `assets/scenes/desktop/dujiangyan.webp`
- Create: `assets/scenes/mobile/xian.webp`
- Create: `assets/scenes/mobile/chengdu.webp`
- Create: `assets/scenes/mobile/dujiangyan.webp`
- Test: `tests/verification-runtime.test.js`

**Consumes:** Phase 3 绘本调色与 `assets/scenes/{desktop,mobile}` 路径合同。

**Produces:** 六张无字、本地、可哈希的 WebP，及提示词、尺寸、SHA-256、人工目检与淘汰记录。

- [ ] **Step 1: 写失败的运行时资产测试**

```js
for (const [city, expected] of Object.entries({
  xian: { desktop: [1600, 700], mobile: [900, 720] },
  chengdu: { desktop: [1600, 700], mobile: [900, 720] },
  dujiangyan: { desktop: [1600, 700], mobile: [900, 720] },
})) {
  await assertRuntimeWebp(city, expected);
}
```

- [ ] **Step 2: 运行失败测试**

Run: `node --test tests/verification-runtime.test.js`
Expected: FAIL，六个新文件不存在。

- [ ] **Step 3: 按城市生成并人工淘汰不合格图**

提示词必须包含：原创儿童绘本、温暖水彩+彩铅、无可读文字/数字/标牌/Logo/水印/UI、桌面或手机构图、安全区、当前城市的环境语汇。西安只用城墙/风筝/暖金天空；成都只用雨后竹影/石径/远景熊猫/茶褐屋檐；都江堰只用山间水流/飞鸟/薄雾/橘粉傍晚。将母版和联系表保留在 `artifacts/`，只将复核通过的 WebP 放入运行时目录。

- [ ] **Step 4: 记录六张资产哈希与尺寸**

Run: `shasum -a 256 assets/scenes/{desktop,mobile}/{xian,chengdu,dujiangyan}.webp`
Expected: 六条 SHA-256 写入 `ASSET_MANIFEST.md`，并记录桌面/移动尺寸和人工目检结果。

- [ ] **Step 5: 运行通过测试**

Run: `node --test tests/verification-runtime.test.js`
Expected: PASS；运行时只有 WebP，尺寸正确，母版未进入运行时路径。

### Task 3: 以测试驱动接入城市与路线内容

**Files:**
- Modify: `src/data/cities.js`
- Modify: `src/data/routes.js`
- Modify: `tests/content.test.js`
- Modify: `tests/engine-v2.test.js`

**Consumes:** Task 1 的事实锚点、Task 2 的资产路径；`getJourney(CONTENT, routeId)` 和既有 `choice`/`break` moment 合同。

**Produces:** `getJourney(CONTENT, 'panda-mountain')`，其路线为 `beijing → xian → chengdu → dujiangyan`、21 个字符、两个选择和一个观察。

- [ ] **Step 1: 写失败的内容与状态机测试**

```js
const panda = getJourney(CONTENT, 'panda-mountain');
assert.deepEqual(panda.stopIds, ['xian', 'chengdu', 'dujiangyan']);
assert.equal(panda.totalCharacters, 21);
assert.deepEqual(panda.moments.map(moment => moment.id), [
  'xian-kite-discovery', 'chengdu-bamboo-discovery', 'dujiangyan-water-break',
]);

let game = type(createGame(panda, 'guided', 0), 'xian');
assert.equal(game.pendingMomentId, 'xian-kite-discovery');
game = selectChoice(game, panda, 'xian-kite-discovery', 'kite', 1_000);
game = type(game, 'chengdu');
assert.equal(game.pendingMomentId, 'chengdu-bamboo-discovery');
```

- [ ] **Step 2: 运行失败测试**

Run: `node --test tests/content.test.js tests/engine-v2.test.js`
Expected: FAIL，`panda-mountain` 还不存在。

- [ ] **Step 3: 写最小数据实现**

在 `cities.js` 添加 `xian`、`chengdu`、`dujiangyan`：所有 `inputTarget` 为 `xian`、`chengdu`、`dujiangyan`；`reviewRecordId` 分别指向 Task 1 三个锚点；场景路径指向 Task 2 WebP；`arrivalLabel` 依次为“熊猫第一站 · 西安”“熊猫第二站 · 成都”“熊猫终点站 · 都江堰”。在 `routes.js` 添加：

```js
{
  id: 'panda-mountain', revision: 1, title: '熊猫之旅',
  promise: '穿过城墙和竹林，去山间寻找熊猫朋友。',
  childQuestion: '竹叶和山间的水流，会把你带到哪里？',
  estimatedMinutes: { min: 4, max: 6, hardStop: 8 },
  availability: 'playable', startCityId: 'beijing',
  stopIds: ['xian', 'chengdu', 'dujiangyan'],
  postcardTemplateId: 'panda-mountain-v1',
  moments: [/* 两个 required choice，再接一个 optional break */],
}
```

选择 ID 固定为 `xian-kite-discovery`（`kite`/`wall-flag`）和 `chengdu-bamboo-discovery`（`bamboo-leaf`/`rain-drop`）；观察 ID 固定为 `dujiangyan-water-break`，`restPromptAfterMs: 20000`。

- [ ] **Step 4: 运行通过测试**

Run: `node --test tests/content.test.js tests/engine-v2.test.js`
Expected: PASS；错键不推进、两次选择后进入下一站、都江堰观察锁住输入且继续后可完成 21 字符。

- [ ] **Step 5: 记录变更，不提交**

Run: `git status --short`
Expected: 非 Git 仓库；不执行 `git init`、`git add` 或 `git commit`。

### Task 4: 让两次发现生成真正不同的熊猫折页

**Files:**
- Modify: `src/postcard.js`
- Modify: `src/render/postcard.js`
- Modify: `tests/postcard.test.js`

**Consumes:** `journey.moments` 的所有 required choices 和城市场景数据。

**Produces:** `createPostcard(panda, citiesById, choices)` 返回两个发现的确定性摘要，渲染器展示而不使用 HTML 字符串插入。

- [ ] **Step 1: 写失败测试**

```js
const a = createPostcard(panda, citiesById, {
  'xian-kite-discovery': 'kite', 'chengdu-bamboo-discovery': 'bamboo-leaf',
});
const b = createPostcard(panda, citiesById, {
  'xian-kite-discovery': 'wall-flag', 'chengdu-bamboo-discovery': 'rain-drop',
});
assert.equal(a.routeLabel, '北京 → 都江堰');
assert.notEqual(a.id, b.id);
assert.match(a.discoveryLine, /风筝|竹叶/);
assert.throws(() => createPostcard(panda, citiesById, { 'xian-kite-discovery': 'kite' }));
```

- [ ] **Step 2: 运行失败测试**

Run: `node --test tests/postcard.test.js`
Expected: FAIL，因为现有明信片只选取第一个发现。

- [ ] **Step 3: 最小化扩展安全作品数据**

保留现有字段兼容性；新增 `discoveries` 数组，其中每项仅含预设的 `momentId`、`optionId`、`title`、`line`、`visualToken`。`id` 保持按 choice 条目排序生成；渲染器逐项用 `document.createElement` 和 `textContent` 创建“本次窗边发现”，不接受自由文本。

- [ ] **Step 4: 运行通过测试**

Run: `node --test tests/postcard.test.js`
Expected: PASS；京沪/江南旧作品完全兼容，熊猫四种选择组合生成不同、安全、确定性作品。

### Task 5: 验收、构建和持久证据

**Files:**
- Create: `docs/goals/panda-mountain-delivery.md`
- Modify: `README.md`
- Modify: `docs/goals/mr-1-mr-3-multi-route-delivery.md`

**Consumes:** 全部代码、事实记录、资产清单与测试证据。

**Produces:** 可复核本地交付报告，明确工程验证与未发生的亲子研究边界。

- [ ] **Step 1: 扩展失败的静态文件合同**

```js
assert.match(readFileSync('README.md', 'utf8'), /熊猫之旅/);
assert.match(readFileSync('docs/goals/panda-mountain-delivery.md', 'utf8'), /21 个正确字符/);
```

- [ ] **Step 2: 运行失败测试**

Run: `node --test tests/verification-files.test.js`
Expected: FAIL，交付报告和 README 路线信息尚未更新。

- [ ] **Step 3: 完成双视口手动验收并写报告**

1280×800 完成西安→成都→都江堰，验证一次错键、两次发现、观察期间输入锁定、三枚印章、三张图鉴和折页；360×800 验证无横向溢出、键帽 ≥44px、场景/拼音/下一键/指法/键盘同屏。报告写入实际截图路径、控制台记录、资产哈希、未验证的 Safari/Edge/亲子研究风险；不得把模拟测试写成生产或儿童验证。

- [ ] **Step 4: 运行全部门禁**

Run: `npm run check && npm test && npm run build && npm run evidence`
Expected: 全部退出码 0；`dist` 只含最终 WebP，且不含 PNG 母版、凭据、外部 URL 或符号链接。

- [ ] **Step 5: 打包安全源码基线，不提交**

使用现有源码包排除规则生成新 ZIP，先执行凭据扫描、`unzip -t`、SHA-256、大小与排除项检查，再把真实数值写入交付报告。不要将 `.git`、`node_modules`、`dist`、`.env*`、私钥、Cookie、浏览器状态或 PNG 母版打进包。
