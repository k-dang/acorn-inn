"""Build the small articulated game mesh in a disposable Blender background session.

blender -b --disable-autoexec blender/models/Silver-Meadow.blend -P blender/scripts/export.py
"""

import sys
from collections import defaultdict
from math import cos, pi, sin, sqrt
from pathlib import Path

import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree

sys.path.insert(0, str(Path(__file__).resolve().parent))
import keeper_face

if not bpy.app.background or bpy.context.scene.name != '01 • Studio':
    raise RuntimeError('Run in a new background session on the Silver-Meadow file.')

out = Path(__file__).resolve().parents[2] / 'web/assets/models' / 'keeper.glb'
silver = bpy.data.collections['Silver']
head = bpy.data.objects['Head • tilt']
bag = bpy.data.objects['Field bag']
pivots = {
    'Head': head.location.copy(),
    'Body': Vector(),
    'PawL': Vector((-.44, -.04, 1.2)),
    'PawR': Vector((.44, -.04, 1.2)),
    'Tail': Vector((0, .3, .55)),
    'FieldBag': bag.location.copy(),
    'Outfit': Vector(),
}
# The source meshes and pivots use Blender's Z-up space.
def part(o):
    if o.parent == head:
        return 'Head'
    if o.parent == bag:
        return 'FieldBag'
    if o.name.startswith('Walking'):
        return 'Body'
    if o.name.startswith('Swinging paw'):
        return 'PawL' if o.name == 'Swinging paw' else 'PawR'
    return 'Tail' if o.name == 'Plume' else 'Outfit'


def budget(name):
    for prefix, cap in (
        ('Mask', 9300), ('Ear', 1050), ('Walking', 3700),
        ('Swinging', 980), ('Plume', 1550), ('Strawberry', 1500), ('Nose', 290),
        ('Paw engraving', 50), ('Nostril', 56), ('Clasp', 145),
        ('Envelope flap', 670), ('Bandana', 260), ('Back knot', 235),
    ):
        if name.startswith(prefix):
            return cap
    return 330


objects = [o for o in silver.all_objects if o.type in ('MESH', 'CURVE')
           and not o.name.startswith(('Ear silk', 'Iris', 'Kohl', 'Catchlight', 'Whisker'))]
for o in objects:
    if o.type == 'CURVE':
        o.data.bevel_resolution = 0
        o.data.resolution_u = 2
    for mod in o.modifiers:
        if mod.type == 'BEVEL':
            mod.segments = 3

deps = bpy.context.evaluated_depsgraph_get()
caps = {}
for o in objects:
    if o.type == 'MESH':
        mesh = o.evaluated_get(deps).data
        triangles = len(mesh.loop_triangles)
        caps[o] = min(1, budget(o.name) / max(1, triangles))
for o, ratio in caps.items():
    if ratio < 1:
        o.modifiers.new('Game silhouette', 'DECIMATE').ratio = ratio

deps = bpy.context.evaluated_depsgraph_get()
points, faces, normals, colors = [], [], [], []
groups = defaultdict(list)
for o in objects:
    ob = o.evaluated_get(deps)
    mesh = ob.to_mesh(preserve_all_data_layers=True, depsgraph=deps)
    mesh.calc_loop_triangles()
    attr = mesh.color_attributes.get('Pigment')
    base = mesh.materials[0].diffuse_color[:3]
    normal_matrix = ob.matrix_world.to_3x3().inverted_safe().transposed()
    index = len(points)
    for vertex in mesh.vertices:
        points.append(ob.matrix_world @ vertex.co)
        normals.append((normal_matrix @ vertex.normal).normalized())
        colors.append(Vector(attr.data[vertex.index].color[:3] if attr else base))
    sub = [tuple(index + j for j in tri.vertices) for tri in mesh.loop_triangles]
    faces.extend(sub)
    groups[part(o)].append((index, len(points), sub, o.name))
    ob.to_mesh_clear()

# Bake short-range creases into vertex colour so a phone needs no AO pass.
bvh = BVHTree.FromPolygons(points, faces, all_triangles=True)
directions = []
for i in range(24):
    z = (i + .5) / 24
    phi = i * pi * (3 - sqrt(5))
    directions.append(Vector((sqrt(1-z) * cos(phi), sqrt(1-z) * sin(phi), sqrt(z))))
for i, (p, n) in enumerate(zip(points, normals)):
    basis = n.to_track_quat('Z', 'Y')
    shade = 0
    for d in directions:
        _, _, _, distance = bvh.ray_cast(p + .0015 * n, basis @ d, .29)
        if distance is not None:
            shade += 1 - distance / .29
    colors[i] *= 1 - .61 * shade / len(directions)

# Consolidate the details of each articulated part into a single draw.
bpy.ops.object.select_all(action='DESELECT')


def emit(name, verts, tris, vc):
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(verts, [], tris)
    mesh.shade_smooth()
    pigment = mesh.color_attributes.new('Coat', 'FLOAT_COLOR', 'POINT')
    pigment.data.foreach_set('color', [c for color in vc for c in (*color, 1)])
    mesh.color_attributes.active_color = pigment
    mesh.update()
    obj = bpy.data.objects.new(name, mesh)
    obj.location = pivots[name]
    bpy.context.scene.collection.objects.link(obj)
    obj.select_set(True)
    print(name, len(mesh.loop_triangles))


for name, chunks in groups.items():
    vc, verts, tris = [], [], []
    for start, stop, sub, source in chunks:
        offset = len(verts) - start
        verts.extend(v - pivots[name] for v in points[start:stop])
        vc.extend(colors[start:stop])
        tris.extend(tuple(i + offset for i in tri) for tri in sub)
        if name == 'Head':
            for i in range(start + offset, len(verts)):
                x, y, z = verts[i]
                verts[i] = keeper_face.sculpt(source, Vector((x, z, -y)), vc[i])

    if name == 'Head':
        # The sculpt uses the same Y-up axes as the game. Convert back for Blender.
        for expression, (eye_points, eye_faces, tint) in keeper_face.details((verts, tris, vc)):
            pivots[expression] = pivots[name]
            emit(expression, [(x, -z, y) for x, y, z in eye_points], eye_faces, tint)
        verts = [(x, -z, y) for x, y, z in verts]
    emit(name, verts, tris, vc)

bpy.ops.export_scene.gltf(
    filepath=str(out), use_selection=True, export_format='GLB',
    export_materials='NONE', export_vertex_color='ACTIVE', export_all_vertex_colors=False,
    export_texcoords=False, export_animations=False, export_cameras=False,
)

