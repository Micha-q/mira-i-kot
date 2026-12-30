# Blender: собирает готовые свободные модели (CC0) в один набор public/kit.glb.
# Запуск: blender -b -P tools/assets/kit_build.py -- <папка с исходниками> <assets/kit.json> <выход.glb>
# Каждая модель упрощается до заданного числа треугольников, ставится на землю серединой в начало координат
# и приводится к нужному размеру (h — высота, l — длина вдоль z, w — ширина вдоль x). Текстуры ужимает kit_pack.py.
import bpy, sys, json, os, math, mathutils
src, spec_f, out = sys.argv[-3], sys.argv[-2], sys.argv[-1]
spec = json.load(open(spec_f))
bpy.ops.wm.read_factory_settings(use_empty=True)
done = []
for name, s in spec.items():
    before = set(bpy.context.scene.objects)
    bpy.ops.import_scene.gltf(filepath=os.path.join(src, s['src']))
    new = [o for o in bpy.context.scene.objects if o not in before]
    ms = [o for o in new if o.type == 'MESH']
    bpy.ops.object.select_all(action='DESELECT')
    for o in ms: o.select_set(True)
    bpy.context.view_layer.objects.active = ms[0]
    if len(ms) > 1: bpy.ops.object.join()
    me = bpy.context.view_layer.objects.active
    bpy.ops.object.parent_clear(type='CLEAR_KEEP_TRANSFORM'); bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    for o in new:
        if o != me: bpy.data.objects.remove(o, do_unlink=True)
    tris = sum(len(p.vertices) - 2 for p in me.data.polygons); want = s.get('tris', 0)
    if want and tris > want:
        bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.remove_doubles(threshold=1e-5); bpy.ops.object.mode_set(mode='OBJECT')
        m = me.modifiers.new('d', 'DECIMATE'); m.ratio = want / tris; bpy.ops.object.modifier_apply(modifier='d')
    if s.get('rot'): me.rotation_euler = (0, 0, math.radians(s['rot'])); bpy.ops.object.transform_apply(rotation=True)
    vs = [v.co for v in me.data.vertices]; lo = mathutils.Vector((min(v.x for v in vs), min(v.y for v in vs), min(v.z for v in vs))); hi = mathutils.Vector((max(v.x for v in vs), max(v.y for v in vs), max(v.z for v in vs)))
    size = hi - lo  # Blender: x — ширина, y — глубина (в игре z), z — высота
    k = s['h'] / size.z if 'h' in s else s['l'] / size.y if 'l' in s else s['w'] / size.x if 'w' in s else 1.0
    c = mathutils.Vector(((lo.x + hi.x) / 2, (lo.y + hi.y) / 2, lo.z + s.get('sink', 0) * size.z))
    for v in me.data.vertices: v.co = (v.co - c) * k
    me.name = name; me.data.name = name
    for mt in me.data.materials:
        if not mt or not mt.use_nodes: continue
        nt = mt.node_tree; bs = next((n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED'), None)
        if not bs: continue
        for l in list(nt.links):
            if l.to_node == bs and l.to_socket.name not in ('Base Color', 'Alpha'): nt.links.remove(l)
        bs.inputs['Metallic'].default_value = 0.0; bs.inputs['Roughness'].default_value = 0.85
        for n in nt.nodes:
            if n.type == 'TEX_IMAGE' and n.image and not any(l.from_node == n for l in nt.links): nt.nodes.remove(n)
    for mt in me.data.materials:
        if not mt or not mt.use_nodes: continue
        for n in mt.node_tree.nodes:
            if n.type == 'TEX_IMAGE' and n.image:
                img = n.image; t = s.get('tex', 512)
                if max(img.size) > t and not img.get('kit'):
                    kx = t / max(img.size); img.scale(max(1, int(img.size[0] * kx)), max(1, int(img.size[1] * kx))); img['kit'] = 1
    print('KIT', name, 'tris', sum(len(p.vertices) - 2 for p in me.data.polygons), 'size', [round(x * k, 2) for x in (size.x, size.z, size.y)])
    done.append(me)
    if s.get('lod'):  # упрощённая копия для дальних планов
        bpy.ops.object.select_all(action='DESELECT'); me.select_set(True); bpy.context.view_layer.objects.active = me; bpy.ops.object.duplicate(); lo2 = bpy.context.view_layer.objects.active
        t2 = sum(len(p.vertices) - 2 for p in lo2.data.polygons); m = lo2.modifiers.new('d', 'DECIMATE'); m.ratio = min(1.0, s['lod'] / t2); bpy.ops.object.modifier_apply(modifier='d'); lo2.name = name + '@1'; lo2.data.name = name + '@1'
for im in list(bpy.data.images):
    if im.users == 0: bpy.data.images.remove(im)
bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', export_apply=True, export_yup=True, export_animations=False, export_image_format='AUTO', export_tangents=False, export_materials='EXPORT', export_cameras=False, export_lights=False)
