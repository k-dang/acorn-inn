import * as T from 'three'
import { picnic } from '../world/layout'
import { makeCharacter } from './residents'

export function makeFable() {
  const { root, head, eyes, part } = makeCharacter('fable')
  const tail = part('Tail')
  const pages = part('Book')
  const arms = [part('PawL'), part('PawR')]
  const height = head.position.y
  root.add(tail, pages, ...arms)
  root.position.set(picnic.x + 0.994, 0.408, picnic.z - 0.303)
  root.rotation.y = -0.26
  root.scale.setScalar(0.97)
  return {
    root,
    pages,
    update(t: number, sharing = 0) {
      if (!root.visible) return
      const reading = pages.visible
      tail.scale.x = reading ? 1 : -1
      head.position.y = height + 0.016 * Math.sin(t * 2.3)
      eyes.morphTargetInfluences![0] = 1 - T.MathUtils.smoothstep(Math.abs(t % 4.7 - 2.35), 0.025, 0.173)
      const nod = reading ? 0.14 * (1 + Math.sin(t * 0.98)) : sharing * (0.18 + 0.14 * Math.sin(t * 6))
      head.rotation.set(-0.49 + nod, 0.11 * Math.cos(t * 1.14), 0.06 * Math.sin(t * 1.07))
      tail.rotation.z = 0.066 * Math.sin(t * 1.8)
      pages.rotation.x = 0.045 * Math.sin(t * 1.57)
      arms.forEach((arm, i) => {
        arm.rotation.set(reading ? -1.19 : -0.08 - sharing, 0, (i ? 1 : -1) * (reading ? -0.087 : 0.205))
      })
    },
  }
}
