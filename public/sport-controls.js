import { clamp } from './sports.js'
import { icon } from './art.js'

const gestures = {
  bowling: [
    ['arrow-up', 'Hochwischen', 'Seitlich ziehen zum Zielen. Zum Werfen zügig nach oben wischen.'],
    ['device-mobile-up', 'Nach vorn schieben', 'Seitlich neigen zum Zielen. Handy festhalten und kurz nach vorn schieben. Hochwischen geht auch.'],
  ],
  archery: [
    ['hand-finger', 'Halten und ziehen', 'Auf dem Bildschirm zielen. Zum Schießen den Finger loslassen.'],
    ['hand-finger', 'Halten und loslassen', 'Durch Neigen zielen. Zum Schießen das Feld berühren und loslassen.'],
  ],
  slalom: [
    ['arrows-left-right', 'Seitlich ziehen', 'Links oder rechts halten zum Lenken. Loslassen zum Geradeausfahren.'],
    ['steering-wheel', 'Seitlich neigen', 'Wie mit einem Lenkrad steuern. Zurück zur Mitte zum Geradeausfahren.'],
  ],
}

let preferTilt = false

export function axes(gamma, beta, degrees) {
  switch ((degrees + 360) % 360) {
    case 90: return [beta, -gamma]
    case 180: return [-gamma, -beta]
    case 270: return [-beta, gamma]
    default: return [gamma, beta]
  }
}

// A gentle response near neutral preserves fine aim. Larger tilts still reach the edges.
export function tiltAxis(degrees, id) {
  const travel = id === 'slalom' ? 30 : 36
  const u = Math.min(1, Math.max(0, Math.abs(degrees) - 1.4) / travel)
  const curve = id === 'slalom' ? .22 : .45
  return Math.sign(degrees) * u * (1 - curve + curve * u)
}

// Project gravity-free device acceleration onto the forward horizontal axis.
// When the screen is raised, part of a push points into the display (-Z).
export function forwardPush(acceleration, pitch, rotation, includingGravity) {
  if (!acceleration || !Number.isFinite(pitch)) return 0
  const radians = pitch * Math.PI / 180
  const sin = Math.sin(radians), cos = Math.cos(radians)
  const components = (v) => axes(-(v.x ?? 0), v.y ?? 0, rotation)
  const [side, along] = components(acceleration)
  const z = acceleration.z ?? 0
  const vertical = along * sin + z * cos
  // Some devices report both acceleration vectors with reversed polarity.
  // Only use their difference for the sign, never as an impulse.
  let sign = 1
  if (includingGravity && Number.isFinite(includingGravity.z)) {
    const up = components(includingGravity)[1] * sin + includingGravity.z * cos
    if (up - vertical < -6) sign = -1
  }
  const forward = sign * (along * cos - z * sin)
  return forward > Math.max(2.5, Math.abs(vertical) * .85, Math.abs(side)) ? forward : 0
}

export function controls(id, send) {
  const pad = document.querySelector('#sport-pad')
  const hint = document.querySelector('#hint')
  const toggle = document.querySelector('#tilt')
  const center = document.querySelector('#center')
  const status = document.querySelector('#sensor')
  const angle = () => screen.orientation?.angle ?? window.orientation ?? 0
  let x = 0, y = 0, origin, tilt, drag, pending, timeout, pitch, lastSample
  let hasMotion = false, previousPush = 0, lastPush = -Infinity, lastThrow = -Infinity
  let releaseTimer, peak = 0
  function reset() {
    clearTimeout(releaseTimer)
    peak = 0
    origin = pitch = lastSample = null
    previousPush = 0
    x = y = 0
  }
  function stop() {
    clearTimeout(timeout)
    window.removeEventListener('deviceorientation', orient)
    window.removeEventListener('devicemotion', motion)
    pending = null
    hasMotion = tilt = false
    reset()
  }
  function display(message) {
    const gesture = gestures[id][Number(!!tilt)]
    const [image, action, help] = gesture
    const swipeOnly = id === 'bowling' && tilt && !hasMotion
    pad.querySelector('.gesture').innerHTML = icon(swipeOnly ? 'arrow-up' : image)
    pad.querySelector('strong').textContent = swipeOnly ? 'Hochwischen' : action
    hint.textContent = swipeOnly ? 'Zum Zielen seitlich neigen. Zum Werfen nach oben wischen.' : help
    toggle.textContent = tilt ? 'Mit Touch spielen' : 'Neigen aktivieren'
    center.hidden = !tilt
    status.textContent = message
  }
  function fallback(message) {
    stop()
    preferTilt = false
    display(message)
  }
  const fire = (power) => send({ x, y, fire: true, power })
  function launch() {
    clearTimeout(releaseTimer)
    if (fire(Math.min(1, peak / 8.5))) lastThrow = performance.now()
    peak = previousPush = 0
  }
  function motion(e) {
    const acceleration = e.acceleration
    if (![acceleration?.x, acceleration?.y, acceleration?.z].some(Number.isFinite)) return
    if (!hasMotion) {
      hasMotion = true
      if (tilt) display('Neigung aktiv')
    }
    if (!tilt || !origin || origin.rotation !== angle()) return
    const now = performance.now()
    // Rotation alone (including a fast downward flick) must never launch a ball.
    const rate = e.rotationRate
    const turning = Math.abs(rate?.beta ?? 0) > 90 || Math.abs(rate?.gamma ?? 0) > 90
    const push = turning ? 0 : forwardPush(acceleration, pitch, origin.rotation, e.accelerationIncludingGravity)
    if (now - lastPush > 105) previousPush = 0
    // The first samples often catch the start of the push. Read its peak
    // before releasing, without delaying a full-strength throw.
    if (!peak && push && now - lastThrow > 1000 && (push >= 6 || previousPush)) {
      peak = Math.max(push, previousPush)
      releaseTimer = setTimeout(launch, 70)
    }
    if (peak) peak = Math.max(push, peak)
    if (peak >= 8.5 || (peak && push < peak * .75)) return launch()
    previousPush = push
    lastPush = now
  }
  function orient(e) {
    if (!Number.isFinite(e.gamma) || !Number.isFinite(e.beta)) return
    const rotation = angle()
    const [side, forward] = axes(e.gamma, e.beta, rotation)
    if (!origin || origin.rotation !== rotation) {
      reset()
      origin = { side, pitch: forward, rotation }
    }
    pitch = forward
    if (!tilt) {
      clearTimeout(timeout)
      preferTilt = tilt = true
      display('Neigung aktiv')
    }
    // Time-based smoothing keeps the response similar at different sensor rates.
    const dt = lastSample == null ? 16 : Math.max(8, e.timeStamp - lastSample)
    lastSample = e.timeStamp
    const alpha = 1 - Math.exp(-dt / 58)
    x += (tiltAxis(side - origin.side, id) - x) * alpha
    y += (tiltAxis(pitch - origin.pitch, id) - y) * alpha
  }
  async function enable() {
    const token = pending = {}
    display('Handy ruhig halten …')
    try {
      // Both requests must originate in the same tap on browsers with a permission prompt.
      const request = (api) => api?.requestPermission?.() ?? 'granted'
      const [orientation, acceleration] = await Promise.allSettled([
        request(window.DeviceOrientationEvent),
        id === 'bowling' && window.DeviceMotionEvent ? request(window.DeviceMotionEvent) : null,
      ])
      if (token !== pending) return
      if (orientation.value !== 'granted') return fallback('Keine Freigabe. Touch ist aktiv.')
      window.addEventListener('deviceorientation', orient)
      if (acceleration.value === 'granted') window.addEventListener('devicemotion', motion)
      timeout = setTimeout(() => fallback('Kein Sensorsignal. Touch ist aktiv.'), 2300)
    } catch {
      if (pending === token) fallback('Kein Sensorzugriff. Touch ist aktiv.')
    }
  }
  display('Touch aktiv')
  if (!window.isSecureContext || !window.DeviceOrientationEvent) {
    toggle.hidden = true
    display(!window.isSecureContext ? 'Touch aktiv · Neigen benötigt HTTPS.' : 'Touch aktiv · Kein Lagesensor.')
  } else {
    toggle.onclick = () => pending ? fallback('Touch aktiv') : enable()
    center.onclick = reset
    if (preferTilt) enable()
  }

  function aim(e) {
    if (tilt) return
    const r = pad.getBoundingClientRect()
    x = clamp(2 * (e.clientX - r.left) / r.width - 1)
    y = clamp(2 * (e.clientY - r.top) / r.height - 1)
  }
  pad.onpointerdown = (e) => {
    if (drag || e.button !== 0 || !e.isPrimary) return
    pad.setPointerCapture(e.pointerId)
    drag = e
    pad.classList.add('pressed')
    aim(e)
  }
  pad.onpointermove = (e) => {
    if (drag?.pointerId === e.pointerId) aim(e)
  }
  function release(e) {
    if (drag?.pointerId !== e.pointerId) return
    if (e.type === 'pointerup') {
      aim(e)
      if (id === 'archery') fire()
      const dy = (drag.clientY - e.clientY) / pad.clientHeight
      if (id === 'bowling' && dy > .14)
        fire(dy * 520 / Math.max(100, e.timeStamp - drag.timeStamp))
    }
    if (id === 'slalom' && !tilt) x = 0
    pad.classList.remove('pressed')
    drag = null
  }
  pad.onpointerup = pad.onpointercancel = pad.onlostpointercapture = release
  return { read: () => ({ x, y }), stop }
}
