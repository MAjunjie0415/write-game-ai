function appendTextElement(document, parent, tagName, className, text) {
  const element = document.createElement(tagName);
  if (className) element.className = className;
  element.textContent = text;
  parent.append(element);
  return element;
}

function appendScene(document, parent, city, className) {
  const figure = document.createElement('figure');
  figure.className = className;
  figure.dataset.cityId = city.id;

  const picture = document.createElement('picture');
  const source = document.createElement('source');
  source.media = '(max-width: 760px)';
  source.srcset = city.scene.assets.mobile;
  const image = document.createElement('img');
  image.src = city.scene.assets.desktop;
  image.alt = city.scene.ariaDescription;
  image.loading = 'eager';
  image.decoding = 'async';
  image.style.setProperty('--desktop-position', city.scene.objectPosition.desktop);
  image.style.setProperty('--mobile-position', city.scene.objectPosition.mobile);
  picture.append(source, image);

  const caption = document.createElement('figcaption');
  caption.textContent = city.name;
  figure.append(picture, caption);
  parent.append(figure);
}

export function renderPostcard(root, postcard, citiesById) {
  if (!root?.ownerDocument || !postcard || !(citiesById instanceof Map)) {
    throw new TypeError('A DOM root, postcard and city map are required.');
  }
  const document = root.ownerDocument;
  const city = cityId => {
    const value = citiesById.get(cityId);
    if (!value) throw new Error(`Unknown postcard city: ${cityId}.`);
    return value;
  };

  root.replaceChildren();
  root.dataset.postcardId = postcard.id;
  root.setAttribute('aria-label', `${postcard.title}，${postcard.routeLabel}旅行明信片`);

  const heading = document.createElement('header');
  heading.className = 'postcard-heading';
  appendTextElement(document, heading, 'p', 'postcard-kicker', '我的旅行作品');
  appendTextElement(document, heading, 'h2', 'postcard-title', postcard.title);
  appendTextElement(document, heading, 'p', 'postcard-route', postcard.routeLabel);

  const feature = document.createElement('div');
  feature.className = 'postcard-feature';
  appendScene(document, feature, city(postcard.sceneCityIds[0]), 'postcard-scene postcard-scene-start');
  appendScene(document, feature, city(postcard.discoveryCityId), 'postcard-scene postcard-scene-discovery');
  appendScene(
    document,
    feature,
    city(postcard.sceneCityIds.at(-1)),
    'postcard-scene postcard-scene-finish',
  );

  const discoveries = document.createElement('section');
  discoveries.className = 'postcard-discovery-copy';
  appendTextElement(document, discoveries, 'span', 'postcard-discovery-mark', '窗边发现');
  const memories = postcard.discoveries ?? [{
    title: postcard.discoveryTitle,
    line: postcard.discoveryLine,
  }];
  for (const memory of memories) {
    const item = document.createElement('article');
    item.className = 'postcard-discovery-item';
    appendTextElement(document, item, 'h3', '', memory.title);
    appendTextElement(document, item, 'p', '', memory.line);
    discoveries.append(item);
  }

  const route = document.createElement('ol');
  route.className = 'postcard-route-cities';
  route.setAttribute('aria-label', '旅行路线');
  for (const cityId of postcard.sceneCityIds) {
    appendTextElement(document, route, 'li', '', city(cityId).name);
  }

  const stamps = document.createElement('ul');
  stamps.className = 'postcard-stamps';
  stamps.setAttribute('aria-label', '到站印章');
  for (const cityId of postcard.stampCityIds) {
    const item = appendTextElement(document, stamps, 'li', '', city(cityId).name);
    appendTextElement(document, item, 'span', '', '已到站');
  }

  root.append(heading, feature, discoveries, route, stamps);
}
