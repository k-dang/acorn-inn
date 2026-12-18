import bpy, math, os
from mathutils import Vector
from pathlib import Path
root=Path(__file__).resolve().parents[2]
bpy.ops.wm.read_factory_settings(use_empty=True)
s=bpy.context.scene
s.render.engine='CYCLES'
p=bpy.context.preferences.addons['cycles'].preferences
p.compute_device_type='OPTIX'
for d in p.get_devices_for_type('OPTIX'): d.use=d.type=='OPTIX'
s.cycles.device='GPU'
s.cycles.samples=24
s.cycles.use_denoising=True
s.cycles.max_bounces=4
s.render.resolution_percentage=100
s.render.resolution_x=s.render.resolution_y=1100
s.world=bpy.data.worlds.new('Soft sky')
s.world.use_nodes=True
s.world.node_tree.nodes.get('Background').inputs[0].default_value=(.55,.61,.73,1)
s.world.node_tree.nodes.get('Background').inputs[1].default_value=.3
s.view_settings.view_transform='AgX'
s.view_settings.look='AgX - Medium High Contrast'
model=root/'blender/scripts/cat.py'
exec(compile(model.read_text(encoding='utf-8-sig'),str(model),'exec'),{'__name__':'__main__','__file__':str(model)})
bpy.ops.mesh.primitive_plane_add(size=500,location=(0,0,-.012))
floor=bpy.context.object
m=bpy.data.materials.new('Sea glass')
m.use_nodes=True
m.node_tree.nodes.get('Principled BSDF').inputs[0].default_value=(.29,.46,.46,1)
floor.data.materials.append(m)
def aim(o):
    o.rotation_euler=(Vector((0,0,1.45))-o.location).to_track_quat('-Z','Y').to_euler()
for loc,power,size,color in [((-4,-5,7),630,5,(1,.86,.74)),((4,-3,4),270,4,(.79,.89,1)),((1,3,5),720,3,(1,.92,.77))]:
    bpy.ops.object.light_add(type='AREA',location=loc)
    o=bpy.context.object
    o.data.energy=power*.58
    o.data.color=color
    o.data.shape='DISK'
    o.data.size=size
    aim(o)
bpy.ops.object.camera_add()
cam=s.camera=bpy.context.object
cam.data.type='ORTHO'
for name,a,b in [('portrait',27,12),('front',0,5),('game',-32,39),('back',145,16)]:
    a,b=map(math.radians,(a,b))
    cam.location=(10*math.sin(a)*math.cos(b),-10*math.cos(a)*math.cos(b),1.45+10*math.sin(b))
    aim(cam)
    cam.data.ortho_scale=3.95 if name=='game' else 3.75
    s.render.filepath=str(root/f'design/renders/blender-{name}.png')
    if name=='portrait':
        bpy.context.preferences.filepaths.save_version=0
        bpy.ops.wm.save_as_mainfile(filepath=str(root/'blender/models/Silver.blend'))
    bpy.ops.render.render(write_still=True)

