# MR-1 to MR-3 · Multi-route local delivery

Date: 2026-08-01

## Delivered scope

- The child now chooses a route ticket before choosing typing guidance: the existing Beijing–Shanghai flagship and the new Jiangnan water-town sample.
- Jiangnan is a complete local route: Hangzhou `hangzhou`, Shaoxing `shaoxing`, Wuzhen `wuzhen`; 22 correct letters; two required, non-competitive discovery choices; three stamps; local atlas; and a printable travel work.
- The Jiangnan sample now also pauses after the Shaoxing discovery for an optional, no-countdown boat-cabin observation before Wuzhen. Multiple moments at one stop run in declaration order; typing stays locked until the child chooses to continue.
- Runtime route state is selected dynamically. The old flagship progression remains fixed at 33 characters with Tianjin discovery and Nanjing rest. Known Jiangnan revision-1 local progress migrates safely to revision 2, including an ordered observation transition when it is at the Shaoxing→Wuzhen boundary.
- A resumable journey no longer hides the ticket book: the welcome page keeps “继续上次旅程” and offers “换一张车票”, so either Beijing–Shanghai or Jiangnan can always be selected without first clearing local progress.
- Local state is now v3 (`typing-journey-state-v3`), has route-indexed completed results, migrates valid v2 data, and refuses corrupt/future state without overwriting it.
- Six generated, inspected picture-book WebP scene variants were added (desktop/mobile for each new city). All are local, wordless and have no UI, logo or watermark.

## Asset record

| asset | SHA-256 |
| --- | --- |
| `desktop/hangzhou.webp` | `ab4f55b5920d5029f59b4a6aea4bb42ecb4e7b57743de9b4e6d7e7253ae3766e` |
| `desktop/shaoxing.webp` | `95639b89896f957d419bbee4a4e8f92bf381c7de7da6fc55781058cc68cfe203` |
| `desktop/wuzhen.webp` | `9cb5ededee7ba420475ed42903e96e43d14b3dbbdd4f85a57957c901d0c9a561` |
| `mobile/hangzhou.webp` | `a4822475eb3f6216035d50522f22bde42751529fe53c7d2d4520d9d127689eeb` |
| `mobile/shaoxing.webp` | `3d7b96b5a760810e8654baad9ef6e82f995fe19675fbeeaaa22aa4497425d13f` |
| `mobile/wuzhen.webp` | `250aff53b04ef9e59ceb2ef39938a80dee406e7c120ef17e060b818795fa48bd` |

## Verification performed

| command | result |
| --- | --- |
| `npm run check` | passed: 73 text files, 28 JS modules |
| `npm test` | passed: 86/86 |
| `npm run build` | passed: 174,538 core bytes; 2,689,464 runtime bytes |
| `npm run evidence` | passed: 53 scoped source files; inner manifest SHA-256 `5953d85ee07e3a31b8bd409e2fad95a26603b3f4f2be44e8f6d77b66267d3729` |
| production static response | `http://127.0.0.1:4180/` returned HTTP 200 |
| production manifest | 31 files; exactly 18 final runtime WebP scene assets; no PNG/JPG or symlinks |
| real production browser · 1280×800 (pre-boat-cabin update) | passed: selected both route tickets; wrong Jiangnan key did not advance; completed Hangzhou→绍兴→乌镇 with both required choices, 22 characters, 3 stamps/atlas/work; completed Beijing→Shanghai, pause input did not advance, Tianjin choice and Nanjing break both blocked correctly, 33 characters, 5 stamps/atlas/work |
| ordered Shaoxing choice → observation → Wuzhen (current update) | passed by real engine contract test: selection enters `shaoxing-water-lane-break`; input cannot advance; `continue` restores play; completion remains 22 characters |
| real production browser · 360×800 | passed: `scrollWidth === clientWidth === 360`; 26 keys; minimum key height 44px; pinyin, next-key helper and keyboard all visible in the game view |
| production app console | passed: direct app error log `[]` |

## Independent-review package

- `artifacts/source-bundles/typing-travel-multiroute-execution-2026-08-01-v11.zip`
- This directory is not a Git repository, so no source commit exists; the archive is the reproducible source baseline. It is 2,625,013 bytes; SHA-256 `367519ff7a7b692d6b2e41c930cb5bd35f16ed66a6e12ddefd0082e4e1b16ff7`.
- The review task itself deliberately takes its filename, byte size and SHA-256 from the accompanying message, avoiding a self-referential archive manifest.
- ZIP integrity test passed. Excluded `.git`, `node_modules`, `dist`, `.env*`, private-key extensions and generated artifact folders. Pattern-based secret scan returned no credential finding.
- The exact external review prompt is saved at `docs/chatgpt-pro-mr1-mr3-review-task.md`.

## Remaining validation risks

- ChatGPT Pro current-code review remains pending: the existing review conversation ([打字旅行多路线评审](https://chatgpt.com/c/6a6dc747-8c88-83ec-8ed6-ce63912c5306)) is still open, but on 2026-08-01 the in-app browser policy rejected taking control of that exact page before any file upload or message could be sent. Earlier attempts had timed out while opening the attachment control. The source bundle and exact review task are ready; no unreviewed Pro conclusion is claimed.
- The latest real-browser regression for the new boat-cabin transition is unverified: the freshly rebuilt local production page was blocked by the in-app browser URL policy after its temporary local server had stopped. This does not downgrade the previous browser record, but it must not be treated as current-browser proof of the new transition.
- Gate A and Gate B remain `research_pending`: no family session, retention, learning outcome, preference or production claim is supported.
- This is local work only. No Git commit, remote push, pull request, deploy, database migration or production configuration action occurred.
