#!/usr/bin/env python3
"""Ужимает набор готовых моделей: одинаковые картинки и материалы склеивает, картинки без прозрачности сохраняет в JPEG,
нормали и текстурные координаты хранит целыми числами (KHR_mesh_quantization). Запуск: kit_pack.py <вход.glb> <выход.glb>"""
import sys, json, struct, io, hashlib
import numpy as np
from PIL import Image
CT = {5120: np.int8, 5121: np.uint8, 5122: np.int16, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}
NC = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}
b = open(sys.argv[1], 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + n]); bin_ = b[20 + n + 8:]
def view(i): bv = j['bufferViews'][i]; o = bv.get('byteOffset', 0); return bin_[o:o + bv['byteLength']]
def acc(i):
    a = j['accessors'][i]; bv = j['bufferViews'][a['bufferView']]; dt = CT[a['componentType']]; nc = NC[a['type']]
    return np.frombuffer(bin_, dt, count=a['count'] * nc, offset=bv.get('byteOffset', 0) + a.get('byteOffset', 0)).reshape(a['count'], nc)
out = bytearray(); views = []
def put(data, target=None):
    while len(out) % 4: out.append(0)
    v = {'buffer': 0, 'byteOffset': len(out), 'byteLength': len(data)}
    if target: v['target'] = target
    out.extend(data); views.append(v); return len(views) - 1
# картинки
imgs = []; imap = {}; seen = {}
for i, im in enumerate(j.get('images', [])):
    raw = view(im['bufferView']); pil = Image.open(io.BytesIO(raw)); alpha = False
    if pil.mode in ('RGBA', 'LA', 'P'):
        pil = pil.convert('RGBA'); alpha = np.asarray(pil)[:, :, 3].min() < 250
    buf = io.BytesIO()
    if alpha:
        a = np.asarray(pil).copy(); m = a[:, :, 3] < 8  # цвет под прозрачным — средний цвет листвы, чтобы не было каймы
        if m.any() and (~m).any(): a[m, :3] = a[~m][:, :3].mean(0).astype(np.uint8)
        Image.fromarray(a).save(buf, 'PNG', optimize=True); mime = 'image/png'
    else: pil.convert('RGB').save(buf, 'JPEG', quality=80, optimize=True); mime = 'image/jpeg'
    data = buf.getvalue(); h = hashlib.sha1(data).hexdigest()
    if h not in seen: seen[h] = len(imgs); imgs.append({'bufferView': put(data), 'mimeType': mime, 'name': im.get('name', 'img')})
    imap[i] = seen[h]
texs = []; tmap = {}
for i, t in enumerate(j.get('textures', [])):
    s = imap[t['source'] if 'source' in t else t['extensions']['EXT_texture_webp']['source']]
    if s not in [x['source'] for x in texs]: texs.append({'source': s, 'sampler': 0})
    tmap[i] = [x['source'] for x in texs].index(s)
mats = []; mmap = {}; mkey = {}
for i, m in enumerate(j.get('materials', [])):
    p = m.get('pbrMetallicRoughness', {}); nm = {'name': m.get('name', 'm'), 'pbrMetallicRoughness': {'metallicFactor': 0, 'roughnessFactor': 0.85}}
    if 'baseColorTexture' in p: nm['pbrMetallicRoughness']['baseColorTexture'] = {'index': tmap[p['baseColorTexture']['index']]}
    if 'baseColorFactor' in p: nm['pbrMetallicRoughness']['baseColorFactor'] = p['baseColorFactor']
    if m.get('alphaMode') in ('MASK', 'BLEND'): nm['alphaMode'] = 'MASK'; nm['alphaCutoff'] = 0.5; nm['doubleSided'] = True
    elif m.get('doubleSided'): nm['doubleSided'] = True
    k = json.dumps({**nm, 'name': ''}, sort_keys=True)
    if k not in mkey: mkey[k] = len(mats); mats.append(nm)
    mmap[i] = mkey[k]
accs = []
def add_acc(arr, ctype, typ, norm=False, target=34962, mm=False):
    a = {'bufferView': put(arr.tobytes(), target), 'componentType': ctype, 'count': len(arr), 'type': typ}
    if norm: a['normalized'] = True
    if mm: a['min'] = arr.min(0).tolist(); a['max'] = arr.max(0).tolist()
    accs.append(a); return len(accs) - 1
tris = 0
for m in j['meshes']:
    for p in m['primitives']:
        at = p['attributes']; P = acc(at['POSITION']).astype(np.float32); na = {'POSITION': add_acc(P, 5126, 'VEC3', mm=True)}
        if 'NORMAL' in at: N = acc(at['NORMAL']).astype(np.float32); N4 = np.zeros((len(N), 4), np.int8); N4[:, :3] = np.clip(np.round(N * 127), -127, 127); na['NORMAL'] = add_acc(N4, 5120, 'VEC3', norm=True)
        if 'TEXCOORD_0' in at:
            U = acc(at['TEXCOORD_0']).astype(np.float32)
            if U.min() >= -1e-4 and U.max() <= 1 + 1e-4: na['TEXCOORD_0'] = add_acc(np.clip(np.round(U * 65535), 0, 65535).astype(np.uint16), 5123, 'VEC2', norm=True)
            else: na['TEXCOORD_0'] = add_acc(U, 5126, 'VEC2')
        I = acc(p['indices']).reshape(-1); tris += len(I) // 3
        p['indices'] = add_acc(I.astype(np.uint16) if len(P) < 65536 else I.astype(np.uint32), 5123 if len(P) < 65536 else 5125, 'SCALAR', target=34963)
        p['attributes'] = na
        if 'material' in p: p['material'] = mmap[p['material']]
# нормали лежат по 4 байта на вершину (шаг обязан делиться на 4)
for a in accs:
    if a['componentType'] == 5120 and a['type'] == 'VEC3': views[a['bufferView']]['byteStride'] = 4
j['accessors'] = accs; j['bufferViews'] = views; j['images'] = imgs; j['textures'] = texs; j['materials'] = mats
j['samplers'] = [{'magFilter': 9729, 'minFilter': 9987, 'wrapS': 10497, 'wrapT': 10497}]
j['buffers'] = [{'byteLength': len(out)}]; j['extensionsUsed'] = ['KHR_mesh_quantization']; j['extensionsRequired'] = ['KHR_mesh_quantization']
for k in ('animations', 'skins', 'cameras'): j.pop(k, None)
js = json.dumps(j, separators=(',', ':')).encode(); js += b' ' * ((4 - len(js) % 4) % 4)
while len(out) % 4: out.append(0)
open(sys.argv[2], 'wb').write(b'glTF' + struct.pack('<II', 2, 12 + 8 + len(js) + 8 + len(out)) + struct.pack('<I', len(js)) + b'JSON' + js + struct.pack('<I', len(out)) + b'BIN\0' + bytes(out))
print('models', len(j['meshes']), 'tris', tris, 'images', len(imgs), 'materials', len(mats), 'MB', round((len(js) + len(out)) / 1e6, 2))
