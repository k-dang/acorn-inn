import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

const { sin, cos, PI } = Math
const cream = '#fff3db',
  honey = '#ffb539',
  coral = '#e7493a',
  ink = '#2d426c'

// Bake each miniature into one colored mesh. Only the equipped piece lives
// in the scene; the head gives it its rotation and the player's coat material.
export function headwear(id: string, material: T.Material) {
  if (!id) return
  const pieces: T.BufferGeometry[] = []
  function paint(g: T.BufferGeometry, color: string) {
    g.deleteAttribute('uv')
    const tint = new T.Color(color)
    const colors = new Float32Array(g.attributes.position.count * 3)
    for (let i = 0; i < colors.length; i += 3) tint.toArray(colors, i)
    g.setAttribute('color', new T.BufferAttribute(colors, 3))
    pieces.push(g)
    return g
  }
  function spin(color: string, profile: [number, number][]) {
    return paint(
      new T.LatheGeometry(
        profile.map(([r, y]) => new T.Vector2(r, y)),
        32,
      ),
      color,
    )
  }
  function oval(color: string, x: number, y: number, z: number, w: number, h = w, d = w, tilt = 0, yaw = 0) {
    paint(new T.SphereGeometry(1, 12, 8), color)
      .scale(w, h, d)
      .rotateX(tilt)
      .rotateY(yaw)
      .translate(x, y, z)
  }
  function piping(color: string, radius: number, y: number, width: number) {
    paint(new T.TorusGeometry(radius, width, 6, 32), color)
      .rotateX(PI / 2)
      .translate(0, y, 0)
  }
  function star(size: number, y: number, z: number) {
    const shape = new T.Shape()
    for (let j = 0; j < 10; j++) {
      const a = (PI * j) / 5
      const r = j % 2 ? size * 0.54 : size
      if (j) shape.lineTo(r * sin(a), r * cos(a))
      else shape.moveTo(0, r)
    }
    shape.closePath()
    const g = new T.ExtrudeGeometry(shape, {
      depth: 0.025,
      bevelSegments: 2,
      bevelThickness: 0.012,
      bevelSize: 0.012,
    })
    g.setIndex(Array.from({ length: g.attributes.position.count }, (_, i) => i))
    paint(g, '#ffe383').translate(0, y, z)
  }

  if (id === 'bakery') {
    spin(cream, [
      [0, -0.065],
      [0.34, -0.065],
      [0.378, -0.04],
      [0.38, 0.143],
      [0.397, 0.169],
      [0, 0.17],
    ])
    piping('#ebc59f', 0.373, -0.021, 0.014)
    oval(cream, 0, 0.366, 0, 0.416, 0.266, 0.416)
    for (let i = 0; i < 7; i++) {
      const a = (2 * PI * i) / 7
      oval(cream, 0.286 * sin(a), 0.296, 0.286 * cos(a), 0.213, 0.233, 0.213)
    }
    // Strawberry pin.
    oval(coral, 0, 0.061, 0.413, 0.09, 0.08, 0.065)
    oval('#6a9c55', -0.034, 0.138, 0.462, 0.041, 0.029, 0.046)
    oval('#6a9c55', 0.034, 0.138, 0.462, 0.041, 0.029, 0.046)
  } else if (id === 'baths') {
    spin(cream, [
      [0, -0.088],
      [0.33, -0.074],
      [0.405, -0.024],
      [0.426, 0.124],
      [0.512, 0.205],
      [0.531, 0.273],
      [0.506, 0.326],
      [0.403, 0.364],
      [0.24, 0.38],
      [0, 0.39],
    ])
    spin(ink, [
      [0.396, -0.032],
      [0.419, -0.02],
      [0.435, 0.085],
      [0.426, 0.104],
    ])
    piping('#4a8bba', 0.493, 0.189, 0.015)
    oval(ink, 0, 0.378, 0, 0.083, 0.053, 0.083)
    star(0.057, 0.04, 0.43)
  } else if (id === 'hollow') {
    spin('#ffdfb4', [
      [0, -0.069],
      [0.343, -0.063],
      [0.39, -0.022],
      [0.397, 0.049],
      [0.475, 0.119],
      [0.45, 0.166],
      [0, 0.17],
    ])
    spin(coral, [
      [0, 0.029],
      [0.459, 0.041],
      [0.54, 0.076],
      [0.563, 0.121],
      [0.561, 0.169],
      [0.522, 0.267],
      [0.477, 0.336],
      [0.388, 0.428],
      [0.267, 0.499],
      [0.14, 0.531],
      [0, 0.543],
    ])
    for (let i = 0; i < 7; i++) {
      const a = (2 * PI * i) / 7
      oval(cream, 0.43 * sin(a), 0.377, 0.43 * cos(a), 0.091, 0.024, 0.078, 0.815, a)
    }
    oval(cream, 0, 0.529, 0, 0.151, 0.032, 0.151)
  } else if (id === 'tea') {
    piping('#56864f', 0.43, -0.017, 0.053)
    for (let i = 0; i < 8; i++) {
      const a = (2 * PI * i) / 8
      const x = 0.432 * sin(a),
        z = 0.432 * cos(a)
      const shade = i % 2 ? '#ffacc4' : '#ff7395'
      for (let j = 0; j < 5; j++) {
        const b = (2 * PI * j) / 5
        const side = 0.104 * sin(b),
          height = 0.104 * cos(b)
        oval(
          shade,
          x + side * cos(a) - 0.7 * height * sin(a),
          0.045 + 0.71 * height,
          z - side * sin(a) - 0.7 * height * cos(a),
          0.08,
          0.068,
          0.08,
          0.8,
          a,
        )
      }
      oval('#ffca51', x * 1.083, 0.082, z * 1.083, 0.068)
    }
  } else if (id === 'snow') {
    spin(ink, [
      [0, -0.055],
      [0.457, -0.055],
      [0.527, -0.034],
      [0.542, -0.004],
      [0.53, 0.022],
      [0.475, 0.036],
      [0.362, 0.036],
      [0.383, 0.49],
      [0.414, 0.525],
      [0.415, 0.559],
      [0.373, 0.579],
      [0, 0.579],
    ])
    spin(coral, [
      [0.361, 0.045],
      [0.378, 0.058],
      [0.382, 0.175],
      [0.369, 0.18],
    ])
    piping('#526685', 0.394, 0.546, 0.02)
    oval('#44844f', 0.168, 0.161, 0.351, 0.079, 0.126, 0.046, 0.36, 0.45)
    oval('#44844f', 0.274, 0.137, 0.28, 0.07, 0.107, 0.046, 0.6, 0.76)
    oval('#fe6642', 0.225, 0.095, 0.356, 0.068)
    oval('#e43837', 0.136, 0.073, 0.392, 0.049)
  } else if (id === 'moon') {
    spin(honey, [
      [0.316, -0.04],
      [0.371, -0.042],
      [0.385, -0.001],
      [0.395, 0.13],
      [0.362, 0.17],
      [0.327, 0.142],
      [0.316, -0.04],
    ])
    piping('#ffdc71', 0.381, 0.012, 0.031)
    for (let i = 0; i < 7; i++) {
      const a = (2 * PI * i) / 7
      const h = i ? 0.28 : 0.372
      paint(new T.CylinderGeometry(0.034, 0.174, h, 12), '#ffbf39')
        .rotateX(0.15)
        .translate(0, 0.111 + h / 2, 0.326)
        .rotateY(a)
      oval('#fff6c5', 0.369 * sin(a), 0.111 + h, 0.369 * cos(a), 0.066)
      if (i) oval('#60c8da', 0.484 * sin(a), 0.131, 0.484 * cos(a), 0.052)
    }
    star(0.128, 0.225, 0.467)
  } else return
  const hat = new T.Mesh(mergeGeometries(pieces), material)
  hat.name = id
  hat.castShadow = hat.receiveShadow = true
  hat.position.set(0, 0.641, 0.093)
  hat.rotation.x = 0.092
  return hat
}
