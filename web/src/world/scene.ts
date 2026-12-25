import { makeTreasures } from './treasures'
import { makeIsland } from './islands'
import { islandIds, type Island } from '../game/album'
import * as T from 'three'
import { softLight } from './light'
import { waterfall } from './spring'
import { gardenBreeze } from './effects'
import { makeGifts } from '../game/gifts'
import { makeFable } from '../characters/fable'
import { makeResident, preloadResidents } from '../characters/residents'
import { makeHotel } from './hotel'
import { makeMeadow } from './meadow'
import { meadowGround } from './meadow-layout'
import { berryBasket, picnicBuns, trailSign, wateringCan } from './meadow-landmarks'
import { meadowRestored, meadowStep } from '../game/meadow'
import { fableArrived, fableSettled, type Save, wings, type Wing } from '../game/progress'
import { makeKeeper } from '../characters/keeper'
import { makeInn, makeBakery, makeWindowLight } from './landmarks'
import { garden } from './garden'
import { cullScenery } from './shapes'
import { riverbank } from './river'
import { makeTerrain, Shade } from './terrain'
import { makeSuitcase } from './interior'
import { blanket, softShadow } from './props'
import { clamp, inn, bakery, start, roomExit, Point, ground, point, smooth, meadowGate, picnic } from './layout'

const angle = T.MathUtils.degToRad(37)
const normal = new T.Vector3(0, Math.sin(angle), Math.cos(angle))
export type Grounds = Awaited<ReturnType<typeof makeScene>>

export async function makeScene(canvas: HTMLCanvasElement, model: string, residents: string) {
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
    [meadowGate.x, meadowGate.z, 1.32, 1.02, 0.56],
  ]
  const house = makeInn(),
    shop = makeBakery()
  house.position.set(inn.x, 0, inn.z)
  shop.root.position.set(bakery.x, 0, bakery.z)
  shop.root.rotation.y = -0.12
  const water = riverbank(shades)
  const { trees: plantings, fruitTrees } = garden(shades)
  const treasures = makeTreasures(fruitTrees, normal)
  const buns = picnicBuns()
  buns.position.set(picnic.x + 1.06, 0.024, picnic.z + 0.78)
  scene.add(
    ...plantings,
    house,
    shop.root,
    ...water.pieces,
    blanket(shades),
    buns,
    trailSign(meadowGate),
  )
  // Remove foreground leaves and roof sections between the camera and the keeper.
  const focus = new T.Vector3()
  const clearing = { value: 0 }
  function cutaway(root: T.Object3D) {
    root.traverse((obj) => {
      if (!(obj instanceof T.Mesh)) return
      const material: T.Material = obj.material
      material.onBeforeCompile = (shader) => {
        shader.uniforms.focus = { value: focus }
        shader.uniforms.clearing = clearing
        shader.fragmentShader =
          'uniform vec3 focus; uniform float clearing;\n' +
          shader.fragmentShader.replace(
            '#include <clipping_planes_fragment>',
            `
          #include <clipping_planes_fragment>
          vec3 offset=focus-vViewPosition;
          if((dot(offset.yz,vec2(-.6018,.7986))>.68 || (clearing>0. && offset.z>-.04)) && dot(offset.yz,vec2(.7986,.6018))>-.48){
            float radius=length(offset.xy*vec2(clearing > 0.0 ? 0.78 : 1.0, 0.91));
            float noise=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))));
            if(radius<1.31+clearing+.65*noise)discard;
          }
        `,
          )
      }
    })
  }
  cutaway(scene)
  fruitTrees.forEach(cutaway)
  scene.add(treasures.group)
  const current = makeTerrain(scene, shades)
  const falls = waterfall()
  scene.add(...falls.pieces)
  const fitScenery = cullScenery([...plantings, ...falls.pieces])
  const [player] = await Promise.all([makeKeeper(model), preloadResidents(residents)])
  const shadow = softShadow()
  player.root.add(shadow)
  // Keep moving pieces out of the baked sunlight pass.
  const exclude = (node: T.Object3D) => {
    node.castShadow = false
    node.receiveShadow = false
  }
  const suitcase = makeSuitcase()
  suitcase.position.set(-0.93, 0, 3.09)
  suitcase.rotation.y = -0.25
  suitcase.scale.setScalar(1.23)
  const windowLight = makeWindowLight()
  house.add(suitcase, windowLight.group)
  water.pieces.at(-1)!.traverse(exclude)
  const fable = makeFable()
  const maple = makeResident('bakery')
  shop.baker.add(maple.root)
  fable.root.traverse(exclude)
  const visitors = wings.map((wing) => {
    const cat = makeResident(wing.id)
    cat.root.traverse(exclude)
    cat.root.rotation.y = 0.42
    cat.root.visible = false
    scene.add(cat.root)
    return { wing, ...cat }
  })
  let visitor: (typeof visitors)[number] | undefined
  const gifts = makeGifts()
  const air = gardenBreeze()
  scene.add(player.root, fable.root, gifts.root, air.petals, air.wings)
  let width = 1,
    height = 1,
    zoom = 1,
    framing = 1
  let hotel: ReturnType<typeof makeHotel> | undefined
  let meadow: ReturnType<typeof makeMeadow> | undefined
  const islands = new Map<Island, ReturnType<typeof makeIsland>>()
  let island: ReturnType<typeof makeIsland> | undefined
  let jug: T.Group | undefined, basket: T.Group | undefined
  let room = ''
  function enter(id: string, state: Save) {
    room = id
    const trip = islandIds.find(key => key === room)
    island = undefined
    if (trip) {
      island = islands.get(trip)
      if (!island) {
        island = makeIsland(trip)
        const moon = trip === 'isle'
        const light = sun.clone(), ambient = sky.clone(), edge = rim.clone()
        if (moon) {
          light.color.set('#9dbeff')
          light.intensity = 1.44
          ambient.color.set('#d3caff')
          ambient.groundColor.set('#946ca9')
          ambient.intensity = 1.36
          edge.color.set('#ffd3ed')
        }
        island.scene.add(ambient, light, edge)
        islands.set(trip, island)
      }
      island.puzzle.restore(state.album.solved.includes(trip))
      island.scene.add(player.root)
      player.carry()
    } else if (room === 'meadow') {
      if (!meadow) {
        meadow = makeMeadow()
        meadow.scene.add(sky.clone(), sun.clone(), rim.clone())
        cutaway(meadow.scenery)
      }
      meadow.restore(state)
      meadow.scene.add(player.root)
    } else if (room) {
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
    const baseWidth = island ? clamp(14.68 * ratio, 15.69, 36) : room === 'meadow'
      ? clamp(18.5 * ratio, 17.7, 38)
      : room ? clamp(10.55 * ratio, 8.67, 30) : clamp(18.6 * ratio, 19.34, 42)
    width = baseWidth / framing
    height = width / ratio
    let x: number, z: number
    if (island) {
      const follow = smooth(21, 8, width)
      x = target.x * follow * 0.73
      z = -1.28 + target.z * Math.max(0.24, follow)
      player.root.scale.setScalar(1.04 + portrait * 0.21)
    } else if (room === 'meadow') {
      const follow = smooth(29, 10, width)
      x = target.x * (0.42 + follow * 0.58)
      z = clamp(target.z - (4.15 - portrait * 2.67) / framing, -8, 9) * (0.58 + follow * 0.42)
      player.root.scale.setScalar(1.18 + 0.16 * portrait)
    } else if (room) {
      const follow = smooth(14, 5, width)
      x = target.x * follow
      // Keep the runner above the dock at normal zoom. Follow the keeper when zoomed in.
      const followZ = target.z - (3.19 + 0.48 * portrait) / framing
      const exitView = roomExit.z - 0.35 * height
      z = followZ + Math.max(0, exitView - followZ) * smooth(1.5, 1, framing)
      player.root.scale.setScalar(1.05)
    } else {
      const centerBias = (1 - smooth(0, 6, Math.abs(target.x - start.x))) * (1 - smooth(1, 1.6, framing))
      x = clamp(target.x - (start.x - 0.18) * centerBias - 0.04 * target.x, -13, 13)
      const offset = treasures.active === 'fish' ? 0.72 + 1.1 * portrait : portrait * 3.59 - (1 - portrait) * 2.9
      const margin = portrait * clamp((height - 17) * 0.26, 0, 6.1)
      z = clamp(target.z + (bakeryReveal ? -1.6 : offset) / framing, -8.3 + margin, 15.8 - margin)
      player.root.scale.setScalar(clamp(0.86 + (baseWidth / ratio) * 0.014, 1.09, 1.53))
    }
    center.x += (x - center.x) * k
    center.z += (z - center.z) * k
    aim(center.x, center.z, width, height)
  }
  function opening(progress: number, choosing: boolean) {
    // Follow the stream from the falls. Frame the keeper in the space left by the quest card.
    const ratio = canvas.clientWidth / canvas.clientHeight
    const w = clamp(15 * ratio, 14, 36) * (0.65 + 0.35 * progress)
    const h = w / ratio
    let x = T.MathUtils.lerp(4, start.x, progress)
    let z = T.MathUtils.lerp(-9, start.z - 1.5, progress)
    if (choosing) {
      if (ratio > 1) x += w * 0.24
      else z += h * clamp(218 / canvas.clientHeight, 0.19, 0.32) / normal.y
    }
    player.root.scale.setScalar(1.4)
    aim(x, z, w, h)
  }
  function aim(x: number, z: number, width: number, height: number) {
    camera.left = -width / 2
    camera.right = width / 2
    camera.top = height / 2
    camera.bottom = -height / 2
    camera.position.copy(normal).multiplyScalar(40)
    camera.position.x += x
    camera.position.z += z
    camera.lookAt(x, 0, z)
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
    const y = room === 'meadow' ? meadowGround(p.x, p.z) : room ? 0.023 : ground(p.x, p.z)
    player.root.position.set(p.x, y, p.z)
  }
  function render(t: number) {
    if (island) {
      island.update(t)
      draw(island.scene, camera)
      return
    }
    if (room === 'meadow' && meadow) {
      meadow.update(t, camera, renderer.shadowMap.needsUpdate, player.showing)
      draw(meadow.scene, camera)
      return
    }
    if (room && hotel) {
      hotel.update(t)
      draw(hotel.scene, camera)
      return
    }
    clearing.value = treasures.active ? 0.62 : 0
    current(t)
    water.update(t)
    falls.update(t)
    fable.update(t, player.seated)
    visitor?.update(t, player.showing)
    treasures.update(t)
    air.update(t)
    if (shop.update(t)) renderer.shadowMap.needsUpdate = true
    if (shop.baker.visible && maple.root.visible) maple.update(t)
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
    get indoors() {
      return !!room && !island && room !== 'meadow'
    },
    get island() { return island },
    furnish: (state: Save, picnic = false) => {
      if (island) return
      const step = meadowStep(state)?.id
      if (step === 'water') player.carry(jug ??= wateringCan(true))
      else if (step === 'bake') player.carry(basket ??= berryBasket())
      else player.carry()
      player.root.traverse(exclude)
      const arriving = fableArrived(state) && !fableSettled(state)
      if (suitcase.visible !== arriving) renderer.shadowMap.needsUpdate = true
      suitcase.visible = arriving
      windowLight.group.visible = fableSettled(state)
      windowLight.light.emissive.set(state.lamp === 'rose' ? 0xff9179 : 0xffdf84)
      buns.visible = !picnic && meadowRestored(state)
      if (room === 'meadow') {
        if (meadow?.restore(state, picnic)) renderer.shadowMap.needsUpdate = true
      } else if (room && hotel?.refresh(state)) renderer.shadowMap.needsUpdate = true
    },
    player,
    treasures,
    shop,
    fable,
    moveVisitor(at: Point, heading: number, bounce: number) {
      if (!visitor) return
      visitor.root.position.set(at.x, ground(at.x, at.z) + 0.02 + bounce, at.z)
      visitor.root.rotation.y = heading
      visitor.root.rotation.z = bounce * 0.83
    },
    showVisitor(wing?: Wing) {
      maple.root.visible = wing?.id !== 'bakery'
      if (visitor) visitor.root.visible = false
      visitor = visitors.find((cat) => cat.wing === wing)
      if (visitor) visitor.root.visible = true
    },
    gifts,
    position,
    opening,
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
