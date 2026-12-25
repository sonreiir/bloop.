import express from 'express'
import { createServer } from 'node:http'
import { createServer as createTLS } from 'node:https'
import { readFileSync } from 'node:fs'
import { networkInterfaces } from 'node:os'
import { randomUUID, randomInt } from 'node:crypto'
import { Server } from 'socket.io'
import QRCode from 'qrcode'
import { deck, round, answer, shuffle, tally } from './engine.js'
import { spawn, steer, step, tickMs } from './lobby.js'
import { games } from './public/games.js'
import { advanceSport, sportInput } from './public/sports.js'

const app = express()
const { TLS_CERT, TLS_KEY } = process.env
const http = TLS_CERT || TLS_KEY
  ? createTLS({ cert: readFileSync(TLS_CERT), key: readFileSync(TLS_KEY) }, app)
  : createServer(app)
const io = new Server(http, { maxHttpBufferSize: 210000 })
const port = Number(process.env.PORT || 3000)
const lan = Object.values(networkInterfaces())
  .flat()
  .find((i) => !i.internal && i.family === 'IPv4')?.address
app.use(express.static('public'))
app.use('/vendor/three', express.static('node_modules/three/build'))
app.get('/vendor/BufferGeometryUtils.js', (req, res) =>
  res.sendFile('node_modules/three/examples/jsm/utils/BufferGeometryUtils.js', { root: process.cwd() }),
)
app.get('/body.woff2', (req, res) =>
  res.sendFile('node_modules/@fontsource-variable/archivo/files/archivo-latin-wght-normal.woff2', {
    root: process.cwd(),
  }),
)
app.get('/join-info', async (req, res) => {
  const origin =
    process.env.PUBLIC_URL ||
    (['localhost', '127.0.0.1', '::1'].includes(req.hostname) && lan
      ? req.protocol + '://' + lan + ':' + port
      : null)
  let url
  try {
    url = new URL('/', origin || String(req.query.origin))
  } catch {
    return res.sendStatus(400)
  }
  if (!['http:', 'https:'].includes(url.protocol) || !rooms.has(req.query.code))
    return res.sendStatus(400)
  const qr = await QRCode.toDataURL(url.href + '?code=' + req.query.code, { margin: 1, width: 320 })
  res.json({ url: url.host, qr })
})
const rooms = new Map()
const all = (r) => [r.host, ...r.players]
const live = (r) => r.players.filter((p) => p.socket?.connected)
const lead = (r) => live(r)[0]
const active = (r) => ['play', 'vote'].includes(r.phase)
function attach(s, r, p) {
  if (p.socket && p.socket !== s) p.socket.disconnect()
  p.socket = s
  s.data = { r, p }
  s.emit('joined', { code: r.code, token: p.token, host: r.host === p })
  sync(r)
}
function field(r, p) {
  const { athletes, time, seed } = r.game
  if (p === r.host) return { version: r.version, time, seed, athletes }
  const { count, done, expired, shot, frames, aimUntil } = athletes[p.avatar.slot]
  return {
    version: r.version,
    controller: {
      count, done, expired, aimUntil, pausedAt: shot?.start, busy: !!shot,
      frame: frames?.length, roll: frames && frames.at(-1).length + 1,
    },
  }
}
function sync(r, only) {
  const g = r.game
  for (const p of only ? [only] : all(r)) {
    if (!p.socket?.connected) continue
    const host = p === r.host
    const done = g && Object.hasOwn(g.answers, p.id)
    p.socket.emit('state', {
      code: r.code,
      phase: r.phase,
      version: r.version,
      host,
      me: p.id,
      leader: lead(r)?.id,
      players: r.players.map((x) => ({
        id: x.id,
        name: x.name,
        slot: x.avatar.slot,
        avatar: r.phase === 'lobby' ? x.avatar : undefined,
        score: x.score,
        online: !!x.socket?.connected,
        done: g && Object.hasOwn(g.answers, x.id),
      })),
      choice: r.choice,
      count: r.count,
      index: r.index,
      now: Date.now(),
      start: r.start,
      end: r.end,
      result: r.result,
      game: g && {
        id: g.id,
        range: host ? g.range : undefined,
        field: g.athletes && field(r, p),
        question: g.question,
        options: g.options,
        delay: g.delay,
        sequence: g.id === 'memory' && host && Date.now() < r.start + 5000 ? g.solution : undefined,
        entries: g.entries,
        done,
        own: ['react', 'tap'].includes(g.id) ? g.answers[p.id] : undefined,
      },
    })
  }
}
function stopWalking(r) {
  clearInterval(r.walkTimer)
  r.walkTimer = null
  for (const p of r.players) p.motion = null
}
function move(r, p, stick) {
  steer(p, stick, Date.now())
  if (!p.motion || r.walkTimer) return
  r.walkTimer = setInterval(() => {
    const now = Date.now()
    const changes = r.players.map((x) => step(x, now)).filter(Boolean)
    if (changes.length) {
      for (const x of all(r)) x.socket?.emit('walk', changes)
    }
    if (!r.players.some((x) => x.motion)) stopWalking(r)
  }, tickMs)
}
function next(r) {
  stopWalking(r)
  r.result = null
  r.index++
  r.phase = 'play'
  r.version++
  r.game = round(r.order[r.index], r.players, r.bags)
  for (const p of r.players) delete p.lastTap
  r.start = Date.now() + (r.game.athletes ? 6500 : 4000)
  r.end = r.start + r.game.seconds * 1000
  schedule(r)
}
function schedule(r) {
  cancelTimers(r)
  if (r.game.athletes) {
    r.simulation = setInterval(() => {
      const time = (Date.now() - r.start) / 1000
      if (time < 0) return
      if (advanceSport(r.game, time)) return finish(r)
      for (const p of all(r)) p.socket?.volatile.emit('field', field(r, p))
    }, 50)
  } else r.timer = setTimeout(() => finish(r), Math.max(0, r.end - Date.now()))
  sync(r)
}
function cancelTimers(r) {
  clearTimeout(r.timer)
  clearInterval(r.simulation)
}
function finish(r) {
  cancelTimers(r)
  r.version++
  const g = r.game
  if (r.phase === 'play' && ['draw', 'joke'].includes(g.id)) {
    g.entries = shuffle(Object.entries(g.answers).map(([author, value]) => ({ author, value })))
    g.answers = {}
    if (g.entries.length) {
      r.phase = 'vote'
      r.start = Date.now()
      r.end = r.start + 25000
      schedule(r)
      return
    }
  }
  r.result = tally(g, r.players)
  r.phase = 'results'
  sync(r)
}
function lobby(r) {
  cancelTimers(r)
  stopWalking(r)
  r.version++
  r.phase = 'lobby'
  r.game = r.result = null
  r.players = live(r)
  for (const p of r.players) p.score = 0
  sync(r)
}
function close(r) {
  cancelTimers(r)
  stopWalking(r)
  rooms.delete(r.code)
  for (const p of all(r))
    if (p.socket) {
      p.socket.data = {}
      p.socket.emit('closed')
    }
}
io.on('connection', (s) => {
  const error = (message) => s.emit('notice', message)
  s.on('enter', (data) => {
    if (s.data.r || !data) return
    if (data.create === true) {
      if (rooms.size >= 500) return error('Alle Räume belegt.')
      const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ'
      let code
      do {
        code = Array.from({ length: 4 }, () => chars[randomInt(chars.length)]).join('')
      } while (rooms.has(code))
      const r = {
        code,
        host: { id: 'host', token: randomUUID() },
        players: [],
        phase: 'lobby',
        version: 0,
        choice: games.some((g) => g.id === data.choice) ? data.choice : 'mix',
        count: 5,
        bags: {},
      }
      rooms.set(code, r)
      return attach(s, r, r.host)
    }
    const r = rooms.get(data.code)
    if (data.token) {
      const p = r && all(r).find((x) => x.token === data.token)
      if (!p) return s.emit('closed')
      return attach(s, r, p)
    }
    if (!r) return error('Raum nicht gefunden. Prüfe den Code.')
    if (r.phase !== 'lobby') return error('Party läuft schon. Warte auf die nächste Lobby.')
    if (r.players.length >= 12) return error('Der Raum ist voll.')
    const name = typeof data.name === 'string' ? data.name.trim() : ''
    if (!name || name.length > 16) return error('Wähle einen Namen mit 1–16 Zeichen.')
    if (r.players.some((p) => p.name.toLowerCase() === name.toLowerCase()))
      return error('Name schon vergeben.')
    const p = { name, id: randomUUID(), token: randomUUID(), score: 0, avatar: spawn(r.players) }
    r.players.push(p)
    attach(s, r, p)
  })
  s.on('leave', () => {
    const { r, p } = s.data
    if (!r) return
    if (p === r.host) return close(r)
    p.socket = null
    if (r.phase === 'lobby') r.players = r.players.filter((x) => x !== p)
    s.data = {}
    s.emit('closed')
    sync(r)
  })
  s.on('action', (data) => {
    const { r, p } = s.data
    if (!r || !data || data.version !== r.version || p.socket !== s) return
    const { type, value } = data
    const host = p === r.host
    if (type === 'sport') {
      if (host || r.phase !== 'play' || !r.game.athletes) return
      sportInput(r.game, p.avatar.slot, value, (Date.now() - r.start) / 1000)
      return
    }
    if (type === 'move' || type === 'jump') {
      if (host || r.phase !== 'lobby') return
      if (type === 'move') return move(r, p, value)
      const now = Date.now()
      if (now - (p.lastJump || 0) < 500) return
      p.lastJump = now
      for (const x of all(r)) x.socket?.emit('jump', p.avatar.slot)
      return
    }
    if (type === 'answer' && active(r)) {
      const now = Date.now(),
        g = r.game
      if (now < r.start || now >= r.end || (host && !(r.phase === 'vote' && r.players.length === 2)))
        return
      if (r.phase === 'vote' && r.players.length === 2 && !host) return
      const ok = answer(g, p, value, now - r.start)
      if (typeof ok === 'string') return error(ok)
      if (!ok) return
      if (g.id === 'tap') {
        s.emit('taps', g.answers[p.id])
        if (!g.broadcastPending) {
          g.broadcastPending = true
          setTimeout(() => {
            g.broadcastPending = false
            if (r.game === g && active(r)) r.host.socket?.volatile.emit('race', g.answers)
          }, 100)
        }
        return
      }
      const voters = r.phase === 'vote' && r.players.length === 2 ? [r.host] : r.players
      if (
        voters.every(
          (x) => Object.hasOwn(g.answers, x.id) || g.entries?.every((e) => e.author === x.id),
        )
      )
        return finish(r)
      return sync(r)
    }
    if (!host && p !== lead(r)) return
    if (type === 'lobby') return lobby(r)
    if (type === 'finish' && active(r)) return finish(r)
    if (type === 'next' && r.phase === 'results' && r.index + 1 < r.count) return next(r)
    if (r.phase !== 'lobby') return
    if (type === 'choice' && (value === 'mix' || games.some((g) => g.id === value))) r.choice = value
    if (type === 'count' && [1, 3, 5, 8, 10].includes(value)) r.count = value
    if (type === 'start') {
      const players = live(r)
      const order = deck(r.choice, r.count, players.length)
      if (!order.length) return error('Noch zu wenige Spieler.')
      r.order = order
      r.players = players
      r.index = -1
      return next(r)
    }
    sync(r)
  })
  s.on('disconnect', () => {
    const { r, p } = s.data
    if (!r || p.socket !== s) return
    p.motion = null
    p.socket = null
    r.lastDisconnect = Date.now()
    sync(r)
    if (p !== r.host)
      setTimeout(() => {
        if (!p.socket && r.phase === 'lobby') {
          r.players = r.players.filter((x) => x !== p)
          sync(r)
        }
      }, 60000).unref()
  })
})
setInterval(() => {
  for (const r of rooms.values())
    if (!all(r).some((p) => p.socket) && Date.now() - r.lastDisconnect > 1800000) close(r)
}, 60000).unref()
http.listen(port, '0.0.0.0', () => console.log('bloop. • Port ' + port + ' • LAN ' + lan))
