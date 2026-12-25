const colors = [
  '#a06aff', '#45e4c4', '#ff64a4', '#ffda3e', '#53b5ff', '#fc7745',
  '#a1e557', '#fe575f', '#7feaff', '#fff9e2', '#ff92ef', '#7090ff',
]
export const playerColor = (p) => colors[p.slot]

// A pocket-sized version of the little devil on the title screen.
export const devil = `<svg viewBox="0 0 100 90" fill="currentColor" stroke="#191426" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
  <path d="M37 69Q6 84 8 55L2 56L9 42L20 54L14 54Q13 70 34 61Z" stroke-width="3"/>
  <g class="feet">
    <path d="M31 70Q23 88 34 88H43Q51 88 44 69Z"/>
    <path d="M58 70Q50 88 62 88H72Q84 88 71 68Z"/>
  </g>
  <g class="body">
    <path d="M30 46Q13 73 38 77Q91 86 76 48Z"/>
    <path d="M36 58Q12 56 18 71Q25 78 35 65M72 57Q95 56 89 71Q81 78 73 64"/>
    <path d="M22 24Q14 15 20 3Q27 14 40 11Q53 7 65 11Q79 13 85 3Q91 15 84 24C111 77 -4 80 22 24Z"/>
    <path d="M18 37Q30 68 75 49Q86 44 87 33C97 70 11 72 18 37" fill="#341347" fill-opacity=".26" stroke="none"/>
    <path d="M30 24L33 22M40 19Q46 16 54 16" stroke="white" opacity=".6" fill="none"/>
    <g fill="#191426" stroke="none" class="eyes">
      <ellipse cx="43" cy="33" rx="3.6" ry="6"/><ellipse cx="71" cy="32" rx="3.6" ry="6"/>
    </g>
    <path d="M31 42l4 -1m42 -1 4 -1" stroke="#ff709f" stroke-width="5"/>
    <path d="M47 43Q57 46 69 41Q61 58 47 43" fill="#191426" stroke-width="2.5"/>
    <path d="M59 44l3 5 3 -6Z" fill="#fffdf4" stroke="none"/>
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
      el.innerHTML = `<div class="jumper"><span class="tag"></span><div class="devil">${devil}</div></div>`
      if (p.avatar.x > 480) el.classList.add('left')
      room.append(el)
    }
    el.classList.toggle('self', p.id === me)
    el.classList.toggle('away', !p.online)
    el.querySelector('.tag').textContent = (p.id === leader ? '★ ' : '') + p.name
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
