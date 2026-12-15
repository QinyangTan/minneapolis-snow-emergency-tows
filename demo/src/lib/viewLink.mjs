// Shared by the two builds. Only known view fields can cross between sites.
const home = 'https://qinyangtan.github.io/minneapolis-snow-emergency-tows/';
const defaults = {
  event: 'all', day: 0, neighborhood: 'all', brushMin: 0, brushMax: 100,
  measure: 'street', attribute: 'renters'
};

export function dashboardName(name) {
  return name === 'Victory1' ? 'Victory 1' : name;
}

export function readView(search, events, neighborhoods) {
  const query = new URLSearchParams(search);
  const view = { ...defaults };
  const event = dashboardName(query.get('event'));
  if (event !== 'Omega' && events.includes(event)) view.event = event;
  const area = query.get('neighborhood');
  if (neighborhoods.includes(area)) view.neighborhood = area;
  const day = query.get('day');
  if (['1', '2', '3'].includes(day)) view.day = Number(day);
  for (const [key, options] of [
    ['measure', ['street', 'count', 'area', 'residents']],
    ['attribute', ['renters', 'poverty', 'noVehicle']]
  ]) {
    const value = query.get(key);
    if (options.includes(value)) view[key] = value;
  }
  const min = query.get('brushMin') ?? '0';
  const max = query.get('brushMax') ?? '100';
  const valid = value => /^(100|[1-9]?[05])$/.test(value);
  if (valid(min) && valid(max) && Number(min) <= Number(max)) {
    view.brushMin = Number(min);
    view.brushMax = Number(max);
  }
  return view;
}

export function viewLink(destination, view) {
  const url = new URL(destination === '3d' ? '3d/' : '#focus-dashboard', home);
  for (const key of Object.keys(defaults)) {
    if (view[key] != null && view[key] !== defaults[key]) url.searchParams.set(key, view[key]);
  }
  return url.href;
}
