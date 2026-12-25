import * as T from 'three'
import type { Island } from '../game/album'
import { trails, edge, coast, ground, randomSequence, smooth } from './layout'

export type Shade = [x: number, z: number, rx: number, rz: number, strength: number]
const span = 72
const size = 2048
type Landscape = { paths: typeof trails; bank: typeof edge; coastal: boolean; island?: Island }

function paintTrails(g: CanvasRenderingContext2D, paths: typeof trails, coastal: boolean) {
  const track = document.createElement('canvas')
  track.width = track.height = size
  const ink = track.getContext('2d')!
  ink.scale(size / span, size / span)
  ink.translate(span / 2, span / 2)
  ink.lineCap = ink.lineJoin = 'round'
  for (const path of paths) {
    ink.lineWidth = coastal && path !== trails[1] ? 2.08 : 1.68
    ink.beginPath()
    ink.moveTo(path[0].x, path[0].z)
    for (let i = 1; i < path.length - 1; i++) {
      const a = path[i],
        b = path[i + 1]
      ink.quadraticCurveTo(a.x, a.z, (a.x + b.x) * 0.5, (a.z + b.z) * 0.5)
    }
    ink.lineTo(path.at(-1)!.x, path.at(-1)!.z)
    ink.stroke()
  }
  // Soften corners where the trails meet without blurring the sand itself.
  ink.resetTransform()
  ink.filter = 'blur(11px)'
  ink.globalCompositeOperation = 'copy'
  ink.drawImage(track, 0, 0)
  const mask = ink.getImageData(0, 0, size, size)
  for (let i = 0; i < mask.data.length; i += 4) {
    const d = mask.data[i + 3] / 255
    if (d === 0) continue
    const shade = smooth(0.43, 0.57, d)
    mask.data[i] = 208 + 46 * shade
    mask.data[i + 1] = 168 + 49 * shade
    mask.data[i + 2] = 86 + 63 * shade
    mask.data[i + 3] = 255 * smooth(0.41, 0.5, d)
  }
  ink.putImageData(mask, 0, 0)
  g.drawImage(track, -36, -36, 72, 72)
}

function lawn(shades: Shade[], { paths, coastal, island }: Landscape) {
  const rng = randomSequence(488)
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const g = canvas.getContext('2d')!
  g.scale(size / span, size / span)
  g.translate(span / 2, span / 2)
  g.fillStyle = island === 'bay' ? '#ffdf9d' : island === 'isle' ? '#907cc6' : coastal ? '#b0ce57' : '#b3cf62'
  g.fillRect(-36, -36, 72, 72)
  function blush(x: number, z: number, rx: number, rz: number, color: string) {
    g.save()
    g.translate(x, z)
    g.scale(rx, rz)
    const gradient = g.createRadialGradient(0, 0, 0, 0, 0, 1)
    gradient.addColorStop(0, color)
    gradient.addColorStop(1, color.slice(0, 7) + '00')
    g.fillStyle = gradient
    g.fillRect(-1, -1, 2, 2)
    g.restore()
  }
  if (!island) for (let i = 0; i < 1400; i++) {
    const r = 0.35 + rng() * 3.6
    blush((rng() - 0.5) * 53, (rng() - 0.5) * 32, r, r * 0.82, rng() > 0.52 ? '#f4ed684b' : '#639f375c')
  }
  if (coastal) {
    g.beginPath()
    for (let x = -36; x <= 36; x += 0.09) g.lineTo(x, coast(x) - 2.85 + 0.3 * Math.sin(x * 1.18))
    g.lineTo(36, 36)
    g.lineTo(-36, 36)
    g.closePath()
    g.save()
    g.shadowBlur = 8
    g.shadowColor = '#987e37'
    g.fillStyle = '#ffe1a5'
    g.fill()
    g.restore()
  }
  if (paths.length) paintTrails(g, paths, coastal)
  if (coastal) blush(2.38, 10.65, 1.91, 1.35, '#ffda93')
  for (const color of ['#6843011f', '#fffbba59', '#ffffdf66']) {
    g.fillStyle = color
    for (let i = 0; i < 7900; i++) {
      const x = (rng() - 0.5) * 36,
        z = rng() * 26 - 12.2,
        r = 0.011 + 0.048 * rng() ** 3
      g.beginPath()
      g.ellipse(x, z, r * 1.35, r, 0, 0, 6.29)
      g.fill()
    }
  }
  for (const [x, z, w, h, opacity] of shades) {
    g.globalAlpha = opacity
    blush(x, z, w, h, '#513a19ec')
  }
  const pixels = g.getImageData(0, 0, size, size)
  const data = pixels.data
  for (let i = 0; i < data.length; i += 4) {
    const tone = (rng() + rng() - 1) * 10
    data[i] += tone
    data[i + 1] += tone
    data[i + 2] += tone
  }
  g.putImageData(pixels, 0, 0)
  const tex = new T.CanvasTexture(canvas)
  tex.colorSpace = T.SRGBColorSpace
  tex.anisotropy = 4
  return tex
}

// A shared height field defines the curving shoreline and the shallows.
function field(columns: number, rows: number, water: boolean, landscape: Landscape) {
  const geometry = new T.PlaneGeometry(span, span, columns, rows)
  geometry.rotateX(-Math.PI / 2)
  const pos = geometry.getAttribute('position')
  const depth = new Float32Array(pos.count)
  function spread(v: number, limit: number) {
    const bound = water ? 86 : 36
    return (
      Math.sign(v) *
      (Math.abs(v) < 30 ? (Math.abs(v) * limit) / 30 : limit + ((Math.abs(v) - 30) * (bound - limit)) / 6)
    )
  }
  for (let i = 0; i < pos.count; i++) {
    const x = spread(pos.getX(i), 19),
      z = spread(pos.getZ(i), 15)
    pos.setX(i, x)
    pos.setZ(i, z)
    geometry.getAttribute('uv').setXY(i, 0.5 + x / span, 0.5 - z / span)
    const d = landscape.bank(x, z)
    const h = landscape.coastal ? ground(x, z) : 0
    const beach = landscape.coastal ? smooth(8, 11.5, z) : 0
    const bank = smooth(0.26, -0.15, d)
    const elevation = Math.min(0, h) - 0.51 * bank * (1 - beach) - 0.48 * smooth(0.04, -0.95, d) * beach
    depth[i] = d
    pos.setY(i, water ? -0.255 : elevation)
  }
  if (water) geometry.setAttribute('shore', new T.BufferAttribute(depth, 1))
  geometry.computeVertexNormals()
  // The water is opaque. Retain both height fields around the moving
  // shoreline, and skip faces completely buried by the other surface.
  const faces = geometry.index!.array
  const keep: number[] = []
  const hidden = (i: number) => (water ? depth[i] > 0.85 : depth[i] < -1.1)
  for (let i = 0; i < faces.length; i += 3) {
    const a = faces[i],
      b = faces[i + 1],
      c = faces[i + 2]
    if (!hidden(a) || !hidden(b) || !hidden(c)) keep.push(a, b, c)
  }
  geometry.setIndex(keep)
  return geometry
}

function ripples() {
  // Tileable distance between the closest two points gives thin light webs.
  const count = 9,
    n = 256,
    random = randomSequence(317)
  const seeds = Array.from({ length: count * count }, () => [0.1 + random() * 0.8, 0.1 + random() * 0.8])
  const bytes = new Uint8Array(n * n)
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const x = (i / n) * count,
        z = (j / n) * count
      let first = 5,
        second = 5
      for (let a = Math.floor(x) - 1; a <= Math.floor(x) + 1; a++) {
        for (let b = Math.floor(z) - 1; b <= Math.floor(z) + 1; b++) {
          const seed = seeds[((a + count) % count) + ((b + count) % count) * count]
          const d = (a + seed[0] - x) ** 2 + (b + seed[1] - z) ** 2
          if (d < first) {
            second = first
            first = d
          } else if (d < second) second = d
        }
      }
      bytes[i + j * n] = 255 * Math.exp(-8 * (Math.sqrt(second) - Math.sqrt(first)))
    }
  const tex = new T.DataTexture(bytes, n, n, T.RedFormat)
  tex.magFilter = T.LinearFilter
  tex.minFilter = T.LinearMipMapLinearFilter
  tex.generateMipmaps = true
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.needsUpdate = true
  return tex
}
export function makeTerrain(scene: T.Scene, shades: Shade[], landscape: Landscape = { paths: trails, bank: edge, coastal: true }) {
  const land = new T.Mesh(field(225, 234, false, landscape), new T.MeshLambertMaterial({ map: lawn(shades, landscape) }))
  land.receiveShadow = true
  scene.add(land)
  const clock = { value: 0 },
    pattern = { value: ripples() }
  const material = new T.MeshLambertMaterial()
  if (landscape.island === 'isle') material.color.set('#986bff')
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = clock
    shader.uniforms.uWeb = pattern
    shader.vertexShader =
      'attribute float shore; varying vec3 vWater;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      vWater = vec3(position.xz,shore);
    `,
      )
    shader.fragmentShader =
      'uniform float uTime;uniform sampler2D uWeb;varying vec3 vWater;\n' +
      shader.fragmentShader.replace(
        '#include <map_fragment>',
        `
      vec2 p=vWater.xy;
      float t=uTime;
      float d=-vWater.z;
      float pulse=sin(3.*p.x-1.8*t)+sin(6.*p.y+t)+cos(12.*p.x+1.28*t);
      vec2 warp=vec2(sin(2.7*p.y+t)+cos(3.0*p.x+t),sin(2.8*p.x+t*.83)+sin(3.1*p.y-t*.6))*.049;
      vec2 q=p+warp*1.55+vec2(pulse*.033,0.)+vec2(.28*sin(p.y*.78+t*.42),.22*sin(p.x*.81+t*.32));
      float a=texture2D(uWeb,q*.102+vec2(-t*.011,-t*.032)).r;
      float b=texture2D(uWeb,q.yx*.093+vec2(-t*.024,t*.017)).r;
      
      float foam=1.-smoothstep(.01,.24,d+pulse*.046);
      vec3 sea=mix(vec3(.165,.88,.63),vec3(.006,.395,.46),smoothstep(.0,1.56+3.25*smoothstep(8.,12.,p.y),d));
      sea=mix(sea,vec3(.008,.20,.31),smoothstep(2.,18.,d));
      float shoal=smoothstep(9.,12.,p.y);
      float swell=.86+.12*sin(.68*p.x+.53*p.y+t*.37)+.04*sin(.99*p.y-t*.59);
      sea*=swell;
      sea=mix(sea,vec3(.25,.84,.75),shoal*.24*(1.+cos(.51*q.x+.27*q.y)));
      float shoreWave=d+.14*sin(p.x*5.+t)+.081*cos(p.x*12.-t*.61);
      foam=max(foam,(1.-smoothstep(.06,.18,abs(shoreWave-.43-.22*sin(t*.98))))*shoal*.81);
      sea+=vec3(.28,.22,.09)*shoal*(1.-smoothstep(.0,.52,d));
      sea+=vec3(.45,.6,.55)*(a*.31+b*.16+a*b*.43)*(1.-smoothstep(5.,14.,d)*.78);
      sea+=vec3(.87,1.,.94)*smoothstep(.49,.88,a*b);
      foam=max(foam,(.48+.41*a)*(1.-smoothstep(.0,.39,d+.043*pulse)));
      diffuseColor.rgb*=mix(sea,vec3(.94,1.,.89),foam*.92);
    `,
      )
  }
  const sea = new T.Mesh(field(145, 153, true, landscape), material)
  sea.receiveShadow = true
  scene.add(sea)
  return (seconds: number) => {
    clock.value = seconds
  }
}
