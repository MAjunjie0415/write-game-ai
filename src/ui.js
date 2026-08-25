const KEYBOARD_ROWS = Object.freeze([
  Object.freeze({ keys: 'qwertyuiop', offset: 0 }),
  Object.freeze({ keys: 'asdfghjkl', offset: 0.5 }),
  Object.freeze({ keys: 'zxcvbnm', offset: 1.5 }),
]);

export function resetViewportAndFocus(viewport, target) {
  scrollToTop(viewport);
  if (!target) return;
  try {
    target.focus({ preventScroll: true });
  } catch {
    target.focus();
    scrollToTop(viewport);
  }
}

export function moveRovingKey(currentKey, direction) {
  const current = findKey(currentKey);
  if (!current) return currentKey;

  if (direction === 'left' || direction === 'right') {
    const delta = direction === 'left' ? -1 : 1;
    const nextIndex = current.keyIndex + delta;
    return current.row.keys[nextIndex] ?? current.key;
  }

  if (direction !== 'up' && direction !== 'down') return current.key;
  const nextRowIndex = current.rowIndex + (direction === 'up' ? -1 : 1);
  const nextRow = KEYBOARD_ROWS[nextRowIndex];
  if (!nextRow) return current.key;

  const position = current.row.offset + current.keyIndex;
  let nearestKey = nextRow.keys[0];
  let nearestDistance = Number.POSITIVE_INFINITY;
  for (let index = 0; index < nextRow.keys.length; index += 1) {
    const distance = Math.abs(nextRow.offset + index - position);
    if (distance < nearestDistance) {
      nearestDistance = distance;
      nearestKey = nextRow.keys[index];
    }
  }
  return nearestKey;
}

export function syncRovingKey(rovingKey, targetKey, userMoved) {
  if (!rovingKey) return targetKey;
  return userMoved ? rovingKey : targetKey;
}

export function nextDialogFocusIndex(currentIndex, count, reverse) {
  if (count <= 0) return -1;
  const delta = reverse ? -1 : 1;
  return (currentIndex + delta + count) % count;
}

export function welcomeActions(hasJourney, guideMode) {
  return {
    startLabel: hasJourney ? '继续上次旅程' : '选择车票',
    showRouteChange: hasJourney,
    showGuideChange: guideMode !== null,
  };
}

function findKey(value) {
  if (typeof value !== 'string') return null;
  const key = value.toLowerCase();
  for (let rowIndex = 0; rowIndex < KEYBOARD_ROWS.length; rowIndex += 1) {
    const row = KEYBOARD_ROWS[rowIndex];
    const keyIndex = row.keys.indexOf(key);
    if (keyIndex !== -1) return { key, row, rowIndex, keyIndex };
  }
  return null;
}

function scrollToTop(viewport) {
  try {
    viewport.scrollTo({ top: 0, left: 0, behavior: 'auto' });
  } catch {
    viewport.scrollTo(0, 0);
  }
}
