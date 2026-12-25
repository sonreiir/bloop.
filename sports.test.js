import test from 'node:test'
import assert from 'node:assert/strict'
import { answer, round, tally } from './engine.js'
import { advanceSport, arrowAt, arrowSpeed, gateAt, rangeFor, sight, sportInput } from './public/sports.js'
import { axes } from './public/sport-view.js'

function setUp(id) {
  const players = [0, 3].map((slot) => ({ id: 'player' + slot, avatar: { slot }, score: 0 }))
  const game = round(id, players, {})
  const a = game.athletes[0]
  const input = (x, y, fire = true, power = 1) => sportInput(game, 0, { x, y, fire, power })
  function step(seconds) {
    let ended
    for (let i = 0; i < Math.round(seconds * 20); i++)
      ended = advanceSport(game, game.time + 0.05)
    return ended
  }
  return { players, game, a, input, step }
}

test('sports ignore conventional answers and only accept finite controls for a player slot', () => {
  for (const id of ['bowling', 'archery', 'slalom']) {
    const { game, players, a, input } = setUp(id)
    assert.equal(answer(game, players[0], 1000, 1), undefined)
    for (const x of ['1', NaN, Infinity, null]) input(x, 0)
    sportInput(game, 2, { x: 1, y: 1, fire: true })
    assert.equal(a.shot, null)
    input(300, -20, false)
    assert.equal(a.x, 1)
    assert.equal(a.y, -1)
    assert.equal(game.athletes[3].x, 0)
    assert.equal(a.score, 0)
  }
})

test('bowling can strike, curve into the gutter and only allows three rolls', () => {
  const { game, a, step, input, players } = setUp('bowling')
  input(0, 0)
  const shot = a.shot
  input(0, 0)
  assert.equal(shot, a.shot)
  step(2.5)
  assert.equal(a.last, 10)
  input(0.5, 0)
  input(1, 0, false)
  step(2.5)
  assert.equal(a.last, 0)
  input(0, 0)
  step(2.5)
  input(0, 0)
  step(2.5)
  assert.equal(a.count, 3)
  assert.equal(a.score, 20)
  const result = tally(game, players)
  assert.equal(result.results[0].detail, '20/30 Pins')
  assert.equal(result.results[0].points, 667)
  assert.equal(result.results[1].points, 0)
})

test('a range has a fixed target, distance and crosswind for every player and shot', () => {
  const { a, game, input, step } = setUp('archery')
  const conditions = { ...game.range }
  assert.deepEqual(conditions, rangeFor(game.seed))
  input(0, 0)
  step(0.25)
  assert.equal(a.count, 0)
  step(1.1)
  const other = game.athletes[3]
  sportInput(game, 3, { x: 0, y: 0, fire: true })
  input(0, 0)
  step(0.65)
  assert.deepEqual(game.range, conditions)
  assert.deepEqual(a.shot.impact, other.shot.impact)
  assert.equal(a.shot.impact.y, 0)
  assert.equal(Math.sign(a.shot.impact.x), Math.sign(conditions.wind))
  assert.equal(a.score, other.score * 2)
  assert.ok(a.last < 10)
})

test('crosswind reverses drift, and a longer shot takes longer and drifts farther', () => {
  const impact = (distance, wind) => {
    const { game, a, input, step } = setUp('archery')
    game.range = { distance, wind }
    input(0, 0)
    const expected = arrowAt(a.shot, game.range, 1)
    step(distance / arrowSpeed + 0.05)
    assert.deepEqual(a.shot.impact, expected)
    return { drift: expected.x, duration: a.shot.duration, score: a.score }
  }
  const near = impact(15, 4)
  const far = impact(30, 4)
  assert.equal(near.drift, -impact(15, -4).drift)
  assert.ok(far.duration > near.duration && far.drift > near.drift && far.score < near.score)
  assert.ok(impact(30, 6).drift > far.drift)
  assert.equal(impact(30, 6).score, 0)
})

test('compensating for wind scores ten, locks aim at release and caps a round at 1000', () => {
  const { a, game, input, step, players } = setUp('archery')
  const { distance, wind } = game.range
  const correction = -0.3 * wind * (distance / arrowSpeed) ** 2 * sight.focal / (distance * sight.scale)
  for (let i = 0; i < 5; i++) {
    input(correction, 0)
    input(1, 1)
    step(1.4)
  }
  assert.equal(a.impacts.length, 5)
  assert.equal(a.score, 50)
  assert.equal(a.done, true)
  assert.equal(tally(game, players).results[0].points, 1000)
})

test('slalom has one shared course, unwinds stale inputs and finishes after ten gates', () => {
  const { game, a, step, input, players } = setUp('slalom')
  input(1, 0)
  step(1.8)
  assert.ok(a.lane > 0 && a.speed < 0.01)
  let ended = false
  for (let i = 0; i < 430; i++) {
    const gate = gateAt(game.seed, a.count)
    input((gate.x - a.lane) * 2.5, 0, false)
    ended ||= step(0.05)
  }
  assert.ok(ended)
  assert.equal(a.score, 10)
  assert.equal(game.athletes[3].score, 0)
  assert.equal(tally(game, players).results[0].points, 1000)
})

test('screen rotation keeps tilt aligned to the playing field', () => {
  assert.deepEqual(axes(4, 17, 0), [4, 17])
  assert.deepEqual(axes(4, 17, 90), [17, -4])
  assert.deepEqual(axes(4, 17, -90), [-17, 4])
  assert.deepEqual(axes(4, 17, 180), [-4, -17])
})
