import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { costume, headwear } from './wardrobe'

const { sin, cos, max, min, atan2, PI } = Math
const { damp, smoothstep } = T.MathUtils

// The Blender model has a single continuous belly and pair of legs. Its rest
// pose is mid-stride. Level the feet and give it three additive poses, so the
// GPU can plant either foot without us re-uploading the mesh each frame.
function rigFeet(body: T.Mesh) {
  const geometry = body.geometry
  const vertices = geometry.getAttribute('position')
  const poses = Array.from(
    { length: 3 },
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
  }
  geometry.morphAttributes.position = poses
  geometry.morphTargetsRelative = true
  body.updateMorphTargets()
  return body.morphTargetInfluences!
}

function rigEyes(eyes: T.Mesh, head: T.Mesh) {
  // Lift the baked shadow beneath each iris so it doesn't remain after a blink.
  const { position, color } = head.geometry.attributes
  for (let i = 0; i < position.count; i++) {
    const x = Math.abs(position.getX(i) - 0.02),
      y = position.getY(i)
    if (x > 0.14 && x < 0.56 && y > 0.075 && y < 0.3 && position.getZ(i) > 0.56 && color.getX(i) < 0.55)
      color.setXYZ(i, 0.68, 0.63, 0.56)
  }
  const geometry = eyes.geometry
  const vertices = geometry.getAttribute('position')
  const colors = geometry.getAttribute('color')
  const smile = new T.BufferAttribute(new Float32Array(vertices.count * 3), 3)
  for (let i = 0; i < vertices.count; i++) {
    // Preserve the olive rim around the dark pupil at the outdoor camera scale.
    const r = colors.getX(i),
      g = colors.getY(i),
      b = colors.getZ(i)
    if (g - b > 0.03 && r < 0.4) colors.setXYZ(i, r * 2.05, g * 1.78, b * 1.3)
    const x = (Math.abs(vertices.getX(i) - 0.02) - 0.348) / 0.18
    const y = vertices.getY(i)
    smile.setXYZ(i, 0, 0.282 - 0.097 * x * x + (y - 0.21) * 0.137 - y, 0.047 * x * x)
  }
  geometry.morphAttributes.position = [smile]
  geometry.morphTargetsRelative = true
  eyes.updateMorphTargets()
  return eyes.morphTargetInfluences!
}

export async function makeKeeper(url: string) {
  const { scene: cat } = await new GLTFLoader().loadAsync(url)
  const root = new T.Group()
  root.add(cat)
  const coat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.86, side: T.DoubleSide })
  const eyes = coat.clone()
  eyes.roughness = 0.45
  const parts: Record<string, T.Mesh> = {}
  for (const part of cat.children) {
    if (!(part instanceof T.Mesh)) continue
    parts[part.name] = part
    part.castShadow = part.receiveShadow = true
    part.material = part.name === 'Eyes' ? eyes : coat
  }
  const { Head, Eyes, Body, PawL, PawR, FieldBag, Outfit, Tail } = parts
  const feet = rigFeet(Body)
  const expression = rigEyes(Eyes, Head)
  const neck = Head.position.y,
    belt = FieldBag.position.y
  const scale = 0.625
  cat.scale.setScalar(scale)

  let hat: T.Mesh | undefined
  let clothing: T.Mesh | undefined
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

  let phase = 0,
    pace = 0,
    angle = 0,
    cheer = 1
  function update(seconds: number, dt: number, speed: number, yaw: number) {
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
    cat.rotation.y = angle
    cat.position.y = 0.61 * rise + scale * bob
    cat.scale.set(scale * (1 + 0.054 * squash), scale * (1 - 0.093 * squash), scale)
    feet[0] = 0.323 * stride
    feet[1] = 0.168 * max(0, swing) * pace - bob + 0.118 * rise
    feet[2] = 0.168 * max(0, -swing) * pace - bob - 0.028 * rise

    Head.position.y = neck + 0.017 * breath
    Head.rotation.set(
      0.045 - 0.218 * cos(angle) + 0.018 * breath + 0.035 * stride - 0.08 * rise,
      0.079 * sin(seconds * 0.92) * (1 - pace) + 0.07 * turn,
      0.021 * breath + 0.038 * stride + 0.14 * rise,
    )
    Eyes.rotation.copy(Head.rotation)
    Eyes.position.copy(Head.position)
    const blink = max(0, 1 - Math.abs((seconds % 5.3) - 3.56) * 9)
    expression[0] = smoothstep(rise, 0.54, 0.86)
    Eyes.scale.y = 1 - 0.94 * blink * (1 - expression[0])
    Eyes.translateY(0.208 * (1 - Eyes.scale.y))
    PawL.rotation.set(-0.137 - 0.43 * stride - 0.31 * rise, 0, -0.85 * rise)
    PawR.rotation.set(0.352 + 0.43 * stride - 0.21 * rise, 0, 0.93 * rise)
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
    celebrate() {
      cheer = 0
    },
  }
}
