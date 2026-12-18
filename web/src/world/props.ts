import * as T from 'three'
import { Shapes } from './shapes'
import { Shade } from './terrain'
import { picnic, finds, ground } from './layout'
import { strawberry, flower, mushroom } from './garden'
import { shell } from './river'

export function blanket(shades: Shade[]) {
  const b = new Shapes()
  for (let x = 0; x < 10; x++)
    for (let z = 0; z < 7; z++) {
      const color = (x % 2) + (z % 2)
      b.add(
        'box',
        ['#fff2d7', '#ffb9a6', '#f8836e'][color],
        (x - 4.5) * 0.345,
        0.017,
        (z - 3) * 0.345,
        0.346,
        0.023,
        0.346,
      )
    }
  b.add('timber', '#905331', -0.7, 0.36, -0.3, 1, 0.64, 0.72)
  for (let i = 0; i < 5; i++)
    b.add('timber', i === 4 ? '#edaa53' : '#c67e3d', -0.7, 0.123 + i * 0.121, -0.3, 1.05, 0.102, 0.754)
  for (const x of [-1, -0.4]) b.add('timber', '#e5a659', x, 0.35, -0.296, 0.111, 0.64, 0.77)
  b.add('timber', '#e5a659', -0.7, 0.69, -0.3, 1.11, 0.098, 0.811)
  b.add('ring', '#edaf55', -0.7, 0.718, -0.3, 0.46, 0.435, 0.308)
  b.add('timber', '#fff2c6', 0.86, 0.222, -0.56, 0.93, 0.363, 0.862, 0.02, 0.12, 0.13)
  b.add('leaf', '#fa8160', 0.85, 0.426, -0.436, 0.153, 0.046, 0.118)
  for (let i = -1; i < 3; i++)
    b.add('petal', '#fa8160', 0.76 + i * 0.102, 0.44, -0.62 + 0.052 * i * (i - 1), 0.048, 0.043, 0.054)
  b.add('post', '#ffeac4', 0.22, 0.083, 0.552, 0.528, 0.097, 0.528)
  b.add('ring', '#fffdf3', 0.22, 0.13, 0.552, 0.56, 0.56, 0.387, Math.PI * 0.5)
  for (let k = 0; k < 3; k++)
    strawberry(b, 0.22 + 0.228 * Math.sin(k * 2.1), 0.258, 0.552 + 0.21 * Math.cos(k * 2.1), 0.161)
  shades.push([picnic.x, picnic.z, 2.47, 1.93, 0.34])
  const group = b.build()
  group.position.set(picnic.x, 0, picnic.z)
  group.rotation.y = -0.29
  return group
}
export function collectibles(shades: Shade[]) {
  return finds.map(({ at, id }) => {
    const b = new Shapes()
    if (id === 'berry') strawberry(b, 0, 0.332, 0, 0.329)
    if (id === 'mushroom') mushroom(b, 0, 0, 0, 1.04)
    if (id === 'flower') {
      b.add('stem', '#73a629', 0, 0.36, 0, 0.038, 0.72, 0.038)
      b.add('leaf', '#92be4a', -0.15, 0.26, 0, 0.21, 0.09, 0.116, 0, 0, -0.46)
      flower(b, 0, 0.683, 0, 0.4, '#ffcf31', '#ff8921', 1.06)
    }
    if (id === 'shell') shell(b, 0, 0, 0.31, 1.36)
    shades.push([at.x, at.z, 0.59, 0.55, 0.27])
    const art = b.build()
    art.position.set(at.x, ground(at.x, at.z), at.z)
    return { at, id, art }
  })
}

export function softShadow() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 96
  const g = canvas.getContext('2d')!,
    gradient = g.createRadialGradient(48, 48, 1, 48, 48, 47)
  gradient.addColorStop(0, 'rgba(74,35,12,.73)')
  gradient.addColorStop(0.5, 'rgba(81,50,9,.22)')
  gradient.addColorStop(1, 'rgba(81,50,9,0)')
  g.fillStyle = gradient
  g.fillRect(0, 0, 96, 96)
  const material = new T.MeshBasicMaterial({
    map: new T.CanvasTexture(canvas),
    transparent: true,
    depthWrite: false,
  })
  const mesh = new T.Mesh(new T.PlaneGeometry(1.85, 1.24), material)
  mesh.rotation.x = -Math.PI / 2
  mesh.position.y = 0.026
  return mesh
}
