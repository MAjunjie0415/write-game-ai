import { CONTENT } from './content.js';
import { CITIES, TOTAL_CHARACTERS } from './engine.js';

export const CITY_SCENES = Object.freeze(Object.fromEntries(
  CONTENT.cities.map(city => [city.name, Object.freeze({
    slug: city.id,
    landmark: city.scene.landmarkLabel,
    label: city.scene.ariaDescription,
    arrival: city.scene.arrivalLabel,
    fallback: city.scene.fallbackColor,
    accent: city.scene.accentColor,
    assets: city.scene.assets,
    position: city.scene.objectPosition,
  })]),
));

export function getSceneState(game, journey) {
  if (game?.schemaVersion === 1 && journey) {
    const stopIndex = Math.min(game.cursor.stopIndex, Math.max(0, journey.stops.length - 1));
    const city = journey.stops[stopIndex];
    const previousCity = stopIndex === 0
      ? journey.startCity
      : journey.stops[stopIndex - 1];
    const length = city?.inputTarget.length || 1;
    const charIndex = game.cursor.stopIndex >= journey.stops.length
      ? length
      : game.cursor.charIndex;
    return {
      city: city?.name ?? journey.startCity.name,
      previousCity: previousCity?.name ?? journey.startCity.name,
      progress: Math.min(1, charIndex / length),
      step: game.correct,
      arrived: game.feedbackType === 'celebrate',
    };
  }

  const city = CITIES[game.cityIndex];
  const length = city?.pinyin.length || 1;
  return {
    city: city?.name ?? '上海',
    previousCity: CITIES[Math.max(0, game.cityIndex - 1)].name,
    progress: Math.min(1, game.charIndex / length),
    step: game.correct,
    arrived: game.feedbackType === 'celebrate',
  };
}

export function getJourneyVisualState(game, journey) {
  const sceneState = getSceneState(game, journey);
  const totalCharacters = game?.schemaVersion === 1
    ? journey?.totalCharacters ?? 0
    : TOTAL_CHARACTERS;
  return {
    ...sceneState,
    cityProgress: sceneState.progress,
    journeyProgress: totalCharacters === 0
      ? 0
      : Math.min(1, Math.max(0, game.correct / totalCharacters)),
  };
}

function createPicture(document, sceneData, className, sizes) {
  const picture = document.createElement('picture');
  picture.className = className;
  picture.setAttribute('aria-hidden', 'true');
  const source = document.createElement('source');
  source.media = '(max-width: 760px)';
  source.srcset = sceneData.assets.mobile;
  const image = document.createElement('img');
  image.src = sceneData.assets.desktop;
  image.width = 1600;
  image.height = 700;
  image.alt = '';
  image.decoding = 'async';
  image.sizes = sizes;
  image.style.setProperty('--desktop-position', sceneData.position.desktop);
  image.style.setProperty('--mobile-position', sceneData.position.mobile);
  picture.append(source, image);
  return picture;
}

export function createCityScene(document, cityName, role = 'target') {
  if (!document?.createElement) throw new TypeError('A DOM document is required.');
  const sceneData = CITY_SCENES[cityName];
  if (!sceneData) throw new Error(`Unknown city scene: ${cityName}.`);
  const world = document.createElement('div');
  world.className = 'scene-world';
  world.dataset.city = cityName;
  world.dataset.role = role;
  world.style.setProperty('--scene-fallback', sceneData.fallback);
  world.style.setProperty('--scene-accent', sceneData.accent);
  world.append(createPicture(
    document,
    sceneData,
    'scene-picture',
    '(max-width: 760px) 100vw, 1180px',
  ));

  const caption = document.createElement('div');
  caption.className = 'scene-caption';
  const kicker = document.createElement('span');
  kicker.className = 'scene-kicker';
  kicker.textContent = '车窗里的中国';
  const arrival = document.createElement('strong');
  arrival.textContent = sceneData.arrival;
  const description = document.createElement('small');
  description.textContent = sceneData.label;
  caption.append(kicker, arrival, description);
  world.append(caption);
  return world;
}
