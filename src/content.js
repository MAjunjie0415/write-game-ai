import { CITIES } from './data/cities.js';
import { ROUTES } from './data/routes.js';

const ID_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const INPUT_PATTERN = /^[a-z]*$/;
const ASSET_PATTERN = /^\.\/assets\/scenes\/(desktop|mobile)\/[a-z0-9-]+\.webp$/;
const VISUAL_TOKEN_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const COLOR_PATTERN = /^#[0-9a-f]{6}$/i;
const POSITION_PATTERN = /^(\d{1,3})% (\d{1,3})%$/;
const CONTROL_CHARACTER_PATTERN = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/;
const UNSAFE_MARKUP_PATTERN = /<\/?[a-z!]|\bon[a-z]+\s*=|javascript:/i;

export class ContentValidationError extends Error {
  constructor(issues) {
    super(`Content validation failed with ${issues.length} issue${issues.length === 1 ? '' : 's'}.`);
    this.name = 'ContentValidationError';
    this.issues = deepFreeze(issues.map(issue => ({ ...issue })));
  }
}

export function validateContent(catalog) {
  const normalized = cloneValue(catalog);
  const issues = [];
  const addIssue = (path, code, message) => issues.push({ path, code, message });

  if (!isRecord(normalized)) {
    throw new ContentValidationError([
      { path: '', code: 'invalid-catalog', message: 'Catalog must be an object.' },
    ]);
  }

  if (normalized.schemaVersion !== 1) {
    addIssue('schemaVersion', 'unsupported-schema', 'Catalog schemaVersion must be 1.');
  }
  if (!Array.isArray(normalized.cities)) {
    addIssue('cities', 'invalid-cities', 'Catalog cities must be an array.');
  }
  if (!Array.isArray(normalized.routes)) {
    addIssue('routes', 'invalid-routes', 'Catalog routes must be an array.');
  }

  const cities = Array.isArray(normalized.cities) ? normalized.cities : [];
  const routes = Array.isArray(normalized.routes) ? normalized.routes : [];
  const cityById = new Map();
  const cityIds = new Set();

  cities.forEach((city, index) => {
    const path = `cities[${index}]`;
    if (!isRecord(city)) {
      addIssue(path, 'invalid-city', 'City must be an object.');
      return;
    }

    validateId(city.id, `${path}.id`, 'city', cityIds, addIssue);
    if (typeof city.id === 'string' && !cityById.has(city.id)) cityById.set(city.id, city);
    validateText(city.name, `${path}.name`, addIssue);
    validateInput(city.displayPinyin, `${path}.displayPinyin`, true, addIssue);
    validateInput(city.inputTarget, `${path}.inputTarget`, true, addIssue);

    if (!isRecord(city.fact)) {
      addIssue(`${path}.fact`, 'invalid-fact', 'City fact must be an object.');
    } else {
      validateText(city.fact.text, `${path}.fact.text`, addIssue);
      if (city.fact.reviewStatus !== 'approved') {
        addIssue(
          `${path}.fact.reviewStatus`,
          'unapproved-fact',
          'City fact must have approved review status.',
        );
      }
      const isLocalFactRecord = /^docs\/content\/[a-z0-9]+(?:-[a-z0-9]+)*\.md#[a-z0-9]+(?:-[a-z0-9]+)*$/.test(city.fact.reviewRecordId ?? '');
      if (!isLocalFactRecord || !city.fact.reviewRecordId.endsWith(`#${city.id}`)) {
        addIssue(
          `${path}.fact.reviewRecordId`,
          'invalid-review-record',
          `City fact reviewRecordId must be a local approved anchor ending in #${city.id}.`,
        );
      }
    }

    validateScene(city.scene, `${path}.scene`, addIssue);
    if (!isRecord(city.postcard)) {
      addIssue(`${path}.postcard`, 'invalid-postcard', 'City postcard must be an object.');
    } else {
      validateText(city.postcard.arrivalLine, `${path}.postcard.arrivalLine`, addIssue);
    }
  });

  const routeIds = new Set();
  routes.forEach((route, index) => {
    const path = `routes[${index}]`;
    if (!isRecord(route)) {
      addIssue(path, 'invalid-route', 'Route must be an object.');
      return;
    }

    validateId(route.id, `${path}.id`, 'route', routeIds, addIssue);
    if (!Number.isInteger(route.revision) || route.revision < 1) {
      addIssue(`${path}.revision`, 'invalid-revision', 'Route revision must be a positive integer.');
    }
    validateText(route.title, `${path}.title`, addIssue);
    validateText(route.postcardTemplateId, `${path}.postcardTemplateId`, addIssue);

    if (!cityById.has(route.startCityId)) {
      addIssue(`${path}.startCityId`, 'unknown-city', `Unknown city: ${route.startCityId}.`);
    }

    const stopIds = Array.isArray(route.stopIds) ? route.stopIds : [];
    if (!Array.isArray(route.stopIds) || route.stopIds.length === 0) {
      addIssue(`${path}.stopIds`, 'invalid-stops', 'Route stopIds must be a non-empty array.');
    }
    const seenStops = new Set();
    stopIds.forEach((cityId, stopIndex) => {
      const stopPath = `${path}.stopIds[${stopIndex}]`;
      if (seenStops.has(cityId)) {
        addIssue(stopPath, 'duplicate-stop', `Route repeats city: ${cityId}.`);
      }
      seenStops.add(cityId);
      const city = cityById.get(cityId);
      if (!city) {
        addIssue(stopPath, 'unknown-city', `Unknown city: ${cityId}.`);
      } else if (typeof city.inputTarget !== 'string' || city.inputTarget.length === 0) {
        addIssue(stopPath, 'empty-stop-input', `Target city ${cityId} must have inputTarget.`);
      }
    });

    validateMoments(route.moments, stopIds, `${path}.moments`, addIssue);

    if (route.id === 'beijing-shanghai') {
      const expectedStops = ['tianjin', 'jinan', 'nanjing', 'suzhou', 'shanghai'];
      if (!sameArray(stopIds, expectedStops)) {
        addIssue(`${path}.stopIds`, 'invalid-flagship-route', 'Flagship city order must remain fixed.');
      }
      const totalCharacters = stopIds.reduce(
        (total, cityId) => total + (cityById.get(cityId)?.inputTarget?.length ?? 0),
        0,
      );
      if (totalCharacters !== 33) {
        addIssue(
          `${path}.stopIds`,
          'invalid-character-total',
          'Flagship route must contain exactly 33 target characters.',
        );
      }

      const moments = Array.isArray(route.moments) ? route.moments : [];
      const choices = moments.filter(moment =>
        isRecord(moment) && moment.type === 'choice');
      if (choices.length !== 1 || choices[0].afterCityId !== 'tianjin') {
        addIssue(
          `${path}.moments`,
          'missing-flagship-choice',
          'Flagship route must contain exactly one choice after Tianjin.',
        );
      }
      const breaks = moments.filter(moment =>
        isRecord(moment) && moment.type === 'break');
      if (breaks.length !== 1 || breaks[0].afterCityId !== 'nanjing') {
        addIssue(
          `${path}.moments`,
          'invalid-flagship-break-count',
          'Flagship route must contain exactly one break after Nanjing.',
        );
      }
    }
  });

  if (issues.length > 0) throw new ContentValidationError(issues);
  return deepFreeze(normalized);
}

export function getJourney(validatedCatalog, routeId) {
  const route = validatedCatalog?.routes?.find(candidate => candidate.id === routeId);
  if (!route) throw new Error(`Unknown journey: ${routeId}`);
  const cityById = new Map(validatedCatalog.cities.map(city => [city.id, city]));
  const startCity = cityById.get(route.startCityId);
  const stops = route.stopIds.map(cityId => cityById.get(cityId));
  const totalCharacters = stops.reduce((total, city) => total + city.inputTarget.length, 0);
  return deepFreeze({
    ...route,
    route,
    startCity,
    stops,
    totalCharacters,
  });
}

function validateScene(scene, path, addIssue) {
  if (!isRecord(scene)) {
    addIssue(path, 'invalid-scene', 'City scene must be an object.');
    return;
  }
  validateText(scene.landmarkLabel, `${path}.landmarkLabel`, addIssue);
  validateText(scene.ariaDescription, `${path}.ariaDescription`, addIssue);
  validateText(scene.arrivalLabel, `${path}.arrivalLabel`, addIssue);
  if (!COLOR_PATTERN.test(scene.fallbackColor ?? '')) {
    addIssue(`${path}.fallbackColor`, 'invalid-color', 'Scene fallbackColor must be a hex color.');
  }
  if (!COLOR_PATTERN.test(scene.accentColor ?? '')) {
    addIssue(`${path}.accentColor`, 'invalid-color', 'Scene accentColor must be a hex color.');
  }

  if (!isRecord(scene.assets)) {
    addIssue(`${path}.assets`, 'invalid-assets', 'Scene assets must be an object.');
  } else {
    for (const size of ['desktop', 'mobile']) {
      const assetPath = `${path}.assets.${size}`;
      if (!ASSET_PATTERN.test(scene.assets[size] ?? '')) {
        addIssue(
          assetPath,
          'invalid-asset-path',
          'Scene asset must be a local desktop or mobile WebP path.',
        );
      }
    }
  }

  if (!isRecord(scene.objectPosition)) {
    addIssue(`${path}.objectPosition`, 'invalid-object-position', 'Scene objectPosition is required.');
  } else {
    for (const size of ['desktop', 'mobile']) {
      if (!isValidPosition(scene.objectPosition[size])) {
        addIssue(
          `${path}.objectPosition.${size}`,
          'invalid-object-position',
          'Scene object position must contain two percentages from 0% to 100%.',
        );
      }
    }
  }
}

function validateMoments(moments, stopIds, path, addIssue) {
  if (!Array.isArray(moments)) {
    addIssue(path, 'invalid-moments', 'Route moments must be an array.');
    return;
  }
  const momentIds = new Set();
  moments.forEach((moment, index) => {
    const momentPath = `${path}[${index}]`;
    if (!isRecord(moment)) {
      addIssue(momentPath, 'invalid-moment', 'Moment must be an object.');
      return;
    }
    validateId(moment.id, `${momentPath}.id`, 'moment', momentIds, addIssue);
    if (!stopIds.includes(moment.afterCityId)) {
      addIssue(
        `${momentPath}.afterCityId`,
        'invalid-moment-stop',
        `Moment city is not part of the route: ${moment.afterCityId}.`,
      );
    }

    if (moment.type === 'choice') {
      validateText(moment.prompt, `${momentPath}.prompt`, addIssue);
      if (moment.required !== true) {
        addIssue(`${momentPath}.required`, 'optional-choice', 'Goal 1 choice must be required.');
      }
      const options = Array.isArray(moment.options) ? moment.options : [];
      if (options.length !== 2) {
        addIssue(
          `${momentPath}.options`,
          'invalid-choice-count',
          'Goal 1 choice must contain exactly two options.',
        );
      }
      const optionIds = new Set();
      options.forEach((option, optionIndex) => {
        const optionPath = `${momentPath}.options[${optionIndex}]`;
        if (!isRecord(option)) {
          addIssue(optionPath, 'invalid-option', 'Choice option must be an object.');
          return;
        }
        validateId(option.id, `${optionPath}.id`, 'option', optionIds, addIssue);
        validateText(option.label, `${optionPath}.label`, addIssue);
        validateText(option.postcardTitle, `${optionPath}.postcardTitle`, addIssue);
        validateText(option.postcardLine, `${optionPath}.postcardLine`, addIssue);
        if (!VISUAL_TOKEN_PATTERN.test(option.visualToken ?? '')) {
          addIssue(
            `${optionPath}.visualToken`,
            'invalid-visual-token',
            'visualToken must be a safe kebab-case token.',
          );
        }
      });
      return;
    }

    if (moment.type === 'break') {
      validateText(moment.title, `${momentPath}.title`, addIssue);
      validateText(moment.body, `${momentPath}.body`, addIssue);
      if (moment.optional !== true) {
        addIssue(
          `${momentPath}.optional`,
          'invalid-break-optionality',
          'Goal 1 break must be optional.',
        );
      }
      if (
        !Number.isInteger(moment.restPromptAfterMs)
        || moment.restPromptAfterMs < 15_000
        || moment.restPromptAfterMs > 30_000
      ) {
        addIssue(
          `${momentPath}.restPromptAfterMs`,
          'invalid-break-prompt-time',
          'Break prompt time must be between 15 and 30 seconds.',
        );
      }
      return;
    }

    addIssue(`${momentPath}.type`, 'unknown-moment-type', `Unknown moment type: ${moment.type}.`);
  });
}

function validateId(value, path, kind, seen, addIssue) {
  if (typeof value !== 'string' || !ID_PATTERN.test(value)) {
    addIssue(path, `invalid-${kind}-id`, `${kind} id must be lowercase kebab-case.`);
    return;
  }
  if (seen.has(value)) {
    addIssue(path, `duplicate-${kind}`, `Duplicate ${kind} id: ${value}.`);
  }
  seen.add(value);
}

function validateInput(value, path, allowEmpty, addIssue) {
  if (typeof value !== 'string' || !INPUT_PATTERN.test(value) || (!allowEmpty && value.length === 0)) {
    addIssue(path, 'invalid-input-target', 'Input target must contain only lowercase a-z.');
  }
}

function validateText(value, path, addIssue) {
  if (
    typeof value !== 'string'
    || value.trim().length === 0
    || CONTROL_CHARACTER_PATTERN.test(value)
    || UNSAFE_MARKUP_PATTERN.test(value)
  ) {
    addIssue(path, 'invalid-content-text', 'Content text must be non-empty plain text.');
  }
}

function isValidPosition(value) {
  if (typeof value !== 'string') return false;
  const match = POSITION_PATTERN.exec(value);
  if (!match) return false;
  return Number(match[1]) <= 100 && Number(match[2]) <= 100;
}

function isRecord(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function sameArray(left, right) {
  return left.length === right.length && left.every((value, index) => value === right[index]);
}

function cloneValue(value) {
  if (Array.isArray(value)) return value.map(cloneValue);
  if (isRecord(value)) {
    return Object.fromEntries(Object.entries(value).map(([key, child]) => [key, cloneValue(child)]));
  }
  return value;
}

function deepFreeze(value, seen = new WeakSet()) {
  if (value === null || typeof value !== 'object' || seen.has(value)) return value;
  seen.add(value);
  for (const child of Object.values(value)) deepFreeze(child, seen);
  return Object.freeze(value);
}

export const CONTENT = validateContent({
  schemaVersion: 1,
  cities: CITIES,
  routes: ROUTES,
});
