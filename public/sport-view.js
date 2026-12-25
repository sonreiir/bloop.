import { sports } from './sports.js'
import { drawField } from './fields.js'
import { frameCount, marks, resetTime } from './bowling.js'
import { playerColor } from './lobby.js'
import { controls } from './sport-controls.js'
import { icon } from './art.js'

function showClock(el, remaining, paused = false) {
  const seconds = Math.max(0, Math.ceil(remaining))
  const text = seconds + ' s'
  if (el.textContent !== text) el.textContent = text
  el.classList.toggle('paused', paused)
  el.classList.toggle('urgent', seconds <= 5 && !paused)
}

function controller(id, elapsed, act, initial) {
  let current = initial.controller
  const pad = document.querySelector('#sport-pad')
  const turn = document.querySelector('#turn')
  const send = (input) => {
    if (elapsed() < 0 || current.done || (input.fire && current.busy)) return false
    act('sport', input)
    return true
  }
  const input = controls(id, send)
  const timer = setInterval(() => send(input.read()), 40)
  function update({ controller: data }) {
    current = data
    const text = data.expired ? 'Zeit abgelaufen' : data.done ? 'Fertig' : data.busy ? (id === 'bowling' ? 'Kugel rollt' : 'Pfeil unterwegs')
      : id === 'bowling' ? 'Frame ' + data.frame + '/' + frameCount + ' · Wurf ' + data.roll
      : id === 'archery' ? '1 Pfeil'
      : 'Tor ' + (data.count + 1) + '/10'
    if (turn.textContent !== text) turn.textContent = text
    pad.classList.toggle('busy', data.busy || data.done)
    if (data.done && !pad.classList.contains('finished')) {
      clearInterval(timer)
      input.stop()
      pad.classList.add('finished')
      pad.inert = true
      pad.querySelector('.gesture').innerHTML = icon(data.expired ? 'clock' : 'circle-check')
      pad.querySelector('strong').textContent = data.expired ? 'Zeit abgelaufen' : id === 'archery' ? 'Pfeil geschossen' : 'Fertig'
      document.querySelector('#hint').textContent = 'Warte auf die Auswertung.'
      document.querySelector('.sensors').hidden = true
      document.querySelector('#sensor').hidden = true
    }
  }
  update(initial)
  return {
    update,
    clock(el, t) {
      el.hidden = current.done || (id === 'archery' && current.busy)
      if (!el.hidden) showClock(el, (current.aimUntil ?? sports[id].seconds) - (current.pausedAt ?? t), current.busy)
    },
    stop() {
      clearInterval(timer)
      input.stop()
    },
  }
}

function bowlingCard() {
  const card = document.createElement('ol')
  card.className = 'frames'
  card.setAttribute('aria-label', 'Bowling-Frames')
  for (let i = 0; i < frameCount; i++) {
    const cell = document.createElement('li')
    cell.innerHTML = `<span>${i + 1}</span><strong></strong>`
    card.append(cell)
  }
  return card
}

function updateCard(card, athlete) {
  const { frames, done, call, count } = athlete
  const key = count + '-' + done
  if (card.dataset.state === key) return
  card.dataset.state = key
  card.setAttribute('aria-label', call || 'Bowling-Frames')
  for (const [i, cell] of Array.from(card.children).entries()) {
    cell.classList.toggle('active', !done && i === frames.length - 1)
    cell.querySelector('strong').textContent = marks(frames[i] || []) || '–'
  }
}

// Animate once per scored roll, independently of the 3D frame rate.
function showCall(el, a, time) {
  const active = a.shot?.hits && (a.streak || a.call === 'Spare')
  if (!active) {
    if (!el.hidden) el.hidden = true
    return
  }
  if (el.dataset.roll === String(a.count)) return
  el.dataset.roll = a.count
  el.classList.toggle('spare', a.call === 'Spare')
  el.classList.toggle('long', a.call.length > 7)
  el.style.setProperty('--since-hit', (a.hitAt - time) + 's')
  el.firstElementChild.textContent = a.call + '!'
  el.hidden = false
}

function screen(state, id) {
  const team = state.players
  const grid = document.querySelector('.fields')
  const cols = team.length <= 2 ? team.length : Math.ceil(team.length / 2)
  grid.style.setProperty('--cols', cols)
  grid.style.setProperty('--rows', Math.ceil(team.length / cols))
  grid.classList.toggle('bowling', id === 'bowling')
  const width = team.length > 6 ? 256 : team.length > 2 ? 448 : 800
  const views = team.map((p, index) => {
    const el = document.createElement('section')
    el.className = 'lane'
    el.style.setProperty('--jersey', playerColor(p))
    const clock = id === 'bowling' ? '<span class="aim-clock" title="Verbleibende Zielzeit"></span>' : ''
    const call = id === 'bowling' ? '<span class="bowling-call" role="status" hidden><strong></strong></span>' : ''
    el.innerHTML = '<div><b></b>' + clock + '<output></output></div><span class="lane-view"><canvas></canvas>' + call + '</span>'
    el.querySelector('b').textContent = p.name
    el.querySelector('b').title = p.name
    const canvas = el.querySelector('canvas')
    canvas.width = width
    canvas.height = width * .75
    const card = id === 'bowling' && bowlingCard()
    if (card) el.append(card)
    grid.append(el)
    return { p, index, el, card, call: el.querySelector('.bowling-call'), clock: el.querySelector('.aim-clock'), color: playerColor(p),
      c: canvas.getContext('2d'), output: el.querySelector('output') }
  })
  let field = state.game.field
  const { range } = state.game
  let scene, stopped = false
  import('./3d/scene.js').then(({ createScene }) => {
    if (stopped) return
    scene = createScene(id, field.seed, range, width, team.length)
    if (scene) grid.dataset.renderer = 'webgl'
  }).catch((error) => console.warn('3D nicht verfügbar. Spiele mit Canvas weiter.', error))
  const ready = document.querySelector('#sport-ready')
  const { unit, max } = sports[id]
  function render(t) {
    ready.hidden = t >= 0
    const activeScene = scene?.available() ? scene : null
    const time = Math.max(field.time, Math.min(t, field.time + 0.07))
    for (const view of views) {
      const { p, el, output, card } = view
      const a = field.athletes[p.slot]
      const text = a.score + '/' + max + (team.length > 4 ? '' : ' ' + unit)
      if (output.value !== text) output.value = text
      if (card) {
        updateCard(card, a)
        showCall(view.call, a, time)
        view.clock.hidden = a.done
        if (!a.done) showClock(view.clock, a.aimUntil - (a.shot?.start ?? Math.max(0, t)), !!a.shot)
      }
      el.classList.toggle('away', !p.online)
      const idle = (t < 0 || id !== 'slalom') && !a.shot && t - a.hitAt > .8
      const settled = a.done && t - a.hitAt > resetTime
      const key = settled ? 'done' + !!activeScene : idle ? [a.x, a.y, a.count, !!activeScene].join() : null
      if (key && key === view.lastFrame) continue
      view.lastFrame = key
      view.pending = a
      activeScene?.draw(view.index, a, time, view.color)
    }
    for (const view of views) {
      if (!view.pending) continue
      drawField(view.c, id, view.pending, time, field.seed, view.color, range, activeScene, view.index)
      view.pending = null
    }
  }
  return {
    render,
    clock(el, t) {
      el.hidden = id === 'bowling' || (id === 'archery' && views.every(({ p }) => {
        const a = field.athletes[p.slot]
        return a.done || a.shot
      }))
      if (!el.hidden) showClock(el, sports[id].seconds - t)
    },
    update(data, players) {
      field = data
      if (players) {
        for (const { p } of views) p.online = players.find((other) => other.id === p.id)?.online
      }
    },
    stop() {
      stopped = true
      scene?.dispose()
    },
  }
}

export function startView(state, game, act) {
  const start = performance.now() + state.start - state.now
  const elapsed = () => (performance.now() - start) / 1000
  const clock = document.querySelector('#sport-clock')
  const view = state.host ? screen(state, game.id) : controller(game.id, elapsed, act, state.game.field)
  const fps = state.host ? (state.players.length > 4 ? 30 : 60) : 5
  let frame, lastTime = -Infinity
  function loop(now) {
    if (now - lastTime >= 1000 / fps) {
      lastTime = now
      const t = elapsed()
      if (t < 0) {
        const label = 'Start in ' + Math.ceil(-t)
        if (clock.textContent !== label) clock.textContent = label
      } else view.clock(clock, t)
      view.render?.(t)
    }
    frame = requestAnimationFrame(loop)
  }
  loop(performance.now())
  return {
    update(data, players) {
      if (data.version === state.version) view.update(data, players)
    },
    stop() {
      cancelAnimationFrame(frame)
      view.stop()
    },
  }
}
