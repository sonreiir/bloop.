import { isSport, sports, startSport } from './public/sports.js'
import { games } from './public/games.js'
import { prompts } from './prompts.js'

export function shuffle(items) {
  const a = [...items]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}
export function deck(id, count, size) {
  const pool = games.filter((g) => g.min <= size && (id === 'mix' || g.id === id)).map((g) => g.id)
  if (!pool.length) return []
  const order = []
  while (order.length < count) order.push(...shuffle(pool))
  return order.slice(0, count)
}
export function round(id, players, bags) {
  const r = { id, seconds: 20, answers: {}, question: '' }
  if (isSport(id)) startSport(r, players)
  else if (prompts[id]) {
    if (!bags[id]?.length) bags[id] = shuffle(prompts[id])
    const q = bags[id].pop()
    if (id === 'quiz' || id === 'emoji') {
      r.question = q[0]
      r.solution = q[1]
      r.options = shuffle(
        id === 'quiz'
          ? q.slice(1)
          : [
              q[1],
              ...shuffle(prompts.emoji.filter((x) => x !== q))
                .slice(0, 3)
                .map((x) => x[1]),
            ],
      )
    } else if (id === 'bool') {
      r.question = q[0]
      r.options = ['Fakt', 'Fake']
      r.solution = r.options[Number(!q[1])]
    } else if (id === 'guess') {
      ;[r.question, r.solution] = q
    } else if (id === 'word') {
      do {
        r.question = shuffle(q).join('')
      } while (r.question === q)
      r.solution = q
      r.seconds = 30
    } else {
      r.question = q
      if (id === 'who') r.options = players.map((p) => p.name)
      else r.seconds = id === 'draw' ? 55 : 35
    }
  } else if (id === 'memory') {
    r.question = 'Merkt euch die Reihenfolge!'
    r.solution = Array.from({ length: 6 }, () => Math.floor(Math.random() * 4))
    r.seconds = 18
  } else if (id === 'time') {
    r.solution = (5 + Math.floor(Math.random() * 51) / 10) * 1000
    r.question = 'Stoppt bei ' + (r.solution / 1000).toFixed(1).replace('.', ',') + ' Sekunden!'
    r.seconds = 14
  } else if (id === 'react') {
    r.question = 'Bei Grün drücken!'
    r.delay = 1800 + Math.random() * 4900
    r.seconds = 11
  } else if (id === 'tap') {
    r.question = 'So oft tippen wie möglich!'
    r.seconds = 10
  }
  return r
}
export function answer(r, p, v, elapsed) {
  const { id, answers, options } = r
  if (isSport(id)) return
  if (Object.hasOwn(answers, p.id) && id !== 'tap') return
  if (r.entries) {
    if (!Number.isInteger(v) || !r.entries[v] || r.entries[v].author === p.id) return
  } else if (options) {
    if (!Number.isInteger(v) || !options[v]) return
    v = options[v]
  } else if (id === 'word') {
    if (typeof v !== 'string' || v.trim().toUpperCase() !== r.solution) return 'Nochmal versuchen!'
    v = r.solution
  } else if (id === 'joke') {
    if (typeof v !== 'string' || !v.trim() || v.length > 100) return
    v = v.trim()
  } else if (id === 'draw') {
    if (
      typeof v !== 'string' ||
      v.length > 180000 ||
      !/^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(v)
    )
      return
  } else if (id === 'guess') {
    if (!Number.isFinite(v) || Math.abs(v) > 1e12) return
  } else if (id === 'memory') {
    if (
      elapsed < 5000 ||
      !Array.isArray(v) ||
      v.length !== 6 ||
      !v.every((n) => [0, 1, 2, 3].includes(n))
    )
      return
  } else if (id === 'react') v = elapsed < r.delay ? -1 : Math.round(elapsed - r.delay)
  else if (id === 'time') v = elapsed
  else if (id === 'tap') {
    if (elapsed - (p.lastTap ?? -100) < 40) return
    p.lastTap = elapsed
    v = (answers[p.id] || 0) + 1
  }
  answers[p.id] = v
  return true
}
export function tally(r, players) {
  const { id, answers, solution, entries } = r
  const values = Object.values(answers)
  const votes = (v) => values.filter((x) => x === v).length
  const distance = (v) =>
    id === 'react' ? (v < 0 ? Infinity : v) : id === 'tap' ? -v : Math.abs(solution - v)
  const best = Math.min(...values.map(distance))
  const popular = Math.max(...values.map(votes))
  let reveal = solution
  if (id === 'time') reveal = solution / 1000 + ' s'
  if (id === 'who')
    reveal = r.options.filter((n) => votes(n) === popular).join(' & ') || 'Keine Stimmen'
  if (entries) reveal = 'Eure Favoriten'
  const results = players
    .map((p) => {
      const v = answers[p.id]
      let points = 0,
        detail = v ?? '–'
      if (isSport(id)) {
        const { max, unit } = sports[id]
        const { score } = r.athletes[p.avatar.slot]
        points = Math.round(1000 * score / max)
        detail = score + '/' + max + ' ' + unit
      } else if (entries) {
        const i = entries.findIndex((e) => e.author === p.id)
        const n = votes(i)
        points = n * 500
        detail = n + (n === 1 ? ' Stimme' : ' Stimmen')
      } else if (v !== undefined) {
        if (['guess', 'react', 'tap', 'time'].includes(id)) {
          const d = distance(v)
          points =
            d === best && isFinite(d)
              ? 1000
              : d === Infinity
                ? 0
                : Math.max(100, 800 - 150 * values.filter((x) => distance(x) < d).length)
          if (id === 'react') detail = v < 0 ? 'Fehlstart' : v + ' ms'
          if (id === 'tap') detail = v + ' Taps'
          if (id === 'time') detail = (v / 1000).toFixed(2) + ' s'
        } else if (id === 'memory') {
          for (let i = 0; i < 6 && v[i] === solution[i]; i++) points += 200
          detail = points / 200 + ' / 6'
        } else if (id === 'who') points = votes(v) === popular ? 1000 : 0
        else if (v === solution) points = 1000
      }
      p.score += points
      return { id: p.id, name: p.name, score: p.score, detail, points }
    })
    .sort((a, b) => b.score - a.score)
  return { results, reveal }
}
