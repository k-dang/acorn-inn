"""Render the inn from the project root with Blender -b -P blender/scripts/scenes.py -- <shot> [quality]."""
import bpy,bmesh,math,sys,random
from math import sin,cos,tau,pi,sqrt,radians,atan2
from mathutils import Vector as V, Euler, Quaternion
from pathlib import Path
import numpy as np

ROOT=Path(__file__).resolve().parents[2]
out=ROOT/'.temp/inn'
out.mkdir(parents=True,exist_ok=True)
args=sys.argv[sys.argv.index('--')+1:]
render_id=args[0]
portrait=render_id.endswith('tall')
shot=render_id.removesuffix('tall')
final='final' in args
day=shot=='mail'
rng=random.Random(312)
rr=rng.uniform
choose=rng.choice
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
objects=scene.collection.objects
scene.render.engine='CYCLES'
p=bpy.context.preferences.addons['cycles'].preferences
p.compute_device_type='OPTIX'
for d in p.get_devices_for_type('OPTIX'):d.use=d.type=='OPTIX'
scene.cycles.device='GPU'
scene.cycles.samples=48 if final else 8
scene.cycles.use_denoising=True
scene.cycles.max_bounces=5
scene.cycles.sample_clamp_indirect=5
scene.render.resolution_percentage=100
scene.render.resolution_x=1800 if final else 960
scene.render.resolution_y=1200 if final else 640
scene.view_settings.view_transform='AgX'
scene.view_settings.look='AgX - Medium High Contrast'
scene.world=bpy.data.worlds.new('Sky')
sky=scene.world.node_tree.nodes.get('Background')
def rgb(hex):
    if type(hex)!=str:return hex
    return tuple((int(hex[i:i+2],16)/255)**2.2 for i in (0,2,4))
def ambient(col,value):
    sky.inputs[0].default_value=(*rgb(col),1)
    sky.inputs[1].default_value=value
ambient('aabadf',.39)
mats={}
def mat(col,rough=.67,metal=0,glow=0,grain=0):
    if not isinstance(col,str):return col
    key=(col,rough,metal,glow,grain)
    if key in mats:return mats[key]
    m=bpy.data.materials.new(col)
    m.diffuse_color=(*rgb(col),1)
    nt=m.node_tree
    bs=nt.nodes.get('Principled BSDF')
    bs.inputs['Base Color'].default_value=(*rgb(col),1)
    bs.inputs['Roughness'].default_value=rough
    bs.inputs['Specular IOR Level'].default_value=.31
    bs.inputs['Metallic'].default_value=metal
    if glow:
        bs.inputs['Emission Color'].default_value=(*rgb(col),1)
        bs.inputs['Emission Strength'].default_value=glow
    if grain:
        noise=nt.nodes.new('ShaderNodeTexNoise')
        noise.inputs['Scale'].default_value=grain
        noise.inputs['Detail'].default_value=3
        nt.links.new(nt.nodes.new('ShaderNodeTexCoord').outputs['Object'],noise.inputs['Vector'])
        bump=nt.nodes.new('ShaderNodeBump')
        bump.inputs['Strength'].default_value=.23
        bump.inputs['Distance'].default_value=.012
        nt.links.new(noise.outputs[0],bump.inputs['Height'])
        nt.links.new(bump.outputs[0],bs.inputs['Normal'])
        ramp=nt.nodes.new('ShaderNodeValToRGB')
        for j,fac in enumerate([.59,1.34]):
            ramp.color_ramp.elements[j].color=(*(v*fac for v in rgb(col)),1)
        nt.links.new(noise.outputs[0],ramp.inputs[0])
        nt.links.new(ramp.outputs[0],bs.inputs[0])
    mats[key]=m
    return m
def wood(c):
    m=mat(c,rough=.54,grain=4.33)
    n=m.node_tree
    if not n.nodes.get('Vector Math'):
        noise=n.nodes.get('Noise Texture')
        scale=n.nodes.new('ShaderNodeVectorMath')
        scale.operation='MULTIPLY'
        scale.inputs[1].default_value=(.25,2.6,3.55)
        n.links.new(n.nodes.get('Texture Coordinate').outputs['Object'],scale.inputs[0])
        n.links.new(scale.outputs[0],noise.inputs[0])
    return m
dark=wood('573120')
nut=wood('884526')
oak=wood('a86239')
honey=wood('ce8450')
walnut=wood('693a29')
sand=wood('dda364')
gold=mat('ecc065',.32,.73)
bronze=mat('b56c29',.37,.61)
brass=mat('f6cb67',.26,.54)
lamp=mat('ffba49',.27,0,3)
cream='ffedc4'
red='c44929'
teal='316659'
meshes={}
def place(name,data,loc,rot=None,parent=None):
    o=bpy.data.objects.new(name,data)
    objects.link(o)
    o.parent=parent
    o.location=loc
    if rot is not None:
        if isinstance(rot,Quaternion):o.rotation_euler=rot.to_euler()
        else:o.rotation_euler=rot
    return o
def pivot(loc,rot=None,parent=None):
    return place('Pivot',None,loc,rot,parent)
def form(name,verts,faces,m,smooth=False):
    mesh=bpy.data.meshes.new(name)
    mesh.from_pydata(verts,[],faces)
    mesh.materials.append(mat(m))
    if smooth:mesh.polygons.foreach_set('use_smooth',[True]*len(mesh.polygons))
    mesh.update()
    return mesh
def bmform(name,bm,m,bevel=0,soft=True):
    if bevel>0:bmesh.ops.bevel(bm,geom=bm.edges[:],offset=bevel,segments=4,affect='EDGES',clamp_overlap=True)
    mesh=bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    if soft:
        mesh.polygons.foreach_set('use_smooth',[True]*len(mesh.polygons))
    mesh.materials.append(mat(m))
    return mesh
def box(loc,size,m,b=.035,rot=None,P=None):
    b=min(b,min(size)*.48)
    key=('box',tuple(size),m,b)
    if key not in meshes:
        bm=bmesh.new()
        bmesh.ops.create_cube(bm,size=1)
        bmesh.ops.scale(bm,vec=size,verts=bm.verts[:])
        meshes[key]=bmform('Block',bm,m,b,b>0)
    o=place('Block',meshes[key],loc,rot,P)
    if b:o.modifiers.new('Bevel shading','WEIGHTED_NORMAL')
    return o
def ell(loc,r,m,rot=None,P=None):
    key=('oval',m)
    if key not in meshes:
        bm=bmesh.new()
        bmesh.ops.create_uvsphere(bm,u_segments=28,v_segments=18,radius=1)
        meshes[key]=bmform('Oval',bm,m)
    o=place('Oval',meshes[key],loc,rot,P)
    o.scale=r if hasattr(r,'__len__') else (r,)*3
    return o
def cyl(loc,r,h,m,b=.014,rot=None,P=None,n=40):
    r1,r2=r if type(r)==tuple else (r,r)
    key=('cyl',r1,r2,h,m,b,n)
    if key not in meshes:
        bm=bmesh.new()
        bmesh.ops.create_cone(bm,cap_ends=True,segments=n,radius1=r1,radius2=r2,depth=h)
        if b>0:bmesh.ops.bevel(bm,geom=[e for e in bm.edges if abs(e.verts[1].co.z-e.verts[0].co.z)<.00001],offset=min(h*.46,r1*.44,r2*.44,b),segments=4,affect='EDGES')
        meshes[key]=bmform('Drum',bm,m)
    o=place('Drum',meshes[key],loc,rot,P)
    o.modifiers.new('Bevel shading','WEIGHTED_NORMAL')
    return o
def rod(start,end,r,m,P=None,b=.01,n=24):
    a=V(start);c=V(end)
    return cyl((a+c)/2,r,(c-a).length,m,b,(c-a).to_track_quat('Z','Y'),P,n)
def pipe(pts,r,m,P=None,closed=False):
    d=bpy.data.curves.new('Bend','CURVE')
    d.dimensions='3D';d.bevel_depth=r;d.resolution_u=6;d.bevel_resolution=3
    d.use_fill_caps=True
    sp=d.splines.new('BEZIER');sp.bezier_points.add(len(pts)-1)
    for o,pt in zip(sp.bezier_points,pts):
        o.co=pt
        o.handle_left_type=o.handle_right_type='AUTO'
    sp.use_cyclic_u=closed
    d.materials.append(mat(m))
    return place('Bend',d,(0,0,0),None,P)
def ring(loc,r,w,m,rot=None,P=None):
    count=16
    o=pipe([(r*cos(tau*i/count),r*sin(tau*i/count),0) for i in range(count)],w,m,P,True)
    o.location=loc
    if rot:o.rotation_euler=rot
    return o
def lathe(loc,profile,m,rot=None,P=None,n=48):
    vs=[];fs=[]
    for j,(r,z) in enumerate(profile):
        for i in range(n):
            a=tau*i/n
            vs.append((r*cos(a),r*sin(a),z))
            if j:
                k=(j-1)*n+i;l=(j-1)*n+(i+1)%n
                fs.append((k,l,l+n,k+n))
    return place('Pottery',form('Porcelain',vs,fs,m,True),loc,rot,P)
def extrude(loc,shape,depth,m,b=.02,P=None,rot=None):
    bm=bmesh.new()
    verts=[bm.verts.new((x,-depth*.5,z)) for x,z in shape]
    f=bm.faces.new(verts)
    res=bmesh.ops.extrude_face_region(bm,geom=[f])
    bmesh.ops.translate(bm,verts=[v for v in res['geom'] if isinstance(v,bmesh.types.BMVert)],vec=(0,depth,0))
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces[:])
    o=place('Panel',bmform('Panel',bm,m,b),loc,rot,P)
    o.modifiers.new('Edge','WEIGHTED_NORMAL')
    return o
def arch(loc,r,h,d,m,b=.035,P=None):
    return extrude(loc,[(-r,0),(r,0)]+[(r*cos(i*pi/32),h-r+r*sin(i*pi/32)) for i in range(33)],d,m,b,P)
def light(loc,energy,color='ffb765',size=.4,target=None,P=None):
    lamp=bpy.data.lights.new('Warmth','AREA' if target else 'POINT')
    lamp.energy=energy;lamp.color=rgb(color)
    o=place('Light',lamp,loc,None,P)
    if target:
        lamp.shape='DISK';lamp.size=size
        o.rotation_euler=(V(target)-V(loc)).to_track_quat('-Z','Y').to_euler()
    else:lamp.shadow_soft_size=size
    return o
def camera(loc,aim,lens=52,ortho=0,focus=0,fstop=.8):
    data=bpy.data.cameras.new('Inn')
    o=place('Frame',data,loc)
    o.rotation_euler=(V(aim)-V(loc)).to_track_quat('-Z','Y').to_euler()
    data.lens=lens
    data.sensor_width=36
    data.clip_end=200
    if ortho:data.type='ORTHO';data.ortho_scale=ortho
    if focus:
        data.dof.use_dof=True
        data.dof.focus_distance=focus if focus>1 else (V(loc)-V(aim)).length
        data.dof.aperture_fstop=fstop
        data.dof.aperture_blades=7
    scene.camera=o
def playcam():
    a=math.radians(37)
    camera((0,-14*cos(a),1.25+14*sin(a)),(0,0,1.25),ortho=10.8)
front=(pi/2,0,0)
def write_frame(name):
    if portrait:
        scene.render.resolution_x,scene.render.resolution_y=(1080,2412) if final else (440,983)
        scene.cycles.samples=32 if final else 6
        data=scene.camera.data
        data.sensor_fit='HORIZONTAL'
        data.lens, data.shift_y = {
            'outside':(95,-.201), 'desk':(71,-.193),
            'room':(59,-.144), 'rose':(59,-.144),
            'cocoa':(48,-.133), 'berrycocoa':(48,-.133),
            'mail':(60,-.168)
        }[name]
        data.dof.aperture_fstop*=1.35
    scene.render.filepath=str(out/(render_id+'.png'))
    scene.render.image_settings.file_format='PNG'
    bpy.ops.render.render(write_still=True)

def cat(loc,scale,yaw=0,pip=False,pitch=-.21,desk=False):
    with bpy.data.libraries.load(str(ROOT/'blender/models/Silver-Meadow.blend'),link=False) as (src,dst):
        dst.collections=['Silver']
    cast=dst.collections[0]
    scene.collection.children.link(cast)
    allparts=list(cast.all_objects)
    body=next(o for o in allparts if o.name.startswith('Silver • position'))
    head=next(o for o in allparts if o.name.startswith('Head • tilt'))
    head.rotation_euler=(-.195 if pitch is None else pitch, .06 if pip else .01,0)
    body.location=loc;body.rotation_euler.z=radians(yaw);body.scale=(scale,)*3
    if pip:
        head.scale=(1.063,1.063,1.063)
        for c in cast.children:
            if c.name.startswith('Neckerchief'):
                c.hide_render=True
        for o in allparts:
            if o.name.startswith('Swinging'):o.hide_render=True
            if o.type=='CURVES':
                o.hide_render=True
            if o.name.startswith(('Iris','Kohl','Catchlight')):
                if o.name.startswith('Iris'):
                    for v in o.data.vertices:
                        v.co.z+=.034+.475*(v.co.z-2.06)
                        v.co.y-=.015
                if o.type=='CURVE':
                    for spl in o.data.splines:
                        for v in spl.bezier_points:
                            v.co.z+=.034+.475*(v.co.z-2.06)
                            v.co.y-=.015
                if o.name.startswith('Catchlight'):
                    o.location.z+=.068
                    o.location.y-=.024
                    o.scale*=1.5
            if o.type!='MESH' or not o.name.startswith(('Ear','Walking','Swinging','Mask','Plume')):continue
            m=o.data
            attr=m.color_attributes.get('Pigment')
            if not attr:continue
            a=np.empty((len(m.vertices),4),dtype='f')
            co=np.empty((len(m.vertices),3),dtype='f')
            m.vertices.foreach_get('co',co.ravel())
            attr.data.foreach_get('color',a.ravel())
            x,y,z=co.T
            intensity=a[:,0].copy()
            white=np.array([1,.828,.593])
            gold=np.array([.865,.302,.046])
            russet=np.array([.344,.064,.012])
            if o.name.startswith('Mask'):
                boundary=1.834+.253*np.exp(-(x/.26)**2)+.164*np.exp(-(x/.091)**2)-.225*(y+.81)
                mask=np.clip((boundary-z)*32+.5,0,1)
                tabby=np.clip((.618-intensity)*1.81,0,1)
                ginger=gold+(russet-gold)*tabby[:,None]
                a[:,:3]=ginger+(white-ginger)*mask[:,None]
            elif o.name.startswith('Ear'):
                a[:,:3]=np.where((a[:,1]<.425)[:,None],[1,.337,.169],gold)
            elif o.name.startswith('Plume'):
                a[:,:3]=russet+(gold-russet)*np.clip((intensity-.11)*3.2,0,1)[:,None]
            else:a[:,:3]=white+(gold-white)*np.clip((z-.295)*9,0,1)[:,None]
            attr.data.foreach_set('color',a.ravel())
        yellow=mat('f4ae21',.42,grain=72)
        saffron=mat('d88114',.47)
        # Short hooded raincoat, worn open at the neck.
        lathe((0,0,0),[(.48,.347),(.586,.356),(.605,.386),(.599,.422),(.557,.916),(.527,1.206),(.404,1.389),(.276,1.42)],yellow,P=body)
        ell((0,.165,1.275),(.653,.612,.249),yellow,P=body)
        for s in (-1,1):
            v=V((.583*s,-.25 if s>0 else -.031,.779))
            start=V((.441*s,-.007,1.203))
            rod(start,v,(.203,.17),yellow,body,.062)
            ell(start,.194,yellow,P=body)
            ell(v+(v-start)*.172,(.143,.16,.153),cream,P=body)
            rod(v+.13*(start-v),v,.18,saffron,body,.02)
        pipe([(0,-.594,.38),(0,-.563,.89),(0,-.52,1.33)],.012,saffron,body)
        for i in range(3):
            ell((.039,-.563-i*.018,1.104-.241*i),(.048,.024,.048),dark,P=body)
        ring((0,0,1.294),.5,.095,yellow,P=body)
        for x in (-.108,.108):
            pipe([(x,-.578,1.291),(x*1.33,-.561,1.163),(x*1.06,-.561,1.083)],.013,cream,body)
            ell((x*1.06,-.561,1.075),.025,bronze,P=body)
    if desk:
        for o in allparts:
            if o.name.startswith(('Swinging','Plume')):o.hide_render=True
        for s in (-1,1):
            ell((s*.442,-.544,.982),(.221,.417,.178),'ffefd9',(-.03,0,.23*s),body)
            for i in (-1,0,1):
                ell((s*.454+i*.096,-.887,.962),(.087,.083,.094),'ffefd9',P=body)
    return body

def suitcase(loc,yaw=0,scale=1):
    P=pivot(loc,(0,0,radians(yaw)));P.scale=(scale,)*3
    box((0,0,.327),(.832,.394,.625),mat('ad5429',.46,grain=42),.075,P=P)
    for x in (-.267,.267):
        box((x,0,.327),(.085,.414,.647),dark,.028,P=P)
        box((x,-.217,.413),(.105,.022,.101),gold,.011,P=P)
        box((x,-.233,.409),(.065,.012,.058),dark,.009,P=P)
        for z in (.069,.574):ell((x,-.214,z),.017,brass,P=P)
    pipe([(-.115,0,.616),(-.094,0,.747),(.094,0,.747),(.115,0,.616)],.037,dark,P)
    for x in [-.114,.114]:ell((x,0,.643),(.069,.052,.037),gold,P=P)
    box((.015,-.209,.325),(.257,.023,.213),cream,.01,(0,-.15,0),P)
    for j in range(2):cyl((0,-.233,.319+j*.058),(.083-j*.022,.001),.113,teal,.003,P=P,n=5)
def acorn(loc,r,P=None,rot=None):
    h=pivot(loc,rot,P)
    h.scale=(r,)*3
    lathe((0,0,0),[(.004,-1.22),(.19,-1.053),(.529,-.9),(.736,-.64),(.828,-.25),(.84,.387)],honey,P=h)
    lathe((0,0,0),[(.76,.123),(.92,.143),(.986,.237),(.957,.417),(.805,.667),(.568,.818),(.191,.89),(.001,.898)],dark,P=h)
    ring((0,0,.21),.941,.052,oak,P=h)
    pipe([(0,0,.845),(0,0,1.015),(.186,0,1.31)],.089,walnut,h)
    ell((.402,0,1.119),(.441,.155,.171),'7d9c3c',(0,.372,0),h)
    return h
def mug(loc,r,m,P=None,cocoa=True):
    p=pivot(loc,None,P);p.scale=(r,)*3
    lathe((0,0,0),[(.001,0),(.564,0),(.768,.057),(.942,.415),(1,1.382),(1.02,1.561),(.896,1.56),(.88,1.29),(.02,.654)],mat(m,.32),P=p)
    ring((0,0,1.535),.963,.06,cream,P=p)
    pipe([(.782,0,1.236),(1.63,0,1.21),(1.56,0,.578),(.921,0,.355)],.145,m,p)
    if cocoa:
        cyl((0,0,1.391),.903,.044,'693429',P=p)
        for i in range(3):
            a=tau*i/3
            box((.415*cos(a),.415*sin(a),1.476),(.405,.415,.308),cream,.091,(.24,a*.12,a),p)
    acorn((0,-.968,.81),.394,p)
def leaf(loc,sz,angle,col,P=None):
    o=ell(loc,sz,col,angle,P)
    return o
def daisy(loc,r,P=None,col=cream):
    x,y,z=loc
    for i in range(6):
        a=tau*i/6
        ell((x+cos(a)*r*.563,y,z+sin(a)*r*.563),(r*.539,r*.243,r*.351),col,(0,-a,0),P)
    ell((x,y-r*.217,z),(r*.365,r*.25,r*.365),'ffc553',P=P)
def pot(loc,h,P=None,shade=teal,flowers=False):
    x,y,z=loc
    p=pivot(loc,None,P)
    p.scale=(h,)*3
    lathe((0,0,0),[(0,0),(.612,.003),(.76,.152),(.912,.78),(.917,.95),(.815,.95),(.751,.791)],mat(shade,.38),P=p)
    ring((0,0,.94),.885,.087,shade,P=p)
    cyl((0,0,.865),.835,.044,dark,P=p)
    for j in range(15):
        a=tau*j/15
        v=V((cos(a),sin(a),rr(.15,1.84))).normalized()
        base=V((0,0,.9))
        leaf(base+v*.62,(.304,.166,.691),v.to_track_quat('Z','Y'),choose(['477647','6b9642','8cae49','3e774c']),p)
    if flowers:
        for j in range(7):
            xx=rr(-.74,.74);yy=rr(-.57,.25);zz=rr(1.57,2.534)
            rod((0,0,.938),(xx,yy,zz),.033,'789443',p)
            daisy((xx,yy,zz),.271,p,choose([cream,'ee8f68','fff4da']))
def lantern(loc,r,P=None,power=6):
    p=pivot(loc,None,P);p.scale=(r,)*3
    cyl((0,0,0),.915,.224,dark,.042,P=p)
    cyl((0,0,.846),.746,1.566,lamp,.13,P=p)
    for i in range(6):
        a=tau*i/6
        cyl((.744*cos(a),.744*sin(a),.801),.059,1.55,bronze,P=p)
    cyl((0,0,1.641),1,.149,bronze,P=p)
    cyl((0,0,1.913),(1.05,.289),.503,nut,.057,P=p)
    ell((0,0,2.209),.194,brass,P=p)
    ring((0,0,2.53),.309,.057,bronze,front,p)
    if power:light((0,-.924,.763),power,'ff9a3f',r*1.39,P=p)
def keeper():
    scene.render.film_transparent=True
    scene.render.resolution_x=scene.render.resolution_y=840
    camera((0,-9,3.86),(0,0,1.52),ortho=3.36)
    light((3,-4,5),540,'ffe4c8',3.5,(0,0,1.46))
    light((-.8,-2.6,3.6),125,'f6e4cf',3.2,(0,0,1.42))
    light((-2,2,4),636,'ffd083',2,(0,0,1.5))
    cat((0,0,0),1,-6,pip=shot=='pip')
if shot in ['keeper','pip']:
    keeper()
    write_frame(shot)

def window(loc,r,P=None,night=True):
    p=pivot(loc,None,P)
    glass=mat('ffb94a',.35,0,2.25) if night else mat('6e9bcb',.4,0,.67)
    cyl((0,0,0),r*1.18,.218,dark,.042,front,p)
    cyl((0,-.125,0),r,.061,glass,.014,front,p)
    ring((0,-.187,0),r,.077,honey,front,p)
    for a in [0,pi/2]:
        box((0,-.213,0),(.063,.102,r*2),nut,.029,(0,a,0),p)
    box((0,-.206,-r-.075),(2.32*r,.352,.126),oak,.052,P=p)
def fir(loc,h):
    x,y,z=loc
    cyl((x,y,z+h*.4),(.144*h,.045*h),h*.833,dark,.035,n=14)
    for j in range(3):
        size=h*(1-j*.172)
        cyl((x,y,z+h*(.384+j*.215)),(.325*size,.039*size),h*.46,choose(['255052','315955','285954','1a4242']),.212,n=16)
def shroom(loc,r):
    p=pivot(loc,(0,rr(-.32,.32),0))
    ell((0,0,.765*r),(.485*r,.467*r,.846*r),cream,P=p)
    ell((0,0,1.412*r),(r,r,r*.666),red,P=p)
    for i in range(9):
        a=i*tau/9
        ell((r*.771*cos(a),r*.771*sin(a),1.81*r),.112*r,cream,P=p)
    ell((0,0,r*2.046),(.184*r,.185*r,.064*r),cream,P=p)
def hedge(x,y,h):
    for i in range(22):
        a=rr(0,tau);r=rr(.12,.748)*h
        size=rr(.33,.61)*h
        ell((x+r*cos(a),y+r*sin(a),.25*h+.421*h*cos(r/h*2)),(size,size*.943,size),choose(['3c7649','426849','649345','27594a']))
    for j in range(18):
        a=rr(0,tau)
        v=V((cos(a),sin(a),rr(.263,1.2))).normalized()
        ell(V((x,y,.283*h))+h*.789*v,(.157*h,.07*h,.289*h),choose(['629944','96ae43','548848']),v.to_track_quat('Z','Y'))
def festoon(a,b,drop,n):
    a=V(a);b=V(b)
    def point(t):return a.lerp(b,t)-V((0,0,4*drop*t*(1-t)))
    pipe([point(i/8) for i in range(9)],.018,dark)
    for i in range(1,n):
        pt=point(i/n)
        cyl(pt,.04,.086,bronze)
        ell(pt-V((0,0,.105)),.079,mat('ffce72',.31,0,5.6))
        if i%3==1:light(pt-V((0,0,.174)),3.1,'ffae53',.259)
def exterior():
    ambient('91b6fa',.425)
    scene.view_settings.exposure=.26
    grass=mat('446944',grain=33)
    box((0,0,-.201),(60,60,.32),grass)
    for j in range(47):
        fir((rr(-17,17),rr(7,17),0),rr(4.5,10))
    # The inn is tucked into a fluted old oak.
    trunk=mat('8e5032',grain=14)
    cyl((0,3.934,3.3),(3.67,3.188),7,trunk,.137,n=35)
    for i in range(-9,10):
        a=i*.176
        x=3.4*sin(a);y=3.924-3.26*cos(a)
        rad=rr(.308,.514)
        rod((x,y,-.126),(x*.942,y+.196,6), (rad,rad*.82),choose([nut,walnut,oak,trunk]),b=.114)
    for s in (-1,1):
        x=3.21*s
        pipe([(x*1.51,.813,-.581),(x*1.154,1.382,.79),(x,1.888,2.691),(x,2.28,4.542)],.559,trunk)
        pipe([(x*.84,2,2.62),(x*1.27,1.936,3.106),(x*1.88,1.806,4.641)],.473,walnut)
        for i in range(38):
            a=rr(0,tau);sz=rr(.67,1.321)
            ell((s*(5.269+cos(a)*rr(.21,2.34)),rr(1.24,3.95),rr(4.74,6.174)),(sz,sz,sz),choose(['406945','678140','315b39','b47a29']))
        for j in range(9):
            x=s*rr(2.88,5.067)
            hedge(x,rr(-3.5,1.294),rr(.531,1.084))
    for j in range(3):
        cyl((0,1.72,3.59+j*.35),(3.959-j*.25,3.586-j*.255),.376,choose([nut,walnut]),.159)
        for i in range(-11,12):
            a=i*pi/22+j*.068
            rad=3.83-j*.255
            ell((rad*sin(a),1.72-rad*cos(a),3.626+j*.35),(.398,.46,.284),choose(['ac5629','ae6528','934324','bc6521','9a5726']),(0,0,a))
    for i in range(-22,23):
        a=i*pi/44
        ell((3.72*sin(a),1.72-3.72*cos(a),3.856+rr(0,.21)),(.21,.351,.204),choose(['77923c','a2a941','5a7c37']),(rr(-.54,.18),0,a))
    for j in range(16):
        y=-.027-j*.401
        width=3.65+j*.069
        for k in range(4):
            x=(k-1.531+(j%2)*.163)*width*.25
            stone=mat(choose(['a59988','a58b74','bea689','8b8683','9f836e']),.273)
            box((x,y,-.028),(width*.25-.005,.398,.108),stone,.051,(0,0,rr(-.014,.014)))
    for s in (-1,1):
        for i in range(11):
            ell((s*rr(1.979,2.451),rr(-3.76,-.128),.039),(.29,.239,rr(.09,.247)),choose(['73695b','7d756a','768164']))
        for j in range(9):
            shroom((s*rr(2.028,3.128),rr(-3.977,-.751),.083),rr(.123,.315))
        window((s*2.167,.632,1.793),.557,pivot((0,0,0)))
        box((2.157*s,.33,1.08),(1.274,.395,.332),oak,.072)
        for i in range(7):
            daisy((s*2.153+rr(-.554,.554),.156,rr(1.204,1.489)),rr(.085,.161),col=choose([cream,'ff9374']))
        lantern((1.718*s,-1.12,.117),.313,power=26)
        pot((1.516*s,-.284,.146),.421,shade='758a54',flowers=True)
        festoon((s*1.29,-.2,3.274),(s*5.541,-.573,3.417),.594,11)
        for j in range(5):
            a=rr(.16,1.06)
            ell((s*(2.3+a),rr(-.1,.25),rr(2.4,3.119)),(.131,.09,.284),choose(['7c9e44','77a65d']),(0,a*s,0))
    for j in range(2):
        box((0,.128-j*.268,.095-j*.061),(3.184+j*.193,.889+j*.18,.171),walnut if j==0 else oak,.057)
    arch((0,.432,.103),1.298,3.199,.684,dark,.07)
    arch((0,.056,.12),1.161,3.02,.169,honey,.042)
    arch((0,-.05,.159),1.022,2.804,.146,teal,.033)
    for x in [-.802,-.53,-.26,0,.26,.53,.802]:
        h=1.712+sqrt(1.005-(abs(x)+.121)**2)
        box((x,-.132,.21+h*.5),(.249,.048,h),choose(['34614e','326255','325d4d']),.02)
    cyl((0,-.171,2.145),.522,.099,nut,.03,front)
    cyl((0,-.226,2.145),.463,.06,lamp,.011,front)
    ring((0,-.273,2.145),.46,.037,brass,front)
    for a in [-.78,.78]:box((0,-.26,2.145),(.049,.069,.92),oak,.023,(0,a,0))
    for x in [-.885,.885]:
        for z in [.473,1.603]:box((x,-.186,z),(.253,.061,.087),bronze,.025)
    ell((.65,-.259,1.19),.116,brass)
    ring((.65,-.183,1.19),.132,.025,bronze,front)
    box((0,-.47,3.211),(1.98,.16,.629),dark,.079)
    box((0,-.578,3.211),(1.854,.097,.529),oak,.044)
    for s in (-1,1):
        for i in range(3):
            ell((s*(.389+.157*i),-.653,3.18+.046*i),(.127,.056,.066),'b0ae42',(0,(-.55 if i%2==0 else .49)*s,0))
        pipe([(s*.774,-.446,3.434),(s*.774,-.71,3.646),(s*.774,-1.138,3.88)],.037,dark)
    acorn((0,-.675,3.181),.246,rot=(0,.16,0))
    light((0,-1.334,3.183),21,'ffb243',.62)
    for x in [-2.09,2.09]:light((x,-.186,1.74),38,'ffb250',.902)
    cat((-.618,-.661,.099),.698,36,pitch=-.018)
    cat((.677,-1.414,.02),.546,-31,True,-.243)
    suitcase((1.226,-1.943,.041),-19,.633)
    light((-.893,-3.94,4.1),232,'ffe0b3',3.75,(0,-.89,1.192))
    light((.48,-.492,2.411),48,'ffbe6b',.49)
    light((-.6,.064,2.07),71,'ffa339',.712)
    light((3.973,-1.714,5.1),390,'94beff',3,(0,-1.188,1.248))
    light((-4.242,3.22,7.366),1020,'6f9cff',4.349,(-1.68,3,0))
    for j in range(67):
        x=rr(-5.13,5.13);y=rr(-2.6,1);z=rr(.24,3.771)
        if abs(x)>2:ell((x,y,z),rr(.009,.027),mat('ffdc73',.4,0,2.97))
    if portrait:
        # Frame the higher eaves in the phone composition.
        festoon((-1.844,-2.363,4.326),(1.861,-2.363,4.332),.299,12)
        for j in range(21):
            x=rr(-1.799,1.765); z=rr(3.782,3.956)
            ell((x,-2.562+.119*x*x,z),(.101,.056,.143),choose(['758036','9daf45','7d9a43']),(0,rr(-1.36,1.36),0))
            if j%3==1:ell((x,-2.623+.119*x*x,z),.042,'c35328')
        box((0,-2.279,-.055),(3.969,4.734,.045),'8d785e',0)
    # Rain-catching cobbles and forest lights.
    for x,y,w in [(-1.11,-1.937,.556),(-.179,-2.841,.516),(.979,-3.316,.286),(-1.971,-3.031,.193)]:
        ell((x,y,.031),(w,w*.419,.007),mat('797a77',.135,.211))
        ring((x+.041,y,.041),w*.215,.005,'b6ac98')
    camera((1.009,-10.65,3.393 if portrait else 3.16),(0,-.607,1.391),50,focus=9.68 if portrait else 9.59,fstop=.632)
if shot=='outside':
    exterior()
    write_frame(shot)

def books(x,y,z,n,P=None):
    for i in range(n):
        h=rr(.25,.46);w=rr(.067,.123)
        box((x,y,z+h/2),(w,.25,h),choose(['a54529','6c8153','305653','cd8646','e0b377','7b343b']),.018,P=P)
        for a in [.071,.823]:
            box((x,y-.128,z+h*a),(w*.95,.006,.013),gold,.002,P=P)
        x+=w+.004
def star(loc,r,m=gold,rot=None,P=None):
    v=[]
    for j in range(10):
        a=tau*j/10
        v.append((r*sin(a)*(1 if j%2==0 else .536),r*cos(a)*(1 if j%2==0 else .536)))
    return extrude(loc,v,r*.173,m,r*.045,P,rot)
def notebook(loc,w,angle=0,cover='48806f',P=None):
    p=pivot(loc,(0,0,angle),P)
    p.scale=(w,)*3
    box((0,0,.021),(1,.683,.043),cover,.019,P=p)
    for s in [-1,1]:
        box((s*.238,0,.069),(.468,.622,.082),'f7e7bd',.023,(0,-.059*s,0),p)
        for j in range(6):
            box((s*.236,.189-.075*j,.113),(.29 if j!=5 else .166,.008,.006),'be9975',.002,(0,-.059*s,0),p)
    pipe([(0,.267,.106),(0,-.284,.11),(.046,-.41,.031)],.011,red,p)
def sidewall():
    floor=[wood(c) for c in ['a56845','9b5739','9c5933','b7724b','ab603c','b16b45']]
    for i in range(25):
        y=-6+i*.438
        k=rr(-4,4)
        for a,b in [(-8,k),(k,8)]:
            box(((a+b)/2,y,-.062),(b-a-.006,.435,.124),choose(floor),.012)
    box((0,4.291,2.86),(13,.52,6.3),mat('e8b572',grain=23),.07)
    for i in range(37):
        box(((i-18)*.336,3.98,.703),(.333,.113,1.423),choose([nut,oak,walnut]),.019)
    for z in [.105,1.377,3.228,4.973]:
        box((0,3.887,z),(12,.195,.143),dark,.052)
    for x in [-5.45,-2.797,.58,3.41,5.45]:
        box((x,3.84,2.35),(.232,.23,4.72),walnut,.07)
    for s in (-1,1):
        box((s*5.68,0,2.02),(.43,9.117,4.2),mat('e2a361',grain=15),.057)
        box((s*5.46,0,.568),(.223,8.974,1.151),oak,.031)
        for z in [.088,1.155,2.818]:box((s*5.28,0,z),(.188,9,.14),nut,.021)
        for y in [-3.455,-.572,2.971]:box((s*5.317,y,1.884),(.22,.21,3.82),dark,.042)
def hearth(loc,angle=0):
    P=pivot(loc,(0,0,angle))
    stone=mat('b65f42',grain=31)
    box((0,0,1.38),(2.35,.961,2.763),stone,.125,P=P)
    box((0,-.412,.107),(2.624,1.382,.228),dark,.06,P=P)
    for j in range(10):
        for i in (-1,1):
            box((i*(1.03 if j%2 else .991),-.461,.139+j*.257),(.372,.184,.25),choose(['bd7753','b0613f','ac5031','d68958']),.037,P=P)
    arch((0,-.549,.187),.945,1.697,.228,'754232',.047,P)
    arch((0,-.687,.164),.716,1.424,.108,'341b1a',.017,P)
    for i in range(9):
        a=i*pi/8
        box((.853*cos(a),-.723,.88+.853*sin(a)),(.331,.252,.289),choose(['d48358','e89a68','d78763']),.035,(0,-a,0),P)
    for i in [-1,1]:
        for j in range(2):box((i*.845,-.727,.36+.282*j),(.291,.252,.255),honey,.035,P=P)
    for i in range(8):
        x=rr(-.478,.478)
        h=rr(.182,.417)
        ell((x,-.898,.464+h*.612),(.159,.113,h),mat(choose(['ff680c','ffba25','ff4609']),.55,0,2.894),(0,rr(-.358,.358),0),P)
    for j in [0,1]:
        rod((-.562,-1.06,.268+.135*j),(.55,-1.06,.385-.113*j),.097,walnut,P)
    light((0,-1.055,.666),91,'ff721c',.653,P=P)
    box((0,-.075,1.989),(2.67,1.578,.205),dark,.072,P=P)
    box((0,-.141,3.04),(1.644,.916,1.984),mat('e2ac76',grain=8),.053,P=P)
    pot((-.891,-.465,2.076),.265,P,'6e8868')
    lantern((.855,-.493,2.076),.168,P)
    box((0,-.651,2.371),(.78,.104,.66),walnut,.042,P=P)
    box((0,-.713,2.371),(.66,.043,.552),teal,.019,P=P)
    acorn((0,-.761,2.37),.169,P)
def rug(loc,w,d,tone='507361'):
    for j,col in enumerate([tone,'e6a956',tone,'fcc789',tone]):
        el=cyl((loc[0],loc[1],.012+j*.006),1,.021,mat(col,grain=91),.006,n=96)
        sc=[0,.041,.059,.127,.144][j]
        el.scale=(w/2*(1-sc),d/2*(1-sc),1)
    for i in range(24):
        a=tau*i/24
        ell((loc[0]+.452*w*cos(a),loc[1]+.452*d*sin(a),.041),(.041,.021,.006),'edb568',(0,0,a))
    acorn((loc[0],loc[1],.049),.278,rot=(-pi/2,0,.327)).scale=(.42,.012,.42)
def roomlight():
    ambient('9cacdc',.253)
    light((0,-2.78,5.693),325,'ffe8c9',5.448,(0,1,.8))
    light((-2.01,.25,4.67),166,'ffac59',2.483,(-1.26,1.978,1.26))
    light((3.197,2.914,4.322),173,'ffcd8c',2.03,(.847,.723,.626))
def lobby():
    sidewall();roomlight()
    hearth((2.494,2.817,0),-.193)
    rug((-.39,-1.142),5.062,3.053,'995036')
    for i in range(9):
        h=.245*(i+1);y=.566+i*.401
        box((-4.133,y,h/2),(1.913,.422,h),walnut,.031)
        box((-4.133,y,h),(2.114,.476,.082),honey,.032)
        box((-4.133,y,h+.056),(1.188,.424,.046),teal,.019)
        box((-4.133,y-.211,h-.073),(1.188,.049,.239),teal,.017)
        for s in (-1,1):
            rod((-4.129+s*.871,y,h),(-4.129+s*.871,y,h+.615),.057,dark)
            if i==0:ell((-4.129+s*.871,y,h+.677),.136,bronze)
    for x in (-5,-3.26):
        rod((x,.547,.933),(x,3.774,2.893),.088,nut)
    arch((-4.157,3.801,2.035),.821,2.537,.239,dark)
    arch((-4.157,3.65,2.083),.672,2.29,.162,teal)
    ell((-3.742,3.522,2.99),.085,gold)
    # Key pigeonholes, brass hooks and oak desk.
    box((-1.187,3.64,2.127),(2.69,.332,1.962),dark,.057)
    for i in range(5):
        for j in range(2):
            x=-2.198+i*.509;z=1.758+j*.74
            box((x,3.469,z),(.458,.134,.681),nut,.018)
            box((x,3.384,z),(.398,.074,.613),walnut,.019)
            if i==3 and not j:continue
            ell((x,3.26,z+.192),.04,brass)
            ring((x,3.222,z+.139),.073,.015,brass,front)
            rod((x,3.217,z+.083),(x,3.217,z-.149),.018,brass)
            box((x+.034,3.217,z-.13),(.09,.044,.051),gold,.007)
            box((x-.069,3.192,z-.004),(.131,.049,.204),choose([honey,teal,red]),.013,(0,.114,0))
            acorn((x-.068,3.153,z+.012),.05)
    box((-1.158,3.388,3.157),(2.836,.601,.123),oak,.033)
    pot((-2.06,3.332,3.218),.24,flowers=True)
    books(-1.42,3.363,3.216,8)
    window((1.027,3.766,2.697),.536,night=False)
    box((-1.061,1.784,.588),(3.662,1.019,1.172),dark,.062)
    for j in range(11):
        box((-2.632+j*.314,1.23,.601),(.307,.093,.95),choose([oak,nut]),.022)
    for h in [.153,1.068]:box((-1.061,1.141,h),(3.77,.151,.172),walnut,.043)
    for j in [-1,1]:box((-1.061+j*1.718,1.127,.588),(.165,.222,1.104),honey,.038)
    box((-1.061,1.77,1.217),(3.887,1.416,.185),oak,.063)
    box((-1.061,1.76,1.144),(3.819,1.411,.068),sand,.023)
    cyl((-1.061,1.1,.607),.38,.135,teal,.025,front)
    ring((-1.061,1.017,.607),.372,.027,gold,front)
    acorn((-1.061,.991,.607),.251)
    notebook((-1.081,1.64,1.317),.814,-.12)
    pot((-2.718,1.846,1.31),.227,flowers=True)
    for x in [-.277]:
        cyl((x,1.364,1.351),.222,.079,walnut)
        cyl((x,1.364,1.394),.201,.034,gold)
        ell((x,1.364,1.39),(.179,.179,.192),gold)
        cyl((x,1.364,1.599),.03,.097,bronze)
        ell((x,1.364,1.652),(.074,.074,.023),brass)
    lantern((.522,1.834,1.31),.222,power=11)
    pot((-2.927,.796,.061),.529,shade='668f85')
    pot((4.427,1.522,.061),.552,shade='bd543a',flowers=True)
    pot((-4.986,-2.62,.025),.607,shade='cb793c')
    pot((4.869,-3.09,.03),.712,shade='487658')
    lantern((-3.715,-3.31,.057),.31,power=29)
    lantern((3.813,-3.431,.057),.345,power=32)
    for side in [-1,1]:
        for yy in [-1.997,1.273]:
            lantern((4.984*side,yy,1.655),.231,power=22)
        window((0,0,0),.693,pivot((side*5.327,-1.145,1.976),(0,0,-side*pi/2)),False)
    # Acorn pendant.
    pipe([(-2.53,1.373,5.043),(-2.53,1.373,3.454)],.022,dark)
    ell((-2.53,1.373,3.168),(.361,.361,.383),mat('ffc04e',.381,0,3.36))
    lathe((-2.53,1.373,3.28),[(.463,-.031),(.498,.052),(.371,.208),(.118,.267),(.021,.264)],nut)
    ring((-2.53,1.373,3.271),.456,.023,brass)
    for j in range(8):
        a=j*tau/8
        ell((-2.53+.298*cos(a),1.373+.298*sin(a),3.413),(.248,.111,.068),'828833',(0,.417,a))
    light((-2.53,1.373,2.758),21,'ffac55',.443)
    if portrait:
        festoon((-3.76,3.103,4.539),(.979,3.11,4.199),.523,10)
        for xx in (-2.797,.58):
            box((xx,3.84,4.815),(.233,.231,.381),walnut,.038)
        arch((-.521,3.677,3.192),.308,.687,.153,walnut,.042)
        ring((-.521,3.576,3.58),.212,.019,gold,front)
        cyl((-.521,3.575,3.58),.204,.032,cream,.01,front)
        rod((-.521,3.53,3.58),(-.521,3.53,3.733),.012,dark)
        rod((-.521,3.53,3.58),(-.615,3.53,3.531),.016,dark)
        ell((-.521,3.512,3.58),.025,bronze)
    if shot=='desk':
        cat((-1.265,2.422,.663),.717,17,False,.064,True)
        cat((-.156,.67,.056),.61,-137,True,-.358)
        suitcase((.554,.48,.056),-27,.658)
        light((-.798,.633,3.101),67,'ffe4c6',1.816,(-1.26,2.2,2.075))
        light((-1.787,2.967,2.814),53,'fd9d33',.53)
        camera((-2.206,-4.831,3.27),(-.772,1.904,1.672),49,focus=6.97,fstop=.611)
    else:
        cat((.626,.728,.054),.544,-24,True,-.26)
        suitcase((1.345,.65,.015),-16,.687)
        playcam()
if shot in ['lobby','desk']:
    lobby()
    write_frame(shot)


def writing_lamp(loc,berry=False,on=True,scale=1):
    p=pivot(loc);p.scale=(scale,)*3
    tone='ff6454' if berry else 'ffc34a'
    bulb=mat(tone if on else 'fcdeb0',.28,.06,2.82 if on else .036)
    leafcolor=mat('69883a',.471)
    base=wood('694029')
    cyl((0,0,.037),.339,.073,base,.033,P=p)
    cyl((0,0,.091),.284,.082,bronze,.033,P=p)
    cyl((0,0,.139),.247,.067,brass,.023,P=p)
    if berry:
        profile=[(.002,.095),(.117,.137),(.219,.217),(.337,.368),(.387,.505),(.389,.601),(.361,.695),(.296,.776),(.168,.807),(.001,.813)]
        lathe((0,0,0),profile,bulb,P=p)
        for i,(n,r,z,a) in enumerate([(11,.23,.226,-.72),(16,.345,.389,-.38),(18,.39,.537,-.05),(17,.369,.669,.3)]):
            for j in range(n):
                t=tau*(j+.5*(i%2))/n
                ell((r*cos(t),r*sin(t),z),(.011,.017,.038),mat('ffd78c',.4,0,.7),(0,-a,t),p)
        for j in range(7):
            a=j*tau/7+.35
            ell((.176*cos(a),.176*sin(a),.789),(.231,.112,.048),leafcolor,(0,.37,a),p)
        pipe([(0,0,.741),(0,0,.919),(.103,0,1.045)],.046,'678838',p)
        ell((.165,0,.969),(.139,.068,.061),leafcolor,(0,.354,0),p)
    else:
        lathe((0,0,0),[(.003,.128),(.153,.149),(.267,.243),(.346,.365),(.362,.536),(.356,.699),(.26,.784),(.001,.821)],bulb,P=p)
        cap=wood('894020')
        lathe((0,0,0),[(.18,.628),(.398,.612),(.446,.647),(.436,.718),(.398,.792),(.275,.884),(.137,.928),(.001,.94)],cap,P=p)
        ring((0,0,.646),.43,.022,brass,P=p)
        for i in range(13):
            a=tau*i/13
            ell((.404*cos(a),.404*sin(a),.75),(.011,.038,.031),bronze,(0,-.48,a),p)
        pipe([(0,0,.88),(-.015,0,.992),(-.112,0,1.102)],.044,base,p)
        ell((.173,-.021,1.008),(.227,.084,.073),leafcolor,(0,.316,0),p)
        pipe([(.002,-.092,1.041),(.132,-.109,1.014),(.331,-.087,.951)],.009,'a6b557',p)
    if on:
        for x,y,z,power in [(.402,0,.424,19),(-.389,.053,.344,12),(0,-.366,.329,15)]:
            light((x,y,z),power,'ff6852' if berry else 'ffb443',.476,P=p)
def quillet(loc,turn=0,sz=1):
    p=pivot(loc,(0,0,turn));p.scale=(sz,)*3
    cyl((0,0,.038),.14,.065,bronze,.015,P=p)
    ell((0,0,.113),(.136,.135,.087),mat('315b57',.28),P=p)
    cyl((0,0,.198),.09,.059,brass,.013,P=p)
    v=V((-.449,.137,.881));a=V((0,0,.138))
    for g in [-1,1]:
        for i in range(9):
            pt=a+v*(.428+.051*i)
            w=.088*math.sin((i+1)*pi/11)**.51
            tip=pt+V((w*g-w*.357,0,w*(1.35+.416*g)))
            ell((pt+tip)/2,(.033,.019,(pt-tip).length*.676),choose(['c76841','d9804f','ce6632']),(tip-pt).to_track_quat('Z','Y'),p)
    rod(a,a+v*.919,.014,brass,p)
def bed():
    x=3.352
    for h,m,w in [(.319,dark,2.656),(.427,honey,2.575),(.612,cream,2.423)]:
        box((x,2.159,h),(w,2.789,.276),m,.129)
    arch((x,3.474,.351),1.255,1.52,.218,oak,.083)
    ring((x,3.311,1.463),.248,.029,brass,front)
    star((x,3.287,1.463),.166,'f6ca6a')
    for s in (-1,1):
        for y in (.787,3.466):
            h=1 if y<1 else 1.77
            cyl((x+s*1.247,y,h/2),.092,h,walnut,.027)
            ell((x+s*1.247,y,h),.135,honey)
            ring((x+s*1.247,y,h-.146),.091,.022,brass)
        ell((x+s*.54,2.973,.916),(.546,.424,.232),mat('ffecd3',grain=43),(.227,0,.135*s))
    quilt=mat('36736f',grain=63)
    box((x,1.711,.751),(2.474,1.936,.337),quilt,.15)
    box((x,2.481,.927),(2.491,.285,.137),'95b69a',.057)
    for j in range(3):
        for i in range(4):
            star((x-.782+.507*i+.051*(j%2),1.089+.463*j,.925),.081,choose(['fdca69','9eccc3']),(-pi/2,0,.36*j))
    for i in range(7):
        box((x-.91+.304*i,.681,.514),(.264,.144,.41),oak,.058)
    for z in [.262,.769]:
        box((x,.646,z),(2.417,.159,.128),walnut,.046)
    star((x,.555,.527),.172,brass)
def skywindow(x,y,z,r):
    p=pivot((x,y,z));p.scale=(r,)*3
    cyl((0,0,0),1.126,.162,dark,.044,front,p)
    glass=mat('8bbecb' if day else '353e78',.58,0,1.093)
    cyl((0,-.099,0),1.062,.127,glass,.012,front,p)
    for j in range(33):
        a=rr(0,tau);v=rr(.15,.943)
        if not day:
            ell((cos(a)*v,-.173,sin(a)*v),rr(.007,.019),mat('edebff',glow=2.45),P=p)
    if not day:
        ell((-.354,-.177,.35),(.215,.012,.215),mat('fff2b7',glow=2.12),P=p)
        ell((-.278,-.198,.406),(.184,.011,.188),glass,P=p)
    for i in range(13):
        xx=-.91+.15*i
        z=-sqrt(1-xx*xx)
        h=rr(.106,.405)*(1 if abs(xx)<.865 else .531)
        for j in range(3):
            cyl((xx,-.178,z+.02+h*(.321+j*.266)),(h*(.403-j*.062),.009),h*.647,mat('225064',glow=.46),.009,P=p,n=7)
    ring((0,-.222,0),1.016,.089,oak,front,p)
    ring((0,-.268,0),.962,.021,sand,front,p)
    box((0,-.291,0),(.074,.094,2),nut,.023,P=p)
    box((0,-.289,-.075),(2,.093,.071),nut,.024,P=p)
    box((0,-.288,-1.053),(2.37,.399,.113),oak,.038,P=p)
    for s in [-1,1]:
        for j in range(4):
            sx=s*(1.115+.067*j)
            pipe([(sx,-.177,1.035),(sx*.903,-.316,.706),(sx*1.013,-.375,.015),(sx*.946,-.321,-.934)],.106,mat('307267',grain=43),p)
        ell((s*1.222,-.402,.023),(.256,.113,.067),gold,P=p)
        acorn((s*1.253,-.462,-.073),.102,p)


def bookcase():
    x=-3.77
    box((x,3.404,1.24),(2.17,.45,2.56),dark,.072)
    for j in range(4):
        h=.251+j*.585
        box((x,3.165,h),(2.32,.556,.096),oak,.037)
        books(x-.884,3.071,h+.048,12 if j%2==0 else 8)
        if j%2==0:
            box((x+.562,3.069,h+.236),(.557,.379,.381),teal,.042)
            box((x+.557,2.862,h+.249),(.181,.044,.076),gold,.014)
        else:
            pot((x+.663,3.04,h+.044),.212,shade='bf6d43')
            acorn((x+.194,2.95,h+.214),.141)
    box((x,3.17,2.533),(2.37,.667,.139),honey,.039)
    lantern((x-.683,3.121,2.644),.284,power=16)
    pot((x+.719,3.113,2.606),.323,shade='6e9e7b',flowers=True)
def deskup():
    x=-.604
    for s in [-1,1]:
        for t in [-1,1]:
            cx=x+s*1.129;cy=1.586+t*.428
            cyl((cx,cy,.492),(.088,.107),.983,walnut,.021)
            for z in (.183,.798):
                ell((cx,cy,z),(.129,.129,.087),honey)
                ring((cx,cy,z-.058),.103,.016,bronze)
    box((x,1.547,.798),(2.313,.923,.32),nut,.053)
    for xx in [x-.54,x+.54]:
        box((xx,1.041,.764),(.96,.12,.248),oak,.035)
        ell((xx,.954,.764),(.053,.057,.052),brass)
    box((x,1.634,.967),(2.784,1.451,.158),honey,.053)
    box((x,1.634,.905),(2.754,1.415,.084),nut,.029)
def attic():
    cocoa=shot in ['cocoa','berrycocoa']
    view=shot in ['room','rose'] or cocoa
    berry=shot in ['rose','berry','berrycocoa']
    on=shot!='off'
    sidewall();skywindow(-.746,3.642,2.631,1.227)
    bookcase();bed()
    rug((-.031,-1.298),5.474,3.093,'466a67')
    for s in [-1,1]:
        pot((4.839*s,-3.071,.021),.625,shade='d96f48',flowers=True)
        for h,y in [(1.629,-1.79),(1.92,1.944)]:
            lantern((s*5.073,y,h),.211,power=11)
    if portrait:
        # Brass fittings for the curtain rail and the garlands above the moon.
        rod((-2.636,3.089,4.002),(1.151,3.089,4.002),.044,bronze)
        for xx in (-2.642,1.156):
            ell((xx,3.089,4.002),.097,brass)
        for xx,z in [(-1.962,3.895),(.241,4.027)]:
            rod((xx,3.65,z),(xx,2.927,z),.025,bronze)
            ell((xx,2.928,z),.066,gold)
        for xx in [-2.296,-2.083,.632,.823]:
            ring((xx,3.091,3.931),.095,.017,brass,(pi/2,0,pi/2))
        festoon((-2.634,3.077,4.007),(1.154,3.077,4.011),.262,9)
        for xx in (-2.797,.58):
            box((xx,3.84,4.815),(.233,.231,.381),walnut,.038)
    for x in (-3.31,1.84,4.374):
        z=rr(2.569,3.091)
        pipe([(x,2.687,z),(x,2.687,4.869)],.012,bronze)
        star((x,2.687,z),.173,mat('ffbe49',glow=1.3),(0,rr(-.3,.3),0))
    festoon((-5.29,2.538,3.639),(-1.962,2.946,3.895),.573,7)
    festoon((.241,3.123,4.027),(5.288,2.941,3.371),.649,10)
    suitcase((-3.577,1.341,.036),29,1.214)
    pot((-2.655,1.932,.021),.594,shade='823f33')
    deskup()
    if on:
        writing_lamp((-1.426,1.642,1.048),berry)
    else:
        # The empty brass cradle catches a cool glint before the player chooses a lamp.
        cyl((-1.426,1.642,1.083),.349,.069,walnut,.026)
        ring((-1.426,1.642,1.128),.312,.021,brass)
        star((-1.426,1.642,1.126),.163,brass,(-pi/2,0,.193))
    notebook((-.464 if cocoa else -.401,1.381,1.051),.917 if cocoa else 1.001,-.127)
    quillet((-.717,1.947,1.057),.242,.718)
    books(-.248,2.061,1.048,6)
    pot((.503,2.073,1.046),.167,flowers=True)
    if view:
        cyl((1.085,1.515,.21),.272,.401,walnut,.083)
        cyl((1.085,1.515,.46),.465,.172,'508579',.072)
        ring((1.085,1.515,.444),.457,.017,brass)
        cat((1.062,1.497,.546),.557,-26 if cocoa else -43,True,-.139 if cocoa else .105)
        if cocoa:
            mug((.329,1.246,1.053),.218,mat('337569',.27))
            tip=V((-.566,1.199,1.191));cap=V((-.113,1.54,1.185))
            delta=cap-tip
            rod(tip,cap,.028,'eba327',n=8)
            rod(tip-delta*.097,tip,(.001,.029),sand,n=8)
            rod(tip-delta*.121,tip-delta*.074,(.001,.011),dark,n=8)
            rod(cap,cap+delta*.077,.032,bronze,n=8)
            rod(cap+delta*.077,cap+delta*.162,.031,'d4655d',b=.012)
            # A firefly at the window gives Fable an idea.
            insect=pivot((-.027,1.793,2.091),(0,-.276,.155))
            for s in (-1,1):
                ell((s*.069,0,.081),(.084,.013,.046),mat('fffbd4',glow=.916),(0,-.688*s,0),insect)
                pipe([(s*.011,0,.073),(s*.024,0,.126),(s*.045,0,.145)],.004,dark,insect)
            ell((0,0,.064),.041,dark,P=insect)
            ell((0,0,-.012),(.052,.041,.071),mat('faff6a',glow=5.936),P=insect)
            light((0,0,0),2.8,'ffec67',.146,P=insect)
    else:
        cat((1.129,1.135,.048),.566,-27,True,-.308)
    ambient('8b9bdb',.304 if on else .29)
    light((-.616,3.189,3.075),156,'84bcff',2.034,(.087,.049,1.063))
    light((.054,-3.591,5.283),209 if on else 156,'ffe2c4' if on else 'c6d8ff',5.2,(0,1,.7))
    light((4.27,2.582,3.283),91,'ffc979',2,(1.02,1,1))
    light((-4.469,.352,3.184),48,'ffa85d',2,(-3,1,1))
    if on:
        light((-1.121,1.018,2.512),52 if berry else 43,'ff8659' if berry else 'ffc05e',1.916,(.471,1.362,1.011))
        light((-1.946,-.818,3.606),73,'ff8168' if berry else 'ffbd74',3,(.318,-.427,0))
    if cocoa:
        camera((-.697,-3.741,3.423),(.017,1.486,1.482),45,focus=5.585,fstop=.642)
    elif view:
        camera((.238,-4.863,3.987 if portrait else 3.017),(-.225,1.66,1.501),49,focus=6.909 if portrait else 6.592,fstop=.716)
    else:
        playcam()
if shot in ('room','rose','off','gold','berry','cocoa','berrycocoa'):
    attic()
    write_frame(shot)


def inscription(loc,txt,size,m,p):
    data=bpy.data.curves.new('Foil','FONT')
    data.body=txt
    fonts=Path('C:/Windows/Fonts')
    if (fonts/'georgiab.ttf').exists():
        data.font=bpy.data.fonts.load(str(fonts/'georgiab.ttf'),check_existing=True)
    data.size=size
    data.extrude=.0014
    data.bevel_depth=.0006
    data.align_x='CENTER';data.align_y='CENTER'
    data.materials.append(mat(m))
    return place('Foil',data,loc,None,p)
def keepsake(loc,angle):
    p=pivot(loc,(0,0,angle))
    leather=mat('155147',grain=122)
    foil=mat('ffc872',.338,.426,.246)
    for z in [.019,.167]:
        box((0,0,z),(.904,1.121,.038),leather,.016,P=p)
    box((-.019,0,.091),(.875,1.071,.114),mat('fce3ae',grain=181),.016,P=p)
    box((-.408,0,.093),(.122,1.119,.172),leather,.051,P=p)
    for i in range(4):
        y=-.439+i*.293
        box((-.412,y,.088),(.132,.014,.182),foil,.006,P=p)
    box((-.349,0,.186),(.009,1.095,.005),foil,.001,P=p)
    for x in [-.293,.396]:
        box((x,0,.187),(.009,.971,.006),foil,.001,P=p)
    for y in [-.486,.486]:
        box((.052,y,.187),(.698,.009,.006),foil,.001,P=p)
        for x in [-.293,.396]:
            ring((x,y,.191),.029,.0033,foil,P=p)
            ell((x,y,.19),(.012,.012,.003),foil,P=p)
    star((-.033,.164,.191),.169,foil,(-pi/2,0,.29),p)
    lightbody=(.223,-.014,.194)
    ell(lightbody,(.046,.048,.007),foil,P=p)
    for s in [-1,1]:
        ell((.226+s*.047,.051,.194),(.021,.057,.006),cream,(0,0,-s*.929),p)
    for x,y,r in [(.224,.342,.024),(-.189,-.057,.012),(.317,.152,.016),(-.183,.356,.011),(-.123,-.111,.008),(.112,.379,.014)]:
        star((x,y,.189),r,foil,(-pi/2,0,.17),p)
    inscription((.054,-.184,.192),'Two Little',.116,foil,p)
    inscription((.054,-.298,.192),'Lights',.136,foil,p)
    inscription((.056,-.42,.192),'by Fable',.065,foil,p)
    box((-.198,-.581,.075),(.083,.214,.009),red,.002,P=p)
def note(loc,angle):
    p=pivot(loc,(0,.207,angle))
    paper=mat('f8dcaa',grain=92)
    cream2=mat('fff0c5',grain=84)
    box((0,0,.015),(1.058,.725,.03),paper,.013,P=p)
    crease='d69b6e'
    for s in [-1,1]:
        rod((s*.498,-.337,.031),(s*.013,.048,.032),.004,crease,p)
    extrude((0,0,.034),[(-.52,.358),(.52,.358),(.52,.323),(.034,-.086),(-.034,-.086),(-.52,.323)],.012,cream2,.005,p,(-pi/2,0,0))
    for s in [-1,1]:
        rod((s*.501,.314,.042),(s*.006,-.097,.045),.005,honey,p)
    wax=mat('aa271c',.307)
    lightwax=mat('e65233',.292)
    for j in range(19):
        a=j*tau/19
        ell((.113*cos(a),-.045+.113*sin(a),.059),(.044,.048,.023),wax,P=p)
    cyl((0,-.045,.063),.138,.045,wax,.016,P=p)
    ring((0,-.045,.085),.114,.009,lightwax,P=p)
    ell((0,-.073,.088),(.056,.041,.014),lightwax,P=p)
    for i in range(4):
        a=.452+(pi-.904)*i/3
        ell((.074*cos(a),-.065+.089*sin(a),.087),(.015,.023,.009),lightwax,(0,0,a-pi/2),p)
    inscription((.002,.201,.047),'For the innkeeper',.069,'97633d',p)
def morning():
    ambient('ffedc5',.558)
    for j in range(-6,15):
        box((0,-1.723+j*.437,-.064),(6,.431,.128),choose([oak,honey,sand]),.013)
    if portrait:
        box((0,4.836,-.062),(6,1.974,.124),honey,.012)
        for j in range(-3,4):
            box((j*.467,3.988,1.016),(.462,.157,2.069),walnut,.017)
        box((0,3.896,.164),(5,.206,.296),oak,.065)
        pot((-.716,2.883,.021),.319,shade='998340',flowers=True)
        acorn((.979,2.31,.096),.094,rot=(-.577,0,.118))
        acorn((1.226,2.311,.094),.094,rot=(.997,0,.432))
    # A butter-yellow runner, with embroidered leaves at the edges.
    box((1.293,.126,.005),(.762,4.1,.014),mat('cc783d',grain=85),.005)
    for i in range(3):
        box((.944+i*.035,.088,.015),(.008 if i!=1 else .015,4.07,.004),cream,.001)
    for i in range(12):
        y=-1.313+i*.273
        for s in (-1,1):
            ell((1.14+s*.021,y+.034*s,.016),(.029,.082,.004),'e8af65',(0,0,.612*s))
    keepsake((-.426,.089,.014),.18)
    note((.539,-.027,.125),-.167)
    mug((1.214,.735,.013),.282,'3a7361',cocoa=False)
    cyl((1.214,.735,.405),.239,.013,'6a3321')
    pot((-1.321,.573,.017),.3,shade='679379',flowers=True)
    quillet((-.43,1.074,.023),.481,.8)
    for i in range(4):
        box((.459,1.582,.067+i*.139),(.849,1.057,.143),choose([teal,red,nut]),.014,rot=(0,0,-.312))
    if portrait:
        # Gilded ledger on the front desk.
        p=pivot((.459,1.582,.565),(0,0,-.312))
        for x in (-.329,.361):
            box((x,0,0),(.014,.93,.009),gold,.004,P=p)
        for y in (-.462,.462):
            box((.014,y,0),(.699,.014,.008),gold,.003,P=p)
        ring((.014,.087,.004),.162,.012,brass,P=p)
        acorn((.011,.093,.01),.106,p,(-pi/2,0,.255)).scale=(.106,.017,.106)
        inscription((.013,-.218,.005),'Guestbook',.083,gold,p)
    for i in range(3):
        acorn((-1.158+i*.176,-.535+rr(-.152,.016),.108),.116,rot=(-pi*.399,.056,rr(-2,1.7)))
    p=pivot((.556,-.629,.061),(0,0,-.364))
    rod((-.317,0,0),(.272,0,0),.037,teal,p)
    rod((-.399,0,0),(-.295,0,0),(.004,.037),gold,p)
    for x in [-.288,.169,.279]:rod((x-.009,0,0),(x+.009,0,0),.039,gold,p)
    ell((.293,0,0),(.025,.038,.037),brass,P=p)
    for i in range(8):
        x=choose([-1.16,1.355])+rr(-.234,.262);y=rr(-.712,.619)
        if abs(x)<1 and y>.11:continue
        daisy((0,0,0),rr(.04,.079),pivot((x,y,.037),(-pi/2+.03,.07,rr(-2,2))),choose([cream,'fcba65','ef8068']))
    light((-2,1.497,3.35),323,'ffdfae',2.136,(0,0,.193))
    light((2.01,-2.782,3.471),123,'d0efff',2.854,(0,.161,.184))
    light((.447,2.67,2.183),85,'ffc685',1,(0,0,.012))
    # Project the soft shapes of leaves from the oak above the table.
    for i in range(36):
        ell((rr(-2.807,-1.657),rr(-.71,1.448),2.113),(.213,.086,.026),'849443',(0,rr(-1.1,.504),rr(-.5,2.75)))
    camera((-.232,-2.443,3.576),(.019,.076,.104),54,focus=4.223,fstop=.845)
if shot=='mail':
    morning()
    write_frame(shot)


# Fable's picture book is a miniature paper theatre.
def smallstar(x,z,r,happy):
    p=pivot((x,-.143,z),(0,.158 if happy else -.183,.158))
    p.scale=(r,)*3
    vertices=[V((sin(-i*tau/10),cos(-i*tau/10)))*(.562 if i%2 else 1.11) for i in range(10)]
    outline=[]
    for j,b in enumerate(vertices):
        cut=.189 if j%2 else .326
        a,c=b.lerp(vertices[j-1],cut),b.lerp(vertices[(j+1)%10],cut)
        for i in range(10):
            t=i/9
            outline.append((1-t)**2*a+2*t*(1-t)*b+t**2*c)
    face=mat('ffcd43',.36,.075,.895 if happy else .566)
    points=[];quads=[]
    n=len(outline)
    profile=[(.098,-.201),(.553,-.189),(.83,-.162),(.933,-.119),(.993,-.064),(1,0),(.993,.064),(.933,.119),(.83,.162),(.553,.189),(.098,.201)]
    for k,(scale,y) in enumerate(profile):
        for i,(x,z) in enumerate(outline):
            points.append((x*scale,y,z*scale))
            if k:
                l=(k-1)*n+i;m=(k-1)*n+(i+1)%n
                quads.append((l,l+n,m+n,m))
    quads.extend([tuple(range(n)),tuple(range(len(points)-1,len(points)-1-n,-1))])
    place('Little Star',form('Star',points,quads,face,True),(0,0,0),None,p)
    eye=mat('562919',.26)
    for s in (-1,1):
        if happy:
            pipe([(.228*s-.071,-.201,.019),(.228*s,-.212,.099),(.228*s+.071,-.201,.019)],.022,eye,p)
        else:
            ell((.228*s+.045,-.188,.067),(.052,.044,.079),eye,P=p)
            ell((.228*s+.061,-.227,.104),.016,cream,P=p)
            pipe([(.217*s+.039,-.203,.269),(.328*s+.021,-.203,.227)],.02,eye,p)
        ell((.328*s,-.187,-.078),(.083,.016,.04),mat('f3643b',glow=.549),P=p)
    pipe([(-.083,-.203,-.106),(0,-.212,-.159 if happy else -.065),(.083,-.203,-.106)],.018,eye,p)
    light((0,.419,0),51*r,'ffb739',r*.86,P=p)
    light((0,-.499,-.287),18*r,'ffd341',r*.76,P=p)

def littlefly(x,z,r):
    p=pivot((x,-.174,z),(0,-.36,-.163))
    p.scale=(r,)*3
    ink='563826'
    for s in (-1,1):
        ell((s*.768,.011,.676),(.718,.097,.423),mat('d2faff',glow=1.45),(0,-s*.556,0),p)
        pipe([(s*.115,0,.659),(s*.194,0,1.176),(s*.352,0,1.247)],.033,ink,p)
        ell((s*.352,0,1.247),.058,bronze,P=p)
    ell((0,0,-.208),(.499,.452,.666),mat('f7ff57',glow=4.78),P=p)
    ring((0,0,.127),.441,.074,ink,P=p)
    ell((0,-.146,.538),(.488,.471,.416),ink,P=p)
    for s in (-1,1):
        ell((s*.175,-.606,.585),(.042,.037,.058),cream,P=p)
    pipe([(-.082,-.604,.468),(0,-.607,.431),(.077,-.604,.466)],.022,cream,p)
    light((0,-.352,-.494),21.6,'d4ff50',.499,P=p)
def paper_story():
    scene.render.resolution_x,scene.render.resolution_y=(1200,675) if final else (740,416)
    scene.cycles.samples=28 if final else 6
    home=shot=='home';meet=shot=='friend'
    ambient('7f9cee',.28)
    camera((0,-14,3.641),(0,0,1.8),ortho=8)
    box((0,5.388,2),(15,.432,13),mat('242856',glow=.981),.054)
    for i in range(121):
        x=rr(-4.11,4.11);z=rr(1.62,4.61)
        col=mat(choose(['fee091','e8edff','b4d1ff']),glow=2.18)
        if i%12==0:star((x,5.099,z),rr(.051,.117),col,(0,rr(-.405,.245),0))
        else:ell((x,5.099,z),rr(.007,.027),col)
    for j in range(3):
        y=4.67-.764*j
        for i in range(5):
            ell((-5+i*2+rr(-.47,.74),y,-.16), (rr(1.2,2.7),.374,rr(1.472,2.677)-.311*j),mat(['425284','2b476c','1d3957'][j],glow=.316))
    for i in range(33):
        x=rr(-4.8,4.8)
        h=rr(1.6,3.591) if abs(x)>2.607 else rr(.631,1.608)
        fir((x,rr(1.65,2.71),-.157),h)
    for s in [-1,1]:
        for j in range(3):
            x=s*rr(3.038,4.76)
            pipe([(x,1.31,0),(x*.939,1.37,2.692),(x*1.03,1.424,5.698)],.294,mat('503445',grain=34))
            pipe([(x,1.36,2.361),(x*.789,1.433,3.29),(x*.646,1.503,4.209)],.166,'503445')
            for k in range(8):
                ell((x+rr(-1.176,1.176),1.16,rr(3.826,4.946)),(.666,.381,rr(.312,.742)),choose(['376164','336161','29455b','23535b']))
    box((0,0,-.382),(13,8,.579),'2d4653')
    for j in range(28):
        x=rr(-4.68,4.72)
        ell((x,rr(-1.7,1.452),-.147),(rr(.5,1.43),.59,rr(.21,.626)),mat(choose(['386452','457760','215051','386a61']),grain=45))
    for j in range(15):
        x=-3.674+.521*j
        ell((x,-.579+.46*sin(x*.85),.243+.068*sin(x*2)),(.329,.414,.117),choose(['756982','9492a3','777398']))
    for j in range(37):
        x=rr(-4.316,4.316)
        ell((x,-2.09,-.18),(rr(.36,.75),.718,rr(.34,.64)),choose(['184643','134542','224453']))
        if j%2 and (abs(x)>1.85 or j%7==0):shroom((x,-1.866,.134),rr(.124,.337))
    for i in range(41):
        x=rr(-4.21,4.21)
        if abs(x)>2.15 or i%2:
            ell((x,rr(-1.7,.952),rr(.228,1.832)),rr(.009,.027),mat('ffda65',glow=3.52))
    if home:
        x=2.104;y=.677
        cyl((x,y,1.043),(1.103,.898),1.942,wood('9e643a'),.143)
        cyl((x,y,2.271),(1.31,.391),.792,mat('a14a24',grain=82),.183)
        for j in range(23):
            a=tau*j/23
            ell((x+1.138*sin(a),y+1.138*cos(a),1.984),(.202,.194,.204),choose(['b35828','b65724','a54b21']))
        rod((x,y,2.522),(x-.196,y,2.989),.118,dark)
        ell((x+.218,y,2.787),(.387,.136,.153),'879841',(0,.301,0))
        arch((x,-.31,.265),.491,1.443,.209,dark)
        arch((x,-.413,.306),.394,1.299,.157,teal)
        cyl((x,-.538,1.133),.236,.082,mat('ffca64',glow=3.9),.022,front)
        ring((x,-.584,1.133),.241,.031,gold,front)
        ell((x+.254,-.538,.689),.058,gold)
        for s in (-1,1):lantern((x+s*.835,-.421,.35),.22,power=17)
        light((x,-.728,1.103),48,'ffad57',1.04)
    smallstar(-1.238 if meet else -1.778,1.763 if meet else 1.486,1.003 if not home else .873,home or meet)
    if home or meet:
        fx=.787 if meet else .045
        fz=2.364 if meet else 2.027
        littlefly(fx,fz,.487 if meet else .396)
        for j in range(29):
            t=(j+.3)/29
            xx=fx+.264+(1.755 if meet else -.93)*t
            zz=fz-.548-.869*t+.154*sin(t*6.383)
            ell((xx,.309,zz),.016+.019*(1-t),mat('ffdf78',glow=2.871))
    else:
        shroom((.611,-.517,.29),.459)
        shroom((1.02,-.921,.274),.263)
        # A few lights deeper in the woods.
        for i in range(5):ell((1.741+.268*i,.851,1.84+.261*sin(i)),.042,mat('ffdf69',glow=4.99))
    light((.124,-3.85,5.353),162,'afc9ff',3.36,(0,0,.741))
    light((-.922,3.498,4.389),213,'87c5ff',2.189,(-1,0,.915))
    light((-2.821,-2.241,3.101),55,'ffd983',2,(-1.628,-.248,1.65))
if shot in ('star','friend','home'):
    paper_story()
    write_frame(shot)


# The six wings share the walkable floor and camera of the original lobby.
def wings():
    tones={'bakery':('ad4035','ffb977'),'baths':('307c85','a3ede9'),'hollow':('563554','c492ef'),'tea':('a5465c','ffc3cb'),'snow':('477590','93cdfd'),'moon':('333565','948fff')}
    rugtone,glow=tones[shot]
    sidewall()
    playcam()
    scene.cycles.samples=22 if final else 6
    if shot in ['bakery','tea']:roomlight()
    else:
        ambient('95acdb',.34)
        light((0,-3,5.4),265,glow,5,(0,1,.6))
        light((-3,2,4),126,'ffbf79',2,(0,1,1))
    rug((0,-1.315),5.71,3.017,rugtone)
    festoon((-5.1,2.8,3.75),(0,3.11,3.51),.52,9)
    festoon((0,3.11,3.51),(5.1,2.8,3.75),.52,9)
    for s in [-1,1]:
        pot((s*4.76,-2.72,0),.68,shade=rugtone,flowers=True)
        lantern((s*3.671,-3.117,.054),.303,power=23)
        window((3.657*s,3.606,2.401),.766,night=shot in ['hollow','bakery'])
        for k in [-1,1]:
            lantern((s*5.013,k*1.381,1.357),.233,power=12)
        light((s*2.02,1.267,3.631),91,glow,2.051,(s*.227,1.467,.378))
    def shelf(x,y,z,w):
        for s in [-1,1]:box((x+s*w*.396,y,z/2),(.131,.587,z),nut,.045)
        box((x,y,z-.073),(w,.965,.146),honey,.043)
    def cake(x,y,z,r):
        cyl((x,y,z+.026),r*1.26,.052,cream)
        for j in range(4):cyl((x,y,z+.096+j*.095),r,.105,cream if j%2 else 'e49854',.023)
        for j in range(7):
            a=j*tau/7
            xx=x+r*.717*cos(a);yy=y+r*.717*sin(a)
            ell((xx,yy,z+.478),(.079,.079,.093),red)
            ell((xx,yy,z+.554),(.056,.047,.024),'759238')
    def tree(x,y,snow=False):
        rod((x,y,0),(x,y,2.524),(.209,.093),dark)
        for i in range(3):
            h=1.126+i*.684;w=1.224-i*.258
            if snow:
                cyl((x,y,h),(w,.03),1.36,'316257',.164)
                cyl((x,y,h+.177),(w*.953,.049),1.377,'d7ecff',.151)
            else:
                for k in range(17):
                    a=tau*k/17
                    ell((x+w*.632*cos(a),y+w*.524*sin(a),h+rr(.361,.781)),(.426,.401,.381),choose(['f5839b','ffb2bd','ec6980','ffd9c7']))
    if shot=='bakery':
        hearth((-3.326,2.411,0),.21)
        for z in [1.82,2.51]:
            box((0,3.287,z),(3.71,.691,.12),oak)
            for k in range(9):
                x=(k-4)*.397
                cyl((x,3.23,z+.23),.154,.332,choose(['a13f2a','cf854b','9c3c42']),.041)
                cyl((x,3.23,z+.416),.172,.076,cream)
                box((x,3.078,z+.224),(.181,.024,.123),cream)
        for k in range(-6,7):
            x=k*.356;m=red if k%2 else cream
            box((x,3.024,3.197),(.359,1.051,.136),m,.052,(.251,0,0))
            ell((x,2.518,3.043),(.18,.093,.185),m)
        shelf(-.58,1.558,1.048,3.428)
        box((-.58,1.263,.488),(3.101,.31,.947),nut)
        for k in range(-4,5):box((-.58+k*.32,1.068,.503),(.317,.09,.874),oak)
        acorn((-.58,.977,.527),.286)
        cake(-1.458,1.533,1.048,.385)
        for j in range(2):
            for k in range(3):
                x=-.506+k*.526;y=1.326+j*.376
                ell((x,y,1.198),(.263,.177,.151),'bd672a')
                for d in [-1,0,1]:ell((x+.115*d,y,1.331-.018*abs(d)),(.018,.094,.012),'ffe6ac',(0,0,.435))
        shelf(3.832,1.864,.781,1.87)
        cake(3.562,1.842,.781,.374);pot((4.378,1.952,.781),.302,flowers=True)
    elif shot=='baths':
        skywindow(0,3.61,2.231,1.324)
        for x in [-3.72,0,3.72]:
            p=pivot((x,1.99,0));p.scale=(1.24 if not x else .83,.67,1)
            cyl((0,0,.582),1.579,1.153,oak,.121,P=p)
            for h in [.16,.858]:ring((0,0,h),1.568,.056,bronze,P=p)
            ring((0,0,1.134),1.469,.117,sand,P=p)
            cyl((0,0,1.137),1.413,.081,mat('50cdcd',.182,0,.36),P=p)
            for i in range(24):
                a=rr(0,tau);r=rr(.826,1.266)
                ell((r*cos(a),r*sin(a),1.159),rr(.039,.128),'deffff',P=p)
            for i in [-1,1]:ell((i*.58,.037,1.176),(.192,.268,.03),'76a861',P=p)
        for s in [-1,1]:pot((2.495*s,.989,0),.486,shade=teal,flowers=True)
        ell((0,1.681,1.364),(.363,.36,.36),mat('ffdaef',.17,.22,.49))
    elif shot=='hollow':
        bookcase();shelf(.002,1.54,.895,2.81)
        notebook((0,1.41,.906),1.074,.09)
        for x in [-1.96,1.96,3.87]:
            shroom((x,2.646,0),rr(.911,1.379))
            for j in range(6):shroom((x+rr(-.603,.604),rr(.952,1.627),.012),rr(.117,.439))
            light((x,1.681,1.002),52,'ff6b4c',.571)
        for j in range(3):
            x=-.974+j*.99
            if j==1:continue
            cyl((x,1.599,1.234),.224,.678,mat('63c2b4',glow=.632),.096)
            cyl((x,1.599,1.599),.151,.144,walnut)
        for i in range(64):
            ell((rr(-3,4),rr(1.153,3),rr(.512,3.68)),rr(.019,.052),mat('efed81',glow=4.052))
        smallstar(.013,2.561,.561,True)
    elif shot=='tea':
        skywindow(0,3.568,2.284,1.271)
        for s in [-1,1]:
            tree(s*3.214,2.383)
            cyl((1.728*s,1.23,.251),.569,.42,'bd485c',.145)
            ring((1.728*s,1.23,.277),.567,.029,brass)
            lantern((4.442*s,1.265,0),.343,power=14)
        shelf(0,1.76,.772,2.267)
        mug((-.652,1.576,.772),.202,'416556')
        mug((.64,1.576,.772),.202,'bc4c51')
        pot((0,1.909,.772),.297,flowers=True)
        for j in range(100):
            ell((rr(-4.34,4.34),rr(-2.77,2.92),.064),(.058,.029,.008),choose(['ffbecc','e8758b']),(0,0,rr(-2,2)))
    elif shot=='snow':
        hearth((.014,2.817,0))
        for s in [-1,1]:
            tree(s*3.562,2.47,True)
            for j in range(17):ell((s*rr(2.213,4.974),rr(.727,2.671),.089),(.442,.371,.263),'d9eafa')
        for k,r in enumerate([.623,.446]):
            z=.779+.862*k
            ell((1.985,1.203,z),r,'f3faff')
        ring((1.985,1.203,1.273),.319,.092,red)
        for s in [-1,1]:ell((1.985+s*.15,.803,1.739),.052,dark)
        rod((1.985,.843,1.605),(1.986,.471,1.602),(.108,.006),'eb6d2e')
        cyl((1.985,1.203,2.002),.466,.068,teal)
        cyl((1.985,1.203,2.161),.287,.316,teal,.043)
        for j in range(16):
            x=rr(-4.619,4.619)
            star((x,2.887,rr(1.79,3.528)),.106,mat('dbfaff',glow=1.43))
        shelf(-2.09,1.349,.724,1.21);mug((-2.16,1.32,.724),.326,red)
    elif shot=='moon':
        skywindow(0,3.662,2.282,1.553)
        bookcase()
        for x in [-2.466,-1.606,.922,2.875,3.812]:
            z=rr(2.34,3.31);r=rr(.136,.398)
            rod((x,1.88,z),(x,1.88,5),.009,brass)
            ell((x,1.88,z),r,mat(choose(['89bbee','ebb96e','c58adf']),glow=.463))
            ring((x,1.88,z),r*1.548,.027,gold,(.27,.28,0))
        for j in range(3):
            a=tau*j/3
            rod((.317,1.686,1.236),(.317+.717*cos(a),1.686+.712*sin(a),0),.065,honey)
        a=V((-.831,1.267,.91));b=V((1.271,1.94,1.951))
        rod(a,b,(.163,.337),teal)
        for t in [.145,.497,.909,.996]:
            v=a.lerp(b,t);rod(v,v+(b-a)*.044,.195+.172*t,brass)
        for j in range(17):star((rr(2.57,5),3.552,rr(.748,3.015)),.093,lamp)
        pot((3.712,1.454,0),.586,shade='746ca2',flowers=True)
if shot in ['bakery','baths','hollow','tea','snow','moon']:
    wings()
    with bpy.data.libraries.load(str(ROOT/'blender/models/Residents.blend'),link=False) as (src,dst):
        dst.objects=[name for name in src.objects if name.startswith(shot)]
    for obj in dst.objects:
        objects.link(obj)
    head=bpy.data.objects[shot+'Head']
    eyes=bpy.data.objects[shot+'Eyes']
    host=head.parent
    objects.link(host)
    side=-1 if shot=='snow' else 1
    host.location=(side*1.9,.66 if shot in ('bakery','moon') else .28,.03)
    host.rotation_euler.z=-side*.35
    host.scale=(.833,)*3
    eyes.parent=head
    eyes.location-=head.location
    head.rotation_euler.x=-.25
    write_frame(shot)
