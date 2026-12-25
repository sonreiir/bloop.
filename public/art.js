const controls = {
  full: 'arrows-maximize',
  tv: 'device-desktop',
  phone: 'device-mobile',
  next: 'arrow-right',
  prev: 'arrow-left',
  close: 'x',
  leave: 'logout',
  play: 'player-play',
  people: 'users',
  up: 'chevrons-up',
}

export function icon(name, label = '') {
  const accessibility = label ? `role="img" aria-label="${label}"` : 'aria-hidden="true"'
  return `<svg class="icon" ${accessibility} viewBox="0 0 24 24" fill="none" stroke="currentColor"
    stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
    <use href="/icons.svg#${controls[name] || name}"/></svg>`
}

const games = {
  bowling: 'bowling',
  slalom: 'ski-jumping',
  archery: 'target-arrow',
  quiz: 'brain',
  draw: 'pencil',
  react: 'bolt',
  who: 'user-question',
  word: 'abc',
  guess: 'ruler-2',
  joke: 'message-circle',
  memory: 'cards',
  tap: 'hand-click',
  bool: 'circle-check',
  emoji: 'movie',
  time: 'stopwatch',
}
export const picture = (id) => icon(games[id])

export const shapes = [
  icon('circle', 'Kreis'),
  icon('triangle', 'Dreieck'),
  icon('star', 'Stern'),
  icon('square-rotated', 'Raute'),
]

const clues = {
  ship: 'Schiff',
  iceberg: 'Eisberg',
  'heart-broken': 'Gebrochenes Herz',
  paw: 'Pfote',
  crown: 'Krone',
  sun: 'Sonne',
  cheese: 'Käse',
  'chef-hat': 'Kochmütze',
  soup: 'Suppe',
  'mood-kid': 'Kind',
  home: 'Haus',
  'christmas-tree': 'Weihnachtsbaum',
  mask: 'Maske',
  bone: 'Knochen',
  trees: 'Bäume',
  car: 'Auto',
  fish: 'Fisch',
  search: 'Lupe',
  ripple: 'Wellen',
  ghost: 'Geist',
  ban: 'Verbotsschild',
  karate: 'Kampfsport',
  'yin-yang': 'Yin und Yang',
  spider: 'Spinne',
  man: 'Mann',
  'building-skyscraper': 'Wolkenkratzer',
  bolt: 'Blitz',
  clock: 'Uhr',
  balloon: 'Ballon',
  old: 'Alter Mensch',
  alien: 'Außerirdischer',
  bike: 'Fahrrad',
  moon: 'Mond',
}
export function filmClues(names) {
  if (!Array.isArray(names)) return 'Bitte den Server für die neuen Filmrätsel neu starten.'
  return `<span class="clues">${names.map((name) => icon(name, clues[name])).join('')}</span>`
}
