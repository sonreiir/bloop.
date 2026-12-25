import { icon } from './art.js'

const colors = [
  '#a06aff', '#45e4c4', '#ff64a4', '#ffda3e', '#53b5ff', '#fc7745',
  '#a1e557', '#fe575f', '#7feaff', '#fff9e2', '#ff92ef', '#7090ff',
]
export const playerColor = (p) => colors[p.slot]

export const orb = `<svg viewBox="0 0 100 90" fill="currentColor" stroke="#1b1042" stroke-width="3.5" stroke-linecap="round" aria-hidden="true">
  <g class="feet">
    <ellipse cx="34" cy="80" rx="13" ry="8"/>
    <ellipse cx="68" cy="80" rx="13" ry="8"/>
  </g>
  <g class="body">
    <circle cx="13" cy="55" r="10"/>
    <circle cx="87" cy="55" r="10"/>
    <circle cx="50" cy="42" r="39"/>
    <path d="M13 38a42 42 0 0 0 73 12A37 37 0 0 1 13 38" fill="#21064e" opacity=".18" stroke="none"/>
    <path d="M26 25q7-10 20-11" stroke="white" opacity=".5" stroke-width="6" fill="none"/>
    <g class="eyes" stroke="none" fill="#1b1042">
      <ellipse cx="47" cy="39" rx="4.7" ry="8"/>
      <ellipse cx="70" cy="39" rx="4.7" ry="8"/>
    </g>
    <path d="M51 53q7 9 14 0" fill="none"/>
  </g>
</svg>`

const getPlayer = (slot) => document.getElementById('avatar-' + slot)

function place(el, { x, y }) {
  const prevX = Number(el.dataset.x)
  if (prevX === x && Number(el.dataset.y) === y) return
  if (prevX) {
    if (prevX !== x) el.classList.toggle('left', x < prevX)
    el.classList.add('walking')
    clearTimeout(el.rest)
    el.rest = setTimeout(() => el.classList.remove('walking'), 130)
  }
  el.dataset.x = x
  el.dataset.y = y
  el.style.left = (100 * x) / 960 + '%'
  el.style.top = (100 * y) / 504 + '%'
  el.style.zIndex = el.classList.contains('self') ? 505 : Math.round(y)
  el.style.setProperty('--space', (200 * Math.min(x, 960 - x)) / 960 + 'cqw')
}

export function updateRoom({ players, me, leader }) {
  const room = document.querySelector('.room')
  for (const el of room.querySelectorAll('.player')) {
    if (!players.some((p) => p.id === el.dataset.id)) el.remove()
  }
  for (const p of players) {
    let el = getPlayer(p.slot)
    if (!el) {
      el = document.createElement('div')
      el.className = 'player'
      el.id = 'avatar-' + p.slot
      el.dataset.id = p.id
      el.style.color = playerColor(p)
      el.style.setProperty('--delay', -p.slot * 0.41 + 's')
      el.innerHTML = `<div class="jumper"><span class="tag">${icon('crown', 'Spielleitung')}<span></span></span><div class="orb">${orb}</div></div>`
      if (p.avatar.x > 480) el.classList.add('left')
      room.append(el)
    }
    el.classList.toggle('self', p.id === me)
    el.classList.toggle('away', !p.online)
    el.querySelector('.tag span').textContent = p.name
    el.classList.toggle('leader', p.id === leader)
    el.title = p.name
    place(el, p.avatar)
  }
}

export function walk(positions) {
  for (const pos of positions) {
    const el = getPlayer(pos.slot)
    if (el) place(el, pos)
  }
}

export function jump(slot) {
  getPlayer(slot)?.querySelector('.jumper').animate(
    [
      { transform: 'translateY(0)', easing: 'ease-out' },
      { transform: 'translateY(-42%)', easing: 'ease-in' },
      { transform: 'translateY(0)' },
    ],
    450,
  )
}

export function setupPad(act) {
  const pad = document.querySelector('.stick')
  const knob = pad.querySelector('.knob')
  const keys = new Set()
  let pointer, timer, direction

  function send() {
    act('move', direction)
  }
  function steer(dx, dy) {
    const length = Math.hypot(dx, dy)
    const scale = length < 0.1 ? 0 : 1 / Math.max(1, length)
    const x = dx * scale, y = dy * scale
    knob.style.transform = `translate(${x * 65}%, ${y * 65}%)`
    direction = { x, y }
    if (!x && !y) {
      if (timer) send()
      clearInterval(timer)
      timer = null
    } else if (!timer) {
      send()
      timer = setInterval(send, 50)
    }
  }
  function reset() {
    pointer = null
    keys.clear()
    steer(0, 0)
  }
  function drag(e) {
    if (pointer !== e.pointerId) return
    const box = pad.getBoundingClientRect()
    const r = box.width / 2
    steer((e.clientX - box.left - r) / (r * 0.6), (e.clientY - box.top - r) / (r * 0.6))
  }
  const listeners = new AbortController()
  const options = { signal: listeners.signal }
  pad.addEventListener('pointerdown', (e) => {
    if (pointer != null || e.button !== 0) return
    pointer = e.pointerId
    pad.setPointerCapture(pointer)
    drag(e)
  }, options)
  pad.addEventListener('pointermove', drag, options)
  function release(e) {
    if (pointer === e.pointerId) reset()
  }
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'])
    pad.addEventListener(type, release, options)
  const hop = document.querySelector('.jump')
  hop.addEventListener('pointerdown', (e) => {
    if (e.button === 0) act('jump')
  }, options)
  hop.addEventListener('click', (e) => {
    if (e.detail === 0) act('jump')
  }, options)
  const arrows = {
    ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1],
  }
  function key(e) {
    if (!Object.hasOwn(arrows, e.key) || pointer != null) return
    if (e.type === 'keydown') {
      if (e.target.closest('select, input, dialog') || e.metaKey || e.altKey || e.ctrlKey) return
      keys.add(e.key)
    } else if (!keys.delete(e.key)) return
    e.preventDefault()
    if (e.repeat) return
    const sum = (axis) => [...keys].reduce((n, k) => n + arrows[k][axis], 0)
    steer(sum(0), sum(1))
  }
  window.addEventListener('blur', reset, options)
  document.addEventListener('visibilitychange', reset, options)
  window.addEventListener('keydown', key, options)
  window.addEventListener('keyup', key, options)
  return () => {
    listeners.abort()
    clearInterval(timer)
    knob.style.transform = ''
  }
}
