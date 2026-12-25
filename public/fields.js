import { pins, bowlingPose, pinPose, ease, resetTime } from './bowling.js'
import { gateAt, gateRadius, sight, arrowAt } from './sports.js'

const ink = '#182033', snow = '#fffdf5', red = '#ff482e', lemon = '#ffdc54'
const tau = Math.PI * 2

// Canvas rendering keeps all three games playable while WebGL loads or is unavailable.
// The shared overlay uses the same 480 × 360 sight coordinates on both renderers.
function paint(c, fill, stroke, width = 2) {
  if (fill) {
    c.fillStyle = fill
    c.fill()
  }
  if (stroke) {
    c.strokeStyle = stroke
    c.lineWidth = width
    c.stroke()
  }
}
function oval(c, x, y, rx, ry, fill, stroke, width) {
  c.beginPath()
  c.ellipse(x, y, rx, ry, 0, 0, tau)
  paint(c, fill, stroke, width)
}
function path(c, points, fill, stroke, width) {
  c.beginPath()
  for (let i = 0; i < points.length; i += 2) c.lineTo(points[i], points[i + 1])
  if (fill) c.closePath()
  paint(c, fill, stroke, width)
}
const line = (c, points, color, width) => path(c, points, null, color, width)
function box(c, x, y, w, h, color) {
  c.fillStyle = color
  c.fillRect(x, y, w, h)
}
function place(c, x, y, scale = 1, angle = 0) {
  c.save()
  c.translate(x, y)
  c.scale(scale, scale)
  c.rotate(angle)
}
function pin(c, x, y, motion) {
  const turn = motion.fall * Math.sign(motion.side)
  x += motion.slide * motion.side * 34
  y -= motion.slide * 7
  oval(c, x, y, 13, 3, '#833b2744')
  place(c, x + turn * 11, y - 32 * motion.height, 1, turn * 1.55)
  c.beginPath()
  c.moveTo(-6, 0)
  c.bezierCurveTo(-15, -16, -2, -19, -6, -31)
  c.bezierCurveTo(-13, -48, 13, -48, 6, -31)
  c.bezierCurveTo(2, -19, 15, -16, 6, 0)
  c.closePath()
  paint(c, snow, ink, 1.8)
  box(c, -5, -29, 10, 3, red)
  box(c, -5, -24, 10, 3, red)
  c.restore()
}
function bowling(c, a, pose, color) {
  box(c, 0, 0, 480, 360, '#291753')
  for (const dir of [-1, 1]) {
    place(c, 240, 0)
    c.scale(dir, 1)
    for (let i = 0; i < 3; i++)
      line(c, [248, 5 + i * 18, 106, 52 + i * 10, 0, 52 + i * 10], ['#fe91db', '#ab7cff', '#81e8ff'][i], 8)
    path(c, [74, 106, 240, 106, 240, 330, 211, 360], '#8065c4')
    path(c, [122, 106, 240, 106, 240, 280], '#422a89')
    line(c, [110, 106, 238, 320], '#ceafff', 8)
    c.restore()
  }
  box(c, 142, 58, 196, 50, '#121528')
  line(c, [141, 104, 141, 56, 339, 56, 339, 104], snow, 4)
  c.textAlign = 'center'
  c.fillStyle = '#d2ff69'
  c.font = '850 25px Body'
  if (!a.shot && !a.done) c.fillText('Frame ' + a.frames.length + ' · Wurf ' + (a.frames.at(-1).length + 1), 240, 41)
  const edge = (n, f) => 240 + n * (76 + 134 * f)
  for (let i = -10; i < 10; i++) {
    const strip = (i, f) => edge(i / 10, f)
    path(c, [strip(i, 0), 106, strip(i + 1, 0), 106, strip(i + 1, 1), 360, strip(i, 1), 360],
      ['#f9bc6d', '#ffd690', '#ffc87b'][(i + 10) % 3], '#db9255', 0.6)
  }
  for (let i = -3; i <= 3; i++) {
    const x = 240 + i * 28, y = 208 + Math.abs(i) * 7
    path(c, [x, y, x - 5, y + 10, x + 5, y + 10], '#94483c')
  }
  const b = a.shot
  for (let i = pins.length - 1; i >= 0; i--) {
    const p = pins[i]
    const motion = pinPose(a, i, pose)
    if (motion) pin(c, 240 + p.x * 79, 132 - p.row * 8, motion)
  }
  if (pose.age > .45 || a.expired) return
  const f = pose.progress + pose.age
  const near = (1 - f) / (1 + f * 1.42)
  const x = 240 + pose.x * (80 + near * 84)
  const y = 131 + near * 197
  if (!b) {
    c.setLineDash([6, 9])
    line(c, [x, y, 240 + a.x * 80, 139], snow, 4)
    c.setLineDash([])
  }
  const r = 13 + 19 * near
  oval(c, x, y, r, r / 3, '#77302466')
  place(c, x, y - r, r / 32, f * 19)
  oval(c, 0, 0, 32, 32, color, ink, 3)
  for (const [dx, dy] of [[-8, -12], [5, -15], [2, -2]]) oval(c, dx, dy, 4, 4, ink)
  line(c, [-23, 0, -21, -8, -17, -14], snow, 4)
  c.restore()
}

function hills(c, winter) {
  box(c, 0, 0, 480, 360, winter ? '#72cafa' : '#93d6e5')
  oval(c, 370, 51, 35, 35, '#ffe383')
  for (const x of [70, 260, 440]) {
    oval(c, x, 47, 49, 9, snow)
    oval(c, x - 10, 40, 22, 14, snow)
  }
  for (const [x, y] of [[159, 26], [302, 65], [426, 40], [30, 52]]) {
    path(c, [x - 130, 152, x, y, x + 140, 152], winter ? '#5483b6' : '#4e9e84')
    path(c, [x - 130, 152, x, y, x - 7, 152], winter ? '#a5d6ef' : '#72b886')
    path(c, [x - 48, y + (152 - y) * 0.37, x, y, x + 53, y + (152 - y) * 0.38, x + 17, y + 25,
      x + 5, y + 41, x - 15, y + 26], snow)
  }
}
function pine(c, x, y, size, winter) {
  place(c, x, y, size)
  box(c, -3, -10, 6, 12, ink)
  for (let i = 0; i < 3; i++) {
    const w = 24 - i * 4, h = -9 - 18 * i
    path(c, [-w, h, 0, h - 36, w, h], '#205f57')
    if (winter) path(c, [-w * 0.86, h - 5, 0, h - 36, w * 0.86, h - 5, 0, h - 14], snow)
  }
  c.restore()
}
function slalom(c, a, t, seed, color) {
  hills(c, true)
  box(c, 0, 123, 480, 237, '#eefaff')
  for (const sign of [-1, 1]) {
    const edge = (f) => 240 + sign * (64 + f * 220)
    path(c, [edge(0), 123, edge(1), 360, 240 + sign * 240, 360, 240 + sign * 240, 123], '#b6e1f4')
    for (let i = 0; i < 8; i++) {
      const d = ((t * 0.48 + i / 8) % 1) ** 2
      pine(c, edge(d) + sign * 12, 125 + 235 * d, 0.23 + d * 1.3, true)
      line(c, [edge(d) - sign * 38, 125 + 235 * d, edge(d) - sign * 32, 132 + 247 * d], '#b9def0', 3)
    }
  }
  for (let i = 9; i >= 0; i--) {
    const gate = gateAt(seed, i)
    const dt = gate.time - t
    if (dt < -0.5 || dt > 4.5) continue
    const d = ((4.5 - dt) / 4.5) ** 2, y = 123 + d * 168
    const x = 240 + gate.x * (36 + 130 * d), w = gateRadius * (36 + 130 * d)
    const flag = i % 2 ? '#2372d9' : red
    line(c, [x - w, y, x + w, y], flag + '66', 7 * d)
    for (const side of [-1, 1]) {
      place(c, x + side * w, y, 0.2 + 0.85 * d)
      c.scale(side, 1)
      line(c, [0, 0, 0, -64], ink, 3)
      path(c, [0, -65, 36, -56, 0, -44], flag, ink, 1.6)
      c.restore()
    }
  }
  place(c, 240 + a.lane * 166, 291, 1, a.speed * 0.15)
  oval(c, 0, 2, 33, 7, '#80b4d9')
  for (const d of [-1, 1]) {
    line(c, [d * 14, -15, d * 19, 19], ink, 10)
    line(c, [d * 14, -15, d * 19, 19], red, 6)
    line(c, [d * 15, -13, d * 8, -26], ink, 11)
    line(c, [d * 32, -28, d * 41, 12], ink, 2.5)
    line(c, [d * 10, -39, d * 32, -28], ink, 12)
    oval(c, d * 32, -28, 6, 6, lemon, ink)
    line(c, [d * 18, 27, d * 22, 95], '#b6dff0', 7)
  }
  oval(c, 0, -31, 19, 20, color, ink, 3)
  oval(c, 0, -61, 26, 22, color, ink, 3)
  line(c, [0, -79, 0, -65], snow, 5)
  line(c, [-24, -61, 24, -61], ink, 9)
  line(c, [-21, -61, 21, -61], lemon, 4)
  line(c, [-9, -31, 9, -31], snow, 4)
  c.restore()
}

function archery(c, a, t, range, color) {
  hills(c, false)
  box(c, 0, 150, 480, 210, '#abd867')
  for (let i = 0; i <= 12; i++) pine(c, i * 43, 160, 0.66 + (i % 5) * 0.19)
  for (let i = 0; i < 24; i++) {
    const x = i * 173 % 480, y = 191 + (i * 37) % 163
    line(c, [x - 4, y - 5, x, y, x + 6, y - 7], '#78b452', 3)
  }
  const { x, y, focal, radius, scale } = sight
  const pixels = focal / range.distance
  const r = pixels * radius
  oval(c, x, y + 1.65 * r, r, 8, '#46733555')
  for (const side of [-1, 1]) line(c, [x + r * 0.62 * side, y + 1.65 * r, x, y - r * 0.7], '#804f36', 8)
  const rings = [snow, ink, '#55b6fd', red, lemon]
  for (let i = 10; i > 0; i--)
    oval(c, x, y, r * i / 10, r * i / 10, rings[Math.floor((i - 1) / 2)], '#11182780', 1)
  const arrow = a.shot
  if (arrow?.impact && a.score > 0) {
    const point = arrow.impact
    const ax = x + point.x * pixels, ay = y + point.y * pixels
    line(c, [ax, ay, ax + 8, ay - 15], ink, 3)
    oval(c, ax + 8, ay - 15, 3, 3, color, ink, 1)
  }
  if (arrow && !arrow.impact) {
    const f = Math.min(1, (t - arrow.start) / arrow.duration)
    const point = arrowAt(arrow, range, f)
    const ax = x + point.x * pixels, ay = y + point.y * pixels + (1 - f) * 165
    line(c, [ax, ay, ax + 12, ay + 22], ink, 4)
    line(c, [ax + 10, ay + 18, ax + 18, ay + 30], color, 6)
  } else if (!arrow && !a.done) {
    const dx = a.x * scale
    const hand = 240 + dx * 0.4
    line(c, [hand - 145, 343, hand - 57, 310, hand + 57, 310, hand + 145, 343], ink, 15)
    line(c, [hand - 145, 343, hand - 57, 310, hand + 57, 310, hand + 145, 343], color, 9)
    line(c, [hand - 145, 343, hand, 372, hand + 145, 343], ink, 2)
    line(c, [hand, 364, hand + dx * 0.1, 282], ink, 5)
    path(c, [hand + dx * 0.1, 270, hand - 9, 292, hand + 9, 292], ink)
  }
}

function crosshair(c, a) {
  const x = sight.x + a.x * sight.scale
  const y = sight.y + a.y * sight.scale
  for (const [tint, w] of [[ink, 4], [snow, 1.7]]) {
    oval(c, x, y, 14, 14, null, tint, w)
    for (const d of [-1, 1]) {
      line(c, [x + d * 6, y, x + d * 20, y], tint, w)
      line(c, [x, y + d * 6, x, y + d * 20], tint, w)
    }
  }
  oval(c, x, y, 2, 2, snow, ink, 1.3)
}

function bowlingFeedback(c, a, age) {
  if (age < .34 || age >= resetTime && !a.done) return
  const celebration = a.streak || a.call === 'Spare'
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  if (celebration) {
    if (reduced || age > 2.1) return
    for (let i = 0; i < 60; i++) {
      const t = age - .34 - .055 * (i % 5)
      if (t <= 0) continue
      const d = i % 2 ? 1 : -1
      const x = 240 + d * (86 + t * (42 + (i % 17) * 14))
      const y = 277 - (196 + (i % 13) * 40) * t + 448 * t * t
      place(c, x, y, .65 + .45 * Math.abs(Math.sin(t * 11 + i)), i + t * d * 6)
      box(c, -3, -6, 6, 12, ['#ffe293', '#c4ff64', '#b490ff', '#ff73c0'][i % 4])
      c.restore()
    }
    return
  }
  const scale = reduced ? 1 : .72 + .28 * ease((age - .34) / .16) + .1 * Math.sin(ease((age - .34) / .38) * Math.PI)
  c.save()
  c.translate(240, 288)
  if (!a.done) c.globalAlpha = 1 - ease((age - resetTime + .45) / .32)
  c.scale(scale, scale)
  c.font = '900 30px Body'
  c.textAlign = 'center'
  c.lineWidth = 10
  c.strokeStyle = '#211039'
  c.fillStyle = snow
  c.strokeText(a.call, 0, 0)
  c.fillText(a.call, 0, 0)
  c.restore()
}

export function drawField(c, id, a, t, seed, color, range, scene, index) {
  c.setTransform(c.canvas.width / 480, 0, 0, c.canvas.height / 360, 0, 0)
  c.lineCap = c.lineJoin = 'round'
  if (scene) {
    scene.copy(index, c)
  } else {
    if (id === 'bowling') {
      const pose = bowlingPose(a, t)
      const zoom = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : pose.follow
      place(c, 240, 120 + 36 * zoom, 1 + .68 * zoom)
      c.translate(-240, -120)
      bowling(c, a, pose, color)
      c.restore()
    }
    if (id === 'slalom') slalom(c, a, t, seed, color)
    if (id === 'archery') archery(c, a, t, range, color)
  }
  if (id === 'archery' && !a.shot && !a.done) crosshair(c, a)
  if (id === 'bowling' && !a.expired) return bowlingFeedback(c, a, t - a.hitAt)
  if (a.done || t - a.hitAt < 0.74) {
    const text = a.expired ? 'Zeit abgelaufen' : id === 'slalom' && a.done ? 'Fertig!'
      : !a.last ? 'Daneben' : id === 'archery' ? (a.last === 1 ? '1 Ring' : a.last + ' Ringe') : '+' + a.last
    c.font = '850 25px Body'
    c.textAlign = 'center'
    c.lineWidth = 8
    c.strokeStyle = ink
    c.strokeText(text, 240, 40)
    c.fillStyle = snow
    c.fillText(text, 240, 40)
  }
}
