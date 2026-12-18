export function makeCat(T) {
  const cat = new T.Group()
  cat.name = 'Silver · sitting'
  const V = (x,y,z) => new T.Vector3(x,y,z)
  const C = hex => new T.Color(hex)
  const {PI, sin, cos, sqrt, abs, exp, pow, max, min} = Math
  const clamp = t => min(1,max(0,t))
  const g = t => exp(-t*t)
  const soft = (a,b,x) => {const t = clamp((x-a)/(b-a)); return t*t*(3-2*t)}
  const cream = C(0xfff9ef), pearl = C(0xf5f1e9), ash = C(0xaaa9a9), smoke = C(0x67636a)
  let seed = 314159
  const random = () => (seed = (Math.imul(seed,1664525) + 1013904223) >>> 0) / 4294967296
  const matte = new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.94})
  const gloss = new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.47})
  const add = (name,geometry,material) => {
    const mesh = new T.Mesh(geometry,material)
    mesh.name = name
    mesh.castShadow = mesh.receiveShadow = true
    cat.add(mesh)
    return mesh
  }
  const fibers = [], shades = [], norms = []
  function surface(name,N,M,point,material=matte,fuzz=0,reverse=false){
    const geo = new T.BufferGeometry(), pos = [], col = [], index = []
    for(let j=0;j<=M;j++) for(let i=0;i<=N;i++){
      const [x,y,z,c] = point(i/N,j/M)
      const shade = fuzz ? .92+random()*.10 : 1
      pos.push(x,y,z)
      col.push(c.r*shade,c.g*shade,c.b*shade)
      if(i<N && j<M){
        const a = j*(N+1)+i, b = a+N+1
        if (reverse) index.push(a,b,a+1,b,b+1,a+1)
        else index.push(a,a+1,b,b,a+1,b+1)
      }
    }
    geo.setIndex(index)
    geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
    geo.setAttribute('color',new T.Float32BufferAttribute(col,3))
    geo.computeVertexNormals()
    if(fuzz) {
      for(let k=0;k<index.length;k+=3){
        if(random()>.68) continue
        const i=index[k], j=index[k+1], l=index[k+2]
        const n=new T.Vector3().fromBufferAttribute(geo.attributes.normal,i)
        const p=new T.Vector3().fromArray(pos,3*i)
        const a=random(), b=(1-a)*random()
        p.lerp(new T.Vector3().fromArray(pos,3*j),a).lerp(new T.Vector3().fromArray(pos,3*l),b)
        const tangent = V(random()-.5,random()-.5,random()-.5).cross(n).normalize().multiplyScalar(.0028)
        const direction = V(.7*p.x+random()*.45-.225,-.73+random()*.3,random()*.45-.225)
        direction.addScaledVector(n,-direction.dot(n)).normalize().multiplyScalar(fuzz*(.35+random()*.65))
        const tip=p.clone().addScaledVector(n,.57*fuzz).add(direction)
        if(tangent.clone().cross(direction).dot(n)<0)tangent.negate()
        const shade=.85+random()*.25
        for(const q of [p.clone().sub(tangent),p.add(tangent),tip]){
          fibers.push(q.x,q.y,q.z)
          shades.push(col[i*3]*shade,col[i*3+1]*shade,col[i*3+2]*shade)
          norms.push(n.x,n.y,n.z)
        }
      }
    }
    return add(name,geo,material)
  }
  function ball(name,n,fn,fuzz=.025){
    return surface(name,n,n/2,(u,v)=>{
      const theta=(u-.5)*2*PI,lat=(v-.5)*PI
      return fn(sin(theta)*cos(lat),sin(lat),cos(theta)*cos(lat))
    },matte,fuzz)
  }
  const solids=new Map()
  function solid(color){
    if(!solids.has(color))solids.set(color,new T.MeshStandardMaterial({color,roughness:.8}))
    return solids.get(color)
  }
  function oval(name,x,y,z,rx,ry,rz,color){
    const mesh=add(name,new T.SphereGeometry(1,32,20),solid(color))
    mesh.position.set(x,y,z); mesh.scale.set(rx,ry,rz)
    return mesh
  }
  function line(name,points,r,color){
    const path = new T.CatmullRomCurve3(points.map(p=>V(...p)))
    const tube = new T.TubeGeometry(path,24,r,6,false)
    const pos = tube.attributes.position
    for(let i=0;i<=24;i++){
      const center=path.getPointAt(i/24)
      for(let j=0;j<7;j++){
        const k=i*7+j
        const p=new T.Vector3().fromBufferAttribute(pos,k).lerp(center,.92*pow(i/24,2))
        pos.setXYZ(k,p.x,p.y,p.z)
      }
    }
    const mesh=add(name,tube,solid(color))
    mesh.castShadow=false
    return mesh
  }
  // Broader haunches and a pale bib that narrows under the chin.
  ball('Mantle',120,(x,y,z)=>{
    const w=1-.23*y
    const c=pearl.clone().lerp(ash,clamp(.52-.56*z+.16*y))
    c.lerp(cream,soft(.57,.86,z)*.86)
    c.lerp(smoke,.32*soft(.05,-.66,z)*pow(.5+.5*cos(26*x+3*sin(y*4)),4))
    return [x*.715*w,.966+y*.93,-.15+z*.723*w+.265*y,c]
  },.04)
  for(const s of [-1,1]){
    ball('Haunch',74,(x,y,z)=>{
      const c=pearl.clone().lerp(ash,.26+.19*y-.18*z)
      c.lerp(smoke,.23*soft(.4,1,s*x)*pow(.5+.5*cos(17*y+3*z),3))
      return [s*.51+.365*x,.58+.54*y,-.28+.6*z-.07*y,c]
    },.038)
    ball('Back paw',50,(x,y,z)=>[s*.592+.209*x,.153+.15*y,.171+.298*z,pearl])
    ball('Foreleg',72,(x,y,z)=>{
      const c=pearl.clone().lerp(ash,.16*(y+1)*(.57-.4*z))
      return [s*(.25+.044*y)+x*(.191+.034*y),.823+.688*y,.45+.218*z-.105*y,c]
    })
    ball('Mitten',60,(x,y,z)=>[s*.221+.213*x,.151+.147*y,.632+.264*z,cream],.016)
    for(let i=-1;i<=1;i++)oval('Toe',s*.221+.112*i,.12,.757-.021*abs(i),.099,.113,.138,0xfaf5ec)
  }
  const tail = new T.CatmullRomCurve3([[0,.34,-.65],[.65,.32,-.88],[1.029,.25,-.39],[1.054,.204,.18],[.894,.184,.58],[.635,.173,.727]].map(p=>V(...p)))
  surface('Ringed tail',52,112,(u,v)=>{
    const t=min(1,v*1.07)
    const radius=(.132+.044*sin(PI*t))*(v>1/1.07?sqrt(max(0,1-((v*1.07-1)/.07)**2)):1)
    const tangent=tail.getTangentAt(t)
    const axis=V(0,1,0).cross(tangent).normalize()
    const p=tail.getPointAt(t).addScaledVector(axis,cos(2*PI*u)*radius).addScaledVector(tangent.clone().cross(axis),sin(2*PI*u)*radius)
    if(v>1/1.07)p.addScaledVector(tangent,(v*1.07-1)*2)
    const c=pearl.clone().lerp(ash,.38).lerp(smoke,.68*max(soft(.86,.91,v),soft(.12,.86,cos(v*33))))
    return [p.x,p.y,p.z,c]
  },matte,.037)
  const width = y => .925*(1-.048*y+.028*g((y+.32)*3))
  function mask(x,y,z){
    const a=abs(x)
    return .187+.742*z+soft(.04,.57,z)*(
      .109*g((a-.157)/.188)*g((y-1.835)/.139)
      +.086*g(x/.132)*g((y-1.968)/.205)
      +.056*g(x/.29)*g((y-1.62)/.16)
      -.061*g((a-.393)/.245)*g((y-2.064)/.135))
  }
  function face(x,y){
    const h=(y-2.075)/.737
    return mask(x,y,sqrt(max(0,1-h*h-(x/width(h))**2)))
  }
  ball('Silver shaded head',240,(u,h,z)=>{
    const X=u*width(h), Y=2.075+.737*h, a=abs(X)
    const c=cream.clone().lerp(ash,clamp(.17+.42*h+.29*(1-z)))
    c.lerp(cream,.97*g((Y-1.797)/.26)*g(a/.495)*soft(0,.71,z))
    const line1=g((a-.076-.037*h-.013*sin(h*8))/.048)*soft(.246,.78,h)
    const line2=g((a-.198-.125*h+.015*sin(h*10))/.063)*soft(.387,.8,h)
    const line3=g((a-.29-.242*h)/.046)*soft(.49,.89,h)
    const cheek=(g((Y-1.948-.235*(a-.56))/.029)+g((Y-1.877-.094*(a-.56))/.036))*soft(.49,.8,a)
    c.lerp(smoke,.85*max(line1,line2,line3,cheek*.51)*soft(-.47,.55,z))
    c.lerp(smoke,.33*g((a-.38)/.27)*g((Y-2.055)/.141)*soft(0,.6,z))
    return [X,Y,mask(X,Y,z),c]
  },.021)
  for (const s of [-1,1]){
    surface('Ear',96,60,(u,v)=>{
      const t=(u-.5)*2*PI
      const scale=pow(1-v,.645)
      const x=s*(.566+.236*v)+.344*scale*sin(t)
      const y=2.34+.686*v-.11*s*sin(t)*scale
      const cavity=soft(.42,.75,cos(t))*soft(.085,.32,v)*soft(.938,.8,v)
      const z=.163+.31*scale*cos(t)-.133*v-.156*cavity*scale-.08*s*sin(t)*scale
      const c=pearl.clone().lerp(ash,.16+.28*(1-cos(t))).lerp(C(0xd5968b),cavity*.95)
      return [x,y,z,c]
    },matte,.019)
    function almond(edge) {
      surface(edge?'Kohl rim':'Golden olive iris',108,48,(u,v)=>{
        const t=2*u-1, span=pow(max(0,1-t*t),.76)
        const a=.39+t*(edge?.248:.224)
        const y=2.051+.031*t+span*((edge?-.141:-.121)+(edge?.243:.201)*v)
        const x=s*a,bulge=4*v*(1-v)*span
        const z=face(x,y)+(edge?.01:.022)+(edge?.023:.072)*bulge
        const dist=Math.hypot((a-.371)/.192,(y-2.061)/.168)
        const pupil=Math.hypot((a-.37)/.100,(y-2.064)/.144)
        const c=C(0xafab57).lerp(C(0x565627),soft(1,.16,dist)*.67+.32*v)
        const ang=Math.atan2(y-2.061,a-.371)
        c.multiplyScalar((1-.55*v**3)*(.925+.075*sin(81*ang+3*dist)))
        c.lerp(C(0x201a16),soft(.78,.96,dist)).lerp(C(0x100e13),soft(1.05,.95,pupil))
        c.lerp(cream,soft(.022,.016,Math.hypot(x-(s*.371-.048),y-2.087)))
        c.lerp(cream,.79*soft(.01,.006,Math.hypot(x-(s*.371-.016),y-2.104)))
        return [x,y,z,edge?C(0x281e1c):c]
      },edge?matte:gloss,0,s<0)
    }
    almond(true); almond(false)
    const under=(a,y,d=.014)=>[s*a,y,face(s*a,y)+d]
    line('Mouth',[under(0,1.825),under(.049,1.791),under(.113,1.772),under(.174,1.75)],.009,0x50403a)
    for(let j=0;j<3;j++){
      const a=.21+j*.034,y=1.833-j*.038
      oval('Whisker root',...under(a,y,.002),.011,.01,.011,0x938882)
      line('Whisker',[under(a,y,.01),under(.402,y+.018,.103),[s*.783,y+.074-j*.03,.919],[s*(1.203-.045*j),y+.09-j*.086,.79]],.0049,j===0?0x756b65:0xfffbee)
    }
  }
  line('Philtrum',[[0,1.887,face(0,1.887)+.026],[0,1.845,face(0,1.845)+.02],[0,1.815,face(0,1.815)+.011]],.012,0x3e302d)
  for(const rim of [true,false]){
    surface('Nose',44,26,(u,v)=>{
      const t=2*u-1
      const x=t*(rim?.1:.078)*(.29+.71*v)*sqrt(max(0,1-(2*v-1)**4))
      const y=1.907+(v-.5)*(rim?.118:.085)
      return [x,y,face(x,y)+(rim?.022:.032)+.018*(1-t*t)*sin(PI*v),rim?C(0x382522):C(0xb77562)]
    })
  }
  const pile=new T.BufferGeometry()
  for(const [key,values] of [['position',fibers],['normal',norms],['color',shades]])pile.setAttribute(key,new T.Float32BufferAttribute(values,3))
  const groom=matte.clone()
  groom.side=T.FrontSide
  const coat=add('Guard hairs',pile,groom)
  coat.castShadow=false
  return cat
}

