"""Silver-shaded shorthair. Execute in a cleared Blender scene."""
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
def ball(name,pos,radii,shade,hairs=4000):
    def fn(u,t):
        a=tau*u;l=(t-.5)*pi
        x=cos(l)*sin(a);y=-cos(l)*cos(a);z=sin(l)
        return tuple(p+d*r for p,d,r in zip(pos,(x,y,z),radii)),shade(x,y,z)
    surface(name,fn,n=64,h=42,hairs=hairs)
def flank(x,y,z):
    return mix(cream,silver,.45+.52*y+.14*z+.14*sin(15*z+3*y)*abs(x))
def belly(x,y,z):return mix(cream,silver,.14+.25*y+.14*z)
ball('Haunches',(0,.24,.85),(.705,.67,.85),flank,13000)
ball('Bib',(0,-.06,1.23),(.612,.601,.772),belly,8500)
for s in (-1,1):
    ball('Hock',(s*.483,.07,.499),(.332,.493,.485),flank)
    ball('Hind mitten',(s*.555,-.24,.146),(.212,.324,.145),belly,1400)
    ball('Foreleg',(s*.264,-.402,.688),(.216,.235,.607),belly)
    ball('Velvet paw',(s*.264,-.536,.155),(.229,.301,.156),belly,1400)
    for dx in (-.07,.07):
        line('Toe crease',[(s*.264+dx,-.812,.104),(s*.264+dx,-.823,.168),(s*.264+dx,-.773,.246)],.005,material('Taupe',(.51,.455,.41)),[.04,1,.02])
def plume(u,t):
    a=tau*u;b=.18-2.38*t
    r=(.146+.041*sin(pi*t))*min(1,sqrt(max(0,1-max(0,(t-.92)/.08)**2)))
    return ((.08+(.93+r*cos(a))*cos(b),.14+(1.154+r*cos(a))*sin(b),.176+r*sin(a)+.013*cos(b*2)+.021*t),mix(silver,gray,.98*g(sin(18*t+.42)*1.61)+max(0,(t-.875)*10)))
# Arc around the right flank, ending beside the front feet.
surface('Ringed tail',plume,n=48,h=146,hairs=8500)
def width(z):
    return .864*(1-.102*z+.045*g((z+.32)*3))
def relief(x,z):
    return (.160*g((abs(x)-.155)/.207)*g((z-1.862)/.16)
           +.143*g(x/.142)*g((z-1.984)/.186)
           +.096*g(x/.29)*g((z-1.702)/.114)
           -.045*g((abs(x)-.34)/.206)*g((z-2.115)/.118))
def front(x,z):
    k=(z-2.095)/.682
    return -.296-.683*sqrt(max(0,1-k*k-(x/width(k))**2))-relief(x,z)
def face(u,t):
    a=tau*u;l=(t-.5)*pi
    k=sin(l);x=width(k)*sin(a)*cos(l);y=-cos(a)*cos(l);z=2.095+.682*k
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
        col=mix(col,gray,(shadow+1.54*stripe+1.58*cheek)*min(1,-y*6))
    return (x,-.296+.683*y-relief(x,z)*min(1,max(0,-y*4)),z),col
surface('Mask',face,n=256,h=152,hairs=29000)
for s in (-1,1):
    def ear(u,t):
        a=tau*u
        q=1-t
        r=(1-t**1.34)**.69
        x=.501+.201*t+.314*sin(a)*r
        z=2.29+.71*t-.061*sin(a)*r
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
        x=.353+.209*t
        w=max(0,1-t*t)**.72
        z=2.13+.033*t+w*(-.113+.194*v)
        y=front(x,z)-.014-.066*w*4*v*(1-v)
        return (s*x,y,z)
    def iris(u,v):
        t=u*2-1
        x,y,z=lid(t,v)
        dz=z-2.149
        dx=abs(x)-.337
        r=sqrt((dx/.148)**2+(dz/.157)**2)
        pupil=sqrt((dx/.092)**2+(dz/.122)**2)
        amber=mix((.45,.34,.082),(.123,.144,.038),v+.09*sin(math.atan2(dx,dz)*43))
        col=mix(amber,(.011,.009,.008),max((r-.79)*6,(1.04-pupil)*13,(v-.8)*5))
        return (x,y,z),col
    surface('Iris',iris,eye,96,48,0,False,s<0)
    for v in (0,1):
        pts=[lid(i/12,v) for i in range(-12,13)]
        line('Kohl',pts,.018 if v else .011,ink,[.52+.6*sin(pi*i/24) for i in range(25)])
    for t,v,r in ((-.18*s,.66,.019),(.103*s,.49,.007)):
        x,y,z=lid(t,v)
        ell('Catchlight',(x,y-.004,z),(r,.008,r),shine)
    for j in range(4):
        x=.22+.03*(j%2)
        z=1.91-j*.033
        y=front(x,z)
        line('Whisker',[(s*x,y,z),(s*.423,y-.053,z+.035),(s*.751,y-.025,z+.052-j*.023),(s*(1.10-j*.044),y+.048,z+.10-j*.067)],.0036,white,[1,.84,.62,.01])
    pts=[]
    for x,z in ((0,1.834),(.077,1.794),(.144,1.787),(.202,1.8)):
        pts.append((s*x,front(x,z)-.007,z))
    line('Mouth',pts,.009,ink,[.94,.82,.56,.01])
def nose(u,v):
    t=2*u-1
    x=.103*t*(.18+.82*v)**.7
    z=1.89+.088*v+.012*t*t
    return (x,front(x,z)-.013-.031*(1-t*t)*sin(pi*v),z),mix((.064,.033,.022),(.453,.181,.113),min(1,v*4,(1-v)*6,(1-abs(t))*7))
surface('Nose',nose,down,40,20,0,False)
line('Philtrum',[(0,front(0,z)-.013,z) for z in (1.91,1.865,1.834)],.009,ink)
for s in (-1,1):
    x=.065*s;z=1.943
    ell('Nostril',(x,front(x,z)-.025,z),(.017,.008,.01),ink)


