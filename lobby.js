// Coordinates are the characters' feet in the 960 × 504 room.
const spots = [
  [376, 347], [584, 347], [168, 347], [792, 347],
  [480, 227], [272, 227], [688, 227], [480, 467],
  [272, 467], [688, 467], [96, 227], [864, 227],
]

export function spawn(players) {
  const taken = players.map((p) => p.avatar)
  const slot = spots.findIndex((_, i) => !taken.some((a) => a.slot === i))
  const [x, y] = spots.find(([x, y]) =>
    taken.every((a) => Math.abs(x - a.x) >= 110 || Math.abs(y - a.y) >= 110),
  ) || spots[slot]
  return { slot, x, y }
}

export const tickMs = 50

export function steer(p, stick, now) {
  if (!Number.isFinite(stick?.x) || !Number.isFinite(stick?.y)) return
  const length = Math.hypot(stick.x, stick.y)
  if (length < 0.1) {
    p.motion = null
    return
  }
  const scale = 1 / Math.max(1, length)
  // The phone refreshes the direction while held. Stop even if a release gets lost.
  p.motion = { dx: stick.x * scale, dy: stick.y * scale, until: now + 450 }
}

export function step(p, now) {
  if (!p.motion || now >= p.motion.until) {
    p.motion = null
    return
  }
  const { x, y } = p.avatar
  const distance = (250 * tickMs) / 1000
  p.avatar.x = Math.max(62, Math.min(898, x + p.motion.dx * distance))
  p.avatar.y = Math.max(211, Math.min(482, y + p.motion.dy * distance * 0.8))
  if (x !== p.avatar.x || y !== p.avatar.y) return p.avatar
}
