import test from 'node:test'
import assert from 'node:assert/strict'
import { spawn, steer, step, tickMs } from './lobby.js'

test('all twelve players get distinct colors and positions, even after a departure', () => {
  const players = []
  for (let i = 0; i < 12; i++) players.push({ avatar: spawn(players) })
  const check = () => {
    assert.equal(new Set(players.map(({ avatar }) => avatar.slot)).size, 12)
    assert.equal(new Set(players.map(({ avatar }) => [avatar.x, avatar.y].join())).size, 12)
  }
  check()
  const [leaver] = players.splice(3, 1)
  const avatar = spawn(players)
  assert.equal(avatar.slot, leaver.avatar.slot)
  players.push({ avatar })
  check()
})

test('joining avoids a spot another character has walked to', () => {
  const a = { avatar: spawn([]) }
  const b = spawn([a])
  a.avatar.x = b.x
  a.avatar.y = b.y
  const c = spawn([a])
  assert.equal(c.slot, b.slot)
  assert.notDeepEqual([c.x, c.y], [b.x, b.y])
})

test('steering scales with the stick, caps speed and ignores invalid input', () => {
  const p = { avatar: spawn([]) }
  const start = { ...p.avatar }
  for (const stick of [null, {}, { x: '1', y: 1 }, { x: NaN, y: 1 }, { x: 1, y: Infinity }]) {
    steer(p, stick, 0)
    assert.equal(step(p, tickMs), undefined)
  }
  assert.deepEqual(p.avatar, start)
  steer(p, { x: 0.5, y: 0 }, 0)
  const half = step(p, tickMs).x - start.x
  assert.ok(half > 0)
  steer(p, { x: 100, y: 0 }, 0)
  assert.equal(step(p, tickMs).x - start.x, 3 * half)
  const { x, y } = p.avatar
  steer(p, { x: 1, y: -1 }, 0)
  step(p, tickMs)
  assert.ok(p.avatar.x > x && p.avatar.x < x + 2 * half)
  assert.ok(p.avatar.y < y)
})

test('release, a centered stick and a lost connection stop movement', () => {
  const p = { avatar: spawn([]) }
  for (const stop of [{ x: 0, y: 0 }, { x: 0.01, y: 0 }, undefined]) {
    steer(p, { x: -1, y: 0 }, 0)
    assert.ok(step(p, tickMs))
    const { x, y } = p.avatar
    if (stop) steer(p, stop, tickMs)
    assert.equal(step(p, stop ? 2 * tickMs : 500), undefined)
    assert.deepEqual([p.avatar.x, p.avatar.y], [x, y])
    assert.equal(p.motion, null)
  }
})

test('no character can leave the floor in either direction', () => {
  const p = { avatar: spawn([]) }
  for (const sign of [-1, 1]) {
    for (let i = 0; i < 120; i++) {
      steer(p, { x: sign, y: sign }, i * tickMs)
      step(p, (i + 1) * tickMs)
    }
    const { x, y } = p.avatar
    assert.deepEqual([x, y], sign === 1 ? [898, 482] : [62, 211])
    assert.equal(step(p, 121 * tickMs), undefined)
  }
})
