import { games } from './games.js'
import { decorations, wordmark } from './hero.js'
import { icon, picture, shapes, filmClues } from './art.js'
import { orb, playerColor, setupPad, updateRoom, walk, jump } from './lobby.js'
import { startView } from './sport-view.js'

const $ = (sel) => document.querySelector(sel)
const app = $('#app'),
  modal = $('#dialog')
const socket = io()
let state,
  info,
  lastKey,
  toast,
  session = JSON.parse(sessionStorage.getItem('bloop.') || sessionStorage.dtm || 'null')
const invite = new URLSearchParams(location.search).get('code')?.toUpperCase()
if (invite) session = null
const escape = (s) =>
  String(s ?? '').replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  )
const button = (act, content, cls = '', attrs = '') =>
  `<button data-do="${act}" class="${cls}" ${attrs}>${content}</button>`
const circle = (act, title) =>
  button(act, icon(act), 'circle', `title="${title}" aria-label="${title}"`)
const find = (id) => games.find((g) => g.id === id)
const mix = { name: 'Party-Mix', id: 'mix', info: 'Zufällige Spiele für eure Gruppengröße.', min: 1 }
function header(room = false) {
  return `<header><div class="brand">${room ? wordmark : icon('people') + '1–12 Spieler'}</div>
 <nav>${room ? circle('leave', 'Raum verlassen') : ''}
 ${button('help', icon('help') + '<span>So geht’s</span>', 'help', 'aria-label="So geht’s"')}
 ${circle('full', 'Vollbild')}</nav></header>`
}
function home() {
  lastKey = null
  app.innerHTML =
    header() +
    `<main class="home">
 <section class="intro">
   ${decorations}
   <h1>${wordmark}</h1>
   <p>Eure Handys sind die Controller.</p>
   <div class="actions">${button('create', icon('tv') + 'Raum erstellen', 'primary big')}${button('join', icon('phone') + 'Raum beitreten', 'big')}</div>
 </section>
 <section class="library">
   <div class="row"><nav class="tabs">${['Alle Spiele', 'Sport', 'Party'].map((tab, i) => button('tab:' + i, icon(['layout-grid', 'trophy', 'confetti'][i]) + tab, '', 'aria-pressed="' + !i + '"')).join('')}</nav>
   <nav class="paging">${circle('prev', 'Vorherige Spiele')}${circle('next', 'Weitere Spiele')}</nav></div>
   <div class="cards"></div>
 </section></main>`
  showGames(0)
}
function showGames(tab) {
  const gamesInTab = games.filter((g) => !tab || (g.category === 'Sport') === (tab === 1))
  document.querySelectorAll('.tabs button').forEach((el, i) => el.setAttribute('aria-pressed', i === tab))
  const cards = $('.cards')
  cards.innerHTML = gamesInTab.map((g) =>
    button('info:' + g.id, `${picture(g.id)}<strong>${g.name}</strong>`, 'card', `style="--color:${g.color}"`),
  ).join('')
  cards.scrollLeft = 0
  $('.paging').hidden = cards.scrollWidth <= cards.clientWidth
}
window.addEventListener('resize', () => {
  const cards = $('.cards')
  if (cards) $('.paging').hidden = cards.scrollWidth <= cards.clientWidth
})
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
 <li><b>Sport</b>Schaut zum großen Bildschirm und steuert mit dem Handy. Tippt auf „Neigen aktivieren“ und haltet es ruhig. „Zentrieren“ setzt die Mitte neu. Zum Bowlen das Handy festhalten und kurz nach vorn schieben. Alternativ per Touch steuern und hochwischen.</li>
 <li><b>Loslegen</b>Wählt ein Spiel oder den Party-Mix. Der Host und das erste Handy steuern die Runden. Alle spielen auf dem Handy, der Bildschirm zeigt die Aufgaben und Punkte.</li>
 </ol>${button('close', 'Alles klar!', 'primary wide')}`)
}
function join(code = '') {
  show(`<h2>Raum beitreten</h2><form>
 <label>Raumcode<input name="code" placeholder="ABCD" value="${escape(code)}" maxlength="4" required pattern="[A-Za-z]{4}" autocapitalize="characters" autocomplete="off"></label>
 <label>Dein Name<input name="nick" placeholder="Spitzname" maxlength="16" required autocomplete="nickname"></label>
 <button class="primary wide">Beitreten ${icon('next')}</button></form>`)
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
  return `<div class="party">${players.map((p) => `<div class="player ${p.online ? '' : 'away'}"><i style="background:${playerColor(p)}">${escape(p.name.slice(0, 1).toUpperCase())}</i>${escape(p.name)} ${leader === p.id ? icon('crown', 'Spielleitung') : ''}${p.done ? icon('check', 'Fertig') : ''}</div>`).join('') || '<p>Warte auf Mitspieler …</p>'}</div>`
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
    <div class="identity"><span style="color:${playerColor(self)}">${orb}</span>${escape(self.name)}</div>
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
       <div>Runden<div class="counts">${[1, 3, 5, 8, 10].map((v) => button('count:' + v, v, count === v ? 'primary' : '')).join('')}</div></div>
       ${button('start', icon('play') + 'Party starten', 'primary big', n < game.min ? 'disabled' : '')}
       <p>${info}</p>
       <small>${n < game.min ? 'Mindestens ' + game.min + ' Spieler erforderlich' : icon('crown') + (host ? 'Das erste Handy steuert mit.' : 'Du steuerst die Party mit.')}</small>`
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
  return `<div class="seq">${seq.map((v) => `<i style="background:${colors[v]}">${shapes[v]}</i>`).join('')}</div>`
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
   <div class="options">${g.entries.map((e, i) => button('answer:' + i, entry(e), 'option', !eligible || e.author === me || g.done ? 'disabled' : '')).join('')}</div>${g.done ? `<p>Abgestimmt ${icon('check')}</p>` : ''}`
  }
  if (host) {
    if (g.options) return choices(g.options.map(escape), true)
    if (g.id === 'memory') return `<div id="sequence">${keys(g.sequence || [])}</div>`
    if (g.id === 'tap') return '<div id="race"></div>'
    if (g.id === 'react') return '<h2 class="signal">Warten …</h2>'
    return `<div class="single">${picture(g.id)}</div>`
  }
  if (g.done && g.id !== 'tap')
    return `<h2 class="sent">${g.id === 'react' && g.own === -1 ? 'Fehlstart!' : 'Eingeloggt ' + icon('check')}</h2><p>Schau zum Bildschirm.</p>`
  if (g.options) return choices(g.options.map(escape))
  if (['word', 'guess', 'joke'].includes(g.id)) {
    return `<form id="answer"><input required aria-label="Antwort" placeholder="Deine Antwort" autocomplete="off" ${g.id === 'guess' ? 'type="number" step="any" inputmode="decimal"' : 'maxlength="100"'}><button class="wide primary">Abschicken</button></form>`
  }
  if (g.id === 'draw')
    return `<canvas width="440" height="330"></canvas><div class="row">${button('clear', 'Löschen')}${button('send', 'Abgeben', 'primary')}</div>`
  if (g.id === 'memory')
    return (
      '<div id="memo">Schau zum Bildschirm!</div><div id="repeat" hidden>' +
      choices(shapes) +
      '</div>'
    )
  return button(
    'buzzer',
    g.id === 'tap'
      ? 'TAP! <span id="taps">' + (g.own || 0) + '</span>'
      : g.id === 'time'
        ? 'Stopp <span id="watch"></span>'
        : 'Warten …',
    'buzzer ' + (g.id === 'react' ? 'signal' : 'primary'),
  )
}
function rangeInfo(range) {
  if (!range) return ''
  const { distance, wind } = range
  const direction = wind < 0 ? 'links' : 'rechts'
  const speed = Math.abs(wind).toLocaleString('de-DE')
  return `<div class="range-info">
    <div>${icon('ruler-2')}<span>Distanz<b>${distance} m</b></span></div>
    <div class="wind">${icon(wind < 0 ? 'prev' : 'next')}<span>Wind nach ${direction}<b>${speed} m/s</b></span></div>
  </div>`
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
  return `<section class="panel results"><h2>${final ? (winners ? winners + (winners.includes(' &amp; ') ? ' gewinnen gemeinsam!' : ' gewinnt!') : players.length === 1 ? 'Keine Punkte' : 'Gleichstand!') : 'Punktestand'}</h2>
 ${rangeInfo(game.range)}
 ${Array.isArray(reveal) ? keys(reveal) : reveal !== undefined ? `<h3>${game.entries ? '' : 'Auflösung · '}${escape(reveal)}</h3>` : ''}
 ${game.entries ? `<div class="gallery">${game.entries.map((e) => `<div>${entry(e)}<small>${escape(players.find((p) => p.id === e.author)?.name)}</small></div>`).join('')}</div>` : ''}
 <div class="score-labels"><span>Spieler</span><span>${game.id === 'bowling' ? 'Bowling' : game.field ? 'Treffer' : 'Ergebnis'}</span><span>Runde</span><span>Gesamt</span></div>
 ${results.map((p) => `<div class="score ${p.id === state.me ? 'mine' : ''}"><b style="--jersey:${playerColor(players.find((x) => x.id === p.id))}">${results.findIndex((x) => x.score === p.score) + 1}. ${escape(p.name)}</b><span>${escape(p.detail)}</span><em>+${p.points}</em><strong>${p.score}</strong></div>`).join('')}
 ${control() ? button(final ? 'lobby' : 'advance', (final ? 'Zur Lobby' : 'Nächste Runde') + icon('next'), 'primary wide') : '<p>Warte auf den Host …</p>'}</section>`
}
function sportBoard(game) {
  const self = state.players.find((p) => p.id === state.me)
  return `<section class="sport">
    <div class="sport-title"><h1>${game.name}</h1>
      <span>Runde ${state.index + 1}/${state.count}</span><b id="sport-clock"></b></div>
    ${state.host ? `${rangeInfo(state.game.range)}<div class="fields"></div><div id="sport-ready">${game.info}</div>` : `
      <div class="pad-identity" style="--jersey:${playerColor(self)}">
        <b>${escape(self.name)}</b><span id="turn"></span>
      </div>
      <div id="sport-pad" role="group" aria-describedby="hint" aria-label="Steuerfläche">
        <span class="gesture"></span><strong></strong>
        <span class="watch-tv">${icon('tv')} Blick zum Bildschirm</span>
      </div>
      <p id="hint"></p><div class="sensors">
      <button id="tilt" class="primary">Neigen aktivieren</button>
      <button id="center" hidden>Zentrieren</button></div>
      <div id="sensor" role="status"></div>`}
    ${button('skip', 'Runde beenden', 'minor', control() ? '' : 'hidden')}
  </section>`
}
let removePad,
  sportView,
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
    sportView?.stop()
    sportView = null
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
       : s.game.field ? sportBoard(g)
       : `<section class="panel board" style="--color:${g.color}">
     <div id="clock"></div>
     <div id="ready">${picture(g.id)}<h2>${g.name}</h2><p>${g.info}</p></div>
     <div id="playing" hidden><h1>${s.game.id === 'emoji' ? filmClues(s.game.question) : escape(s.game.question)}</h1>${controller()}</div>
     <div id="progress"></div>
   </section>
   ${button('skip', 'Runde beenden', 'minor', control() ? '' : 'hidden')}`
   }
   </main>`
    if ($('.sport')) {
      $('.topline').remove()
      sportView = startView(s, g, act)
    }
    if ($('#answer'))
      $('#answer').onsubmit = (e) => {
        e.preventDefault()
        const el = $('#answer input')
        answer(el.type === 'number' ? el.valueAsNumber : el.value)
      }
    if ($('#race')) race({})
    if ($('#playing canvas')) setupCanvas()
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
  if (sportView) sportView.update(s.game.field, s.players)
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
    case 'tab':
      showGames(Number(v))
      break
    case 'prev':
    case 'next': {
      const c = $('.cards'),
        max = c.scrollWidth - c.clientWidth
      const dir = k === 'next' ? 1 : -1
      const step = $('.card').offsetWidth + parseFloat(getComputedStyle(c).gap)
      const x =
        dir > 0 && c.scrollLeft >= max - 2
          ? 0
          : dir < 0 && c.scrollLeft < 2
            ? max
            : c.scrollLeft +
              dir *
                step * Math.max(1, Math.round(c.clientWidth / step))
      c.scrollTo({ left: x, behavior: 'smooth' })
      break
    }
    case 'info': {
      const g = find(v)
      show(
        `<div class="preview" style="--color:${g.color}">${picture(v)}</div><h2>${g.name}</h2><b>${g.category} · ${g.min}–12 Spieler</b><p>${g.info} ${['draw', 'joke'].includes(v) ? 'Bei zwei Spielern entscheidet der Host.' : ''}</p>${button('create:' + v, icon('tv') + 'Raum erstellen', 'primary wide')}`,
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
          button('finish', 'Jetzt auswerten', 'wide primary') +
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
          button('bye', 'Ja, verlassen', 'wide primary') +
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
  sessionStorage.setItem('bloop.', JSON.stringify(data))
  delete sessionStorage.dtm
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
socket.on('field', (data) => sportView?.update(data))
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
  sportView?.stop()
  sportView = null
  modal.close()
  sessionStorage.removeItem('bloop.')
  delete sessionStorage.dtm
  session = state = info = null
  home()
  notice('Raum verlassen oder geschlossen.')
})
home()
if (invite) join(invite)
