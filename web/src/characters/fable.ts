import * as T from 'three'
import { Shapes } from '../world/shapes'
import { picnic } from '../world/layout'
import { softShadow } from '../world/props'

const peach = '#ffba90'
const cream = '#fff8ee'
const coat = '#ffbb46'

// Spherical UVs keep the markings on the cheeks as Fable turns.
function tabbyHead() {
  const canvas = document.createElement('canvas')
  canvas.width = 1536
  canvas.height = 768
  const g = canvas.getContext('2d')!
  g.translate(768, 384)
  g.fillStyle = peach
  g.fillRect(-768, -384, 1536, 768)
  g.fillStyle = cream
  g.fill(new Path2D('M-768 115 H-350 C-32 115 -41 -62 0 -62 C41 -62 32 115 350 115 H768 V384 H-768Z'))
  const stripe = g.createLinearGradient(0, -245, 0, -58)
  stripe.addColorStop(0, '#df8157')
  stripe.addColorStop(1, '#db784b00')
  g.fillStyle = stripe
  for (const x of [-59, 0, 59]) {
    g.save()
    g.translate(x, 0)
    g.scale(x ? 0.78 : 1, 1)
    g.fill(new Path2D('M-27 -384 H27 Q25 -66 0 -45 Q-25 -66 -27 -384'))
    g.restore()
  }

  g.lineCap = 'round'
  for (const side of [-1, 1]) {
    g.save()
    g.scale(side, 1)
    const eye = new Path2D('M47 -39 Q91 -46 144 -38 C137 82 57 86 47 -39Z')
    const iris = g.createLinearGradient(0, -40, 0, 49)
    iris.addColorStop(0, '#716638')
    iris.addColorStop(1, '#d6c967')
    g.fillStyle = iris
    g.fill(eye)
    g.strokeStyle = '#3c241e'
    g.lineWidth = 5
    g.stroke(eye)
    g.save()
    g.clip(eye)
    g.fillStyle = '#31221d'
    g.beginPath()
    g.ellipse(92, -19, 25, 61, 0, 0, Math.PI * 2)
    g.fill()
    g.fillStyle = 'white'
    g.beginPath()
    g.arc(92 - side * 9, -15, 6.8, 0, Math.PI * 2)
    g.fill()
    g.restore()
    g.lineWidth = 9
    g.stroke(new Path2D('M47 -39 Q91 -46 144 -38'))
    g.lineWidth = 4
    g.stroke(new Path2D('M146 73 Q196 68 270 82 M149 98 Q216 102 259 130'))
    g.lineWidth = 6
    g.stroke(new Path2D('M0 76 V99 Q9 115 32 123'))
    g.restore()
  }
  const texture = new T.CanvasTexture(canvas)
  texture.colorSpace = T.SRGBColorSpace
  const skull = new T.SphereGeometry(1, 56, 40).rotateY(-Math.PI / 2)
  const p = skull.attributes.position
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i)
    p.setXYZ(i, p.getX(i) * (0.73 - 0.09 * y), 0.535 * y, p.getZ(i) * (0.54 - 0.04 * y))
  }
  skull.computeVertexNormals()
  const head = new T.Mesh(skull, new T.MeshLambertMaterial({ map: texture }))
  const nose = new Shapes()
  nose.add('leaf', '#79432e', 0, -0.15, 0.534, 0.064, 0.038, 0.033)
  head.add(nose.build(false))

  const ear = new T.SphereGeometry(1, 32, 24)
  const vertices = ear.attributes.position
  const colors = []
  const outer = new T.Color(peach)
  const inner = new T.Color('#ff9389')
  for (let i = 0; i < vertices.count; i++) {
    const x = vertices.getX(i), y = vertices.getY(i), z = vertices.getZ(i)
    const taper = 1 - 0.64 * y
    vertices.setXYZ(i, x * 0.2 * taper, y * 0.32, z * 0.135 * taper)
    const pink = T.MathUtils.smoothstep(z + 0.24 * y, 0.65, 0.8)
    colors.push(...outer.clone().lerp(inner, pink).toArray())
  }
  ear.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  ear.computeVertexNormals()
  const fur = new T.MeshLambertMaterial({ vertexColors: true })
  for (const side of [-1, 1]) {
    const triangle = new T.Mesh(ear, fur)
    triangle.position.set(0.46 * side, 0.405, -0.065)
    triangle.rotation.z = -0.32 * side
    head.add(triangle)
  }
  return head
}

function stripedTail() {
  const curl = new T.CatmullRomCurve3([
    new T.Vector3(0, 0.32, -0.24),
    new T.Vector3(0.55, 0.22, -0.3),
    new T.Vector3(0.8, 0.37, -0.26),
    new T.Vector3(0.84, 0.68, -0.24),
  ])
  const tube = new T.TubeGeometry(curl, 48, 0.124, 14)
  const colors = []
  const uv = tube.attributes.uv
  const light = new T.Color('#ffa562')
  const dark = new T.Color('#cf5d28')
  for (let i = 0; i < uv.count; i++) {
    const t = uv.getX(i)
    const band = t > 0.94 ? 1 : Math.cos((1 - t) * Math.PI * 10)
    colors.push(...light.clone().lerp(dark, T.MathUtils.smoothstep(band, -0.3, 0.85)).toArray())
  }
  tube.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  const tail = new T.Mesh(tube, new T.MeshLambertMaterial({ vertexColors: true }))
  const tip = new T.Mesh(new T.SphereGeometry(0.124, 16, 12), new T.MeshLambertMaterial({ color: dark }))
  tip.position.copy(curl.getPoint(1))
  tail.add(tip)
  return tail
}

// The garden and hotel have independent poses but share the same fur and geometry.
const headModel = tabbyHead()
const tailModel = stripedTail()
const jacket = new T.LatheGeometry(
  [[0, 0.2], [0.425, 0.2], [0.455, 0.208], [0.46, 0.23], [0.38, 0.78], [0.32, 0.86], [0, 0.86]]
    .map(([r, y]) => new T.Vector2(r, y)),
  36,
).scale(1, 1, 0.85)

export function makeFable() {
  const root = new T.Group()
  const face = headModel.clone()
  const tail = tailModel.clone()
  const body = new Shapes()
  const book = new Shapes()
  root.add(new T.Mesh(jacket, new T.MeshLambertMaterial({ color: coat })))
  body.add('fruit', coat, 0, 0.85, 0, 0.475, 0.15, 0.425)
  body.beam('#da8129', 0, 0.22, 0.39, 0, 0.79, 0.321, 0.013)
  for (let i = 0; i < 3; i++)
    body.add('fruit', '#753625', 0, 0.33 + i * 0.17, 0.38 - i * 0.019, 0.038, 0.038, 0.032)
  for (const side of [-1, 1]) {
    body.add('fruit', cream, side * 0.216, 0.115, 0.14, 0.147, 0.138, 0.2)
    body.beam(cream, side * 0.081, 0.86, 0.419, side * 0.107, 0.674, 0.39, 0.014)
    body.add('leaf', '#b66526', side * 0.107, 0.674, 0.39, 0.023, 0.025, 0.025)
    book.add('timber', '#317a58', side * 0.185, 0.422, 0.539, 0.389, 0.411, 0.065, -0.34, -0.29 * side)
    book.add('timber', '#fff9d4', side * 0.185, 0.464, 0.508, 0.366, 0.392, 0.047, -0.34, -0.29 * side)
    book.add('leaf', '#ffcd53', side * 0.193, 0.447, 0.59, 0.047, 0.056, 0.024, -0.32, -0.32 * side)
  }
  const arms = [-1, 1].map((side) => {
    const sleeve = new Shapes()
    sleeve.add('stem', coat, 0, -0.17, 0, 0.131, 0.363, 0.139)
    sleeve.add('post', '#df8028', 0, -0.335, 0, 0.137, 0.036, 0.144)
    sleeve.add('fruit', cream, 0, -0.425, 0, 0.113, 0.128, 0.122)
    const arm = sleeve.build(false)
    arm.position.set(side * 0.385, 0.748, 0.116)
    root.add(arm)
    return arm
  })
  const pages = book.build(false)
  pages.position.y = 0.12
  const shadow = softShadow()
  shadow.scale.setScalar(0.8)
  root.add(face, body.build(false), tail, pages, shadow)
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
      face.position.y = 1.425 + 0.016 * Math.sin(t * 2.3)
      const nod = reading ? 0.14 * (1 + Math.sin(t * 0.98)) : sharing * (0.18 + 0.14 * Math.sin(t * 6))
      face.rotation.set(-0.49 + nod, 0.11 * Math.cos(t * 1.14), 0.06 * Math.sin(t * 1.07))
      tail.rotation.z = 0.066 * Math.sin(t * 1.8)
      pages.rotation.x = 0.045 * Math.sin(t * 1.57)
      arms.forEach((arm, i) => {
        arm.rotation.set(reading ? -1.19 : -0.08 - sharing, 0, (i ? 1 : -1) * (reading ? -0.087 : 0.205))
      })
    },
  }
}
