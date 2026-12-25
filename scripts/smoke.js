import { chromium } from 'playwright-core'
import { prompts } from '../prompts.js'
import { games } from '../public/games.js'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || '/usr/bin/chromium',
  args: ['--no-sandbox'],
})
const errors = []
async function open(path = '', mobile = false) {
  const p = await browser.newPage({
    viewport: mobile ? { width: 390, height: 844 } : { width: 1366, height: 768 },
    hasTouch: mobile,
  })
  p.on('pageerror', (e) => {
    errors.push(e)
    console.log(e)
  })
  p.setDefaultTimeout(7500)
  await p.goto((process.env.BASE_URL || 'http://localhost:3000') + path)
  return p
}
const click = (p, action) => p.locator('[data-do="' + action + '"]').click()
async function checkIcons(page, selector, count) {
  await page.waitForFunction(([selector, count]) => {
    const icons = document.querySelectorAll(selector)
    return icons.length === count && [...icons].every((icon) => icon.getBBox().width > 0)
  }, [selector, count])
}
async function checkLobby(tv, a, b) {
  const self = b.locator('.room .self')
  const id = '#' + (await self.getAttribute('id'))
  const start = Number(await self.getAttribute('data-x'))
  const other = await a.locator('.self').getAttribute('data-x')
  const input = await b.context().newCDPSession(b)
  const stick = await b.locator('.stick').boundingBox()
  const touch = (type, fraction) => input.send('Input.dispatchTouchEvent', {
    type,
    touchPoints: fraction ? [{ x: stick.x + stick.width * fraction, y: stick.y + stick.height / 2 }] : [],
  })
  await touch('touchStart', 0.5)
  await touch('touchMove', 0.9)
  await tv.waitForFunction(([id, x]) => +document.querySelector(id).dataset.x > x, [id, start])
  // Changing settings must not replace the joystick under a player's thumb.
  await click(a, 'count:1')
  await b.waitForSelector('.settings h3:text("1 Runde")')
  const afterChange = Number(await self.getAttribute('data-x'))
  await tv.waitForFunction(([id, x]) => +document.querySelector(id).dataset.x > x, [id, afterChange])
  await touch('touchEnd')
  await tv.waitForSelector(id + ':not(.walking)')
  const stopped = await tv.locator(id).getAttribute('data-x')
  await b.tap('.jump')
  await tv.waitForFunction((id) => document.querySelector(id + ' .jumper').getAnimations().length, id)
  assert.equal(await a.locator('.self').getAttribute('data-x'), other)
  for (const p of [a, b]) assert.equal(await p.locator(id).getAttribute('data-x'), stopped)
  await b.reload()
  await b.waitForSelector('.lobby')
  assert.equal(await self.getAttribute('data-x'), stopped)
  console.log('passed lobby touch controls, jump, position sync and reconnect')
}
async function checkSports(tv, a, b) {
  const webgl = await tv.evaluate(() => !!document.createElement('canvas').getContext('webgl2'))
  for (const id of ['bowling', 'archery', 'slalom']) {
    await tv.selectOption('#choice', id)
    await a.waitForFunction((id) => document.querySelector('#choice')?.value === id, id)
    await click(tv, 'start')
    await tv.waitForSelector('.lane:nth-child(2) canvas')
    await a.waitForSelector('.lane canvas')
    if (webgl) await tv.waitForSelector('.fields[data-renderer="webgl"]')
    let conditions
    if (id === 'archery') {
      conditions = await tv.innerText('.range-info')
      assert.equal(await a.innerText('.range-info'), conditions)
      assert.equal(await b.innerText('.range-info'), conditions)
    }
    const secure = await a.evaluate(() => isSecureContext && !!window.DeviceOrientationEvent)
    if (secure) {
      if (id === 'bowling') {
        await a.evaluate(() => {
          DeviceOrientationEvent.requestPermission = async () => 'granted'
          DeviceMotionEvent.requestPermission = async () => 'granted'
        })
        await a.tap('#tilt')
        await b.evaluate(() => { DeviceOrientationEvent.requestPermission = async () => 'denied' })
        await b.tap('#tilt')
        await b.waitForSelector('#sensor:text("Keine Freigabe")')
      }
      await a.evaluate(() => {
        window.dispatchEvent(new DeviceOrientationEvent('deviceorientation', { gamma: 2, beta: 32 }))
      })
      await a.waitForSelector('#sensor:text("Neigung aktiv")')
      await a.tap('#center')
    }
    await tv.waitForSelector('#sport-ready', { state: 'hidden', timeout: 10000 })
    const canvas = b.locator('.lane canvas')
    const box = await canvas.boundingBox()
    if (id === 'bowling') {
      if (secure) {
        await a.evaluate(() => {
          window.dispatchEvent(new DeviceMotionEvent('devicemotion', { rotationRate: { beta: -185 } }))
        })
      }
      await b.mouse.move(box.x + box.width / 2, box.y + box.height * 0.9)
      await b.mouse.down()
      await b.mouse.move(box.x + box.width / 2, box.y + box.height * 0.2)
      await b.mouse.up()
      await tv.waitForFunction((expected) =>
        [...document.querySelectorAll('.lane output')].filter((el) => el.value.startsWith('10/')).length === expected,
        secure ? 2 : 1)
      await b.reload()
      await b.waitForSelector('output:text("10/30 Pins")')
    } else if (id === 'archery') {
      // Use only the visible measurements to compensate for the crosswind.
      const [distance, wind] = await b.locator('.range-info b').allTextContents()
      const metres = parseFloat(distance)
      const speed = parseFloat(wind.replace(',', '.')) * (conditions.includes('links') ? -1 : 1)
      const correction = -0.3 * speed * (metres / 50) ** 2 * 2160 / metres
      await b.mouse.click(box.x + (240 + correction) / 480 * box.width, box.y + 168 / 360 * box.height)
      await b.waitForSelector('output:text("Pfeil 2/5 · 10/50 Ringe")')
      await b.reload()
      await b.waitForSelector('output:text("Pfeil 2/5 · 10/50 Ringe")')
      assert.equal(await b.innerText('.range-info'), conditions)
    } else {
      await b.mouse.move(box.x + box.width * 0.85, box.y + box.height * 0.5)
      await b.mouse.down()
      await b.waitForTimeout(500)
      await b.mouse.up()
      await tv.waitForSelector('#sport-clock:text("19 s")')
    }
    await click(tv, 'skip')
    await click(tv, 'finish')
    await a.waitForSelector('.results')
    if (id === 'bowling') assert.equal(await b.innerText('.mine em'), '+333')
    await click(a, 'lobby')
    await tv.waitForSelector('.lobby')
    console.log('passed', id)
  }
}
try {
  const tv = await open()
  assert.equal(await tv.title(), 'bloop. – Partyspiele')
  assert.equal(await tv.innerText('.intro h1'), 'bloop.')
  await checkIcons(tv, '.card use', games.length)
  await click(tv, 'create')
  await tv.waitForSelector('#qr img')
  const code = await tv.innerText('.code')
  const a = await open('/?code=' + code, true)
  await a.fill('[name=nick]', 'Ella')
  await a.click('form button')
  await a.waitForSelector('.lobby')
  const b = await open('/', true)
  await click(b, 'join')
  await b.fill('[name=code]', code)
  await b.fill('[name=nick]', 'Sam')
  await b.click('form button')
  await tv.waitForSelector('.player:nth-child(2)')
  await checkLobby(tv, a, b)
  await tv.selectOption('#choice', 'quiz')
  await a.waitForFunction(() => document.querySelector('#choice')?.value === 'quiz')
  await tv.screenshot({ path: '/tmp/lobby.png' })
  await a.screenshot({ path: '/tmp/player.png' })
  await click(a, 'start')
  await a.waitForSelector('.option')
  await tv.screenshot({ path: '/tmp/game.png' })
  await click(a, 'answer:0')
  await click(b, 'answer:1')
  await tv.waitForSelector('.results')
  assert.equal(await tv.locator('.score').count(), 2)
  await click(tv, 'lobby')
  await tv.selectOption('#choice', 'draw')
  await a.waitForFunction(() => document.querySelector('#choice')?.value === 'draw')
  await click(tv, 'start')
  for (const p of [a, b]) {
    const canvas = p.locator('canvas')
    await canvas.waitFor()
    const box = await canvas.boundingBox()
    await p.mouse.move(box.x + 10, box.y + 10)
    await p.mouse.down()
    await p.mouse.move(box.x + 100, box.y + 150)
    await p.mouse.up()
    await click(p, 'send')
  }
  await click(tv, 'answer:0')
  await tv.waitForSelector('.results')
  assert.equal(await tv.innerText('.score strong >> nth=0'), '500')
  await click(a, 'lobby')
  await tv.waitForSelector('.lobby')
  if (process.argv.includes('--all') || process.argv.includes('--sports')) await checkSports(tv, a, b)
  if (process.argv.includes('--all')) {
    const c = await open('/?code=' + code, true)
    await c.fill('[name=nick]', 'Ben')
    await c.click('form button')
    await tv.waitForSelector('.player:nth-child(3)')
    const phones = [a, b, c]
    for (const game of [
      'emoji',
      'who',
      'bool',
      'guess',
      'word',
      'tap',
      'time',
      'react',
      'memory',
      'joke',
    ]) {
      await tv.selectOption('#choice', game)
      await a.waitForFunction((game) => document.querySelector('#choice')?.value === game, game)
      await click(tv, 'start')
      await a.waitForSelector('#playing')
      if (game === 'emoji') {
        const clues = await tv.locator('.clues use').evaluateAll((icons) =>
          icons.map((icon) => icon.getAttribute('href').split('#')[1]))
        assert.ok(prompts.emoji.some(([names]) => names.join() === clues.join()))
        for (const p of [tv, ...phones]) await checkIcons(p, '.clues [aria-label] use', clues.length)
      }
      for (const p of phones) {
        if (['emoji', 'who', 'bool'].includes(game)) await click(p, 'answer:1')
        if (['guess', 'word', 'joke'].includes(game)) {
          const letters = (s) => [...s].sort().join('')
          const question = await p.innerText('h1')
          const word = prompts.word.find((w) => letters(w) === letters(question))
          await p.fill('#answer input', game === 'guess' ? '20' : game === 'word' ? word : 'Haha')
          await p.click('#answer button')
        }
        if (['time', 'tap', 'react'].includes(game)) {
          if (game === 'react') await p.waitForSelector('.go')
          await p.tap('.buzzer')
          if (game === 'tap') {
            await p.waitForTimeout(100)
            await p.tap('.buzzer')
          }
        }
        if (game === 'memory') {
          await p.waitForSelector('#repeat')
          await checkIcons(p, '#repeat .option [aria-label] use', 4)
          for (let j = 0; j < 6; j++) await click(p, 'answer:0')
        }
      }
      if (game === 'tap') {
        await tv.waitForFunction(
          () => document.querySelector('.runner b:last-child')?.textContent === '2',
        )
        await click(tv, 'skip')
        await click(tv, 'finish')
      }
      if (game === 'joke') {
        for (const p of phones) await p.locator('.option:enabled').first().click()
      }
      await tv.waitForSelector('.results')
      await click(a, 'lobby')
      await tv.waitForSelector('.lobby')
      console.log('passed', game)
    }
    await click(c, 'leave')
    await click(c, 'bye')
    await c.waitForSelector('.home')
  }
  if (process.argv.includes('--series')) {
    await tv.selectOption('#choice', 'bool')
    await click(tv, 'count:3')
    await a.waitForFunction(
      () =>
        document.querySelector('#choice')?.value === 'bool' &&
        document.querySelector('.counts .primary').textContent === '3',
    )
    await click(a, 'start')
    for (let round = 1; round <= 3; round++) {
      await a.waitForSelector('.option')
      await click(a, 'answer:0')
      await click(b, 'answer:1')
      await tv.waitForSelector('.results')
      const points = await tv.locator('.score strong').allTextContents()
      assert.equal(
        points.reduce((sum, n) => sum + Number(n), 0),
        1000 * round,
      )
      if (round < 3) await click(tv, 'advance')
    }
    await click(a, 'lobby')
    await tv.waitForSelector('.lobby')
    console.log('passed three-round series')
  }
  await click(tv, 'leave')
  await click(tv, 'bye')
  await b.waitForSelector('.home')
  assert.deepEqual(errors, [])
  console.log('OK: QR invite, code, reconnect, remote, quiz, drawing, voting, results, close')
} finally {
  await browser.close()
}
