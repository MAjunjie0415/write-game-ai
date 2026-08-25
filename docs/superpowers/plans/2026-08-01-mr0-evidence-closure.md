# MR-0 精确基线与证据闭环 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 为现有京沪旗舰建立确定性源码、事实审校、运行时闭包和生产 manifest 门禁，不改变儿童可见的玩法或任何路线内容。

**Architecture:** 在 `scripts/verification/` 中建立三个无依赖的纯 Node 工具：文件与源码安全检查、事实审校检查、运行时闭包与 manifest 计算。`npm run check` 继续负责格式和语法，并调用前两类验证；`npm run build` 只复制计算出的可达运行文件，再写出并复核生产 manifest。`npm run evidence` 把当前源码的可重算清单保存到不进入 `dist` 的证据目录。

**Tech Stack:** Node.js 20+ 内置 `node:fs/promises`、`node:path`、`node:crypto`、`node:test`；原生 ES Modules；无新增依赖。

## Global Constraints

- 不引入框架、npm 依赖、网络请求、云 API、数据库、账号或遥测。
- 不修改 `index.html`、`styles.css`、`src/app.js`、`src/engine.js`、路线数据、城市数据、画面、输入规则、提示、暂停或明信片行为。
- 现有京沪 5 个目标、33 个正确字符、天津二选一、南京可跳过休息、低挫败输入与本地存储行为必须等价。
- `npm run check`、`npm test`、`npm run build` 必须继续可用；新增 `npm run evidence` 只能写入 `artifacts/verification/mr-0/`。
- 运行时只能包含本地 HTML、CSS、JS、WebP 和 `manifest.json`；不包含 PNG 母版、测试、报告、ZIP、数据库、运行状态或浏览器状态。
- 扫描范围必须区分运行源码和文档：官方来源链接可以出现在 `docs/`，运行 HTML/CSS/JS 和生产 manifest 中不得含外部 URL。
- 不提交、推送、创建 PR、部署、初始化 Git、迁移数据库或操作真实用户数据。

---

## File Structure

| 文件 | 责任 |
| --- | --- |
| `scripts/verification/files.mjs` | 递归列出文件、生成稳定 SHA-256 清单，识别符号链接、敏感文件名、运行源码中的外部 URL 与危险动态 HTML 写入。 |
| `scripts/verification/facts.mjs` | 读取 `reviewRecordId`，核验本地 Markdown 文件、二级标题锚点和“批准文案”与运行时城市事实一致。 |
| `scripts/verification/runtime.mjs` | 从 HTML/CSS/ESM 入口和已验证 catalog 计算可达运行闭包，生成和验证 `dist/manifest.json`。 |
| `scripts/evidence.mjs` | 生成 `artifacts/verification/mr-0/source-manifest.json` 和 `MR0-VERIFICATION.md` 的机器可读数据部分。 |
| `scripts/check.mjs` | 保留空白/未完成标记/JS 语法检查，并接入源码安全和事实审校门禁。 |
| `scripts/build.mjs` | 根据运行闭包复制文件，写入、校验并报告完整生产 manifest。 |
| `tests/verification-files.test.js` | 文件清单与源码安全反例。 |
| `tests/verification-facts.test.js` | 审校文件、锚点和批准文案反例。 |
| `tests/verification-runtime.test.js` | 闭包解析、manifest 确定性、遗漏和多余生产文件反例。 |
| `tests/build.test.js` | 扩展为验证真实 `dist` 与 `manifest.json` 完整对应。 |
| `README.md` | 说明 `npm run evidence` 的用途与证据边界。 |
| `artifacts/verification/mr-0/` | 只保存生成的本地基线证据；不被构建脚本复制。 |

## Shared Interfaces

所有路径均为 `/` 分隔的仓库相对路径，所有文件列表按 `relativePath.localeCompare()` 排序。

```js
// scripts/verification/files.mjs
export async function listProjectFiles(rootDir, options = {})
// options.excludeDirectoryNames defaults to ['.git', 'artifacts', 'dist', 'node_modules']
// returns [{ absolutePath, relativePath, isSymbolicLink }]

export async function createManifest(rootDir, relativePaths)
// returns { schemaVersion: 1, files: [{ path, bytes, sha256 }], totalBytes, manifestSha256 }

export function inspectRuntimeSource(relativePath, sourceText)
// returns [{ code, path, message }]

export async function inspectProjectSafety(rootDir, fileEntries)
// returns sorted [{ code, path, message }]
```

```js
// scripts/verification/facts.mjs
export async function verifyFactReviews({ projectRoot, cities })
// returns [] or sorted [{ code, path, message }]
```

```js
// scripts/verification/runtime.mjs
export async function collectRuntimeClosure({ projectRoot, catalog })
// returns sorted relative paths for index.html, reachable CSS/ESM and catalog WebP assets

export async function writeProductionManifest({ distDir, relativePaths })
// writes dist/manifest.json and returns a manifest from createManifest

export async function verifyProductionManifest({ distDir })
// returns [] or sorted [{ code, path, message }]
```

### Task 1: 建立确定性文件清单与源码安全检查

**Files:**

- Create: `scripts/verification/files.mjs`
- Create: `tests/verification-files.test.js`
- Modify: `scripts/check.mjs:1-39`

**Interfaces:**

- Consumes: 仓库根目录、文本文件清单。
- Produces: `listProjectFiles`、`createManifest`、`inspectRuntimeSource`、`inspectProjectSafety`，供 Task 2、Task 3、Task 4 使用。

- [x] **Step 1: 编写文件清单与安全检查的失败测试**

在 `tests/verification-files.test.js` 创建临时目录，写入普通源码、`.env.local`、`secrets/private.key`、`state.sqlite`、运行时 `src/bad.js` 与指向普通文件的符号链接。测试必须断言以下稳定代码存在，不依赖错误文案：

```js
assert.deepEqual(
  (await listProjectFiles(root)).map(entry => entry.relativePath),
  [
    '.env.local',
    'secrets/private.key',
    'src/app.js',
    'src/bad.js',
    'state.sqlite',
    'src/linked.js',
  ],
);
assert.deepEqual(
  (await inspectProjectSafety(root, await listProjectFiles(root)))
    .map(finding => finding.code),
  [
    'forbidden-sensitive-file',
    'forbidden-sensitive-file',
    'external-runtime-url',
    'unsafe-dynamic-html',
    'forbidden-database-file',
    'symbolic-link',
  ],
);
```

另写一个测试，按乱序传入 `['b.txt', 'a.txt']`，两次 `createManifest` 后断言 `files` 顺序、`totalBytes` 和 `manifestSha256` 完全一致。

- [x] **Step 2: 运行新测试，确认当前缺少模块而失败**

Run: `node --test tests/verification-files.test.js`

Expected: FAIL，原因是 `scripts/verification/files.mjs` 不存在。

- [x] **Step 3: 实现文件清单和扫描器**

在 `scripts/verification/files.mjs` 使用 `readdir(..., { withFileTypes: true })` 与 `lstat`，不跟随符号链接。排除目录仅为接口默认的 `.git`、`artifacts`、`dist`、`node_modules`；返回的普通文件必须稳定排序。

实现以下规则：

```js
const SENSITIVE_BASENAME = /^(?:\.env(?:\..+)?|id_(?:rsa|ed25519)|credentials(?:\.json)?)$/i;
const SENSITIVE_EXTENSION = /\.(?:pem|key|p12|pfx)$/i;
const DATABASE_EXTENSION = /\.(?:db|sqlite|sqlite3)$/i;
const RUNTIME_TEXT_EXTENSION = /\.(?:html|css|js|mjs)$/i;
const EXTERNAL_URL = /\b(?:https?:)?\/\//i;
const UNSAFE_DYNAMIC_HTML = /(?:\.innerHTML\s*=|insertAdjacentHTML\s*\()/;
```

`inspectRuntimeSource` 只处理 `index.html`、`styles/`、`src/` 中的 `html/css/js/mjs` 文件；对外部 URL 返回 `external-runtime-url`，对动态 HTML 返回 `unsafe-dynamic-html`。`createManifest` 对每一个实际普通文件计算 SHA-256，使用不包含 `manifestSha256` 的 JSON 紧凑序列化文本计算 `manifestSha256`。

- [x] **Step 4: 将源码安全检查接入静态检查**

在 `scripts/check.mjs` 保留现有 whitespace、unfinished marker 和 `node --check` 循环。循环完成后调用：

```js
const projectFiles = await listProjectFiles(root.pathname);
const safetyFindings = await inspectProjectSafety(root.pathname, projectFiles);
for (const finding of safetyFindings) {
  console.error(`${finding.code}: ${finding.path} — ${finding.message}`);
  failed = true;
}
```

这里不得扫描 `docs/` 中的网页来源链接为“外部运行时 URL”，但必须保留它们在项目文件清单中，供 Task 4 的源码证据使用。

- [x] **Step 5: 运行局部与全量门禁**

Run: `node --test tests/verification-files.test.js && npm run check`

Expected: 新测试通过；现有工作区无安全 finding；原有静态检查仍通过。

### Task 2: 自动验证城市事实审核文件、锚点与批准文案

**Files:**

- Create: `scripts/verification/facts.mjs`
- Create: `tests/verification-facts.test.js`
- Modify: `scripts/check.mjs:1-48`

**Interfaces:**

- Consumes: `CONTENT.cities`、项目根目录和 Markdown 审校文件。
- Produces: `verifyFactReviews({ projectRoot, cities })`；空数组代表全部事实证据成立。

- [x] **Step 1: 写出事实审核的失败测试**

在 `tests/verification-facts.test.js` 为三个独立临时项目分别写出：缺失文件、缺失 `## city-id` 锚点、与 `批准文案：` 后 blockquote 不同的运行时文案。断言代码如下：

```js
assert.deepEqual(
  (await verifyFactReviews({ projectRoot: root, cities })).map(x => x.code),
  ['missing-review-file'],
);
assert.deepEqual(
  (await verifyFactReviews({ projectRoot: root, cities })).map(x => x.code),
  ['missing-review-anchor'],
);
assert.deepEqual(
  (await verifyFactReviews({ projectRoot: root, cities })).map(x => x.code),
  ['approved-fact-mismatch'],
);
```

再直接对真实 `CITIES` 调用一次，断言结果是 `[]`。

- [x] **Step 2: 运行测试，确认模块尚不存在**

Run: `node --test tests/verification-facts.test.js`

Expected: FAIL，原因是 `scripts/verification/facts.mjs` 不存在。

- [x] **Step 3: 实现 Markdown 审校解析与核验**

`verifyFactReviews` 必须仅接受 `docs/content/<file>.md#<lowercase-kebab-anchor>` 格式的 `reviewRecordId`，拒绝协议、绝对路径和 `..`。读取文件后只在对应二级标题范围内匹配如下结构：

```md
## city-id

批准文案：

> 实际批准文案
```

解析出的 blockquote 文本与 `city.fact.text` 必须逐字相等。文件缺失、锚点缺失、缺少批准文案、文案不等、未批准状态与不安全路径分别产生唯一稳定代码：`missing-review-file`、`missing-review-anchor`、`missing-approved-fact`、`approved-fact-mismatch`、`unapproved-fact`、`unsafe-review-record`。所有 finding 按 `path` 再按 `code` 排序。

- [x] **Step 4: 将真实 catalog 的事实审校接入 `npm run check`**

在 `scripts/check.mjs` 静态导入 `CONTENT` 与 `verifyFactReviews`，并在安全检查后执行：

```js
const factFindings = await verifyFactReviews({
  projectRoot: root.pathname,
  cities: CONTENT.cities,
});
for (const finding of factFindings) {
  console.error(`${finding.code}: ${finding.path} — ${finding.message}`);
  failed = true;
}
```

不得修改 `src/content.js` 的现有 schema v1 或城市事实数据；MR-0 只是从人工证据升级为自动验证。

- [x] **Step 5: 运行局部与回归测试**

Run: `node --test tests/verification-facts.test.js tests/content.test.js && npm run check`

Expected: 新反例和现有内容合同全部通过，真实六个事实审核记录均无 finding。

### Task 3: 计算完整运行时闭包并生成可验证生产 manifest

**Files:**

- Create: `scripts/verification/runtime.mjs`
- Create: `tests/verification-runtime.test.js`
- Modify: `scripts/build.mjs:1-31`
- Modify: `tests/build.test.js:1-66`

**Interfaces:**

- Consumes: `CONTENT`、仓库源目录、`index.html` 与相对 ESM/CSS 依赖。
- Produces: `collectRuntimeClosure`、`writeProductionManifest`、`verifyProductionManifest` 以及 `dist/manifest.json`。

- [x] **Step 1: 写出运行闭包和 manifest 的失败测试**

在 `tests/verification-runtime.test.js` 创建最小 fixture：`index.html` 引用 `styles.css` 与 `src/main.js`，`main.js` import `./nested.js`，`styles.css` 引用 `./print.css`，并提供 `assets/scenes/desktop/a.webp` 与 `assets/scenes/mobile/a.webp`。使用一个最小 catalog 的 `cities[0].scene.assets.desktop` 和 `.mobile`。

断言闭包严格等于：

```js
[
  'assets/scenes/desktop/a.webp',
  'assets/scenes/mobile/a.webp',
  'index.html',
  'src/main.js',
  'src/nested.js',
  'styles.css',
  'styles/print.css',
]
```

写入 manifest 后加入额外 `dist/unexpected.txt`，断言 `verifyProductionManifest` 返回 `unexpected-production-file`；改写 `dist/src/main.js` 后断言返回 `production-file-hash-mismatch`。

- [x] **Step 2: 运行测试，确认运行时工具尚不存在**

Run: `node --test tests/verification-runtime.test.js`

Expected: FAIL，原因是 `scripts/verification/runtime.mjs` 不存在。

- [x] **Step 3: 实现闭包解析和 manifest 验证**

`collectRuntimeClosure` 从 `index.html` 的本地 `<script src>` 与 `<link href>` 开始，递归解析：

```js
const HTML_DEPENDENCY = /<(?:script|link)\b[^>]+(?:src|href)=["'](\.[^"']+)["']/g;
const ESM_DEPENDENCY = /\bimport\s+(?:[^'";]+?\s+from\s+)?["'](\.[^"']+)["']/g;
const CSS_DEPENDENCY = /@import\s+(?:url\()?['"](\.[^'")]+)['"]\)?/g;
```

只接受 `./` 或 `../` 的本地引用，并在加入闭包前使用 `resolve(projectRoot, candidate)` 与 `relative(projectRoot, resolved)` 拒绝越出根目录的路径。随后从 `catalog.cities` 收集 `scene.assets.desktop` 和 `scene.assets.mobile`，要求它们存在、是常规文件且为 `.webp`。返回去重、排序后的相对路径。

`writeProductionManifest` 基于 Task 1 的 `createManifest` 写入如下 JSON，结尾换行：

```js
{
  schemaVersion: 1,
  files: [{ path: 'index.html', bytes: 0, sha256: '...' }],
  coreBytes: 0,
  totalBytes: 0,
  manifestSha256: '...'
}
```

实际实现必须使用实际 bytes 与 SHA-256，`coreBytes` 是所有 `.html`、`.css`、`.js`、`.mjs` 的字节和，`totalBytes` 是 manifest 列出的所有运行文件字节和。`manifest.json` 不列入 `files`，以避免自引用哈希。`verifyProductionManifest` 必须重新计算上述摘要，并检查 `dist` 除 `manifest.json` 外没有缺少或多余文件。

- [x] **Step 4: 让构建只复制闭包并校验产物**

在 `scripts/build.mjs` 静态导入 `CONTENT`、`collectRuntimeClosure`、`writeProductionManifest`、`verifyProductionManifest`。保留清空并新建 `dist` 的当前行为，随后按闭包逐文件创建父目录和复制：

```js
const runtimeFiles = await collectRuntimeClosure({ projectRoot: root, catalog: CONTENT });
for (const relativePath of runtimeFiles) {
  const source = join(root, relativePath);
  const target = join(dist, relativePath);
  await mkdir(dirname(target), { recursive: true });
  await cp(source, target);
}
const manifest = await writeProductionManifest({ distDir: dist, relativePaths: runtimeFiles });
const findings = await verifyProductionManifest({ distDir: dist });
if (findings.length > 0) throw new Error(findings.map(x => `${x.code}: ${x.path}`).join('\n'));
console.log(`Production directory generated: dist/ (${manifest.coreBytes} core bytes, ${manifest.totalBytes} runtime bytes).`);
```

- [x] **Step 5: 扩展真实构建测试并回归**

在 `tests/build.test.js` 保留当前可加载 catalog 的断言，并新增：`manifest.schemaVersion === 1`、`manifest.files` 按路径排序、每个列出文件均存在、`verifyProductionManifest({ distDir })` 返回空数组，且清单没有 `.png`、`.zip`、`.db`、`.sqlite`、`tests/`、`artifacts/` 或 `assets/scenes/originals/`。

Run: `node --test tests/verification-runtime.test.js tests/build.test.js && npm run build`

Expected: 闭包反例通过；`dist/manifest.json` 存在且完整闭包摘要可验证；构建输出含完整 core/runtime bytes。

### Task 4: 生成准确源码基线证据并统一项目命令

**Files:**

- Create: `scripts/evidence.mjs`
- Modify: `package.json:6-10`
- Modify: `README.md:13-29`
- Test: `tests/verification-files.test.js`
- Test: `tests/build.test.js`

**Interfaces:**

- Consumes: Task 1 的 `listProjectFiles`、`createManifest`、`inspectProjectSafety`；Task 2 的 `verifyFactReviews`；Task 3 的 `verifyProductionManifest`。
- Produces: `npm run evidence`、`artifacts/verification/mr-0/source-manifest.json`、`artifacts/verification/mr-0/MR0-VERIFICATION.md`。

- [x] **Step 1: 写出 evidence 命令的失败测试**

在 `tests/verification-files.test.js` 通过 `execFile(process.execPath, ['scripts/evidence.mjs'])` 执行真实脚本，随后断言：

```js
const sourceManifest = JSON.parse(await readFile('artifacts/verification/mr-0/source-manifest.json'));
assert.equal(sourceManifest.schemaVersion, 1);
assert.ok(sourceManifest.files.every(file => !file.path.startsWith('artifacts/')));
assert.ok(sourceManifest.files.every(file => !file.path.startsWith('dist/')));
assert.match(await readFile('artifacts/verification/mr-0/MR0-VERIFICATION.md', 'utf8'), /npm run check/);
```

测试结束时只删除它自己创建的临时 fixture；不删除真实证据目录。

- [x] **Step 2: 运行测试，确认 evidence 脚本尚不存在**

Run: `node --test tests/verification-files.test.js`

Expected: FAIL，原因是 `scripts/evidence.mjs` 不存在。

- [x] **Step 3: 实现证据生成器并注册 npm 命令**

`scripts/evidence.mjs` 必须：列出运行源码、测试、运行 WebP、配置、README 和 `docs/content/` 事实审校记录（排除规划/验收报告、`.git`、`artifacts`、`dist`、`node_modules`），在写入前运行安全与事实核验，失败时不写不可信报告，并写出稳定缩进 JSON 和简短 Markdown。Markdown 固定列出：生成日期、source manifest SHA-256、文件数、源码总字节、`npm run check`/`npm test`/`npm run build` 的执行要求、当前仍未完成的真实浏览器/设备/家庭研究边界。

在 `package.json` 添加唯一脚本：

```json
"evidence": "node scripts/evidence.mjs"
```

README 的命令段落添加 `npm run evidence`，并明确它不会替代 Safari、Edge、真实触屏、实体键盘、打印或亲子研究。

- [x] **Step 4: 执行完整 MR-0 自动门禁并检查证据目录**

Run: `npm run check && npm test && npm run build && npm run evidence && npm run build`

Expected: 四个命令都退出 0；第二次 build 不会把 `artifacts/` 放进 `dist`；生成的源码 manifest 不含 `dist/` 或 `artifacts/`；生产 manifest 不含 PNG 母版或测试文件。

### Task 5: 固化 MR-0 验收报告和下一阶段边界

**Files:**

- Create: `docs/goals/mr-0-evidence-closure.md`
- Modify: `docs/superpowers/specs/2026-08-01-multi-route-travel-world-design.md:615-632`
- Modify: `artifacts/strategy/multi-route/DELIVERY_RECORD.md:8-39`

**Interfaces:**

- Consumes: `source-manifest.json`、`dist/manifest.json`、最终命令输出和生成的 `MR0-VERIFICATION.md`。
- Produces: 可复核的 MR-0 验收报告，以及对 Gate A 的明确交接条件。

- [x] **Step 1: 写入 MR-0 证据报告模板的具体结构**

`docs/goals/mr-0-evidence-closure.md` 必须只包含以下固定小节：`范围与非范围`、`源码基线`、`事实审校自动核验`、`运行时闭包与 manifest`、`安全扫描`、`自动门禁结果`、`未验证边界`、`Gate A 进入条件`。每个已完成断言都必须链接到实际本地文件与 SHA-256；不得把“未执行”写成“通过”。

- [x] **Step 2: 运行所有门禁，记录真实输出后填入报告**

Run: `npm run check && npm test && npm run build && npm run evidence`

Expected: 所有命令退出 0。将实际测试数、实际 manifest 哈希、源码文件数、core/runtime bytes 和生成文件路径填入报告；若任一命令失败，先修复对应 Task，再更新报告。

- [x] **Step 3: 更新多路线规格的 MR-0 状态，不提前打开 Gate A**

把规格中 MR-0 的状态标为 `engineering_evidence_complete` 仅当 Step 2 全部证据齐全。Gate A 保持 `research_pending`，其进入条件仍为真实 6–12 个年龄分层家庭首次试玩和约 7 日回访；不得因自动门禁通过而改为 `validated_for_next_goal`。

- [x] **Step 4: 完整回归和人工产物检查**

Run: `npm run check && npm test && npm run build && node --test tests/build.test.js`

Expected: 全部通过；检查 `dist/manifest.json` 和 `artifacts/verification/mr-0/source-manifest.json` 的文件路径均为相对路径且不含凭据、协议 URL、PNG 母版、测试或报告。

## Plan Self-Review

### Spec coverage

- 精确源码清单：Task 1、Task 4、Task 5。
- 审校文件、锚点和批准文案：Task 2。
- 完整运行模块体积与资产闭包：Task 3。
- 秘密、外部 URL、符号链接、危险动态 HTML、生产杂物：Task 1、Task 3、Task 4。
- 自动、浏览器、真实设备与真实研究的证据分层：Task 4、Task 5；后四项仍不自动宣称完成。
- 不改变儿童可见玩法、不生成江南资产、不进入 Gate A：Global Constraints 与 Task 5。

### Placeholder scan

已核对本计划没有未完成标记、未定义“后续补充”或泛化的“添加适当验证”步骤；每个新增接口、稳定 finding code、命令和测试断言都在前文定义。

### Type consistency

- `createManifest` 同时被 Task 1、Task 3、Task 4 使用，返回 `schemaVersion`、`files`、`totalBytes`、`manifestSha256`。
- `verifyFactReviews` 在 Task 2 定义并只返回 finding 数组，Task 4 在写证据前调用。
- `collectRuntimeClosure`、`writeProductionManifest`、`verifyProductionManifest` 在 Task 3 定义，Task 4 不重定义 production manifest 逻辑。
- `manifest.json` 的自引用处理在 Task 3 明确：manifest 文件自身不在 `files` 数组中。

## Execution Handoff

计划已保存到 `docs/superpowers/plans/2026-08-01-mr0-evidence-closure.md`。

执行方式：

1. **分任务代理执行（推荐）**：每个任务使用新的执行代理，任务结束后进行实现与规格两轮复核。
2. **当前会话内执行**：按 Task 1→5 顺序，每批结束后运行门禁并汇报。

本仓库不是 Git 仓库，且用户未授权提交；无论选择哪种方式，都不执行 commit、push、PR 或部署。
