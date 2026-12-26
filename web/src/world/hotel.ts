import * as T from 'three'
import { makeInterior } from './interior'
import { makeSuite, residentPosition } from './suites'
import { makeFable } from '../characters/fable'
import { clamp, point, randomSequence, roomExit, type Point } from './layout'
import { wings, fableArrived, fableSettled, type Save } from '../game/progress'
import { travellers, type Furnishing } from '../game/album'

export const roomNames = {
  lobby: 'Acorn Inn',
  gallery: 'Nature Gallery',
  guest: 'Guest room',
  attic: 'Fable’s attic',
  ...Object.fromEntries(wings.map((w) => [w.id, w.name])),
} as Record<string, string>

export function floor(p: Point) {
  return point(clamp(p.x, -4, 4), clamp(p.z, 0.46, roomExit.z))
}
export type Visit = 'garden' | 'kitchen' | 'aquarium' | 'desk' | 'stairs' | 'fable' | 'resident' | 'souvenir' | Furnishing | 'bell'
type Spot = {
  id: Visit
  name: string
  icon: string
  at: Point
  prop: Point
  height: number
  width: number
}
export function roomSpots(id: string, state: Save): Spot[] {
  if (id === 'guest' || id === 'gallery') {
    const spot = (id: Visit, name: string, icon: string, x: number, height: number): Spot => ({
      id, name, icon, at: point(x, 0.74), prop: point(x, -1.18), height, width: 0.98,
    })
    if (id === 'gallery') return [
      spot('garden', 'Butterfly garden', 'butterfly', -3.1, 3.84),
      spot('kitchen', 'Kitchen', 'apple', 0, 2.48),
      spot('aquarium', 'Aquarium', 'fish', 3.1, 3.84),
    ]
    const guest = state.album.guest
    if (guest) return [spot('bell', travellers[guest].name, 'paw', 1, guest === 'clover' ? 3.4 : 2.78)]
    return [
      spot('quilt', 'Quilt', 'outfits', -3.03, 2.26),
      spot('lamp', 'Lamp', 'star', -0.96, 2.27),
      spot('bell', 'Bell', 'key', 1, 2.25),
      spot('table', 'Table', 'glass', 3.16, 2.28),
    ]
  }
  const fable: Spot = {
    id: 'fable',
    name: 'Fable',
    icon: 'paw',
    at: point(1.21, 0.77),
    prop: point(1.21, -0.65),
    height: 2.5,
    width: 0.85,
  }
  if (id === 'lobby')
    return [
      {
        id: 'stairs',
        name: 'Rooms',
        icon: 'key',
        at: point(-3.78, 0.72),
        prop: point(-3.85, -1.2),
        height: 3.86,
        width: 1.16,
      },
      {
        id: 'desk',
        name: 'Front desk',
        icon: 'key',
        at: point(-1.01, 0.56),
        prop: point(-1.1, -1.58),
        height: 2.32,
        width: 1.82,
      },
      ...(fableArrived(state) ? [fable] : []),
    ]
  if (id === 'attic')
    return [
      {
        id: 'desk',
        name: 'Writing desk',
        icon: 'star',
        at: point(-1.29, 0.58),
        prop: point(-1.29, -1.54),
        height: 2.75,
        width: 1.67,
      },
      fable,
    ]
  const { host, hat } = wings.find((w) => w.id === id)!
  const prop = residentPosition(id)
  return [
    {
      id: 'resident',
      name: host,
      icon: 'paw',
      at: point(prop.x, 0.95),
      prop,
      height: 2.45,
      width: 0.9,
    },
    {
      id: 'souvenir',
      name: hat,
      icon: 'outfits',
      at: point(0, 0.6),
      prop: point(0, -1.54),
      height: 2.53,
      width: 1.05,
    },
  ]
}

const glow: Record<string, number> = {
  lobby: 0xffa54e,
  gallery: 0xffedb0,
  guest: 0xffcf86,
  bakery: 0xff9351,
  baths: 0x9befff,
  hollow: 0xd391ff,
  snow: 0x89caff,
  tea: 0xffb8ba,
  attic: 0x819eff,
  moon: 0x8f93ff,
}

export function makeHotel(touch: boolean) {
  const scene = new T.Scene()
  scene.background = new T.Color('#452019')
  const room = makeInterior()
  const guest = makeFable()
  const sky = new T.HemisphereLight(0xfff0d5, 0xffbc89, 1.85)
  const key = new T.DirectionalLight(0xfff0d8, 2.32)
  key.position.set(-5, 9, 4)
  key.castShadow = true
  Object.assign(key.shadow.camera, { left: -13, right: 13, top: 13, bottom: -13, near: 0.25, far: 28 })
  key.shadow.mapSize.setScalar(touch ? 1024 : 2048)
  key.shadow.bias = -0.00028
  key.shadow.normalBias = 0.014
  key.shadow.radius = touch ? 3 : 6
  key.shadow.blurSamples = 8
  const hearth = new T.PointLight(0xff8838, 5, 5)
  const windowLight = new T.PointLight(0xffe2bc, 9, 7)
  guest.root.traverse((obj) => {
    obj.castShadow = obj.receiveShadow = false
  })
  guest.root.scale.setScalar(0.833)
  scene.add(sky, key, hearth, windowLight, room.root, guest.root)

  // Dust in the light. The guest rooms use the same volume for petals, snow and sparks.
  const count = 62,
    rng = randomSequence(641)
  const motes = new T.InstancedMesh(
    new T.IcosahedronGeometry(0.021, 0),
    new T.MeshBasicMaterial({ color: 0xffdf93, transparent: true, opacity: 0.68, depthWrite: false }),
    count,
  )
  const specks = Array.from({ length: count }, () => [
    rng() * 10 - 5,
    rng() * 5.8,
    rng() * 4.8 - 3.25,
    rng() * 0.87 + 0.39,
  ])
  const pose = new T.Object3D()
  motes.frustumCulled = false
  scene.add(motes)
  const suites = new Map<string, ReturnType<typeof makeSuite>>()
  let suite: ReturnType<typeof makeSuite> | undefined
  let id = ''
  let lamp: string | undefined
  function refresh(state: Save) {
    const arrived = fableArrived(state)
    const arriving = arrived && !fableSettled(state)
    const changed = room.suitcase.visible !== arriving
    room.suitcase.visible = arriving
    guest.root.visible = arrived && (id === 'attic' || id === 'lobby')
    guest.pages.visible = fableSettled(state)
    if (id === 'gallery') return suite!.gallery!.refresh(state.album)
    if (id === 'guest') {
      hearth.color.set([0xffb448, 0x50fffa, 0xb7a8ff][state.album.decor.lamp])
      return suite!.guestRoom!.refresh(state.album)
    }
    if (id !== 'attic' || lamp === state.lamp) return changed
    lamp = state.lamp
    suite!.setLamp(lamp)
    hearth.color.set(lamp === 'rose' ? 0xff765e : 0xff9a47)
    return true
  }

  function open(next: string, state: Save) {
    if (suite) scene.remove(suite.root)
    id = next
    room.set(id)
    suite = undefined
    if (id !== 'lobby') {
      if (!suites.has(id)) suites.set(id, makeSuite(id))
      suite = suites.get(id)!
      scene.add(suite.root)
    }
    guest.root.position.set(id === 'attic' ? 1.23 : 1.16, 0.012, -0.66)
    const night = ['moon', 'attic', 'snow', 'hollow'].includes(id)
    sky.color.set(night ? 0xc2ccff : 0xfff0d5)
    sky.groundColor.set(night ? 0xf38574 : 0xffbc89)
    sky.intensity = night ? 1.46 : 1.85
    key.intensity = night ? 1.59 : 2.32
    key.color.set(night ? 0xffdbc3 : 0xfff0d8)
    windowLight.color.set(glow[id])
    if (id === 'snow' || id === 'bakery') windowLight.position.set(0, 4.6, -1.1)
    else windowLight.position.set(0, 3.7, -2.6)
    windowLight.intensity = night ? 17 : 9
    const source = id === 'lobby' ? 2.83 : id === 'bakery' ? -3.24 : id === 'attic' ? -1.57 : id === 'guest' ? -0.96 : 0
    hearth.position.set(source, id === 'attic' ? 1.97 : 1.2, -0.82)
    hearth.color.set(id === 'attic' && state.lamp === 'rose' ? 0xff765e : 0xff9a47)
    motes.material.color.set(id === 'snow' ? 0xfffaff : id === 'tea' ? 0xff9ebc : 0xffe4a4)
    refresh(state)
  }

  function update(t: number) {
    const lit = ['attic', 'lobby', 'snow', 'bakery', 'guest'].includes(id)
    hearth.intensity = lit ? 5.8 + 0.43 * Math.cos(t * 3.3) + 0.26 * Math.cos(t * 8.6) : 0.22
    room.update(t)
    suite?.update(t)
    if (guest.root.visible) guest.update(t)
    const fall = id === 'snow' || id === 'tea'
    for (let i = 0; i < count; i++) {
      const [x, y, z, r] = specks[i]
      const a = t * r
      const size = r * (1.05 + 0.55 * Math.sin(a * 2.31 + i)) * (fall ? 1.52 : 0.81)
      const drift = (y + a * (fall ? 0.62 : 0.18)) % 5.8
      pose.position.set(x + 0.26 * Math.sin(a), fall ? 5.8 - drift : drift, z + 0.16 * Math.cos(a))
      pose.rotation.set(i + a, a * 0.7, i)
      pose.scale.set(size, size * (id === 'tea' ? 0.47 : 1), size)
      pose.updateMatrix()
      motes.setMatrixAt(i, pose.matrix)
    }
    motes.instanceMatrix.needsUpdate = true
  }
  return { scene, open, refresh, update }
}
