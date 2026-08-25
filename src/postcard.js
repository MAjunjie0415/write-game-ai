export function createPostcard(journey, citiesById, choices) {
  if (!journey || !(citiesById instanceof Map) || !choices || typeof choices !== 'object') {
    throw new TypeError('A validated journey, city map and choices are required.');
  }

  const requiredChoices = journey.moments?.filter(moment =>
    moment.type === 'choice' && moment.required === true) ?? [];
  if (requiredChoices.length === 0) {
    throw new Error('Missing required choice moment.');
  }
  const discoveries = requiredChoices.map(moment => {
    const selected = moment.options.find(candidate => candidate.id === choices[moment.id]);
    if (!selected) throw new Error(`Missing or unknown required choice: ${moment.id}.`);
    return {
      momentId: moment.id,
      optionId: selected.id,
      cityId: moment.afterCityId,
      title: selected.postcardTitle,
      line: selected.postcardLine,
      visualToken: selected.visualToken,
    };
  });
  const discovery = discoveries[0];

  const sceneCityIds = [journey.startCity.id, ...journey.stops.map(city => city.id)];
  for (const cityId of sceneCityIds) {
    if (!citiesById.has(cityId)) throw new Error(`Unknown postcard city: ${cityId}.`);
  }

  return {
    id: `${journey.id}@${journey.revision}:${Object.entries(choices).sort().map(([id, value]) => `${id}=${value}`).join(',')}`,
    templateId: journey.postcardTemplateId,
    title: discovery.title,
    routeLabel: `${journey.startCity.name} → ${journey.stops.at(-1).name}`,
    sceneCityIds,
    discoveryTitle: discovery.title,
    discoveryLine: discovery.line,
    discoveryCityId: discovery.cityId,
    discoveries,
    stampCityIds: journey.stops.map(city => city.id),
  };
}
