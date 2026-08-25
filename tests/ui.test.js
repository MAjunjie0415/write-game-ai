import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import {
  resetViewportAndFocus,
  moveRovingKey,
  syncRovingKey,
  nextDialogFocusIndex,
} from '../src/ui.js';
import * as ui from '../src/ui.js';

test('screen transition scrolls to top before focusing without scroll', () => {
  const calls = [];
  const viewport = {
    scrollTo(options) {
      calls.push(['scroll', options]);
    },
  };
  const target = {
    focus(options) {
      calls.push(['focus', options]);
    },
  };
  resetViewportAndFocus(viewport, target);
  assert.deepEqual(calls, [
    ['scroll', { top: 0, left: 0, behavior: 'auto' }],
    ['focus', { preventScroll: true }],
  ]);
});

test('screen transition has safe fallbacks for older Safari focus and scroll APIs', () => {
  const calls = [];
  const viewport = {
    scrollTo(first, second) {
      if (typeof first === 'object') throw new TypeError('legacy scrollTo');
      calls.push(['scroll', first, second]);
    },
  };
  let modernAttempt = true;
  const target = {
    focus(options) {
      if (modernAttempt && options) {
        modernAttempt = false;
        throw new TypeError('legacy focus');
      }
      calls.push(['focus']);
    },
  };
  assert.doesNotThrow(() => resetViewportAndFocus(viewport, target));
  assert.deepEqual(calls, [
    ['scroll', 0, 0],
    ['focus'],
    ['scroll', 0, 0],
  ]);
});

test('roving keyboard follows QWERTY geometry and keeps edge keys stable', () => {
  assert.equal(moveRovingKey('q', 'left'), 'q');
  assert.equal(moveRovingKey('q', 'right'), 'w');
  assert.equal(moveRovingKey('a', 'up'), 'q');
  assert.equal(moveRovingKey('g', 'up'), 't');
  assert.equal(moveRovingKey('g', 'down'), 'v');
  assert.equal(moveRovingKey('m', 'up'), 'k');
  assert.equal(moveRovingKey('m', 'down'), 'm');
  assert.equal(moveRovingKey('x', 'unknown'), 'x');
});

test('roving key follows the target only until the child moves it', () => {
  assert.equal(syncRovingKey('f', 't', false), 't');
  assert.equal(syncRovingKey('f', 't', true), 'f');
  assert.equal(syncRovingKey('', 't', true), 't');
});

test('dialog focus traversal wraps in both directions', () => {
  assert.equal(nextDialogFocusIndex(0, 2, true), 1);
  assert.equal(nextDialogFocusIndex(1, 2, false), 0);
  assert.equal(nextDialogFocusIndex(0, 3, false), 1);
  assert.equal(nextDialogFocusIndex(2, 3, true), 1);
  assert.equal(nextDialogFocusIndex(0, 0, false), -1);
});

test('a resumable journey still offers a way to choose another route', () => {
  assert.equal(typeof ui.welcomeActions, 'function');
  assert.deepEqual(ui.welcomeActions(true, 'guided'), {
    startLabel: '继续上次旅程',
    showRouteChange: true,
    showGuideChange: true,
  });
  assert.deepEqual(ui.welcomeActions(false, null), {
    startLabel: '选择车票',
    showRouteChange: false,
    showGuideChange: false,
  });
});

test('Goal 1 uses independent calibration, choice and break pages plus one real dialog root', async () => {
  const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');
  assert.match(html, /id="appShell"/);
  assert.match(html, /id="dialogRoot"/);
  assert.match(html, /data-screen="calibration"/);
  assert.match(html, /data-screen="choice"/);
  assert.match(html, /data-screen="break"/);
  assert.match(html, /data-guide-mode="guided"/);
  assert.match(html, /data-guide-mode="independent"/);
  assert.match(html, /data-screen="routes"/);
  assert.match(html, /id="routeTickets"/);
  assert.match(html, /id="choiceOptions"/);
  assert.match(html, /id="stopHereButton"/);
  assert.equal((html.match(/role="dialog"/g) ?? []).length, 1);
  assert.ok(html.indexOf('id="dialogRoot"') > html.indexOf('</div><!-- appShell -->'));
});

test('app is wired to the Journey engine, protected v2 storage and accessible target keys', async () => {
  const app = await readFile(new URL('../src/app.js', import.meta.url), 'utf8');
  for (const name of [
    'getJourney',
    'suspendGame',
    'selectChoice',
    'markBreakPromptShown',
    'leaveBreak',
    'createGameSnapshot',
    'loadState',
    'saveState',
  ]) {
    assert.match(app, new RegExp(`\\b${name}\\b`));
  }
  assert.match(app, /setAttribute\(['"]aria-current['"]/);
  assert.doesNotMatch(app, /key\.setAttribute\(['"]aria-pressed['"]/);
});

test('mobile ticket decoration stays within its containing width', async () => {
  const css = await readFile(new URL('../styles.css', import.meta.url), 'utf8');
  assert.doesNotMatch(css, /\.ticket-wrap::before\s*\{[^}]*inset:\s*-50px\s+-20px/s);
  assert.match(css, /\.ticket-wrap::before\s*\{[^}]*inset:\s*-50px\s+0/s);
});

test('programmatically focused headings do not receive interactive focus rings', async () => {
  const css = await readFile(new URL('../styles.css', import.meta.url), 'utf8');
  assert.match(css, /\[tabindex="-1"\]:focus\s*\{\s*outline:\s*none;\s*\}/);
  assert.match(css, /button:focus-visible,\s*a:focus-visible/);
});

test('game markup exposes the visual train progress and responsive scene stage', async () => {
  const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');
  assert.match(html, /id="journeyTrain"/);
  assert.match(html, /id="journeyProgressStatus"/);
  assert.match(html, /id="sceneViewport"/);
  assert.match(html, /id="keyboard"/);
});

test('mobile layout protects touch targets and reduced motion keeps progress without animation', async () => {
  const css = await readFile(new URL('../styles.css', import.meta.url), 'utf8');
  assert.match(css, /@media\s*\(max-width:\s*760px\)/);
  assert.match(css, /\.key\s*\{[^}]*min-height:\s*44px/s);
  assert.match(css, /--journey-progress/);
  const reducedMotionBlock = css.slice(css.lastIndexOf('@media (prefers-reduced-motion: reduce)'));
  assert.match(reducedMotionBlock, /\.journey-train,[^}]*transition:\s*none\s*!important/s);
  assert.doesNotMatch(reducedMotionBlock, /\.journey-train,[^}]*transform:\s*none\s*!important/s);
  assert.match(reducedMotionBlock, /\.speed-lines,[^}]*transform:\s*none\s*!important/s);
});

test('final mobile arrival flag stays compact inside the storybook window', async () => {
  const css = await readFile(new URL('../styles.css', import.meta.url), 'utf8');
  const finalMobileBlock = css.slice(css.lastIndexOf('@media (max-width: 760px)'));
  assert.match(finalMobileBlock, /\.arrival-flag\s*\{[^}]*top:\s*13px;[^}]*bottom:\s*auto;[^}]*white-space:\s*nowrap;[^}]*line-height:\s*1\.2;/s);
});

test('completion is child-work-first and keeps parent statistics collapsed by default', async () => {
  const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');
  const completeStart = html.indexOf('data-screen="complete"');
  const complete = html.slice(
    completeStart,
    html.indexOf('</main>', completeStart),
  );

  assert.match(html, /href="\.\/styles\/postcard-print\.css"/);
  assert.match(complete, /id="postcardWork"/);
  assert.match(complete, /id="postcardDiscovery"/);
  assert.match(complete, /id="printPostcardButton"/);
  assert.match(complete, /<details\s+id="parentDetails"(?![^>]*\sopen\b)/);
  assert.ok(complete.indexOf('id="postcardWork"') < complete.indexOf('id="parentDetails"'));
  assert.ok(complete.indexOf('id="stamps"') < complete.indexOf('id="parentDetails"'));
  assert.ok(complete.indexOf('id="atlas"') < complete.indexOf('id="parentDetails"'));
  assert.ok(complete.indexOf('class="result-strip"') > complete.indexOf('id="parentDetails"'));
});

test('completion app uses pure postcard data, a safe renderer and explicit parent print action', async () => {
  const app = await readFile(new URL('../src/app.js', import.meta.url), 'utf8');
  assert.match(app, /\bcreatePostcard\b/);
  assert.match(app, /\brenderPostcard\b/);
  assert.match(app, /printPostcardButton/);
  assert.match(app, /window\.print\(\)/);
  assert.doesNotMatch(app, /beforeprint[\s\S]*window\.print|setTimeout\([^)]*window\.print/s);
});

test('runtime content renderers never insert validated text through HTML strings', async () => {
  const app = await readFile(new URL('../src/app.js', import.meta.url), 'utf8');
  const scenes = await readFile(
    new URL('../src/city-scenes.js', import.meta.url),
    'utf8',
  );
  assert.doesNotMatch(app, /\.innerHTML\b|insertAdjacentHTML|document\.write/);
  assert.match(scenes, /\bcreateCityScene\b/);
  assert.match(scenes, /textContent/);
  assert.doesNotMatch(scenes, /return\s+`[^`]*</s);
});
