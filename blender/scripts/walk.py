"""Build the walking character in a standalone Blender session."""
from pathlib import Path

root=Path(__file__).resolve().parents[2]

import bpy
if not bpy.app.background or bpy.data.filepath or bpy.data.is_dirty:
    raise RuntimeError('Run in a fresh background session with --factory-startup')
bpy.ops.wm.read_factory_settings(use_empty=True)
import bpy, math, random
from math import sin,cos,pi,sqrt,exp
from mathutils import Vector
rng=random.Random(382)
tau=2*pi
def material(name, color=None, rough=.73, coat=False):
    mat=bpy.data.materials.new(name)
    mat.use_nodes=True
    tree=mat.node_tree
    b=tree.nodes.get('Principled BSDF')
    b.inputs['Roughness'].default_value=rough
    b.inputs['Specular IOR Level'].default_value=.19
    if color:
        b.inputs['Base Color'].default_value=(*color,1)
    else:
        a=tree.nodes.new('ShaderNodeVertexColor')
        a.layer_name='Pigment'
        tree.links.new(a.outputs[0],b.inputs['Base Color'])
    if coat:
        b.inputs['Sheen Weight'].default_value=.27
        n=tree.nodes.new('ShaderNodeTexNoise')
        n.inputs['Scale'].default_value=170
        n.inputs['Detail'].default_value=2
        bump=tree.nodes.new('ShaderNodeBump')
        bump.inputs['Strength'].default_value=.23
        bump.inputs['Distance'].default_value=.004
        tree.links.new(n.outputs[0],bump.inputs['Height'])
        tree.links.new(bump.outputs[0],b.inputs['Normal'])
    return mat
fur=material('Silver and ivory',coat=True)
down=material('Guard hairs')
eye=material('Olive gold iris',rough=.24)
ink=material('Sepia',(.032,.019,.018))
pink=material('Rosewood',(.36,.148,.102),.47)
white=material('Whiskers',(.92,.86,.74))
shine=material('Reflection',(1,.97,.92))
cream=(.91,.852,.764)
silver=(.437,.443,.456)
gray=(.109,.107,.11)
def mix(a,b,t):
    t=max(0,min(1,t))
    return tuple(x+(y-x)*t for x,y in zip(a,b))
def g(x):
    return exp(-x*x)
def obj(name,v,f,m,c=None):
    mesh=bpy.data.meshes.new(name)
    mesh.from_pydata(v,[],f)
    mesh.materials.append(m)
    mesh.polygons.foreach_set('use_smooth',[True]*len(f))
    if c:
        ca=mesh.color_attributes.new(name='Pigment',type='FLOAT_COLOR',domain='POINT')
        ca.data.foreach_set('color',[k for col in c for k in (*col,1.)])
    mesh.update()
    ob=bpy.data.objects.new(name,mesh)
    bpy.context.collection.objects.link(ob)
    return ob
def line(name,coords,r,m,taper=None):
    d=bpy.data.curves.new(name,'CURVE')
    d.dimensions='3D'
    d.bevel_depth=r
    d.bevel_resolution=2
    d.resolution_u=10
    s=d.splines.new('BEZIER')
    s.bezier_points.add(len(coords)-1)
    for i,(p,co) in enumerate(zip(s.bezier_points,coords)):
        p.co=co
        p.handle_left_type=p.handle_right_type='AUTO'
        if taper:p.radius=taper[i]
    ob=bpy.data.objects.new(name,d)
    bpy.context.collection.objects.link(ob)
    d.materials.append(m)
def ell(name,p,r,m):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=32,ring_count=16,location=p)
    ob=bpy.context.object
    ob.name=name
    ob.scale=r
    ob.data.materials.append(m)
    for f in ob.data.polygons:f.use_smooth=True
def surface(name,fn,mat=fur,n=96,h=64,hairs=0,closed=True,flip=False):
    v=[];f=[];c=[]
    stride=n if closed else n+1
    for j in range(h+1):
        for i in range(stride):
            point,col=fn(i/n,j/h)
            v.append(point);c.append(col)
            if i<n and j<h:
                a=i+j*stride;b=(i+1)%stride+j*stride
                face=(a,b,b+stride,a+stride)
                f.append(face[::-1] if flip else face)
    ob=obj(name,v,f,mat,c)
    if not hairs:return
    hv=[];hc=[];hf=[]
    for i in range(hairs):
        u=rng.random();t=.01+.98*rng.random()
        pos,col=fn(u,t)
        p=Vector(pos)
        a=Vector(fn(u+.0002,t)[0])-p
        b=Vector(fn(u,t+.0002)[0])-p
        norm=a.cross(b).normalized()
        if flip:norm.negate()
        flow=Vector((p.x*.55,p.y*.35,-1.0))
        if name=='Mask' and p.z>2.06:flow=Vector((p.x*2,.1,p.z-2.06))
        flow=(flow-norm*norm.dot(flow)).normalized()
        side=norm.cross(flow)
        length=rng.uniform(.014,.041)
        if p.y<-.87 and p.z>1.61:length*=.55
        start=p-norm*.001
        end=start+length*(norm*rng.uniform(.35,.84)+flow+side*rng.uniform(-.48,.48))
        w=side*rng.uniform(.0009,.0025)
        k=len(hv)
        hv.extend((start-w,start+w,end))
        hf.append((k,k+1,k+2))
        hc.extend([mix(col,gray,rng.uniform(-.08,.2))]*2+[mix(col,cream,.28)])
    obj(name+' • nap',hv,hf,down,hc)

scene=bpy.context.scene
def smooth(o,level=1):
    m=o.modifiers.new('Silhouette','SUBSURF');m.levels=m.render_levels=level
def blob(name,loc,r,mat,angle=0):
    ell(name,loc,r,mat)
    o=bpy.context.object;o.rotation_euler.x=angle
    return o
def merge(parts,name,voxel):
    bpy.ops.object.select_all(action='DESELECT')
    for o in parts:o.select_set(True)
    bpy.context.view_layer.objects.active=parts[0]
    bpy.ops.object.join()
    o=bpy.context.object;o.name=name
    bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
    o.data.remesh_voxel_size=voxel
    bpy.ops.object.voxel_remesh()
    m=o.modifiers.new('Sculpt blend','SMOOTH');m.factor=.81;m.iterations=22
    bpy.ops.object.modifier_apply(modifier=m.name)
    bpy.ops.object.shade_smooth()
    return o
milk=material('Warm ivory',(.86,.797,.69),coat=True)
red=material('Poppy red cotton',(.62,.034,.021),coat=True)
hem=material('Scarlet piping',(.82,.073,.032))
thread=material('Vanilla thread',(1,.67,.31))
leather=material('Chestnut leather',(.25,.082,.023))
honey=material('Honey leather',(.71,.294,.063))
brass=material('Antique brass',(.95,.52,.08),.29)
brass.node_tree.nodes.get('Principled BSDF').inputs['Metallic'].default_value=.65
parts=[blob('Belly',(0,0,.785),(.536,.454,.604),milk),blob('Chest',(0,0,1.18),(.465,.405,.449),milk)]
for s in [-1,1]:
    parts.extend([blob('Thigh',(.235*s,.08*s,.42),(.237,.24,.316),milk,.33*s),blob('Boot',(.244*s,.16*s-.062,.172+.032*(s+1)),(.211,.258,.175),milk,-.16*s)])
    for i in [-1,0,1]:
        parts.append(blob('Toe',(.244*s+.094*i,.16*s-.239,.143+.032*(s+1)),(.097,.111,.113),milk))
body=merge(parts,'Walking • body',.015)
for s in [-1,1]:
    arm=merge([blob('Shoulder',(.445*s,-.035,1.145),(.167,.172,.203),milk),blob('Arm',(.538*s,-.092-.122*s,.943),(.161,.178,.319),milk,-s*.54-.175),blob('Paw',(.569*s,-.132-.253*s,.736+.037*s),(.16,.182,.178),milk)],'Swinging paw',.012)
for ob in [body]+[o for o in scene.objects if o.name.startswith('Swinging')]:
    ob.data.materials.clear();ob.data.materials.append(fur)
    ca=ob.data.color_attributes.new(name='Pigment',type='FLOAT_COLOR',domain='POINT')
    for p,c in zip(ob.data.vertices,ca.data):
        x,y,z=p.co
        c.color=(*mix(cream,silver,(.4+y+.15*sin(20*z+y*4))*min(1,z*1.65)),1)
    hv=[];hf=[];hc=[]
    for v in ob.data.vertices:
        if rng.random()>.59:continue
        n=v.normal
        d=Vector((.18*v.co.x,.15*v.co.y,-1))
        side=n.cross(d).normalized()
        w=.0019*side
        start=v.co-.001*n
        tip=start+rng.uniform(.014,.033)*(.54*n+side.cross(n)+rng.uniform(-.35,.35)*side)
        k=len(hv);hv.extend([start-w,start+w,tip]);hf.append((k,k+1,k+2))
        hc.extend([tuple(ca.data[v.index].color[:3])]*3)
    obj(ob.name+' down',hv,hf,down,hc)
def tail(u,t):
    a=tau*u
    c=Vector((1.195*sin(t*1.91),.3+.425*sin(pi*t),.53-.26*sin(t*4.35)+.52*t**3))
    tang=Vector((2.282*cos(t*1.91),.425*pi*cos(pi*t),-1.131*cos(t*4.35)+1.56*t*t)).normalized()
    n=tang.cross(Vector((0,1,0))).normalized()
    r=(.131+.063*t)*sqrt(max(0,1-max(0,(t-.89)/.11)**2))
    return c+r*(cos(a)*n+sin(a)*tang.cross(n)),mix(silver,gray,.9*g(sin(15*t)*1.65)+max(0,(t-.865)*12))
surface('Plume',tail,n=64,h=128,hairs=14000)
def kerchief(u,t):
    a=tau*u;d=cos(a)
    drop=.254*max(0,cos(a+.09))**9
    rad=.435+.045*sin(pi*t)+.075*t+.015*sin(t*12+sin(a*3))
    return (rad*sin(a),-.923*rad*d,1.475-.182*t-drop*t+.03*sin(a*2)),None
def cloth(name,fn,mat,n,h,wrap=False):
    pts=[];quads=[];stride=n if wrap else n+1
    for j in range(h+1):
        for i in range(stride):
            pts.append(fn(i/n,j/h)[0])
            if j<h and i<n:
                k=j*stride+i;l=j*stride+(i+1)%stride
                quads.append((k,k+stride,l+stride,l))
    ob=obj(name,pts,quads,mat)
    m=ob.modifiers.new('Fold','SOLIDIFY');m.thickness=.022
    smooth(ob)
    return ob
cloth('Strawberry scarf',kerchief,red,96,24,True)
line('Rolled scarf edge',[kerchief(i/96,1)[0] for i in range(97)],.014,hem)
for i in range(-12,13):
    line('Saddle stitch',[tuple(Vector(kerchief((i+j)/52,.89)[0])+Vector((0,-.018,0))) for j in (0,.52)],.004,thread)
def strap(u,t):
    x=-.502+t*.926+(u-.5)*.081
    z=.575+t*.664-(u-.5)*.098
    return (x,-.026-.459*sqrt(max(.08,1-(x/.55)**2-((z-.82)/.79)**2)),z),None
cloth('Crossbody strap',strap,leather,6,48)
def backstrap(u,t):
    x=.402-.907*t+(u-.5)*.083
    z=1.345-.734*t-(u-.5)*.096
    y=.03+max(.404*sqrt(max(0,1-(x/.465)**2-((z-1.18)/.449)**2)),.455*sqrt(max(0,1-(x/.537)**2-((z-.785)/.605)**2)))
    return (x,y,z),None
cloth('Satchel back strap',backstrap,leather,6,56)
def strap_end(u,t):
    x,y,z=backstrap(u,1)[0]
    return (x-.06*sin(t*pi),y*(1-t)-.343*t,z+.025*sin(t*pi)),None
cloth('Bag attachment',strap_end,leather,6,24)
def shoulder(u,t):
    a,b,c=strap(u,1)[0];x,y,z=backstrap(u,0)[0]
    return (a+(x-a)*t-.06*sin(t*pi),b+(y-b)*t,c+(z-c)*t+.117*sin(t*pi)),None
cloth('Shoulder strap',shoulder,leather,6,32)
def pouch(name,loc,dim,r,mat):
    bpy.ops.mesh.primitive_cube_add(location=loc)
    o=bpy.context.object;o.name=name;o.dimensions=dim
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    o.data.materials.append(mat)
    m=o.modifiers.new('Rolled corners','BEVEL');m.width=r;m.segments=7
    o.modifiers.new('Soft planes','WEIGHTED_NORMAL')
    o.rotation_euler.z=-.52;o.rotation_euler.y=-.13
pouch('Satchel',(-.424,-.372,.604),(.448,.201,.361),.087,honey)
pouch('Flap',(-.467,-.448,.671),(.453,.114,.205),.053,leather)
blob('Clasp',(-.503,-.509,.605),(.049,.032,.05),brass)
before=set(scene.objects)
def width(z):
    return .918*(1-.091*z+.079*g((z+.38)*3.7))
def relief(x,z):
    return (.102*g((abs(x)-.146)/.198)*g((z-1.896)/.144)
           +.088*g(x/.16)*g((z-2.02)/.197)
           +.057*g(x/.28)*g((z-1.76)/.115)
           +.055*g((abs(x)-.395)/.254)*g((z-2.239)/.074)
           -.042*g((abs(x)-.365)/.208)*g((z-2.084)/.114))
def front(x,z):
    k=(z-2.095)/.715
    return -.296-.74*sqrt(max(0,1-k*k-(x/width(k))**2))-relief(x,z)
def face(u,t):
    a=tau*u;l=(t-.5)*pi
    k=sin(l);x=width(k)*sin(a)*cos(l);y=-cos(a)*cos(l);z=2.095+.715*k
    d=abs(x)
    wiggle=.006*sin(x*57+z*49)+.004*sin(z*103+x*88)
    col=mix(cream,silver,.28+.41*k+.48*y+.2*d)
    if y<0:
        v=d+wiggle
        shadow=.48*g((z-2.005)/.204)*g(x/.131)+.34*g((z-2.118)/.161)*g((d-.34)/.24)
        stripe=(.62*g((v-.047-.08*(z-2.32))/.036)*g((z-2.536)/.24)
                 +.53*g((v-.143-.28*(z-2.4))/.047)*g((z-2.566)/.203)
                 +.43*g((v-.278-.55*(z-2.43))/.048)*g((z-2.574)/.191))
        cheek=.36*g((v-.665)/.153)*(g((z-2.012-.35*(v-.63))/.027)+.72*g((z-1.92-.17*(v-.63))/.024))
        col=mix(col,gray,(shadow+1.33*stripe+.82*cheek)*min(1,-y*6))
    return (x,-.296+.74*y-relief(x,z)*min(1,max(0,-y*4)),z),col
surface('Mask',face,n=256,h=152,hairs=110000)
for s in (-1,1):
    def ear(u,t):
        a=tau*u
        q=1-t
        r=(1-t**1.34)**.69
        x=.544+.226*t+.329*sin(a)*r
        z=2.32+.733*t-.061*sin(a)*r
        well=max(0,cos(a))
        y=-.236+.091*t-.222*cos(a)*r+.149*well**4*sin(pi*t)**.45
        blush=max(0,min(1,(well-.46)*3.3))*g((t-.49)/.428)
        return (s*x,y,z),mix(mix(silver,cream,.59+.3*t),(.66,.316,.256),blush)
    surface('Ear',ear,n=72,h=54,hairs=2000,flip=s<0)
    for i in range(17):
        t=.17+i*.032
        x,y,z=ear(.868,t)[0]
        line('Ear silk',[(x,y,z),(x+.041*s,y-.03,z+.038),(x+s*rng.uniform(.078,.154),y-.021,z+.084)],.0038,white,[.98,.65,.02])
    def lid(t,v):
        x=.368+.181*t
        w=max(0,1-t*t)**.64
        z=2.158+.003*t+w*(-.163+.181*v)+.008*t*t*v
        y=front(x,z)-.014-.066*w*4*v*(1-v)
        return (s*x,y,z)
    def iris(u,v):
        t=u*2-1
        x,y,z=lid(t,v)
        dz=z-2.134
        dx=abs(x)-.356
        r=sqrt((dx/.161)**2+(dz/.157)**2)
        pupil=sqrt((dx/.105)**2+(dz/.129)**2)
        amber=mix((.214,.19,.054),(.085,.095,.032),v+.09*sin(math.atan2(dx,dz)*43))
        col=mix(amber,(.011,.009,.008),max((r-.79)*6,(1.04-pupil)*13,(v-.8)*5))
        return (x,y,z),col
    surface('Iris',iris,eye,96,48,0,False,s<0)
    for v in (0,1):
        pts=[lid(i/12,v) for i in range(-12,13)]
        line('Kohl',pts,.024 if v else .008,ink,[.52+.6*sin(pi*i/24) for i in range(25)])
    for t,v,r in ((-.18*s,.66,.019),(.103*s,.49,.007)):
        x,y,z=lid(t,v)
        ell('Catchlight',(x,y-.004,z),(r,.008,r),shine)
    for j in range(4):
        x=.22+.03*(j%2)
        z=1.91-j*.033
        y=front(x,z)
        line('Whisker',[(s*x,y,z),(s*.423,y-.053,z+.035),(s*.751,y-.025,z+.052-j*.023),(s*(1.17-j*.044),y+.048,z+.10-j*.067)],.0036,white,[1,.84,.62,.01])
    pts=[]
    for x,z in ((0,1.834),(.052,1.807),(.094,1.791),(.15,1.772)):
        pts.append((s*x,front(x,z)-.007,z))
    line('Mouth',pts,.009,ink,[.94,.82,.56,.01])
def nose(u,v):
    t=2*u-1
    x=.083*t*(.18+.82*v)**.7
    z=1.89+.088*v+.012*t*t
    return (x,front(x,z)-.013-.031*(1-t*t)*sin(pi*v),z),mix((.064,.033,.022),(.453,.181,.113),min(1,v*4,(1-v)*6,(1-abs(t))*7))
surface('Nose',nose,down,40,20,0,False)
line('Philtrum',[(0,front(0,z)-.013,z) for z in (1.91,1.865,1.834)],.009,ink)
for s in (-1,1):
    x=.05*s;z=1.943
    ell('Nostril',(x,front(x,z)-.025,z),(.012,.006,.006),ink)



head=bpy.data.objects.new('Head • tilt',None)
scene.collection.objects.link(head)
pivot=Vector((0,-.296,2.095))
for ob in set(scene.objects)-before-{head}:
    ob.parent=head
    ob.location-=pivot
head.location=(0,-.14,2.075)
head.rotation_euler=(-.275,.018,.043)
scene.render.engine='CYCLES'
p=bpy.context.preferences.addons['cycles'].preferences
p.compute_device_type='OPTIX'
for d in p.get_devices_for_type('OPTIX'):d.use=d.type=='OPTIX'
scene.cycles.device='GPU'
scene.cycles.samples=26
scene.cycles.use_denoising=True
scene.cycles.max_bounces=4
scene.render.resolution_x=scene.render.resolution_y=1080
scene.render.resolution_percentage=100
scene.world=bpy.data.worlds.new('Daylight')
scene.world.color=(.37,.41,.48)
scene.view_settings.view_transform='AgX'
scene.view_settings.look='AgX - Medium High Contrast'
bpy.ops.mesh.primitive_plane_add(size=500,location=(0,0,-.002))
bpy.context.object.data.materials.append(material('Buttercream',(.47,.655,.59)))
target=Vector((.04,0,1.49))
def aim(o):
    o.rotation_euler=(target-o.location).to_track_quat('-Z','Y').to_euler()
for loc,power,size,color in [((-3,-4,6),540,3.6,(1,.86,.73)),((4,-3,4),260,4,(.82,.89,1)),((1,3,5),950,2.5,(1,.79,.56))]:
    bpy.ops.object.light_add(type='AREA',location=loc)
    o=bpy.context.object
    o.data.energy=power;o.data.color=color;o.data.shape='DISK';o.data.size=size
    aim(o)
bpy.ops.object.camera_add()
cam=scene.camera=bpy.context.object
cam.data.type='ORTHO'
def shoot(name,a,b):
    a,b=map(math.radians,(a,b))
    cam.location=target+10*Vector((sin(a)*cos(b),-cos(a)*cos(b),sin(b)))
    aim(cam)
    cam.data.ortho_scale=3.75
    scene.render.filepath=str(root/f'design/renders/walk-{name}.png')
    bpy.ops.render.render(write_still=True)
bpy.context.preferences.filepaths.save_version=0
shoot('portrait',-12,15)
bpy.ops.wm.save_as_mainfile(filepath=str(root/'blender/models/Silver-Walk.blend'))
shoot('game',26,40)
shoot('back',-135,18)
shoot('side',-69,13)




