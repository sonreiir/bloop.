import test from 'node:test'
import assert from 'node:assert/strict'
import { answer, round, tally } from './engine.js'
import { advanceSport, arrowAt, arrowSpeed, gateAt, rangeFor, sight, sportInput } from './public/sports.js'
import { axes, forwardPush, tiltAxis } from './public/sport-controls.js'
import { bowlingScore, bowlingPose, marks, pinPose, resetTime } from './public/bowling.js'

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

test('five consecutive strikes complete a perfect three-frame game', () => {
  const { game, a, step, input, players } = setUp('bowling')
  for (const call of ['Strike', 'Double', 'Turkey', 'Four-Bagger', 'Five-Bagger']) {
    input(0, 0)
    const shot = a.shot
    input(0, 0)
    assert.equal(a.shot, shot)
    step(2)
    assert.equal(a.call, call)
    assert.equal(a.last, 10)
    step(2)
  }
  input(0, 0)
  step(4)
  assert.ok(a.done)
  assert.equal(a.count, 5)
  assert.deepEqual(a.frames.map(marks), ['X', 'X', 'X X X'])
  assert.equal(a.score, 90)
  const result = tally(game, players)
  assert.equal(result.results[0].detail, '90/90 Punkte')
  assert.equal(result.results[0].points, 1000)
  assert.equal(result.results[1].points, 0)
})

test('the second ball hits only standing pins and a spare earns the next roll', () => {
  const { a, step, input } = setUp('bowling')
  input(.25, 0)
  step(4)
  assert.equal(a.last, 8)
  assert.equal(a.standing.filter(Boolean).length, 2)
  input(-.55, 0)
  step(4)
  assert.equal(a.last, 2)
  assert.equal(a.call, 'Spare')
  assert.equal(marks(a.frames[0]), '8 /')
  assert.ok(a.standing.every(Boolean))
  input(0, 0)
  step(4)
  assert.equal(a.score, 30)
  assert.equal(bowlingScore([[10], [8, 2], [10, 10, 10]]), 70)
  assert.equal(marks([10, 0, 10]), 'X – /')
})

test('a split leaves separated pins and a ball in the gutter cannot curve back', () => {
  const { a, step, input } = setUp('bowling')
  input(0, 0, true, .65)
  step(4)
  assert.equal(a.call, 'Split')
  assert.ok(a.standing[6] && a.standing[9])
  input(1, 0)
  step(.1)
  input(-1, 0, false)
  step(2)
  assert.equal(a.shot.gutter, 1)
  assert.equal(a.call, 'Gutterball')
  assert.equal(a.last, 0)
})

test('a final spare grants exactly one fill ball after two open frames', () => {
  const { a, step, input } = setUp('bowling')
  for (const x of [1, 1, 1, 1, .25, -.55]) {
    input(x, 0)
    step(4)
  }
  assert.equal(a.call, 'Spare')
  assert.ok(!a.done && a.standing.every(Boolean))
  input(0, 0)
  step(4)
  assert.ok(a.done)
  assert.equal(a.score, 20)
  assert.deepEqual(a.frames.map(marks), ['– –', '– –', '8 / X'])
})

test('tilt rejects jitter, allows fine aim and still reaches both edges', () => {
  for (const id of ['bowling', 'archery', 'slalom']) {
    assert.equal(tiltAxis(1, id), 0)
    assert.ok(tiltAxis(5, id) > 0 && tiltAxis(5, id) < .11)
    assert.ok(tiltAxis(20, id) > 2 * tiltAxis(10, id))
    assert.equal(tiltAxis(45, id), 1)
    assert.equal(tiltAxis(-45, id), -1)
  }
})

test('bowling responds to a forward push and ignores down, lateral and backward movement', () => {
  assert.equal(forwardPush(null, 30, 0), 0)
  assert.equal(forwardPush({ y: 7 }, 0, 0), 7)
  assert.ok(forwardPush({ y: 8, z: -4.6 }, 30, 0) > 9)
  assert.equal(forwardPush({ x: 7 }, 0, 90), 7)
  assert.equal(forwardPush({ y: -7 }, 0, 0, { y: -7, z: -9.8 }), 7)
  assert.equal(forwardPush({ y: 7 }, 0, 0, { y: 7, z: -9.8 }), 0)
  assert.equal(forwardPush({ y: 0 }, 30, 0, { y: 4.9, z: 8.5 }), 0)
  assert.equal(forwardPush({ z: -10 }, 30, 0), 0)
  assert.equal(forwardPush({ y: -8 }, 0, 0), 0)
  assert.equal(forwardPush({ x: 9, y: 4 }, 0, 0), 0)
})

test('one arrow per person on the same stationary target, distance and crosswind', () => {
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
  assert.equal(a.score, other.score)
  assert.equal(a.count, 1)
  assert.ok(a.done)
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
  input(correction, 0)
  input(1, 1)
  step(1.4)
  input(correction, 0)
  step(1.4)
  assert.equal(a.count, 1)
  assert.equal(a.score, 10)
  assert.equal(a.done, true)
  const { results } = tally(game, players)
  assert.equal(results[0].detail, '10/10 Ringe')
  assert.equal(results[0].points, 1000)
})

test('a shot released just before the 30-second deadline counts, a late one does not', () => {
  for (const id of ['archery', 'bowling']) {
    const { game, a, step } = setUp(id)
    assert.equal(game.seconds, 30)
    const fire = { x: 0, y: 0, fire: true, power: 1 }
    advanceSport(game, 29.95)
    sportInput(game, 0, fire, 29.99)
    sportInput(game, 3, fire, 30)
    assert.equal(advanceSport(game, 30), false)
    assert.equal(game.athletes[3].shot, null)
    assert.ok(game.athletes[3].expired)
    assert.equal(step(4), true)
    assert.equal(a.count, 1)
    if (id === 'bowling') assert.equal(a.score, 10)
  }
})

test('bowling grants 30 seconds total per player and pauses through every roll and reset', () => {
  const { game, a, input, step } = setUp('bowling')
  let paused = 0
  for (let n = 0; n < 2; n++) {
    step(10)
    input(0, 0)
    const start = game.time
    step(2)
    assert.ok(a.shot.hits)
    while (a.shot && game.time - start < 5) step(.05)
    paused += game.time - start
    assert.ok(Math.abs(a.aimUntil - game.time - (20 - n * 10)) < 1e-6)
  }
  assert.equal(advanceSport(game, 30), false)
  assert.ok(game.athletes[3].expired)
  assert.equal(a.done, false)
  assert.equal(advanceSport(game, 30 + paused - .01), false)
  assert.equal(advanceSport(game, 30 + paused + .01), true)
  assert.equal(a.score, 30)
  assert.equal(a.count, 2)
  assert.ok(a.expired)
})

test('a fast ball reaches the pins in less than a second and they topple row by row', () => {
  const { input, a, step } = setUp('bowling')
  input(0, 0)
  step(.95)
  assert.equal(a.call, 'Strike')
  const pose = (age) => bowlingPose(a, a.hitAt + age)
  const early = pose(.17)
  const first = pinPose(a, 0, early)
  assert.ok(first.fall > 0 && first.fall < 1 && first.height > 0)
  assert.equal(pinPose(a, 9, early).fall, 0)
  assert.ok(pinPose(a, 9, pose(.85)).fall > .85)
  assert.ok(pinPose(a, 0, pose(1)).slide > first.slide)
  assert.equal(pinPose(a, 0, pose(resetTime - .2)).fall, 0)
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
