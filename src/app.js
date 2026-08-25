import {
  FINGER_MAP,
  calculateStats,
  createGame,
  createGameSnapshot,
  displayStop,
  currentTarget,
  handleKey,
  leaveBreak,
  markBreakPromptShown,
  overallProgress,
  restoreGameSnapshot,
  resumeGame,
  selectChoice,
  suspendGame,
} from './engine.js';
import { CONTENT, getJourney } from './content.js';
import { createPostcard } from './postcard.js';
import { renderPostcard } from './render/postcard.js';
import { clearAll, loadState, saveState } from './storage.js';
import {
  moveRovingKey,
  nextDialogFocusIndex,
  resetViewportAndFocus,
  syncRovingKey,
  welcomeActions,
} from './ui.js';
import {
  CITY_SCENES,
  createCityScene,
  getJourneyVisualState,
} from './city-scenes.js';

const CITIES_BY_ID = new Map(CONTENT.cities.map(city => [city.id, city]));
const KEYBOARD_ROWS = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'];
const $ = selector => document.querySelector(selector);
const screens = [...document.querySelectorAll('[data-screen]')];
const appShell = $('#appShell');
const pauseOverlay = $('#pauseOverlay');
let storage = null;
try {
  storage = globalThis.localStorage;
} catch {
  storage = null;
}

const loaded = loadState(storage, CONTENT);
let state = loaded.state;
let persistence = loaded.persistence;
let game = null;
let currentScreen = '';
let soundOn = false;
let renderedSceneKey = '';
let hintExpanded = false;
let rovingKey = '';
let rovingUserMoved = false;
let parentStartCardVisible = false;
let pendingSaveFrame = 0;
let breakPromptTimer = 0;
let pauseReturnFocus = null;
let activeJourney = getJourney(CONTENT, 'beijing-shanghai');

buildKeyboard();
renderWelcome();
showScreen('welcome');

function buildKeyboard() {
  const keyboard = $('#keyboard');
  for (const row of KEYBOARD_ROWS) {
    const rowElement = document.createElement('div');
    rowElement.className = 'key-row';
    for (const letter of row) {
      const button = document.createElement('button');
      button.className = 'key';
      button.type = 'button';
      button.dataset.key = letter;
      button.setAttribute('aria-label', `屏幕键 ${letter.toUpperCase()}`);
      button.textContent = letter.toUpperCase();
      rowElement.append(button);
    }
    keyboard.append(rowElement);
  }
}

function showScreen(name) {
  for (const screen of screens) screen.hidden = screen.dataset.screen !== name;
  document.body.dataset.view = name;
  if (currentScreen === name) return;
  currentScreen = name;
  const heading = $(`[data-screen="${name}"] h1, [data-screen="${name}"] h2`);
  requestAnimationFrame(() => resetViewportAndFocus(window, heading));
}

function renderWelcome(message = '') {
  const hasJourney = state.lastJourney !== null;
  const guideMode = state.preferences.guideMode;
  const actions = welcomeActions(hasJourney, guideMode);
  const startButton = $('#startButton');
  startButton.replaceChildren(document.createTextNode(`${actions.startLabel} `));
  const arrow = document.createElement('span');
  arrow.setAttribute('aria-hidden', 'true');
  arrow.textContent = '→';
  startButton.append(arrow);
  $('#chooseRouteButton').hidden = !actions.showRouteChange;
  $('#changeGuideButton').hidden = !actions.showGuideChange;
  $('#bestRecord').textContent = recordSummary(state.lastResult);
  $('#welcomeRecordMessage').textContent = message;
  renderPersistenceNotice();
}

function recordSummary(result) {
  if (!result) return '还没有旅行记录，等你来创造第一份。';
  if (result.kind === 'legacy-v1-best') {
    return '本机保存着一次以前的旅行记录。';
  }
  const journey = getJourney(CONTENT, result.journeyId);
  return `上次已完成${journey.title}，旅行纪念已保存在本机。`;
}

function renderPersistenceNotice() {
  const notice = $('#persistenceNotice');
  const cannotSave = persistence !== 'writable';
  notice.hidden = !cannotSave;
  notice.textContent = cannotSave ? '这次旅程不会保存。' : '';
}

function handleStart() {
  if (state.lastJourney) {
    restoreLastJourney();
    return;
  }
  openRouteSelection();
}

function openRouteSelection() {
  renderRouteTickets();
  showScreen('routes');
}

function selectRoute(routeId) {
  activeJourney = getJourney(CONTENT, routeId);
  const cities = [activeJourney.startCity, ...activeJourney.stops];
  $('#routeDetailEyebrow').textContent = `${activeJourney.title} · 旅行车票`;
  $('#routeDetailTitle').textContent = activeJourney.title;
  $('#routeDetailPromise').textContent = activeJourney.promise;
  $('#routeDetailQuestion').textContent = activeJourney.childQuestion;
  $('#routeDetailTime').textContent = `预计 ${activeJourney.estimatedMinutes.min}–${activeJourney.estimatedMinutes.max} 分钟，想停下来也可以。`;
  const stops = $('#routeDetailStops');
  stops.replaceChildren(...cities.map(city => {
    const item = document.createElement('span');
    item.textContent = city.name;
    return item;
  }));
  showScreen('route-detail');
}

function renderRouteTickets() {
  const root = $('#routeTickets');
  root.replaceChildren();
  for (const route of CONTENT.routes.filter(candidate => candidate.availability === 'playable')) {
    const ticket = document.createElement('button');
    ticket.className = 'route-ticket';
    ticket.type = 'button';
    ticket.dataset.routeId = route.id;
    ticket.style.setProperty('--ticket-tint', route.id === 'jiangnan-sampler' ? '#c9e5dc' : '#f7d8bd');
    const tag = document.createElement('span');
    tag.textContent = route.id === 'jiangnan-sampler' ? '江南样章' : '旗舰旅程';
    const title = document.createElement('strong');
    title.textContent = route.title;
    const promise = document.createElement('small');
    promise.textContent = route.promise;
    const line = document.createElement('span');
    line.className = 'ticket-route-mini';
    line.textContent = [getJourney(CONTENT, route.id).startCity, ...getJourney(CONTENT, route.id).stops].map(city => city.name).join(' → ');
    ticket.append(tag, title, promise, line);
    root.append(ticket);
  }
}

function startNewJourney(guideMode) {
  const now = performance.now();
  game = createGame(activeJourney, guideMode, now);
  state = {
    ...state,
    preferences: { guideMode },
  };
  renderedSceneKey = '';
  hintExpanded = false;
  rovingKey = currentTarget(game, activeJourney);
  rovingUserMoved = false;
  parentStartCardVisible = guideMode === 'guided';
  scheduleJourneySave();
  renderGameState();
}

function restoreLastJourney() {
  try {
    activeJourney = getJourney(CONTENT, state.lastJourney.journeyId);
    game = restoreGameSnapshot(state.lastJourney.snapshot, activeJourney);
  } catch {
    state = { ...state, lastJourney: null };
    renderWelcome('上次旅程无法恢复，已为你保留其他记录。');
    return;
  }
  renderedSceneKey = '';
  hintExpanded = false;
  rovingKey = currentTarget(game, activeJourney);
  rovingUserMoved = false;
  parentStartCardVisible = false;
  renderGameState();
  openPauseDialog('restore');
}

function renderGameState() {
  if (!game) return;
  if (game.phase === 'complete') {
    renderComplete();
    return;
  }
  if (game.phase === 'choice') {
    stopBreakPromptTimer();
    renderGame();
    renderChoice();
    showScreen('choice');
    return;
  }
  if (game.phase === 'break') {
    renderGame();
    renderBreak();
    showScreen('break');
    manageBreakPromptTimer();
    return;
  }
  stopBreakPromptTimer();
  renderGame();
  showScreen('game');
}

function renderGame() {
  const stop = displayStop(game, activeJourney);
  const target = currentTarget(game, activeJourney);
  const pinyinTarget = $('#pinyinTarget');
  pinyinTarget.replaceChildren();
  [...stop.inputTarget].forEach((letter, index) => {
    const letterState = index < game.cursor.charIndex
      ? 'done'
      : index === game.cursor.charIndex
        ? 'current'
        : 'future';
    const letterElement = document.createElement('span');
    letterElement.className = `letter ${letterState}`;
    if (letterState === 'current') letterElement.setAttribute('aria-current', 'true');
    letterElement.textContent = letter;
    pinyinTarget.append(letterElement);
  });
  $('#stationTitle').textContent = `下一站 · ${stop.name}`;
  $('#charProgress').textContent = `${game.cursor.charIndex} / ${stop.inputTarget.length} 个字母`;
  $('#overallText').textContent = `全程 ${game.correct} / ${activeJourney.totalCharacters}`;
  $('#feedback').textContent = game.feedback;
  $('#feedback').dataset.type = game.feedbackType;
  $('#nextKey').textContent = target.toUpperCase();
  $('#fingerName').textContent = FINGER_MAP[target] ?? '找到这个字母';
  const progress = overallProgress(game, activeJourney);
  $('#train').style.setProperty('--journey', `${progress * 100}%`);
  $('#railScene').style.setProperty('--journey-progress', progress);
  $('#journeyProgressStatus').textContent = `${activeJourney.title}进度 ${game.correct} / ${activeJourney.totalCharacters}`;
  $('#routeProgress').style.width = `${progress * 100}%`;
  $('#train').classList.toggle('step', game.feedbackType === 'correct' || game.feedbackType === 'celebrate');
  renderJourneyScene();
  renderRoute();
  renderGuideMode(target);
  renderKeyboard(target);
  renderDiscoveryToken();
}

function renderJourneyScene() {
  const sceneState = getJourneyVisualState(game, activeJourney);
  const key = `${sceneState.previousCity}-${sceneState.city}`;
  if (key !== renderedSceneKey) {
    $('#sceneViewport').replaceChildren(
      createCityScene(document, sceneState.city, 'sketch'),
      createCityScene(document, sceneState.city, 'target'),
    );
    renderedSceneKey = key;
  }
  const stage = $('#railScene');
  stage.dataset.city = sceneState.city;
  stage.dataset.arrived = String(sceneState.arrived);
  stage.style.setProperty('--scene-reveal', sceneState.progress);
  stage.style.setProperty('--scene-hidden', `${(1 - sceneState.progress) * 100}%`);
  stage.style.setProperty('--scene-opacity', 0.32 + sceneState.progress * 0.68);
  stage.style.setProperty('--scene-saturation', 0.55 + sceneState.progress * 0.45);
  stage.style.setProperty('--scene-shift', `${sceneState.step % 2 === 0 ? 0 : -10}px`);
  stage.style.setProperty('--scene-step', sceneState.step);
  const sceneData = CITY_SCENES[sceneState.city];
  const arrivalText = sceneState.arrived ? `${sceneState.previousCity}已到站。` : '';
  $('#sceneStatus').textContent = `${arrivalText}${sceneData.arrival}。${sceneData.label}。场景发现 ${Math.round(sceneState.progress * 100)}%。`;
  $('#arrivalFlag').textContent = sceneState.arrived
    ? `${sceneState.previousCity} 到站`
    : `正在前往 ${sceneState.city}`;
}

function renderRoute() {
  const cities = [activeJourney.startCity, ...activeJourney.stops];
  const routeStops = $('#routeStops');
  routeStops.replaceChildren();
  cities.forEach((city, index) => {
    const stopIndex = index - 1;
    const reached = index === 0 || stopIndex < game.cursor.stopIndex;
    const active = stopIndex === game.cursor.stopIndex;
    const item = document.createElement('li');
    item.classList.toggle('reached', reached);
    item.classList.toggle('active', active);
    const dot = document.createElement('span');
    dot.className = 'stop-dot';
    dot.setAttribute('aria-hidden', 'true');
    const name = document.createElement('span');
    name.textContent = city.name;
    item.append(dot, name);
    routeStops.append(item);
  });
}

function renderGuideMode(target) {
  const independent = game.guideMode === 'independent';
  const showHints = !independent || hintExpanded;
  $('#hintToggle').hidden = !independent;
  $('#hintToggle').setAttribute('aria-expanded', String(hintExpanded));
  $('#hintToggle').textContent = hintExpanded ? '收起提示' : '需要提示';
  $('#guideHint').hidden = !showHints;
  $('#parentStartCard').hidden = !parentStartCardVisible;
  $('#keyboardTitle').textContent = showHints ? '跟着亮起的键' : '在键盘上找到字母';
  $('#keyboard').dataset.hints = showHints ? 'shown' : 'hidden';
  if (!target) $('#guideHint').hidden = true;
}

function renderKeyboard(target) {
  rovingKey = syncRovingKey(rovingKey, target, rovingUserMoved);
  const showTarget = game.guideMode === 'guided' || hintExpanded;
  for (const key of document.querySelectorAll('.key')) {
    const isTarget = key.dataset.key === target;
    const isRoving = key.dataset.key === rovingKey;
    key.classList.toggle('target', isTarget && showTarget);
    key.tabIndex = isRoving ? 0 : -1;
    if (isTarget && showTarget) key.setAttribute('aria-current', 'true');
    else key.removeAttribute('aria-current');
  }
}

function renderDiscoveryToken() {
  const token = $('#discoveryToken');
  const moment = activeJourney.moments.find(candidate => candidate.type === 'choice'
    && Object.hasOwn(game.choices, candidate.id));
  const option = moment?.options.find(candidate => candidate.id === game.choices[moment.id]);
  if (!option) {
    token.hidden = true;
    token.removeAttribute('data-discovery-token');
    token.textContent = '';
    return;
  }
  token.setAttribute('data-discovery-token', option.visualToken);
  token.textContent = `${option.label}发现`;
  token.hidden = false;
}

function choiceOption(momentId, optionId) {
  const moment = activeJourney.moments.find(candidate => candidate.id === momentId);
  return moment?.options.find(option => option.id === optionId) ?? null;
}

function renderChoice() {
  const moment = activeJourney.moments.find(candidate => candidate.id === game.pendingMomentId);
  const city = CITIES_BY_ID.get(moment?.afterCityId);
  if (!moment || !city) return;
  $('#choiceEyebrow').textContent = `${city.name}到站 · 窗边发现`;
  $('#choiceTitle').textContent = moment.prompt;
  $('#choiceScene').replaceChildren(createCityScene(document, city.name, 'target'));
  const options = $('#choiceOptions');
  options.replaceChildren(...moment.options.map((option, index) => {
    const button = document.createElement('button');
    button.className = 'discovery-ticket';
    button.type = 'button';
    button.dataset.choiceId = option.id;
    const mark = document.createElement('span');
    mark.setAttribute('aria-hidden', 'true');
    mark.textContent = index === 0 ? '≈' : '◯';
    const label = document.createElement('strong');
    label.textContent = option.label;
    const detail = document.createElement('small');
    detail.textContent = '把这张发现票带上车';
    button.append(mark, label, detail);
    return button;
  }));
}

function renderBreak() {
  const moment = activeJourney.moments.find(candidate => candidate.id === game.pendingMomentId);
  const city = CITIES_BY_ID.get(moment?.afterCityId);
  if (!moment || !city) return;
  $('#breakEyebrow').textContent = `${city.name}到站 · 靠窗休息`;
  $('#breakTitle').textContent = moment.title;
  $('#breakScene').replaceChildren(createCityScene(document, city.name, 'target'));
  const promptShown = Boolean(game.breakClock?.promptShown);
  $('#breakPrompt').textContent = promptShown
    ? '休息好了，准备好就继续旅行。'
    : '不用数时间，准备好了就继续。';
  $('#continueBreakButton').textContent = promptShown ? '休息好了，继续旅行' : '继续旅行';
}

function manageBreakPromptTimer() {
  stopBreakPromptTimer();
  if (game?.phase !== 'break' || game.suspension !== null || game.breakClock?.promptShown) return;
  breakPromptTimer = window.setInterval(() => {
    const next = markBreakPromptShown(
      game,
      activeJourney,
      game.pendingMomentId,
      performance.now(),
    );
    if (applyGame(next)) renderGameState();
  }, 250);
}

function stopBreakPromptTimer() {
  if (!breakPromptTimer) return;
  clearInterval(breakPromptTimer);
  breakPromptTimer = 0;
}

function onInput(event) {
  if (!game || game.phase !== 'playing' || game.suspension !== null) return;
  const next = handleKey(game, event, activeJourney, performance.now());
  if (next === game) return;
  if (next.correct > game.correct) playTone(520, 0.055);
  else if (next.errors > game.errors) playTone(220, 0.07);
  const targetChanged = currentTarget(next, activeJourney) !== currentTarget(game, activeJourney);
  if (targetChanged && !rovingUserMoved) rovingKey = currentTarget(next, activeJourney);
  applyGame(next);
  renderGameState();
}

function applyGame(next, persistMode = 'schedule') {
  if (!game || next === game) return false;
  game = next;
  if (game.phase === 'complete') {
    commitCompletion();
  } else if (persistMode === 'immediate') {
    persistJourneyNow();
  } else {
    scheduleJourneySave();
  }
  return true;
}

function scheduleJourneySave() {
  if (!game || game.phase === 'complete' || pendingSaveFrame) return;
  pendingSaveFrame = requestAnimationFrame(() => {
    pendingSaveFrame = 0;
    persistJourneyNow();
  });
}

function persistJourneyNow() {
  if (!game || game.phase === 'complete') return;
  const snapshot = createGameSnapshot(game, performance.now());
  state = {
    ...state,
    preferences: { guideMode: game.guideMode },
    passport: {
      unlockedCityIds: mergeUnique(
        state.passport.unlockedCityIds,
        game.unlockedCityIds,
      ),
    },
    lastJourney: {
      journeyId: activeJourney.id,
      journeyRevision: activeJourney.revision,
      snapshot,
    },
  };
  writeState();
}

function commitCompletion() {
  if (pendingSaveFrame) {
    cancelAnimationFrame(pendingSaveFrame);
    pendingSaveFrame = 0;
  }
  const stats = calculateStats(game, performance.now());
  state = {
    ...state,
    preferences: { guideMode: game.guideMode },
    passport: {
      unlockedCityIds: mergeUnique(
        state.passport.unlockedCityIds,
        game.unlockedCityIds,
      ),
    },
    lastJourney: null,
    lastResult: {
      kind: 'journey',
      journeyId: activeJourney.id,
      journeyRevision: activeJourney.revision,
      correct: game.correct,
      errors: game.errors,
      elapsedMs: stats.elapsedMs,
      accuracy: stats.accuracy,
      cpm: stats.cpm,
      choices: { ...game.choices },
    },
  };
  state = {
    ...state,
    routeResults: { ...state.routeResults, [activeJourney.id]: state.lastResult },
  };
  writeState();
}

function writeState() {
  if (persistence !== 'writable') {
    renderPersistenceNotice();
    return;
  }
  const result = saveState(storage, state);
  if (!result.ok) {
    persistence = result.reason === 'future-version'
      ? 'read-only-future-version'
      : result.reason === 'corrupt-v2'
        ? 'read-only-corrupt-v2'
        : 'unavailable';
    renderPersistenceNotice();
  }
}

function mergeUnique(first, second) {
  return [...new Set([...first, ...second])];
}

function renderComplete() {
  stopBreakPromptTimer();
  const result = state.lastResult?.kind === 'journey'
    ? state.lastResult
    : { ...calculateStats(game, performance.now()), correct: game.correct, errors: game.errors };
  $('#finalTime').textContent = formatTime(result.elapsedMs);
  $('#finalCorrect').textContent = result.correct;
  $('#finalErrors').textContent = result.errors;
  $('#finalAccuracy').textContent = `${result.accuracy}%`;
  $('#finalSpeed').textContent = `${result.cpm} 字符/分钟`;
  const postcard = createPostcard(activeJourney, CITIES_BY_ID, result.choices ?? game.choices);
  const lastCity = activeJourney.stops.at(-1);
  $('#completeEyebrow').textContent = `${lastCity.name} · 顺利抵达`;
  $('#completeTitle').replaceChildren();
  $('#completeTitle').append(document.createTextNode(`抵达${lastCity.name}，`), document.createElement('br'));
  const emphasis = document.createElement('em');
  emphasis.textContent = '旅行作品完成了';
  $('#completeTitle').append(emphasis);
  $('#completeLead').textContent = `${activeJourney.title}的 ${activeJourney.totalCharacters} 个字母，变成了窗外的风景。`;
  $('#postcardDiscoveryLabel').textContent = '本次窗边发现';
  $('#atlasCount').textContent = `共 ${activeJourney.stops.length} 站`;
  $('#postcardDiscoveryTitle').textContent = postcard.discoveryTitle;
  $('#postcardDiscoveryLine').textContent = postcard.discoveryLine;
  renderPostcard($('#postcardWork'), postcard, CITIES_BY_ID);
  renderCompletionStamps();
  renderCompletionAtlas();
  $('#parentDetails').open = false;
  showScreen('complete');
}

function renderCompletionStamps() {
  const stamps = $('#stamps');
  stamps.replaceChildren();
  for (const city of activeJourney.stops) {
    const item = document.createElement('li');
    item.className = 'stamp';
    const name = document.createElement('strong');
    name.textContent = city.name;
    const status = document.createElement('span');
    status.textContent = '已到站';
    item.append(name, status);
    stamps.append(item);
  }
}

function renderCompletionAtlas() {
  const atlas = $('#atlas');
  atlas.replaceChildren();
  activeJourney.stops.forEach((city, index) => {
    const card = document.createElement('article');
    card.className = 'atlas-card';
    const scene = document.createElement('div');
    scene.className = 'atlas-scene';
    const picture = document.createElement('picture');
    picture.className = 'atlas-picture';
    const source = document.createElement('source');
    source.media = '(max-width: 760px)';
    source.srcset = city.scene.assets.mobile;
    const image = document.createElement('img');
    image.src = city.scene.assets.desktop;
    image.alt = city.scene.ariaDescription;
    image.loading = 'lazy';
    image.style.setProperty('--desktop-position', city.scene.objectPosition.desktop);
    image.style.setProperty('--mobile-position', city.scene.objectPosition.mobile);
    picture.append(source, image);
    scene.append(picture);

    const copy = document.createElement('div');
    copy.className = 'atlas-copy';
    const number = document.createElement('span');
    number.className = 'atlas-number';
    number.textContent = String(index + 1).padStart(2, '0');
    const title = document.createElement('h3');
    title.textContent = city.name;
    const fact = document.createElement('p');
    fact.textContent = city.fact.text;
    copy.append(number, title, fact);
    card.append(scene, copy);
    atlas.append(card);
  });
}

function formatTime(ms) {
  const seconds = Math.floor(ms / 1000);
  return `${Math.floor(seconds / 60)}分${String(seconds % 60).padStart(2, '0')}秒`;
}

function selectDiscovery(optionId) {
  if (!game || game.phase !== 'choice' || game.suspension !== null) return;
  const option = choiceOption(game.pendingMomentId, optionId);
  if (!option) return;
  const next = selectChoice(
    game,
    activeJourney,
    game.pendingMomentId,
    option.id,
    performance.now(),
  );
  if (!applyGame(next)) return;
  renderGameState();
}

function continueAfterBreak(reason) {
  if (!game || game.phase !== 'break' || game.suspension !== null) return;
  const next = leaveBreak(
    game,
    activeJourney,
    game.pendingMomentId,
    reason,
    performance.now(),
  );
  if (!applyGame(next)) return;
  renderGameState();
}

function openPauseDialog(reason = 'manual') {
  if (!game || game.phase === 'complete') return;
  if (game.suspension === null) {
    const next = suspendGame(game, reason, performance.now());
    const persistMode = reason === 'manual' ? 'schedule' : 'immediate';
    applyGame(next, persistMode);
  }
  if (reason === 'manual') pauseReturnFocus = $('#pauseButton');
  stopBreakPromptTimer();
  appShell.inert = true;
  appShell.setAttribute('aria-hidden', 'true');
  pauseOverlay.hidden = false;
  requestAnimationFrame(() => $('#resumeButton').focus());
}

function closePauseDialog({ returnFocus = true } = {}) {
  pauseOverlay.hidden = true;
  appShell.inert = false;
  appShell.removeAttribute('aria-hidden');
  const target = pauseReturnFocus;
  pauseReturnFocus = null;
  renderGameState();
  if (returnFocus && target) requestAnimationFrame(() => target.focus());
}

function resumeJourney() {
  if (!game || game.suspension === null) return;
  const next = resumeGame(game, performance.now());
  if (!applyGame(next)) return;
  closePauseDialog();
}

function stopHere() {
  if (!game || game.phase === 'complete') return;
  persistJourneyNow();
  pauseOverlay.hidden = true;
  appShell.inert = false;
  appShell.removeAttribute('aria-hidden');
  pauseReturnFocus = null;
  stopBreakPromptTimer();
  game = null;
  renderWelcome('旅程已停在这里，下次可以继续。');
  showScreen('welcome');
}

function trapDialogFocus(event) {
  if (pauseOverlay.hidden || event.key !== 'Tab') return false;
  const focusable = [...pauseOverlay.querySelectorAll('button:not([disabled])')]
    .filter(element => !element.hidden);
  if (focusable.length === 0) return false;
  event.preventDefault();
  const currentIndex = focusable.indexOf(document.activeElement);
  const nextIndex = currentIndex === -1
    ? event.shiftKey ? focusable.length - 1 : 0
    : nextDialogFocusIndex(currentIndex, focusable.length, event.shiftKey);
  focusable[nextIndex].focus();
  return true;
}

function handleKeyboardNavigation(event) {
  const keyButton = document.activeElement?.closest?.('.key');
  if (!keyButton || !$('#keyboard').contains(keyButton)) return false;
  const directionByKey = {
    ArrowLeft: 'left',
    ArrowRight: 'right',
    ArrowUp: 'up',
    ArrowDown: 'down',
  };
  const direction = directionByKey[event.key];
  if (direction) {
    event.preventDefault();
    rovingKey = moveRovingKey(keyButton.dataset.key, direction);
    rovingUserMoved = true;
    renderKeyboard(currentTarget(game, activeJourney));
    $(`.key[data-key="${rovingKey}"]`)?.focus();
    return true;
  }
  if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault();
    onInput({ key: keyButton.dataset.key });
    return true;
  }
  return false;
}

function clearSavedState(messageSelector) {
  const result = clearAll(storage);
  if (result.ok) {
    const reloaded = loadState(storage, CONTENT);
    state = reloaded.state;
    persistence = reloaded.persistence;
    game = null;
    renderWelcome('本机旅行记录已清除。');
    showScreen('welcome');
  } else {
    $(messageSelector).textContent = '记录没有完全清除，请检查浏览器存储设置。';
  }
}

function playTone(frequency, duration) {
  if (!soundOn) return;
  try {
    const context = new (window.AudioContext || window.webkitAudioContext)();
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(0.04, context.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, context.currentTime + duration);
    oscillator.connect(gain).connect(context.destination);
    oscillator.start();
    oscillator.stop(context.currentTime + duration);
    oscillator.addEventListener('ended', () => context.close(), { once: true });
  } catch {
    // Sound is optional and never blocks the journey.
  }
}

$('#startButton').addEventListener('click', handleStart);
$('#chooseRouteButton').addEventListener('click', openRouteSelection);
$('#routeTickets').addEventListener('click', event => {
  const button = event.target.closest('[data-route-id]');
  if (button) selectRoute(button.dataset.routeId);
});
$('#routeDetailStartButton').addEventListener('click', () => showScreen('calibration'));
$('#routeDetailBackButton').addEventListener('click', () => { renderRouteTickets(); showScreen('routes'); });
$('#changeGuideButton').addEventListener('click', () => showScreen('calibration'));
for (const button of document.querySelectorAll('[data-guide-mode]')) {
  button.addEventListener('click', () => startNewJourney(button.dataset.guideMode));
}
$('#choiceOptions').addEventListener('click', event => {
  const button = event.target.closest('[data-choice-id]');
  if (button) selectDiscovery(button.dataset.choiceId);
});
$('#continueBreakButton').addEventListener('click', () => continueAfterBreak('continue-button'));
$('#pauseButton').addEventListener('click', () => openPauseDialog('manual'));
$('#resumeButton').addEventListener('click', resumeJourney);
$('#stopHereButton').addEventListener('click', stopHere);
$('#hintToggle').addEventListener('click', () => {
  hintExpanded = !hintExpanded;
  renderGame();
});
$('#closeParentStartCard').addEventListener('click', () => {
  parentStartCardVisible = false;
  $('#parentStartCard').hidden = true;
  $('#pauseButton').focus();
});
$('#restartButton').addEventListener('click', () => {
  startNewJourney(state.preferences.guideMode ?? 'guided');
});
$('#printPostcardButton').addEventListener('click', () => window.print());
$('#homeButton').addEventListener('click', () => {
  game = null;
  renderWelcome();
  showScreen('welcome');
});
$('#clearButton').addEventListener('click', () => clearSavedState('#recordMessage'));
$('#welcomeClearButton').addEventListener('click', () => clearSavedState('#welcomeRecordMessage'));
$('#soundToggle').addEventListener('click', event => {
  soundOn = !soundOn;
  event.currentTarget.setAttribute('aria-pressed', String(soundOn));
  event.currentTarget.textContent = soundOn ? '声音：开' : '声音：关';
});
$('#keyboard').addEventListener('click', event => {
  const button = event.target.closest('[data-key]');
  if (!button) return;
  rovingKey = button.dataset.key;
  rovingUserMoved = true;
  onInput({ key: button.dataset.key });
});
window.addEventListener('keydown', event => {
  if (trapDialogFocus(event)) return;
  if (!pauseOverlay.hidden) {
    if (event.key === 'Escape') {
      event.preventDefault();
      resumeJourney();
    }
    return;
  }
  if (game?.phase === 'choice') {
    if (event.key === 'Escape') event.preventDefault();
    return;
  }
  if (game?.phase === 'break' && event.key === 'Escape') {
    event.preventDefault();
    continueAfterBreak('escape');
    return;
  }
  if (handleKeyboardNavigation(event)) return;
  onInput(event);
});
window.addEventListener('paste', event => event.preventDefault());
window.addEventListener('blur', () => {
  if (game && game.phase !== 'complete' && game.suspension === null) openPauseDialog('blur');
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    if (game && game.phase !== 'complete' && game.suspension === null) openPauseDialog('hidden');
  } else if (game?.suspension !== null && pauseOverlay.hidden) {
    openPauseDialog(game.suspension.reason);
  }
});
window.addEventListener('pagehide', () => {
  if (game && game.phase !== 'complete') persistJourneyNow();
});
