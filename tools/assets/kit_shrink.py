# Уменьшает самые тяжёлые картинки в готовом наборе, чтобы игра занимала меньше видеопамяти на телефоне.
# Запуск: python3 tools/assets/kit_shrink.py public/kit.glb [выход]. Повторный запуск ничего не меняет.
import io, json, struct, sys
from PIL import Image
src = sys.argv[1]; dst = sys.argv[2] if len(sys.argv) > 2 else src
d = open(src, 'rb').read(); n = struct.unpack('<I', d[12:16])[0]; j = json.loads(d[20:20 + n]); o = 20 + n
bn = struct.unpack('<I', d[o:o + 4])[0]; binb = d[o + 8:o + 8 + bn]
# предел стороны по имени картинки и по тому, какие модели ею пользуются
LIMIT = {'Bark_NormalTree': 1024, 'Leaves': 1024, 'Rocks_Diffuse': 512}
USER = {'car_': 640}
use = {}
for nd in j['nodes']:
    if 'mesh' not in nd: continue
    for pr in j['meshes'][nd['mesh']]['primitives']:
        m = j['materials'][pr['material']] if 'material' in pr else None
        t = m and m.get('pbrMetallicRoughness', {}).get('baseColorTexture')
        if t: use.setdefault(j['textures'][t['index']]['source'], set()).add(nd.get('name', ''))
views = j['bufferViews']; chunks = []; changed = 0
img_of = {im['bufferView']: i for i, im in enumerate(j['images'])}
for vi, v in enumerate(views):
    raw = binb[v.get('byteOffset', 0):v.get('byteOffset', 0) + v['byteLength']]
    if vi in img_of:
        ii = img_of[vi]; im = j['images'][ii]; lim = LIMIT.get(im.get('name'))
        for pre, l in USER.items():
            if use.get(ii) and all(u.startswith(pre) for u in use[ii]): lim = l
        if lim:
            pic = Image.open(io.BytesIO(raw)); w, h = pic.size
            if max(w, h) > lim:
                k = lim / max(w, h); pic2 = pic.resize((round(w * k), round(h * k)), Image.LANCZOS); out = io.BytesIO()
                if im.get('mimeType') == 'image/png': pic2.save(out, 'PNG', optimize=True)
                else: pic2.convert('RGB').save(out, 'JPEG', quality=88, optimize=True)
                print(f"{im.get('name')} {w}x{h} -> {pic2.size[0]}x{pic2.size[1]}, {len(raw) // 1024} -> {out.tell() // 1024} КБ ({','.join(sorted(use.get(ii, [])))[:60]})"); raw = out.getvalue(); changed += 1
    chunks.append(raw)
buf = bytearray()
for v, raw in zip(views, chunks):
    while len(buf) % 4: buf.append(0)
    v['byteOffset'] = len(buf); v['byteLength'] = len(raw); buf += raw
while len(buf) % 4: buf.append(0)
j['buffers'][0]['byteLength'] = len(buf)
js = json.dumps(j, separators=(',', ':')).encode()
while len(js) % 4: js += b' '
out = b'glTF' + struct.pack('<II', 2, 12 + 8 + len(js) + 8 + len(buf)) + struct.pack('<I', len(js)) + b'JSON' + js + struct.pack('<I', len(buf)) + b'BIN\x00' + bytes(buf)
open(dst, 'wb').write(out); print('картинок уменьшено', changed, '| файл', len(d) // 1024, '->', len(out) // 1024, 'КБ')
