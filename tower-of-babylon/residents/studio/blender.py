"""Import the final per-NPC skins. Both editable actions are in each armature's NLA."""
import bpy, json, os
from pathlib import Path
base=Path(__file__).resolve().parents[1]
stats=json.loads((base/'checks/rigs.json').read_text())
bpy.ops.wm.read_factory_settings(use_empty=True)
s=bpy.context.scene
s.render.fps=30
s.frame_end=224
s.unit_settings.system='METRIC'
s.name="Babylon / Hanging garden & observatory"
for row,(folder,ids) in enumerate([('level04-garden-v2',['Cultivator','AnimalKeeper','WaterTender','WaderKeeper','Walker','Kid','Wader','Grazing']),('level06-observatory',['Surveyor','Artisan','Mason'])]):
    group=bpy.data.collections.new(folder)
    s.collection.children.link(group)
    for i,name in enumerate(ids):
        prev=set(s.objects)
        bpy.ops.import_scene.gltf(filepath=str(base.parent/folder/'src/life'/(name+'.glb')),bone_heuristic='TEMPERANCE')
        objects=set(s.objects)-prev
        for o in objects:
            for c in list(o.users_collection):c.objects.unlink(o)
            group.objects.link(o)
            if o.parent is None:o.location.x+=(i-1.5)*1.37;o.location.y=row*3
            if o.type=='ARMATURE':
                o.name='Rig_'+name
                o.data.display_type='STICK'
                o.show_in_front=False
                o['source']='Babylon / '+folder
                for track in o.animation_data.nla_tracks:
                    for strip in track.strips:strip.action.use_fake_user=True
for area in bpy.context.screen.areas:
    if area.type=='VIEW_3D':
        area.spaces.active.shading.color_type='VERTEX'
        area.spaces.active.region_3d.view_distance=8
        area.spaces.active.region_3d.view_location=(1.6,0,1)
bpy.ops.object.select_all(action='DESELECT')
s.frame_set(1)
bpy.context.preferences.filepaths.save_version=0
path=str(base/'rigs/Babylon-Actors.blend')
bpy.ops.wm.save_as_mainfile(filepath=path,compress=True)
bpy.ops.wm.open_mainfile(filepath=path)
result={}
for o in bpy.context.scene.objects:
    if o.type=='ARMATURE':
        m=next(m for m in bpy.context.scene.objects if m.type=='MESH' and m.find_armature()==o)
        tracks=[t.name for t in o.animation_data.nla_tracks]
        assert len(m.vertex_groups)>2 and len(tracks)>=2
        result[o.name]=dict(bones=len(o.data.bones),groups=len(m.vertex_groups),tracks=tracks)
assert len(result)==len(stats) and len(bpy.data.actions)>=2*len(stats)
(base/'checks/blender.json').write_text(json.dumps(result,indent=2))
print('Verified',len(result),'armatures',len(bpy.data.actions),'actions')
