import * as T from 'three'
import { batch, box, group, mesh, plane, randomSequence, rod, texture } from './kit.js'

export function sky(scene, winter) {
  scene.background = texture(16, 512, (ctx, w, h) => {
    const grad = ctx.createLinearGradient(0, 0, 0, h * 0.53)
    grad.addColorStop(0, winter ? '#398cd7' : '#58baff')
    grad.addColorStop(.8, '#d6f1ff')
    grad.addColorStop(1, '#fff5e0')
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, w, h)
  })
  scene.fog = new T.Fog(winter ? '#c1e3ff' : '#d7eedd', winter ? 18 : 32, winter ? 132 : 128)
}

// The same seed gives each lane matching landscape detail, independent of frame rate.
export function pine(parent, x, z, height, winter, compact = false) {
  const tree = group(parent, x, 0, z)
  tree.scale.setScalar(height)
  if (compact) {
    mesh(tree, new T.ConeGeometry(.25, .79, 6), '#285670', 0, .41, 0)
    mesh(tree, new T.ConeGeometry(.22, .77, 6), '#c9e6ff', 0, .56, 0)
    mesh(tree, new T.ConeGeometry(.17, .58, 6), '#edfaff', 0, .71, 0)
    return
  }
  rod(tree, '#674638', [0, 0, 0], [0, .45, 0], .022, .033, 6)
  for (let i = 0; i < 3; i++) {
    const y = .14 + .19 * i, r = .22 - .04 * i
    rod(tree, winter ? '#204959' : ['#265434', '#367344', '#509353'][i],
      [0, y, 0], [0, y + .48, 0], 0, r, 7)
    if (winter)
      rod(tree, '#e3f2ff', [0, y + .062, 0], [0, y + .51, 0], 0, r * .93, 7)
  }
}

export function ground(scene, winter) {
  const rand = randomSequence(126)
  const map = texture(768, 1024, (c, w, h) => {
    c.fillStyle = winter ? '#e5f4ff' : '#85b348'
    c.fillRect(0, 0, w, h)
    for (let i = 0; i < 8; i++) {
      c.fillStyle = winter ? '#87b4e21a' : '#283a1418'
      c.fillRect(0, i * h / 8, w, h / 16)
    }
    for (let i = 0; i < 65000; i++) {
      c.fillStyle = i % 2 ? '#f5ffff2c' : winter ? '#617eac19' : '#304e1230'
      c.fillRect(rand() * w, rand() * h, 1 + rand() * 2, rand() * (winter ? 14 : 5))
    }
    if (winter) {
      c.fillStyle = '#7398bc1a'
      for (let i = 0; i < w; i += 4) c.fillRect(i, 0, 1, h)
    }
  })
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.repeat.set(10, 12)
  plane(scene, new T.MeshPhongMaterial({ map, specular: 0x080808 }), 0, 0, -30, 120, 144)
  return map
}

// Build a faceted ridge from a sequence of irregular crests and foothills.
export function mountains(scene, winter) {
  const rand = randomSequence(68)
  const rocks = group(scene)
  for (let i = 0; i < 13; i++) {
    const x = (i - 6) * (winter ? 12 : 1.7)
    const z = -68 - rand() * 22
    const h = (winter ? 10 : 3.5) + rand() * (winter ? 15 : 3)
    const r = winter ? 14 + rand() * 10 : 4 + rand() * 4
    const base = mesh(rocks, new T.ConeGeometry(r, h, 7), winter ? '#6585a7' : '#528e60', x, h / 2, z)
    base.rotation.y = rand()
    if (winter) {
      const cap = mesh(rocks, new T.ConeGeometry(r * .48, h * .49, 7), '#f3fbff', x, .77 * h, z)
      cap.rotation.y = base.rotation.y
    }
  }
  batch(rocks).geometry.computeVertexNormals()
}

export function fence(root, x, z, length) {
  for (let i = 0; i <= length; i += 1.5)
    box(root, '#845636', x + i, .38, z, .092, .76, .12)
  for (const y of [.3, .61])
    box(root, '#ad8050', x + length / 2, y, z + .08, length, .105, .055)
}
