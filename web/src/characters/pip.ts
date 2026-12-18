import * as T from 'three'
import { Shapes } from '../world/shapes'
import { picnic } from '../world/layout'
import { softShadow } from '../world/props'

// Pip sits on the paw-print cushion. The wiggle of his hood follows his head.
export function makePip() {
  const root = new T.Group()
  const head = new Shapes(),
    body = new Shapes(),
    book = new Shapes()
  const ginger = '#f79844',
    cream = '#fff0ce',
    yellow = '#ffba1f',
    ink = '#512920'
  body.add('fruit', yellow, 0, 0.46, 0, 0.448, 0.489, 0.414)
  body.add('leaf', '#ef8820', 0, 0.738, 0, 0.482, 0.136, 0.429)
  body.add('fruit', '#fff6e0', 0, 0.382, 0.404, 0.051, 0.047, 0.03)
  body.add('fruit', '#fff6e0', 0, 0.596, 0.402, 0.051, 0.047, 0.03)
  head.add('fruit', '#f5a617', 0, 0.013, -0.149, 0.742, 0.693, 0.61)
  head.add('fruit', ginger, 0, 0, 0, 0.73, 0.611, 0.584)
  head.add('fruit', cream, 0, -0.144, 0.073, 0.671, 0.459, 0.536)
  head.add('fruit', cream, 0, -0.064, 0.352, 0.238, 0.26, 0.259)
  head.add('leaf', ink, 0, -0.098, 0.612, 0.062, 0.041, 0.038)
  for (const sign of [-1, 1]) {
    body.add('leaf', cream, sign * 0.279, 0.128, 0.34, 0.174, 0.139, 0.23)
    body.add('leaf', yellow, sign * 0.361, 0.541, 0.318, 0.153, 0.134, 0.238, 0.35, -sign * 0.34)
    body.add('leaf', cream, sign * 0.313, 0.497, 0.501, 0.124, 0.123, 0.132)
    head.add('fruit', ginger, sign * 0.512, 0.433, -0.037, 0.19, 0.31, 0.19, -0.08, 0, -0.47 * sign)
    head.add('leaf', '#f0856b', sign * 0.545, 0.498, 0.08, 0.119, 0.19, 0.087, -0.05, 0, -0.47 * sign)
    head.add('leaf', ink, sign * 0.266, 0.039, 0.549, 0.061, 0.091, 0.043, 0, 0.36 * sign)
    head.add('petal', '#ffffff', sign * 0.269 - 0.01, 0.082, 0.584, 0.022, 0.023, 0.017)
    head.add('leaf', '#ffb29a', sign * 0.422, -0.115, 0.492, 0.098, 0.051, 0.028, 0, 0.45 * sign)
    head.add('stem', ink, sign * 0.052, -0.147, 0.608, 0.013, 0.115, 0.015, 0, 0, sign * 1.38)
    for (let i = 0; i < 2; i++) {
      head.add(
        'leaf',
        '#be592f',
        sign * 0.566,
        0.104 + i * 0.127,
        0.321 - i * 0.046,
        0.109,
        0.037,
        0.05,
        0,
        sign * 0.82,
        0.26 * sign,
      )
      head.add(
        'stem',
        '#975031',
        sign * 0.588,
        -0.177 - i * 0.068,
        0.438,
        0.009,
        0.245,
        0.009,
        0,
        0,
        sign * (1.53 + i * 0.23),
      )
    }
    book.add('timber', '#317a58', sign * 0.185, 0.437, 0.531, 0.389, 0.444, 0.069, -0.341, -0.29 * sign)
    book.add('timber', '#fff9d4', sign * 0.185, 0.479, 0.51, 0.366, 0.422, 0.031, -0.341, -0.29 * sign)
    book.add('leaf', '#ffcd53', sign * 0.193, 0.479, 0.587, 0.065, 0.073, 0.024, -0.32, -0.32 * sign)
  }
  for (let i = -1; i <= 1; i++)
    head.add(
      'leaf',
      '#bc5d29',
      i * 0.129,
      0.437,
      0.409 - Math.abs(i) * 0.018,
      0.036,
      0.152,
      0.036,
      -0.759,
      0.15 * i,
      0.05 * i,
    )
  const face = head.build(false)
  const pages = book.build(false)
  const feet = body.build(false)
  const shadow = softShadow()
  shadow.scale.setScalar(0.8)
  root.add(face, feet, pages, shadow)
  root.position.set(picnic.x + 0.994, 0.408, picnic.z - 0.303)
  root.rotation.y = -0.51
  root.scale.setScalar(0.97)
  return {
    root,
    pages,
    update(t: number) {
      if (!root.visible) return
      face.position.y = 1.205 + 0.024 * Math.sin(t * 2.3)
      const nod = pages.visible ? 0.17 * (1 + Math.sin(t * 0.98)) : 0
      face.rotation.set(-0.31 + nod, 0.16 * Math.cos(t * 1.14), 0.079 * Math.sin(t * 1.07))
      pages.rotation.x = 0.05 * Math.sin(t * 1.57)
    },
  }
}
