#!/usr/bin/env python3
"""Быстрый запуск: готовит облегчённые копии сжатых текстур и выносит крупные картинки из kit.glb в отдельные файлы.
Игра до меню качает только облегчённые копии (.lo.atx, сторона не больше 256), а полные подменяет уже после меню (src/gfx/ktx.ts, sharpen).
Перекодировать ничего не нужно: облегчённая копия — это тот же файл без верхних уровней детализации.
Запуск из корня проекта после astc_pack.py: python3 tools/assets/atx_lo.py"""
import glob, gzip, json, os, struct
LO = 256      # наибольшая сторона облегчённой копии
OUT = 512     # картинки от этой стороны выносятся из kit.glb наружу
def parse(raw):
    assert raw[:4] == b'ATX1'; w, h, block, srgb, n, _ = struct.unpack('<HHBBBB', raw[4:12]); lens = struct.unpack(f'<{n}I', raw[12:12 + 4 * n]); off = 12 + 4 * n; lv = []
    for l in lens: lv.append(raw[off:off + l]); off += l
    return w, h, block, srgb, lv
def pack(w, h, block, srgb, lv):
    return gzip.compress(b'ATX1' + struct.pack('<HHBBBB', w, h, block, srgb, len(lv), 0) + b''.join(struct.pack('<I', len(x)) for x in lv) + b''.join(lv), 9, mtime=0)
def lo(path):
    w, h, block, srgb, lv = parse(gzip.decompress(open(path, 'rb').read())); k = 0
    while max(w >> k, h >> k) > LO and k < len(lv) - 1: k += 1
    out = path[:-4] + '.lo.atx'
    if not k:
        if os.path.exists(out): os.remove(out)
        return 0
    data = pack(max(1, w >> k), max(1, h >> k), block, srgb, lv[k:]); open(out, 'wb').write(data); return len(data)

# 1. крупные картинки из моделей наружу
def extract(src, prefix):
    d = open(src, 'rb').read(); n = struct.unpack('<I', d[12:16])[0]; j = json.loads(d[20:20 + n]); o = 20 + n; bn = struct.unpack('<I', d[o:o + 4])[0]; binb = d[o + 8:o + 8 + bn]
    views = j['bufferViews']; img_of = {im['bufferView']: i for i, im in enumerate(j.get('images', [])) if 'bufferView' in im}; chunks = []; moved = 0; root = os.path.dirname(src)
    for vi, v in enumerate(views):
        raw = binb[v.get('byteOffset', 0):v.get('byteOffset', 0) + v['byteLength']]
        if vi in img_of and len(raw) > 32 * 1024:
            w, h = struct.unpack('<HH', gzip.decompress(raw)[4:8])
            if max(w, h) >= OUT:
                ii = img_of[vi]; name = f'tex/{prefix}-{ii}.atx'; open(os.path.join(root, name), 'wb').write(raw); j['images'][ii]['uri'] = name; del j['images'][ii]['bufferView']; raw = b'\0\0\0\0'; moved += 1
        chunks.append(raw)
    if moved:
        buf = bytearray()
        for v, raw in zip(views, chunks):
            while len(buf) % 4: buf.append(0)
            v['byteOffset'] = len(buf); v['byteLength'] = len(raw); buf += raw
        while len(buf) % 4: buf.append(0)
        j['buffers'][0]['byteLength'] = len(buf); js = json.dumps(j, separators=(',', ':'), ensure_ascii=False).encode()
        while len(js) % 4: js += b' '
        open(src, 'wb').write(b'glTF' + struct.pack('<II', 2, 12 + 8 + len(js) + 8 + len(buf)) + struct.pack('<I', len(js)) + b'JSON' + js + struct.pack('<I', len(buf)) + b'BIN\x00' + bytes(buf))
    print(f'{src}: вынесено картинок {moved}, файл {len(d) // 1024} -> {os.path.getsize(src) // 1024} КБ')
extract('public/kit.glb', 'kit')
for f in sorted(glob.glob('public/chars/*.glb')): extract(f, os.path.basename(f)[:-4])
# 2. облегчённые копии всех отдельных текстур
full = small = cnt = 0
for f in sorted(glob.glob('public/**/*.atx', recursive=True)):
    if f.endswith('.lo.atx'): continue
    s = lo(f)
    if s: full += os.path.getsize(f); small += s; cnt += 1
print(f'облегчённых копий {cnt}: полные {full // 1024} КБ, облегчённые {small // 1024} КБ')
