import * as T from 'three'
import { bowling } from './bowling.js'
import { slalom } from './slalom.js'
import { archery } from './archery.js'

// One GPU context per browser, including a TV showing all twelve lanes.
// Each view paints the same set of meshes with the current player's pose.
let renderer, antialias
export function createScene(id, seed, range, width, count) {
  // Small TV tiles are already downsampled. Skip multisampling for those grids.
  const smooth = count <= 4
  if (renderer && antialias !== smooth) {
    renderer.dispose()
    renderer.forceContextLoss()
    renderer = null
  }
  if (!renderer) {
    const canvas = document.createElement('canvas')
    antialias = smooth
    const context = canvas.getContext('webgl2', { antialias, alpha: false })
    if (!context) return null
    renderer = new T.WebGLRenderer({ canvas, context, antialias })
  }
  // Draw all lanes before copying any of them to the screen. This avoids
  // synchronising the CPU and GPU separately for every player on the TV.
  const columns = Math.ceil(Math.sqrt(count))
  const rows = Math.ceil(count / columns)
  const height = width * .75
  renderer.setSize(width * columns, height * rows, false)
  renderer.setScissorTest(true)
  const scene = new T.Scene()
  const camera = new T.PerspectiveCamera(42, 4 / 3, 0.04, 260)
  const sun = new T.DirectionalLight(0xfff1de, 2.25)
  sun.position.set(-5, 9, 4)
  scene.add(sun, new T.HemisphereLight(0xe4f3ff, 0xafa0c8, 1.8))
  const update = id === 'archery' ? archery(scene, camera, range)
    : id === 'slalom' ? slalom(scene, camera, seed, width <= 448)
    : bowling(scene, camera)
  return {
    available: () => !renderer.getContext().isContextLost(),
    draw(index, athlete, time, color) {
      const x = index % columns * width
      const y = (rows - 1 - Math.floor(index / columns)) * height
      renderer.setViewport(x, y, width, height)
      renderer.setScissor(x, y, width, height)
      update(athlete, time, color)
      renderer.render(scene, camera)
    },
    copy(index, context) {
      const x = index % columns * width
      const y = Math.floor(index / columns) * height
      context.drawImage(renderer.domElement, x, y, width, height, 0, 0, 480, 360)
    },
    dispose() {
      const owned = new Set()
      if (scene.background?.isTexture) owned.add(scene.background)
      scene.traverse((object) => {
        if (!object.isMesh) return
        if (object.isInstancedMesh) owned.add(object)
        owned.add(object.geometry)
        const materials = Array.isArray(object.material) ? object.material : [object.material]
        for (const material of materials) {
          owned.add(material)
          if (material.map) owned.add(material.map)
        }
      })
      for (const asset of owned) asset.dispose()
      renderer.renderLists.dispose()
    },
  }
}
