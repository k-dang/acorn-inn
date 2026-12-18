import * as T from 'three'
import { randomSequence } from './layout'
import { icon } from '../ui/icons'

export function gardenBreeze() {
  const random = randomSequence(457)
  const petals = new T.InstancedMesh(
    new T.SphereGeometry(1, 6, 4),
    new T.MeshLambertMaterial({ color: '#ffafb5' }),
    24,
  )
  const center = new T.Object3D()
  const pattern = Array.from({ length: petals.count }, () => [random(), random() * 6.28, random()])
  const wings = new T.InstancedMesh(new T.SphereGeometry(1, 8, 5), new T.MeshLambertMaterial(), 9)
  const meadow = [
    [-3.2, -0.91, '#ffbf27'],
    [8.43, -1.6, '#ffd441'],
    [-3.6, 5.34, '#f78b75'],
  ] as const
  const body = new T.Color('#783c27')
  meadow.forEach(([, , color], i) => {
    for (let j = 0; j < 3; j++) wings.setColorAt(i * 3 + j, j < 2 ? new T.Color(color) : body)
  })
  return {
    petals,
    wings,
    update(t: number) {
      pattern.forEach(([phase, angle, speed], i) => {
        const p = (phase + t * (0.093 + speed * 0.069)) % 1
        const x = [-8.84, -12.9, 14.25][i % 3]
        const z = [-3.91, 7.14, 2.65][i % 3]
        const size = 0.081 * Math.sin(p * 3.14159)
        center.position.set(
          x + Math.cos(angle) * 1.53 + 2 * p,
          (1 - p) * 3.9,
          z + Math.sin(angle + p * 4) * 1.37 + p,
        )
        center.scale.set(size, size * 0.32, size * 1.53)
        center.rotation.set(angle + 3 * p, t * 2 + angle, t + angle)
        center.updateMatrix()
        petals.setMatrixAt(i, center.matrix)
      })
      petals.instanceMatrix.needsUpdate = true
      meadow.forEach(([x, z], i) => {
        const time = t + i * 2.91
        const cx = x + 1.23 * Math.cos(time * 0.74),
          cz = z + 0.86 * Math.sin(time * 0.91)
        const y = 0.88 + 0.21 * Math.sin(time * 2.1) + 0.13 * Math.cos(time * 4.2)
        const angle = 0.76 * Math.cos(time)
        for (let side = 0; side < 2; side++) {
          const s = side ? 1 : -1
          const flap = (0.69 + 0.58 * Math.sin(time * 19)) * s
          const dx = 0.14 * s * Math.cos(flap)
          center.position.set(
            cx + dx * Math.cos(angle),
            y + 0.113 * Math.abs(Math.sin(flap)),
            cz - dx * Math.sin(angle),
          )
          center.scale.set(0.14, 0.033, 0.113)
          center.rotation.set(-0.27, angle, flap, 'YXZ')
          center.updateMatrix()
          wings.setMatrixAt(i * 3 + side, center.matrix)
          if (!side) continue
          center.position.set(cx, y, cz)
          center.scale.set(0.025, 0.03, 0.12)
          center.rotation.set(-0.31, angle, 0)
          center.updateMatrix()
          wings.setMatrixAt(i * 3 + 2, center.matrix)
        }
      })
      wings.instanceMatrix.needsUpdate = true
    },
  }
}

export function earn(celebrate: boolean) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const wallet = document.querySelector('#hud .counters [data-act=wallet]')!
  const box = wallet.getBoundingClientRect()
  const x = box.x + box.width * 0.31,
    y = box.y + box.height * 0.48
  const x0 = innerWidth * 0.5,
    y0 = innerHeight * 0.54
  for (let i = 0; i < (celebrate ? 18 : 8); i++) {
    const spark = document.createElement('i')
    spark.className = 'glint'
    spark.innerHTML = icon(i ? 'star' : 'acorn')
    document.body.append(spark)
    const a = i * 2.39,
      r = i % 2 ? 61 : 105
    const frames = i
      ? [
          { transform: `translate(${x0}px,${y0}px) scale(.08)` },
          {
            transform: `translate(${x0 + Math.cos(a) * r}px,${y0 + Math.sin(a) * r - 30}px) scale(.49) rotate(96deg)`,
            opacity: 1,
            offset: 0.65,
          },
          {
            transform: `translate(${x0 + Math.cos(a) * r * 1.2}px,${y0 + Math.sin(a) * r * 1.16}px) scale(.19)`,
            opacity: 0,
          },
        ]
      : [
          { transform: `translate(${x0}px,${y0}px) scale(.4)` },
          { transform: `translate(${x0 - 60}px,${y0 * 0.6}px) scale(1.35) rotate(-25deg)`, offset: 0.41 },
          { transform: `translate(${x}px,${y}px) scale(.54) rotate(25deg)` },
        ]
    const flight = spark.animate(frames, {
      duration: i ? 540 + i * 13 : 792,
      easing: i ? 'ease-out' : 'ease-in-out',
    })
    flight.onfinish = () => {
      spark.remove()
      if (!i) wallet.animate([{ scale: '1' }, { scale: '1.13' }, { scale: '1' }], { duration: 220 })
    }
  }
}
