"""Rebuild the Blender handoff from the reviewed, assembled Forma meshes."""
import bpy, math, json
from pathlib import Path
from mathutils import Vector
base=Path(__file__).resolve().parents[1]
info=json.loads((base/'docs/assembly.json').read_text())['Babylon-VI']
names=json.loads((base/'docs/names.json').read_text())
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(base/'models/Babylon-VI.glb'))
scene=bpy.context.scene
scene.unit_settings.system='METRIC'
collections={}
def category(name):
    if name not in collections:
        c=bpy.data.collections.new(name)
        scene.collection.children.link(c)
        collections[name]=c
    return collections[name]
for o in list(scene.objects):
    chain=[o]
    while chain[-1].parent:
        chain.append(chain[-1].parent)
    path='/'.join(i.name for i in chain)
    dest='01  中央圆台与环廊'
    for key,value in [('Ascent','02  弧阶'),('Gate','03  观星门'),('Library','04  记录石桌'),('Mechanism','05  天球仪'),('Microcosm','06  微缩世界'),('Sky_','07  远天')]:
        if key in path: dest=value
    if o.type=='EMPTY':o.empty_display_size=.14
    else:
        code=o.name.split('_')[0]
        if code in names:
            o['title']=names[code]
            o['recipe']='//'+code+'.forma'
        if o.data.users>1:o.data=o.data.copy()
    for c in list(o.users_collection):c.objects.unlink(o)
    category(dest).objects.link(o)
scene.world=bpy.data.worlds.new('Cloudlight')
scene.world.color=(.6,.74,.94)
def place(name,data,loc,target):
    o=bpy.data.objects.new(name,data)
    category('08  构图与光照').objects.link(o)
    o.location=loc
    o.rotation_euler=(Vector(target)-Vector(loc)).to_track_quat('-Z','Y').to_euler()
    return o
for pos,energy,tint in [((16,-12,21),2.65,(1,.89,.75)),((-12,7,10),1.35,(.82,.84,1))]:
    lamp=bpy.data.lights.new('Helios','SUN')
    lamp.energy=energy;lamp.angle=.12;lamp.color=tint
    place('Helios',lamp,pos,(0,0,0))
for name,pos,target,lens in [('Entrance',(.89,-12.65,1.75),(-.67,0,2.76),30),('Plan',(3.6,-28,27),(0,0,.5),24),('World',(.43,-3.58,3.7),(0,0,3.48),33),('Gate',(.1,-5.22,1.72),(0,-13.25,2.84),24)]:
    cam=place(name,bpy.data.cameras.new(name),pos,target)
    cam.data.lens=lens
    if name=='Entrance':scene.camera=cam
scene.render.resolution_x=1600;scene.render.resolution_y=1000
scene.render.resolution_percentage=100
scene.view_settings.view_transform='Standard'
for screen in bpy.data.screens:
    for area in screen.areas:
        if area.type=='VIEW_3D':
            v=area.spaces.active
            v.shading.type='SOLID'
            v.shading.color_type='VERTEX'
            v.overlay.show_overlays=False
            v.region_3d.view_perspective='CAMERA'
            v.region_3d.view_camera_zoom=10
bpy.ops.object.select_all(action='DESELECT')
out=base/'models/Babylon-VI.blend'
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(out),compress=True)
bpy.ops.wm.open_mainfile(filepath=str(out))
meshes=[o for o in bpy.context.scene.objects if o.type=='MESH']
tris=sum(len(o.data.polygons) for o in meshes)
print('Blender round trip:',len(meshes),tris,len(collections),out.stat().st_size)
assert len(meshes)==info['nodes'] and tris==info['triangles']
assert all(o.data.color_attributes and o.data.users==1 for o in meshes)
