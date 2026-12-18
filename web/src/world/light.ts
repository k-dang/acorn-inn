import * as T from 'three'
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js'

// Orthographic depth is linear. Paired samples on opposite sides of a pixel
// cancel the slope of flat surfaces, leaving only small contact shadows.
export function softLight(renderer: T.WebGLRenderer) {
  const size = new T.Vector2()
  const target = new T.WebGLRenderTarget(1, 1, {
    depthTexture: new T.DepthTexture(1, 1),
    samples: Math.min(4, renderer.capabilities.maxSamples),
    colorSpace: T.SRGBColorSpace,
  })
  const scale = new T.Vector2()
  const pass = new FullScreenQuad(
    new T.ShaderMaterial({
      uniforms: {
        beauty: { value: target.texture },
        depthMap: { value: target.depthTexture },
        metre: { value: scale },
      },
      depthTest: false,
      depthWrite: false,
      vertexShader: `
      varying vec2 vUv;
      void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }
    `,
      fragmentShader: `
      varying vec2 vUv;
      uniform sampler2D beauty;
      uniform sampler2D depthMap;
      uniform vec2 metre;
      float heightAt(vec2 p) { return -90.*texture2D(depthMap,p).x; }
      float slope(vec2 p,float h,float r){
        float dh=heightAt(p)-h;
        return dh*inversesqrt(dh*dh+r*r)*(1.-smoothstep(.09,1.1,abs(dh)));
      }
      void main(){
        vec3 base=texture2D(beauty,vUv).rgb;
        float h=heightAt(vUv);
        float shade=0.;
        vec2 dir=vec2(1.,0.);
        mat2 rot=mat2(-.73737,.67549,-.67549,-.73737);
        for(int i=0;i<10;i++){
          dir=rot*dir;
          float r=.048+.45*pow(float(i)*.11,1.45);
          vec2 offset=dir*r*metre;
          float a=slope(vUv+offset,h,r),b=slope(vUv-offset,h,r);
          shade+=max(0.,a+b-.065);
        }
        base*=max(vec3(.46),1.-shade*vec3(.089,.099,.115));
        float falloff=dot(vUv-.5,vUv-.5);
        base*=1.026-.22*falloff;
        gl_FragColor=vec4(base,1.);
        #include <colorspace_fragment>
      }
    `,
    }),
  )
  return (scene: T.Scene, camera: T.OrthographicCamera) => {
    renderer.getDrawingBufferSize(size)
    target.setSize(size.x, size.y)
    scale.set(0.5 / camera.right, 0.5 / camera.top)
    renderer.setRenderTarget(target)
    renderer.render(scene, camera)
    renderer.setRenderTarget(null)
    pass.render(renderer)
  }
}
