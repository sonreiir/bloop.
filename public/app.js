import { games } from './games.js'
import { hero } from './hero.js'
import { picture } from './art.js'
import { devil, playerColor, setupPad, updateRoom, walk, jump } from './lobby.js'

const $ = (sel) => document.querySelector(sel)
const app = $('#app'),
  modal = $('#dialog')
const socket = io()
let state,
  info,
  lastKey,
  toast,
  session = JSON.parse(sessionStorage.dtm || 'null')
const invite = new URLSearchParams(location.search).get('code')?.toUpperCase()
if (invite) session = null
const escape = (s) =>
  String(s ?? '').replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  )
const paths = {
  help: '<circle cx="12" cy="12" r="9.5"/><path d="M9 9a3 3 0 1 1 5 2l-2 2v.6m0 3.2v.1"/>',
  full: '<path d="M8 3H3v5m13-5h5v5M3 16v5h5m8 0h5v-5"/>',
  tv: '<rect x="2" y="3" width="20" height="14" rx="3"/><path d="M8 21h8M12 17v4"/>',
  phone: '<rect x="5.5" y="1.5" width="13" height="21" rx="2.6"/><path d="M11 19h2"/>',
  next: '<path d="M4 12h16m-7-7 7 7-7 7"/>',
  prev: '<path d="M20 12H4m7-7-7 7 7 7"/>',
  close: '<path d="M5 5l14 14m0-14L5 19"/>',
  leave: '<path d="M10 3H4v18h6m-1-9h13m-5-5 5 5-5 5"/>',
  play: '<path d="M6 3l14 9-14 9Z" fill="currentColor"/>',
  people: '<circle cx="9" cy="7" r="4"/><path d="M2 21v-2a7 6 0 0 1 14 0v2ZM16 4a4 4 0 0 1 0 7m3 3q4 2 3 7"/>',
  up: '<path d="m4 12 8-8 8 8m-16 8 8-8 8 8" stroke-width="4"/>',
  shuffle: '<path d="M3 6h3c5 0 7 12 12 12h3m-3-3 3 3-3 3M3 18h3q2 0 4-3m4-6q2-3 4-3h3m-3-3 3 3-3 3"/>',
  games: '<path d="M6 3h12v5a6 6 0 1 1-12 0ZM6 5H2q0 7 5 6m11-6h4q0 7-5 6m-5 3v6m-5 1h10"/>',
}
const icon = (k) =>
  `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[k]}</svg>`
const button = (act, content, cls = '', attrs = '') =>
  `<button data-do="${act}" class="${cls}" ${attrs}>${content}</button>`
const circle = (act, title) =>
  button(act, icon(act), 'circle', `title="${title}" aria-label="${title}"`)
const find = (id) => games.find((g) => g.id === id)
const mix = { name: 'Party-Mix', id: 'mix', info: 'Zufällige Spiele für eure Gruppengröße.', min: 1 }
function header(room = false) {
  return `<header><div class="brand"><img src="/pad.svg" alt="">Don't Tell Mom</div>
 <nav>${room ? circle('leave', 'Raum verlassen') : ''}
 ${button('help', icon('help') + '<span>So geht’s</span>', 'help', 'aria-label="So geht’s"')}
 ${circle('full', 'Vollbild')}</nav></header>`
}
const doodles = `<svg class="doodles" viewBox="0 0 1240 460" fill="none" stroke="#241934" stroke-width="4" stroke-linecap="round" stroke-linejoin="round">
 <path d="M174 75l36 21-40 29 18 10-76 48 35-48-19-9Z" fill="#ffdb3d"/>
 <path d="M43 280q52-63 81-26t-7 41q-31 0-5-40t89-17" stroke-dasharray="9 12" stroke-width="4"/>
 <path d="M185 217l29 16-28 15M1008 249q13-34 30-3t32-1 35 1 36-9" stroke-width="6"/>
 <path d="M1026 61l16 30 33 4-24 23 5 33-30-16-30 16 6-34-25-22 34-4Z" fill="#ff88ba" transform="rotate(15 1026 106)"/>
 <path d="M962 82l-15-4m23-12-11-12m104 92 13 12" />
 <path d="M168 313q5 29 25 31-22 4-25 32-4-29-24-32 21-4 24-31ZM1130 40q2 18 16 21-15 3-16 21-3-18-17-21 14-3 17-21Z" fill="#fffdf3"/>
 <path d="M1070 310q4 23 21 25-18 4-21 26-4-22-21-26 19-4 21-25Z" fill="#ffdc48"/>
 <path d="M74 60l9 23m196 101-6 14m884 174-10 15m-95-226-13 9M138 371l14 8" stroke="#7952c6" stroke-width="8"/>
</svg>`
function home() {
  lastKey = null
  app.innerHTML =
    header() +
    `<main class="home">
 <section class="intro">${doodles}${hero}
 <p>Ein Bildschirm. Eure Handys. Pures Chaos.</p>
 <div class="actions">${button('create', icon('tv') + 'Raum erstellen', 'yellow big')}${button('join', icon('phone') + 'Raum beitreten', 'big')}</div>
 </section>
 <section class="library"><div class="row"><h2>Minispiele <span class="badge">${games.length}</span></h2><nav>${circle('prev', 'Vorherige Spiele')}${circle('next', 'Weitere Spiele')}</nav></div>
 <div class="cards">${games.map((g) => button('info:' + g.id, `<div class="rays"></div>${picture(g.id)}<strong>${g.name}</strong>`, 'card', `style="--color:${g.color}"`)).join('')}</div>
 </section></main>`
}
function show(html) {
  if ($('#notice')) document.body.append($('#notice'))
  modal.innerHTML = circle('close', 'Schließen') + html
  modal.showModal()
}
function help() {
  show(`<h2>So geht’s</h2><ol>
 <li><b>Raum erstellen</b>Öffnet diese Seite am Fernseher oder Laptop und erstellt einen Raum.</li>
 <li><b>Handys verbinden</b>Scannt den QR-Code oder gebt auf dieser Seite den Raumcode ein. Spielt mit bis zu 12 Leuten im selben Raum.</li>
 <li><b>In der Lobby</b>Bewegt eure Figuren mit dem Steuerknüppel auf dem Handy oder den Pfeiltasten. Mit „Hüpfen“ könnt ihr die anderen begrüßen.</li>
 <li><b>Loslegen</b>Wählt ein Spiel oder den Party-Mix. Der Host und das erste Handy steuern die Runden. Alle spielen auf dem Handy, der Bildschirm zeigt die Aufgaben und Punkte.</li>
 </ol>${button('close', 'Alles klar!', 'yellow wide')}`)
}
function join(code = '') {
  show(`<h2>Raum beitreten</h2><form>
 <label>Raumcode<input name="code" placeholder="ABCD" value="${escape(code)}" maxlength="4" required pattern="[A-Za-z]{4}" autocapitalize="characters" autocomplete="off"></label>
 <label>Dein Name<input name="nick" placeholder="Spitzname" maxlength="16" required autocomplete="nickname"></label>
 <button class="yellow wide">Beitreten ${icon('next')}</button></form>`)
  const form = modal.querySelector('form')
  form[code ? 'nick' : 'code'].focus()
  form.onsubmit = (e) => {
    e.preventDefault()
    enter({ code: form.code.value.toUpperCase(), name: form.nick.value })
  }
}
function notice(msg) {
  clearTimeout(toast)
  const el = $('#notice')
  ;(modal.open ? modal : document.body).append(el)
  el.textContent = msg
  toast = setTimeout(() => (el.textContent = ''), 3000)
}
modal.onclose = () => {
  if ($('#notice')) document.body.append($('#notice'))
}
modal.onclick = (e) => {
  if (e.target === modal && !modal.matches(':hover')) modal.close()
}
function enter(data) {
  if (!socket.connected) return notice('Verbindung wird aufgebaut …')
  socket.emit('enter', data)
}
function act(type, value) {
  if (socket.connected && state) socket.emit('action', { type, value, version: state.version })
}
const answer = (value) => act('answer', value)
const control = () => state.host || state.me === state.leader
function party() {
  const { players, leader } = state
  return `<div class="party">${players.map((p) => `<div class="player ${p.online ? '' : 'away'}"><i style="background:${playerColor(p)}">${escape(p.name.slice(0, 1).toUpperCase())}</i>${escape(p.name)} ${leader === p.id ? '★' : ''}${p.done ? ' ✓' : ''}</div>`).join('') || '<p>Warte auf Mitspieler …</p>'}</div>`
}
function lobby() {
  const { host, code, players, me } = state
  const self = players.find((p) => p.id === me)
  return `<main class="lobby ${host ? 'tv' : 'remote'}">
 <section class="lounge">
   <div class="row">
     <h2>Lobby <span class="badge">${icon('people')} <span id="online"></span></span></h2>
     ${host ? `<span class="tip">${icon('phone')} Mit dem Handy herumlaufen</span>` : `<div>Raum <span class="code">${code}</span></div>`}
   </div>
   <div class="room" aria-label="Spieler in der Lobby"></div>
 </section>
 ${host ? `<section class="panel joinbox">
    <h3>Raumcode</h3><div class="code">${code}</div>
    <div id="qr"></div><p>QR-Code scannen oder<br>Raumcode eingeben</p>
  </section>` : `<section class="gamepad">
    <div class="identity"><span style="color:${playerColor(self)}">${devil}</span>${escape(self.name)}</div>
    <div class="pad-buttons">
      <div class="stick" role="group" aria-label="Zum Laufen ziehen oder Pfeiltasten drücken">
        <i></i><i></i><i></i><i></i><div class="knob"></div>
      </div>
      <button class="jump">${icon('up')}Hüpfen</button>
    </div>
  </section>`}
 <section class="panel settings"></section>
 </main>`
}
function updateLobby() {
  const { players, host, count, choice } = state
  const game = find(choice) || mix
  const n = players.filter((p) => p.online).length
  $('#online').textContent = n + '/12'
  updateRoom(state)
  const info = `${game.info} ${['draw', 'joke'].includes(choice) ? 'Zu zweit stimmt der Host ab.' : ''}`
  const rounds = count === 1 ? '1 Runde' : count + ' Runden'
  $('.settings').innerHTML = control()
    ? `<label>Spiel<select id="choice">${[mix, ...games].map((g) => `<option value="${g.id}" ${choice === g.id ? 'selected' : ''}>${g.name}</option>`).join('')}</select></label>
       <div>Runden<div class="counts">${[1, 3, 5, 8, 10].map((v) => button('count:' + v, v, count === v ? 'yellow' : '')).join('')}</div></div>
       ${button('start', icon('play') + 'Party starten', 'yellow big', n < game.min ? 'disabled' : '')}
       <p>${info}</p>
       <small>${n < game.min ? 'Mindestens ' + game.min + ' Spieler erforderlich' : host ? '★ Das erste Handy steuert mit.' : '★ Du steuerst die Party mit.'}</small>`
    : `<h3>${game.name} · ${rounds}</h3><p>${info}</p><b>Warte auf den Start …</b>`
  if ($('#choice')) $('#choice').onchange = (e) => act('choice', e.target.value)
}
function qr() {
  if ($('#qr') && info)
    $('#qr').innerHTML =
      `<img alt="QR-Code zum Beitreten" src="${info.qr}"><strong>${escape(info.url)}</strong>`
}
const colors = ['#ff879e', '#6ddafa', '#ffc946', '#74e2a4']
function keys(seq) {
  return `<div class="seq">${seq.map((v) => `<i style="background:${colors[v]}">${'●▲★◆'[v]}</i>`).join('')}</div>`
}
function choices(items, disabled = false) {
  return `<div class="options">${items.map((v, i) => button('answer:' + i, v, 'option', `style="background:${colors[i % 4]}" ${disabled ? 'disabled' : ''}`)).join('')}</div>`
}
function entry(e) {
  return state.game.id === 'draw'
    ? `<img class="drawing" src="${escape(e.value)}" alt="Zeichnung">`
    : escape(e.value)
}
function controller() {
  const { game: g, phase, players, host, me } = state
  if (phase === 'vote') {
    const eligible = players.length === 2 ? host : !host
    return `<h3>${players.length === 2 ? 'Der Host wählt den Favoriten!' : 'Wählt euren Favoriten!'}</h3>
   <div class="options">${g.entries.map((e, i) => button('answer:' + i, entry(e), 'option', !eligible || e.author === me || g.done ? 'disabled' : '')).join('')}</div>${g.done ? '<p>Abgestimmt ✓</p>' : ''}`
  }
  if (host) {
    if (g.options) return choices(g.options.map(escape), true)
    if (g.id === 'memory') return `<div id="sequence">${keys(g.sequence || [])}</div>`
    if (g.id === 'tap') return '<div id="race"></div>'
    if (g.id === 'react') return '<h2 class="signal">Warten …</h2>'
    return `<div class="single">${picture(g.id)}</div>`
  }
  if (g.done && g.id !== 'tap')
    return `<h2 class="sent">${g.id === 'react' && g.own === -1 ? 'Fehlstart!' : 'Eingeloggt ✓'}</h2><p>Schau zum Bildschirm.</p>`
  if (g.options) return choices(g.options.map(escape))
  if (['word', 'guess', 'joke'].includes(g.id)) {
    return `<form id="answer"><input required aria-label="Antwort" placeholder="Deine Antwort" autocomplete="off" ${g.id === 'guess' ? 'type="number" step="any" inputmode="decimal"' : 'maxlength="100"'}><button class="wide yellow">Abschicken</button></form>`
  }
  if (g.id === 'draw')
    return `<canvas width="440" height="330"></canvas><div class="row">${button('clear', 'Löschen')}${button('send', 'Abgeben', 'yellow')}</div>`
  if (g.id === 'memory')
    return (
      '<div id="memo">Schau zum Bildschirm!</div><div id="repeat" hidden>' +
      choices(['●', '▲', '★', '◆']) +
      '</div>'
    )
  return button(
    'buzzer',
    g.id === 'tap'
      ? 'TAP! <span id="taps">' + (g.own || 0) + '</span>'
      : g.id === 'time'
        ? 'Stopp <span id="watch"></span>'
        : 'Warten …',
    'buzzer ' + (g.id === 'react' ? 'signal' : 'yellow'),
  )
}
function results() {
  const {
    result: { results, reveal },
    game,
    index,
    count,
    players,
  } = state
  const final = index === count - 1
  const winners = results
    .filter((p) => p.score === results[0].score && p.score)
    .map((p) => escape(p.name))
    .join(' & ')
  return `<section class="panel results"><h2>${final ? (winners ? winners + (winners.includes(' &amp; ') ? ' gewinnen gemeinsam!' : ' gewinnt!') : 'Gleichstand!') : 'Punktestand'}</h2>
 ${Array.isArray(reveal) ? keys(reveal) : reveal !== undefined ? `<h3>${game.entries ? '' : 'Auflösung · '}${escape(reveal)}</h3>` : ''}
 ${game.entries ? `<div class="gallery">${game.entries.map((e) => `<div>${entry(e)}<small>${escape(players.find((p) => p.id === e.author)?.name)}</small></div>`).join('')}</div>` : ''}
 ${results.map((p, i) => `<div class="score ${p.id === state.me ? 'mine' : ''}"><b>${results.findIndex((x) => x.score === p.score) + 1}. ${escape(p.name)}</b><span>${escape(p.detail)}</span><em>+${p.points}</em><strong>${p.score}</strong></div>`).join('')}
 ${control() ? button(final ? 'lobby' : 'advance', (final ? 'Zur Lobby' : 'Nächste Runde') + icon('next'), 'yellow wide') : '<p>Warte auf den Host …</p>'}</section>`
}
let removePad,
  offset = 0,
  sequence = [],
  drawing = false
function cleanupPad() {
  removePad?.()
  removePad = null
}
function render(s) {
  state = s
  offset = s.now - Date.now()
  const key = [s.code, s.version, s.me, s.phase === 'results' ? s.leader : null, s.game?.done].join()
  const changed = key !== lastKey
  if (changed) {
    cleanupPad()
    modal.close()
    window.scrollTo(0, 0)
    lastKey = key
    sequence = []
  }
  if (s.phase === 'lobby') {
    if (changed) {
      app.innerHTML = header(true) + lobby()
      qr()
    }
    if (!s.host && !removePad) removePad = setupPad(act)
    updateLobby()
    return
  }
  if (changed) {
    const g = find(s.game.id)
    app.innerHTML =
      header(true) +
      `<main class="stage ${s.host ? 'tv' : 'remote'}">
   <div class="topline"><b>${g.name}</b> · Runde ${s.index + 1}/${s.count}</div>
   ${
     s.phase === 'results'
       ? results()
       : `<section class="panel board" style="--color:${g.color}">
     <div id="clock"></div>
     <div id="ready">${picture(g.id)}<h2>${g.name}</h2><p>${g.info}</p></div>
     <div id="playing" hidden><h1>${escape(s.game.question)}</h1>${controller()}</div>
     <div id="progress"></div>
   </section>
   ${button('skip', 'Runde beenden', 'minor', control() ? '' : 'hidden')}`
   }
   </main>`
    if ($('#answer'))
      $('#answer').onsubmit = (e) => {
        e.preventDefault()
        const el = $('#answer input')
        answer(el.type === 'number' ? el.valueAsNumber : el.value)
      }
    if ($('#race')) race({})
    if ($('canvas')) setupCanvas()
    if ($('.buzzer')) {
      $('.buzzer').onpointerdown = (e) => {
        if (e.isPrimary && e.button === 0) answer(1)
      }
      $('.buzzer').onclick = (e) => {
        if (e.detail === 0) answer(1)
      }
    }
    tick()
  }
  if ($('.minor')) $('.minor').hidden = !control()
  if ($('#progress')) $('#progress').innerHTML = s.host && s.game.id !== 'tap' ? party() : ''
}
function tick() {
  if (!state || !$('#clock')) return
  const now = Date.now() + offset,
    t = now - state.start
  const clock = $('#clock')
  const label =
    t < 0
      ? Math.ceil(-t / 1000) + ''
      : state.game.id === 'time'
        ? '? s'
        : Math.max(0, Math.ceil((state.end - now) / 1000)) + ' s'
  if (clock.textContent !== label) clock.textContent = label
  $('#ready').hidden = t >= 0
  $('#playing').hidden = t < 0
  if (t < 0) return
  if ($('.signal:not(.go)') && t >= state.game.delay) {
    $('.signal').classList.add('go')
    $('.signal').textContent = 'JETZT!'
  }
  if ($('#watch')) $('#watch').textContent = t < 1000 ? (t / 1000).toFixed(2) : '…'
  if (t >= 5000) {
    if ($('#sequence .seq')) $('#sequence').textContent = 'Jetzt auf dem Handy wiederholen!'
    if ($('#repeat') && $('#repeat').hidden) {
      $('#memo').textContent = 'Reihenfolge eingeben'
      $('#repeat').hidden = false
    }
  }
}
setInterval(tick, 32)
function setupCanvas() {
  const c = $('canvas'),
    ctx = c.getContext('2d')
  ctx.lineWidth = 6
  ctx.lineCap = ctx.lineJoin = 'round'
  ctx.strokeStyle = '#191426'
  function point(e) {
    const b = c.getBoundingClientRect()
    return [((e.clientX - b.left) * c.width) / b.width, ((e.clientY - b.top) * c.height) / b.height]
  }
  c.onpointerdown = (e) => {
    c.setPointerCapture(e.pointerId)
    drawing = true
    ctx.beginPath()
    ctx.moveTo(...point(e))
    c.onpointermove(e)
  }
  c.onpointermove = (e) => {
    if (drawing) {
      ctx.lineTo(...point(e))
      ctx.stroke()
    }
  }
  c.onpointerup = c.onpointercancel = () => (drawing = false)
}
document.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-do]')
  if (!btn) return
  const [k, v] = btn.dataset.do.split(':')
  switch (k) {
    case 'create':
      enter({ create: true, choice: v })
      break
    case 'join':
      join()
      break
    case 'close':
      modal.close()
      break
    case 'help':
      help()
      break
    case 'full':
      if (document.fullscreenElement) document.exitFullscreen()
      else if (document.documentElement.requestFullscreen)
        document.documentElement.requestFullscreen().catch(() => notice('Vollbild nicht verfügbar.'))
      else notice('Vollbild wird hier nicht unterstützt.')
      break
    case 'prev':
    case 'next': {
      const c = $('.cards'),
        max = c.scrollWidth - c.clientWidth
      const dir = k === 'next' ? 1 : -1
      const x =
        dir > 0 && c.scrollLeft >= max - 2
          ? 0
          : dir < 0 && c.scrollLeft < 2
            ? max
            : c.scrollLeft +
              dir *
                ($('.card').offsetWidth + 20) *
                Math.max(1, Math.floor(c.clientWidth / ($('.card').offsetWidth + 20)))
      c.scrollTo({ left: x, behavior: 'smooth' })
      break
    }
    case 'info': {
      const g = find(v)
      show(
        `<div class="preview" style="--color:${g.color}">${picture(v)}</div><h2>${g.name}</h2><b>${g.category} · ${g.min}–12 Spieler</b><p>${g.info} ${['draw', 'joke'].includes(v) ? 'Bei zwei Spielern entscheidet der Host.' : ''}</p>${button('create:' + v, icon('tv') + 'Raum erstellen', 'yellow wide')}`,
      )
      break
    }
    case 'count':
      act('count', Number(v))
      break
    case 'start':
      act('start')
      break
    case 'advance':
      act('next')
      break
    case 'lobby':
      act('lobby')
      break
    case 'skip':
      show(
        '<h2>Früher beenden?</h2><p>Alle bisherigen Antworten werden gewertet.</p>' +
          button('finish', 'Jetzt auswerten', 'wide yellow') +
          button('lobby', 'Spiel abbrechen und zur Lobby', 'wide'),
      )
      break
    case 'finish':
      act('finish')
      break
    case 'leave':
      show(
        '<h2>' +
          (state.host ? 'Raum für alle schließen?' : 'Raum verlassen?') +
          '</h2>' +
          button('bye', 'Ja, verlassen', 'wide yellow') +
          button('close', 'Weiterspielen', 'wide'),
      )
      break
    case 'bye':
      socket.emit('leave')
      break
    case 'answer':
      if (state.game.id === 'memory') {
        sequence.push(Number(v))
        $('#memo').innerHTML = keys(sequence)
        if (sequence.length === 6) answer(sequence)
      } else answer(Number(v))
      break
    case 'send':
      answer($('canvas').toDataURL())
      break
    case 'clear':
      $('canvas').getContext('2d').clearRect(0, 0, 440, 330)
      break
  }
})
socket.on('connect', () => {
  $('#offline').hidden = true
  if (session) enter(session)
})
socket.on('disconnect', () => {
  cleanupPad()
  $('#offline').hidden = false
})
socket.on('joined', (data) => {
  session = data
  sessionStorage.dtm = JSON.stringify(data)
  history.replaceState(null, '', '/')
  modal.close()
  if (data.host)
    fetch('/join-info?code=' + data.code + '&origin=' + encodeURIComponent(location.origin))
      .then((r) => r.json())
      .then((i) => {
        info = i
        qr()
      })
      .catch(() => notice('QR-Code nicht verfügbar. Bitte Raumcode nutzen.'))
})
socket.on('state', render)
socket.on('walk', walk)
socket.on('jump', jump)
function race(taps) {
  const board = $('#race')
  if (!board) return
  const max = Math.max(30, ...Object.values(taps))
  board.innerHTML = state.players
    .map((p) => {
      const n = taps[p.id] || 0
      return `<div class="runner"><b>${escape(p.name)}</b><div><div style="width:${(100 * n) / max}%;background:${playerColor(p)}"></div></div><b>${n}</b></div>`
    })
    .join('')
}
socket.on('race', race)
socket.on('taps', (n) => {
  if ($('#taps')) $('#taps').textContent = n
})
socket.on('notice', notice)
socket.on('closed', () => {
  cleanupPad()
  modal.close()
  delete sessionStorage.dtm
  session = state = info = null
  home()
  notice('Raum verlassen oder geschlossen.')
})
home()
if (invite) join(invite)
