import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { softShadow } from '../world/props'

const parts: Record<string, T.Mesh> = {}
export async function preloadResidents(url: string) {
  const { scene } = await new GLTFLoader().loadAsync(url)
  const coat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.86 })
  scene.traverse((part) => {
    if (!(part instanceof T.Mesh)) return
    part.material = coat
    parts[part.name] = part
  })
}

// Each location gets an independent pose while sharing the exported geometry.
export function makeCharacter(id: string) {
  const root = new T.Group()
  const part = (name: string) => parts[id + name].clone()
  const head = part('Head')
  const eyes = part('Eyes')
  const shadow = softShadow()
  shadow.scale.setScalar(0.8)
  root.add(part('Body'), head, shadow)
  head.attach(eyes)
  return { root, head, eyes, part }
}

export function makeResident(id: string) {
  const { root, head, eyes, part } = makeCharacter(id)
  const arms = part('Arms')
  const tail = part('Tail')
  root.add(arms, tail)
  root.scale.setScalar(0.833)
  const height = head.position.y
  return {
    root,
    update(t: number, excitement = 0) {
      const breath = Math.sin(t * 2)
      const lift = (1 + Math.sin(t * 1.35)) / 2
      arms.rotation.x = 0
      arms.rotation.z = 0
      head.position.y = height + breath * 0.014
      head.rotation.x = -0.32
      head.rotation.y = Math.sin(t * 0.86) * 0.11
      tail.rotation.y = Math.sin(t * 1.9) * 0.21
      if (id !== 'snow') eyes.scale.y = T.MathUtils.smoothstep(Math.abs(t % 4 - 2), 0, 0.12)
      switch (id) {
        case 'bakery': // Offer the tray
          arms.rotation.x = -0.26 * lift
          head.rotation.x += 0.13 * lift
          break
        case 'baths':
          head.rotation.z = breath * 0.08
          arms.rotation.z = breath * 0.06
          break
        case 'pip':
        case 'hollow': // Peek into the basket
          head.rotation.x += lift ** 3 * 0.39
          head.rotation.z = -lift * 0.15
          break
        case 'tea':
          arms.rotation.x = -0.39 * lift ** 2
          head.rotation.z = 0.09 * lift
          break
        case 'snow':
          head.rotation.x += 0.3 * lift ** 4
          head.rotation.z = 0.14 * lift
          break
        case 'moon':
          head.rotation.x -= lift * 0.21
          head.rotation.y *= 3
          arms.rotation.z = lift * 0.18
          break
      }
      head.rotation.x -= 0.24 * excitement
      head.position.y += 0.051 * excitement
      // Keep the raised basket handle below the chin.
      arms.rotation.x -= (id === 'pip' || id === 'hollow' ? 0.30 : 0.95) * excitement
      arms.rotation.z += 0.16 * excitement * Math.sin(14 * t)
    },
  }
}
