// The server owns every ball, arrow and skier. The renderer uses the same course geometry.
export const sports = {
  bowling: { seconds: 32, max: 30, unit: 'Pins' },
  slalom: { seconds: 23, max: 10, unit: 'Tore' },
  archery: { seconds: 32, max: 50, unit: 'Ringe' },
}
export const isSport = (id) => Object.hasOwn(sports, id)
export const clamp = (n, limit = 1) => Math.max(-limit, Math.min(n, limit))

export function startSport(game, players) {
  game.seconds = sports[game.id].seconds
  game.seed = Math.floor(Math.random() * 1000)
  if (game.id === 'archery') game.range = rangeFor(game.seed)
  game.athletes = {}
  game.time = 0
  for (const p of players) {
    game.athletes[p.avatar.slot] = {
      x: 0, y: 0, score: 0, count: 0, last: 0, hitAt: -10, done: false,
      lane: 0, speed: 0, shot: null,
      ...(game.range && { impacts: [] }),
    }
  }
}

// Distances and impacts are in metres. Positive wind blows towards screen right.
export function rangeFor(seed) {
  const distance = 15 + (seed % 4) * 5
  const wind = (seed % 8 < 4 ? -1 : 1) * (2.5 + Math.floor(seed / 8) % 8 * 0.5)
  return { distance, wind }
}

// The touch pad, camera and server use the same sight in a 480 × 360 viewport.
export const sight = { x: 240, y: 168, scale: 160, focal: 2160, radius: 0.61 }
export const arrowSpeed = 50

export function arrowAt(shot, range, fraction) {
  const { distance, wind } = range
  const time = shot.duration * fraction
  const span = distance * sight.scale / sight.focal
  // The sight is zeroed for the current distance. Gravity bends the path back
  // to the chosen height. Crosswind adds lateral acceleration during flight.
  return {
    x: shot.x * span * fraction + 0.5 * (0.6 * wind) * time ** 2,
    y: shot.y * span * fraction - 4.905 * time * (shot.duration - time),
  }
}

export function gateAt(seed, i) {
  return {
    time: 3 + i * 2.1,
    x: (0.32 + 0.36 * (0.5 + 0.5 * Math.sin(seed + i * 4.7))) * ((i + seed) % 2 ? 1 : -1),
  }
}

export const gateRadius = 0.29
export const pins = Array.from({ length: 10 }, (_, i) => {
  const row = Math.floor((Math.sqrt(8 * i + 1) - 1) / 2)
  return { x: (i - row * (row + 1) / 2 - row / 2) * 0.43, row }
})

export function sportInput(game, slot, input) {
  const a = game.athletes[slot]
  if (!a || a.done || !Number.isFinite(input?.x) || !Number.isFinite(input?.y)) return
  a.x = clamp(input.x)
  a.y = clamp(input.y)
  a.inputAt = game.time
  if (game.id === 'slalom' || a.shot || input.fire !== true) return
  if (game.id === 'bowling') {
    const power = Number.isFinite(input.power) ? Math.max(0.35, clamp(input.power)) : 0.65
    a.shot = { start: game.time, duration: 2.1 - power * 0.85, x: a.x, spin: 0, power }
  } else {
    a.shot = { start: game.time, duration: game.range.distance / arrowSpeed, x: a.x, y: a.y }
  }
}

function hit(a, value, t, limit) {
  a.score += value
  a.last = value
  a.hitAt = t
  a.count++
  a.done = a.count === limit
}

function roll(a, t, dt) {
  const ball = a.shot
  if (!ball) return
  if (ball.down) {
    if (t - a.hitAt > 1) a.shot = null
    return
  }
  // Bank the ball during its run. A gutter ball can't re-enter the lane.
  ball.spin += (a.x - ball.spin) * Math.min(1, dt * 4)
  ball.x = clamp(ball.x + ball.spin * dt * 0.63, 1.12)
  if (Math.abs(ball.x) > 1) ball.gutter = true
  if (t < ball.start + ball.duration) return
  ball.down = pins.map(({ x, row }) =>
    !ball.gutter && Math.abs(x - ball.x) < 0.24 + row * (0.12 + ball.power * 0.08),
  )
  hit(a, ball.down.filter(Boolean).length, t, 3)
}

function shoot(a, range, t) {
  const arrow = a.shot
  if (!arrow) return
  if (arrow.impact) {
    if (t - a.hitAt > 0.65) a.shot = null
    return
  }
  const impactTime = arrow.start + arrow.duration
  if (t < impactTime) return
  arrow.impact = arrowAt(arrow, range, 1)
  const distance = Math.hypot(arrow.impact.x, arrow.impact.y)
  const points = Math.max(0, 11 - Math.max(1, Math.ceil(distance / sight.radius * 10)))
  if (points) a.impacts.push(arrow.impact)
  hit(a, points, t, 5)
}

function ski(a, seed, t, dt) {
  const input = t - a.inputAt < 0.5 ? a.x : 0
  a.speed += (input * 1.65 - a.speed) * Math.min(1, dt * 7)
  a.lane = clamp(a.lane + a.speed * dt)
  const gate = gateAt(seed, a.count)
  if (t >= gate.time) hit(a, Number(Math.abs(a.lane - gate.x) <= gateRadius), t, 10)
}

export function advanceSport(game, time) {
  const dt = Math.min(0.1, time - game.time)
  game.time = time
  const athletes = Object.values(game.athletes)
  for (const a of athletes) {
    if (a.done) continue
    if (game.id === 'bowling') roll(a, time, dt)
    if (game.id === 'archery') shoot(a, game.range, time)
    if (game.id === 'slalom') ski(a, game.seed, time, dt)
  }
  return athletes.every((a) => a.done && time - a.hitAt >= 0.95)
}
