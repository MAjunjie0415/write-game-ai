# ChatGPT Pro Review Task — Typing Travel Multi-route Expansion

## Background and goal

This native browser game teaches a child to type city pinyin while traveling through an original watercolor picture-book world. The established Beijing–Shanghai route is a regression baseline. Review the completed expansion that adds an independently playable Jiangnan water-town sample (Hangzhou → Shaoxing → Wuzhen), with its own ticket, 22-character sequence, two discovery choices, stamps, atlas and printable journey work.

The source package is supplied with this task message. Verify its filename, byte size and SHA-256 against the values in that message before reviewing. It is the only local context you may assume. It excludes credentials, .git, node_modules, build outputs, master PNGs and browser state.

## Architecture and boundaries

- Native HTML, CSS and ESM only; Node >=20; no framework, dependencies, backend, remote APIs, accounts, tracking, CMS, database or cloud service.
- All visible copy is rendered by HTML/DOM APIs; artwork is local WebP and contains no visible copy, watermark, logo or UI.
- Preserve exact Beijing–Shanghai invariants: 33 input characters; Tianjin required discovery; Nanjing optional break; five stop stamps; pause, keyboard and touch accessibility; existing records migrate safely.
- The browser stores only local, child-safe progress. Storage v3 must safely migrate valid v2 data and refuse corrupt/future records without overwriting them.
- Gate A real family research is still pending. Do not claim that automated tests, visual appeal, or this review proves learning, retention, family preference or production readiness.

## Review scope

Inspect the supplied source, then assess:

1. Route switching correctness: the app must not retain any runtime hard-coded Beijing–Shanghai route, city or choice behavior when Jiangnan is active.
2. Engine correctness: sequence `hangzhou` → required discovery → `shaoxing` → required discovery → `wuzhen`; wrong/modified keys cannot advance; completion occurs at 22 correct characters.
3. Storage safety: v1/v2 compatibility, v3 route results, resume behavior, corrupt/future protection and clearing only named local keys.
4. Content and security: local assets only, fact review anchors, safe DOM rendering, no unsafe interpolation, external runtime resources or credential-bearing files.
5. Child-product quality: both new choices feel non-competitive and meaningful; the final Jiangnan work is recognizably a night-voyage memento; route selection is understandable on first view.
6. Responsive accessibility: 1280×800 and 360×800, touch target safety, no horizontal overflow, keyboard/pause/focus/reduced-motion behavior.

## Required deliverables

- A concise review report, grouped by P0 / P1 / P2 / suggestion, with exact file and line references and reproduction steps.
- A minimal unified diff only if a defect is demonstrably present. Do not invent files that are absent from the package.
- A checklist explicitly confirming or rejecting every item in the scope above.
- A list of tests you actually executed versus tests you only recommend.

## Mandatory local checks before asserting a pass

```sh
npm run check
npm test
npm run build
npm run evidence
```

For browser claims, run a direct local production static server and complete both routes at 1280×800 and 360×800. Verify real wrong-key behavior, correct-key city reveal, all required choices, final work/stamps/atlas, resume, console errors and horizontal overflow. A simulated or source-only test must be labeled as such.

## Do not do or claim

- Do not access a private repository, local filesystem, internal system, credentials, cookies or prior ChatGPT context outside this package.
- Do not commit, push, deploy, create a PR, add dependencies, alter a lockfile, change remote configuration, migrate a database or contact real users.
- Do not claim participant validation, production validation, security certification, accessibility certification, visual testing or external documentation verification without the corresponding evidence.

## Acceptance standard

Recommend acceptance only when both routes are independently playable, all required checks above pass, the Beijing–Shanghai route remains behaviorally equivalent, the Jiangnan route is 22 characters with its two ordered discoveries, and no P0/P1 issue exists. Gate A and Gate B must still be listed as unvalidated research risks even if the code passes.
