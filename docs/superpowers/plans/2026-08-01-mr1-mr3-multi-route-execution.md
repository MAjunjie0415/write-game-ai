# Multi-route Travel World Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Keep the existing Beijing–Shanghai journey unchanged while making a second, complete Jiangnan water-town sample journey playable, resumable and printable.

**Architecture:** Retain the browser-native ESM application and the proven typing engine. Extend the catalog with route presentation fields and reusable moment rendering, store route-specific results in a backward-compatible v3 record, and make the app select its active journey at runtime rather than importing a flagship constant.

**Tech Stack:** Native HTML, CSS, ES modules, Node 20 `node:test`, local WebP scene assets; no runtime dependency, backend, account, analytics or remote content.

## Global Constraints

- Preserve the Beijing–Shanghai five-stop, 33-character input sequence, Tianjin required choice, Nanjing optional break, print work and current keyboard/pause accessibility.
- Add only the three-city Jiangnan sample: Hangzhou `hangzhou`, Shaoxing `shaoxing`, Wuzhen `wuzhen` (22 characters total).
- Route content, facts and assets remain local, reviewed, text-safe and free of credentials, remote URLs, logos, watermarks and embedded UI text.
- Gate A remains `research_pending`; this is a user-authorized implementation override, not participant validation or production release.
- Do not commit, push, create a PR, deploy, migrate a database or add packages.

---

## File structure

- `src/data/cities.js` keeps canonical city identity, pinyin, reviewed fact and scene data.
- `src/data/routes.js` defines route-level ticket copy, ordered stop ids and reusable moments.
- `src/content.js` validates both playable routes and returns a runtime journey without flagship-only conditions.
- `src/storage.js` migrates v2 state to v3 and preserves one resumable journey plus per-route results.
- `src/app.js` owns active-route selection and renders tickets, generic moments, work, stamps and atlas.
- `index.html` contributes the route-selector screen and generic moment markup.
- `styles.css` adds a compact, responsive ticket selector that preserves existing game layout.
- `tests/*.test.js` proves data, engine, persistence and static UI contracts; `docs/content/` records Jiangnan reviewed facts.

### Task 1: Freeze the route-neutral catalog contract

**Files:**
- Modify: `src/data/cities.js`, `src/data/routes.js`, `src/content.js`
- Create: `docs/content/jiangnan-water-towns-facts-v1.md`
- Test: `tests/content.test.js`, `tests/scenes.test.js`

**Interfaces:**
- Produces `getJourney(CONTENT, routeId)` with `{ id, revision, title, promise, estimatedMinutes, startCity, stops, moments, totalCharacters }`.
- Every city supplies `{ id, name, displayPinyin, inputTarget, fact, scene, postcard }`; every route adds `{ availability, promise, childQuestion, estimatedMinutes }`.

- [ ] **Step 1: Add failing two-route catalog tests**

```js
assert.deepEqual(CONTENT.routes.map(route => route.id), ['beijing-shanghai', 'jiangnan-sampler']);
assert.equal(getJourney(CONTENT, 'jiangnan-sampler').totalCharacters, 22);
assert.deepEqual(getJourney(CONTENT, 'jiangnan-sampler').stops.map(city => city.inputTarget), ['hangzhou', 'shaoxing', 'wuzhen']);
```

- [ ] **Step 2: Run `npm test -- tests/content.test.js tests/scenes.test.js` and confirm the new assertions fail.**
- [ ] **Step 3: Add canonical Hangzhou, Shaoxing and Wuzhen data, reviewed fact anchors and local desktop/mobile WebP scene references. Add a playable `jiangnan-sampler` route with two required choice moments (after Hangzhou and Shaoxing), a skippable Shaoxing observation pause, a 4–6 minute estimate, and route copy. Generalize content validation so arbitrary valid routes pass while Beijing–Shanghai invariants remain exact.**
- [ ] **Step 4: Run `npm test -- tests/content.test.js tests/scenes.test.js` and confirm it passes.**

### Task 2: Preserve and migrate local progress by route

**Files:**
- Modify: `src/storage.js`
- Test: `tests/storage-v2.test.js`

**Interfaces:**
- `loadState(storage, CONTENT)` accepts v1, v2 and v3 data and returns v3 `{ schemaVersion: 3, preferences, passport, lastJourney, routeResults }`.
- `saveState()` rejects future/corrupt content and never overwrites an unknown future schema.

- [ ] **Step 1: Add failing migration tests.**

```js
const loaded = loadState(memoryStorage(v2State), CONTENT);
assert.equal(loaded.state.schemaVersion, 3);
assert.equal(loaded.state.routeResults['beijing-shanghai'].journeyId, 'beijing-shanghai');
assert.equal(loadState(memoryStorage(futureState), CONTENT).persistence, 'read-only-future-version');
```

- [ ] **Step 2: Run `npm test -- tests/storage-v2.test.js` and confirm migration tests fail.**
- [ ] **Step 3: Introduce v3 keys and v2→v3 migration. Keep a single safe resumable `lastJourney`, move valid legacy completion into `routeResults`, and validate every route result against its route.**
- [ ] **Step 4: Run `npm test -- tests/storage-v2.test.js` and confirm it passes.**

### Task 3: Make the application route-driven

**Files:**
- Modify: `index.html`, `src/app.js`, `styles.css`, `src/postcard.js`, `src/render/postcard.js`
- Test: `tests/ui.test.js`, `tests/postcard.test.js`

**Interfaces:**
- `selectRoute(routeId)` resolves a `CONTENT` route and opens its detail/ticket state.
- `startNewJourney(routeId, guideMode)` starts exactly the resolved journey.
- Generic `renderMoment()` uses `game.pendingMomentId`, renders safe preset options only, and never hardcodes Tianjin/Nanjing ids.

- [ ] **Step 1: Add failing static UI assertions for a route-selection screen and no `const JOURNEY =` flagship lock in `src/app.js`.**
- [ ] **Step 2: Run `npm test -- tests/ui.test.js tests/postcard.test.js` and confirm these assertions fail.**
- [ ] **Step 3: Add the route-selector and route-detail view. Replace all active `JOURNEY` use with an active journey selected from state; render city moments and the final work from the current route. Keep choices as preset buttons, preserve pause/focus/keyboard behavior and preserve the exact Beijing copy when that route is active.**
- [ ] **Step 4: Run `npm test -- tests/ui.test.js tests/postcard.test.js` and confirm it passes.**

### Task 4: Produce and connect Jiangnan picture-book scenes

**Files:**
- Create: `assets/scenes/desktop/hangzhou.webp`, `assets/scenes/desktop/shaoxing.webp`, `assets/scenes/desktop/wuzhen.webp`, `assets/scenes/mobile/hangzhou.webp`, `assets/scenes/mobile/shaoxing.webp`, `assets/scenes/mobile/wuzhen.webp`
- Modify: `src/data/cities.js`, `docs/content/jiangnan-water-towns-facts-v1.md`
- Test: `tests/scenes.test.js`, `tests/build.test.js`

**Interfaces:**
- Each scene uses the existing `createCityScene` picture element and has nonempty local source paths, descriptions, fallback/accent colours and positions.

- [ ] **Step 1: Generate one desktop and one mobile original watercolor/pencil picture-book scene for each Jiangnan city: no text, pinyin, numbers, logos, watermark or interface; compositions leave the center/upper scene readable behind game overlays.**
- [ ] **Step 2: Inspect every final asset for city distinction and prohibited text, convert to WebP, then record SHA-256 values in the delivery evidence.**
- [ ] **Step 3: Wire only final WebPs into the catalog and run `npm test -- tests/scenes.test.js tests/build.test.js`.**

### Task 5: Full regression and evidence closure

**Files:**
- Create: `docs/goals/mr-1-mr-3-multi-route-delivery.md`, `artifacts/verification/mr-1-mr-3/`
- Modify: `README.md`, `docs/superpowers/specs/2026-08-01-multi-route-travel-world-design.md`

- [ ] **Step 1: Update the specification status to record the user-authorized implementation override while retaining Gate A as `research_pending`.**
- [ ] **Step 2: Run `npm run check`, `npm test`, `npm run build`, and `npm run evidence`; record commands, exact results, source/package hashes and remaining research risks.**
- [ ] **Step 3: At 1280×800 and 360×800, complete both routes with real browser input. Verify wrong keys do not advance, correct keys reveal the active city, every required choice blocks progression, both works/stamp sets render, resume works, no horizontal overflow and direct app console errors are empty. Save screenshots.**
- [ ] **Step 4: Verify the production manifest contains only local final WebP runtime assets and no master PNG, credential, secret, symlink or remote runtime URL.**
