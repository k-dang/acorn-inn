import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const rooms = { lobby: '@@lobby@@', off: '@@off@@', gold: '@@gold@@', rose: '@@berry@@' };
const avatar = '@@keeper@@';
const model = '@@glb@@';
const { sin, cos, atan2, min, max, PI } = Math;
const { clamp, damp, smoothstep } = T.MathUtils;
const tilt = 37 * PI / 180;
const width = 10.8, height = 7.2, lookAt = 1.25;
const span = 3.36;

const targets = {
  guest: {
    label: 'Read the guest note and see the souvenir', x: 0, y: 1.37, z: 2.31,
    icon: '<path d="M3 8h26v17H3zM3 8l13 10L29 8"/>'
  },
  desk: {
    label: 'Visit the front desk', x: -1.07, y: 1.32, z: 2.14,
    icon: '<path d="M4 17h24M6 17v-1a10 10 0 0 1 20 0v1M16 6V3m-3 0h6M4 21h24l1 4H3zM10 13a7 7 0 0 1 3-3" />'
  },
  stairs: {
    label: 'Go upstairs', x: -4.1, y: 1.73, z: 1.81,
    icon: '<path d="M3 26h8v-6h6v-6h6V8h6M5 15 15 5m-8 0h8v8"/>'
  },
  lamp: {
    label: 'Choose a reading lamp', x: -1.43, y: 1.43, z: 1.95,
    icon: '<path d="M9 5h14l5 13H4zM16 18v9m-6 0h12m0-9v5"/>'
  },
  pip: {
    label: 'Visit Pip', x: 1.08, y: 1.26, z: 2.34,
    icon: '<path d="M5 13h17v6a7 7 0 0 1-7 7h-3a7 7 0 0 1-7-7zM22 14h2a4 4 0 0 1 0 8h-3M10 9c3-3-3-3 0-6m7 6c3-3-3-3 0-6M5 27h20"/>'
  },
};

const roomStyle = `
  .ac-world {position:absolute; inset:0; overflow:hidden; isolation:isolate;
    touch-action:none; user-select:none; -webkit-user-select:none; cursor:pointer;
    -webkit-tap-highlight-color:transparent; background:#51311f; }
  .ac-world img,.ac-world canvas,.ac-world .ac-field,.ac-world .ac-shadow,.ac-world .ac-destination {
    position:absolute; pointer-events:none; display:block; max-width:none; max-height:none; }
  .ac-world .ac-back { inset:-8%; width:116%; height:116%; object-fit:cover; filter:blur(12px) brightness(.79); }
  .ac-world .ac-field { left:0; top:0; }
  .ac-world .ac-room { inset:0; width:100%; height:100%; mask-image:linear-gradient(black 95%,transparent); }
  .ac-world .ac-shadow { border-radius:50%; transform:translate(-50%,-50%);
    background:radial-gradient(ellipse,rgba(46,16,7,.59) 7%,rgba(65,27,10,.28) 42%,transparent 70%); }
  .ac-world .ac-destination { transform:translate(-50%,-50%) scaleY(.61); border:2px solid #ffefb9;
    border-radius:50%; box-shadow:0 0 9px #ffe088, inset 0 0 8px #fcca58; background:#fff1ba35; }
  .ac-world [hidden] { display:none !important }
  .ac-world .ac-keeper { transform:translate(-50%,-50%) }
  .ac-world img.ac-keeper { object-fit:contain; }
  .ac-world .ac-point {
    all:unset; position:absolute; box-sizing:border-box; display:grid; place-items:center;
    width:clamp(42px,6.6vh,58px); aspect-ratio:1; transform:translate(-50%,-70%);
    pointer-events:auto; color:#743e20; background:linear-gradient(#fff5cf 0,#ffdb86 90%);
    box-shadow:inset 0 0 0 2px #e9aa4f, 0 3px 0 #9b5a30, 0 6px 13px #421d0d55;
    border:3px solid #fff8dc; border-radius:100%; cursor:pointer; touch-action:manipulation;
  }
  .ac-world .ac-point::after {
    content:''; position:absolute; left:50%; bottom:-14px; width:0;height:0;
    border:6px solid transparent; border-top:8px solid #fff6d3; border-bottom:none;
    transform:translateX(-50%); filter:drop-shadow(0 2px 1px #46210580);
  }
  .ac-world .ac-point[data-edge="left"]::after {transform:rotate(90deg); left:-13px; bottom:calc(50% - 4px)}
  .ac-world .ac-point[data-edge="right"]::after {transform:rotate(-90deg); left:auto; right:-13px; bottom:calc(50% - 4px)}
  .ac-world .ac-point:focus-visible {outline:3px solid white; outline-offset:5px}
  .ac-world .ac-point:active {scale:.95}
  .ac-world .ac-point:hover {filter:brightness(1.06)}
  .ac-world .ac-point svg {width:71%; height:71%; animation:ac-float 2.5s ease-in-out infinite}
  @keyframes ac-float { 50%{translate:0 -2px} }
  @media(prefers-reduced-motion:reduce) { .ac-world .ac-point svg { animation:none } }
`;

function makeKeeper(host) {
  const fallback = host.querySelector('img.ac-keeper');
  fallback.src = avatar;
  const canvas = document.createElement('canvas');
  canvas.className = 'ac-keeper';
  canvas.setAttribute('aria-hidden', 'true');
  let renderer, cat, disposed = false, diameter = 1;
  const scene = new T.Scene();
  const camera = new T.OrthographicCamera(-span/2,span/2,span/2,-span/2,.1,32);
  camera.position.set(0,1+14*sin(tilt),14*cos(tilt));
  camera.lookAt(0,1,0);

  function resize(pixels) {
    diameter = pixels;
    canvas.style.width = canvas.style.height = pixels+'px';
    fallback.style.width = fallback.style.height = pixels * .606+'px';
    if (renderer) {
      const size = min(768,Math.round(pixels*clamp(window.devicePixelRatio || 1,1.4,2)));
      renderer.setSize(size,size,false);
    }
  }

  let outfit, accessory;
  function dress(item){
    outfit=item;
    const head=cat?.getObjectByName('Head');
    if(!head || accessory?.name === item?.id) return;
    if(accessory){
      head.remove(accessory);
      accessory.children.forEach(mesh=>{mesh.geometry.dispose();mesh.material.dispose()});
      accessory=null;
    }
    if(!item)return;
    accessory=new T.Group();
    accessory.name=item.id;
    head.add(accessory);
    accessory.position.set(0,.737,.106);
    accessory.rotation.x=.16;
    const color='#'+item.color;
    function shape(geometry,paint,x,y,z){
      const piece=new T.Mesh(geometry,new T.MeshStandardMaterial({color:paint,roughness:.74}));
      piece.position.set(x,y,z);accessory.add(piece);return piece;
    }
    const oval=(x,y,z,r,h,paint)=>shape(new T.SphereGeometry(1,20,14),paint,x,y,z).scale.set(r,h,r);
    const band=(r,h,y,paint)=>shape(new T.CylinderGeometry(r,r*.96,h,32),paint,0,y,0);
    band(.351,.175,.038,color);
    if(item.id==='bakery'){
      oval(0,.292,0,.326,.248,color);
      for(let i=0;i<6;i++)oval(.258*cos(i*PI/3),.229,.258*sin(i*PI/3),.19,.168,color);
    }else if(item.id==='baths'){
      oval(0,.128,0,.429,.171,'#fff8e3');band(.364,.078,.039,'#27548d');
      oval(0,.321,0,.084,.058,color);
    }else if(item.id==='snow'){
      band(.48,.061,.023,color);band(.313,.484,.257,color);band(.331,.092,.159,'#e24131');
    }else if(item.id==='hollow'){
      oval(0,.167,0,.51,.246,color);
      for(let i=0;i<7;i++)oval(.343*cos(i*.898),.341,.343*sin(i*.898),.067,.036,'#ffeaca');
      oval(0,.409,0,.098,.026,'#ffeaca');
    }else if(item.id==='tea'){
      for(let i=0;i<8;i++){
        const x=.343*cos(i*PI/4),z=.343*sin(i*PI/4);
        for(let j=0;j<5;j++)oval(x+.084*cos(j*1.257),.142,z+.084*sin(j*1.257),.071,.067,color);
        oval(x,.184,z,.058,.055,'#ffdb58');
      }
    }else{
      for(let i=0;i<7;i++){
        const x=.3*cos(i*.898),z=.3*sin(i*.898);
        shape(new T.ConeGeometry(.135,.303,7),color,x,.239,z);
        oval(x,.395,z,.043,.043,'#fff6c9');
      }
    }
  }
  function loadRig(root) {
    const parts = {};
    root.children.forEach(mesh => {
      const name = mesh.name;
      parts[name] = mesh;
      mesh.material = new T.MeshStandardMaterial({
        vertexColors:true, side:T.DoubleSide, roughness:name==='Eyes'?.46:.87
      });
    });
    const { Head, Eyes, PawL, PawR, Body, Tail, FieldBag } = parts;
    root.remove(parts.Curious);
    root.scale.setScalar(.67);
    scene.add(root);
    const steps = Body.geometry.attributes.position;
    const rest = steps.array.slice();
    const legs = [];
    for (let i=0; i<steps.count; i++) {
      if (rest[i*3+1] < .54) legs.push([i, 1-smoothstep(rest[i*3+1], .175, .54)]);
    }
    let lastStride = -1;
    return function pose(time, phase, pace, yaw) {
      const stride = sin(phase)*pace;
      const lift = .5 - .5*cos(phase*2);
      const idle = sin(time*2.15)*(1-pace);
      root.rotation.y = yaw;
      root.position.y = .026*lift*pace;
      Head.rotation.set(.05-.22*cos(yaw)+.023*idle+.027*stride, .071*sin(time*.97)*(1-pace), .021*idle+.045*stride);
      Head.position.y = 2.091+.011*idle;
      Eyes.rotation.copy(Head.rotation);
      Eyes.position.copy(Head.position);
      const blink = 1 - .94*max(0,1-Math.abs(time%4.7-3.4)*11);
      Eyes.scale.y = blink;
      Eyes.translateY(.208*(1-blink));
      PawL.rotation.x = -.185-.325*stride;
      PawR.rotation.x = .165+.325*stride;
      Tail.rotation.y = .25*sin(time*1.48)+.12*stride;
      Tail.rotation.z = .085*sin(time*1.74+.37)+.053*stride;
      FieldBag.rotation.z = -.047*stride;
      FieldBag.position.y = .593+.024*lift*pace;

      // The source has a one-piece belly and legs. Keep planted toes level
      // and blend their travel to zero before reaching the waist.
      if (pace>0 || lastStride!==0) {
        for (const [i,w] of legs) {
          const j = i*3;
          const side = Math.sign(rest[j]);
          const advance = side*stride;
          const high = max(0,side*cos(phase));
          steps.array[j+1] = rest[j+1]+w*((.13*high-.039*lift)*pace-(side>0?.04:0));
          steps.array[j+2] = rest[j+2]+w*(.223*advance+.119*side);
        }
        steps.needsUpdate = true;
        lastStride=pace;
      }
      renderer.render(scene,camera);
    };
  }
  function lighting(lamp) {
    scene.clear();
    if(cat) scene.add(cat);
    const ambient = new T.HemisphereLight(0xfff5e8,0xef9963,1.56);
    const key = new T.DirectionalLight(0xffe3bc,2.08);
    key.position.set(-3.6,5.7,3.8);
    const rim = new T.DirectionalLight(0xffb363,2.46);
    rim.position.set(1.7,3.5,-2.7);
    const fill = new T.DirectionalLight(0xfff4ef,.54);
    fill.position.set(3,.8,2);
    if(lamp==='off') {
      ambient.color.set(0xaabbec);
      ambient.intensity=1.24;
      key.color.set(0xd4e7ff);
      key.intensity=1.06;
      rim.intensity=1.42;
      fill.intensity=.26;
    }
    if(lamp==='rose') key.color.set(0xffc9af);
    scene.add(ambient,key,rim,fill);
  }
  let pose;
  try {
    const gl = canvas.getContext('webgl2', { antialias:true, alpha:true });
    if(gl) renderer = new T.WebGLRenderer({canvas, context:gl, alpha:true, antialias:true});
  } catch(error) {
    console.warn('Using the illustrated keeper',error);
  }
  if(renderer) {
    renderer.toneMapping = T.ACESFilmicToneMapping;
    renderer.toneMappingExposure = .94;
    const binary = atob(model.slice(model.indexOf(',')+1));
    const buffer = Uint8Array.from(binary, c=>c.charCodeAt(0)).buffer;
    new GLTFLoader().parse(buffer,'',gltf=>{
      if(disposed) return;
      cat = gltf.scene;
      pose = loadRig(cat);
      dress(outfit);
      host.append(canvas);
      fallback.hidden = true;
      resize(diameter);
    },error=>console.warn('Using the illustrated keeper',error));
    canvas.addEventListener('webglcontextlost',()=>{fallback.hidden=false;canvas.hidden=true;});
    canvas.addEventListener('webglcontextrestored',()=>{fallback.hidden=true;canvas.hidden=false;});
  }
  return {
    lighting,resize,dress,
    draw(left,top,...args) {
      const node=pose && !canvas.hidden ? canvas : fallback;
      node.style.left=left+'px';
      node.style.top=top+'px';
      if(pose && !canvas.hidden) pose(...args);
    },
    dispose(){
      disposed=true;
      cat?.traverse(mesh=>{
        mesh.geometry?.dispose();
        mesh.material?.dispose();
      });
      renderer?.dispose();
      renderer?.forceContextLoss();
    }
  };
}

// A single level plane matches the fixed orthographic camera in the Blender sets.
// Crop the same projected space for the backdrop, actor, marker and pointer rays.
function createRoom(element) {
  const stage=document.createElement('div');
  stage.className='ac-world';
  stage.innerHTML=`<style>${roomStyle}</style>
    <img alt="" class="ac-back">
    <div class="ac-field">
      <img alt="" class="ac-room">
      <span class="ac-destination" hidden></span>
      <span class="ac-shadow"></span>
      <img alt="" class="ac-keeper">
    </div>
    <button type="button" class="ac-point" hidden></button>`;
  element.append(stage);
  const field=stage.querySelector('.ac-field');
  const backdrop=stage.querySelector('.ac-room');
  const sides=stage.querySelector('.ac-back');
  const marker=stage.querySelector('.ac-point');
  const shadow=stage.querySelector('.ac-shadow');
  const cursor=stage.querySelector('.ac-destination');
  const panel=element.parentElement?.querySelector('#panel');
  const keeper=makeKeeper(field);
  const events=new AbortController();
  const on=(target,event,callback)=>target.addEventListener(event,callback,{signal:events.signal});
  const pressed=new Set();
  let room, action, callback, destination;
  let x=-.4,y=-1.35, looking=-.1, yaw=-.1, pace=0, phase=0, time=0;
  let w=0,h=0,unit=0,dx=0,dy=0,safeFloor=0;
  const toX = x => (x+width/2)*unit;
  const toY = (y,z=0) => (height/2 - (z-lookAt)*cos(tilt) - y*sin(tilt))*unit;
  const place=(object,left,top)=>{
    object.style.left=left+'px';
    object.style.top=top+'px';
  };
  function layout() {
    if(!w || !h) return;
    const active=targets[action];
    const posX=toX(x), feet=toY(y);
    const frameWidth=width*unit,frameHeight=height*unit;
    // In the attic, frame both ends of the writing desk before tracking a walk.
    const advanceX=room==='attic' ? clamp(-x,-.45,.45)*unit
      : active ? clamp((toX(active.x)-posX)*.13,-w*.2,w*.2) : 0;
    dx=frameWidth<=w ? (w-frameWidth)/2 : clamp(w*.5-posX-advanceX,w-frameWidth,0);
    dy=min(0,(h-frameHeight)*.5,safeFloor-feet);
    field.style.transform=`translate3d(${dx}px,${dy}px,0)`;
    place(shadow,posX,feet);
    if(active) {
      const targetX=toX(active.x)+dx;
      const targetY=toY(active.y,active.z)+dy;
      marker.dataset.edge=targetX<40?'left':targetX>w-40?'right':'';
      place(marker,clamp(targetX,41,w-41),clamp(targetY,min(h*.2,108),h-52));
    }
  }
  function resize() {
    w=stage.clientWidth; h=stage.clientHeight;
    if(!w || !h) return;
    // Keep the feet in view even when a long quest wraps to another line.
    const floor=panel?.offsetHeight ? panel.getBoundingClientRect().top-stage.getBoundingClientRect().top : h;
    unit=max(min(h/height,floor/5.78),min(w/width,h*1.4/height));
    if(room==='attic') unit=min(unit,max(w/3.76,h/8.6));
    safeFloor=floor-unit*.32;
    field.style.width=width*unit+'px';
    field.style.height=height*unit+'px';
    keeper.resize(unit*span);
    shadow.style.width=1.52*unit+'px';
    shadow.style.height=.72*unit+'px';
    cursor.style.width=cursor.style.height=unit*.34+'px';
    if(destination) place(cursor,toX(destination.x),toY(destination.y));
    layout();
  }

  function stop() {
    pressed.clear();
    destination=null;
    cursor.hidden=true;
  }
  function mount(opts) {
    stop();
    if(room!==opts.room) {
      x=-.4; y=-1.35; yaw=looking=-.1; pace=phase=0;
    }
    room=opts.room;
    callback=opts.onAction;
    keeper.dress(opts.outfit);
    const light=opts.image?room:room==='lobby'?'lobby':opts.lamp || 'off';
    if(backdrop.dataset.scene!==light) {
      backdrop.src=opts.image||rooms[light];
      sides.src=backdrop.src;
      backdrop.dataset.scene=light;
      keeper.lighting(light);
    }
    action=opts.active===undefined ? (room==='lobby'?'desk':light==='off'?'lamp':'pip') : opts.active;
    const active=targets[action];
    marker.hidden=!active;
    if(active) {
      marker.setAttribute('aria-label',active.label);
      marker.title=active.label;
      marker.innerHTML=`<svg aria-hidden="true" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2.4">${active.icon}</svg>`;
    }
    resize();
  }
  const paused=()=>document.hidden||document.querySelector('dialog[open]')||element.closest('[inert]');
  // Clip the front two corners where the lanterns meet the rug.
  const front=x=>-2.7+max(0,Math.abs(x)-2.62)*1.3;
  function moveTo(mx,my,interact=false) {
    if(paused()) return;
    const tx=clamp(mx,-3.6,3.6);
    destination={x:tx,y:clamp(my,front(tx),.32),interact};
    place(cursor,toX(destination.x),toY(destination.y));
    cursor.hidden=false;
  }
  function approach() {
    const active=targets[action];
    // Stop beside Pip so the two cats can face one another.
    if(action==='pip') moveTo(.03,-.44,true);
    else if(active) moveTo(active.x,.32,true);
  }
  function point(e) {
    const rect=stage.getBoundingClientRect();
    const tx=(e.clientX-rect.left-dx)/unit-width/2;
    const ty=(height/2-(e.clientY-rect.top-dy)/unit+lookAt*cos(tilt))/sin(tilt);
    const active=targets[action];
    if(active && ty>.53 && Math.abs(tx-active.x)<1) approach();
    else moveTo(tx,ty);
  }
  on(marker,'click',approach);
  on(stage,'pointerdown',e=>{
    if(!e.isPrimary || e.button!==0 || !unit || marker.contains(e.target)) return;
    stage.setPointerCapture(e.pointerId);
    point(e);
  });
  on(stage,'pointermove',e=>{
    if(stage.hasPointerCapture(e.pointerId)) point(e);
  });
  const movementKeys=['w','a','s','d','arrowleft','arrowright','arrowup','arrowdown'];
  on(window,'keydown',e=>{
    if(e.defaultPrevented || e.ctrlKey || e.altKey || e.metaKey || paused() ||
      e.target.closest?.('input,textarea,select,[contenteditable]')) return;
    const key=e.key.toLowerCase();
    if(movementKeys.includes(key)) {
      e.preventDefault();
      pressed.add(key);
      destination=null;
      cursor.hidden=true;
    } else if(key==='e' && !e.repeat) {
      e.preventDefault();
      approach();
    }
  });
  on(window,'keyup',e=>pressed.delete(e.key.toLowerCase()));
  on(window,'blur',stop);
  on(document,'visibilitychange',stop);
  const held=(key,dir)=>Number(pressed.has(key)||pressed.has('arrow'+dir));

  let frame, previous=0, disposed=false;
  function tick(now) {
    if(disposed) return;
    frame=requestAnimationFrame(tick);
    if(!pressed.size && !destination && !pace && now-previous<30) return;
    const dt=Math.min(.085,(now-previous)*.001);
    previous=now;
    if(!unit || paused()) {
      if(destination || pressed.size) stop();
      return;
    }
    time+=dt;
    const vx=destination?destination.x-x:held('d','right')-held('a','left');
    const vy=destination?destination.y-y:held('w','up')-held('s','down');
    const distance=Math.hypot(vx,vy);
    const step=distance ? min(distance,dt*3.18)/distance : 0;
    const nextX=clamp(x+step*vx,-3.6,3.6);
    const nextY=clamp(y+step*vy,front(nextX),.32);
    const moved=Math.hypot(nextX-x,nextY-y);
    if(moved>.0001) looking=atan2(nextX-x,y-nextY);
    x=nextX; y=nextY;
    const reached=destination && distance<=dt*3.18+.001;
    if(reached) {
      cursor.hidden=true;
      if(destination.interact) {
        looking=action==='pip'?PI*.68:PI;
        if(pace<.18) {
          stop();
          callback?.(action);
          if(disposed) return;
        }
      } else stop();
    }
    yaw+=atan2(sin(looking-yaw),cos(looking-yaw))*(1-Math.exp(-dt*14));
    pace=damp(pace,moved>.0001?1:0,14,dt);
    if(pace<.001) pace=0;
    if(moved) {
      phase+=moved*5;
      layout();
    }
    keeper.draw(toX(x),toY(y,1),time,phase,pace,yaw);
  }
  const observer=new ResizeObserver(resize);
  observer.observe(stage);
  if(panel) observer.observe(panel);
  frame=requestAnimationFrame(tick);
  function unmount() {
    disposed=true;
    cancelAnimationFrame(frame);
    observer.disconnect();
    events.abort();
    keeper.dispose();
    stage.remove();
  }
  return {element,mount,unmount};
}

let current=null;
window.InnWorld={
  mount(element,opts) {
    if(current?.element!==element) {
      current?.unmount();
      current=createRoom(element);
    }
    current.mount(opts);
  },
  unmount() {
    current?.unmount();
    current=null;
  }
};

