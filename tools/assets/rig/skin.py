# Blender: статичная модель + суставы -> модель с весами костей (автоматические веса)
import bpy,sys,json,mathutils
src,jf,out=sys.argv[-4],sys.argv[-3],sys.argv[-2]; ratio=float(sys.argv[-1])
J=json.load(open(jf))
PAR={'Spine':'Hips','Chest':'Spine','Neck':'Chest','Head':'Neck','LeftUpperArm':'Chest','LeftLowerArm':'LeftUpperArm','LeftHand':'LeftLowerArm','RightUpperArm':'Chest','RightLowerArm':'RightUpperArm','RightHand':'RightLowerArm','LeftUpperLeg':'Hips','LeftLowerLeg':'LeftUpperLeg','LeftFoot':'LeftLowerLeg','RightUpperLeg':'Hips','RightLowerLeg':'RightUpperLeg','RightFoot':'RightLowerLeg'}
TAIL={'Spine':'Chest','Chest':'Neck','Neck':'Head','Hips':'Spine'}
for k,v in PAR.items():
    if v not in TAIL: TAIL[v]=k
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=src)
ms=[o for o in bpy.context.scene.objects if o.type=='MESH']
bpy.ops.object.select_all(action='DESELECT')
for o in ms: o.select_set(True)
bpy.context.view_layer.objects.active=ms[0]
if len(ms)>1: bpy.ops.object.join()
me=bpy.context.view_layer.objects.active
bpy.ops.object.parent_clear(type='CLEAR_KEEP_TRANSFORM'); bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.remove_doubles(threshold=1e-5); bpy.ops.object.mode_set(mode='OBJECT')
if ratio<1:
    m=me.modifiers.new('d','DECIMATE'); m.ratio=ratio; bpy.ops.object.modifier_apply(modifier='d')
print('tris',sum(len(p.vertices)-2 for p in me.data.polygons))
B=lambda q: mathutils.Vector((q[0],-q[2],q[1]))
arm=bpy.data.armatures.new('Rig'); ao=bpy.data.objects.new('Rig',arm); bpy.context.scene.collection.objects.link(ao)
bpy.context.view_layer.objects.active=ao; bpy.ops.object.mode_set(mode='EDIT')
eb={}
for k,q in [(k,q) for k,q in J.items() if not k.startswith("_")]:
    b=arm.edit_bones.new(k); b.head=B(q)
    if k in TAIL: b.tail=B(J[TAIL[k]])
    else:
        p=B(J[PAR[k]]); d=(b.head-p).normalized()
        if 'Foot' in k or 'Toes' in k: d=mathutils.Vector((0,-0.9,-0.35)) if not J.get('_quad') else d
        if k=='Head': d=mathutils.Vector((0,0,1))
        b.tail=b.head+d*float(J.get('_leaf',0.1))
    if (b.tail-b.head).length<1e-4: b.tail=b.head+mathutils.Vector((0,0,0.03))
    eb[k]=b
for k,v in PAR.items():
    if k in eb: eb[k].parent=eb[v]
bpy.ops.object.mode_set(mode='OBJECT')
bpy.ops.object.select_all(action='DESELECT'); me.select_set(True); ao.select_set(True); bpy.context.view_layer.objects.active=ao
r=bpy.ops.object.parent_set(type='ARMATURE_AUTO'); print('auto',r, len(me.vertex_groups))
# проверка: сколько вершин без весов
nw=sum(1 for v in me.data.vertices if not v.groups); print('unweighted',nw,'of',len(me.data.vertices))
bpy.ops.object.select_all(action='DESELECT'); me.select_set(True); bpy.context.view_layer.objects.active=me
bpy.ops.object.vertex_group_limit_total(limit=4); bpy.ops.object.vertex_group_normalize_all(lock_active=False)
bpy.ops.object.select_all(action='SELECT')
bpy.ops.export_scene.gltf(filepath=out,export_format='GLB',export_materials='NONE',export_animations=False,export_skins=True,export_yup=True,export_normals=True,export_texcoords=True)
