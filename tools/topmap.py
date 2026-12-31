# Картинка районов сверху по выгрузке tests/unit/topmap.test.ts: python3 tools/topmap.py /tmp/map.json /tmp/map.png [район]
import json, sys, math
from PIL import Image, ImageDraw
src, out = sys.argv[1], sys.argv[2]; only = int(sys.argv[3]) if len(sys.argv) > 3 else 0; MASK = len(sys.argv) > 4
ds = [d for d in json.load(open(src)) if not only or d['id'] == only]
K = 6 if only else 3
x0 = min(d['ox'] for d in ds); z0 = min(d['oz'] for d in ds); x1 = max(d['ox'] for d in ds) + 200; z1 = max(d['oz'] for d in ds) + 200
im = Image.new('RGB', (int((x1 - x0) * K), int((z1 - z0) * K)), '#222'); dr = ImageDraw.Draw(im)
COL = {'.': '#cfc7b6', '=': '#6c7280', ',': '#8cc063', '~': '#5aa0d0', ':': '#e0d2b0', '_': '#d8c9a8', '#': '#999', 'B': '#cfc7b6'}
def hcol(h):
    return '#f2e2c4' if h < 4 else '#e9b98a' if h < 7.5 else '#d98a5a' if h < 11 else '#b8553e' if h < 15.5 else '#7a2f6a' if h < 21 else '#3a2a7a'
for d in ds:
    for j, row in enumerate(d['cells']):
        for i, c in enumerate(row):
            X = (d['ox'] + i * 10 - x0) * K; Z = (d['oz'] + j * 10 - z0) * K
            dr.rectangle([X, Z, X + 10 * K - 1, Z + 10 * K - 1], fill=COL.get(c, '#f0f'))
    if d.get('clear') and MASK:
        import base64
        bits = base64.b64decode(d['clear'])
        for j in range(200):
            for i in range(200):
                if bits[(j * 200 + i) >> 3] & (1 << ((j * 200 + i) & 7)):
                    X = (d['ox'] + i - x0) * K; Z = (d['oz'] + j - z0) * K
                    dr.rectangle([X, Z, X + K - 1, Z + K - 1], fill='#f7b0c8')
    for b in d['blds']:
        cx, cz = (b['x0'] + b['x1']) / 2, (b['z0'] + b['z1']) / 2; w, l = b['x1'] - b['x0'], b['z1'] - b['z0']; c, s = math.cos(b['a']), math.sin(b['a'])
        pts = [((cx + c * u + s * v - x0) * K, (cz - s * u + c * v - z0) * K) for u, v in [(-w / 2, -l / 2), (w / 2, -l / 2), (w / 2, l / 2), (-w / 2, l / 2)]]
        dr.polygon(pts, fill=hcol(b['h']), outline='#333' if not b.get('n') else '#000')
        if b.get('n'): dr.text(((cx - x0) * K - 3, (cz - z0) * K - 5), b.get('n'), fill='#000')
    for k, x, z in d['decor']:
        X, Z = (x - x0) * K, (z - z0) * K
        if k == 'tree': dr.ellipse([X - 1.6 * K, Z - 1.6 * K, X + 1.6 * K, Z + 1.6 * K], fill='#3f8f3a')
        else: dr.rectangle([X - K, Z - K, X + K, Z + K], fill='#444')
for d in ds:
    for pl in d.get('places', []):
        pts = [((x - x0) * K, (z - z0) * K) for x, z in pl['pts']]
        if pl['k'] == 'lane': dr.line(pts, fill='#7a5cff', width=max(2, int(pl['w'] * K * 0.35)))
        else:
            rx, rz = pl['r'] * K, (pl.get('rz') or pl['r']) * K
            dr.ellipse([pts[0][0] - rx, pts[0][1] - rz, pts[0][0] + rx, pts[0][1] + rz], outline='#7a5cff' if pl['k'] == 'square' else '#1c8a2a', width=3)
for d in ds:
    if not MASK: break
    for t, x, z, y in d['ents']:
        X, Z = (x - x0) * K, (z - z0) * K; dr.ellipse([X - 3, Z - 3, X + 3, Z + 3], outline='#c00' if y > 2.5 else '#06c', width=2)
    for x, z in d['climbs']:
        X, Z = (x - x0) * K, (z - z0) * K; dr.rectangle([X - 3, Z - 3, X + 3, Z + 3], outline='#080', width=2)
    for a, b, c, e, k in d['wires']:
        dr.line([(a - x0) * K, (b - z0) * K, (c - x0) * K, (e - z0) * K], fill='#111', width=1)
im.save(out); print(im.size)
