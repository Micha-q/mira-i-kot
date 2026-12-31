# Переводит картинки модели в формат ASTC: видеокарты Apple хранят такие текстуры в 4–9 раз компактнее обычных
# и читают их без распаковки. Обычные картинки остаются в public/plain как запасной путь для других устройств.
# Нужен KTX-Software 4.4+ (https://github.com/KhronosGroup/KTX-Software/releases), путь к ktx в переменной KTX_BIN.
# Запуск: python3 tools/assets/astc_pack.py вход.glb выход.glb [--hq]   или   astc_pack.py --image вход.png|jpg|webp выход.atx [--flip]
# Крупные картинки (от 1024) и карты рельефа: блок 4×4, почти без потерь. Мелкие: блок 6×6. Для героев --hq: всё в 4×4.
# Картинки тяжелее 300 КБ кладутся рядом в папку tex, чтобы ни один файл игры не был больше 25 МБ.
# Формат .atx: gzip от «ATX1», ширина u16, высота u16, блок u8, sRGB u8, число уровней u8, 0, длины уровней u32, данные уровней.
import gzip, io, json, os, struct, subprocess, sys, tempfile
from PIL import Image
KTX = os.environ.get('KTX_BIN', 'ktx'); HQ = '--hq' in sys.argv; FLIP = '--flip' in sys.argv; OUTSIDE = 300 * 1024
argv = [a for a in sys.argv if not a.startswith('--') or a == '--image']

def encode(pic, srgb, flip=False, hq=False):
    w, h = pic.size; w4, h4 = max(4, round(w / 4) * 4), max(4, round(h / 4) * 4)
    if (w4, h4) != (w, h): pic = pic.resize((w4, h4), Image.LANCZOS)
    if flip: pic = pic.transpose(Image.FLIP_TOP_BOTTOM)
    alpha = pic.mode in ('RGBA', 'LA', 'PA') or 'transparency' in pic.info
    if alpha:
        pic = pic.convert('RGBA')
        if pic.getchannel('A').getextrema()[0] == 255: alpha = False
    if not alpha: pic = pic.convert('RGB')
    block = 4 if hq or not srgb or max(w4, h4) >= 1024 else 6
    with tempfile.TemporaryDirectory() as td:
        a, b = os.path.join(td, 'a.png'), os.path.join(td, 'b.ktx2'); pic.save(a, 'PNG')
        cmd = [KTX, 'create', '--format', f"ASTC_{block}x{block}_{'SRGB' if srgb else 'UNORM'}_BLOCK", '--assign-tf', 'srgb' if srgb else 'linear', '--astc-quality', 'thorough', '--generate-mipmap', a, b]
        r = subprocess.run(cmd, capture_output=True, text=True)
        if r.returncode: raise SystemExit('ktx: ' + r.stderr)
        k = open(b, 'rb').read()
    assert k[:12] == b'\xabKTX 20\xbb\r\n\x1a\n'; pw, ph = struct.unpack('<II', k[20:28]); levels = struct.unpack('<I', k[40:44])[0]; assert struct.unpack('<I', k[44:48])[0] == 0
    lv = [struct.unpack('<QQQ', k[80 + 24 * i:104 + 24 * i]) for i in range(levels)]
    out = b'ATX1' + struct.pack('<HHBBBB', pw, ph, block, 1 if srgb else 0, levels, 0) + b''.join(struct.pack('<I', l[1]) for l in lv) + b''.join(k[l[0]:l[0] + l[1]] for l in lv)
    return gzip.compress(out, 9, mtime=0), (pw, ph), alpha, block

if argv[1] == '--image':
    data, size, alpha, block = encode(Image.open(argv[2]), True, FLIP, True); open(argv[3], 'wb').write(data)
    print(argv[2], size, f'блок {block}', 'альфа' if alpha else '', os.path.getsize(argv[2]) // 1024, '->', len(data) // 1024, 'КБ'); sys.exit()

src, dst = argv[1], argv[2]; stem = os.path.splitext(os.path.basename(dst))[0]; texdir = os.path.join(os.path.dirname(dst), 'tex'); os.makedirs(texdir, exist_ok=True)
for f in os.listdir(texdir):
    if f.startswith(stem + '-'): os.remove(os.path.join(texdir, f))
d = open(src, 'rb').read(); n = struct.unpack('<I', d[12:16])[0]; j = json.loads(d[20:20 + n]); o = 20 + n
bn = struct.unpack('<I', d[o:o + 4])[0]; binb = d[o + 8:o + 8 + bn]
linear = set()  # карты рельефа и свойств поверхности хранятся в линейном виде, остальное в sRGB
for m in j.get('materials', []):
    for k in ('normalTexture', 'occlusionTexture'):
        if k in m: linear.add(j['textures'][m[k]['index']]['source'])
    p = m.get('pbrMetallicRoughness', {})
    if 'metallicRoughnessTexture' in p: linear.add(j['textures'][p['metallicRoughnessTexture']['index']]['source'])
views = j['bufferViews']; chunks = []; was = now = ext = 0
img_of = {im['bufferView']: i for i, im in enumerate(j.get('images', [])) if 'bufferView' in im}
for vi, v in enumerate(views):
    raw = binb[v.get('byteOffset', 0):v.get('byteOffset', 0) + v['byteLength']]
    if vi in img_of:
        ii = img_of[vi]; im = j['images'][ii]; data, size, alpha, block = encode(Image.open(io.BytesIO(raw)), ii not in linear, False, HQ)
        print(f"{im.get('name', ii)} {size[0]}x{size[1]} блок {block}{' линейная' if ii in linear else ''}{' с альфой' if alpha else ''}: {len(raw) // 1024} -> {len(data) // 1024} КБ")
        was += len(raw); now += len(data); im['mimeType'] = 'image/ktx2'
        if len(data) > OUTSIDE:
            name = f'{stem}-{ii}.atx'; open(os.path.join(texdir, name), 'wb').write(data); im['uri'] = 'tex/' + name; del im['bufferView']; ext += len(data); raw = b'\0\0\0\0'
        else: raw = data
    chunks.append(raw)
for tx in j.get('textures', []):
    s = tx.pop('source', None)
    if s is not None: tx.setdefault('extensions', {})['KHR_texture_basisu'] = {'source': s}
for key in ('extensionsUsed', 'extensionsRequired'):
    l = list(j.get(key, []))
    if j.get('textures') and 'KHR_texture_basisu' not in l: l.append('KHR_texture_basisu')
    if l: j[key] = l
buf = bytearray()
for v, raw in zip(views, chunks):
    while len(buf) % 4: buf.append(0)
    v['byteOffset'] = len(buf); v['byteLength'] = len(raw); buf += raw
while len(buf) % 4: buf.append(0)
j['buffers'][0]['byteLength'] = len(buf)
js = json.dumps(j, separators=(',', ':')).encode()
while len(js) % 4: js += b' '
out = b'glTF' + struct.pack('<II', 2, 12 + 8 + len(js) + 8 + len(buf)) + struct.pack('<I', len(js)) + b'JSON' + js + struct.pack('<I', len(buf)) + b'BIN\x00' + bytes(buf)
open(dst, 'wb').write(out); print(f'{src}: картинки {was // 1024} -> {now // 1024} КБ (из них отдельно {ext // 1024}) | файл {len(d) // 1024} -> {len(out) // 1024} КБ')
