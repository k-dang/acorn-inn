import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { costume, headwear } from './wardrobe'

const { sin, cos, max, min, atan2, PI } = Math
const { damp, smoothstep } = T.MathUtils

// The Blender model has a single continuous belly and pair of legs. Its rest
// pose is mid-stride. Level the feet and add poses for walking and for
// tucking the legs forward to sit, without re-uploading the mesh each frame.
function rigFeet(body: T.Mesh) {
  const geometry = body.geometry
  const vertices = geometry.getAttribute('position')
  const poses = Array.from(
    { length: 4 },
    () => new T.BufferAttribute(new Float32Array(vertices.count * 3), 3),
  )
  for (let i = 0; i < vertices.count; i++) {
    const x = vertices.getX(i),
      y = vertices.getY(i)
    const weight = 1 - smoothstep(y, 0.166, 0.54)
    const side = T.MathUtils.clamp(x / 0.084, -1, 1)
    if (!weight) continue
    vertices.setY(i, y - weight * (x > 0 ? 0.05 : 0.008))
    vertices.setZ(i, vertices.getZ(i) + weight * 0.119 * side)
    poses[0].setZ(i, weight * side)
    poses[x > 0 ? 1 : 2].setY(i, weight)
    poses[3].setXYZ(i, side * weight * 0.09, weight * 0.29, weight * 0.42)
  }
  geometry.morphAttributes.position = poses
  geometry.morphTargetsRelative = true
  body.updateMorphTargets()
  return body.morphTargetInfluences!
}

// Collapse the entire iris onto a dark, curved lid. Scaling only the height
// leaves the pupil visible from the elevated game camera.
function rigEyes(eyes: T.Mesh, curious: T.BufferGeometry) {
  const geometry = eyes.geometry
  const vertices = geometry.getAttribute('position')
  const blink = new T.BufferAttribute(new Float32Array(vertices.count * 3), 3)
  const smile = blink.clone()
  const ink = new T.BufferAttribute(new Float32Array(vertices.count * 4), 4)
  for (let i = 0; i < vertices.count; i++) {
    const x = vertices.getX(i) - 0.023
    const u = (Math.abs(x) - 0.362) / 0.203
    const y = vertices.getY(i)
    const lid = 0.185 + 0.015 * u + (y - 0.17) * 0.15
    const z = 0.789 - 0.57 * x * x - 0.032 * x
    blink.setXYZ(i, vertices.getX(i), lid, z)
    smile.setXYZ(i, vertices.getX(i), lid + 0.09 * (1 - u * u), z - 0.035 * (1 - u * u))
    ink.setXYZW(i, 0.036, 0.021, 0.014, 1)
  }
  // The exporter builds both expressions on the same grid.
  geometry.morphAttributes.position = [smile, blink, curious.attributes.position]
  geometry.morphAttributes.color = [ink, ink, curious.attributes.color]
  eyes.updateMorphTargets()
  return eyes.morphTargetInfluences!
}

export async function makeKeeper(url: string) {
  const { scene: cat } = await new GLTFLoader().loadAsync(url)
  const root = new T.Group()
  root.add(cat)
  const coat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.86, side: T.DoubleSide })
  // The iris already has painted catchlights. Keep the sun off the pupils.
  const eyes = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide, toneMapped: false })
  const parts: Record<string, T.Mesh> = {}
  for (const part of cat.children) {
    if (!(part instanceof T.Mesh)) continue
    parts[part.name] = part
    part.castShadow = part.receiveShadow = true
    part.material = part.name === 'Eyes' ? eyes : coat
  }
  const { Head, Eyes, Curious, Body, PawL, PawR, FieldBag, Outfit, Tail } = parts
  const feet = rigFeet(Body)
  const expression = rigEyes(Eyes, Curious.geometry)
  cat.remove(Curious)
  Head.add(Eyes)
  Eyes.position.set(0, 0, 0)
  const neck = Head.position.y,
    belt = FieldBag.position.y
  const scale = 0.625
  cat.scale.setScalar(scale)

  let hat: T.Mesh | undefined
  let clothing: T.Mesh | undefined
  let carried: T.Group | undefined
  function carry(item?: T.Group) {
    if (item === carried) return
    if (carried) cat.remove(carried)
    carried = item
    if (item) {
      item.scale.setScalar(0.72)
      item.position.set(0.797, 0.306, 0.551)
      cat.add(item)
    }
  }
  function dress(id: string) {
    if (id === (hat?.name ?? '')) return
    if (hat) {
      Head.remove(hat)
      hat.geometry.dispose()
    }
    hat = headwear(id, coat)
    if (hat) Head.add(hat)
    if (clothing) {
      cat.remove(clothing)
      clothing.geometry.dispose()
    }
    clothing = costume(id, coat)
    Outfit.visible = FieldBag.visible = !clothing
    if (clothing) cat.add(clothing)
  }

  let reaching = 1, displaying = 1, lean = 0, seated = 0
  let phase = 0,
    pace = 0,
    angle = 0,
    interest = 0,
    cheer = 1
  function update(seconds: number, dt: number, speed: number, yaw: number, curious = false) {
    reaching = min(1, reaching + dt / 0.58)
    displaying = min(1, displaying + dt / 1.65)
    const reach = sin(PI * reaching) ** 2
    const show = smoothstep(displaying, 0, 0.21) * (1 - smoothstep(displaying, 0.8, 1))
    const turn = atan2(sin(yaw - angle), cos(yaw - angle))
    angle += damp(0, turn, 16, dt)
    pace = damp(pace, min(1, speed / 4.7), 18, dt)
    phase += speed * dt * 4.55
    const stride = sin(phase) * pace
    const swing = cos(phase)
    const bob = 0.062 * swing * swing * pace
    const breath = sin(seconds * 2.14) * (1 - pace)

    // A short crouch, parabolic jump, then a soft landing.
    cheer = min(1, cheer + dt / 0.82)
    const flight = T.MathUtils.clamp((cheer - 0.16) / 0.62, 0, 1)
    const rise = 4 * flight * (1 - flight)
    const squash =
      cheer < 0.16 ? sin((PI * cheer) / 0.16) : cheer > 0.78 ? sin((PI * (cheer - 0.78)) / 0.22) : 0
    cat.rotation.set(0.34 * reach, angle, lean * 0.115, 'YXZ')
    cat.position.y = 0.61 * rise + scale * (bob - 0.29 * seated)
    cat.scale.set(scale * (1 + 0.054 * squash), scale * (1 - 0.093 * squash - 0.21 * reach), scale)
    feet[0] = 0.323 * stride
    feet[1] = 0.168 * max(0, swing) * pace - bob + 0.118 * rise
    feet[2] = 0.168 * max(0, -swing) * pace - bob - 0.028 * rise
    feet[3] = seated

    Head.position.y = neck + 0.017 * breath
    interest = damp(interest, curious ? 1 : 0, 12, dt)
    const pitch = 0.18 - 0.218 * cos(angle) + 0.11 * sin(angle) ** 2 - 0.055 * interest
    Head.rotation.set(
      pitch + 0.018 * breath + 0.035 * stride - 0.08 * rise - 0.17 * show + 0.2 * reach,
      0.079 * sin(seconds * 0.92) * (1 - pace) + 0.07 * turn,
      0.021 * breath + 0.038 * stride + 0.14 * rise + 0.1 * show,
    )
    const blink = max(0, 1 - Math.abs((seconds % 5.3) - 3.56) * 9)
    const smile = max(smoothstep(rise, 0.54, 0.86), show * 0.83, seated * 0.86)
    expression[0] = smile
    expression[1] = blink * (1 - smile)
    expression[2] = interest * (1 - blink) * (1 - smile)
    PawL.rotation.set(-0.137 - 0.43 * stride - 0.31 * rise - 0.88 * reach - seated, 0, -0.85 * rise - 0.63 * show)
    if (carried) {
      PawR.rotation.set(-0.64 - 0.74 * reach - show, 0, 0.38 + 1.21 * show)
      carried.position.set(0.797 + show * 0.56, 0.306 + show * 2.52, 0.551 + 0.42 * reach)
      carried.scale.setScalar(0.72 + 0.73 * show)
      carried.rotation.z = 0.08 * stride
    } else PawR.rotation.set(0.352 + 0.43 * stride - 0.21 * rise - 1.36 * reach - 1.54 * seated, 0, 0.93 * rise)
    Tail.rotation.y = 0.28 * sin(seconds * 1.48) + 0.16 * stride
    Tail.rotation.z = 0.105 * sin(seconds * 1.74 + 0.37) + 0.065 * stride + 0.22 * rise
    FieldBag.rotation.z = -0.063 * stride
    FieldBag.position.y = belt + 0.47 * bob + 0.041 * rise
  }
  update(0, 0, 0, 0)
  return {
    root,
    update,
    dress,
    carry,
    reach() { reaching = 0 },
    lean(direction: number) { lean = direction },
    sit(amount: number) { seated = amount },
    get seated() { return seated },
    get showing() { return sin(PI * displaying) ** 2 },
    present(item: T.Group) {
      carry(item)
      displaying = cheer = 0
    },
    resetPose() {
      displaying = reaching = cheer = 1
      lean = seated = 0
      carry()
    },
    celebrate() {
      cheer = 0
    },
  }
}
