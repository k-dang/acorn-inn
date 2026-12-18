import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {makeCat} from './cat.js';
const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
document.body.appendChild(renderer.domElement);
renderer.shadowMap.enabled=true;
renderer.shadowMap.type=T.PCFSoftShadowMap;
renderer.toneMapping=T.ACESFilmicToneMapping;
renderer.toneMappingExposure=.88;
const scene=new T.Scene(),camera=new T.OrthographicCamera(-2,2,2,-2,.01,100);
const cat=makeCat(T);
scene.add(cat);
const pad=document.createElement('canvas');pad.width=pad.height=256;
const ctx=pad.getContext('2d'),gradient=ctx.createRadialGradient(128,128,0,128,128,128);
gradient.addColorStop(0,'rgba(17,28,34,.75)');gradient.addColorStop(.52,'rgba(17,28,34,.49)');gradient.addColorStop(1,'rgba(17,28,34,0)');
ctx.fillStyle=gradient;ctx.fillRect(0,0,256,256);
const shadow=new T.Mesh(new T.PlaneGeometry(3.1,2.65),new T.MeshBasicMaterial({map:new T.CanvasTexture(pad),transparent:true,depthWrite:false}));
shadow.rotation.x=-Math.PI/2;shadow.position.y=-.009;scene.add(shadow);

const floor=new T.Mesh(new T.PlaneGeometry(300,300),new T.MeshStandardMaterial({color:0x80a8aa}));
floor.rotation.x=-Math.PI/2;floor.position.y=-.012;floor.receiveShadow=true;scene.add(floor);
scene.background=new T.Color(0x9fbfc0);
scene.add(new T.HemisphereLight(0xfffaff,0xffe4cc,1.15));
for(const [x,y,z,c,k] of [[-4,7,5,0xffebda,2.1],[4,4,3,0xccdeff,.8],[1,5,-3,0xffefda,2.2]]){
 const l=new T.DirectionalLight(c,k);l.position.set(x,y,z);scene.add(l);
 if(x<0){l.castShadow=true;l.shadow.mapSize.set(2048,2048);l.shadow.normalBias=.009;l.shadow.bias=-.00015;Object.assign(l.shadow.camera,{left:-3,right:3,top:3,bottom:-3,near:.1,far:22})}
}
const controls=new OrbitControls(camera,renderer.domElement);
controls.target.set(0,1.45,0);controls.maxPolarAngle=Math.PI*.497;controls.enablePan=false;controls.minZoom=.65;controls.maxZoom=4;
function draw(){renderer.render(scene,camera)}
function resize(){
 const w=innerWidth,h=innerHeight,r=w/h;
 renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.setSize(w,h);
 camera.right=1.875*Math.max(r,1);camera.left=-camera.right;camera.top=1.875*Math.max(1/r,1);camera.bottom=-camera.top;camera.updateProjectionMatrix();draw()
}
window.pose=(a,b)=>{camera.position.setFromSphericalCoords(10,(90-b)*Math.PI/180,a*Math.PI/180).add(controls.target);camera.zoom=b===39?3.75/3.95:1;camera.updateProjectionMatrix();controls.update();draw()};
controls.addEventListener('change',draw);window.onresize=resize;resize();pose(27,12);
document.querySelectorAll('button').forEach((e,i)=>e.onclick=()=>pose(...[[27,12],[0,5],[-32,39],[145,16]][i]));

