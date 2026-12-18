"""Build the walking cat with linked studio and meadow scenes, in Blender 5.2."""
from pathlib import Path
import math
import random
from math import sin,cos,pi,sqrt,exp
import bpy
import bmesh
import numpy as np
from mathutils import Vector

root=Path(__file__).resolve().parents[2]
if not bpy.app.background or bpy.data.filepath or bpy.data.is_dirty:
    raise RuntimeError('Run in a fresh background session with --factory-startup')
(root/'design/renders').mkdir(exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
rng=random.Random(382)
fr=np.random.default_rng(7978)
tau=2*pi
def material(name, color=None, rough=.73, coat=False):
    mat=bpy.data.materials.new(name)

    if color: mat.diffuse_color=(*color,1)
    else: mat.diffuse_color=(.84,.781,.678,1)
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
down=material('Velvet nose')
eye=material('Olive gold iris',rough=.31)
eye.node_tree.nodes.get('Principled BSDF').inputs['Specular IOR Level'].default_value=.077
ink=material('Sepia',(.032,.019,.018))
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
        mesh.color_attributes.active_color=ca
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
    return ob
def ell(name,p,r,m):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=32,ring_count=16,location=p)
    ob=bpy.context.object
    ob.name=name
    ob.scale=r
    ob.data.materials.append(m)
    for f in ob.data.polygons:f.use_smooth=True
strand=bpy.data.materials.new('Combed silver undercoat')

tree=strand.node_tree
tree.nodes.clear()
tex=tree.nodes.new('ShaderNodeAttribute')
tex.attribute_name='Fiber'
strand_bsdf=tree.nodes.new('ShaderNodeBsdfHairPrincipled')
strand_bsdf.model='CHIANG'
strand_bsdf.inputs['Roughness'].default_value=.58
strand_bsdf.inputs['Radial Roughness'].default_value=.62
strand_bsdf.inputs['IOR'].default_value=1.43
tree.links.new(tex.outputs[0],strand_bsdf.inputs['Color'])
tree.links.new(strand_bsdf.outputs[0],tree.nodes.new('ShaderNodeOutputMaterial').inputs['Surface'])

def normalize(a):
    return a/np.maximum(np.linalg.norm(a,axis=1,keepdims=True),1e-7)

def coat_on(o,count,length):
    # Sample by triangle area so fur stays uniform around the crown and toe tips.
    mesh=o.data
    mesh.calc_loop_triangles()
    tris=np.empty((len(mesh.loop_triangles),3),dtype=np.int32)
    mesh.loop_triangles.foreach_get('vertices',tris.ravel())
    coords=np.empty((len(mesh.vertices),3),dtype=np.float32)
    mesh.vertices.foreach_get('co',coords.ravel())
    ns=np.empty_like(coords)
    mesh.vertices.foreach_get('normal',ns.ravel())
    hues=np.empty((len(coords),4),dtype=np.float32)
    mesh.color_attributes['Pigment'].data.foreach_get('color',hues.ravel())
    p,q,r=coords[tris].transpose(1,0,2)
    area=np.linalg.norm(np.cross(q-p,r-p),axis=1).astype(np.float64)
    sample=tris[fr.choice(len(tris),size=count,p=area/area.sum())]
    u,v=fr.random((2,count,1))
    root=np.sqrt(u)
    w=np.concatenate((1-root,root*(1-v),root*v),axis=1)
    def blend(a):
        return np.einsum('ij,ijk->ik',w,a[sample])
    pos=blend(coords)
    norm=normalize(blend(ns))
    colors=blend(hues)
    x,y,z=pos.T
    scale=fr.uniform(.67,1.32,(count,1))*length
    flow=np.tile((0.,0.,-1.),(count,1))
    if o.name=='Mask':
        flow[:,0]=x*2.5
        flow[:,1]=.27+1.1*np.maximum(0,z-2.2)
        flow[:,2]=(z-2.045)*2.45
        # Sweep sideways over the cheek and turn down gradually at the nape.
        blend_side=(.5+.5*np.tanh((y+.19)*4.4))[:,None]
        flow=flow*(1-blend_side)+np.array((0.,1.1,-.94))*blend_side
        proximity=np.exp(-((abs(x)-.35)/.23)**4-((z-2.088)/.126)**4)
        scale[:,0]*=np.where(y<-.57, .38+.77*np.clip((abs(x)-.23)*2,0,1)-.29*proximity,1)
        scale[:,0]*=1+.23*np.exp(-((z-1.913)/.2)**2)*np.clip((abs(x)-.4)*4,0,1)
    elif o.name.startswith('Ear'):
        flow[:,0]=np.sign(x)*.27
        flow[:,2]=1
    elif o.name=='Plume':
        flow[:,0]=.9-x*.7
        flow[:,1]=.4-z*.62
        flow[:,2]=x*1.3-.68
    else:
        flow[:,0]=x*.36
        flow[:,1]=.4*y
    tangent=normalize(flow-norm*(flow*norm).sum(axis=1,keepdims=True))
    side=np.cross(norm,tangent)
    jitter=fr.normal(0,.148,(count,1))+.125*np.sin(x*33+z*73+y*41)[:,None]
    direction=normalize(tangent+jitter*side)
    loft=fr.uniform(.32,.65,(count,1))
    start=pos-.0011*norm
    mid=pos+scale*(.4*direction+.83*loft*norm)
    end=pos+scale*(direction+loft*norm+fr.normal(0,.047,(count,1))*side)
    fibers=bpy.data.hair_curves.new(o.name+' • fur')
    fibers.add_curves([3]*count)
    fibers.position_data.foreach_set('vector',np.stack([start,mid,end],axis=1).astype('f').ravel())
    radius=fr.uniform(.00078,.00136,(count,1))
    fibers.attributes.new('radius','FLOAT','POINT').data.foreach_set('value',(radius*[1,.61,.045]).astype('f').ravel())
    colors[:,:3]=np.clip(colors[:,:3]*fr.uniform(.83,1.12,(count,1)),.015,.97)
    fibers.attributes.new('Fiber','FLOAT_COLOR','CURVE').data.foreach_set('color',colors.astype('f').ravel())
    fibers.materials.append(strand)
    groom=bpy.data.objects.new(fibers.name,fibers)
    bpy.context.collection.objects.link(groom)
    groom.parent=o
    groom.hide_select=True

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
    if closed:
        # Weld the collapsed rings at the tips before interpolating hair normals.
        bm=bmesh.new()
        bm.from_mesh(ob.data)
        bmesh.ops.remove_doubles(bm,verts=bm.verts[:],dist=.000005)
        bm.to_mesh(ob.data)
        bm.free()
        ob.data.update()
    if hairs:
        coat_on(ob,hairs,{'Mask':.039,'Plume':.044}.get(name,.024))
    return ob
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
red=material('Poppy red cotton',(.57,.039,.023),coat=True)
hem=material('Scarlet piping',(.787,.071,.046))
thread=material('Vanilla thread',(1,.67,.31))
leather=material('Chestnut leather',(.292,.114,.035))
honey=material('Honey leather',(.345,.122,.033))
brass=material('Antique brass',(.95,.52,.08),.29)
brass.node_tree.nodes.get('Principled BSDF').inputs['Metallic'].default_value=.65
parts=[blob('Belly',(0,0,.785),(.539,.451,.55),milk),blob('Chest',(0,0,1.18),(.465,.405,.449),milk)]
for s in [-1,1]:
    parts.extend([blob('Thigh',(.254*s,.078*s,.415),(.225,.235,.337),milk,.33*s),blob('Boot',(.26*s,.119*s-.094,.173+.021*(s+1)),(.194,.23,.165),milk,-.16*s)])
    for i in [-1,0,1]:
        parts.append(blob('Toe',(.26*s+.112*i,.119*s-.268+.018*abs(i),.125+.016*(s+1)+.002*abs(i)),(.09,.105,.107),milk))
body=merge(parts,'Walking • body',.011)
for s in [-1,1]:
    def foreleg(u,t):
        a=tau*u
        x=s*(.421+.144*sin(t*1.825)+.018*t)
        y=-.045-(.354 if s>0 else -.065)*t-.023*sin(t*pi)
        z=1.296-(.673 if s>0 else .601)*t
        r=.159*min(1,sqrt(max(0,1-max(0,1-t/.30)**2)),sqrt(max(0,1-max(0,(t-.751)/.249)**2)))
        r*=1-.025*sin(t*pi*1.34)+.066*g((t-.784)/.169)
        # Cross-sections lean with the swing of the arm.
        return ((x+sin(a)*r, y-cos(a)*r, z+cos(a)*r*(.51 if s>0 else -.24)),mix(cream,silver,.033+.25*t+.24*cos(a+pi)-.52*t**3))
    surface('Swinging paw',foreleg,n=72,h=68,hairs=22000,flip=True)
for ob in [body]:
    ob.data.materials.clear();ob.data.materials.append(fur)
    ca=ob.data.color_attributes.new(name='Pigment',type='FLOAT_COLOR',domain='POINT')
    for p,c in zip(ob.data.vertices,ca.data):
        x,y,z=p.co
        c.color=(*mix(cream,silver,(.4+y+.15*sin(20*z+y*4))*min(1,z*1.65)),1)
    coat_on(ob,73000,.032)
def tail(u,t):
    a=tau*u
    c=Vector((1.145*sin(t*1.91),.3+.356*sin(pi*t),.55-.247*sin(t*4.35)+.373*t**3))
    tang=Vector((2.187*cos(t*1.91),.356*pi*cos(pi*t),-1.07445*cos(t*4.35)+1.119*t*t)).normalized()
    n=tang.cross(Vector((0,1,0))).normalized()
    r=(.124+.048*t)*sqrt(max(0,1-max(0,(t-.9)/.1)**2))
    return c+r*(cos(a)*n+sin(a)*tang.cross(n)),mix(silver,gray,.9*g(sin(15*t)*1.65)+max(0,(t-.865)*12))
surface('Plume',tail,n=64,h=128,hairs=30000)
def kerchief(u,t):
    a=tau*u;d=cos(a)
    drop=.237*max(0,cos(a-.015))**7
    rad=.435+.045*sin(pi*t)+.075*t+.019*sin(t*11+1.7*sin(a*2)+.48)+.017*g((t-.49)/.18)*cos(2*a+.45)
    return (rad*sin(a),-.923*rad*d,1.461-.173*t-drop*t+.023*sin(a*2)+.008*sin(t*pi)*cos(6*a)),None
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
# A tied bandana remains legible when viewed from behind.
knot=blob('Back knot',(.055,.461,1.321),(.118,.081,.089),red)
knot.rotation_euler.y=.39
for s in (-1,1):
    def corner(u,t):
        a=2*u-1
        w=.073*max(.0004,sin(.27+2.87*t))**.72
        return (.055+s*(.031+.237*t)+a*w*.64,.491+.041*sin(t*pi)+.052*t-.018*a*a+.011*cos(4*a+3*t),1.335-.171*t+.035*t*s+.057*sin(t*pi)+a*w*s),None
    cloth('Bandana tie',corner,red,12,32)
def strap(u,t):
    x=-.502+t*.916+(u-.5)*.072
    z=.578+t*.709-(u-.5)*.086
    return (x,-.019-.472*sqrt(max(.08,1-(x/.54)**2-((z-.815)/.714)**2)),z),None
cloth('Crossbody strap',strap,leather,6,48)
edge=material('Oiled edge',(.138,.049,.017))
saddle=material('Wheat thread',(.736,.443,.155))
for u in (.035,.965):
    line('Burnished edges',[tuple(Vector(strap(u,i/40)[0])+Vector((0,-.021,0))) for i in range(41)],.006,edge)
for i in range(5,20):
    line('Strap stitch',[tuple(Vector(strap(.79,(i+j)/23)[0])+Vector((0,-.025,0))) for j in (0,.44)],.0022,saddle)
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
bag=bpy.data.objects.new('Field bag',None)
scene.collection.objects.link(bag)
bag.location=(-.424,-.388,.593)
bag.rotation_euler=(.049,-.11,-.498)
def pouch(name,loc,dim,r,mat):
    bpy.ops.mesh.primitive_cube_add(location=loc)
    o=bpy.context.object;o.name=name;o.dimensions=dim
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    o.data.materials.append(mat)
    m=o.modifiers.new('Rolled corners','BEVEL');m.width=r;m.segments=7
    o.modifiers.new('Soft planes','WEIGHTED_NORMAL')
    o.parent=bag
pouch('Satchel',(0,0,0),(.473,.219,.361),.089,honey)
pouch('Bag gusset',(0,-.014,.024),(.479,.155,.313),.069,leather)
def flap(u,t):
    k=2*u-1
    x=.242*k*(1-.061*t**3)
    y=.016-.161*sin(t*pi*.5)**.277+.019*k**4
    z=.211-.231*t-.014*t*t+.038*k*k*t+.047*k**10*t**4-.008*k**4
    return (x,y,z),None
top=material('Saddle tan',(.471,.201,.058),coat=True)
cloth('Envelope flap',flap,top,60,40).parent=bag
def stitch_on_bag(n,pts,width,m):
    line(n,pts,width,m).parent=bag
stitch_on_bag('Flap edge',[flap(i/40,1)[0] for i in range(41)],.008,edge)
for i in range(15):
    stitch_on_bag('Bag stitch',[Vector(flap((i+u)/15,.893)[0])+Vector((0,-.013,0)) for u in (.17,.69)],.0029,thread)
pouch('Tab',(0,-.144,-.022),(.074,.027,.123),.012,leather)
blob('Clasp',(0,-.173,-.019),(.056,.024,.056),brass).parent=bag
for i,(x,z) in enumerate([(-.021,.01),(0,.02),(.021,.01),(0,-.013)]):
    k=.016 if i==3 else .008
    blob('Paw engraving',(x,-.196,-.019+z),(k,.002,k*.91),edge).parent=bag
before=set(scene.objects)
def width(k):
    # Multiply the latitude radius by a broad taper. Preserve fullness under the jaw.
    return .94*(1-.132*k+.055*k*k-.029*k**3)
def relief(x,z):
    d=abs(x)
    return (.081*g((d-.139)/.174)*g((z-1.918)/.149)
           +.078*g(x/.159)*g((z-2.004)/.197)
           +.064*g(x/.256)*g((z-1.775)/.145)
           +.059*g((d-.505)/.327)*g((z-1.942)/.219)
           +.036*g((d-.354)/.255)*g((z-2.212)/.079)
           -.039*g((d-.35)/.213)*g((z-2.101)/.118))
def front(x,z):
    k=(z-2.095)/.687
    return -.296-.754*sqrt(max(0,1-k*k-(x/width(k))**2))-relief(x,z)
def face(u,t):
    a=tau*u;l=(t-.5)*pi
    k=sin(l);x=width(k)*sin(a)*cos(l);y=-cos(a)*cos(l);z=2.095+.687*k
    d=abs(x)
    wiggle=.003*sin(x*57+z*49)+.002*sin(z*103+x*88)
    col=mix(cream,silver,.25+.39*k+.57*y+.142*d)
    if y<.54:
        v=d+wiggle
        shadow=.41*g((z-2.017)/.166)*g(x/.132)+.33*g((z-2.118)/.17)*g((d-.345)/.215)
        # Three softly feathered tabby markings follow the crown.
        stripe=(1.17*exp(-(v/(.066+.057*(z-2.34)))**4)*g((z-2.635)/.366)
               +1.09*exp(-((v-.16-.15*(z-2.4))/.059)**4)*g((z-2.632)/.323)
               +.23*g((v-.294-.43*(z-2.43))/.043)*g((z-2.57)/.124))
        cheek=.25*g((v-.734)/.12)*(g((z-2.03-.39*(v-.63))/.028)+.72*g((z-1.941-.176*(v-.63))/.026))
        col=mix(col,gray,(shadow+stripe+cheek)*g(max(0,y+.025)/.265))
        col=mix(col,(1,.56,.438),.155*g((v-.583)/.182)*g((z-1.978)/.124))
    return (x,-.296+.754*y-relief(x,z)*min(1,max(0,-y*1.86))**2*(3-2*min(1,max(0,-y*1.86))),z),col
surface('Mask',face,n=320,h=170,hairs=172000)
for s in (-1,1):
    def ear(u,t):
        a=tau*u
        r=(1-t**1.06)**.553
        x=.541+.172*t+.321*sin(a)*r
        z=2.297+.699*t-.047*sin(a)*r
        well=max(0,cos(a))
        y=-.317+.048*t-.262*cos(a)*r+.142*well**4*sin(pi*t)**.45
        blush=max(0,min(1,(well-.59)*4.8))*g((t-.528)/.416)
        return (s*x,y,z),mix(mix(silver,cream,.59+.3*t),(.873,.263,.105),blush)
    surface('Ear',ear,n=72,h=54,hairs=8900,flip=s<0)
    for i in range(17):
        t=.17+i*.032
        x,y,z=ear(.868,t)[0]
        line('Ear silk',[(x,y,z),(x+.041*s,y-.03,z+.038),(x+s*rng.uniform(.078,.154),y-.021,z+.084)],.0038,white,[.98,.65,.02])
    def lid(t,v):
        x=.351+.171*t
        w=max(0,1-t*t)**.64
        z=2.162+.003*t+w*(-.165+.174*v)+.002*t*t*v
        y=front(x,z)-.011-.039*w*4*v*(1-v)
        return (s*x,y,z)
    def iris(u,v):
        t=u*2-1
        x,y,z=lid(t,v)
        dz=z-2.118
        dx=abs(x)-.345
        r=sqrt((dx/.19)**2+(dz/.157)**2)
        pupil=sqrt((dx/.087)**2+(dz/.118)**2)
        amber=mix((.223,.212,.056),(.088,.1,.023),v+.055*sin(math.atan2(dx,dz)*43)+.18*r)
        col=mix(amber,(.018,.014,.01),max((r-.785)*6,(1.04-pupil)*9,(v-.77)*3.5))
        return (x,y,z),col
    surface('Iris',iris,eye,96,48,0,False,s<0)
    for v in (0,1):
        pts=[lid(i/12,v) for i in range(-12,13)]
        line('Kohl',pts,.015 if v else .006,ink,[.52+.6*sin(pi*i/24) for i in range(25)])
    for t,v,r in ((-.18*s,.73,.011),(.103*s,.49,.003)):
        x,y,z=lid(t,v)
        ell('Catchlight',(x,y-.004,z),(r,.008,r),shine)
    for j in range(2):
        x=.5-.018*j
        z=1.947-j*.078
        y=front(x,z)
        line('Whisker',[(s*x,y-.007,z),(s*.588,y-.02,z+.007-j*.012),(s*.71,y+.046,z+.014-j*.036),(s*(.834-j*.048),y+.123,z+.008-j*.059)  ],.0068,ink,[.57,1,.68,.018])
    pts=[]
    for x,z in ((0,1.841),(.042,1.806),(.08,1.786),(.123,1.765)):
        pts.append((s*x,front(x,z)-.007,z))
    line('Mouth',pts,.0125,ink,[.94,.86,.61,.06])
def nose(u,v):
    t=2*u-1
    x=.081*t*(.12+.89*sin(1.78*v)**.91)**.78
    z=1.895+.082*v-.011*t*t+.004*g(t*3)
    return (x,front(x,z)-.013-.031*(1-t*t)*sin(pi*v),z),mix((.026,.013,.011),(.135,.065,.035),min(1,v*4,(1-v)*6,(1-abs(t))*7))
surface('Nose',nose,down,40,20,0,False)
line('Philtrum',[(0,front(0,z)-.013,z) for z in (1.91,1.865,1.841)],.011,ink)
for s in (-1,1):
    x=.05*s;z=1.943
    ell('Nostril',(x,front(x,z)-.025,z),(.012,.006,.006),ink)



head=bpy.data.objects.new('Head • tilt',None)
scene.collection.objects.link(head)
pivot=Vector((0,-.296,2.095))
for ob in set(scene.objects)-before-{head}:
    if ob.parent is None:
        ob.parent=head
        ob.location-=pivot
head.location=(0,-.117,2.091)
head.rotation_euler=(-.278,.012,.027)
def group(label, parent):
    c=bpy.data.collections.new(label)
    parent.children.link(c)
    return c

def place(o,coll):
    for c in list(o.users_collection):
        c.objects.unlink(o)
    coll.objects.link(o)

scene.name='01 • Studio'
character=group('Silver',scene.collection)
face_group=group('Face and ears',character)
body_group=group('Paws, body and tail',character)
accessories=group('Neckerchief and bag',character)
groom_group=group('Groom',character)
origin=bpy.data.objects.new('Silver • position',None)
origin.empty_display_size=.24
head.empty_display_size=.16
bag.empty_display_size=.08
character.objects.link(origin)
for o in list(scene.collection.objects):
    if o.type=='CURVES':
        collection=groom_group
    elif o==head or o.parent==head:
        collection=face_group
    elif o.name.startswith(('Walking','Swinging','Plume')):
        collection=body_group
    else:
        collection=accessories
    if not o.parent:
        o.parent=origin
    place(o,collection)
scene.render.engine='CYCLES'
p=bpy.context.preferences.addons['cycles'].preferences
if any(d.type=='OPTIX' for d in p.get_devices_for_type('OPTIX')):
    p.compute_device_type='OPTIX'
    for d in p.get_devices_for_type('OPTIX'):
        d.use=d.type=='OPTIX'
    scene.cycles.device='GPU'
scene.cycles.samples=40
scene.cycles.use_denoising=True
scene.cycles.max_bounces=4
scene.render.resolution_x=scene.render.resolution_y=1400
scene.render.resolution_percentage=100
scene.world=bpy.data.worlds.new('Dome • reflected daylight')

sky=scene.world.node_tree.nodes.get('Background')
sky.inputs[0].default_value=(.58,.697,.94,1)
sky.inputs[1].default_value=.39
scene.view_settings.view_transform='AgX'
scene.view_settings.look='AgX - Medium High Contrast'
bpy.ops.mesh.primitive_plane_add(size=500,location=(0,0,.014))
floor=bpy.context.object
floor.name='Studio sweep'
floor.data.materials.append(material('Lichen',(.467,.59,.495)))
target=Vector((.04,0,1.49))
def aim(o):
    o.rotation_euler=(target-o.location).to_track_quat('-Z','Y').to_euler()
for loc,power,size,color in [((3,-3,5),425,3.35,(1,.872,.74)),((-3,-4,3),145,5,(.92,.95,1)),((-3,2,4.25),604,1.8,(1,.785,.56))]:
    bpy.ops.object.light_add(type='AREA',location=loc)
    o=bpy.context.object
    o.data.energy=power;o.data.color=color;o.data.shape='DISK';o.data.size=size
    aim(o)
bpy.ops.object.camera_add()
cam=scene.camera=bpy.context.object
cam.data.type='ORTHO'
def point_camera(obj,azimuth,elevation,distance):
    a,b=map(math.radians,(azimuth,elevation))
    obj.location=target+distance*Vector((sin(a)*cos(b),-cos(a)*cos(b),sin(b)))
    aim(obj)
cam.name='Studio portrait'
cam.data.ortho_scale=3.75
point_camera(cam,-12,15,10)
studio=scene
studio_setting=group('Softbox and sweep',studio.collection)
for o in list(studio.collection.objects):
    place(o,studio_setting)
studio.render.filepath='//../../design/renders/silver-portrait.png'

scene=bpy.data.scenes.new('02 • Strawberry Lane')
scene.collection.children.link(character)
scene.render.engine='CYCLES'
scene.cycles.device=studio.cycles.device
scene.cycles.samples=48
scene.cycles.use_denoising=True
scene.cycles.max_bounces=4
scene.view_settings.view_transform='AgX'
scene.view_settings.look=studio.view_settings.look
scene.world=studio.world
bpy.context.window.scene=scene
for o in studio_setting.objects:
    if o.type=='LIGHT':
        soft=o.copy()
        soft.data=o.data.copy()
        soft.data.energy*=.565
        scene.collection.objects.link(soft)
cam=scene.camera=bpy.data.objects.new('Orchard camera',bpy.data.cameras.new('58 mm'))
scene.collection.objects.link(cam)
bpy.ops.object.light_add(type='SUN',location=(4,-1,6))
sun=bpy.context.object
sun.name='Orchard sunshine'
sun.data.energy=5.38
sun.data.angle=.108
sun.data.color=(1,.899,.713)
sun.rotation_euler=Vector((-1.07,-.42,-1.784)).to_track_quat('-Z','Y').to_euler()
# Reuse one smooth mesh per material for the meadow details.
garden_meshes={}
def garden_form(name,loc,scale,mat):
    if mat not in garden_meshes:
        mesh=bpy.data.meshes.new(name)
        bm=bmesh.new()
        bmesh.ops.create_uvsphere(bm,u_segments=24,v_segments=14,radius=1)
        bm.to_mesh(mesh)
        bm.free()
        mesh.polygons.foreach_set('use_smooth',[True]*len(mesh.polygons))
        mesh.materials.append(mat)
        garden_meshes[mat]=mesh
    ob=bpy.data.objects.new(name,garden_meshes[mat])
    bpy.context.collection.objects.link(ob)
    ob.location=loc
    ob.scale=scale
    return ob
def trail(y):
    return .54*sin(.982*y+.053)-.092*y
def bound(y):
    return 1.348+.095*cos(3.275*y+.6)+.065*cos(5*y-.8)
def falloff(x,y):
    return abs(x-trail(y))-bound(y)+.041*sin(8*x+7*y)+.017*cos(14*y-6*x)
def elev(x,y):
    return .014+.063*(.5+.5*math.tanh(7*falloff(x,y)))+.024*sin(x*3.95+y*.51)*sin(y*2.6)*min(1,abs(x))
def acre(u,v):
    x=20*u-10
    y=20*v-5
    h=elev(x,y)
    dist=falloff(x,y)
    green=mix((.108,.316,.045),(.392,.661,.126),.51+.2*sin(3*x+y*2)+.15*cos(y*1.425-x)+.057*sin(y*25-x*14))
    sand=mix((.802,.487,.119),(.986,.668,.25),.57+.215*cos(x*4.3+y*2)+.07*sin(22*y+3*x))
    return (x,y,h),mix(sand,green,.5+dist*9)
earth=material('Garden path',rough=.92)
surface('Strawberry lane',acre,earth,380,380,closed=False)
grass=material('Orchard green')
leaf=material('Fruit leaves',(.129,.381,.062))
def foliage():
    points=[];hues=[];polys=[]
    def blade(center,a,r,h,width,color,roll):
        direction=Vector((cos(a),sin(a),0))
        right=Vector((-sin(a),cos(a),0))
        up=Vector((0,0,1))
        k=len(points)
        for j in range(4):
            t=j/3
            axis=center+direction*r*(.4*t+.6*t*t)+up*h*(1.42*t-.42*t*t)
            w=width*max(.008,1-t**1.55)**.57
            for side in (-1,0,1):
                points.append(axis+right*w*side+up*w*(roll*side-.37*abs(side)))
                hues.append(mix(color,(.662,.874,.179),.17*t+.065*(1-abs(side))))
            if j:
                for a in (0,1):
                    i=k+3*(j-1)+a
                    polys.append((i,i+3,i+4,i+1))
    for i in range(4200):
        x=rng.uniform(-4.8,4.2);y=rng.uniform(-3.25,6.2)
        d=falloff(x,y)
        if d<-.11 or d>1 and rng.random()<.63:continue
        loc=Vector((x,y,elev(x,y)-.015))
        col=mix((.114,.303,.019),(.471,.68,.071),rng.random()**1.35)
        r=rng.uniform(.033,.13)
        for j in range(rng.randint(3,7)):
            blade(loc,rng.random()*tau,r*rng.uniform(.28,1.1),r*rng.uniform(.41,1.24),r*.154,col,rng.uniform(-.34,.34))
    obj('Blades of grass',points,polys,grass,hues)
foliage()
bushes=[material('Lime',(.203,.434,.059)),material('Orchard',(.044,.195,.037)),material('Apple',(.098,.313,.053))]
for x,y,r in [(-2.056,-.63,.635),(-2.64,2.1,.92),(2.675,1.83,.666),(2.9,3.4,.78),(2.298,5.436,.588),(-3.21,5.23,.735),(1.33,8.22,.852),(-3.86,6.96,1.51)]:
    for j in range(31):
        a=rng.random()*tau
        b=rng.random()*1.63
        rad=r*rng.uniform(.315,.558)
        garden_form('Rounded leaf cluster',(x+r*cos(a)*sin(b),y+r*sin(a)*sin(b),.045+r*cos(b)),(rad,rad,rad*.957),rng.choice(bushes))
# Layered foliage keeps the silhouette clear against the far side of the trail.
pink=[material('Cherry petal',(1,.35,.331)),material('Sweet pea',(.957,.244,.284)),material('Sorbet',(1,.54,.478))]
for x,y,z,r,palette in [
    (-4,10.78,.5,2.59,bushes),(-.074,13.31,.4,3.12,bushes),(4.75,11.89,.28,2.64,bushes),
    (-3.31,4.71,2.99,1.437,pink),(3.483,5.97,3.71,1.318,bushes),(-3.88,5.2,.32,1.17,bushes),
    (3.956,3.88,.55,1.09,bushes),(5.5,6,2.9,1.523,pink)
]:
    for j in range(62):
        a=rng.random()*tau
        b=rng.random()*pi
        rad=r*rng.uniform(.259,.55)
        garden_form('Canopy',(x+r*cos(a)*sin(b),y+r*sin(a)*sin(b),z+r*cos(b)),(rad,rad,rad*1.057),rng.choice(palette))
bark=material('Cinnamon bark',(.253,.093,.042))
for side in (-1,1):
    x=3.48*side
    line('Trunk',[(x,5.29,0),(x+.178,5.29,1.31),(x,5.34,3.35)],.314,bark,[1,.72,.46])
    line('Trunk',[(x+.178,5.29,1.33),(x-.53*side,5.32,1.95),(x-.76*side,5.46,3.069)],.224,bark,[.91,.621,.341])
oak=material('Oiled pine',(.502,.235,.079))
pale=material('Fawn',(.668,.34,.142))
def beam(name,p1,p2,w,h,mat):
    start=Vector(p1);end=Vector(p2)
    length=(end-start).length
    mesh=bpy.data.meshes.new(name)
    bm=bmesh.new()
    bmesh.ops.create_cube(bm,size=1)
    bmesh.ops.scale(bm,vec=(w,h,length),verts=bm.verts[:])
    bmesh.ops.bevel(bm,geom=bm.edges[:],offset=.036,segments=3,affect='EDGES')
    bm.to_mesh(mesh)
    bm.free()
    o=bpy.data.objects.new(name,mesh)
    bpy.context.collection.objects.link(o)
    o.location=(start+end)/2
    o.rotation_euler=(end-start).to_track_quat('Z','Y').to_euler()
    mesh.materials.append(mat)
for s in (-1,1):
    prev=None
    for j in range(7):
        x=(1.168+.864*j)*s-.484
        y=5.93-.327*j-.804*(s>0)
        base=Vector((x,y,0))
        beam('Fence upright',base,base+Vector((0,0,1.01+.045*cos(4*j))),.223,.223,pale)
        if prev is not None:
            for z in (.826,.386):
                delta=Vector((0,0,z))
                beam('Rail',prev+delta,base+delta,.144,.122,oak)
        prev=base
sunlit=material('Pollen',(1,.432,.015))
porcelain=material('Cream petal',(.991,.912,.806))
blossom=material('Blush petal',(1,.464,.431))
stalk=material('Stem',(.128,.35,.021))
def daisy(x,y,h,size,mat):
    origin=Vector((x,y,elev(x,y)))
    center=origin+Vector((.045,-.04,h))
    line('Stem',(origin,origin+Vector((0,-.025,.6*h)),center),size*.074,stalk)
    n=Vector((rng.uniform(-.54,.54),rng.uniform(-.98,-.12),rng.uniform(.27,1.1))).normalized()
    axis=n.to_track_quat('Z','Y')
    for j in range(6):
        a=tau*j/6
        l=axis@Vector((cos(a),sin(a),.168))
        petal=garden_form('Petal',center+size*.573*l,(size*.334,size*.19,size*.514),mat)
        petal.rotation_euler=l.to_track_quat('Z','Y').to_euler()
    garden_form('Pollen',center+n*size*.11,(size*.37,)*3,sunlit)
for x,y,h,size in [(-1.23,-.525,.237,.122),(-1.55,-.07,.329,.112),(-1.519,.314,.186,.105),(1.32,-.544,.235,.112),(1.52,-.82,.275,.14),(1.2,-1.146,.185,.083),(1.953,.335,.294,.114),(-1.174,1.31,.324,.139),(-1.431,1.81,.195,.092),(-.984,1.51,.189,.075)]:
    daisy(x,y,h,size,porcelain)
for j in range(60):
    y=rng.uniform(1.9,7.1)
    x=trail(y)+rng.choice((-1,1))*(bound(y)+rng.uniform(.17,1.32))
    daisy(x,y,rng.uniform(.18,.45),rng.uniform(.077,.156),rng.choice([porcelain,porcelain,blossom]))
scarlet=material('Wild strawberry',(.844,.038,.019),rough=.37)
pip=material('Pip',(.968,.587,.119))
def berry(center,r):
    x,y,z=center
    def fruit(u,t):
        a=u*tau
        b=pi*(t-.5)
        ring=(.802+.25*sin(b))*cos(b)
        return ((x+r*ring*cos(a),y+r*ring*sin(a),z+r*sin(b)),cream)
    surface('Wild strawberry',fruit,scarlet,n=32,h=20)
    for j in range(5):
        for k in range(8):
            a=(k+.5*(j%2))/8*tau
            p=fruit(a/tau,.202+j*.141)[0]
            garden_form('Pip',p,(r*.038,r*.038,r*.066),pip)
    for k in range(6):
        a=k*tau/6
        tip=Vector((cos(a),sin(a),-.39))
        calyx=garden_form('Calyx',Vector(center)+r*(Vector((0,0,1))+.347*tip),(.188*r,.109*r,.462*r),leaf)
        calyx.rotation_euler=tip.to_track_quat('Z','Y').to_euler()
def sprig(x,y,z,r):
    for k in range(3):
        a=k*2.18
        top=Vector((cos(a),sin(a),rng.uniform(.32,1)))
        l=garden_form('Fresh leaves',Vector((x,y,z))+r*top*.39,(r*.43,r*.145,r*.585),rng.choice(bushes))
        l.rotation_euler=top.to_track_quat('Z','Y').to_euler()
berries=[(-1.305,-.841,.583,.151),(-1.564,-1.138,.69,.189),(-1.506,-1.309,.294,.141),(1.926,1.241,.62,.165),(2.188,1.024,.768,.133),(-1.765,1.465,.685,.154),(-1.553,1.938,.472,.128),(2.086,4.887,.751,.19)]
for x,y,z,r in berries:
    berry((x,y,z),r)
    sprig(x-.015,y+.075,z+r*.89,r*1.36)
    toward=1 if x>0 else -1
    line('Vine',[(x,y,z+r*.78),(x+toward*.06,y+.049,z+r+.125),(x+toward*.31,y+.282,z+r+.167),(x+toward*.573,y+.41,z-.244)],.015,stalk)
    garden_form('Berry bower',(x+toward*.215,y+.269,z-.066),(.324,.265,.273),bushes[2])
    sprig(x+toward*.284,y+.15,z+.188,r*2.25)
for x,y in [(-.968,-1.314),(-1.21,-.323),(-1.479,.268),(1.566,.591),(1.494,-.51),(-1.372,1.314),(1.279,-1.404),(-1.526,1.656)]:
    sprig(x,y,elev(x,y),.194)
pebble=[material('Sunstone',(.925,.71,.412)),material('Ochre',(.653,.392,.141)),material('Chalk',(.98,.816,.551))]
for i in range(245):
    y=rng.uniform(-2.3,5.21)
    x=trail(y)+rng.uniform(-1.29,1.29)
    if abs(x)<.666 and abs(y)<.515:continue
    r=.008+.043*rng.random()**3
    peb=garden_form('Flint',(x,y,elev(x,y)),(r,r*.672,r*.189),rng.choice(pebble))
    peb.rotation_euler.z=tau*rng.random()
cam.data.type='PERSP'
cam.data.lens=58
cam.data.dof.use_dof=True
cam.data.dof.aperture_fstop=.625
cam.data.dof.aperture_blades=8
cam.data.sensor_width=36

point_camera(cam,-3,22,7.11)
cam.data.dof.focus_distance=6.495
scene.render.resolution_x=1440
scene.render.resolution_y=1800
scene.render.resolution_percentage=100
scene.render.filepath='//../../design/renders/silver-lane.png'
setting=group('Garden',scene.collection)
lighting=group('Sun and camera',setting)
plants=group('Foliage',setting)
blossoms=group('Flowers and strawberries',setting)
footpath=group('Path and fence',setting)
for o in list(scene.collection.objects):
    if o.type in ('LIGHT','CAMERA'):
        place(o,lighting)
    elif o.name.startswith(('Strawberry lane','Fence','Rail','Flint')):
        place(o,footpath)
    elif o.name.startswith(('Petal','Pollen','Stem','Wild strawberry','Pip','Calyx','Vine')):
        place(o,blossoms)
    else:
        place(o,plants)
orchard=scene
bpy.context.window.scene=studio
for s in (studio,orchard):
    for o in s.objects:
        if o.type=='CURVES':
            o.hide_set(True,view_layer=s.view_layers[0])
bpy.ops.object.select_all(action='DESELECT')
bpy.context.view_layer.objects.active=origin
bpy.context.view_layer.update()
for area in bpy.context.screen.areas:
    if area.type=='VIEW_3D':
        space=area.spaces.active
        space.overlay.show_overlays=False
        space.shading.type='SOLID'
        space.shading.color_type='VERTEX'
        space.shading.show_specular_highlight=False
        space.region_3d.view_distance=4.45
        space.region_3d.view_location=target
        space.region_3d.view_rotation=studio.camera.rotation_euler.to_quaternion()
        space.region_3d.view_perspective='ORTHO'

bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(root/'blender/models/Silver-Meadow.blend'),compress=True)

