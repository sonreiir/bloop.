import { frameCount, newRack, resetTime, roll } from './bowling.js'

// The server owns every ball, arrow and skier. The renderer uses the same course geometry.
export const sports = {
  bowling: { seconds: 30, max: frameCount * 30, unit: 'Punkte' },
  slalom: { seconds: 23, max: 10, unit: 'Tore' },
  archery: { seconds: 30, max: 10, unit: 'Ringe' },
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
      ...(game.id !== 'slalom' && { aimUntil: game.seconds }),
      ...(game.id === 'bowling' && { frames: [[]], standing: newRack(), streak: 0 }),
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
export function sportInput(game, slot, input, time = game.time) {
  const a = game.athletes[slot]
  if (!a || a.done || time < 0 || !Number.isFinite(input?.x) || !Number.isFinite(input?.y)) return
  if (!a.shot && time >= (a.aimUntil ?? game.seconds)) return
  if (a.shot && (game.id !== 'bowling' || input.fire)) return
  a.x = clamp(input.x)
  a.y = clamp(input.y)
  a.inputAt = time
  if (game.id === 'slalom' || a.shot || input.fire !== true) return
  if (game.id === 'bowling') {
    const power = Number.isFinite(input.power) ? Math.max(0.35, clamp(input.power)) : 0.65
    a.shot = {
      start: time, duration: 1.48 - power * .6, startX: a.x,
      x: a.x, spin: 0, power, before: a.standing,
    }
  } else {
    a.shot = { start: time, duration: game.range.distance / arrowSpeed, x: a.x, y: a.y }
  }
}

function hit(a, value, t, limit) {
  a.score += value
  a.last = value
  a.hitAt = t
  a.count++
  a.done = a.count === limit
}

function shoot(a, range, t) {
  const arrow = a.shot
  if (!arrow || t < arrow.start + arrow.duration) return
  arrow.impact = arrowAt(arrow, range, 1)
  const distance = Math.hypot(arrow.impact.x, arrow.impact.y)
  const points = Math.max(0, 11 - Math.max(1, Math.ceil(distance / sight.radius * 10)))
  hit(a, points, t, 1)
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
    // A shot released in time always gets to land, even after the clock runs out.
    if (!a.shot && a.aimUntil != null && time >= a.aimUntil) {
      a.done = a.expired = true
      continue
    }
    if (game.id === 'bowling') roll(a, time, dt)
    if (game.id === 'archery') shoot(a, game.range, time)
    if (game.id === 'slalom') ski(a, game.seed, time, dt)
  }
  if (game.id === 'slalom' && time >= game.seconds) return true
  const pause = game.id === 'bowling' ? resetTime : .95
  return athletes.every((a) => a.done && time - a.hitAt >= pause)
}
