// Фасады домов: стены с отделкой, окна с рамами, балконы, двери, витрины с вывесками, крыши.
// Каждая сторона дома рисуется в своей системе координат: x — вдоль стены, y — вверх, z — наружу.
import type { Bay, Bld, District, GDet, Plan, Side } from '../world/defs';
import { facadePlan } from '../world/dress';
import { rng, sideInfo } from '../world/layout';
import { GB, mix, shade } from './gb';
import { acunit, flowerPatch, sub, type DSet } from './decor';

export interface SignQ { p: number[][]; i: number }
/** near — мелкие детали фасада: рисуются только вблизи, как и уличная мелочь. */
// near — мелочь, видимая вблизи и отбрасывающая тень; flat — плоская мелочь на стене без тени (2.11.0).
export type FSet = DSet & { signs: SignQ[]; near?: GB; flat?: GB };
type R = () => number;
export const SIGN_NAMES = ['БУЛОЧНАЯ', 'ЦВЕТЫ', 'КНИГИ', 'МОЛОКО', 'РЫБА', 'ЧАЙ', 'ИГРУШКИ', 'ПОЧТА', 'АПТЕКА', 'КАФЕ', 'ФРУКТЫ', 'ПЕКАРНЯ', 'ЛАПША', 'МОРОЖЕНОЕ', 'ОВОЩИ', 'ЗООМАГАЗИН', 'ПРАЧЕЧНАЯ', 'ВЕЛОСИПЕДЫ', 'ТКАНИ', 'ЧАСЫ', 'СЫР', 'ПИРОЖКИ', 'РЕМОНТ', 'НИТКИ', 'КАКАО', 'МЁД', 'ФОТО', 'КРАСКИ', 'ПОНЧИКИ', 'СУВЕНИРЫ', 'МАСТЕРСКАЯ', 'ГАЗЕТЫ'];
export const SIGN_COLS = [0xd8493c, 0x2f7fb8, 0x3f9a6a, 0xf2b63c, 0x8a5fb0, 0xe8734a, 0x2f9aa0, 0xf4f1e8, 0x3d4a5c, 0xe86a92, 0x7a5a3e, 0x58a84a];
const GLASS = [0x86b5cc, 0x668da8, 0x9bb7c7, 0x7695b5], CURT = [0xfff6e6, 0xf6d9c4, 0xd9e8f2, 0xf2e3a8, 0xe3d2f0, 0xcfe6d2, 0xffffff];
const DOORS = [0x7a5a3c, 0x4f6a8a, 0x8a4a3a, 0x4f7a5a, 0x3d4a5c, 0xb8553e, 0x2f6f73, 0xe8c15a], AWN = [0xe85d4a, 0x4aa3df, 0x6cc070, 0xf2b63c, 0xe86a92, 0x2f9aa0, 0x8a5fb0];
const pick = <T,>(r: R, a: T[]): T => a[(r() * a.length) | 0];
const sync = (S: DSet) => { S.lit.like(S.g); S.gl.like(S.g); (S as FSet).near?.like(S.g); (S as FSet).flat?.like(S.g); };
const fine = (S: DSet): GB => (S as FSet).flat ?? (S as FSet).near ?? S.g;

/** Рамка вокруг проёма: плоское кольцо с боковинами. */
function ring(g: GB, x0: number, y0: number, x1: number, y1: number, F: number, Z: number, col: number, bottom = true) {
  if (bottom) g.quad([x0 - F, y0 - F, Z], [x1 + F, y0 - F, Z], [x1, y0, Z], [x0, y0, Z], col);
  const yb = bottom ? y0 - F : y0;
  g.quad([x0, y1, Z], [x1, y1, Z], [x1 + F, y1 + F, Z], [x0 - F, y1 + F, Z], col); g.quad([x0 - F, yb, Z], [x0, y0, Z], [x0, y1, Z], [x0 - F, y1 + F, Z], col); g.quad([x1, y0, Z], [x1 + F, yb, Z], [x1 + F, y1 + F, Z], [x1, y1, Z], col);
  const s = shade(col, 0.82); g.quad([x0 - F, yb, 0], [x0 - F, yb, Z], [x0 - F, y1 + F, Z], [x0 - F, y1 + F, 0], s); g.quad([x1 + F, yb, Z], [x1 + F, yb, 0], [x1 + F, y1 + F, 0], [x1 + F, y1 + F, Z], shade(col, 0.9)); g.quad([x0 - F, y1 + F, Z], [x1 + F, y1 + F, Z], [x1 + F, y1 + F, 0], [x0 - F, y1 + F, 0], shade(col, 1.05));
}
function glass(S: DSet, r: R, x0: number, y0: number, x1: number, y1: number, z = 0.035, streak = true) {
  const c = pick(r, GLASS); S.lit.quad([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], c, 0.5, 0.56, 1, 0.9);
  const w = x1 - x0, h = y1 - y0;
  if(streak && w>.5 && h>.6){
    // Отражённая линия соседних крыш, тёмная глубина проёма, светлый край.
    const bias=r(),hz=z+.001;
    const line=y0+h*(.38+.16*bias);
    const tint=mix(c,0x23314a,.56);
    S.lit.quad([x0,y0,hz],[x1,y0,hz],[x1,line+.09,hz],[x0,line-.05,hz],tint,.64,.69,1,.84);
    const split=x0+w*(.3+.4*bias);
    S.lit.quad([split,line-.04,hz+.001],[x1,line-.04,hz+.001],[x1,line+.16,hz+.001],[split,line+.12,hz+.001],tint);
    const a=x0+w*(.08+bias*.23), sw=w*.12, sl=w*.35;
    const hc=mix(c,0xffffff,.34);
    S.lit.quad([a,y0,hz+.002],[a+sw,y0,hz+.002],[a+sw+sl,y1,hz+.002],[a+sl,y1,hz+.002],hc,.42,.48,.96,.87);
    S.lit.quad([x0,y1-h*.1,hz+.003],[x1,y1-h*.1,hz+.003],[x1,y1,hz+.003],[x0,y1,hz+.003],shade(c,.69));
  }
}
/** Окно: рама, стекло с бликом, переплёт, занавески, подоконник. */
function win(S: DSet, r: R, x: number, y: number, w: number, h: number, fc: number, o: { sill?: boolean; mull?: number; plain?: boolean } = {}) {
  const g = S.g, gn = fine(S), x0 = x - w / 2, x1 = x + w / 2, Z = 0.09; ring(g, x0, y, x1, y + h, 0.075, Z, fc, o.sill === false);
  glass(S, r, x0, y, x1, y + h); const k = r();
  if(!o.plain){
    // Внутренние откосы: светлый торец и тень над стеклом.
    for(const side of [-1,1]){
      const u=x+side*w*.5, v=u-side*.047;
      const a=Math.min(u,v),b=Math.max(u,v);
      gn.quad([a,y,.053],[b,y,.053],[b,y+h,.053],[a,y+h,.053],shade(fc,.62),.86,.86,.63,.61);
    }
    gn.quad([x0,y+h-.068,.054],[x1,y+h-.068,.054],[x1,y+h,.054],[x0,y+h,.054],shade(fc,.51));
    if(k>.64&&k<.81)for(let i=0;i<6;i++){
      const yb=y+h-.09-i*.074;
      gn.quad([x0+.05,yb-.056,.049],[x1-.05,yb-.056,.049],[x1-.05,yb,.049],[x0+.05,yb,.049],0xd3c9b1,.68,.68,.98,.98);
    }
  }
  if (!o.plain && k < 0.34) { const c = pick(r, CURT), cw = w * (0.2 + r() * 0.12); S.lit.quad([x0, y, 0.04], [x0 + cw, y, 0.04], [x0 + cw * 0.8, y + h, 0.04], [x0, y + h, 0.04], c, 0.8, 0.84, 1, 0.96); S.lit.quad([x1 - cw, y, 0.04], [x1, y, 0.04], [x1, y + h, 0.04], [x1 - cw * 0.8, y + h, 0.04], c, 0.84, 0.8, 0.96, 1); }
  else if (!o.plain && k < 0.5) { const c = pick(r, CURT), bh = h * (0.3 + r() * 0.35); S.lit.quad([x0, y + h - bh, 0.04], [x1, y + h - bh, 0.04], [x1, y + h, 0.04], [x0, y + h, 0.04], c, 0.82, 0.82, 1, 1); }
  const m = o.mull ?? (w > 1.25 ? 2 : 1);
  for (let i = 1; i <= m; i++) { const mx = x0 + (w * i) / (m + 1); g.quad([mx - 0.025, y, 0.06], [mx + 0.025, y, 0.06], [mx + 0.025, y + h, 0.06], [mx - 0.025, y + h, 0.06], fc); }
  if (h > 1.2 && !o.plain) g.quad([x0, y + h * 0.62, 0.06], [x1, y + h * 0.62, 0.06], [x1, y + h * 0.62 + 0.045, 0.06], [x0, y + h * 0.62 + 0.045, 0.06], fc);
  if (o.sill !== false) { const s0 = x0 - 0.14, s1 = x1 + 0.14, sy = y - 0.075; g.quad([s0, sy - 0.07, 0.17], [s1, sy - 0.07, 0.17], [s1, sy, 0.17], [s0, sy, 0.17], shade(fc, 0.94)); g.quad([s0, sy, 0.17], [s1, sy, 0.17], [s1, sy, 0], [s0, sy, 0], fc); g.quad([s0, sy - 0.07, 0], [s0, sy - 0.07, 0.17], [s0, sy, 0.17], [s0, sy, 0], shade(fc, 0.8)); g.quad([s1, sy - 0.07, 0.17], [s1, sy - 0.07, 0], [s1, sy, 0], [s1, sy, 0.17], shade(fc, 0.86)); g.quad([s0, sy - 0.07, 0], [s1, sy - 0.07, 0], [s1, sy - 0.07, 0.17], [s0, sy - 0.07, 0.17], shade(fc, 0.6)); }
}
/** Окно верхних этажей: те же рама, стекло, переплёт и подоконник, но без мелких откосов, которые снизу не видны. */
function winFar(S: DSet, r: R, x: number, y: number, w: number, h: number, fc: number) {
  const g = S.g, x0 = x - w / 2, x1 = x + w / 2, Z = 0.09, F = 0.075;
  g.quad([x0 - F, y - F, Z], [x1 + F, y - F, Z], [x1 + F, y + h + F, Z], [x0 - F, y + h + F, Z], fc);
  const c = pick(r, GLASS), k = r(); S.lit.quad([x0, y, Z + 0.004], [x - 0.025, y, Z + 0.004], [x - 0.025, y + h, Z + 0.004], [x0, y + h, Z + 0.004], c, 0.5, 0.56, 1, 0.9);
  S.lit.quad([x + 0.025, y, Z + 0.004], [x1, y, Z + 0.004], [x1, y + h, Z + 0.004], [x + 0.025, y + h, Z + 0.004], k < 0.45 ? pick(r, CURT) : mix(c, 0x23314a, 0.35), 0.62, 0.66, 0.95, 0.88);
  g.quad([x0 - 0.14, y - 0.145, 0.17], [x1 + 0.14, y - 0.145, 0.17], [x1 + 0.14, y - 0.075, 0], [x0 - 0.14, y - 0.075, 0], fc);
}
/** Балкон верхних этажей: плита, глухое ограждение и дверь. Снизу он читается так же, а весит в несколько раз меньше. */
function balconyFar(S: DSet, r: R, x: number, yb: number, w: number, fh: number, fc: number, wall: number, kind: number) {
  const g = S.g, hw = Math.min(1.5, w / 2 - 0.25), D = 1.0; const slab = mix(wall, 0xd8d2c8, 0.6);
  winFar(S, r, x - hw * 0.45, yb + 0.06, 0.85, Math.min(2.15, fh - 0.75), fc);
  g.box(x - hw, yb - 0.14, 0, x + hw, yb, D, slab, { ao: 0, noBack: true, noTop: true });
  const rc = kind === 0 ? 0xf4f1e8 : kind === 1 ? shade(wall, 0.82) : kind === 2 ? 0x4a525c : pick(r, [0x8fb8c8, 0xe8c9a0, 0xb8d0a8, 0xe8a898]);
  g.box(x - hw, yb, 0, x + hw, yb + 0.9, D, rc, { ao: 0.08, noBot: true, noBack: true, top: slab });
}
/** Полосатый козырёк: от стены вниз и наружу. */
function awning(g: GB, x0: number, x1: number, y: number, out: number, drop: number, col: number, stripe = 0.5) {
  const n = Math.max(2, Math.round((x1 - x0) / stripe)); const yo = y - drop;
  for (let i = 0; i < n; i++) { const a = x0 + ((x1 - x0) * i) / n, b = x0 + ((x1 - x0) * (i + 1)) / n; const c = i % 2 ? col : 0xfff6e6; g.quad([a, yo, out], [b, yo, out], [b, y, 0.02], [a, y, 0.02], c, 0.9, 0.9, 1, 1); g.quad([a, yo - 0.16, out], [b, yo - 0.16, out], [b, yo, out], [a, yo, out], shade(c, 0.92)); }
  g.quad([x0, yo, out], [x0, y, 0.02], [x1, y, 0.02], [x1, yo, out], shade(col, 0.55)); g.tri([x0, yo, out], [x0, y, 0.02], [x0, yo, 0.02], shade(col, 0.8)); g.tri([x1, yo, 0.02], [x1, y, 0.02], [x1, yo, out], shade(col, 0.85));
}
function balcony(S: DSet, r: R, x: number, yb: number, w: number, fh: number, fc: number, wall: number, kind: number, leaf: number[]) {
  const g = S.g, hw = Math.min(1.5, w / 2 - 0.25), D = 1.0; const slab = mix(wall, 0xd8d2c8, 0.6);
  // дверь на балкон и окно рядом
  win(S, r, x - hw * 0.45, yb + 0.06, 0.85, Math.min(2.15, fh - 0.75), fc, { sill: false, mull: 0 }); if (hw > 1.1) win(S, r, x + hw * 0.5, yb + 0.95, 0.8, Math.min(1.25, fh - 1.6), fc, { mull: 0 });
  g.box(x - hw, yb - 0.14, 0, x + hw, yb, D, slab, { ao: 0, noBack: true, top: shade(slab, 0.92) }); for (const s of [-1, 1]) g.tri([x + s * (hw - 0.12), yb - 0.14, 0], [x + s * (hw - 0.12), yb - 0.14, D * 0.8], [x + s * (hw - 0.12), yb - 0.6, 0], shade(slab, 0.7)), g.tri([x + s * (hw - 0.12), yb - 0.14, D * 0.8], [x + s * (hw - 0.12), yb - 0.14, 0], [x + s * (hw - 0.12), yb - 0.6, 0], shade(slab, 0.7));
  const rc = kind === 0 ? 0xf4f1e8 : kind === 1 ? shade(wall, 0.82) : kind === 2 ? 0x4a525c : pick(r, [0x8fb8c8, 0xe8c9a0, 0xb8d0a8, 0xe8a898]);
  if (kind === 2) { // прутья
    const n = Math.round(hw * 2 / 0.22); for (let i = 0; i <= n; i++) { const bx = x - hw + (hw * 2 * i) / n; g.quad([bx - 0.015, yb, D - 0.03], [bx + 0.015, yb, D - 0.03], [bx + 0.015, yb + 0.9, D - 0.03], [bx - 0.015, yb + 0.9, D - 0.03], rc); }
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const bz = 0.1 + i * 0.27; const bx = x + s * (hw - 0.03); if (s > 0) g.quad([bx, yb, bz + 0.015], [bx, yb, bz - 0.015], [bx, yb + 0.9, bz - 0.015], [bx, yb + 0.9, bz + 0.015], rc); else g.quad([bx, yb, bz - 0.015], [bx, yb, bz + 0.015], [bx, yb + 0.9, bz + 0.015], [bx, yb + 0.9, bz - 0.015], rc); }
  } else { g.box(x - hw, yb, D - 0.06, x + hw, yb + 0.86, D, rc, { ao: 0.1, noBot: true, noTop: true }); for (const s of [-1, 1]) g.box(Math.min(x + s * hw, x + s * (hw - 0.06)), yb, 0, Math.max(x + s * hw, x + s * (hw - 0.06)), yb + 0.86, D - 0.06, rc, { ao: 0.1, noBot: true, noTop: true, noBack: true }); }
  g.box(x - hw - 0.02, yb + 0.86, D - 0.09, x + hw + 0.02, yb + 0.93, D + 0.03, kind === 2 ? rc : shade(rc, 0.85), { ao: 0 }); for (const s of [-1, 1]) g.box(x + s * hw - 0.045, yb + 0.86, 0, x + s * hw + 0.045, yb + 0.93, D - 0.09, kind === 2 ? rc : shade(rc, 0.85), { ao: 0, noBack: true });
  const gn = fine(S);
  const k = r();
  if (k < 0.3) { const y = yb + fh - 0.75; gn.beam([x - hw + 0.05, y, D - 0.25], [x + hw - 0.05, y, D - 0.25], 0.012, 0xdfe4ea); let cx = x - hw + 0.2; const cols = [0xffffff, 0xf28ab2, 0x8ad0ff, 0xf7c948, 0x8fcf5f, 0xff9a6a, 0xa98be0]; while (cx < x + hw - 0.5) { const cw = 0.3 + r() * 0.3, ch = 0.4 + r() * 0.5, c = pick(r, cols); gn.quad([cx, y - ch, D - 0.25], [cx + cw, y - ch, D - 0.25], [cx + cw, y, D - 0.25], [cx, y, D - 0.25], c, 0.85, 0.85, 1, 1); cx += cw + 0.1 + r() * 0.15; } }
  else if (k < 0.62) { for (const s of [-1, 1]) if (r() < 0.75) { const px = x + s * (hw - 0.3); gn.cyl(px, yb, D - 0.32, 0.13, 0.16, 0.26, pick(r, [0xc9714d, 0xe8e2d4, 0x6f8fb0]), 7); gn.blob(px, yb + 0.5, D - 0.32, 0.26, 0.3, 0.26, pick(r, leaf), { seg: 6, rings: 4, seed: px }); } }
  else if (k < 0.8) { for (let i = 0; i < 3; i++) { const px = x - hw + 0.35 + i * (hw * 2 - 0.7) / 2; gn.box(px - 0.3, yb + 0.9, D - 0.02, px + 0.3, yb + 1.06, D + 0.2, 0x8a6a4a, { ao: 0 }); gn.blob(px, yb + 1.12, D + 0.09, 0.3, 0.15, 0.14, pick(r, leaf), { seg: 6, rings: 3, seed: px }); for (let j = 0; j < 3; j++) gn.ball(px - 0.2 + j * 0.2, yb + 1.22, D + 0.1 + (j % 2) * 0.05, 0.05, 0.045, 0.05, pick(r, [0xff7a5c, 0xf28ab2, 0xf7c948, 0xffffff, 0xa98be0]), 5, 3, 0); } }
}
function door(S: DSet, r: R, x: number, fc: number, wall: number, shop: boolean, canopy=true) {
  const g = S.g; const w = shop ? 1.0 : 0.95, h = 2.1, x0 = x - w / 2, x1 = x + w / 2; const dc = pick(r, DOORS);
  g.box(x0 - 0.5, 0, 0, x1 + 0.5, 0.14, 0.75, 0xc9c2b4, { ao: 0.1, noBack: true }); g.box(x0 - 0.3, 0.14, 0, x1 + 0.3, 0.26, 0.42, 0xd6cfc2, { ao: 0, noBack: true });
  ring(g, x0, 0.26, x1, 0.26 + h, 0.09, 0.1, fc, false); const y0 = 0.26;
  if (shop) { glass(S, r, x0 + 0.08, y0 + 0.3, x1 - 0.08, y0 + h - 0.1, 0.045); g.quad([x0, y0, 0.04], [x1, y0, 0.04], [x1, y0 + h, 0.04], [x0, y0 + h, 0.04], dc, 0.85, 0.85, 1, 1); g.box(x1 - 0.2, y0 + 0.9, 0.045, x1 - 0.14, y0 + 1.3, 0.09, 0xdfe4ea, { ao: 0, noBack: true }); }
  else {
    g.quad([x0, y0, 0.04], [x1, y0, 0.04], [x1, y0 + h, 0.04], [x0, y0 + h, 0.04], dc, 0.82, 0.82, 1, 1); const pc = shade(dc, 0.86); const k = r();
    if (k < 0.5) { for (const [a, b] of [[0.14, 0.9], [1.02, 1.95]]) g.quad([x0 + 0.13, y0 + a, 0.047], [x1 - 0.13, y0 + a, 0.047], [x1 - 0.13, y0 + b, 0.047], [x0 + 0.13, y0 + b, 0.047], pc); }
    else { g.quad([x0 + 0.13, y0 + 0.14, 0.047], [x1 - 0.13, y0 + 0.14, 0.047], [x1 - 0.13, y0 + 1.0, 0.047], [x0 + 0.13, y0 + 1.0, 0.047], pc); glass(S, r, x0 + 0.2, y0 + 1.2, x1 - 0.2, y0 + 1.9, 0.048, false); }
    g.ball(x1 - 0.14, y0 + 1.02, 0.09, 0.04, 0.04, 0.04, 0xe8c15a, 6, 4, 0); g.box(x0 + 0.25, y0 + 1.06, 0.045, x0 + 0.6, y0 + 1.12, 0.06, 0x3a3f48, { ao: 0, noBack: true });
  }
  // козырёк, фонарь, коврик
  if(!canopy)return;
  const ck = r();
  if (ck < 0.4) { g.box(x0 - 0.35, y0 + h + 0.22, 0, x1 + 0.35, y0 + h + 0.3, 0.8, shade(fc, 0.95), { ao: 0, noBack: true }); for (const s of [-1, 1]) g.beam([x + s * (w / 2 + 0.28), y0 + h + 0.22, 0.7], [x + s * (w / 2 + 0.28), y0 + h - 0.25, 0.03], 0.02, 0x4a525c); }
  else if (ck < 0.7) awning(g, x0 - 0.3, x1 + 0.3, y0 + h + 0.55, 0.8, 0.35, pick(r, AWN), 0.4);
  else { const yy = y0 + h + 0.2; g.quad([x0 - 0.4, yy, 0.7], [x, yy + 0.45, 0.7], [x, yy + 0.45, 0], [x0 - 0.4, yy, 0], 0x8c6a55); g.quad([x, yy + 0.45, 0.7], [x1 + 0.4, yy, 0.7], [x1 + 0.4, yy, 0], [x, yy + 0.45, 0], 0x7a5a48); g.tri([x0 - 0.4, yy, 0.7], [x1 + 0.4, yy, 0.7], [x, yy + 0.45, 0.7], shade(wall, 0.95)); g.quad([x1 + 0.4, yy, 0.7], [x0 - 0.4, yy, 0.7], [x0 - 0.4, yy, 0], [x1 + 0.4, yy, 0], shade(wall, 0.6)); }
  const lx = x1 + 0.32; g.box(lx - 0.035, y0 + 1.7, 0, lx + 0.035, y0 + 1.78, 0.12, 0x3a3f48, { ao: 0, noBack: true }); S.lit.ball(lx, y0 + 1.66, 0.12, 0.075, 0.1, 0.075, 0xfff3c0, 6, 4, 0);
  g.quad([x0 - 0.1, 0.268, 0.72], [x1 + 0.1, 0.268, 0.72], [x1 + 0.1, 0.268, 0.3], [x0 - 0.1, 0.268, 0.3], pick(r, [0x8a5a48, 0x4f7a5a, 0x7a6a9a, 0xb8553e]));
  g.box(x0 - 0.42, y0 + 1.35, 0.02, x0 - 0.2, y0 + 1.5, 0.035, 0x2f5f9a, { ao: 0, noBack: true });
}
function shopBay(S: FSet, r: R, bay: Bay, x: number, fc: number, base: number) {
  const g = S.g; const w = Math.min(bay.w - 0.5, 2.4), x0 = x - w / 2, x1 = x + w / 2;
  g.box(x0 - 0.1, 0, 0, x1 + 0.1, 0.55, 0.06, base, { ao: 0.15, noBack: true, noBot: true }); ring(g, x0, 0.58, x1, 2.45, 0.08, 0.1, fc, true); glass(S, r, x0, 0.58, x1, 2.45, 0.035);
  // Два подвесных светильника над товаром за стеклом.
  for(const side of [-1,1]){
    const cx=x+w*side*.255;
    S.lit.quad([cx-.01,2.04,.041],[cx+.01,2.04,.041],[cx+.01,2.45,.041],[cx-.01,2.45,.041],0x42455a);
    S.lit.quad([cx-.145,1.93,.042],[cx+.145,1.93,.042],[cx+.05,2.08,.042],[cx-.05,2.08,.042],0xf3a64c);
    S.lit.quad([cx-.12,1.9,.043],[cx+.12,1.9,.043],[cx+.145,1.94,.043],[cx-.145,1.94,.043],0xfff1b4);
  }
  // витрина: полка с товаром
  const cols = [0xe8584a, 0xf2c14a, 0x6cc48a, 0x4f9fe0, 0xf29a6a, 0xa98be0, 0xffffff, 0xf28ab2]; S.lit.quad([x0, 0.58, 0.04], [x1, 0.58, 0.04], [x1, 0.74, 0.04], [x0, 0.74, 0.04], 0xc79a5b);
  const n = Math.floor(w / 0.29); for (let i = 0; i < n; i++) { const cx = x0 + 0.2 + i * (w - 0.4) / Math.max(1, n - 1), ch = 0.18 + r() * 0.3, cw = 0.09 + r() * 0.05; S.lit.quad([cx - cw, 0.74, 0.042], [cx + cw, 0.74, 0.042], [cx + cw, 0.74 + ch, 0.042], [cx - cw, 0.74 + ch, 0.042], pick(r, cols), 0.85, 0.85, 1, 1); }
  g.quad([x - 0.025, 0.58, 0.06], [x + 0.025, 0.58, 0.06], [x + 0.025, 2.45, 0.06], [x - 0.025, 2.45, 0.06], fc);
}
/** Обрамление окна по характеру дома: 1 сандрик на кронштейнах, 2 лучковая арка, 3 широкий наличник с замком, 4 кирпичная перемычка. */
export const HEADS = 5;
function winHead(g: GB, x: number, y: number, w: number, h: number, kind: number, col: number) {
  const x0 = x - w / 2 - 0.1, x1 = x + w / 2 + 0.1, t = y + h + 0.075;
  if (kind === 1) { g.box(x0 - 0.07, t + 0.11, 0, x1 + 0.07, t + 0.19, 0.17, col, { ao: 0.05, noBack: true }); g.box(x0, t + 0.03, 0, x1, t + 0.11, 0.07, shade(col, 0.92), { ao: 0, noBack: true }); for (const s of [-1, 1]) g.box(x + s * (w / 2 + 0.03) - 0.045, t - 0.09, 0, x + s * (w / 2 + 0.03) + 0.045, t + 0.11, 0.13, shade(col, 0.84), { ao: 0, noBack: true }); }
  else if (kind === 2) { const n = 6, rise = 0.21; for (let i = 0; i < n; i++) { const a = x0 + ((x1 - x0) * i) / n, b = x0 + ((x1 - x0) * (i + 1)) / n; g.beam([a, t + 0.05 + rise * Math.sin((Math.PI * i) / n), 0.05], [b, t + 0.05 + rise * Math.sin((Math.PI * (i + 1)) / n), 0.05], 0.1, i % 2 ? col : shade(col, 0.93)); } g.box(x - 0.07, t + rise - 0.02, 0, x + 0.07, t + rise + 0.17, 0.13, shade(col, 0.86), { ao: 0, noBack: true }); }
  else if (kind === 3) { ring(g, x - w / 2 - 0.075, y - 0.075, x + w / 2 + 0.075, y + h + 0.075, 0.1, 0.055, col, false); g.box(x - 0.08, t + 0.02, 0, x + 0.08, t + 0.2, 0.12, shade(col, 0.88), { ao: 0, noBack: true }); }
  else if (kind === 4) { const n = Math.max(5, Math.round((x1 - x0) / 0.14)), dw = (x1 - x0) / n; for (let i = 0; i < n; i++) g.box(x0 + i * dw + 0.008, t + 0.01, 0, x0 + (i + 1) * dw - 0.008, t + 0.2 + (i === n >> 1 ? 0.05 : 0), 0.05 + (i === n >> 1 ? 0.03 : 0), shade(col, 0.88 + ((i * 7) % 4) * 0.05), { ao: 0, noBack: true }); }
}
/** Выступающая витрина: тумба, стойки, полки с объёмным товаром в глубине и стекло спереди. */
export const SHOWCASE = 0.3;
function showcase(S: FSet, r: R, bay: Bay, x: number, fc: number, base: number) {
  const g = S.g, D = SHOWCASE; const w = Math.min(bay.w - 0.5, 2.4), x0 = x - w / 2, x1 = x + w / 2;
  g.box(x0 - 0.12, 0, 0, x1 + 0.12, 0.56, D, base, { ao: 0.15, noBack: true, noBot: true }); g.box(x0 - 0.16, 0.56, 0, x1 + 0.16, 0.62, D + 0.05, shade(fc, 0.94), { ao: 0, noBack: true });
  g.box(x0 - 0.14, 2.44, 0, x1 + 0.14, 2.6, D + 0.03, fc, { ao: 0.05, noBack: true }); for (const s of [-1, 1]) g.box(Math.min(x + s * (w / 2), x + s * (w / 2 + 0.1)), 0.62, 0, Math.max(x + s * (w / 2), x + s * (w / 2 + 0.1)), 2.44, D, fc, { ao: 0.04, noBack: true });
  // глубина: тёмная задняя стенка, пол, лампа сверху
  const back = pick(r, [0x4a3f3a, 0x3d4652, 0x4f4438, 0x43504a]); S.lit.quad([x0, 0.62, 0.012], [x1, 0.62, 0.012], [x1, 2.44, 0.012], [x0, 2.44, 0.012], back, 0.7, 0.7, 1.15, 1.15);
  S.lit.quad([x0, 0.625, D - 0.02], [x1, 0.625, D - 0.02], [x1, 0.625, 0.012], [x0, 0.625, 0.012], 0xc79a5b); S.lit.box(x0 + 0.1, 2.36, 0.06, x1 - 0.1, 2.41, 0.16, 0xfff1b4, { ao: 0 });
  // товар в два ряда: дальний ряд на ступеньке выше ближнего
  const cols = [0xe8584a, 0xf2c14a, 0x6cc48a, 0x4f9fe0, 0xf29a6a, 0xa98be0, 0xffffff, 0xf28ab2]; S.lit.box(x0 + 0.04, 0.625, 0.02, x1 - 0.04, 0.9, 0.13, 0xb08a58, { ao: 0.05 }); S.lit.box(x0 + 0.04, 1.5, 0.02, x1 - 0.04, 1.54, 0.15, 0xb08a58, { ao: 0 });
  const n = Math.max(3, Math.floor(w / 0.3)); const kind = (r() * 3) | 0;
  for (let i = 0; i < n; i++) { const cx = x0 + 0.2 + (i * (w - 0.4)) / Math.max(1, n - 1);
    const a = 0.07 + r() * 0.04, ah = 0.16 + r() * 0.22, c1 = pick(r, cols); if (kind === 0) S.lit.box(cx - a, 0.9, 0.035, cx + a, 0.9 + ah, 0.115, c1, { ao: 0.05 }); else if (kind === 1) S.lit.cyl(cx, 0.9, 0.075, a * 0.8, a * 0.6, ah, c1, 7, { ao: 0.05 }); else S.lit.ball(cx, 0.9 + a, 0.075, a, a, a * 0.8, c1, 7, 4, 0);
    const b = 0.06 + r() * 0.04, bh = 0.1 + r() * 0.16, c2 = pick(r, cols); if (i % 2 === 0 || kind === 2) S.lit.box(cx - b, 0.63, 0.17, cx + b, 0.63 + bh, 0.25, c2, { ao: 0.05 }); else S.lit.ball(cx, 0.63 + b, 0.21, b, b, b, c2, 7, 4, 0);
    if (i % 2) { const t = 0.05 + r() * 0.03, th = 0.14 + r() * 0.18; S.lit.box(cx - t, 1.54, 0.04, cx + t, 1.54 + th, 0.12, pick(r, cols), { ao: 0.05 }); } }
  // стекло с бликом и тонкий средник
  const gz = D - 0.015; S.gl.quad([x0, 0.62, gz], [x1, 0.62, gz], [x1, 2.44, gz], [x0, 2.44, gz], 0xbfe6ea); const sx = x0 + w * (0.12 + r() * 0.2);
  S.gl.quad([sx, 0.62, gz + 0.002], [sx + w * 0.12, 0.62, gz + 0.002], [sx + w * 0.42, 2.44, gz + 0.002], [sx + w * 0.3, 2.44, gz + 0.002], 0xffffff);
  g.box(x - 0.022, 0.62, D - 0.03, x + 0.022, 2.44, D, fc, { ao: 0, noBack: true });
}
function garageBay(S: DSet, r: R, bay: Bay, x: number, h: number, fc: number) {
  const g = S.g; const w = bay.w - 0.7, x0 = x - w / 2, x1 = x + w / 2, y1 = Math.min(h - 0.45, 2.3); const dc = pick(r, [0x7d8a94, 0x8f6b5a, 0x6f8a7a, 0x5f7a9a, 0xb8b2a4, 0x9a5a48, 0x4f6a8a]);
  ring(g, x0, 0, x1, y1, 0.1, 0.08, shade(fc, 0.9), false); const n = Math.round(y1 / 0.24);
  for (let i = 0; i < n; i++) { const a = (y1 * i) / n, b = (y1 * (i + 1)) / n; g.quad([x0, a, 0.03], [x1, a, 0.03], [x1, b, 0.055], [x0, b, 0.055], dc, 0.8, 0.8, 1, 1); }
  g.box(x - 0.12, 0.35, 0.05, x + 0.12, 0.42, 0.09, 0x3a3f48, { ao: 0, noBack: true }); if (r() < 0.5) { g.box(x - 0.06, y1 + 0.16, 0, x + 0.06, y1 + 0.22, 0.14, 0x3a3f48, { ao: 0, noBack: true }); S.lit.ball(x, y1 + 0.13, 0.14, 0.07, 0.07, 0.07, 0xfff3c0, 6, 4, 0); }
}
/** Плющ на стене: гроздь плоских листьев. */
/** fineG — куда рисовать полную листву (набор «вблизи»). Тогда в общий набор идёт облегчённый слой: издалека он читается так же, а весит вчетверо меньше. */
export function ivy(g: GB, r: R, x: number, y0: number, w: number, h: number, leaf: number[], fineG: GB = g) {
  const lod = fineG !== g, gf = fineG;
  // Лоза с ветвями, тёмным слоем под кроной и заострёнными листьями.
  // Корень в земле: комель у самой стены и холмик почвы, иначе пучок выглядит висящим.
  gf.ball(x,y0,.11,.2,.045,.1,0x4c3a2c,7,3,.1);
  g.quad([x-.034,y0,.074],[x+.034,y0,.074],[x+.02,y0+.3,.076],[x-.02,y0+.3,.076],0x4a5a34);
  for(let branch=0;branch<4;branch++){
    const lean=(branch-1.5)*w*.26,top=h*(.58+r()*.42);
    const count=Math.ceil(top/.126);
    let a=[x,y0,.072],ca=a;
    for(let j=1;j<=count;j++){
      const t=j/count,u=x+t*lean+.105*Math.sin(8*t+branch),v=y0+t*top;
      const b=[u,v,.078];
      {const wa=.02-.008*(j-1)/count,wb=.02-.008*t;gf.quad([a[0]-wa,a[1],a[2]],[a[0]+wa,a[1],a[2]],[u+wb,v,.078],[u-wb,v,.078],0x516437);}
      a=b;
      const coarse=lod&&(j%4===0||j===count);
      if(coarse){g.quad([ca[0]-.022,ca[1],.066],[ca[0]+.022,ca[1],.066],[u+.016,v,.066],[u-.016,v,.066],0x516437);ca=b;}
      for(const s of [-1,1]){
        const len=(.09+.13*r())*(1-.36*t),yy=v+.06*r(),z=.078+.037*r(),dx=len*s;
        const col=shade(pick(r,leaf),.74+.36*t+.22*r());
        const A=[u,yy,.08],B=[u+dx*.64,yy+len*.22,z],C=[u+dx,yy-len*.69,z+.044],D=[u+dx*.21,yy-len*.63,z+.025];
        if(s===1)gf.quad(A,D,C,B,col,.57,.88,1.07,1);
        else gf.quad(A,B,C,D,col,.57,1,1.07,.88);
        if(coarse){
          // крупный лист нижнего слоя: чуть темнее и ближе к стене, вблизи его закрывает полная листва
          const L=len*2.3,ex=L*s,dk=shade(col,.86);
          const A2=[u,v,.067],B2=[u+ex*.64,v+L*.22,.07],C2=[u+ex,v-L*.69,.074],D2=[u+ex*.21,v-L*.63,.07];
          if(s===1)g.quad(A2,D2,C2,B2,dk,.6,.88,1.05,1);
          else g.quad(A2,B2,C2,D2,dk,.6,1,1.05,.88);
        }
      }
    }
  }
}
/**
 * Плющ, по которому лазает кот: ствол от опоры до верха и плети с листьями.
 * Каждый лист сидит на плети, плети выходят из ствола: ничего не висит отдельно.
 * Рисуется в местных осях стены (x вдоль, z наружу), как фасад.
 */
export function vine(g: GB, r: R, y0: number, y1: number, leaf: number[], rooted: boolean) {
  const H = y1 - y0, Z = 0.1;
  if (rooted) g.ball(0, y0, Z + 0.04, 0.24, 0.05, 0.12, 0x4c3a2c, 7, 3, 0.1);
  g.cyl(0, y0, Z, 0.036, 0.022, H + 0.05, 0x5a4a32, 5, { noCap: true });
  const leafAt = (u: number, v: number, z: number, s: number, size: number, tone: number) => {
    const len = size, dx = len * s, yy = v, zz = z + 0.012 + 0.04 * r(); const col = shade(pick(r, leaf), tone);
    const A = [u, yy, z + 0.004], B = [u + dx * 0.64, yy + len * 0.22, zz], C = [u + dx, yy - len * 0.69, zz + 0.05], D = [u + dx * 0.21, yy - len * 0.63, zz + 0.028];
    if (s === 1) g.quad(A, D, C, B, col, 0.57, 0.88, 1.07, 1); else g.quad(A, B, C, D, col, 0.57, 1, 1.07, 0.88);
    // изнанка: плющ на стеклянной стене и на шпалере виден с обеих сторон
    const dk = shade(col, 0.78); if (s === 1) g.quad(A, B, C, D, dk, 0.57, 1, 1.07, 0.88); else g.quad(A, D, C, B, dk, 0.57, 0.88, 1.07, 1);
  };
  // листья на самом стволе
  for (let y = y0 + 0.12; y < y1; y += 0.2) for (const s of [-1, 1]) leafAt(0.005, y + 0.07 * r(), Z + 0.03, s, 0.17 + 0.1 * r(), 0.72 + 0.3 * r());
  // плети: отходят от ствола через равные промежутки, попеременно влево и вправо
  const n = Math.max(3, Math.round(H / 0.75));
  for (let i = 0; i < n; i++) {
    const side = i % 2 ? 1 : -1, from = y0 + (H * i) / n * 0.96 + 0.05, top = Math.min(y1 - from + 0.05, 1.5 + 0.9 * r()), reach = 0.3 + 0.2 * r(), count = Math.max(3, Math.ceil(top / 0.15)), ph = 6.28 * r();
    let a = [0, from, Z + 0.01];
    for (let j = 1; j <= count; j++) {
      const t = j / count, u = side * reach * Math.sin(t * 1.9) + 0.05 * Math.sin(7 * t + ph) * t, v = from + t * top, wa = 0.018 - 0.008 * (j - 1) / count, wb = 0.018 - 0.008 * t;
      g.quad([a[0] - wa, a[1], a[2]], [a[0] + wa, a[1], a[2]], [u + wb, v, Z + 0.012], [u - wb, v, Z + 0.012], 0x516437); a = [u, v, Z + 0.012];
      for (const s of [-1, 1]) leafAt(u, v + 0.05 * r(), Z + 0.014, s, (0.15 + 0.13 * r()) * (1 - 0.3 * t), 0.74 + 0.34 * t + 0.2 * r());
    }
  }
}
function pipe(g: GB, x: number, h: number, col: number) { g.cyl(x, 0.05, 0.1, 0.045, 0.045, h - 0.2, col, 6, { ao: 0.05, noCap: true }); for (let y = 0.6; y < h - 0.4; y += 1.9) g.box(x - 0.07, y, 0, x + 0.07, y + 0.05, 0.16, shade(col, 0.8), { ao: 0, noBack: true }); g.beam([x, 0.12, 0.1], [x, 0.04, 0.26], 0.042, col); }

// Детали первого этажа (2.11.0): решётка на окне, приямок, доска объявлений, кран с ведром, кормушка, люк в подвал, перила, ящик с молоком, блюдце для кота.
// x — место вдоль стены, v — ширина окна под решёткой, wh — высота окна первого этажа.
function groundDet(g: GB, k: GDet['k'], x: number, v: number, wh: number, seed: number, base: number, fc: number) {
  const rr = rng(seed), iron = 0x2e3138, wood = pick(rr, [0x8a6a4a, 0x6f5540, 0x9a7b55]), fl = { ao: 0, noBack: true };
  if (k === 'grille') {
    const w = v + 0.12, x0 = x - w / 2, x1 = x + w / 2, y1 = 1.03 + wh, n = Math.max(4, Math.round(w / 0.17));
    for (const [px, py] of [[x0, 0.97], [x1, 0.97], [x0, y1], [x1, y1]]) g.box(px - 0.018, py - 0.018, 0, px + 0.018, py + 0.018, 0.13, iron, fl);
    for (const py of [0.97, y1, (0.97 + y1) / 2]) g.box(x0 - 0.02, py - 0.016, 0.105, x1 + 0.02, py + 0.016, 0.135, iron, { ao: 0 });
    for (let i = 0; i <= n; i++) { const px = x0 + (w * i) / n; g.box(px - 0.011, 0.97, 0.11, px + 0.011, y1, 0.13, iron, { ao: 0, noBack: true, noTop: true, noBot: true }); }
    const ym = (0.97 + y1) / 2; for (const [sx, sy] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) g.beam([x + sx * 0.13, ym, 0.14], [x, ym + sy * 0.13 * 1.5, 0.14], 0.012, 0x4a4f57);
  } else if (k === 'well') {
    const st = mix(base, 0x9a958c, 0.5);
    g.box(x - 0.34, 0.05, 0, x + 0.34, 0.4, 0.076, fc, fl); g.box(x - 0.29, 0.09, 0.076, x + 0.29, 0.36, 0.084, 0x3d5063, fl); g.box(x - 0.012, 0.09, 0.084, x + 0.012, 0.36, 0.09, fc, fl);
    g.box(x - 0.5, 0, 0, x - 0.38, 0.2, 0.5, st, { ao: 0.12, noBack: true, noBot: true }); g.box(x + 0.38, 0, 0, x + 0.5, 0.2, 0.5, shade(st, 0.96), { ao: 0.12, noBack: true, noBot: true }); g.box(x - 0.38, 0, 0.38, x + 0.38, 0.2, 0.5, shade(st, 1.03), { ao: 0.12, noBot: true });
    g.box(x - 0.38, 0, 0.09, x + 0.38, 0.1, 0.38, 0x1d2026, { ao: 0, noBot: true, noBack: true }); for (let i = -3; i <= 3; i++) g.box(x + i * 0.1 - 0.012, 0.1, 0.09, x + i * 0.1 + 0.012, 0.13, 0.38, 0x8a9098, { ao: 0, noBot: true });
  } else if (k === 'board') {
    g.box(x - 0.39, 1.08, 0, x + 0.39, 1.7, 0.05, wood, fl); g.box(x - 0.34, 1.13, 0.05, x + 0.34, 1.65, 0.056, 0xc9a877, fl); g.box(x - 0.44, 1.7, 0, x + 0.44, 1.745, 0.13, shade(wood, 0.78), fl);
    const paper = [0xf4f1e8, 0xf7e08a, 0xf2b8c6, 0xbfe0f2, 0xd4efc0, 0xf4f1e8], n = 4 + ((rr() * 3) | 0);
    for (let i = 0; i < n; i++) { const px = x - 0.25 + (i % 3) * 0.25 + (rr() - 0.5) * 0.06, py = 1.2 + ((i / 3) | 0) * 0.24 + (rr() - 0.5) * 0.04, pw = 0.07 + rr() * 0.035, ph = 0.085 + rr() * 0.03, pc = paper[(rr() * paper.length) | 0];
      g.box(px - pw, py, 0.056, px + pw, py + ph * 2, 0.061, pc, fl); g.box(px - 0.012, py + ph * 2 - 0.03, 0.061, px + 0.012, py + ph * 2 - 0.006, 0.068, pick(rr, [0xb8473a, 0x2f5f9a, 0x3f7a5a]), fl);
      for (let j = 0; j < 2; j++) g.quad([px - pw + 0.02, py + 0.035 + j * 0.04, 0.0625], [px + pw - 0.02, py + 0.035 + j * 0.04, 0.0625], [px + pw - 0.02, py + 0.047 + j * 0.04, 0.0625], [px - pw + 0.02, py + 0.047 + j * 0.04, 0.0625], 0x6a6f78); }
  } else if (k === 'tap') {
    const brass = 0xb08a4a, bc = pick(rr, [0xaab2b8, 0x4f86b0, 0xb8473a, 0x6a9a6a]);
    g.cyl(x, 0, 0.07, 0.024, 0.024, 0.66, 0x7d8a94, 6, { noCap: true }); for (const py of [0.2, 0.52]) g.box(x - 0.05, py, 0, x + 0.05, py + 0.04, 0.1, 0x5d6670, fl);
    g.beam([x, 0.64, 0.07], [x, 0.64, 0.24], 0.026, brass); g.beam([x, 0.64, 0.24], [x, 0.56, 0.24], 0.022, brass); g.box(x - 0.055, 0.69, 0.05, x + 0.055, 0.705, 0.11, 0xb8473a, { ao: 0 }); g.box(x - 0.012, 0.66, 0.07, x + 0.012, 0.69, 0.09, brass, { ao: 0 });
    g.box(x - 0.24, 0, 0.1, x + 0.24, 0.022, 0.52, 0x4a4f57, { ao: 0, noBot: true }); for (let i = -2; i <= 2; i++) g.box(x + i * 0.09 - 0.012, 0.022, 0.12, x + i * 0.09 + 0.012, 0.03, 0.5, 0x23262c, { ao: 0, noBot: true });
    g.cyl(x, 0.022, 0.3, 0.115, 0.15, 0.27, bc, 9, { ao: 0.12, cap: 0x6fa8cf }); g.box(x - 0.16, 0.2, 0.29, x + 0.16, 0.215, 0.31, shade(bc, 0.7), { ao: 0 });
  } else if (k === 'feeder') {
    const rc = pick(rr, [0xb8473a, 0x3f7a5a, 0x2f5f9a, 0xd9a441]);
    g.beam([x, 1.93, 0], [x, 1.93, 0.3], 0.02, iron); g.beam([x, 1.69, 0.02], [x, 1.91, 0.26], 0.016, iron); g.box(x - 0.17, 1.95, 0.13, x + 0.17, 1.985, 0.43, wood, { ao: 0 });
    for (const sx of [-1, 1]) g.box(x + sx * 0.17 - 0.012, 1.985, 0.13, x + sx * 0.17 + 0.012, 2.015, 0.43, shade(wood, 0.85), { ao: 0 }); g.box(x - 0.17, 1.985, 0.418, x + 0.17, 2.015, 0.43, shade(wood, 0.85), { ao: 0 });
    for (const sx of [-1, 1]) for (const pz of [0.16, 0.4]) g.box(x + sx * 0.14 - 0.01, 1.985, pz - 0.01, x + sx * 0.14 + 0.01, 2.2, pz + 0.01, shade(wood, 0.8), { ao: 0 });
    g.quad([x - 0.21, 2.19, 0.47], [x + 0.21, 2.19, 0.47], [x + 0.21, 2.31, 0.28], [x - 0.21, 2.31, 0.28], rc); g.quad([x + 0.21, 2.19, 0.09], [x - 0.21, 2.19, 0.09], [x - 0.21, 2.31, 0.28], [x + 0.21, 2.31, 0.28], shade(rc, 0.86));
    for (const sx of [-1, 1]) g.tri(sx > 0 ? [x + 0.21, 2.19, 0.47] : [x - 0.21, 2.19, 0.09], sx > 0 ? [x + 0.21, 2.19, 0.09] : [x - 0.21, 2.19, 0.47], [x + sx * 0.21, 2.31, 0.28], shade(rc, 0.72));
    g.box(x - 0.1, 1.985, 0.2, x + 0.08, 2, 0.36, 0xd9b877, { ao: 0 });
    if (rr() < 0.6) { const bx = x + (rr() - 0.5) * 0.14, bc = pick(rr, [0x8a6a4a, 0xd9a441, 0x6f8fb0, 0x5a5f66]); g.ball(bx, 2.045, 0.3, 0.04, 0.036, 0.055, bc, 6, 4, 0); g.ball(bx, 2.085, 0.34, 0.026, 0.026, 0.028, shade(bc, 0.85), 6, 4, 0); g.beam([bx, 2.082, 0.365], [bx, 2.078, 0.385], 0.007, 0xe8a23a); }
  } else if (k === 'cellar') {
    const st = mix(base, 0x9a958c, 0.45), dc = pick(rr, [0x6f5540, 0x4f6a5a, 0x7a4a3a, 0x55657a]);
    g.box(x - 0.62, 0, 0, x - 0.54, 0.49, 0.09, st, fl); g.box(x + 0.54, 0, 0, x + 0.62, 0.49, 0.09, st, fl); g.box(x - 0.62, 0, 0.79, x + 0.62, 0.12, 0.87, st, { ao: 0.1, noBot: true });
    g.quad([x + 0.6, 0, 0.85], [x + 0.6, 0, 0], [x + 0.6, 0.46, 0], [x + 0.6, 0.12, 0.85], shade(st, 0.94)); g.quad([x - 0.6, 0, 0], [x - 0.6, 0, 0.85], [x - 0.6, 0.12, 0.85], [x - 0.6, 0.46, 0], shade(st, 0.88));
    // Створки лежат наклонно: t идёт от нижнего края к стене, o поднимает накладки над доской.
    const P = (px: number, t: number, o = 0): [number, number, number] => [x + px, 0.12 + 0.34 * t + o * 0.88, 0.81 - 0.78 * t + o * 0.47];
    for (const sx of [-1, 1]) { const a = sx < 0 ? -0.58 : 0.012, c = sx < 0 ? -0.012 : 0.58; g.quad(P(a, 0), P(c, 0), P(c, 1), P(a, 1), sx < 0 ? dc : shade(dc, 0.93));
      for (let i = 1; i < 3; i++) { const px = a + ((c - a) * i) / 3; g.quad(P(px - 0.006, 0, 0.004), P(px + 0.006, 0, 0.004), P(px + 0.006, 1, 0.004), P(px - 0.006, 1, 0.004), shade(dc, 0.7)); }
      for (const t of [0.2, 0.78]) g.quad(P(a, t - 0.03, 0.007), P(c, t - 0.03, 0.007), P(c, t + 0.03, 0.007), P(a, t + 0.03, 0.007), iron);
      const hx = sx * 0.1; g.quad(P(hx - 0.035, 0.42, 0.012), P(hx + 0.035, 0.42, 0.012), P(hx + 0.035, 0.56, 0.012), P(hx - 0.035, 0.56, 0.012), 0x8a9098); }
  } else if (k === 'rail') {
    for (const pz of [0.05, 0.37, 0.7]) g.box(x - 0.016, pz < 0.4 ? 0.26 : 0.14, pz - 0.016, x + 0.016, 1.1 - pz * 0.12, pz + 0.016, iron, { ao: 0, noBot: true });
    g.beam([x, 1.1, 0.02], [x, 1.1 - 0.7 * 0.12, 0.75], 0.022, 0x3a3d45); g.beam([x, 0.66, 0.05], [x, 0.66 - 0.7 * 0.12, 0.7], 0.011, iron);
    for (const pz of [0.21, 0.53]) g.beam([x, 0.66 - pz * 0.12, pz], [x, 1.08 - pz * 0.12, pz], 0.008, iron); g.ball(x, 1.1 - 0.7 * 0.12 - 0.01, 0.77, 0.03, 0.03, 0.03, 0x3a3d45, 6, 4, 0);
  } else if (k === 'milk') {
    const cc = pick(rr, [0x2f5f9a, 0xb8473a, 0x8a6a4a, 0x3f7a5a]); g.box(x - 0.15, 0.26, 0.17, x + 0.15, 0.39, 0.39, cc, { ao: 0.1, noBot: true, top: shade(cc, 0.55) });
    for (const sx of [-1, 1]) for (const pz of [0.23, 0.33]) { g.cyl(x + sx * 0.07, 0.29, pz, 0.034, 0.034, 0.15, 0xf6f4ec, 6, { noCap: true }); g.cyl(x + sx * 0.07, 0.44, pz, 0.034, 0.016, 0.04, 0xe6edf0, 6, { cap: pick(rr, [0xd9a441, 0xb8473a, 0x4f86b0]) }); }
  } else if (k === 'saucer') {
    const cc = pick(rr, [0x4f86b0, 0xe9e2d0, 0xc9714d, 0x6a9a6a]); g.cyl(x, 0.26, 0.15, 0.065, 0.095, 0.05, cc, 9, { cap: 0xfaf7ee }); g.cyl(x, 0.26, 0.33, 0.07, 0.08, 0.022, 0xf1ede2, 9, { cap: 0x9a6a45 });
  }
}

export function drawBuilding(S: FSet, b: Bld, d: District, r: R, y0: number, bAt: (x: number, z: number) => boolean) {
  const bd = b.def, pal = d.def.pal; const plan: Plan = b.plan ?? facadePlan(b, d, bAt); const style = plan.style, roof = plan.roof;
  const wall = bd.col ?? pal.wall[(r() * pal.wall.length) | 0], roofC = bd.roofCol ?? pal.roof[(r() * pal.roof.length) | 0]; const h = b.h; const g = S.g; const full = bd.hollow === true;
  const dark = ((wall >> 16) & 255) + ((wall >> 8) & 255) + (wall & 255) < 430; const fc = style === 'ware' || style === 'garage' ? shade(pal.trim, 0.9) : r() < 0.72 ? (dark ? 0xf4efe2 : pal.trim) : pick(r, [0x4a525c, 0x6a4a3a, 0x2f5f73, 0x8a4a3a]);
  const base = mix(wall, 0x8a8478, 0.55); const finish = (r() * 4) | 0; const railKind = (r() * 4) | 0; const awnCol = pick(r, AWN); const W = b.x1 - b.x0, Dp = b.z1 - b.z0;
  g.at(); sync(S); const gc = S.near ?? g, gn = S.flat ?? gc; // gc отбрасывает тень, gn — плоская мелочь без тени
  if (!full) g.box(b.x0, y0, b.z0, b.x1, h, b.z1, wall, { ao: y0 === 0 ? 0.2 : 0.06, noTop: true, noBot: true });
  // --- крыша ---
  if (roof === 'gable') {
    const ax = W >= Dp; const span = ax ? Dp : W, len = ax ? W : Dp; const rh = Math.min(3.2, span * 0.28); const o = 0.4, e = 0.35; const cx = (b.x0 + b.x1) / 2, cz = (b.z0 + b.z1) / 2;
    g.at(cx, h, cz, ax ? 0 : Math.PI / 2); const hl = len / 2 + e, hs = span / 2; const n = Math.max(4, Math.round(Math.hypot(hs + o, rh) / 0.55)); const k0 = (hs + o) / hs;
    for (const sg of [1, -1]) for (let i = 0; i < n; i++) { const t0 = i / n, t1 = (i + 1) / n; const za = sg * hs * k0 * (1 - t0), zb = sg * hs * k0 * (1 - t1), ya = rh * (1 - k0 * (1 - t0)) + 0.02, yb2 = rh * (1 - k0 * (1 - t1)) + 0.02; const c = shade(roofC, (i % 2 ? 0.94 : 1.03) * (sg > 0 ? 1 : 0.9));
      if (sg > 0) { g.quad([-hl, ya + 0.05, za], [hl, ya + 0.05, za], [hl, yb2, zb], [-hl, yb2, zb], c, 0.84, 0.84, 1, 1); g.quad([-hl, ya - 0.02, za], [hl, ya - 0.02, za], [hl, ya + 0.05, za], [-hl, ya + 0.05, za], shade(c, 0.7)); }
      else { g.quad([hl, ya + 0.05, za], [-hl, ya + 0.05, za], [-hl, yb2, zb], [hl, yb2, zb], c, 0.84, 0.84, 1, 1); g.quad([hl, ya - 0.02, za], [-hl, ya - 0.02, za], [-hl, ya + 0.05, za], [hl, ya + 0.05, za], shade(c, 0.7)); } }
    g.cap([-hl - 0.05, rh + 0.06, 0], [hl + 0.05, rh + 0.06, 0], 0.11, 0.11, shade(roofC, 0.8), 6);
    for (const sx of [1, -1]) { const x = sx * len / 2; if (sx > 0) g.tri([x, 0, hs], [x, 0, -hs], [x, rh, 0], wall); else g.tri([x, 0, -hs], [x, 0, hs], [x, rh, 0], shade(wall, 0.88));
      for (const sg of [1, -1]) g.beam([sx * hl, rh * (1 - k0) + 0.0, sg * hs * k0], [sx * hl, rh + 0.02, 0], 0.07, pal.trim);
      if (rh > 1.3) { g.at(cx, h, cz, (ax ? 0 : Math.PI / 2) + (sx > 0 ? Math.PI / 2 : -Math.PI / 2)); g.ball(0, rh * 0.42, len / 2 + 0.02, 0.26, 0.26, 0.04, 0x4a525c, 10, 4, 0); g.torus(0, rh * 0.42, len / 2 + 0.03, 0.27, 0.035, pal.trim, 'z', 12, 4); g.at(cx, h, cz, ax ? 0 : Math.PI / 2); } }
    // подшивка свеса и труба
    g.quad([-hl, rh * (1 - k0), hs * k0], [-hl, rh * (1 - k0), -hs * k0], [hl, rh * (1 - k0), -hs * k0], [hl, rh * (1 - k0), hs * k0], shade(wall, 0.62));
    if (r() < 0.55 && len > 5) { const px = (r() - 0.5) * len * 0.5, pz = hs * 0.4, py = rh * 0.6; g.box(px - 0.28, py - 0.4, pz - 0.28, px + 0.28, py + 1.0, pz + 0.28, 0xb8664a, { ao: 0.15 }); g.box(px - 0.34, py + 1.0, pz - 0.34, px + 0.34, py + 1.1, pz + 0.34, 0x8a8478, { ao: 0 }); }
    g.at();
    g.box(b.x0 - 0.06, h - 0.22, b.z0 - 0.06, b.x1 + 0.06, h, b.z1 + 0.06, pal.trim, { ao: 0, noTop: true, noBot: true });
  } else {
    // плоская крыша с бортиком
    g.quad([b.x0, h, b.z1], [b.x1, h, b.z1], [b.x1, h, b.z0], [b.x0, h, b.z0], roofC); const lip = 0.1, lw = 0.28, tc = mix(pal.trim, wall, 0.3);
    g.box(b.x0 - 0.12, h - 0.34, b.z0 - 0.12, b.x1 + 0.12, h - 0.02, b.z1 + 0.12, tc, { ao: 0.04, noTop: true }); 
    g.box(b.x0 - 0.12, h - 0.02, b.z1 + 0.12 - lw, b.x1 + 0.12, h + lip, b.z1 + 0.12, tc, { ao: 0, noBot: true }); g.box(b.x0 - 0.12, h - 0.02, b.z0 - 0.12, b.x1 + 0.12, h + lip, b.z0 - 0.12 + lw, tc, { ao: 0, noBot: true });
    g.box(b.x0 - 0.12, h - 0.02, b.z0 - 0.12 + lw, b.x0 - 0.12 + lw, h + lip, b.z1 + 0.12 - lw, tc, { ao: 0, noBot: true }); g.box(b.x1 + 0.12 - lw, h - 0.02, b.z0 - 0.12 + lw, b.x1 + 0.12, h + lip, b.z1 + 0.12 - lw, tc, { ao: 0, noBot: true });
    const np = Math.min(4, Math.round((W * Dp) / 60)); for (let i = 0; i < np; i++) { const px = b.x0 + 1 + r() * (W - 4), pz = b.z0 + 1 + r() * (Dp - 4); g.quad([px, h + 0.012, pz + 1.5 + r()], [px + 1.5 + r() * 1.5, h + 0.012, pz + 1.5 + r()], [px + 1.5 + r() * 1.5, h + 0.012, pz], [px, h + 0.012, pz], shade(roofC, r() < 0.5 ? 0.93 : 1.06)); }
  }
  if (style === 'container' || h - y0 < 1.5) return;
  const nf = plan.nf, fh = plan.fh; let signDone = false; const look = plan.look, hc = mix(wall, dark ? 0xf4efe2 : pal.trim, 0.72);
  for (const fs of plan.sides) {
    if (!fs.open) continue; const si = sideInfo(b, fs.side); const L = fs.len; const yaw = Math.atan2(si.nx, si.nz); const sg = si.ax * si.nz - si.az * si.nx;
    g.at(si.x, 0, si.z, yaw); sync(S); const hl = L / 2; const ground = y0 === 0 && !full;
    // Нижний этаж и венчающий карниз дают читаемый силуэт даже снизу.
    if(fs.open && h>3.25){
      const trim=mix(wall,pal.trim,.62);
      g.box(-hl,h-.48,0,hl,h-.36,.155,trim,{ao:.09,noBack:true});
      g.quad([-hl,h-.72,.024],[hl,h-.72,.024],[hl,h-.49,.024],[-hl,h-.49,.024],wall,1,1,.58,.58);
      if(ground && nf>1){
        const line=fh-.06;
        g.box(-hl,line-.09,0,hl,line+.03,.13,shade(trim,.88),{ao:.07,noBack:true});
      }
    }
    // --- отделка стены ---
    if (ground) g.box(-hl - 0.05, 0, 0, hl + 0.05, 0.42, 0.06, base, { ao: 0.22, noBack: true, noBot: true });
    if (style === 'ware') { for (let x = -hl + 0.3; x < hl; x += 0.6) g.quad([x, y0 + 0.45, 0.02], [x + 0.08, y0 + 0.45, 0.02], [x + 0.08, h - 0.36, 0.02], [x, h - 0.36, 0.02], shade(wall, 0.84)); }
    else if (style === 'garage') { /* гладкая стена */ }
    else if (style === 'panel') { for (let f = 1; f < nf; f++) g.quad([-hl, y0 + f * fh - 0.03, 0.02], [hl, y0 + f * fh - 0.03, 0.02], [hl, y0 + f * fh + 0.03, 0.02], [-hl, y0 + f * fh + 0.03, 0.02], shade(wall, 0.84)); for (const bay of fs.bays) { const x = (bay.t - bay.w / 2) * sg; if (Math.abs(x) < hl - 0.3) g.quad([x - 0.02, y0 + 0.42, 0.02], [x + 0.02, y0 + 0.42, 0.02], [x + 0.02, h - 0.36, 0.02], [x - 0.02, h - 0.36, 0.02], shade(wall, 0.86)); } }
    else if (style === 'shop' && ground) { g.quad([-hl, 0.42, 0.02], [hl, 0.42, 0.02], [hl, Math.min(3.25, h - 0.36), 0.02], [-hl, Math.min(3.25, h - 0.36), 0.02], mix(wall, awnCol, 0.22), 0.9, 0.9, 1, 1); }
    else if (finish === 0) { for (let y = y0 + 0.75; y < h - 0.5; y += 0.36) g.quad([-hl, y, 0.02], [hl, y, 0.02], [hl, y + 0.035, 0.02], [-hl, y + 0.035, 0.02], shade(wall, 0.9)); }
    else if (finish === 1 && ground) { g.quad([-hl, 0.42, 0.02], [hl, 0.42, 0.02], [hl, 1.25, 0.02], [-hl, 1.25, 0.02], style === 'old' ? mix(wall, 0x8a6a4a, 0.5) : shade(wall, 0.84), 0.92, 0.92, 1, 1); g.box(-hl, 1.25, 0, hl, 1.32, 0.05, shade(fc, 0.96), { ao: 0, noBack: true }); }
    else if (finish === 2) { for (let x = -hl + 0.45; x < hl - 0.2; x += 0.9) g.quad([x, y0 + 0.42, 0.02], [x + 0.05, y0 + 0.42, 0.02], [x + 0.05, h - 0.36, 0.02], [x, h - 0.36, 0.02], shade(wall, 0.88)); }
    else if (nf > 1) for (let f = 1; f < nf; f++) g.box(-hl, y0 + f * fh - 0.06, 0, hl, y0 + f * fh + 0.04, 0.06, mix(pal.trim, wall, 0.25), { ao: 0, noBack: true });
    for (const s of [-1, 1]) g.box(Math.min(s * hl, s * (hl - 0.16)), y0, 0, Math.max(s * hl, s * (hl - 0.16)), h - 0.34, 0.045, style === 'old' ? mix(wall, 0x6a5a48, 0.45) : shade(wall, 0.93), { ao: y0 === 0 ? 0.15 : 0, noBack: true, noBot: true, noTop: true });
    if(ground && L>3 && style!=='garage' && style!=='ware'){
      // Цоколь из разнотонного камня, а не одноцветная полоса.
      const count=Math.ceil(L/.67),dw=L/count;
      for(let j=0;j<count;j++){
        const u=-hl+j*dw+.009,v=u+dw-.018;
        const color=mix(base,wall,.18+.26*((j*31+b.seed)%9)/9);
        gn.quad([u,.018,.064],[v,.018,.064],[v,.392,.064],[u,.392,.064],color,.62,.64,1,.94);
      }
      if(nf>1 && (b.seed+L)%3<2){
        const y=fh+.18;
        // Низковольтная линия на керамических скобах вдоль стены.
        const anchors=Math.ceil(L/3.4);
        for(let j=0;j<anchors;j++){
          const a=-hl+.19+j*(L-.38)/anchors, step=(L-.38)/anchors;
          for(let i=0;i<5;i++){
            const point=(n:number)=>[a+n*step/5,y-.14*Math.sin(n*Math.PI/5),.176];
            gn.beam(point(i),point(i+1),.024,0x3b3a42);
          }
          gn.box(a-.03,y-.045,.03,a+.03,y+.045,.21,0x605963,{ao:0,noBack:true});
        }
      }
      if(fs.side===plan.doorSide && L>4.2){
        const u=-hl+.46, c=style==='old'?0x633f33:0x355671;
        g.box(u-.23,1.24,.04,u+.23,1.81,.086,c,{ao:.04,noBack:true});
        // Эмалированная табличка с маленьким домом и двумя светлыми строками.
        g.quad([u-.19,1.29,.088],[u+.19,1.29,.088],[u+.19,1.76,.088],[u-.19,1.76,.088],0xf5e6c5);
        for(const s of [-1,1])g.beam([u,1.70,.091],[u+s*.12,1.59,.091],.023,c);
        g.box(u-.072,1.5,.09,u+.072,1.60,.095,c,{ao:0,noBack:true});
        for(const y of [1.37,1.42])g.quad([u-.13,y,.092],[u+.13,y,.092],[u+.13,y+.016,.092],[u-.13,y+.016,.092],c);
      }
    }
    if(ground && fs.bays.length===0 && L>3 && style==='garage'){
      const wide=Math.min(1.75,L*.43);
      win(S,r,0,1.36,wide,.62,fc,{plain:true,mull:3});
    }
    // --- вывеска и общий козырёк магазина ---
    const shopSide = ground && style!=='kiosk' && fs.bays.some((q) => q.kind === 'shop');
    if (shopSide) {
      const y = Math.min(2.72, h - 0.9); awning(g, -hl + 0.25, hl - 0.25, y + 0.25, 1.05, 0.42, awnCol, 0.55);
      if (h > 3.6 && L > 4.2) { const sw = Math.min(L - 1.2, 4.4), sh = sw / 8, sy = Math.min(y + 0.42, h - 0.5 - sh); const idx = (plan.sign + (signDone ? 7 : 0)) % SIGN_NAMES.length; signDone = true; g.box(-sw / 2 - 0.08, sy - 0.07, 0, sw / 2 + 0.08, sy + sh + 0.07, 0.1, shade(SIGN_COLS[idx % SIGN_COLS.length], 0.78), { ao: 0, noBack: true }); S.signs.push({ p: [g.wp(-sw / 2, sy, 0.11), g.wp(sw / 2, sy, 0.11), g.wp(sw / 2, sy + sh, 0.11), g.wp(-sw / 2, sy + sh, 0.11)], i: idx }); }
      // вывеска-флажок на углу
      if (r() < 0.6) { const bx = (r() < 0.5 ? -1 : 1) * (hl - 0.5), by = Math.min(3.3, h - 1.3); const c = pick(r, SIGN_COLS); g.box(bx - 0.03, by + 0.9, 0, bx + 0.03, by + 0.96, 0.75, 0x3a3f48, { ao: 0, noBack: true }); g.box(bx - 0.045, by, 0.18, bx + 0.045, by + 0.86, 0.72, c, { ao: 0 }); for (const sx of [-1, 1]) { const px = bx + sx * 0.05; const q = (a: number[], b2: number[], c2: number[], d2: number[]) => (sx > 0 ? S.lit.quad(a, b2, c2, d2, 0xfff6e6) : S.lit.quad(b2, a, d2, c2, 0xfff6e6)); q([px, by + 0.5, 0.62], [px, by + 0.5, 0.28], [px, by + 0.74, 0.28], [px, by + 0.74, 0.62]); q([px, by + 0.12, 0.62], [px, by + 0.12, 0.28], [px, by + 0.36, 0.28], [px, by + 0.36, 0.62]); } }
    }
    // --- пролёты ---
    for (const bay of fs.bays) {
      const x = bay.t * sg;
      if (bay.kind === 'garage') { garageBay(S, r, bay, x, h, fc); continue; }
      for (let f = 0; f < nf; f++) {
        const gr = f === 0 && y0 === 0; if (full && gr) continue; const yb = y0 + f * fh; const code = bay.f[f] ?? 0;
        if (gr && bay.kind === 'door') { door(S, r, x, fc, wall, style === 'shop',style!=='kiosk'); continue; }
        if (gr && bay.kind === 'shop') { if (style === 'kiosk') { win(S, r, x, 1.0, Math.min(bay.w - 0.6, 2.2), 1.15, fc, { plain: true, mull: 0 }); g.box(x - bay.w / 2 + 0.2, 0.86, 0, x + bay.w / 2 - 0.2, 0.93, 0.34, fc, { ao: 0, noBack: true }); } else if (look) showcase(S, r, bay, x, fc, base); else shopBay(S, r, bay, x, fc, base); continue; }
        if (style === 'tower') { win(S, r, x, yb + fh * 0.4, 0.62, Math.min(1.25, fh * 0.45), fc, { mull: 0 }); continue; }
        if (style === 'ware') { if (f === nf - 1) win(S, r, x, h - 1.75, Math.min(1.9, bay.w - 0.6), 0.75, fc, { plain: true, mull: 2 }); continue; }
        if (code === 6) { if (r() < 0.5) { g.box(x - 0.2, yb + 1.2, 0, x + 0.2, yb + 1.7, 0.12, 0xb8bcc2, { ao: 0.05, noBack: true }); g.cyl(x, yb + 0.3, 0.06, 0.025, 0.025, 0.9, 0x8a9098, 5, { noCap: true }); } continue; }
        const far = yb > 8.9; if (code === 1 && !gr) { if (far) balconyFar(S, r, x, yb, bay.w, fh, fc, wall, railKind); else balcony(S, r, x, yb, bay.w, fh, fc, wall, railKind, pal.leaf); continue; }
        const ww = code === 7 ? Math.min(bay.w - 0.7, 2.1) : Math.min(1.15, bay.w - 0.9), wh = Math.min(1.35, fh * 0.48), wy = yb + (gr ? 1.0 : fh * 0.34);
        if (far) { winFar(S, r, x, wy, ww, wh, fc); if (code === 2) g.box(x - 0.42, wy - 0.72, 0, x + 0.42, wy - 0.2, 0.36, 0xdfe2e4, { ao: 0.06, noBack: true }); else if (code === 3) { g.box(x - ww / 2 - 0.05, wy - 0.42, 0.02, x + ww / 2 + 0.05, wy - 0.16, 0.3, pick(r, [0x8a6a4a, 0xc9714d, 0xf4f1e8, 0x4f7a5a]), { ao: 0.1, noBack: true, noBot: true, top: pick(r, pal.leaf) }); } else if (code === 5) { const sc = pick(r, [0x4f7a5a, 0x8a4a3a, 0x4f6a8a, 0xf4f1e8]); for (const sd of [-1, 1]) { const a = x + sd * (ww / 2 + 0.1), bb = x + sd * (ww / 2 + 0.1 + ww * 0.42); g.quad([Math.min(a, bb), wy - 0.02, 0.05], [Math.max(a, bb), wy - 0.02, 0.05], [Math.max(a, bb), wy + wh + 0.02, 0.05], [Math.min(a, bb), wy + wh + 0.02, 0.05], sc); } } continue; }
        win(S, r, x, wy, ww, wh, fc); if (look && look.head && yb <= 8.9 && code !== 4) winHead(gn, x, wy, ww, wh, look.head, look.head === 4 ? mix(0xb8664a, wall, 0.25) : hc);
        if (code === 2 && !gr) { const sx = x + (r() < 0.5 ? -1 : 1) * Math.min(0.2, bay.w / 2 - 0.75); sub(gc, sx, wy - 0.95, 0.03, 0, 0.82, () => { gc.box(-0.5, 0, 0, 0.5, 0.06, 0.5, 0x8a9098, { ao: 0, noBack: true }); for (const s of [-1, 1]) gc.beam([s * 0.42, 0, 0.45], [s * 0.42, -0.35, 0.02], 0.018, 0x8a9098); sub(gc, 0, 0.0, 0.24, 0, 1, () => acunit(gc)); }); gc.cap([sx + 0.4, wy - 0.55, 0.06], [sx + 0.4, wy - 0.1, 0.05], 0.022, 0.022, 0xe9e8e2, 5); }
        else if (code === 3) { g.box(x - ww / 2 - 0.05, wy - 0.42, 0.02, x + ww / 2 + 0.05, wy - 0.16, 0.3, pick(r, [0x8a6a4a, 0xc9714d, 0xf4f1e8, 0x4f7a5a]), { ao: 0.1, noBack: true }); const n = Math.max(2, Math.round(ww / 0.38)); for (let i = 0; i < n; i++) { const px = x - ww / 2 + 0.15 + (i * (ww - 0.3)) / Math.max(1, n - 1); gn.blob(px, wy - 0.08, 0.17, 0.2, 0.15, 0.14, pick(r, pal.leaf), { seg: 6, rings: 3, seed: px }); gn.ball(px + 0.06, wy + 0.02, 0.2, 0.05, 0.045, 0.05, pick(r, [0xff7a5c, 0xf28ab2, 0xf7c948, 0xffffff, 0xa98be0]), 5, 3, 0); gn.ball(px - 0.08, wy - 0.02, 0.25, 0.045, 0.04, 0.045, pick(r, [0xff7a5c, 0xf28ab2, 0xf7c948, 0xffffff]), 5, 3, 0); } }
        else if (code === 4) awning(g, x - ww / 2 - 0.2, x + ww / 2 + 0.2, wy + wh + 0.4, 0.55, 0.3, awnCol, 0.36);
        else if (code === 5) { const sc = style === 'old' ? shade(roofC, 0.85) : pick(r, [0x4f7a5a, 0x8a4a3a, 0x4f6a8a, 0xf4f1e8]); for (const s of [-1, 1]) { const a = x + s * (ww / 2 + 0.1), bb = x + s * (ww / 2 + 0.1 + ww * 0.42); g.box(Math.min(a, bb), wy - 0.02, 0.02, Math.max(a, bb), wy + wh + 0.02, 0.06, sc, { ao: 0, noBack: true }); for (let k = 1; k < 4; k++) g.quad([Math.min(a, bb) + 0.04, wy + (wh * k) / 4, 0.064], [Math.max(a, bb) - 0.04, wy + (wh * k) / 4, 0.064], [Math.max(a, bb) - 0.04, wy + (wh * k) / 4 + 0.03, 0.064], [Math.min(a, bb) + 0.04, wy + (wh * k) / 4 + 0.03, 0.064], shade(sc, 0.78)); } }
      }
    }
    if (look) {
      // Углы: рустованные камни или лопатки между пролётами.
      if (look.quoin === 1) { let i = 0; for (let y = y0 + 0.46; y < h - 0.95; y += 0.44, i++) for (const sd of [-1, 1]) { const wq = i % 2 ? 0.26 : 0.4; gn.box(Math.min(sd * hl, sd * (hl - wq)), y, 0, Math.max(sd * hl, sd * (hl - wq)), y + 0.38, 0.062, i % 2 ? hc : shade(hc, 0.94), { ao: 0, noBack: true }); } }
      else if (look.quoin === 2 && nf > 1) for (const bay of fs.bays) { const px = (bay.t - bay.w / 2) * sg; if (Math.abs(px) > hl - 0.5) continue; gn.box(px - 0.11, y0 + fh, 0, px + 0.11, h - 0.5, 0.055, hc, { ao: 0, noBack: true }); gn.box(px - 0.15, h - 0.6, 0, px + 0.15, h - 0.5, 0.085, shade(hc, 0.92), { ao: 0, noBack: true }); }
      if (ground && style !== 'garage' && style !== 'ware') {
        // Подвальные продухи под окнами первого этажа.
        for (const bay of fs.bays) if (bay.kind === 'win' && !fs.gd?.some((q) => q.k === 'well' && q.t === bay.t)) { const px = bay.t * sg; gn.box(px - 0.3, 0.1, 0, px + 0.3, 0.33, 0.078, 0x33363d, { ao: 0, noBack: true }); for (let k = -2; k <= 2; k++) gn.box(px + k * 0.11 - 0.012, 0.1, 0.078, px + k * 0.11 + 0.012, 0.33, 0.09, 0x8a9098, { ao: 0, noBack: true }); }
        // У двери: почтовый ящик с прорезью и газетой, звонок.
        const db = fs.bays.find((q) => q.kind === 'door'); if (db) { const dx = db.t * sg, mx = dx - 1.02, mc = pick(rng(b.seed * 7 + 5), [0x2f5f9a, 0xb8473a, 0x3f7a5a, 0xe8c15a, 0x4a525c]);
          gn.box(mx - 0.17, 1.02, 0, mx + 0.17, 1.42, 0.13, mc, { ao: 0.05, noBack: true }); gn.box(mx - 0.19, 1.42, 0, mx + 0.19, 1.46, 0.16, shade(mc, 0.8), { ao: 0, noBack: true }); gn.box(mx - 0.11, 1.3, 0.13, mx + 0.11, 1.325, 0.136, 0x22252b, { ao: 0, noBack: true }); gn.box(mx - 0.09, 1.31, 0.1, mx + 0.07, 1.33, 0.2, 0xf4f1e8, { ao: 0, noBack: true });
          gn.box(dx + 0.8, 1.2, 0, dx + 0.9, 1.34, 0.03, 0xdfe4ea, { ao: 0, noBack: true }); gn.ball(dx + 0.85, 1.27, 0.035, 0.022, 0.022, 0.015, 0xb8473a, 6, 3, 0); }
      }
    }
    // Детали первого этажа из плана дома: у каждого дома свой набор.
    if (ground && fs.gd) for (const q of fs.gd) groundDet(q.k === 'grille' || q.k === 'board' ? gn : gc, q.k, q.t * sg, q.v ?? 0, Math.min(1.35, fh * 0.48), b.seed * 17 + Math.round(q.t * 10) + fs.side.charCodeAt(0), base, fc);
    // --- мелочи: водосток, плющ, счётчик, вентиляция ---
    if (r() < 0.7 || (look && ground && fs.side === plan.doorSide)) pipe(gn, (r() < 0.5 ? -1 : 1) * (hl - 0.32), h - 0.3, r() < 0.5 ? 0x8a9098 : shade(wall, 0.7));
    if (ground && r() < 0.42 && style !== 'shop') {
      // Плющ растёт из земли в простенке: не из порога двери и не из ворот.
      let ix = (r() - 0.5) * (L - 3); const block = fs.bays.filter((q) => q.kind !== 'win').map((q) => [q.t - q.w / 2 - 0.3, q.t + q.w / 2 + 0.3]);
      const hit = block.find((q) => ix > q[0] && ix < q[1]); if (hit) { const free = [hit[0], hit[1]].filter((t) => Math.abs(t) < hl - 0.5 && !block.some((q) => t > q[0] + 0.01 && t < q[1] - 0.01)).sort((a, c) => Math.abs(a - ix) - Math.abs(c - ix)); ix = free.length ? free[0] : Math.max(-hl + 0.4, Math.min(hl - 0.4, Math.abs(hit[0] - ix) < Math.abs(hit[1] - ix) ? hit[0] : hit[1])); }
      const iw = 1.6 + r() * 1.6, ih = Math.min(h - 1, 2.5 + r() * 3); ivy(g, r, ix, 0, iw, ih, pal.leaf, gn);
    }
    if (ground && r() < 0.5) { const mx = (r() < 0.5 ? -1 : 1) * (hl - 0.75); gn.box(mx - 0.18, 1.0, 0, mx + 0.18, 1.5, 0.13, 0xb8bcc2, { ao: 0.05, noBack: true }); gn.cyl(mx, 0.1, 0.06, 0.02, 0.02, 0.9, 0x6a7078, 5, { noCap: true }); gn.box(mx - 0.12, 1.18, 0.13, mx + 0.12, 1.4, 0.14, 0x3a3f48, { ao: 0, noBack: true }); }
    if (ground && r() < 0.25) { const vx = (r() - 0.5) * (L - 2); gn.box(vx - 0.22, 0.5, 0, vx + 0.22, 0.8, 0.04, 0x8a9098, { ao: 0, noBack: true }); for (let i = 0; i < 4; i++) gn.quad([vx - 0.18, 0.55 + i * 0.06, 0.044], [vx + 0.18, 0.55 + i * 0.06, 0.044], [vx + 0.18, 0.57 + i * 0.06, 0.044], [vx - 0.18, 0.57 + i * 0.06, 0.044], 0x4a525c); }
    if (ground && style !== 'shop' && r() < 0.35) { const fx = (r() - 0.5) * (L - 2.5); sub(gn, fx, 0, 0.35, 0, 1, () => flowerPatch(gn, r, 6, 0.3)); }
  }
  g.at(); sync(S);
}
