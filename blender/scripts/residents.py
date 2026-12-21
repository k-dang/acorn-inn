"""Build the resident cast with Blender -b --factory-startup -P blender/scripts/residents.py.
Append -- portraits to render transparent portraits in dist/residents.
"""
import sys
from math import sin, cos, pi, exp, sqrt
from pathlib import Path
from functools import cache
import bpy
from mathutils import Vector, Euler

if not bpy.app.background:
    raise RuntimeError("Run in a disposable background session")
bpy.ops.wm.read_factory_settings(use_empty=True)
base = Path(__file__).resolve().parents[2]
scene = bpy.context.scene
mat = bpy.data.materials.new("Hand-painted fur")
mat.use_nodes = True
nodes = mat.node_tree.nodes
paint = nodes.new("ShaderNodeVertexColor")
paint.layer_name = "Coat"
shader = nodes.get("Principled BSDF")
shader.inputs["Roughness"].default_value = .76
mat.node_tree.links.new(paint.outputs[0], shader.inputs["Base Color"])

@cache
def rgb(hexcode):
    return Vector(tuple(((n/255+.055)/1.055)**2.4 for n in bytes.fromhex(hexcode)))

def point(x, depth, height):
    return Vector((x,-depth,height))

cream, ink, gold, blush = 'fff1d6','301c28','ffbb42','fa8985'
# Each mesh is a single moving part. Coordinates are in the cat's rest pose.
def part(name, pivot):
    global verts, faces, colors, origin, label
    verts, faces, colors = [], [], []
    origin, label = point(*pivot), name

def finish():
    mesh = bpy.data.meshes.new(label)
    mesh.from_pydata(verts, [], faces)
    mesh.shade_smooth()
    attr = mesh.color_attributes.new("Coat","FLOAT_COLOR","POINT")
    attr.data.foreach_set("color",[v for c in colors for v in (*c,1)])
    mesh.color_attributes.active_color = attr
    mesh.materials.append(mat)
    obj = bpy.data.objects.new(room+label, mesh)
    scene.collection.objects.link(obj)
    obj.parent = root
    obj.location = origin

def surface(fn,n,h):
    for j in range(h+1):
        row = len(verts)
        for i in range(n):
            p,c = fn(2*pi*i/n, j/h)
            verts.append(p-origin)
            colors.append(rgb(c) if isinstance(c,str) else c)
            if j:
                a,b = row+i,row+(i+1)%n
                faces.append((a-n,b-n,b,a))

def oval(c,pos,size,tilt=0,taper=0,n=14,h=9):
    center = point(*pos)
    rot = Euler((0,tilt,0)).to_matrix()
    def sample(u,v):
        z = -cos(pi*v)
        r = sin(pi*v)*(1-taper*z)
        p = Vector((cos(u)*r*size[0],sin(u)*r*size[1],z*size[2]))
        return center+rot@p, c(p) if callable(c) else c
    surface(sample,n,h)

def bead(c,x,d,z,r):
    oval(c,(x,d,z),(r,r,r),n=10,h=6)

def cord(c,path,r,n=8):
    pts = [point(*p) for p in path]
    def sample(u,v):
        i = round(v*(len(pts)-1))
        tangent = (pts[min(i+1,len(pts)-1)]-pts[max(i-1,0)]).normalized()
        b = tangent.cross(Vector((0,1,0))).normalized()
        a = b.cross(tangent)
        radius = r[i] if isinstance(r,list) else r
        return pts[i]+radius*(cos(u)*a+sin(u)*b), c[i] if isinstance(c,list) else c
    surface(sample,n,len(pts)-1)

def flower(x,d,z,r):
    for i in range(5):
        a = i*2*pi/5
        oval('ff9fb3',(x+r*.57*sin(a),d,z+r*.57*cos(a)),(r*.36,r*.26,r*.58),a,n=10,h=6)
    bead(gold,x,d+.03,z,r*.34)

def star(x,d,z,r):
    for i in range(5):
        a = i*2*pi/5
        oval(gold,(x+r*.41*sin(a),d,z+r*.41*cos(a)),(r*.32,.025,r*.68),a,.55,n=10,h=6)

def mushroom(x,d,z,r):
    oval(cream,(x,d,z),(r*.52,r*.52,r*.85),taper=.3)
    oval('d54832',(x,d,z+r*.63),(r,r,r*.64),taper=.32)
    for i in [-1,0,1]:
        bead(cream,x+i*r*.51,d+r*(.84 if i else .95),z+r*(.62 if i else .82),r*.15)

def fur(p):
    x,y,z = p
    c = rgb(coat)
    def patch(t,col):
        nonlocal c
        c = c.lerp(rgb(col),max(0,min(1,.5+t*24)))
    if room == 'tea':
        patch(.34-((x+.42)**2+(z-.38)**2), '594048')
        patch(.29-((x-.51)**2+(z-.28)**2), 'ee9851')
    if room == 'pip':
        patch(.115-z-abs(x)*1.48, cream)
        patch(-z-.07+.08*cos(7*x), cream)
    if room in ('bakery','hollow','snow'):
        for i in [-1,0,1]:
            patch(min(.048-abs(x-i*(.11+.18*z)),z-.21-.055*abs(i)), stripe)
        for k in range(2):
            patch(min(abs(x)-.47-.07*k,.032-abs(z+.09+k*.1-.38*(abs(x)-.45))),stripe)
    if room != 'moon':
        patch(-z-.165+.22*exp(-x*x/.024),cream if room!='baths' else 'fffaff')
    else:
        patch(.018-((x*.6)**2+(z+.17)**2),'514265')
    if y<0:
        c = c.lerp(rgb(blush),.56*exp(-((abs(x)-.376)**2/.009+(z+.115)**2/.002)))
    return c*(.88+.12*z)

def head():
    part('Head',(0,0,1.37))
    oval(fur,(0,0,1.37),(.71,.555,.54),taper=.135,n=80,h=46)
    for s in [-1,1]:
        ear = ('594048' if s<0 else 'ee9851') if room=='tea' else coat
        oval(ear,(s*.46,-.04,1.76),(.20,.156,.33),s*.34,.56,24,16)
        oval('cc7180' if room=='moon' else 'ff9b91',(s*.478,.061,1.79),(.121,.082,.225),s*.34,.52)
        if room in ('hollow','snow'):
            for j in range(2):
                oval(coat if not j else cream,(s*(.594-.045*j),.045,1.265-.106*j),(.085,.145,.182),s*(1.36+j*.45),.5)
        for j in range(2):
            cord('e3cee4' if room=='moon' else '714539',[(s*.395,.483,1.24-j*.04),(s*.56,.432,1.26-j*.069),(s*.74,.39,1.26-j*.104)],[.008,.007,.001])
    oval('fa9097' if room in ('moon','pip') else '783d39',(0,.557,1.244),(.055,.03,.034),taper=-.4)
    for s in [-1,1]:
        cord('ffccbc' if room=='moon' else ink,[(0,.55,1.234),(0,.543,1.199),(s*.032,.535,1.178),(s*.065,.53,1.18),(s*.094,.526,1.204)],[.01,.011,.011,.009,.004])
    if room=='bakery':
        oval(cream,(0,0,1.91),(.36,.33,.15))
        for i in [-1,0,1]:
            oval('fffbeb',(i*.238,0,2.042-.04*abs(i)),(.203,.294,.2),i*.26)
        oval('da3841',(.232,.309,1.956),(.084,.064,.099),.32,-.34)
        for i in [-1,1]:
            oval('488947',(.23+i*.035,.341,2.042),(.032,.024,.059),i*1.19)
    elif room=='baths':
        for i in range(5):
            oval('ffaca5',(-.455+.049*i,.244,1.77+.024*sin(pi*i/4)),(.049,.045,.135),(i-2)*.39)
        bead('fff9ed',-.36,.311,1.718,.059)
    elif room=='hollow':
        mushroom(.268,.14,1.905,.214)
        oval('82a63d',(.069,.184,1.939),(.07,.045,.156),-1.1,.46)
    elif room=='tea':
        for i in [-1,1]:
            oval('719548',(-.44+i*.13,.23,1.783),(.067,.052,.164),i*1.15,.35)
        flower(-.44,.287,1.76,.149)
        flower(-.266,.372,1.71,.082)
    elif room=='snow':
        oval('286e79',(0,0,1.83),(.455,.405,.285),.12)
        oval('57b4b0',(0,0,1.81),(.498,.45,.102))
        bead(cream,.104,0,2.144,.123)
    elif room=='pip':
        oval('f5bc5c',(0,-.05,1.834),(.782,.605,.07),-.07,n=36)
        oval('ffcf74',(0,-.052,1.928),(.417,.388,.274),-.07,n=32)
        oval('df4a47',(0,-.04,1.911),(.435,.402,.074),-.07,n=32)
        flower(-.35,.316,1.894,.144)
        for i in [-1,1]:
            oval('4c8e53',(-.342+i*.122,.278,1.97),(.053,.032,.134),i*1.15,.44)
    else:
        star(.427,.323,1.756,.132)
        star(.255,.414,1.70,.06)
        for s in [-1,1]:
            bead(gold,s*.59,.084,1.779,.045)
    finish()
    part('Eyes',(0,.50,1.391))
    for s in [-1,1]:
        if room=='snow':
            cord(ink,[(s*.135,.562,1.387),(s*.206,.552,1.356),(s*.279,.526,1.357),(s*.344,.493,1.399)],[.01,.023,.023,.009])
        else:
            x = s*.242
            oval(ink,(x,.516,1.391),(.119,.054,.136),n=20,h=14)
            oval(iris,(x,.535,1.383),(.102,.054,.116),n=20,h=14)
            oval('231722',(x,.56,1.406),(.071,.041,.096))
            bead('ffffff',x-.028,.597,1.458,.022)
            bead(cream,x+.041,.587,1.336,.009)
    finish()

def body():
    part('Body',(0,0,0))
    oval(jacket,(0,0,.586),(.434,.37,.441),taper=.18,n=28,h=18)
    for s in [-1,1]:
        oval(paw,(s*.206,.074,.139),(.161,.214,.14))
    oval(trim,(0,.012,.832),(.463,.401,.106))
    if room=='bakery':
        oval(cream,(0,.308,.51),(.284,.095,.314))
        for s in [-1,1]:
            oval(cream,(s*.19,.282,.699),(.043,.045,.19),s*.29)
        oval('df4954',(0,.406,.495),(.073,.02,.081),taper=-.36)
        oval('589538',(0,.412,.56),(.065,.019,.023))
    elif room=='baths':
        for i in range(9):
            a = (i-4)*.29
            bead('fff7eb',.398*sin(a),.37*cos(a),.736-.073*cos(a),.056)
        bead('77e8f3',0,.394,.611,.074)
    elif room=='tea':
        oval(trim,(0,0,.47),(.449,.39,.079))
        for s in [-1,1]:
            oval('bf3d5d',(s*.089,.387,.753),(.066,.049,.113),s*1.24)
        bead(gold,0,.424,.749,.048)
    elif room=='moon':
        star(0,.405,.717,.104)
        for i in range(5):
            star((i-2)*.148,.361-.024*(i-2)**2,.395+.052*(i%2),.042)
    elif room=='snow':
        oval(trim,(-.19,.356,.589),(.096,.059,.253),.21)
        for i in range(3):
            oval(cream,(-.23,.367,.398+i*.076),(.094,.056,.019),.22)
    else:
        for i in range(3):
            bead(gold,0,.366,.395+i*.15,.034)
    finish()
    part('Arms',(0,0,.74))
    for s in [-1,1]:
        oval(jacket,(s*.384,.159,.603),(.136,.161,.229),s*.18)
        reach = .242 if room in ('snow','tea') else .313
        oval(paw,(s*reach,.385,.504),(.119,.143,.119))
    if room=='tea':
        oval('fff4da',(0,.474,.545),(.244,.19,.142),taper=-.4)
        oval(cream,(0,.474,.655),(.227,.18,.039))
        oval('a35329',(0,.474,.68),(.194,.149,.017))
        oval('7d9c41',(.048,.483,.697),(.066,.026,.009))
        flower(0,.669,.546,.064)
    elif room in ('hollow','pip'):
        oval('b86832',(0,.49,.427),(.328,.202,.157),taper=-.29)
        for z in [.39,.45,.51]:
            oval('e09c4b',(0,.49,z),(.34,.216,.036))
        if room=='pip':
            for i in [-1,0,1]:
                x,d,z = .158*i,.55-.047*abs(i),.621-.055*abs(i)
                oval('f74240',(x,d,z),(.104,.097,.114),.2*i,-.33)
                for j in [-1,1]:
                    oval('65a534',(x+.034*j,d,z+.09),(.078,.044,.028),-.32*j)
                    bead('ffe5a3',x+.035*j,d+.09,z,.011)
        else:
            for i in [-1,1]:
                mushroom(.116*i,.511,.573+.041*i,.114)
    elif room=='bakery':
        oval('9b5230',(0,.5,.435),(.39,.235,.042))
        oval('eda04d',(0,.511,.54),(.274,.171,.127))
        for i in [-1,0,1]:
            oval('ffdb83',(i*.115,.617,.6),(.026,.041,.064),.5)
    elif room=='moon':
        barrel = [(-.41,.005,'35264e'),(-.41,.076,gold),(-.36,.076,gold),
                  (-.36,.055,'694445'),(-.22,.055,'694445'),(-.22,.09,gold),
                  (-.18,.09,gold),(-.18,.084,'72422a'),(.22,.121,'72422a'),
                  (.22,.145,gold),(.30,.145,gold),(.30,.123,'283359'),
                  (.32,.103,'4689ae'),(.33,0,'89ddec')]
        cord([c for x,r,c in barrel],[(x,.541,.532+x*.28) for x,r,c in barrel],
             [r for x,r,c in barrel],20)
    elif room=='baths':
        for i in range(2):
            oval(['e5fcfa','fff9ea'][i],(0,.481,.439+i*.138),(.309,.152,.086))
            oval('67cac9',(.148,.481,.439+i*.138),(.037,.155,.09))
    else:
        oval('c44437',(0,.477,.5),(.214,.175,.194))
        oval(cream,(0,.477,.627),(.185,.16,.041))
        oval('79372a',(0,.477,.653),(.154,.134,.019))
        for i in [-1,1]:
            bead(cream,i*.065,.469,.658,.044)
    finish()
    part('Tail',(0,-.236,.32))
    path, shades, radii = [], [], []
    for i in range(25):
        t = i/24
        path.append((.93*sin(t*2.01),-.236-.23*sin(pi*t),.32-.10*sin(t*pi)+.56*t*t))
        shades.append(paw if i>=20 else stripe if i//4%2 else coat)
        radii.append((.141 if room in ('snow','hollow') else .109)*min(1,sqrt((24-i)/4)))
    cord(shades,path,radii,14)
    finish()

cast = [
    ('bakery','Maple','ffb867','cc5826','8c5329','bf4333','ffda75'),
    ('baths','Pearl','fffaf5','c6dceb','419ddb','45b7b9','a2eee2'),
    ('hollow','Moss','b97a49','613b32','a0b746','587336','9fa942'),
    ('tea','Mallow','fff2da','ed8747','779c65','f08094','ffca6c'),
    ('snow','Fig','9a9baa','55556a','556378','266573','e4533b'),
    ('moon','Nova','302d50','5e5082','ffb922','49318a','8872ce'),
    ('pip','Pip','433941','776064','b2c653','388167','ee6146'),
]
roots = []
for i,(room,name,coat,stripe,iris,jacket,trim) in enumerate(cast):
    paw = '514472' if room=='moon' else cream
    root = bpy.data.objects.new(name,None)
    scene.collection.objects.link(root)
    root.location.x = (i-(len(cast)-1)/2)*2.25
    roots.append(root)
    head()
    body()

bpy.ops.export_scene.gltf(
    filepath=str(base/'web/assets/models/residents.glb'), export_format='GLB',
    export_materials='NONE', export_vertex_color='ACTIVE', export_all_vertex_colors=False,
    export_texcoords=False, export_animations=False, export_cameras=False,
)

def look(obj,target):
    obj.rotation_euler = (Vector(target)-obj.location).to_track_quat('-Z','Y').to_euler()

scene.world = bpy.data.worlds.new('Cream')
scene.world.color = (.64,.58,.54)
scene.render.engine = 'CYCLES'
scene.cycles.samples = 10
scene.cycles.use_denoising = True
scene.render.film_transparent = True
scene.view_settings.view_transform = 'Khronos PBR Neutral'
scene.render.resolution_x = 600
scene.render.resolution_y = 600
scene.render.resolution_percentage = 100
bpy.ops.object.camera_add(location=(2,-10,3.45))
cam = scene.camera = bpy.context.object
cam.data.type = 'ORTHO'
cam.data.ortho_scale = 2.65
look(cam,(.08,0,1.09))
for pos,w,size,color in [((-3,-4,6),450,4,(1,.88,.75)),((3,-3,3),200,4,(.8,.9,1)),((1,3,4),570,3,(1,.84,.63))]:
    bpy.ops.object.light_add(type='AREA',location=pos)
    light = bpy.context.object
    light.data.energy,light.data.size,light.data.color = w,size,color
    look(light,(0,0,1))
cam.data.ortho_scale = 16
scene.render.resolution_x = 3000
scene.render.resolution_y = 600
bpy.ops.wm.save_as_mainfile(filepath=str(base/'blender/models/Residents.blend'),compress=True)
if 'portraits' in sys.argv:
    cam.data.ortho_scale = 2.65
    scene.render.resolution_x = 600
    for obj in roots:
        obj.location.x = 0
        for other in roots:
            for child in other.children:
                child.hide_render = other!=obj
        scene.render.filepath = str(base/'dist/residents'/f'{obj.name}.png')
        bpy.ops.render.render(write_still=True)
