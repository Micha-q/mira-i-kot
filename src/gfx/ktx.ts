// Сжатые текстуры ASTC. Видеокарты Apple хранят их в 4–9 раз компактнее обычных картинок и читают без распаковки,
// поэтому игра не упирается в предел видеопамяти Safari на телефоне. Файлы .atx готовит tools/assets/astc_pack.py.
// Если устройство не понимает ASTC или что-то пошло не так, берём обычные картинки из папки plain:
// игра выглядит так же, только занимает больше памяти.
import * as THREE from 'three';
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';

let ready = false, plain = false;
const WAIT = 40000;
const hurry = <T>(p: Promise<T>): Promise<T> => new Promise((res, rej) => { const t = setTimeout(() => rej(new Error('сжатые текстуры: долго')), WAIT); p.then((v) => { clearTimeout(t); res(v); }, (e) => { clearTimeout(t); rej(e); }); });
const fail = (e: unknown) => { if (!plain) { plain = true; console.warn('Сжатые текстуры недоступны, берём обычные:', e); } };

export function createRenderer(canvas: HTMLCanvasElement, lite: boolean) { return new THREE.WebGLRenderer({ canvas, antialias: !lite, powerPreference: 'high-performance', alpha: false, stencil: false }); }
/** Вызывается до загрузки моделей: выясняет, понимает ли видеокарта ASTC. */
export function initKtx(renderer: THREE.WebGLRenderer) {
  try { ready = renderer.extensions.has('WEBGL_compressed_texture_astc') && typeof DecompressionStream === 'function'; } catch { ready = false; }
  if (!ready) plain = true;
}
export const usingPlain = () => plain;

/** Разбор .atx: gzip от «ATX1», ширина u16, высота u16, блок u8, sRGB u8, число уровней u8, 0, длины уровней u32, данные. */
export function parseAtx(raw: ArrayBuffer): THREE.CompressedTexture {
  const v = new DataView(raw); if (v.byteLength < 16 || v.getUint32(0, true) !== 0x31585441) throw new Error('atx: не тот файл');
  const w = v.getUint16(4, true), h = v.getUint16(6, true), block = v.getUint8(8), srgb = v.getUint8(9) === 1, n = v.getUint8(10); if ((block !== 4 && block !== 6) || !n) throw new Error('atx: блок');
  const mips: { data: Uint8Array; width: number; height: number }[] = []; let off = 12 + 4 * n;
  for (let i = 0; i < n; i++) { const len = v.getUint32(12 + 4 * i, true); if (off + len > v.byteLength) throw new Error('atx: обрыв'); mips.push({ data: new Uint8Array(raw, off, len), width: Math.max(1, w >> i), height: Math.max(1, h >> i) }); off += len; }
  const t = new THREE.CompressedTexture(mips as any, w, h, block === 4 ? THREE.RGBA_ASTC_4x4_Format : THREE.RGBA_ASTC_6x6_Format, THREE.UnsignedByteType);
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.minFilter = n > 1 ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = false; t.needsUpdate = true; return t;
}
async function getAtx(url: string): Promise<THREE.CompressedTexture> {
  const r = await fetch(url); if (!r.ok || !r.body) throw new Error('atx: ' + r.status);
  return parseAtx(await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
}
// Быстрый запуск: у каждой отдельной текстуры есть облегчённая копия .lo.atx (сторона до 256, готовит tools/assets/atx_lo.py).
// До меню качаем только её, а полную подменяем позже в sharpen(). Картинки внутри моделей (адрес blob:) мелкие и идут как есть.
const blurry: { t: THREE.CompressedTexture; url: string }[] = [];
async function fetchAtx(url: string): Promise<THREE.CompressedTexture> {
  if (!url.endsWith('.atx') || url.endsWith('.lo.atx') || url.startsWith('blob:') || url.startsWith('data:')) return getAtx(url);
  const t = await getAtx(url.slice(0, -4) + '.lo.atx'); blurry.push({ t, url }); return t;
}
let sharp: Promise<number> | null = null;
/** Подменяет облегчённые текстуры полными, по одной, не мешая игре. Сначала герои, потом город. Возвращает число подменённых. */
export function sharpen(): Promise<number> {
  return sharp ??= (async () => {
    let n = 0; const first = (u: string) => (/chars\/tex\/(mira|cat)/.test(u) ? 0 : /chars\//.test(u) ? 1 : 2);
    for (;;) {
      blurry.sort((a, b) => first(a.url) - first(b.url)); const q = blurry.shift(); if (!q) break;
      try {
        const full = await getAtx(q.url); await new Promise((r) => setTimeout(r, 0));
        // сначала освобождаем память видеокарты, потом меняем уровни: так three.js заново создаёт текстуру нужного размера
        q.t.dispose(); q.t.mipmaps = full.mipmaps; (q.t as any).image = { width: full.image.width, height: full.image.height }; q.t.minFilter = full.minFilter; q.t.needsUpdate = true; n++;
      } catch { /* нет сети: остаётся облегчённая, игра идёт дальше */ }
    }
    sharp = null; return n;
  })();
}
export const blurryLeft = () => blurry.length;
// GLTFLoader отдаёт сюда картинки моделей; ему нужен только метод load.
const atxLoader = { load(url: string, onLoad: (t: THREE.Texture) => void, _p?: unknown, onError?: (e: unknown) => void) { fetchAtx(url).then(onLoad, (e) => onError?.(e)); } };

export async function loadGlb(base: string, file: string): Promise<GLTF> {
  if (ready && !plain) { try { return await hurry(new GLTFLoader().setKTX2Loader(atxLoader as any).loadAsync(base + file)); } catch (e) { fail(e); } }
  return new GLTFLoader().loadAsync(base + 'plain/' + file);
}
/** Отдельная картинка: name без расширения, ext — расширение обычной копии. flip: обычная копия переворачивается, сжатая уже записана перевёрнутой. */
export async function loadTex(base: string, name: string, ext: string, flip: boolean): Promise<THREE.Texture> {
  if (ready && !plain) { try { return await hurry(fetchAtx(base + name + '.atx')); } catch (e) { fail(e); } }
  const t = await new THREE.TextureLoader().loadAsync(base + 'plain/' + name + '.' + ext); t.flipY = flip; t.colorSpace = THREE.SRGBColorSpace; return t;
}
