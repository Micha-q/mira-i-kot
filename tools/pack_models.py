#!/usr/bin/env python3
"""Собирает выбранные свободные модели (CC0) в один файл public/models.bin.
Цвет из материалов и палитр переносится в вершины, чтобы всё рисовалось одним материалом."""
import json, struct, sys, os, io, math
import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, 'assets', 'src')
CT = {5120: ('b', 1), 5121: ('B', 1), 5122: ('h', 2), 5123: ('H', 2), 5125: ('I', 4), 5126: ('f', 4)}
NC = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}

def load(path):
    if path.endswith('.glb'):
        b = open(path, 'rb').read(); jl = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + jl]); bins = [b[28 + jl:]]
    else:
        j = json.load(open(path)); bins = [open(os.path.join(os.path.dirname(path), bf['uri']), 'rb').read() for bf in j['buffers']]
    return j, bins

def acc(j, bins, i):
    a = j['accessors'][i]; bv = j['bufferViews'][a['bufferView']]; fmt, sz = CT[a['componentType']]; n = NC[a['type']]
    off = bv.get('byteOffset', 0) + a.get('byteOffset', 0); stride = bv.get('byteStride') or sz * n; buf = bins[bv['buffer']]
    if stride == sz * n: arr = np.frombuffer(buf, dtype=np.dtype('<' + fmt), count=a['count'] * n, offset=off).reshape(a['count'], n)
    else: arr = np.stack([np.frombuffer(buf, dtype=np.dtype('<' + fmt), count=n, offset=off + k * stride) for k in range(a['count'])])
    arr = arr.astype(np.float64)
    if a.get('normalized'): arr = arr / {5121: 255.0, 5123: 65535.0, 5120: 127.0, 5122: 32767.0}[a['componentType']]
    return arr

def node_m(n):
    if 'matrix' in n: return np.array(n['matrix'], dtype=np.float64).reshape(4, 4).T
    t = n.get('translation', [0, 0, 0]); q = n.get('rotation', [0, 0, 0, 1]); s = n.get('scale', [1, 1, 1]); x, y, z, w = q
    R = np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)], [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)], [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]])
    M = np.eye(4); M[:3, :3] = R * np.array(s); M[:3, 3] = t; return M

def lin2srgb(c): c = np.clip(c, 0, 1); return np.where(c <= 0.0031308, c * 12.92, 1.055 * np.power(c, 1 / 2.4) - 0.055)

def convert(path):
    j, bins = load(path); imgs = {}
    def image(ti):
        src = j['textures'][ti]['source']
        if src not in imgs:
            im = j['images'][src]
            if 'bufferView' in im: bv = j['bufferViews'][im['bufferView']]; data = bins[bv['buffer']][bv.get('byteOffset', 0):bv.get('byteOffset', 0) + bv['byteLength']]
            else: data = open(os.path.join(os.path.dirname(path), im['uri']), 'rb').read()
            imgs[src] = np.asarray(Image.open(io.BytesIO(data)).convert('RGB'), dtype=np.float64) / 255.0
        return imgs[src]
    P, Nn, C, F, I = [], [], [], [], []; base = 0
    def walk(ni, M):
        nonlocal base
        n = j['nodes'][ni]; M = M @ node_m(n)
        if 'mesh' in n:
            for pr in j['meshes'][n['mesh']]['primitives']:
                if pr.get('mode', 4) != 4: continue
                at = pr['attributes']; p = acc(j, bins, at['POSITION']); nv = len(p)
                nr = acc(j, bins, at['NORMAL']) if 'NORMAL' in at else np.tile([0, 1, 0], (nv, 1))
                idx = acc(j, bins, pr['indices']).astype(np.int64).reshape(-1) if 'indices' in pr else np.arange(nv)
                mat = j['materials'][pr['material']] if 'material' in pr else {}; pbr = mat.get('pbrMetallicRoughness', {}); f = np.array(pbr.get('baseColorFactor', [1, 1, 1, 1]), dtype=np.float64)
                col = np.tile(lin2srgb(f[:3]), (nv, 1)); glass = f[3] < 0.9 or mat.get('alphaMode') == 'BLEND'
                if 'baseColorTexture' in pbr and 'TEXCOORD_0' in at:
                    uv = acc(j, bins, at['TEXCOORD_0'])[:, :2]; tt = pbr['baseColorTexture'].get('extensions', {}).get('KHR_texture_transform')
                    if tt: uv = uv * np.array(tt.get('scale', [1, 1])) + np.array(tt.get('offset', [0, 0]))
                    im = image(pbr['baseColorTexture']['index']); h, w = im.shape[:2]; u = np.mod(uv[:, 0], 1.0); v = np.mod(uv[:, 1], 1.0)
                    col = im[np.clip((v * h).astype(int), 0, h - 1), np.clip((u * w).astype(int), 0, w - 1)] * lin2srgb(f[:3])
                if 'COLOR_0' in at: col = col * lin2srgb(acc(j, bins, at['COLOR_0'])[:, :3])
                pw = (M[:3, :3] @ p.T).T + M[:3, 3]; NM = np.linalg.inv(M[:3, :3]).T; nw = (NM @ nr.T).T; nw /= np.maximum(np.linalg.norm(nw, axis=1, keepdims=True), 1e-9)
                if np.linalg.det(M[:3, :3]) < 0: idx = idx.reshape(-1, 3)[:, ::-1].reshape(-1)
                P.append(pw); Nn.append(nw); C.append(col); F.append(np.full(nv, 1 if glass else 0)); I.append(idx + base); base += nv
        for c in n.get('children', []): walk(c, M)
    sc = j['scenes'][j.get('scene', 0)]
    for r in sc['nodes']: walk(r, np.eye(4))
    return np.concatenate(P), np.concatenate(Nn), np.concatenate(C), np.concatenate(F), np.concatenate(I)

def main():
    spec = json.load(open(os.path.join(ROOT, 'assets', 'models.json'))); out = bytearray(); head = {}
    for name, s in spec.items():
        p, n, c, f, idx = convert(os.path.join(SRC, s['src']))
        if s.get('rot'):  # поворот вокруг вертикали, градусы
            a = math.radians(s['rot']); R = np.array([[math.cos(a), 0, math.sin(a)], [0, 1, 0], [-math.sin(a), 0, math.cos(a)]]); p = p @ R.T; n = n @ R.T
        lo, hi = p.min(0), p.max(0); size = hi - lo
        k = 1.0
        if 'h' in s: k = s['h'] / size[1]
        elif 'l' in s: k = s['l'] / max(size[0], size[2])
        p = (p - np.array([(lo[0] + hi[0]) / 2, lo[1], (lo[2] + hi[2]) / 2])) * k; size = size * k
        # «кузовной» цвет: самый частый насыщенный цвет, его можно перекрашивать
        c8 = np.clip(np.round(c * 255), 0, 255).astype(np.uint8); fl = f.astype(np.uint8)
        if s.get('tint'):
            sat = c8.max(1).astype(int) - c8.min(1).astype(int); keys = (c8[:, 0].astype(int) << 16) | (c8[:, 1].astype(int) << 8) | c8[:, 2]
            cand = keys[sat > 60]
            if len(cand):
                vals, cnt = np.unique(cand, return_counts=True); main_c = vals[cnt.argmax()]; mc = np.array([(main_c >> 16) & 255, (main_c >> 8) & 255, main_c & 255], dtype=float)
                d = np.abs(c8.astype(float) - mc).sum(1); cs = c8.astype(float); hue_same = (np.abs(cs / np.maximum(cs.max(1, keepdims=True), 1) - mc / mc.max()).sum(1) < 0.35) & (sat > 50)
                fl = fl | (np.where((d < 40) | hue_same, 2, 0)).astype(np.uint8)
        h2 = np.maximum(size / 2, 1e-6); q = np.empty((len(p), 3), dtype=np.int16)
        q[:, 0] = np.round(p[:, 0] / h2[0] * 32767); q[:, 1] = np.round((p[:, 1] / max(size[1], 1e-6) * 2 - 1) * 32767); q[:, 2] = np.round(p[:, 2] / h2[2] * 32767)
        n8 = np.clip(np.round(n * 127), -127, 127).astype(np.int8)
        while len(out) % 4: out.append(0)
        off = len(out); nv = len(p); ni = len(idx)
        out += q.tobytes(); out += n8.tobytes(); out += np.concatenate([c8, fl[:, None]], axis=1).tobytes()
        while len(out) % 4: out.append(0)
        io_ = len(out); out += (idx.astype(np.uint32) if nv > 65535 else idx.astype(np.uint16)).tobytes()
        head[name] = {'o': off, 'io': io_, 'nv': nv, 'ni': ni, 's': [round(float(x), 4) for x in size]}
        print(f"{name:14s} v={nv:6d} t={ni // 3:6d} size={[round(float(x), 2) for x in size]}")
    hj = json.dumps(head, separators=(',', ':')).encode()
    while len(hj) % 4: hj += b' '
    os.makedirs(os.path.join(ROOT, 'public'), exist_ok=True)
    with open(os.path.join(ROOT, 'public', 'models.bin'), 'wb') as fo: fo.write(struct.pack('<I', len(hj))); fo.write(hj); fo.write(out)
    print('models.bin', (4 + len(hj) + len(out)) // 1024, 'KB,', len(head), 'models')
main()
