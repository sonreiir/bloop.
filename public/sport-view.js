import { clamp, sight, sports } from './sports.js'
import { drawField } from './fields.js'
import { playerColor } from './lobby.js'

const hints = {
  bowling: [
    'Auf der Bahn zielen, dann nach oben wischen. Beim Rollen seitlich ziehen.',
    'Seitlich neigen zum Zielen und Lenken. Zum Werfen kurz nach vorn kippen oder hochwischen.',
  ],
  archery: [
    'Mit dem Finger gegen den Wind zielen. Zum Schießen loslassen.',
    'Gegen den Wind neigen. Zum Schießen das Feld berühren und loslassen.',
  ],
  slalom: [
    'Nach links oder rechts ziehen zum Lenken. Loslassen zum Geradeausfahren.',
    'Seitlich neigen zum Lenken. Zum Geradeausfahren zurück in die Mitte.',
  ],
}

let preferTilt = false

// Map the device axes to the current screen axes. Keep raw readings on this device.
export function axes(gamma, beta, degrees) {
  switch ((degrees + 360) % 360) {
    case 90: return [beta, -gamma]
    case 180: return [-gamma, -beta]
    case 270: return [-beta, gamma]
    default: return [gamma, beta]
  }
}

function controls(canvas, id, send) {
  const hint = document.querySelector('#hint')
  const toggle = document.querySelector('#tilt')
  const center = document.querySelector('#center')
  const status = document.querySelector('#sensor')
  const angle = () => screen.orientation?.angle ?? window.orientation ?? 0
  let x = 0, y = 0, origin, tilt, drag, pending, timeout, previous
  const stop = () => {
    clearTimeout(timeout)
    window.removeEventListener('deviceorientation', orient)
    window.removeEventListener('devicemotion', rotate)
    pending = null
    previous = origin = null
    tilt = false
    x = y = 0
  }
  function display(message) {
    hint.textContent = hints[id][Number(!!tilt)]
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
  function rotate(e) {
    const rate = e.rotationRate
    if (!tilt || !rate) return
    const [, forward] = axes(rate.gamma, rate.beta, angle())
    if (forward < -95) flick(-forward / 190)
  }
  let lastFlick = -Infinity
  function flick(power) {
    const now = performance.now()
    if (now - lastFlick > 900) {
      fire(power)
      lastFlick = now
    }
  }
  function orient(e) {
    if (!Number.isFinite(e.gamma) || !Number.isFinite(e.beta)) return
    const rotation = angle()
    const [side, pitch] = axes(e.gamma, e.beta, rotation)
    if (!origin || origin.rotation !== rotation) {
      origin = { side, pitch, rotation }
      previous = null
      x = y = 0
    }
    if (!tilt) {
      clearTimeout(timeout)
      preferTilt = tilt = true
      display('Neigung aktiv')
    }
    const axis = (v) => clamp(Math.sign(v) * Math.max(0, Math.abs(v) - 1.5) / 22)
    x += (axis(side - origin.side) - x) * 0.45
    y += (axis(pitch - origin.pitch) - y) * 0.45
    const now = performance.now()
    if (id === 'bowling' && previous && now - previous.time < 180 && previous.pitch - pitch > 11)
      flick((previous.pitch - pitch) / 22)
    if (!previous || now - previous.time > 115) previous = { time: now, pitch }
  }
  async function enable() {
    const token = pending = {}
    display('Handy ruhig halten …')
    try {
      // Both requests must originate in the same tap on browsers with a permission prompt.
      const request = (api) => api?.requestPermission?.() ?? 'granted'
      const [orientation, motion] = await Promise.allSettled([
        request(window.DeviceOrientationEvent),
        id === 'bowling' ? request(window.DeviceMotionEvent) : null,
      ])
      if (token !== pending) return
      if (orientation.value !== 'granted') return fallback('Keine Freigabe. Touch ist aktiv.')
      window.addEventListener('deviceorientation', orient)
      if (motion.value === 'granted') window.addEventListener('devicemotion', rotate)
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
    center.onclick = () => { origin = null }
    if (preferTilt) enable()
  }

  function aim(e) {
    if (tilt) return
    const r = canvas.getBoundingClientRect()
    x = clamp(((e.clientX - r.left) / r.width * 480 - sight.x) / sight.scale)
    y = clamp(((e.clientY - r.top) / r.height * 360 - sight.y) / sight.scale)
  }
  canvas.onpointerdown = (e) => {
    if (drag || e.button !== 0) return
    canvas.setPointerCapture(e.pointerId)
    drag = e
    aim(e)
  }
  canvas.onpointermove = (e) => {
    if (drag?.pointerId === e.pointerId) aim(e)
  }
  function release(e) {
    if (drag?.pointerId !== e.pointerId) return
    if (e.type === 'pointerup') {
      aim(e)
      if (id === 'archery') fire()
      const dy = (drag.clientY - e.clientY) / canvas.clientHeight
      if (id === 'bowling' && dy > 0.09)
        fire(dy * 580 / Math.max(100, e.timeStamp - drag.timeStamp))
    }
    if (id === 'slalom' && !tilt) x = 0
    drag = null
  }
  canvas.onpointerup = canvas.onpointercancel = canvas.onlostpointercapture = release
  return { read: () => ({ x, y }), stop }
}

export function startView(state, game, act) {
  const { host, me, players, version } = state
  const team = players.filter((p) => host || p.id === me)
  const grid = document.querySelector('.fields')
  const cols = team.length <= 2 ? team.length : Math.ceil(team.length / 2)
  grid.style.setProperty('--cols', cols)
  grid.style.setProperty('--rows', Math.ceil(team.length / cols))
  const width = team.length > 6 ? 256 : team.length > 2 ? 448 : host ? 800 : 720
  const views = team.map((p, index) => {
    const el = document.createElement('section')
    el.className = 'lane'
    el.style.setProperty('--jersey', playerColor(p))
    el.innerHTML = '<div><b></b><output></output></div><canvas></canvas>'
    el.querySelector('b').textContent = p.name
    el.querySelector('b').title = p.name
    const canvas = el.querySelector('canvas')
    canvas.width = width
    canvas.height = width * .75
    grid.append(el)
    return { p, index, el, color: playerColor(p), c: canvas.getContext('2d'), output: el.querySelector('output') }
  })
  let field = state.game.field
  const { range } = state.game
  let scene, stopped = false
  import('./3d/scene.js').then(({ createScene }) => {
    if (stopped) return
    scene = createScene(game.id, field.seed, range, width, team.length)
    if (scene) grid.dataset.renderer = 'webgl'
  }).catch((error) => console.warn('3D nicht verfügbar. Spiele mit Canvas weiter.', error))
  const start = performance.now() + state.start - state.now
  const elapsed = () => (performance.now() - start) / 1000
  const send = (input) => {
    if (elapsed() >= 0 && !field.athletes[team[0].slot].done) act('sport', input)
  }
  const pad = !host && controls(views[0].c.canvas, game.id, send)
  const inputTimer = pad && setInterval(() => send(pad.read()), 50)
  const clock = document.querySelector('#sport-clock')
  const ready = document.querySelector('#sport-ready')
  const { seconds, unit, max } = sports[game.id]
  let lastTime = 0
  function render() {
    const t = elapsed()
    const label = t < 0 ? 'Start in ' + Math.ceil(-t) : Math.max(0, Math.ceil(seconds - t)) + ' s'
    if (clock.textContent !== label) clock.textContent = label
    ready.hidden = t >= 0
    const activeScene = scene?.available() ? scene : null
    const time = Math.max(field.time, Math.min(t, field.time + 0.07))
    for (const view of views) {
      const { p, el, output } = view
      const a = field.athletes[p.slot]
      const progress = game.id === 'archery' && !host ? 'Pfeil ' + Math.min(5, a.count + 1) + '/5 · '
        : game.id === 'bowling' && !host ? 'Wurf ' + Math.min(3, a.count + 1) + '/3 · ' : ''
      const text = progress + a.score + '/' + max + (team.length > 4 ? '' : ' ' + unit)
      if (output.value !== text) output.value = text
      el.classList.toggle('away', !p.online)
      const visual = pad ? { ...a, ...pad.read() } : a
      // Stationary views need no GPU work until someone moves or fires.
      const idle = (t < 0 || game.id !== 'slalom') && !a.shot && t - a.hitAt > 0.8
      const settled = a.done && t - a.hitAt > 1
      const key = settled ? 'done' + !!activeScene
        : idle ? [visual.x, visual.y, a.count, !!activeScene].join() : null
      if (key && key === view.lastFrame) continue
      view.lastFrame = key
      view.pending = visual
      activeScene?.draw(view.index, visual, time, view.color)
    }
    for (const view of views) {
      if (!view.pending) continue
      drawField(view.c, game.id, view.pending, time, field.seed, view.color, range, activeScene, view.index)
      view.pending = null
    }
  }
  let frame
  function loop(now) {
    if (now - lastTime >= 1000 / (team.length > 4 ? 24 : 40)) {
      lastTime = now
      render()
    }
    frame = requestAnimationFrame(loop)
  }
  render()
  frame = requestAnimationFrame(loop)
  return {
    update(data, players) {
      if (data.version === version) field = data
      if (players) {
        for (const { p } of views) p.online = players.find((other) => other.id === p.id)?.online
      }
    },
    stop() {
      stopped = true
      cancelAnimationFrame(frame)
      clearInterval(inputTimer)
      scene?.dispose()
      if (pad) pad.stop()
    },
  }
}
