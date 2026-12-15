"""Build a native, grouped Blender handoff by importing the validated Forma assembly."""
import bpy, math, json
from mathutils import Vector
from pathlib import Path
base=Path(__file__).resolve().parents[1]
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
bpy.ops.import_scene.gltf(filepath=str(base/'models/HangingGarden-V2.glb'))
source=json.loads((base/'docs/assets.json').read_text())
stats=json.loads((base/'docs/scene.json').read_text())
groups={}
def group(label):
    if label not in groups:
        coll=bpy.data.collections.new(label)
        scene.collection.children.link(coll)
        groups[label]=coll
    return groups[label]
def label(key):
    if key in ('B01','B02','B03','Corolla','Orrery'):return '01  天井母花'
    if key in ('P01','P02','P04','W01','Seed','Astrolabe'):return '02  种子与水盘'
    if key in ('A01','A02','A05','Bridge','Ivy','Stairs','Curtain'):return '03  门洞与外廊'
    if key[0]=='W':return '04  灌渠'
    if key in ('A06','A07','A08','Court','P03'):return '05  水庭与梯田'
    if key in ('A09','A10','Cascade','Ziggurat'):return '06  云端远景'
    return '07  植物与手势'
objects=list(scene.objects)
for o in objects:
    name=o.name.split('.')[0].split('_')[0]
    root=o
    while root.parent:root=root.parent
    dest=group(label(root.name.split('.')[0].split('_')[0]))
    for old in list(o.users_collection):old.objects.unlink(o)
    dest.objects.link(o)
    if name in source:
        o['model']=name
        o['title']=source[name]['title']
        o['forma_file']='//'+name+'.forma'
    if o.type=='EMPTY':o.empty_display_size=.24
meshes=[o for o in objects if o.type=='MESH']
assert len(meshes)==stats['instances']
assert sum(len(o.data.polygons) for o in meshes)==stats['triangles']
assert all(o.data.color_attributes for o in meshes)
for o in meshes:
    if o.data.users>1:o.data=o.data.copy()
scene.world=bpy.data.worlds.new('Ivory')
scene.world.color=(.69,.79,.93)
collection=group('08  相机与光照')
def add(name,data,loc,look):
    ob=bpy.data.objects.new(name,data)
    collection.objects.link(ob);ob.location=loc
    ob.rotation_euler=(Vector(look)-Vector(loc)).to_track_quat('-Z','Y').to_euler()
    return ob
sun=bpy.data.lights.new('Sun','SUN');sun.energy=2.5;sun.angle=.13;sun.color=(1,.89,.78)
add('Sun',sun,(13,-11,23),(0,0,0))
for name,loc,look,fov in [('Pool',(3.35,-5.31,1.39),(-2.38,2.88,2.14),80),('Overview',(12,-18,13),(0,0,2.2),74),('Gate',(0,-10.65,1.45),(0,1,1.9),80)]:
    cam=add(name,bpy.data.cameras.new(name),loc,look)
    cam.data.angle=math.radians(fov)
    if name=='Pool':scene.camera=cam
scene.render.resolution_x=1600;scene.render.resolution_y=950
scene.render.resolution_percentage=100
for screen in bpy.data.screens:
    for area in screen.areas:
        if area.type=='VIEW_3D':
            space=area.spaces.active
            space.shading.type='SOLID'
            space.shading.color_type='VERTEX'
            space.overlay.show_overlays=False
            space.region_3d.view_perspective='CAMERA'
            space.region_3d.view_camera_zoom=7
bpy.ops.object.select_all(action='DESELECT')
scene['asset_note']='Static Forma assembly, metres. WebXR game and animated shader are in portable/index.html.'
out=base/'models/HangingGarden-V2.blend'
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(out),compress=True)
bpy.ops.wm.open_mainfile(filepath=str(out))
print('CHECK BLEND',len([o for o in bpy.context.scene.objects if o.type=='MESH']),len(groups),'groups',out.stat().st_size)
