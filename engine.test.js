import test from 'node:test'
import assert from 'node:assert/strict'
import { games } from './public/games.js'
import { answer, deck, round, tally } from './engine.js'
const pair = () => [
  { id: 'a', name: 'Ada', score: 0 },
  { id: 'b', name: 'Bob', score: 0 },
]
test('Party-Mix uses only playable games without repeating early', () => {
  assert.equal(deck('draw', 3, 1).length, 0)
  assert.equal(deck('mix', 5, 0).length, 0)
  assert.equal(new Set(deck('mix', games.length, 2)).size, games.length)
  assert.equal(
    deck('mix', 50, 1).some((id) => ['draw', 'joke', 'who'].includes(id)),
    false,
  )
})
for (const id of ['quiz', 'emoji', 'bool']) {
  test(id + ' accepts only the first valid option and awards correct answers', () => {
    const ps = pair()
    const r = round(id, ps, {})
    const correct = r.options.indexOf(r.solution)
    assert.ok(correct >= 0)
    assert.equal(answer(r, ps[0], -1, 12), undefined)
    answer(r, ps[0], correct, 20)
    answer(r, ps[1], (correct + 1) % r.options.length, 30)
    answer(r, ps[1], correct, 40)
    tally(r, ps)
    assert.deepEqual(
      ps.map((p) => p.score),
      [1000, 0],
    )
  })
}
test('word accepts retries and ignores case', () => {
  const ps = pair(),
    r = round('word', ps, {})
  assert.notEqual(r.question, r.solution)
  assert.equal(typeof answer(r, ps[0], r.question, 4), 'string')
  answer(r, ps[0], r.solution.toLowerCase(), 5)
  tally(r, ps)
  assert.equal(ps[0].score, 1000)
})
test('who awards a majority', () => {
  const ps = [...pair(), { id: 'c', name: 'Cara', score: 0 }],
    r = round('who', ps, {})
  ps.forEach((p, i) => answer(r, p, i % 2, 50))
  assert.equal(tally(r, ps).reveal, 'Ada')
  assert.deepEqual(
    ps.map((p) => p.score),
    [1000, 0, 1000],
  )
})
for (const id of ['joke', 'draw']) {
  test(id + ' prevents self voting, rewards the author', () => {
    const ps = pair(),
      r = round(id, ps, {})
    answer(r, ps[0], id === 'draw' ? 'data:image/png;base64,QQ==' : 'Text', 130)
    assert.ok(r.answers.a)
    r.entries = [{ author: 'a', value: r.answers.a }]
    r.answers = {}
    assert.equal(answer(r, ps[0], 0, 18), undefined)
    answer(r, ps[1], 0, 60)
    tally(r, ps)
    assert.deepEqual(
      ps.map((p) => p.score),
      [500, 0],
    )
  })
}
test('memory scores correct prefix only and blocks early answers', () => {
  const ps = pair(),
    r = round('memory', ps, {})
  assert.equal(answer(r, ps[0], r.solution, 4000), undefined)
  answer(r, ps[0], r.solution, 5100)
  const wrong = [...r.solution]
  wrong[2] = (wrong[2] + 1) % 4
  answer(r, ps[1], wrong, 5800)
  tally(r, ps)
  assert.deepEqual(
    ps.map((p) => p.score),
    [1200, 400],
  )
})
test('reaction false start loses', () => {
  const ps = pair(),
    r = round('react', ps, {})
  answer(r, ps[0], 0, 1)
  answer(r, ps[1], 0, r.delay + 123)
  tally(r, ps)
  assert.deepEqual(
    ps.map((p) => p.score),
    [0, 1000],
  )
})
test('tap counts distinct taps, rejecting impossibly fast duplicates', () => {
  const ps = pair(),
    r = round('tap', ps, {})
  for (const ms of [1, 2, 110, 220]) answer(r, ps[0], 1, ms)
  answer(r, ps[1], 1, 10)
  assert.equal(r.answers.a, 3)
  tally(r, ps)
  assert.ok(ps[0].score > ps[1].score)
})
for (const id of ['guess', 'time']) {
  test(id + ' scores by distance with ties', () => {
    const ps = pair(),
      r = round(id, ps, {})
    const v = r.solution
    answer(r, ps[0], v - 1, v - 1)
    answer(r, ps[1], v + 1, v + 1)
    tally(r, ps)
    assert.deepEqual(
      ps.map((p) => p.score),
      [1000, 1000],
    )
  })
}
