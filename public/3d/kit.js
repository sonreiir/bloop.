import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

export const vec = (x, y, z) => new T.Vector3(x, y, z)

export function group(parent, x = 0, y = 0, z = 0) {
  const node = new T.Group()
  node.position.set(x, y, z)
  parent.add(node)
  return node
}

export function mesh(parent, geometry, material, x = 0, y = 0, z = 0) {
  if (!material.isMaterial) material = new T.MeshPhongMaterial({ color: material, specular: 0x141414 })
  const object = new T.Mesh(geometry, material)
  object.position.set(x, y, z)
  parent.add(object)
  return object
}

export const box = (parent, material, x, y, z, w, h, d) =>
  mesh(parent, new T.BoxGeometry(w, h, d), material, x, y, z)

export function oval(parent, material, x, y, z, w, h, d, sides = 16) {
  const object = mesh(parent, new T.SphereGeometry(1, sides, sides / 2), material, x, y, z)
  object.scale.set(w, h, d)
  return object
}

export function rod(parent, material, start, end, radius, base = radius, sides = 10) {
  const a = vec(...start), b = vec(...end)
  const object = mesh(parent, new T.CylinderGeometry(radius, base, a.distanceTo(b), sides), material)
  object.position.lerpVectors(a, b, 0.5)
  object.quaternion.setFromUnitVectors(vec(0, 1, 0), b.sub(a).normalize())
  return object
}

export function texture(width, height, paint) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  paint(canvas.getContext('2d'), width, height)
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  return map
}

export function plane(parent, material, x, y, z, width, height) {
  const object = mesh(parent, new T.PlaneGeometry(width, height), material, x, y, z)
  object.rotation.x = -Math.PI / 2
  return object
}

export const unlit = (color) => new T.MeshBasicMaterial({ color })

export function shadows() {
  const map = texture(96, 96, (ctx) => {
    const grad = ctx.createRadialGradient(48, 48, 0, 48, 48, 48)
    grad.addColorStop(0, '#13102eaf')
    grad.addColorStop(0.5, '#14123766')
    grad.addColorStop(1, '#16103600')
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, 96, 96)
  })
  const material = new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false })
  return (parent, x, z, width, depth) => plane(parent, material, x, 0.005, z, width, depth)
}

export function randomSequence(seed) {
  return () => {
    seed = (1664525 * seed + 1013904223) >>> 0
    return seed / 4294967296
  }
}

// Bake local transforms and solid colours into one geometry for static scenery.
export function batch(root) {
  root.updateWorldMatrix(true, true)
  const inverse = root.matrixWorld.clone().invert()
  const pieces = []
  root.traverse((object) => {
    if (!object.isMesh) return
    const source = object.geometry
    const part = source.index ? source.toNonIndexed() : source.clone()
    part.applyMatrix4(new T.Matrix4().multiplyMatrices(inverse, object.matrixWorld))
    part.deleteAttribute('uv')
    const count = part.attributes.position.count
    const colors = new Float32Array(count * 3)
    for (let i = 0; i < count; i++) object.material.color.toArray(colors, i * 3)
    part.setAttribute('color', new T.BufferAttribute(colors, 3))
    pieces.push(part)
    source.dispose()
    object.material.dispose()
  })
  root.clear()
  const combined = mergeGeometries(pieces)
  for (const piece of pieces) piece.dispose()
  return mesh(root, combined, new T.MeshPhongMaterial({ vertexColors: true, specular: 0x0a0a0a }))
}
