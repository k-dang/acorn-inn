import * as T from 'three'
import { Shapes } from './shapes'
import { randomSequence, river } from './layout'

// The curved lip and the foam at the foot stay fixed. The fine streaks
// flow down the sheet in UV space, with a separate speed for each stream.
export function waterfall() {
  const x = river(-10.7),
    rng = randomSequence(16964)
  const slope = new Shapes()
  const strata = ['#967b59', '#a48f76', '#978676', '#b09977']
  for (let i = -6; i <= 6; i++) {
    const side = Math.sign(i)
    const dx = x + side * (Math.abs(i) * 1.13 + 0.48)
    const y = i === 0 ? 1.38 : 1.5 + Math.sin(i) * 0.31 + rng() * 0.6
    slope.add(
      'stone',
      strata[Math.floor(rng() * 4)],
      dx,
      0.04,
      -12.89,
      1.57,
      y * 1.5,
      1.62,
      0.03,
      rng() * 0.25,
      0.1,
    )
    if (i) {
      slope.add(
        'stone',
        strata[Math.floor(rng() * 4)],
        dx + side * 0.29,
        0.13,
        -11.89,
        1.08,
        y * 0.86,
        1.39,
        0.03,
        rng(),
        0.1,
      )
      slope.add('leaf', '#82ae44', dx + 0.23, y * 0.862, -11.83, 1, 0.35, 0.78)
      slope.add('leaf', '#9dbc46', dx, y * 1.31, -12.98, 1.33, 0.6, 1.26)
    }
  }
  // The higher woodland ridge closes the upstream view, including on tall screens.
  for (let row = 0; row < 7; row++)
    for (let i = -9; i <= 9; i++) {
      const x = i * 3.11 + rng(),
        z = -16.9 - row * 3.33 + rng() * 0.41
      const y = 1.44 + Math.sin(i * 2.7) + rng() * 1.4
      const r = 2.31 + rng() * 0.88
      slope.add('leaf', row % 2 ? '#64893c' : '#608b45', x, y, z, r, r * 1.5, r)
      for (let j = 0; j < 4; j++) {
        const a = j * 1.57 + row * 1.66
        slope.add(
          'leaf',
          ['#799c42', '#92b343', '#88ad49', '#799e3e'][(j + i + row + 20) % 4],
          x + Math.sin(a) * r * 0.53,
          y + r * 1.17,
          z + Math.cos(a) * r * 0.53,
          r * 0.69,
          r * 0.75,
          r * 0.69,
        )
      }
    }
  const geometry = new T.PlaneGeometry(1, 1, 18, 24)
  const position = geometry.getAttribute('position')
  for (let i = 0; i < position.count; i++) {
    const u = position.getX(i),
      v = 0.5 - position.getY(i)
    const a = Math.min(1, v * 2.3) * Math.PI * 0.5
    const z = -13.5 + Math.sin(a) * 1.71 + v * 1.83
    const y = 2.26 - (1 - Math.cos(a)) * 0.46 - 2.21 * v * v
    position.setXYZ(i, x + u * (2.05 + 0.33 * v), y + 0.037 * Math.cos(u * 36), z + Math.sin(u * 42) * 0.042)
  }
  geometry.computeVertexNormals()
  const elapsed = { value: 0 }
  const material = new T.ShaderMaterial({
    uniforms: { elapsed },
    vertexShader: `varying vec2 v;
      void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec2 v; uniform float elapsed;
      void main(){
        float u=v.x+.006*cos(v.y*7.+elapsed*2.);
        float h=sin(28.*u)+sin(61.*u+2.)*.41;
        float strand=pow(abs(h)*.71,4.);
        float streak=pow(.5+.5*sin(v.y*17.+elapsed*(7.+h)+u*5.),3.);
        vec3 tint=mix(vec3(.037,.49,.61),vec3(.25,.88,.81),v.y);
        float froth=(1.-smoothstep(.0,.28,v.y+sin(u*23.)*.05)) + smoothstep(.91,.98,v.y);
        gl_FragColor=vec4(mix(tint,vec3(.88,.99,1.),min(1.,froth+.72*strand+.33*streak*strand+.14*streak)),1.);
        #include <colorspace_fragment>
      }`,
  })
  const curtain = new T.Mesh(geometry, material)
  const foam = new Shapes()
  for (let i = 0; i < 38; i++) {
    const r = 0.07 + rng() * 0.21
    foam.add(
      'leaf',
      rng() > 0.34 ? '#f5fffe' : '#b5fff4',
      (rng() - 0.5) * 1.94,
      -0.19 + rng() * 0.16,
      -10.12 + rng() * 0.54,
      r,
      r * 0.81,
      r,
    )
  }
  const surf = foam.build(false)
  surf.position.x = x
  return {
    pieces: [slope.build(false), curtain, surf],
    update(t: number) {
      elapsed.value = t
      surf.position.y = 0.038 * Math.sin(t * 3.9)
      surf.position.x = x + 0.042 * Math.cos(t * 2.42)
    },
  }
}
