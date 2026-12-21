import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

const { sin, cos, PI } = Math
const cream = '#fff3db',
  honey = '#ffb539',
  coral = '#e7493a',
  ink = '#2d426c'

// Merge pieces that move together into one vertex-colored mesh.
function miniature(material: T.Material) {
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

  function build() {
    const mesh = new T.Mesh(mergeGeometries(pieces), material)
    mesh.castShadow = mesh.receiveShadow = true
    return mesh
  }
  return { paint, spin, oval, piping, star, build }
}

const plum = '#593b91', pink = '#f490a8', cocoa = '#512f29', leaf = '#237969'

export function headwear(id: string, material: T.Material) {
  if (!id) return
  const { paint, spin, oval, piping, star, build } = miniature(material)
  if (id === 'rain') {
    spin('#ffca2e', [[0, -0.04], [0.74, -0.05], [0.73, 0], [0.46, 0.13], [0.41, 0.37], [0.34, 0.43], [0, 0.45]])
    piping('#f29523', 0.733, -0.025, 0.028)
    piping(leaf, 0.454, 0.16, 0.036)
    oval(cream, 0, 0.19, 0.465, 0.089, 0.089, 0.032)
    oval(leaf, 0, 0.19, 0.494, 0.047, 0.05, 0.016)
  } else if (id === 'artist') {
    spin('#962039', [[0, 0], [0.425, 0], [0.429, 0.12], [0.37, 0.19], [0, 0.19]])
    paint(new T.SphereGeometry(1, 32, 16), '#d83349')
      .scale(0.616, 0.23, 0.53).rotateZ(0.17).translate(-0.097, 0.164, 0)
    oval('#9f243a', -0.14, 0.396, 0, 0.055, 0.085, 0.055)
  } else if (id === 'bee') {
    oval(honey, 0, 0.032, 0, 0.492, 0.181, 0.39)
    for (const side of [-1, 1]) {
      paint(new T.CylinderGeometry(0.025, 0.036, 0.53, 10), cocoa)
        .rotateZ(-side * 0.38).translate(side * 0.245, 0.33, 0)
      oval(cocoa, side * 0.345, 0.58, 0, 0.114)
      oval('#ffe67e', side * 0.345, 0.609, 0.082, 0.055)
    }
  } else if (id === 'reader') {
    for (const side of [-1, 1]) {
      paint(new T.TorusGeometry(0.256, 0.031, 10, 36), cocoa)
        .rotateY(0.32 * side).translate(side * 0.35 + 0.02, 0.173, 0.821)
      oval(honey, side * 0.155 + 0.02, 0.289, 0.91, 0.034)
    }
    oval(cocoa, 0.02, 0.215, 0.907, 0.127, 0.035, 0.036)
  } else if (id === 'bunny') {
    oval(pink, 0, 0.021, 0, 0.52, 0.138, 0.375)
    for (const side of [-1, 1]) {
      for (const inside of [false, true]) {
        paint(new T.SphereGeometry(1, 18, 16), inside ? pink : cream)
          .scale(inside ? 0.094 : 0.167, inside ? 0.34 : 0.466, inside ? 0.06 : 0.13)
          .rotateZ(-0.23 * side).translate(0.267 * side, 0.446, inside ? 0.091 : 0)
      }
    }
  } else if (id === 'wizard') {
    spin(plum, [[0, 0], [0.708, -0.017], [0.678, 0.045], [0.423, 0.111], [0.32, 0.41], [0.04, 0.925], [0, 0.93]])
    piping('#d3923d', 0.692, 0.008, 0.023)
    piping('#9280e9', 0.409, 0.157, 0.067)
    star(0.117, 0.201, 0.472)
    oval('#ffcf55', 0, 0.923, 0, 0.084)
  } else if (id === 'berry') {
    spin('#f3b653', [[0,-0.045],[0.77,-0.09],[0.784,-0.032],[0.47,0.044],[0.436,0.27],[0.36,0.339],[0,0.355]])
    piping('#ffdc85', 0.774, -0.05, 0.024)
    piping('#d8444b', 0.459, 0.112, 0.061)
    for (let i = 0; i < 6; i++) {
      const a = i * PI / 3
      oval(cream, -0.198 + 0.089 * cos(a), 0.149 + 0.089 * sin(a), 0.47, 0.066, 0.068, 0.047)
    }
    oval(honey, -0.198, 0.149, 0.512, 0.071)
    for (const side of [-1, 1])
      oval(leaf, -0.206 + 0.171 * side, 0.173, 0.411, 0.126, 0.048, 0.061, 0, 0.33)
  } else if (id === 'bakery') {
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
  const hat = build()
  hat.name = id
  if (id === 'reader') return hat
  hat.position.set(0, 0.641, 0.093)
  hat.rotation.x = 0.092
  return hat
}

const coats: Record<string, string> = {
  rain: '#ffca2e', artist: ink, bee: honey, reader: leaf, bunny: pink, wizard: plum, berry: '#cb3448',
}

export function costume(id: string, material: T.Material) {
  const color = coats[id]
  if (!color) return
  const { paint, spin, oval, piping, star, build } = miniature(material)
  const hem = id === 'wizard' ? 0.74 : 0.565
  spin(color, [[0, 0.443], [hem - 0.038, 0.443], [hem, 0.485], [0.559, 0.93], [0.49, 1.27], [0.33, 1.43], [0, 1.43]])
    .scale(1, 1, 0.925)
  piping(id === 'wizard' ? honey : cream, hem - 0.012, 0.484, 0.025)
  if (id === 'berry') {
    oval(cream, 0, 0.835, 0.423, 0.44, 0.37, 0.146)
    for (const side of [-1, 1]) {
      paint(new T.SphereGeometry(1, 14, 8), cream)
        .scale(0.063, 0.28, 0.048).rotateZ(-side * 0.36).translate(side * 0.23, 1.164, 0.425)
      oval(honey, side * 0.187, 1.03, 0.536, 0.04)
    }
    oval(coral, 0, 0.775, 0.568, 0.14, 0.146, 0.046)
    for (const side of [-1, 1]) {
      oval(leaf, 0.053 * side, 0.902, 0.58, 0.086, 0.036, 0.035)
      oval(honey, 0.052 * side, 0.796, 0.61, 0.013, 0.024, 0.009)
    }
    oval(honey, 0, 0.722, 0.61, 0.013, 0.024, 0.009)
  } else if (id === 'bee') {
    for (const y of [0.619, 0.927, 1.202])
      paint(new T.CylinderGeometry(y > 1 ? 0.504 : 0.567, y > 1 ? 0.542 : 0.574, 0.145, 32), cocoa)
        .scale(1, 1, 0.93).translate(0, y, 0)
    for (const side of [-1, 1]) {
      paint(new T.SphereGeometry(1, 20, 12), '#abeaf4')
        .scale(0.25, 0.585, 0.105).rotateZ(-side * 0.98).translate(side * 0.68, 1.07, -0.37)
      oval('#d9fbff', side * 0.73, 0.908, -0.345, 0.316, 0.182, 0.09)
    }
  } else if (id === 'artist') {
    oval(cream, 0, 0.85, 0.416, 0.432, 0.411, 0.15)
    const paints = [coral, honey, leaf, '#539dd9']
    paints.forEach((tint, i) => {
      oval(tint, -0.22 + i * 0.144, 0.75 + (i % 2) * 0.17, 0.548, 0.058, 0.079, 0.029)
    })
  } else if (id === 'wizard') {
    piping('#9280e9', 0.495, 1.253, 0.082)
    star(0.124, 1.16, 0.565)
    star(0.074, 0.734, 0.619)
  } else {
    piping(id === 'rain' ? leaf : cream, 0.49, 1.26, 0.08)
    for (const side of [-1, 1]) {
      if (id === 'reader') oval(coral, side * 0.115, 1.219, 0.548, 0.13, 0.098, 0.065)
      if (id === 'rain') oval('#ef8527', side * 0.275, 0.72, 0.453, 0.127, 0.129, 0.061)
    }
    if (id === 'reader') oval('#9d2c38', 0, 1.219, 0.608, 0.07)
    for (const y of [0.662, 0.84, 1.018]) oval(id === 'rain' ? cocoa : cream, 0, y, 0.519, 0.044)
    if (id === 'bunny') oval(cream, -0.18, 0.673, -0.545, 0.192)
  }
  return build()
}
