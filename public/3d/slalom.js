import * as T from 'three'
import { gateAt, gateRadius } from '../sports.js'
import { batch, box, group, mesh, oval, randomSequence, rod, shadows, vec } from './kit.js'
import { ground, mountains, pine, sky } from './outdoors.js'

const width = 5, speed = 7.6
const navy = '#18243e', white = '#faffff'

function piste(scene, compact) {
  sky(scene, true)
  const snow = ground(scene, true)
  mountains(scene, true)
  const rand = randomSequence(45)
  const woods = group(scene)
  for (const dir of [-1, 1]) {
    const x = 6.7 * dir
    box(scene, '#79b8eb', 5.85 * dir, .005, -30, .065, .005, 75)
    for (let i = 0; i < 10; i++) {
      const z = i * 4
      pine(woods, x + dir * (1.45 + rand() * 3), z + rand(), 3.2 + rand() * 4.4, true, compact)
      if (!compact) pine(woods, x + dir * (5 + rand() * 3), z, 5 + rand() * 5, true)
      box(woods, '#205590', x, .48, z, .074, 1, .074)
      box(woods, '#2684da', x, .77, z + 2, .05, .18, 4)
      box(woods, '#b8d5f5', x, .48, z + 2, .05, .4, 4)
      for (let j = 0; j < 5; j++) {
        const streak = box(woods, '#c6e1f4', rand() * 5.1 * dir, .006, z + rand() * 3, .04, .003, 1.4)
        streak.rotation.y = (rand() - .5) * .19
      }
    }
  }
  batch(woods)
  const sections = [woods, woods.clone()]
  if (!compact) sections.push(woods.clone())
  scene.add(...sections.slice(1))
  return (travel) => {
    snow.offset.y = travel / 12
    for (let i = 0; i < sections.length; i++) sections[i].position.z = (travel % 40) - 40 * (i + 1) + 6
  }
}

function gate(scene, seed, index) {
  const pos = gateAt(seed, index)
  const root = group(scene)
  const color = index % 2 ? '#0e5cdb' : '#f42045'
  for (const dir of [-1, 1]) {
    const x = dir * gateRadius * width
    rod(root, color, [x, 0, 0], [x, 2.05, 0], .042)
    rod(root, navy, [x, 0, 0], [x, .35, 0], .061)
    const panel = group(root, x, 1.56, 0)
    panel.rotation.y = -.12 * dir
    box(panel, color, dir * .46, 0, 0, .92, .68, .055)
    box(panel, white, dir * .46, 0, .032, .9, .126, .02)
    rod(root, color, [x + dir * .91, 0, .11], [x + dir * .91, 2, .11], .032)
    const shade = box(root, '#99bddd', x + .47, .01, -.25, 1.18, .008, .07)
    shade.rotation.y = .48
  }
  box(root, color, 0, .012, 0, gateRadius * 2 * width, .006, .085)
  batch(root)
  return (time) => {
    const z = (time - pos.time) * speed
    root.visible = z < 5 && z > -65
    root.position.set(pos.x * width, 0, z)
  }
}

function skier(scene) {
  const body = group(scene)
  const boots = group(body)
  const racer = group(body, 0, .18, 0)
  const suit = new T.Group()
  const shade = shadows()(scene, 0, 0, 1.48, 2.05)
  for (const s of [-1, 1]) {
    const x = .22 * s
    // Boots and skis stay flat on the snow while the skier leans into the turn.
    box(boots, navy, x, .041, 0, .132, .055, 1.68)
    box(boots, '#ff463c', x, .077, 0, .12, .02, 1.69)
    box(boots, white, x, .089, .52, .12, .01, .1)
    box(boots, navy, x, .077, -.936, .128, .06, .232).rotation.x = .33
    box(boots, '#ff9947', x, .096, -.94, .123, .02, .226).rotation.x = .33
    box(boots, white, x, .16, -.04, .18, .145, .38)
    box(boots, navy, x, .24, .032, .17, .15, .16)
    const hip = [.145 * s, .56, .075], knee = [.18 * s, .34, -.325]
    rod(racer, navy, [x, .05, 0], knee, .094, .077)
    rod(racer, navy, knee, hip, .132, .105)
    oval(racer, navy, ...knee, .11, .11, .11)
    rod(suit, white, [x, .16, -.115], [x, .23, -.185], .091)
    const shoulder = [.23 * s, .99, -.19]
    const elbow = [.42 * s, .78, -.04], glove = [.56 * s, .68, -.315]
    rod(suit, white, shoulder, elbow, .09, .11)
    oval(suit, white, ...elbow, .097, .097, .097)
    rod(racer, white, elbow, glove, .07, .084)
    oval(racer, navy, ...glove, .098, .102, .115)
    rod(racer, '#344259', glove, [.72 * s, -.05, .93], .015)
    oval(racer, navy, .7 * s, .04, .79, .062, .036, .02, 8)
  }
  batch(boots)
  oval(racer, navy, 0, .57, .045, .281, .163, .19)
  rod(suit, white, [0, .565, .05], [0, .99, -.19], .28, .225, 16)
  rod(racer, white, [0, .64, .011], [0, .70, -.021], .25, .243, 16)
  oval(suit, white, 0, .984, -.19, .32, .15, .222)
  oval(racer, navy, 0, 1.1, -.208, .2, .13, .15)
  oval(suit, white, 0, 1.296, -.274, .225, .234, .239, 24)
  oval(racer, navy, 0, 1.28, -.268, .231, .079, .248, 24)
  oval(racer, white, 0, 1.304, -.27, .057, .239, .255)
  batch(racer)
  const jacket = batch(suit).material
  racer.add(suit)
  const trails = []
  for (const s of [-1, 1]) {
    const path = new T.CatmullRomCurve3([vec(s * .22, .02, 0), vec(s * .22, .02, 1), vec(s * .22, .02, 4)])
    trails.push(mesh(scene, new T.TubeGeometry(path, 6, .022, 5), '#9cc4e8'))
  }
  return (a, t, color) => {
    const turn = a.speed / 1.65
    jacket.color.set(color)
    body.position.x = width * a.lane
    body.rotation.y = -.37 * turn
    shade.position.x = body.position.x + .12
    racer.rotation.z = -.37 * turn
    racer.position.y = .18 - .045 * Math.abs(turn) + .008 * Math.cos(9 * t)
    for (const trail of trails) {
      trail.position.x = body.position.x
      trail.rotation.y = -.55 * turn
    }
  }
}

export function slalom(scene, camera, seed, compact) {
  const slope = piste(scene, compact)
  const gates = Array.from({ length: 10 }, (_, i) => gate(scene, seed, i))
  const pose = skier(scene)
  return (a, time, color) => {
    slope(time * speed)
    for (const place of gates) place(time)
    pose(a, time, color)
    camera.position.set(a.lane * width * .74, 2.32, 5.12)
    camera.lookAt(a.lane * width * .24, .47, -5.3)
  }
}
