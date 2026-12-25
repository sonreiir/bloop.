// Three frames with normal strike and spare bonuses, including fill balls in the last frame.
export const frameCount = 3
export const resetTime = 2.3
export const pins = Array.from({ length: 10 }, (_, i) => {
  const row = Math.floor((Math.sqrt(8 * i + 1) - 1) / 2)
  return { x: (i - row * (row + 1) / 2 - row / 2) * 0.43, row }
})
export const newRack = () => pins.map(() => true)

export function bowlingScore(frames) {
  const balls = frames.flat()
  let total = balls.reduce((sum, pins) => sum + pins, 0)
  let next = 0
  for (const frame of frames.slice(0, frameCount - 1)) {
    next += frame.length
    if (frame[0] === 10) total += (balls[next] ?? 0) + (balls[next + 1] ?? 0)
    else if (frame[0] + frame[1] === 10) total += balls[next] ?? 0
  }
  return total
}

// After a strike the next throw starts a new rack. A spare also resets it for the fill ball.
function firstOnRack(frame, index) {
  if (index === 0) return true
  if (index === 1) return frame[0] === 10
  return frame[0] !== 10 || frame[1] === 10
}

export function marks(frame) {
  return frame.map((n, i) => {
    if (!firstOnRack(frame, i) && n + frame[i - 1] === 10) return '/'
    return n === 10 ? 'X' : n === 0 ? '–' : String(n)
  }).join(' ')
}

function split(standing) {
  if (standing[0]) return false
  const rest = pins.filter((_, i) => standing[i])
  if (rest.length < 2) return false
  // Is there a gap in the remaining group after the head pin fell?
  const connected = new Set([rest[0]])
  for (const p of connected) {
    for (const q of rest) {
      const row = Math.abs(q.row - p.row)
      if (row <= 1 && Math.abs(q.x - p.x) <= (row ? .216 : .431)) connected.add(q)
    }
  }
  return connected.size < rest.length
}

export function recordRoll(a, count, gutter) {
  const frame = a.frames.at(-1)
  const first = firstOnRack(frame, frame.length)
  const clear = !a.standing.some(Boolean)
  const strike = first && clear
  frame.push(count)
  a.count++
  a.last = count
  a.score = bowlingScore(a.frames)
  a.streak = strike ? a.streak + 1 : 0
  if (strike) a.call = ['', 'Strike', 'Double', 'Turkey', 'Four-Bagger', 'Five-Bagger'][a.streak]
  else if (clear) a.call = 'Spare'
  else if (gutter) a.call = 'Gutterball'
  else if (first && split(a.standing)) a.call = 'Split'
  else if (!first && frame.length === 2) a.call = 'Open Frame'
  else a.call = count === 1 ? '1 Pin' : count + ' Pins'

  const lastFrame = a.frames.length === frameCount
  if (lastFrame) {
    a.done = frame.length === 3 || (frame.length === 2 && frame[0] !== 10 && !clear)
  } else if (strike || frame.length === 2) {
    a.frames.push([])
  }
  if (!a.done && (clear || !lastFrame && frame.length === 2)) a.standing = newRack()
}

// Propagate impacts from the ball to neighbouring pins in successive rows.
// The same contact times and directions drive both renderers.
function collisions(ball) {
  const hits = []
  for (const [i, pin] of pins.entries()) {
    let hit = null
    if (ball.before[i] && !ball.gutter) {
      const offset = pin.x - ball.x
      if (Math.abs(offset) < .31) {
        hit = {
          energy: (.48 + .52 * ball.power) * (1 - 1.55 * Math.abs(offset)),
          side: offset * 2.6,
          delay: pin.row * .103 + .12 * Math.abs(offset),
        }
      }
      for (let j = 0; j < i; j++) {
        const parent = hits[j]
        if (!parent || pins[j].row !== pin.row - 1 || Math.abs(pin.x - pins[j].x) > .216) continue
        const side = Math.sign(pin.x - pins[j].x)
        const energy = parent.energy * (.76 + .11 * parent.side * side)
        if (energy > .455 && energy > (hit?.energy ?? 0))
          hit = { energy, side: side * .66, delay: parent.delay + .102 }
      }
    }
    hits.push(hit)
  }
  return hits
}

export function roll(a, time, dt) {
  const ball = a.shot
  if (!ball) return
  if (ball.hits) {
    if (time - a.hitAt >= resetTime) {
      // Only charge time when this player's rack is ready for another throw.
      a.aimUntil += time - ball.start
      a.shot = null
    }
    return
  }
  // Holding the release angle keeps a straight line. Changing it adds spin.
  if (!ball.gutter) {
    ball.spin += (a.x - ball.startX - ball.spin) * Math.min(1, dt * 7)
    ball.x += ball.spin * dt * (1.12 / ball.duration)
    if (Math.abs(ball.x) >= .95) {
      ball.gutter = Math.sign(ball.x)
      ball.x = ball.gutter
      ball.gutterAt = time
    }
  }
  if (time < ball.start + ball.duration) return
  ball.hits = collisions(ball)
  a.standing = ball.before.map((up, i) => up && !ball.hits[i])
  a.hitAt = time
  recordRoll(a, ball.hits.filter(Boolean).length, ball.gutter)
}

const unit = (v) => Math.min(1, Math.max(0, v))
export function ease(value) {
  const u = unit(value)
  return u * u * (3 - 2 * u)
}

// The roll, impact and pinsetter share a clock, even after a client reconnects.
export function bowlingPose(a, time) {
  const ball = a.shot
  const age = ball?.hits ? Math.max(0, time - a.hitAt) : 0
  const travel = ball ? unit((time - ball.start) / ball.duration) : 0
  const progress = travel * (1 + .08 * (1 - travel))
  const gutter = ball?.gutter ? ease((time - ball.gutterAt) / .16) : 0
  const x = ball ? ball.x * (1 + .30 * gutter) : a.x
  const reset = !a.done && age > resetTime - .5
  const fresh = reset && a.standing.every(Boolean)
  const lift = fresh ? 1 - ease((age - resetTime + .5) / .44) : 0
  const follow = ease(progress) * (a.done ? 1 : 1 - ease((age - 1.42) / (resetTime - 1.42)))
  return { progress, age, x, gutter, reset, lift, follow }
}

export function pinPose(a, index, pose) {
  const ball = a.shot
  const standing = pose.reset || !ball ? a.standing : ball.before
  if (!standing[index]) return null
  const hit = !pose.reset && ball?.hits?.[index]
  const dt = hit ? Math.max(0, pose.age - hit.delay) : 0
  if (!dt) return { fall: 0, slide: 0, side: 0, height: pose.lift * 1.65, yaw: 0 }
  // The foot slides out as the top tips over. The first bounce is ballistic,
  // then the pin rocks on its belly and spins to a stop on the deck.
  const { energy } = hit
  const tilt = dt * (1.8 + 1.7 * energy)
  const rock = Math.max(0, tilt - 1)
  const fall = ease(tilt) - .16 * Math.abs(Math.sin(rock * 5)) * Math.exp(-2.6 * rock)
  const side = hit.side + .21 * Math.sin(2.4 * index + 1)
  const slide = (1 - Math.exp(-2.85 * dt)) * (.54 + energy * 1.54)
  const launch = 1.7 * energy + .55
  const air = Math.max(0, dt * (launch - 3.65 * dt))
  const yaw = -side * (fall + slide * .65) + Math.sin(index * 3.7) * ease(dt / .96) * 1.22
  return { fall, side, slide, height: .205 * fall + air, yaw }
}
