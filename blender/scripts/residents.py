"""Build the resident cast with Blender -b --factory-startup -P blender/scripts/residents.py.
Append -- portraits to render transparent portraits in dist/residents.
"""
import sys
from math import sin, cos, pi, tau, exp, sqrt
from pathlib import Path
from functools import cache
import bpy
from mathutils import Vector, Euler

base = Path(__file__).resolve().parents[2]

@cache
def rgb(hexcode):
    return Vector(tuple(((n/255+.055)/1.055)**2.4 for n in bytes.fromhex(hexcode)))

def point(x, depth, height):
    return Vector((x,-depth,height))

cream, ink, gold, blush = 'fff1d6','301c28','ffbb42','fa8985'
# Each mesh is a single moving part. Coordinates are in the character's rest pose.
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
    root.users_collection[0].objects.link(obj)
    obj.parent = root
    obj.location = origin
    return obj

def surface(fn,n,h,wrap=True,poles=()):
    width = n if wrap else n+1
    for j in range(h+1):
        row = len(verts)
        # A ring that closes to a point needs one vertex and a fan of triangles.
        for i in range(1 if j in poles else width):
            p,c = fn(tau*i/n if wrap else i/n, j/h)
            verts.append(p-origin)
            colors.append(rgb(c) if isinstance(c,str) else c)
        if j:
            for i in range(n):
                k = (i+1)%width
                if j-1 in poles:
                    faces.append((prev,row+k,row+i))
                elif j in poles:
                    faces.append((prev+i,prev+k,row))
                else:
                    faces.append((prev+i,prev+k,row+k,row+i))
        prev = row

def oval(c,pos,size,tilt=0,taper=0,n=14,h=9,face=False):
    center = point(*pos)
    rot = Euler((0,tilt,0)).to_matrix()
    def sample(u,v):
        if face:
            # Concentrate the existing vertices along the white blaze and stripes.
            u -= .48*cos(u)
            v -= .03*sin(tau*(v-.5))
        z = -cos(pi*v)
        r = sin(pi*v)*(1-taper*z)
        p = Vector((cos(u)*r*size[0],sin(u)*r*size[1],z*size[2]))
        return center+rot@p, c(p) if callable(c) else c
    surface(sample,n,h,poles=(0,h))

def bead(c,x,d,z,r):
    oval(c,(x,d,z),(r,r,r),n=10,h=6)

def panel(c,pos,size,yaw=0,pitch=0,roll=0):
    """Rounded rectangular solids for covers, pages and leatherwork."""
    rot = Euler((pitch,roll,yaw)).to_matrix()
    center = point(*pos)
    profile = [(0,-1),(.92,-1),(1,-.65),(1,.65),(.92,1),(0,1)]
    def edge(t):
        return abs(t)**.23 if t>0 else -abs(t)**.23
    def sample(u,v):
        r,d = profile[round(v*(len(profile)-1))]
        p = point(size[0]*r*edge(cos(u)),size[1]*d,size[2]*r*edge(sin(u)))
        return center+rot@p, c
    surface(sample,20,len(profile)-1,poles=(0,len(profile)-1))

def cord(c,path,r,n=8):
    pts = [point(*p) for p in path]
    def sample(u,v):
        i = round(v*(len(pts)-1))
        tangent = (pts[min(i+1,len(pts)-1)]-pts[max(i-1,0)]).normalized()
        b = tangent.cross(Vector((0,1,0))).normalized()
        a = b.cross(tangent)
        radius = r[i] if isinstance(r,list) else r
        return pts[i]+radius*(cos(u)*a+sin(u)*b), c[i] if isinstance(c,list) else c
    poles = [i for i,radius in enumerate(r) if radius==0] if isinstance(r,list) else ()
    surface(sample,n,len(pts)-1,poles=poles)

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

def basket():
    oval('eab46c',(0,.515,.433),(.309,.187,.085),n=18,h=6)
    for s in (-1,1):
        oval('67953a',(s*.206,.477,.512),(.083,.071,.096),s*.91,.4,10,6)
        if room=='hollow':
            oval('94b94e',(s*.206,.565,.50),(.08,.054,.049),s*.85,.38,10,6)

    def frame(u,z):
        t = (z-.282)/.223
        rx,ry = .208+.119*t+.023*sin(pi*t), .127+.081*t+.015*sin(pi*t)
        normal = Vector((ry*sin(u),-rx*cos(u),0)).normalized()
        return point(rx*sin(u),.51+ry*cos(u),z), normal

    # Twelve uprights alternate over and under the two broad willow bands.
    def band(z,width,height,color,phase=0):
        def strand(u,v):
            p,normal = frame(u,z+height*sin(tau*v))
            offset = .004+width*cos(tau*v)+.008*phase*cos(6*u)
            return p+normal*offset, color
        surface(strand,36 if phase else 24,6)

    oval('9f4f22',(0,.51,.393),(.294,.186,.116),taper=-.32,n=24,h=8)
    for i in range(12):
        def cane(a,t):
            z = .298+.194*t
            p,normal = frame(tau*i/12,z)
            side = Vector((-normal.y,normal.x,0))
            weave = .012-.011*cos((z-.353)*pi/.075)*(-1)**i
            return p+.03*side*sin(a)+normal*(weave+.011*cos(a)), 'f2b462' if i%2 else 'df9248'
        surface(cane,6,4)
    band(.302,.019,.016,'c8742d')
    band(.353,.021,.039,'d78031',1)
    band(.428,.021,.039,'e69441',-1)
    band(.496,.032,.03,'f6ae4e')
    arch = [i*pi/16 for i in range(17)]
    cord('d4893c',[(.30*cos(a),.552-.111*sin(a),.48+.337*sin(a)) for a in arch],.022)

def fur(p):
    x,y,z = p
    c = rgb(coat)
    softness = 11 if room in ('pip','hollow') else 24
    def patch(t,col):
        nonlocal c
        c = c.lerp(rgb(col),max(0,min(1,.5+t*softness)))
    if room == 'tea':
        patch(.34-((x+.42)**2+(z-.38)**2), '594048')
        patch(.29-((x-.51)**2+(z-.28)**2), 'ee9851')
    if room in ('bakery','hollow','snow'):
        for i in [-1,0,1]:
            patch(min(.048-abs(x-i*(.11+.18*z)),z-.21-.055*abs(i)), stripe)
        for k in range(2):
            patch(min(abs(x)-.47-.07*k,.032-abs(z+.09+k*.1-.38*(abs(x)-.45))),stripe)
    if room == 'pip':
        patch(max(.171*exp(-x*x/.011)-.055,.08*cos(7*x)-.07)-z,cream)
    elif room != 'moon':
        patch(-z-.165+.22*exp(-x*x/.024),cream if room!='baths' else 'fffaff')
    else:
        patch(.018-((x*.6)**2+(z+.17)**2),'514265')
    if y<0:
        c = c.lerp(rgb(blush),.56*exp(-((abs(x)-.376)**2/.009+(z+.115)**2/.002)))
    return c*(.88+.12*z)

def head():
    part('Head',(0,0,1.37))
    oval(fur,(0,0,1.37),(.71,.555,.54),taper=.135,n=80,h=46,face=room in ('pip','hollow'))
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
        basket()
        if room=='pip':
            for i in [-1,0,1]:
                x,d,z = .166*i,.588-.065*abs(i),.60-.049*abs(i)
                oval('f74240',(x,d,z),(.104,.097,.114),.2*i,-.33)
                for j in [-1,1]:
                    oval('65a534',(x+.034*j,d,z+.09),(.078,.044,.028),-.32*j)
                    bead('ffe5a3',x+.035*j,d+.09,z,.011)
        else:
            for i in [-1,1]:
                mushroom(.115*i,.534-.018*i,.551+.033*i,.120)
    elif room=='bakery':
        oval('9b5230',(0,.5,.435),(.39,.235,.042))
        oval('eda04d',(0,.511,.54),(.274,.171,.127))
        for i in [-1,0,1]:
            oval('ffdb83',(i*.115,.617,.6),(.026,.041,.064),.5)
    elif room=='moon':
        barrel = [(-.41,0,'35264e'),(-.41,.076,gold),(-.36,.076,gold),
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

def tabby(p):
    x,_,z = p
    c = rgb('ffba88')
    for i in (-1,0,1):
        band = (x-i*(.112+.19*z))/(.026+.049*max(0,z))
        c = c.lerp(rgb('ce6336'),exp(-band**2)*min(1,max(0,(z-.106-.03*abs(i))*4.3)))
    blaze = -.188+.26*exp(-x*x/.019)+.035*abs(x)
    c = c.lerp(rgb('fff3da'),max(0,min(1,.5+(blaze-z)*16)))
    return c.lerp(rgb('fd8776'),.50*exp(-((abs(x)-.42)**2/.014+(z+.102)**2/.003)))

def fable_eyes():
    # Fit the gold irises and the closed lids to the same tapered cheek.
    def depth(x,z):
        y = z/.55
        return .552*sqrt(1-y*y-(x/(.73*(1-.14*y)))**2)*(1-.14*y)
    part('Eyes',(0,0,1.425))
    lids = set()
    for s in (-1,1):
        def eye(u,v):
            a = 2*u-1
            x = .264*s+.138*a
            top = .079-.016*a*a-.01*a*s
            z = top-(.009+.20*(1-a*a)**.65)*(1-v)
            d = depth(x,z)+.009+.021*(1-a*a)*4*v*(1-v)
            shade = rgb('e2d478').lerp(rgb('746033'),v)
            pupil = ((a+.055*s)/.54)**2+((z-.027)/.121)**2
            c = rgb('332029').lerp(shade,min(1,max(0,(pupil-.92)*6)))
            return point(x,d,1.425+z), c
        surface(eye,26,18,wrap=False)
        for v,r in ((0,.007),(1,.013)):
            path = []
            for i in range(21):
                x,y,z = eye(i/20,v)[0]
                path.append((x,-y+.002,z))
            start = len(verts)
            cord('482728',path,r,6)
            if v==1:
                lids.update(range(start,len(verts)))
        for offset,z,r in ((-.032,.023,.018),(.017,-.011,.008)):
            x = s*.258+offset
            bead('fffcf1',x,depth(x,z)+.03,1.425+z,r)
    eyes = finish()
    eyes.shape_key_add(name='Basis')
    blink = eyes.shape_key_add(name='Blink')
    blink.value = 0
    for i,v in enumerate(blink.data):
        x,y,z = v.co
        u = (abs(x)-.264)/.138
        lid = -.046+.035*u*u
        # Move the upper rim intact, and tuck the glints and iris under the fur.
        if i in lids:
            v.co = point(x,-y+depth(x,lid)-depth(x,.071),lid+z-.071)
        else:
            v.co = point(x,depth(x,lid)-.006,lid)

def storybook():
    part('Book',(0,.57,.55))
    for s in (-1,1):
        panel('215b4b',(s*.18,.559,.549),(.192,.021,.20),s*.38,.13)
        panel('e9c685',(s*.18,.566,.558),(.184,.032,.19),s*.34,.13)
        panel('fff4cf',(s*.18,.574,.566),(.182,.027,.194),s*.30,.13)
        panel('216f5e',(s*.186,.613,.537),(.195,.023,.205),s*.29,.13)
    # The star and firefly from the cover of Two Little Lights.
    star(.172,.66,.556,.084)
    bead('ffcd53',-.177,.647,.493,.038)
    for s in (-1,1):
        oval(cream,(-.175+s*.038,.656,.563),(.024,.022,.054),s*.71,n=10,h=6)
    cord('184c42',[(0,.644,.32),(0,.65,.34),(0,.697,.73),(0,.697,.746)],[.013,.034,.034,.013],12)
    for z in (.381,.675):
        d = .65+.12*(z-.34)
        cord('ffca62',[(0,d,z),(0,d+.002,z+.021)],.036,12)
    panel('c44835',(.094,.587,.302),(.027,.01,.071),.24,.11,-.14)
    finish()

def fable():
    part('Head',(0,0,1.425))
    oval(tabby,(0,0,1.425),(.73,.552,.55),taper=.14,n=80,h=48,face=True)
    for s in (-1,1):
        oval('ffa974',(s*.473,-.063,1.83),(.192,.147,.335),s*.31,.57,24,16)
        oval('ff9382',(s*.489,.044,1.864),(.125,.076,.226),s*.31,.52,18,12)
        for i in (0,1):
            z = 1.291-.052*i
            cord('804833',[(s*.38,.48,z),(s*.526,.442,z+.01-.019*i),(s*.736,.375,z-.009-.059*i)],[.008,.007,.002])
        cord('57302b',[(0,.559,1.27),(0,.544,1.232),(s*.044,.536,1.214),(s*.091,.525,1.189)],[.009,.01,.008,.003])
    oval('87462d',(0,.549,1.279),(.063,.031,.037),taper=-.43)
    finish()
    fable_eyes()

    part('Body',(0,0,0))
    yellow = 'ffb530'
    profile = [(0,.2),(.417,.2),(.45,.208),(.462,.23),(.457,.29),(.414,.59),(.397,.749),(.359,.854),(0,.898)]
    def coat_panel(u,v):
        r,z = profile[round(v*(len(profile)-1))]
        return point(r*sin(u),.85*r*cos(u),z), 'e68b24' if z<.23 else yellow
    surface(coat_panel,36,len(profile)-1,poles=(0,len(profile)-1))
    oval('eb9028',(0,-.033,.812),(.478,.417,.121),n=28)
    oval('ffc04a',(0,-.035,.851),(.488,.444,.119),n=32)
    cord('db8024',[(0,.389,.236),(0,.357,.57),(0,.342,.764)],.011)
    for i in range(3):
        bead('824023',.014,.384-.016*i,.331+.156*i,.035)
    for s in (-1,1):
        oval(cream,(s*.211,.109,.129),(.151,.212,.132))
        for i in (-1,0,1):
            oval(cream,(s*.211+i*.066,.26,.095),(.059,.067,.063),n=10,h=6)
        cord(cream,[(s*.083,.391,.848),(s*.112,.401,.752),(s*.11,.399,.674)],.013)
        bead('a05925',s*.11,.399,.674,.024)
    finish()

    for s,side in ((-1,'L'),(1,'R')):
        x = s*.397
        part('Paw'+side,(x,.113,.758))
        oval(yellow,(x,.113,.60),(.14,.144,.229),taper=.07,n=18,h=12)
        oval('e58122',(x,.113,.436),(.144,.147,.044))
        oval('ffbe43',(x,.113,.46),(.146,.148,.037))
        oval(cream,(x,.126,.338),(.119,.121,.135))
        arm = finish()
        arm.rotation_euler = Euler((-1.19,s*.087,0),'YZX')
    part('Tail',(0,-.24,.32))
    path, shades, radii = [], [], []
    for i in range(37):
        t = i/36
        path.append((.864*sin(1.82*t),-.24-.118*sin(pi*t),.32-.116*sin(pi*t)+.472*t**3))
        shades.append(rgb('ffa35f').lerp(rgb('bc481e'),.5+.49*cos(t*8*pi)))
        radii.append(.123*sqrt(1-max(0,(i-33)/3)**2))
    cord(shades,path,radii,14)
    finish()
    storybook()

def traveller_eyes(x,d,z,r,color):
    part('Eyes',(0,d,z))
    for s in (-1,1):
        oval(ink,(s*x,d,z),(.88*r,.49*r,1.09*r),n=18,h=12)
        oval(color,(s*x,d+.21*r,z-.04*r),(.735*r,.40*r,.905*r),n=16,h=10)
        oval('302031',(s*x,d+.37*r,z+.13*r),(.59*r,.31*r,.756*r))
        bead('fffdf6',s*x-.245*r,d+.645*r,z+.411*r,.173*r)
        bead(cream,s*x+.24*r,d+.601*r,z-.316*r,.071*r)
    finish()

def clover():
    honey, white, pine = 'ffd598','fff3d8','246658'
    part('Head',(0,0,1.265))
    oval(honey,(0,0,1.265),(.61,.499,.526),taper=.13,n=36,h=24)
    for s in (-1,1):
        # One ear leans out around the brim of the post cap.
        tilt = -.41 if s<0 else .22
        x,z = (-.371,1.97) if s<0 else (.316,2.025)
        oval(honey,(x,-.076,z),(.17,.145,.502),tilt,-.13,20,14)
        oval('fa9985',(x,.006,z+.023),(.11,.082,.383),tilt,-.12,18,12)
        oval(white,(s*.091,.461,1.147),(.166,.083,.128),s*.17)
        oval('ff9e83',(s*.343,.411,1.164),(.086,.032,.046),-s*.14)
        cord('794033',[(0,.554,1.15),(s*.028,.547,1.122),(s*.064,.543,1.128)],[.009,.01,.003])
    oval('ae5847',(0,.539,1.178),(.057,.029,.036),taper=-.4)
    oval(pine,(0,.036,1.68),(.433,.398,.109),n=24)
    oval('378877',(0,.023,1.752),(.465,.432,.169),-.052,.12,28,12)
    oval('174f49',(0,.327,1.653),(.396,.24,.042),n=26)
    oval('1e6154',(0,.303,1.672),(.404,.249,.037),n=26)
    for s in (-1,1):
        oval(gold,(s*.043,.454,1.765),(.044,.019,.047),s*.86)
    bead('ffde6d',0,.455,1.811,.046)
    cord(gold,[(0,.463,1.766),(.014,.452,1.697)],.011)
    finish()
    traveller_eyes(.224,.462,1.282,.113,'9b5837')

    part('Body',(0,0,0))
    oval(honey,(0,-.012,.522),(.429,.365,.489),taper=.22,n=24,h=16)
    oval(white,(0,.155,.477),(.338,.258,.395),taper=.16,n=20,h=14)
    oval(white,(-.34,-.283,.33),(.182,.174,.186))
    for s in (-1,1):
        oval(honey,(s*.24,.108,.141),(.186,.253,.144),s*.08)
        for i in (-1,0,1):
            oval(white,(s*.248+i*.073,.303,.101),(.068,.073,.067),n=10,h=6)
        oval(honey,(s*.417,.109,.558),(.131,.171,.27),s*.28)
    oval(pine,(0,0,.745),(.478,.392,.127),n=24)
    oval('388d78',(0,.015,.792),(.488,.404,.095),n=24)
    cord('874126',[(-.31,.15,.759),(-.215,.313,.673),(-.074,.398,.605),(.214,.391,.453)],.044)
    panel('9a4526',(.201,.372,.407),(.259,.118,.196),-.17,roll=.093)
    panel('cd6931',(.217,.473,.474),(.269,.045,.128),-.17,roll=.093)
    panel(white,(.23,.515,.438),(.165,.019,.099),-.17,roll=.093)
    cord('e1b277',[(.073,.512,.539),(.233,.544,.432),(.384,.559,.511)],.009)
    bead('c93034',.233,.552,.432,.044)
    oval(white,(-.375,.289,.527),(.121,.119,.144),-.27)
    oval(white,(.397,.356,.588),(.113,.155,.104),.27)
    finish()

def pebble():
    aqua, deep, pearl = '91d8d7','4496a2','fff4d8'
    def spots(p):
        x,y,z = p
        x = abs(x)
        c = rgb(aqua)
        if y<0:
            for i in range(3):
                t = (x-.421-.044*i)**2+(z-.24+.061*i)**2
                c = c.lerp(rgb(deep),max(0,min(.92,1.4-810*t)))
            c = c.lerp(rgb(blush),.83*exp(-((x-.393)**2/.009+(z+.106)**2/.0026)))
        return c
    part('Head',(0,0,1.184))
    oval(spots,(0,0,1.184),(.657,.545,.542),taper=.112,n=56,h=32,face=True)
    for s in (-1,1):
        oval(pearl,(s*.104,.481,1.065),(.183,.117,.144),s*.073,n=18,h=12)
        cord('704041',[(0,.593,1.081),(s*.036,.593,1.038),(s*.079,.582,1.041)],[.009,.01,.004])
        for i in (-1,0,1):
            x,z = .159+.016*abs(i),1.065+.039*i
            bead('a77458',s*x,.585,z,.012)
            cord('4e4952',[(s*x,.58,z),(s*.383,.564,z+.044*i),(s*(.627-.04*abs(i)),.49,z+.091*i-.034)],[.008,.007,.002],6)
    oval('443345',(0,.592,1.11),(.073,.046,.051),taper=-.4)
    bead('ffe4cd',-.022,.632,1.128,.01)
    # Fluted shell comb and a daisy from the tide garden.
    for i in range(-2,3):
        angle = i*.384-.48
        oval('ff9d92' if i%2 else 'ffb695',(-.337+.149*sin(angle),.338,1.509+.149*cos(angle)),
             (.065,.069,.189),angle,-.24,12,8)
    bead('fff5df',-.342,.418,1.514,.067)
    for i in range(5):
        a = i*tau/5
        oval(pearl,(-.213+.062*sin(a),.379,1.573+.062*cos(a)),(.035,.029,.062),a,n=10,h=6)
    bead(gold,-.213,.419,1.573,.042)
    finish()
    traveller_eyes(.25,.502,1.221,.115,'317c88')

    part('Body',(0,0,0))
    oval(aqua,(0,-.084,.476),(.541,.518,.483),taper=.21,n=28,h=18)
    oval(pearl,(0,.157,.452),(.435,.331,.446),taper=.21,n=26,h=16)
    for s in (-1,1):
        oval(deep,(s*.474,-.325,.161),(.148,.224,.332),s*1.23,-.14)
        oval('72c4c9',(s*.497,.197,.504),(.143,.156,.364),-s*.57,.17,18,12)
        for i in (-1,0,1):
            oval('80cfd1',(s*(.637+i*.057),.247,.27+.037*i),(.061,.098,.123),-s*.57,n=12,h=8)
    finish()

def dusk():
    plum, violet, lilac, down = '693f79','875494','bc86c0','fff0cf'
    part('Head',(0,0,1.283))
    oval(plum,(0,0,1.283),(.664,.534,.572),taper=.065,n=42,h=26)
    for s in (-1,1):
        oval(plum,(s*.432,-.061,1.663),(.179,.178,.34),s*.479,.68,18,12)
        oval(violet,(s*.458,.022,1.716),(.097,.101,.205),s*.497,.52)
        oval(lilac,(s*.242,.32,1.301),(.358,.204,.395),s*.13,n=24,h=16)
        oval(down,(s*.248,.369,1.279),(.321,.197,.357),s*.13,n=24,h=16)
        oval('f89781',(s*.386,.512,1.131),(.078,.036,.049))
        # Brass wire rims curve back around the facial discs.
        def rim(u,v):
            r = .236+.025*cos(tau*v)
            x = .257*s+r*cos(u)
            return point(x,.636-.354*x*x+.025*sin(tau*v),1.298+r*sin(u)), 'ffc153'
        surface(rim,36,8)
        cord('cd712a',[(s*.496,.55,1.303),(s*.56,.467,1.308),(s*.618,.31,1.315),(s*.62,.118,1.315)],.019)
        bead(gold,s*.501,.546,1.303,.035)
        for i in range(2):
            oval('af79bb',(s*(.096+.085*i),.304-.073*i,1.731+.027*i),(.035,.03,.089),s*.4,.42,n=10,h=6)
    cord(gold,[(-.049,.632,1.33),(0,.651,1.355),(.049,.632,1.33)],.022)
    oval(lambda p: rgb('df721e').lerp(rgb('ffcd45'),.5+3.8*p.z),
         (0,.585,1.174),(.075,.112,.128),taper=-.55,n=20,h=12)
    finish()
    traveller_eyes(.257,.546,1.302,.144,'c97828')

    part('Body',(0,0,0))
    oval(plum,(0,-.03,.608),(.563,.442,.531),taper=.11,n=28,h=18)
    oval(down,(0,.179,.543),(.441,.318,.408),taper=.13,n=24,h=16)
    for i in (-1,0,1):
        for j in (0,1):
            x = .17*i*(1-.22*j)
            d = .497-.024*abs(i)-.006*j
            z = .562-.13*j
            cord('e6ae78',[(x-.048,d+.012*i,z),(x,d,z-.037),(x+.048,d-.012*i,z)],[.006,.022,.006],6)
    for s in (-1,1):
        for i in (-1,0,1):
            oval('ffa839',(s*.241+i*.087,.191,.101),(.082,.178,.09),n=12,h=8)
        for i in (0,1,2):
            oval(violet if i%2 else plum,(s*(.519+.039*i),.155-.091*i,.503+.023*i),
                 (.122,.146,.331),-s*.433,-.36,16,10)
        oval('935e9f',(s*.491,.183,.674),(.164,.149,.204),s*.344,-.15,18,12)
        for i in (-1,0,1):
            oval(lilac,(s*(.482+.064*i),.317-.025*abs(i),.621+.035*abs(i)),(.032,.026,.051),s*.34,-.4,10,6)
    star(0,.475,.748,.097)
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
def build_cast(scene):
    global mat, root, room, coat, stripe, iris, jacket, trim, paw
    mat = bpy.data.materials.new("Hand-painted fur")
    mat.use_nodes = True
    nodes = mat.node_tree.nodes
    paint = nodes.new("ShaderNodeVertexColor")
    paint.layer_name = "Coat"
    shader = nodes.get("Principled BSDF")
    shader.inputs["Roughness"].default_value = .76
    mat.node_tree.links.new(paint.outputs[0], shader.inputs["Base Color"])

    roots = []
    def character(name):
        obj = bpy.data.objects.new(name,None)
        scene.collection.objects.link(obj)
        roots.append(obj)
        return obj

    for room,name,coat,stripe,iris,jacket,trim in cast:
        paw = '514472' if room=='moon' else cream
        root = character(name)
        head()
        body()
    for room,model in [('fable',fable),('clover',clover),('pebble',pebble),('dusk',dusk)]:
        root = character(room.title())
        model()
    for i,obj in enumerate(roots):
        obj.location.x = (i-(len(roots)-1)/2)*2.25
    return roots

def export_cast():
    bpy.ops.export_scene.gltf(
        filepath=str(base/'web/assets/models/residents.glb'), export_format='GLB',
        use_active_scene=True, export_materials='NONE', export_vertex_color='ACTIVE',
        export_all_vertex_colors=False, export_texcoords=False, export_animations=False,
        export_cameras=False,
    )

def look(obj,target):
    obj.rotation_euler = (Vector(target)-obj.location).to_track_quat('-Z','Y').to_euler()

def studio(scene, count):
    scene.world = bpy.data.worlds.new('Cream')
    scene.world.color = (.64,.58,.54)
    scene.render.engine = 'CYCLES'
    scene.cycles.samples = 10
    scene.cycles.use_denoising = True
    scene.render.film_transparent = True
    scene.view_settings.view_transform = 'Khronos PBR Neutral'
    scene.render.resolution_x = count*420
    scene.render.resolution_y = 600
    scene.render.resolution_percentage = 100
    cam = bpy.data.objects.new('Portrait',bpy.data.cameras.new('Portrait'))
    scene.collection.objects.link(cam)
    scene.camera = cam
    cam.location = (0,-10,3.55)
    cam.data.type = 'ORTHO'
    cam.data.ortho_scale = count*2.25+.25
    look(cam,(0,0,1.19))
    # Pull the softboxes back so the characters at the ends are lit too.
    spread = count/2
    for pos,w,size,color in [((-3,-4,6),450,4,(1,.88,.75)),((3,-3,3),200,4,(.8,.9,1)),((1,3,4),570,3,(1,.84,.63))]:
        light = bpy.data.objects.new('Softbox',bpy.data.lights.new('Softbox','AREA'))
        scene.collection.objects.link(light)
        light.location = Vector(pos)*spread
        light.data.energy,light.data.size,light.data.color = w*spread**2,size*spread,color
        look(light,(0,0,1))

def portraits(scene, roots):
    scene.camera.location = (2,-10,3.45)
    scene.render.resolution_x = 600
    for obj in roots:
        tall = obj.name=='Clover'
        scene.camera.data.ortho_scale = 2.9 if tall else 2.65
        look(scene.camera,(.08,0,1.25 if tall else 1.09))
        obj.location.x = 0
        for other in roots:
            for child in other.children:
                child.hide_render = other!=obj
        scene.render.filepath = str(base/'dist/residents'/f'{obj.name}.png')
        bpy.ops.render.render(write_still=True)

if __name__ == '__main__':
    if not bpy.app.background:
        raise RuntimeError("Run in a disposable background session")
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.name = 'Residents'
    roots = build_cast(scene)
    export_cast()
    studio(scene,len(roots))
    bpy.ops.wm.save_as_mainfile(filepath=str(base/'blender/models/Residents.blend'),compress=True)
    if 'portraits' in sys.argv:
        portraits(scene,roots)
