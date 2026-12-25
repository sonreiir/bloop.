import * as T from 'three'
import { pins } from '../sports.js'
import { box, group, mesh, oval, plane, randomSequence, shadows, texture, unlit } from './kit.js'

const foul = 1.65, deck = -9.5, lane = 1.8
const pinX = (pin) => pin.x * lane
const pinZ = (pin) => deck - 0.69 * pin.row

function maple() {
  const rand = randomSequence(17)
  const map = texture(512, 2048, (c, w, h) => {
    const grain = ['#d99654', '#efb574', '#e3a060', '#dea466', '#edb06b']
    for (let x = 0; x < w; x += 16) {
      for (let y = -rand() * 365; y < h; y += 365) {
        c.fillStyle = grain[Math.floor(rand() * grain.length)]
        c.fillRect(x, y, 16, 366)
        c.fillStyle = '#6f39183b'
        c.fillRect(x, y, 1, 365)
        c.fillRect(x, y, 16, 1)
      }
    }
    for (let i = 0; i < 9800; i++) {
      c.fillStyle = i % 2 ? '#fef6df14' : '#68250012'
      c.fillRect(rand() * w, rand() * h, 1 + rand(), rand() * 86)
    }
    for (let i = -3; i <= 3; i++) {
      const x = w / 2 + i * 57, y = 1100 + Math.abs(i) * 55
      c.fillStyle = '#663726'
      c.beginPath()
      c.moveTo(x, y - 25)
      c.lineTo(x + 9, y + 26)
      c.lineTo(x - 9, y + 26)
      c.fill()
      c.beginPath()
      c.arc(x, 1430, 4, 0, Math.PI * 2)
      c.fill()
    }
    const reflection = c.createLinearGradient(0, 0, w, 0)
    for (const x of [0, 0.16, 0.35, 0.44, 0.56, 0.65, 0.84, 1])
      reflection.addColorStop(x, [0.16, 0.44, 0.56, 0.84].includes(x) ? '#fffbea45' : '#ffffff00')
    c.fillStyle = reflection
    c.fillRect(0, 0, w, h)
  })
  return new T.MeshPhongMaterial({ map, shininess: 25, specular: 0x7d695b })
}

function pinModel() {
  const points = [
    [0, 0], [.12, 0], [.17, .08], [.205, .2], [.21, .29], [.205, .38],
    [.18, .49], [.125, .64], [.09, .76], [.086, .86], [.093, .94],
    [.126, 1.02], [.133, 1.09], [.11, 1.16], [.06, 1.2], [0, 1.215],
  ]
  const geometry = new T.LatheGeometry(points.map(([x, y]) => new T.Vector2(x, y)), 24)
  const map = texture(8, 256, (c, w, h) => {
    c.fillStyle = '#fffefa'
    c.fillRect(0, 0, w, h)
    c.fillStyle = '#ed153f'
    c.fillRect(0, 90, w, 10)
    c.fillRect(0, 109, w, 10)
  })
  return new T.Mesh(geometry, new T.MeshPhongMaterial({ map, shininess: 36, specular: 0xaaaaaa }))
}

function backboard() {
  const map = texture(1024, 256, (c, w, h) => {
    const glow = c.createLinearGradient(0, 0, 0, h)
    glow.addColorStop(0, '#160b32')
    glow.addColorStop(1, '#5922a9')
    c.fillStyle = glow
    c.fillRect(0, 0, w, h)
    for (const dir of [-1, 1]) {
      c.save()
      c.translate(dir === 1 ? 0 : w, 0)
      c.scale(dir, 1)
      for (let i = 0; i < 3; i++) {
        c.strokeStyle = ['#9562ff', '#ff79ca', '#83dffa'][i]
        c.lineWidth = 12
        c.beginPath()
        c.moveTo(0, 92 + i * 29)
        c.lineTo(115, 92 + i * 29)
        c.lineTo(220, 22 + i * 29)
        c.stroke()
      }
      c.restore()
    }
    c.fillStyle = 'white'
    c.font = '900 166px Body, sans-serif'
    c.textAlign = 'center'
    c.fillText('bloop', 492, 170)
    c.fillStyle = '#d2ff69'
    c.beginPath()
    c.arc(742, 154, 17, 0, Math.PI * 2)
    c.fill()
  })
  return new T.MeshBasicMaterial({ map })
}

function alley(scene, pin) {
  const wood = maple(), logo = backboard()
  const neon = unlit('#9aefff'), violet = unlit('#a088ff'), pink = unlit('#ff8cde')
  const dark = new T.MeshPhongMaterial({ color: '#272145', shininess: 24 })
  box(scene, '#201434', 0, 3.8, -13.6, 40, 10, 0.5)
  box(scene, '#211943', 0, 6, 0, 40, 0.25, 30)
  for (let z = -12; z < 7; z += 3) box(scene, violet, 0, 5.86, z, 32, .03, .14)
  const extras = new T.InstancedMesh(pin.geometry, pin.material, 40)
  let index = 0
  for (let i = -2; i <= 2; i++) {
    const x = i * 5.55
    plane(scene, wood, x, 0, -3, 4.18, 20)
    box(scene, dark, x, -.28, -3, 5.56, .26, 20)
    for (const sign of [-1, 1]) {
      const gutter = mesh(scene, new T.CylinderGeometry(.265, .265, 20, 12, 1, true, 0, Math.PI),
        new T.MeshPhongMaterial({ color: '#43365c', side: T.DoubleSide }), x + sign * 2.35, .02, -3)
      gutter.rotation.x = Math.PI / 2
      box(scene, dark, x + sign * 2.68, 0, -3, .15, .16, 20)
      box(scene, neon, x + sign * 2.68, .09, -3, .055, .025, 20)
      box(scene, dark, x + sign * 2.52, .9, -11.9, .28, 1.8, 2.2)
      box(scene, pink, x + sign * 2.51, 1.03, -10.78, .075, 1.95, .04)
    }
    box(scene, '#0f0b22', x, .85, -12.98, 5.52, 1.8, .2)
    box(scene, dark, x, 2.65, -11.36, 5.55, 1.92, 1)
    box(scene, violet, x, 3.63, -10.8, 5.35, .07, .12)
    box(scene, neon, x, 1.71, -10.84, 5.4, .08, .1)
    mesh(scene, new T.PlaneGeometry(5.3, 1.75), logo, x, 2.67, -10.84)
    if (i) {
      for (const p of pins)
        extras.setMatrixAt(index++, new T.Matrix4().makeTranslation(x + pinX(p), 0, pinZ(p)))
    }
  }
  scene.add(extras)
}

export function bowling(scene, camera) {
  scene.background = new T.Color('#211838')
  const pin = pinModel()
  alley(scene, pin)
  const shadow = shadows()
  const rack = pins.map((p) => {
    const body = pin.clone()
    scene.add(body)
    return { body, p, shade: shadow(scene, pinX(p), pinZ(p), .94, .72) }
  })
  const rim = new T.DirectionalLight('#c699ff', 2)
  rim.position.set(1, 2, -4)
  scene.add(rim)
  const ball = group(scene)
  const enamel = new T.MeshPhongMaterial({ color: 'white', specular: 0x9292ab, shininess: 65 })
  mesh(ball, new T.SphereGeometry(.38, 48, 32), enamel)
  for (const [x, y] of [[-.086, .22], [.064, .24], [.02, .10]]) {
    const hole = oval(ball, '#19112b', x, y, Math.sqrt(.38 ** 2 - x ** 2 - y ** 2), .045, .045, .009)
    hole.lookAt(hole.position.clone().multiplyScalar(2))
  }
  const shade = shadow(scene, 0, 0, 1.2, 1.1)
  const contact = shadow(scene, 0, 0, .66, .64)
  const guide = group(scene)
  for (let i = 0; i < 14; i++)
    plane(guide, unlit('#ffffff'), 0, .009, .65 - i * .58, .048, .32)

  return (a, t, color) => {
    const shot = a.shot
    const f = shot ? Math.min(1, Math.max(0, (t - shot.start) / shot.duration)) : 0
    const age = shot?.down ? Math.max(0, t - a.hitAt) : 0
    const x = shot?.gutter ? Math.sign(shot.x) * 2.35 : (shot?.x ?? a.x) * lane
    const z = foul + (deck - foul) * f - 9 * age
    guide.visible = !shot
    guide.position.x = x
    ball.visible = shade.visible = contact.visible = z > -12.75
    ball.position.set(x, shot?.gutter ? .27 : .38, z)
    ball.rotation.x = (z - foul) / .38
    enamel.color.set(color)
    shade.position.set(x + .04, .006, z)
    contact.position.set(x, .007, z)
    for (let i = 0; i < rack.length; i++) {
      const { body, p, shade } = rack[i]
      const dt = shot?.down?.[i] ? Math.max(0, age - .068 * p.row - .045 * Math.abs(pinX(p) - x)) : 0
      const dir = pinX(p) < x ? -1 : 1
      const fall = Math.min(1, dt * 4.7)
      const dx = dir * (0.32 + (i % 3) * .22) * fall
      body.position.set(pinX(p) + dx, .19 * fall + .21 * Math.sin(Math.PI * fall), pinZ(p) - dt * (1.3 + i % 4 * .42))
      body.rotation.set(-1.55 * fall, -dir * fall * (1 + i * .46), .24 * dir * fall)
      shade.position.set(body.position.x, .006, body.position.z)
    }
    camera.position.set(x * f * .43, 2.35 + f * .28, 6.2 - 9.65 * f)
    camera.lookAt(0, .8 - .65 * f, -3.55 - 6.9 * f)
  }
}
