const ink = '#1c162b',
  paper = '#fffdf0',
  pink = '#ff7eae',
  gold = '#ffcf32'
const path = (d, c = 'none', w = 5) => `<path d="${d}" fill="${c}" stroke-width="${w}"/>`
const circle = (x, y, r, c = ink, w = 4) =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" stroke-width="${w}"/>`
const rect = (x, y, w, h, r, c) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}"/>`
const face = (x, y) =>
  `<g transform="translate(${x} ${y})">${path('M-16 -5v4M16 -5v4', 'none', 7) + path('M-7 3q7 11 14 0', 'none', 4)}</g>`
const star = (x, y, s, c = paper) =>
  `<g transform="translate(${x} ${y}) scale(${s})">${path('M0-19Q2-2 15 0Q2 3 0 19Q-2 3-15 0Q-3-3 0-19Z', c, 4)}</g>`
const text = (x, y, t, size, c) =>
  `<text x="${x}" y="${y}" stroke-width="7" paint-order="stroke" text-anchor="middle" fill="${c}" font-family="Display" font-size="${size}">${t}</text>`
const bolt =
  path('M99 6L34 73L78 78L60 128L147 54L100 53L131 7Z', gold, 6) +
  path('M106 14L52 65L86 67L77 61L116 14Z', paper, 0)
const skittle = `<g>${path('M-12 0Q-25-24-9-53Q-5-62-12-73Q-18-96 0-96T12-73Q5-62 9-53Q25-24 12 0Z',paper,4)}
  <path d="M-9-67H9M-9-57H9" stroke="#f43f2d" stroke-width="6"/></g>`
const art = {
  bowling: `<g transform="translate(121 111) rotate(37)">${skittle}</g>
    <g transform="translate(98 104) rotate(7)">${skittle}</g>` +
    circle(63, 83, 44, '#2b3052') +
    path('M29 79Q31 61 47 54', 'none', 6).replace('<path', '<path stroke="white"') +
    circle(64, 63, 6, paper, 0) + circle(81, 68, 6, paper, 0) + circle(65, 81, 7, paper, 0),
  slalom: path('M22 104Q50 84 78 85L138 94Q178 102 153 112Q94 124 22 104', paper) +
    path('M56 77Q35 58 47 21Q59 34 78 24Q109 16 127 26L145 9Q155 40 136 52L139 86Z', '#ff492c') +
    path('M41 49Q86 26 143 37L133 71Q102 84 94 67Q71 91 47 78Z', ink) +
    path('M52 54Q100 36 133 43L125 63Q107 72 92 59Q71 77 57 70Z', '#ffe15c', 2) +
    path('M81 46L67 69M98 43L88 58', 'none', 6).replace('<path','<path stroke="white"') +
    path('M68 85Q111 118 140 74Q135 117 97 118Q56 123 43 90Z', '#ff492c'),
  archery: circle(78, 76, 57, paper) + circle(78, 76, 45, '#ec442c', 0) +
    circle(78, 76, 33, paper, 0) + circle(78, 76, 21, '#ec442c', 0) +
    circle(78, 76, 9, gold, 0) + path('M78 76L152 19', 'none', 7) +
    path('M118 47L124 24 154 4 149 24 167 26 141 45Z', gold, 4) + path('M119 46L152 20','none',4),

  quiz:
    path(
      'M42 82C17 58 45 45 42 21Q59 26 60 43Q82 22 75 4Q109 11 114 40Q129 38 134 17Q162 67 129 97Z',
      '#ff5933',
    ) +
    path('M58 67Q64 53 89 26Q105 41 102 55L124 43L120 80Z', gold, 0) +
    path(
      'M46 69Q46 51 66 54Q73 35 94 46Q115 37 124 59Q143 60 139 80Q158 103 131 111Q124 131 101 119Q87 132 73 121Q50 132 43 112C20 110 21 80 37 79Q35 72 46 69Z',
      '#ff98be',
    ) +
    path(
      'M33 95Q37 109 52 104Q56 123 75 111Q88 124 99 108Q121 121 126 104Q140 102 140 90Q147 103 129 108Q122 128 100 116Q87 129 74 118Q51 129 46 109Q32 109 33 95',
      '#ef528b',
      0,
    ) +
    path(
      'M66 54q-4 9 2 13M94 46q7 6 3 14M124 59q-11 0-12 9M37 79q11-4 15 4M139 80q-10-4-12 3M73 121q-4-4-2-9M101 119q5-4 4-9',
      'none',
      4,
    ) +
    face(88, 88) +
    path('M49 73q0-9 9-10M76 56l6-3', paper, 4).replace('<path', '<path stroke="white"'),
  draw:
    path('M120 111Q178 102 144 87Q126 81 110 106T58 120', 'none', 6) +
    `<g transform="rotate(37 90 66)">${rect(67, 3, 46, 99, 10, pink) + path('M67 28h46v66L90 135 67 94Z', gold) + path('M99 37v54l-14 28 8 6 17-32V37Z', '#ff942b', 0) + path('M67 94l12-6 10 7 11-7 13 6-23 41Z', '#ffdab0') + path('M83 122h14l-7 12Z', ink) + rect(65, 23, 50, 14, 4, paper) + face(90, 64) + path('M76 44v28', 'none', 3).replace('<path', '<path stroke="white"')}</g>`,
  react:
    bolt +
    path('M81 87L126 60H111L90 81Z', '#ff9035', 0) +
    path('M64 60l9 1q4 21 17 2l6 1q6 20 18 2l8 1', ink, 4) +
    path('M80 79q8 5 15-2', 'none', 3),
  who:
    circle(89, 69, 55, '#702dba') +
    circle(86, 62, 54, paper) +
    circle(86, 62, 43, '#85e8ff') +
    path('M53 51Q60 33 77 30M112 103l15 15', 'none', 7).replace('<path', '<path stroke="white"') +
    path('M119 103l13-13 25 21q10 10-7 20q-6 3-14-6Z', '#ff875b') +
    text(85, 89, '?', 72, pink),
  word:
    path('M32 75Q42 124 85 121Q134 127 147 75Z', '#61d9c9') +
    path('M47 94Q89 121 138 88Q119 123 85 118T47 94', '#2eb3a4', 0) +
    rect(27, 66, 125, 16, 8, paper) +
    text(55, 60, 'A', 51, gold) +
    text(93, 49, 'B', 51, pink) +
    text(130, 61, 'C', 47, '#a997ff') +
    face(88, 100),
  guess:
    rect(34, 30, 112, 86, 8, gold) +
    path('M50 30v28m16-28v15m16-15v28m16-28v15m16-15v28m16-28v15') +
    face(91, 83),
  joke:
    path(
      'M50 16H131Q151 16 151 43V78Q151 97 128 97H86L48 122L53 97Q27 97 27 77V39Q27 16 50 16Z',
      paper,
    ) + text(90, 80, '?!', 66, gold),
  memory:
    rect(44, 11, 101, 110, 15, '#8664ff') +
    rect(32, 18, 98, 105, 14, paper) +
    circle(81, 70, 29, pink) +
    face(81, 70),
  tap:
    circle(90, 78, 53, ink) +
    circle(90, 70, 53, paper) +
    circle(90, 64, 43, '#ec3358') +
    circle(90, 58, 40, '#ff738c') +
    text(90, 73, 'GO', 42, paper),
  bool:
    circle(61, 56, 41, '#76edaa') +
    path('M41 54l15 16 24-31', 'none', 9) +
    circle(119, 82, 41, '#ff748e') +
    path('M104 67l30 30m0-30l-30 30', 'none', 9),
  emoji:
    rect(34, 47, 112, 72, 8, ink) +
    path('M32 47L26 27 133 5 137 25Z', paper) +
    path('M55 23l-9 19m38-26-10 20m40-26-10 20', 'none', 9) +
    circle(90, 80, 30, gold) +
    face(90, 79),
  time:
    rect(76, 4, 28, 25, 5, paper) +
    circle(90, 74, 53, '#ed7298') +
    circle(90, 74, 41, paper) +
    path('M90 45v29L69 86'),
}
export function picture(id) {
  return `<svg class="art" viewBox="0 0 180 140" aria-hidden="true" fill="none" stroke="${ink}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round">
 <path d="M21 39l-10-6m17-5-5-12m129 94 15 3m-21 7 11 9" stroke-width="4"/>
 <g transform="rotate(${id === 'draw' ? 0 : id === 'react' ? 7 : -9} 90 70)" style="filter:drop-shadow(1px 3px ${ink})">${art[id]}</g></svg>`
}
