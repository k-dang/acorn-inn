import * as T from 'three'
import { softLight } from './light'
import { waterfall } from './spring'
import { gardenBreeze } from './effects'
import { makeGifts } from '../game/gifts'
import { makePip } from '../characters/pip'
import { makeHotel } from './hotel'
import type { Save } from '../game/progress'
import { makeKeeper } from '../characters/keeper'
import { makeInn, makeMailbox, makeBakery } from './landmarks'
import { garden } from './garden'
import { cullScenery } from './shapes'
import { riverbank } from './river'
import { makeTerrain, Shade } from './terrain'
import { blanket, collectibles, softShadow } from './props'
import { clamp, inn, mailbox, bakery, start, Point, ground, point, smooth } from './layout'

const angle = T.MathUtils.degToRad(37)
const normal = new T.Vector3(0, Math.sin(angle), Math.cos(angle))
export type Grounds = Awaited<ReturnType<typeof makeScene>>

export async function makeScene(canvas: HTMLCanvasElement, model: string) {
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: false,
    alpha: false,
    powerPreference: 'high-performance',
  })
  renderer.shadowMap.enabled = true
  const touch = matchMedia('(pointer: coarse)').matches
  const floatTargets =
    renderer.extensions.has('EXT_color_buffer_float') ||
    renderer.extensions.has('EXT_color_buffer_half_float')
  renderer.shadowMap.type = floatTargets ? T.VSMShadowMap : T.PCFSoftShadowMap
  renderer.shadowMap.autoUpdate = false
  renderer.shadowMap.needsUpdate = true
  canvas.addEventListener('webglcontextrestored', () => {
    renderer.shadowMap.needsUpdate = true
  })
  const draw = softLight(renderer)
  const scene = new T.Scene()
  scene.background = new T.Color('#f6eabf')
  scene.fog = new T.Fog('#fff3da', 50, 73)
  const camera = new T.OrthographicCamera(-10, 10, 10, -10, 0.01, 90)
  const sky = new T.HemisphereLight(0xebf6ff, 0xffd7a8, 1.91)
  const sun = new T.DirectionalLight(0xffefd9, 2.33)
  sun.position.set(-14, 15, 8)
  sun.castShadow = true
  Object.assign(sun.shadow.camera, { left: -21, right: 21, top: 20, bottom: -20, near: 1, far: 50 })
  sun.shadow.mapSize.setScalar(touch ? 1024 : 2048)
  sun.shadow.bias = -0.00035
  sun.shadow.normalBias = 0.027
  sun.shadow.radius = touch ? 2.5 : 5
  sun.shadow.blurSamples = 8
  const rim = new T.DirectionalLight('#fff3cc', 0.75)
  rim.position.set(1.6, 1, -3.3)
  scene.add(sky, sun, rim)
  const shades: Shade[] = [
    [inn.x, inn.z, 4.3, 3.86, 0.83],
    [inn.x, inn.z + 1.7, 3.3, 1.55, 0.57],
    [bakery.x, bakery.z, 3.57, 2.5, 0.8],
    [mailbox.x, mailbox.z, 0.68, 0.61, 0.57],
  ]
  const house = makeInn(),
    post = makeMailbox(),
    shop = makeBakery()
  house.position.set(inn.x, 0, inn.z)
  post.position.set(mailbox.x, 0, mailbox.z)
  post.rotation.y = -0.32
  shop.root.position.set(bakery.x, 0, bakery.z)
  shop.root.rotation.y = -0.12
  const water = riverbank(shades)
  const items = collectibles(shades)
  const plantings = garden(shades)
  scene.add(
    ...plantings,
    house,
    post,
    shop.root,
    ...water.pieces,
    blanket(shades),
    ...items.map((i) => i.art),
  )
  // Remove foreground leaves and roof sections between the camera and the keeper.
  const focus = new T.Vector3()
  const occluders = new Set<T.Material>()
  scene.traverse((obj) => {
    if (obj instanceof T.Mesh) occluders.add(obj.material)
  })
  occluders.forEach((material) => {
    material.onBeforeCompile = (shader) => {
      shader.uniforms.focus = { value: focus }
      shader.fragmentShader =
        'uniform vec3 focus;\n' +
        shader.fragmentShader.replace(
          '#include <clipping_planes_fragment>',
          `
        #include <clipping_planes_fragment>
        vec3 offset=focus-vViewPosition;
        if(dot(offset.yz,vec2(-.6018,.7986))>.68 && dot(offset.yz,vec2(.7986,.6018))>-.48){
          float radius=length(offset.xy*vec2(1.,.91));
          float noise=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))));
          if(radius<1.31+.65*noise)discard;
        }
      `,
        )
    }
  })
  const current = makeTerrain(scene, shades)
  const falls = waterfall()
  scene.add(...falls.pieces)
  const fitScenery = cullScenery([...plantings, ...falls.pieces])
  const player = await makeKeeper(model)
  const shadow = softShadow()
  player.root.add(shadow)
  // Keep moving pieces out of the baked sunlight pass.
  const exclude = (node: T.Object3D) => {
    node.castShadow = false
    node.receiveShadow = false
  }
  for (const item of items) item.art.traverse(exclude)
  water.pieces.at(-1)!.traverse(exclude)
  const pip = makePip()
  pip.root.traverse(exclude)
  const gifts = makeGifts()
  const air = gardenBreeze()
  scene.add(player.root, pip.root, gifts.root, air.petals, air.wings)
  let width = 1,
    height = 1,
    zoom = 1,
    framing = 1
  let hotel: ReturnType<typeof makeHotel> | undefined
  let room = ''
  function enter(id: string, state: Save) {
    room = id
    if (room) {
      hotel ??= makeHotel(touch)
      hotel.open(room, state)
      hotel.scene.add(player.root)
    } else scene.add(player.root)
    renderer.shadowMap.needsUpdate = true
    framing = zoom = 1
  }
  const center = point(start.x, start.z)
  function frame(target: Point, k: number, bakeryReveal = false) {
    const ratio = canvas.clientWidth / canvas.clientHeight
    const portrait = smooth(1.15, 0.68, ratio)
    framing += ((bakeryReveal ? 1.45 : zoom) - framing) * k
    const baseWidth = room ? clamp(9.35 * ratio, 8.67, 30) : clamp(18.6 * ratio, 19.34, 42)
    width = baseWidth / framing
    height = width / ratio
    let x: number, z: number
    if (room) {
      const follow = smooth(14, 5, width)
      x = target.x * follow
      z = target.z - (3.19 + 0.48 * portrait) / framing
      player.root.scale.setScalar(1.05)
    } else {
      const centerBias = (1 - smooth(0, 6, Math.abs(target.x - start.x))) * (1 - smooth(1, 1.6, framing))
      x = clamp(target.x - (start.x - 0.18) * centerBias - 0.04 * target.x, -13, 13)
      const offset = portrait * 3.59 - (1 - portrait) * 2.9
      const margin = portrait * clamp((height - 17) * 0.26, 0, 6.1)
      z = clamp(target.z + (bakeryReveal ? -1.6 : offset) / framing, -8.3 + margin, 15.8 - margin)
      player.root.scale.setScalar(clamp(0.86 + (baseWidth / ratio) * 0.014, 1.09, 1.53))
    }
    center.x += (x - center.x) * k
    center.z += (z - center.z) * k
    camera.left = -width / 2
    camera.right = width / 2
    camera.top = height / 2
    camera.bottom = -height / 2
    camera.position.copy(normal).multiplyScalar(40)
    camera.position.x += center.x
    camera.position.z += center.z
    camera.lookAt(center.x, 0, center.z)
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    focus.copy(player.root.position)
    focus.y += player.root.scale.x
    focus.applyMatrix4(camera.matrixWorldInverse).negate()
  }
  function resize() {
    if (!canvas.clientWidth || !canvas.clientHeight) return
    renderer.setPixelRatio(
      Math.min(
        devicePixelRatio,
        2,
        (touch ? 1460 : 1840) / Math.max(canvas.clientWidth, canvas.clientHeight),
      ),
    )
    renderer.setSize(canvas.clientWidth, canvas.clientHeight, false)
    frame(player.root.position, 1)
  }
  player.root.position.set(start.x, 0, start.z)
  resize()
  function position(p: Point) {
    const y = room ? 0.023 : ground(p.x, p.z)
    player.root.position.set(p.x, y, p.z)
  }
  function render(t: number) {
    if (room && hotel) {
      hotel.update(t)
      draw(hotel.scene, camera)
      return
    }
    current(t)
    water.update(t)
    falls.update(t)
    pip.update(t)
    air.update(t)
    if (shop.update(t)) renderer.shadowMap.needsUpdate = true
    fitScenery(camera, renderer.shadowMap.needsUpdate)
    draw(scene, camera)
  }
  function project(p: Point, y: number) {
    const v = new T.Vector3(p.x, y, p.z).project(camera)
    return point((v.x + 1) * 0.5 * canvas.clientWidth, (1 - v.y) * 0.5 * canvas.clientHeight)
  }
  function pick(x: number, y: number) {
    return point(
      center.x + width * (x / canvas.clientWidth - 0.5),
      center.z + (height * (y / canvas.clientHeight - 0.5)) / Math.sin(angle),
    )
  }
  return {
    canvas,
    enter,
    get room() {
      return room
    },
    furnish: (state: Save) => {
      player.root.traverse(exclude)
      if (room && hotel?.refresh(state)) renderer.shadowMap.needsUpdate = true
    },
    player,
    shop,
    pip,
    gifts,
    items,
    position,
    frame,
    render,
    resize,
    project,
    pick,
    zoom: () => zoom,
    setZoom: (v: number) => {
      zoom = clamp(v, 0.86, 1.93)
    },
  }
}
