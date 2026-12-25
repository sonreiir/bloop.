import * as T from 'three'
import { arrowAt, sight } from '../sports.js'
import { batch, box, group, mesh, oval, randomSequence, rod, shadows, texture } from './kit.js'
import { fence, ground, mountains, pine, sky } from './outdoors.js'

const center = 1.2

function target(scene, shadow) {
  const wood = group(scene)
  for (const side of [-1, 1]) {
    rod(wood, '#955e38', [side * .49, 0, 0], [side * .08, 1.77, -.2], .047, .057, 6)
    rod(wood, '#603c26', [side * .34, 0, -.62], [side * .08, 1.62, -.2], .047, .057, 6)
  }
  for (const y of [.35, .63]) box(wood, '#ac7647', 0, y, -.12, .87, .082, .09)
  batch(wood)
  shadow(scene, .15, -.18, 2.2, 1.4)
  // Target face at z = 0, centred on the optical axis. Ten equal scoring rings.
  rod(scene, '#70442b', [0, center, -.22], [0, center, -.01], .66, .66, 96)
  rod(scene, '#d79c54', [0, center, -.04], [0, center, -.005], .641, .641, 96)
  const map = texture(1024, 1024, (ctx) => {
    ctx.translate(512, 512)
    for (let i = 10; i >= 1; i--) {
      ctx.fillStyle = ['#ffda27', '#ff3438', '#099deb', '#202434', '#fffef9'][Math.floor((i - 1) / 2)]
      ctx.beginPath()
      ctx.arc(0, 0, i * 51.2, 0, 2 * Math.PI)
      ctx.fill()
      ctx.strokeStyle = i === 7 ? '#dbf0ff' : '#18172b'
      ctx.lineWidth = i % 2 ? 2 : 4
      ctx.stroke()
    }
    ctx.fillStyle = '#282132'
    ctx.fillRect(-10, -2, 20, 4)
    ctx.fillRect(-2, -10, 4, 20)
  })
  mesh(scene, new T.CircleGeometry(sight.radius, 100), new T.MeshBasicMaterial({ map }), 0, center, 0)
}

function rangeScenery(scene, range) {
  sky(scene, false)
  ground(scene, false)
  mountains(scene, false)
  const rand = randomSequence(91)
  const shadow = shadows()
  const straw = texture(256, 128, (c, w, h) => {
    c.fillStyle = '#d1a153'
    c.fillRect(0, 0, w, h)
    for (let i = 0; i < 1800; i++) {
      c.fillStyle = i % 2 ? '#fadb8e80' : '#7b471a55'
      c.fillRect(w * rand(), h * rand(), 3 + 22 * rand(), 1)
    }
  })
  const hay = new T.MeshPhongMaterial({ map: straw })
  const trees = group(scene)
  for (let i = 0; i < 46; i++) {
    const x = (rand() - .5) * 18
    const z = -6 - rand() * 29
    pine(trees, x, z, 1.4 + rand() * 2.25, false)
  }
  fence(trees, -7.5, -4.8, 15)
  for (const d of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const x = d * (2.1 + i * .72), z = -2 - i * .65
      pine(trees, x, z, 2.4 + rand(), false)
      shadow(scene, x, z, 2.15, 2.4)
    }
    for (let i = 0; i < 2; i++) {
      const x = d * (1.45 + i * .95)
      box(scene, hay, x, .22, -1.6, .9, .44, .6)
      shadow(scene, x, -1.6, 1.65, 1.5)
      for (const offset of [-.26, .26]) box(trees, '#875732', x + offset, .22, -1.6, .039, .45, .62)
    }
  }
  batch(trees)
  target(scene, shadow)
  // Point the windsock downwind. Stronger wind raises the free end.
  const wind = group(scene, range.wind < 0 ? -1.02 : -1.52, 0, -.45)
  if (range.wind < 0) wind.rotation.y = Math.PI
  rod(wind, '#46485b', [0, 0, 0], [0, 2.02, 0], .014, .02)
  oval(wind, '#ffd468', 0, 2.03, 0, .042, .042, .042)
  const point = (i) => [.025 + .118 * i, 1.89 - (6.6 - Math.abs(range.wind)) * .0028 * i * i, 0]
  for (let i = 0; i < 5; i++)
    rod(wind, i % 2 ? '#fffdf6' : '#ff4827', point(i), point(i + 1), .086 - .009 * i, .095 - .009 * i)
  batch(wind)
}

function recurve(scene, paint) {
  const bow = group(scene)
  // Local units here are pixels at the sight plane, positive y points up.
  const riser = group(bow, 117, -118, 0)
  riser.rotation.z = -.26
  rod(riser, '#271d2d', [0, -30, 0], [0, 28, 0], 10, 11)
  for (let i = -4; i <= 4; i++) rod(riser, '#54455a', [0, i * 6, 0], [0, i * 6 + 2, 0], 11, 11)
  for (const side of [-1, 1]) {
    const path = [[0, 27, 0], [8, 53, -3], [4, 82, -4], [-13, 135, 0], [-38, 181, 5], [-34, 194, 6]]
    for (let i = 1; i < path.length; i++) {
      const [x, y, z] = path[i - 1], [xx, yy, zz] = path[i]
      rod(riser, i === 1 || i === 4 ? paint : '#243047', [x, side * y, z], [xx, side * yy, zz],
        11 - 1.8 * i, 12 - (i - 1) * 1.8, 8)
    }
    rod(riser, '#eed498', [-38, side * 181, 6], [-105, -87, 38], .95)
  }
  rod(bow, '#303141', [-7, -175, 38], [119, -75, -38], 3.2)
  rod(bow, '#aab4ce', [119, -75, -38], [135, -62, -45], 0, 7)
  rod(bow, paint, [-7, -175, 38], [19, -154, 23], 5.2)
  bow.scale.setScalar(.78 / sight.focal)
  return bow
}

function arrow(scene, paint) {
  const root = group(scene)
  rod(root, '#171829', [0, 0, 0], [0, 0, .7], .009, .009, 7)
  for (let i = 0; i < 3; i++) {
    const fin = box(root, i === 0 ? '#fff5c3' : paint, 0, 0, .626, .006, .052, .114)
    fin.rotation.z = i * Math.PI / 3
  }
  oval(root, '#ffed8a', 0, 0, .708, .014, .014, .014, 8)
  return root
}

export function archery(scene, camera, range) {
  const { distance } = range
  camera.fov = T.MathUtils.radToDeg(2 * Math.atan(180 / sight.focal))
  camera.setViewOffset(480, 360, 240 - sight.x, 180 - sight.y, 480, 360)
  camera.position.set(0, center, distance)
  rangeScenery(scene, range)
  const paint = new T.MeshPhongMaterial({ color: '#ffffff', shininess: 60 })
  const bow = recurve(scene, paint)
  const arrows = Array.from({ length: 5 }, () => arrow(scene, paint))
  return (a, t, color) => {
    paint.color.set(color)
    bow.visible = !a.done && !a.shot
    bow.position.set(.022 * a.x, center - .022 * a.y, distance - .78)
    const shot = a.shot
    for (let i = 0; i < arrows.length; i++) {
      const dart = arrows[i], hit = a.impacts[i]
      const flying = i === a.impacts.length && shot && !shot.impact
      dart.visible = !!(hit || flying)
      if (!dart.visible) continue
      const f = flying ? T.MathUtils.clamp((t - shot.start) / shot.duration, 0, 1) : 1
      const point = hit || arrowAt(shot, range, f)
      dart.position.set(point.x + .05 * (1 - f), center - point.y - .17 * (1 - f), distance * (1 - f))
      dart.rotation.set(-.082, -.019 * range.wind, 0)
    }
  }
}
